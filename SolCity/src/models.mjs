import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {PI,abs,sin,cos,min,max,hypot,fleet,paints,level} from './world.mjs'
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=new T.Quaternion(),Y=v(0,1,0),temp=new T.Matrix4(),euler=new T.Euler(),tint=new T.Color(),sc=v(),pt=v()
const geom={
 cube:new T.BoxGeometry(),round:new RoundedBoxGeometry(1,1,1,2,.17),
 soft:new RoundedBoxGeometry(1,1,1,1,.085),
 ball:new T.SphereGeometry(.5,14,10),oval:new T.SphereGeometry(.5,8,6),
 rod:new T.CylinderGeometry(.5,.5,1,12),cone:new T.CylinderGeometry(.15,.5,1,10),
 pipe:new T.CylinderGeometry(.5,.5,1,24),ring:new T.TorusGeometry(.37,.13,10,26),
 leaf:new T.SphereGeometry(.5,7,5),rock:new T.DodecahedronGeometry(.5,0)
}
export const materials={
 matte:new T.MeshLambertMaterial(),flat:new T.MeshBasicMaterial(),
 paint:new T.MeshStandardMaterial({roughness:.27,metalness:.43}),
 chrome:new T.MeshStandardMaterial({roughness:.17,metalness:.69}),
 glass:new T.MeshStandardMaterial({roughness:.085,metalness:.7,envMapIntensity:1.55}),
 rubber:new T.MeshStandardMaterial({roughness:.84,metalness:0})
}
export function geometry(key,g){geom[key]=g}
export class Batch{
 constructor(scene){this.scene=scene;this.buckets=new Map();this.base=new T.Matrix4();this.detail=true}
 begin(){for(let b of this.buckets.values())b.count=0;this.base.identity()}
 group(x=0,y=0,z=0,a=0,tilt=0,lean=0){
 this.base.makeRotationFromEuler(euler.set(tilt,-a,lean,'YXZ'));this.base.setPosition(x,y,z)
 }
 push(shape,k,mat){
 const key=shape+':'+mat
 let b=this.buckets.get(key)
 if(!b){b={count:0,cap:0,shape,mat};this.buckets.set(key,b)}
 if(b.count===b.cap){
 let old=b.obj
 b.cap=b.cap?b.cap*2:16
 let mesh=new T.InstancedMesh(geom[shape],materials[mat],b.cap)
 mesh.frustumCulled=false;mesh.castShadow=mat!=='flat'&&mat!=='window'&&mat!=='road'&&mat!=='grass'&&mat!=='halo'&&mat!=='shadow'&&mat!=='water'&&mat!=='paving';mesh.receiveShadow=mat!=='flat'
 mesh.setColorAt(0,tint)
 if(old){mesh.instanceMatrix.array.set(old.instanceMatrix.array);mesh.instanceColor.array.set(old.instanceColor.array);this.scene.remove(old);old.dispose()}
 this.scene.add(mesh);b.obj=mesh
 }
 temp.premultiply(this.base)
 b.obj.setMatrixAt(b.count,temp);b.obj.setColorAt(b.count++,tint.set(k))
 }
 add(shape,x,y,z,w,h,d,k,mat='matte',rx=0,ry=0,rz=0){
 temp.compose(pt.set(x,y,z),Q.setFromEuler(euler.set(rx,ry,rz,'YXZ')),sc.set(w,h,d))
 this.push(shape,k,mat)
 }
 box(...args){this.add('cube',...args)}
 ball(...args){this.add(this.detail?'ball':'oval',...args)}
 soft(...args){this.add(this.detail?'soft':'cube',...args)}
 limb(a,b,r,k,shape='rod',mat='matte'){
 pt.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);let l=pt.length()
 Q.setFromUnitVectors(Y,pt.normalize())
 temp.compose(pt.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),Q,sc.set(r,l,r))
 this.push(shape,k,mat)
 }
 end(){
 for(let {obj,count} of this.buckets.values()){
 obj.count=count;obj.visible=count>0
 if(count){obj.instanceMatrix.needsUpdate=true;obj.instanceColor.needsUpdate=true}
 }}
}
const ink=0x141b27,sole=0xedece2,red=0xff2036
// Smooth loft through a sequence of superellipses. Local -Z is forward.
function loft(rows,exponent=.52,lowRes=false){
 let pos=[],uv=[],indices=[],n=lowRes?10:28
 let pow=a=>Math.sign(a)*abs(a)**exponent
 let curve=new T.CatmullRomCurve3(rows.map(([z,w,b,h])=>v(z,w,h)),false,'catmullrom',.36)
 let base=new T.CatmullRomCurve3(rows.map(([z,w,b])=>v(z,b,0)),false,'catmullrom',.36)
 let segments=(rows.length-1)*(lowRes?1:3)
 for(let j=0;j<=segments;j++){
 let p=curve.getPoint(j/segments),low=base.getPoint(j/segments).y
 for(let i=0;i<n;i++){
 let theta=i*2*PI/n,f=.5+.5*pow(sin(theta))
 pos.push(p.y*pow(cos(theta))*(1-.09*f*f),low+(p.z-low)*f,p.x)
 uv.push(i/n,j/segments)
 if(j>0){let a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;indices.push(a,b,a+n,b,b+n,a+n)}
 }}
 for(let i=1;i<n-1;i++){let b=n*segments;indices.push(0,i+1,i,b,b+i,b+i+1)}
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g
}
for(let [i,[name,L,W,H,,,type]] of fleet.entries()){
 let d=L/2,w=W/2,high=['van','suv','bus','pickup'].includes(type),B=high?1.18:type==='sport'||type==='roadster'?.79:.92
 let hood=type==='bus'?-.96:type==='van'?-.77:type==='sport'?-.55:-.48
 let trunk=type==='pickup'?.23:high||type==='hatch'?.89:.64
 let cut=type==='roadster'?.2:1,front=high?.09:.27
 for(let lowRes of [false,true]){
 geometry((lowRes?'simpleHull':'hull')+i,loft([[-1,.66,.29,B*.69],[-.97,.94,.18,B*.84],[-.72,1.03,.15,B*.99],[-.38,1,.14,B*1.07],[.15,.99,.14,B*1.01],[.62,1.045,.16,B*1.1],[.94,.99,.22,B],[1,.77,.3,B*.84]].map(([z,s,l,h])=>[z*d,w*s,l,h]),.43,lowRes))
 geometry((lowRes?'simpleCab':'cab')+i,loft([[hood,.65,B*.81,B*.9],[hood+.08,.89,B*.78,B+(H-B)*.32],[hood+front+.06,.84,B*.81,H*.96],[hood+front+.15,.83,B*.84,H],[(hood+trunk)/2,.83,B*.84,H],[trunk-front*.59,.84,B*.84,H*.96],[trunk,.87,B*.86,B*1.03]].map(([z,s,l,h])=>[z*d,w*s,l,h]),high?.35:.51,lowRes))
 }
}
export function vehicleMesh(b,c,rich=true,hero=false,time=0){
 let {x,z,a,L,W,H,type,spin}=c,kind=fleet[type][7],k=kind==='police'?0xeff4f6:paints[c.color],w=W/2,d=L/2,pol=kind==='police'
 let high=['van','suv','bus','pickup'].includes(kind),sport=kind==='sport'||kind==='roadster',B=high?1.18:sport?.79:.92
 let R=high?.458:type===3?.322:.372
 b.detail=rich
 b.group(x,(c.air||0)+(c.owner==='traffic'?.024:level(c)),z,a,c.vy?c.vy*.015:0,hero?c.turn*(kind==='bike'?.28:.025)*min(1,abs(c.v)*.08):0)
 if(rich){
 b.add('plane',0,.024-(c.air||0),0,W*1.65,L*1.27,1,0xffffff,'shadow',-PI/2)
 if(c.braking||c.night)for(let s of [-1,1])b.add('plane',s*.62,.034-(c.air||0),d+.32,1.35,2.4,1,0xff2920,'halo',-PI/2)
 }
 function wheel(X,Z,sign){
 let r=R,angle=Z<0?-c.turn*.37:0
 b.add(rich?'pipe':'rod',X,r,Z,2*r,.28,2*r,0x14171c,'rubber',0,angle,PI/2)
 // Cylinder axis follows X after the final rotation around Z.
 if(rich){
 b.add('ring',X,r,Z,r*2.08,r*2.08,r*2.08,0x15181b,'rubber',0,PI/2+angle)
 b.add('pipe',X+sign*.136,r,Z,r*1.35,.052,r*1.35,0x373d48,'chrome',0,angle,PI/2)
 for(let m=0;m<5;m++){let t=spin+m*PI/5
 b.box(X+sign*.168,r,Z,.029,r*1.26,.045,0xdbe4e9,'chrome',t,angle)}
 b.add('rod',X+sign*.18,r,Z,.12,.026,.12,0xcacdd8,'chrome',0,angle,PI/2)
 }else b.add('rod',X+sign*.105,r,Z,r*1.28,.116,r*1.28,0xb7bec9,'matte',0,0,PI/2)
 }
 if(kind==='bike'){
 for(let j of [-1,1]){
 wheel(0,j*d*.666,j)
 b.limb([.1*j,.38,-.72],[.1*j,1.19,-.38],.06,0xc6cece,'rod','chrome')
 b.limb([.09*j,.4,.72],[.1*j,.6,0],.075,ink)
 }
 b.ball(0,.64,0,.49,.5,.75,ink)
 b.ball(0,.93,-.19,.54,.42,.87,k,'paint')
 b.soft(0,.94,.39,.45,.16,.89,ink)
 b.limb([-.44,1.17,-.41],[.44,1.17,-.41],.055,ink)
 b.ball(0,1.03,-.57,.29,.26,.14,0xffedb5,'flat')
 b.ball(0,.94,.83,.26,.09,.13,red,'flat')
 if(hero||c.owner==='traffic'){
 b.ball(0,1.31,-.02,.58,.87,.41,0x22273b,'matte',-.35)
 b.ball(0,1.87,-.23,.46,.49,.48,k,'paint');b.ball(0,1.88,-.39,.45,.2,.26,ink,'glass')
 for(let j of [-1,1]){
 b.limb([.22*j,1.55,-.15],[.39*j,1.18,-.4],.15,ink)
 b.limb([.19*j,1.02,.16],[.27*j,.76,-.22],.21,ink)
 b.limb([.27*j,.76,-.22],[.26*j,.48,.13],.17,ink)
 }}
 return
 }
 if(rich){
 b.add('hull'+type,0,0,0,1,1,1,k,'paint')
 if(type!==11)b.add('cab'+type,0,0,0,1,1,1,0x26374a,'glass')
 else{
 b.soft(0,.99,-.92,1.54,.48,.1,0x25445d,'glass',.54)
 for(let j of [-1,1])b.soft(j*.41,.94,.34,.54,.56,.25,ink)
 }
 }else{
 b.add('simpleHull'+type,0,0,0,1,1,1,k)
 b.add('simpleCab'+type,0,0,0,1,1,1,0x293950)
 }
 let cabin=kind==='bus'?.86:kind==='van'?.78:kind==='pickup'?.22:high||kind==='hatch'?.54:.38
 let center=kind==='pickup'?-.13:kind==='bus'?0:kind==='van'?.06:kind==='suv'||kind==='hatch'?.21:.12
 if(type!==11)b.soft(0,H-.035,center*d,W*(high?.788:.706),.101,L*cabin,k,'paint')
 if(kind==='van')b.soft(0,1.82,.81,W*.91,1.62,3.8,k,'paint')
 if(kind==='pickup')b.soft(0,B+.028,d*.602,W*.82,.095,d*.73,ink)
 if(kind==='bus')for(let j=-3;j<=3;j++)b.box(0,2.1,j*1.05,W*.87,1.68,.085,k)
 if(type===6)b.soft(0,H+.125,0,.75,.22,.35,0xffce33,'flat')
 if(pol){
 b.soft(0,H+.065,0,1.42,.09,.37,ink)
 for(let j of [-1,1])b.soft(j*.34,H+.15,0,.65,.13,.32,(floorSafe(time*7)%2?j:-j)>0?0xff1534:0x168cff,c.chase?'flat':'matte')
 }
 for(let s of [-1,1]){
 for(let j of [-1,1])wheel(s*w*.955,j*d*.624,s)
 b.soft(s*w*.59,B*.695,d*.998,W*.308,.164,.083,0x591e27,'matte')
 b.soft(s*w*.59,B*.74,d*1.019,W*.286,.063,.065,c.braking?0xffad78:red,'flat')
 b.soft(s*w*.814,B*.655,d*1.011,.088,.149,.124,red,'flat')
 b.soft(s*w*.58,B*.66,-d*.997,W*.267,.102,.16,0xfff5dc,'flat')
 if(rich){
 b.soft(s*w*.982,B+.15,-d*.29,.235,.127,.29,k,'paint')
 b.limb([s*w*.86,B,-d*.1],[s*w*.72,H,-d*.05],.063,ink)
 b.soft(s*w*.618,B*.75,d*.987,W*.208,.024,.094,0xffaca3,'flat')
 b.soft(s*w*.54,.265,d*.971,.187,.1,.132,0x747c86,'chrome')
 b.soft(s*w*.986,.31,0,.06,.073,L*.49,pol?0x134882:ink)
 b.soft(s*w*.98,B*.899,.19,.04,.055,.26,0xf5ebdf,'chrome')
 if(pol)b.soft(s*w,.71,0,.04,.29,L*.47,0x112f64)
 if([0,2,9].includes(type))b.box(s*.57,B+.115,d*.804,.052,.25,.13,ink)
 }
 }
 if([0,2,9].includes(type))b.soft(0,B+.25,d*.804,W*.95,.075,.29,ink,'paint')
 b.soft(0,.41,d*1.004,W*.78,.18,.11,0x1d212c)
 b.soft(0,.274,d*.98,W*.81,.095,.15,k,'paint')
 b.soft(0,B*.775,d*1.008,W*.86,.039,.079,0x1c2834)
 b.soft(0,B*.75,d*1.03,.095,.073,.028,0xdfd5c7,'chrome')
 b.box(0,.437,d*1.03,.442,.134,.036,0xe9e5d7)
 if(rich){
 for(let i=-2;i<=2;i++)b.box(i*.065,.44,d*1.041,.034,.079,.014,ink)
 b.soft(0,.39,-d*.986,W*.47,.226,.051,ink)
 b.box(0,B*.7,d,.59,.041,.046,red,'flat')
 }
}
const floorSafe=Math.floor
const skins=[0xc38162,0x85513c,0xe2a37d,0xc78c66,0x613326,0xd99570,0xf1ba8c,0x8d5c40]
const shirts=[0x147d84,0xeb7253,0xe7d2a3,0x2d3f60,0xa44745,0x799a58,0xdfdce5,0x40335a]
export function person(b,n,hero=false,rich=true,t=0){
 b.detail=rich
 let style=n.style||0,k=skins[style],shirt=shirts[style],jeans=style%2?0x27334a:0x243048
 let amt=n.pace??(n.timer>0?0:.74),swing=sin(n.walk)*amt,bob=.037*abs(swing),Y=1.055+bob
 b.group(n.x,(n.y||0)+(n.indoor?.006:level(n))-(n.swim?1.13:0),n.z,n.a,0,sin(n.walk)*.016*amt)
 if(rich&&!n.swim)b.add('plane',0,.023-(n.y||0),.045,.957,1.09,1,0xffffff,'shadow',-PI/2)
 b.ball(0,Y-.075,.013,.412,.357,.33,jeans)
 b.ball(0,Y+.186,0,.493,.633,.31,shirt,'matte',-.073)
 b.ball(0,Y+.146,0,.459,.523,.36,shirt)
 b.ball(0,Y+.342,-.026,.568,.259,.327,shirt)
 b.add('rod',0,Y+.474,-.021,.151,.22,.151,k)
 b.ball(0,Y+.65,-.04,.323,.407,.344,k)
 b.ball(0,Y+.748,-.017,.343,.279,.362,style===3?0x5d402c:0x2c2122)
 if(style%3===1)b.ball(0,Y+.61,.113,.371,.48,.24,0x442f2b)
 if(rich){
 b.ball(0,Y+.617,-.207,.065,.09,.069,k)
 b.ball(0,Y+.549,-.182,.098,.019,.022,0x894637)
 for(let s of [-1,1]){
 b.ball(.066*s,Y+.674,-.201,.041,.021,.022,ink)
 b.ball(.155*s,Y+.628,-.02,.054,.083,.045,k)
 b.ball(.066*s,Y+.709,-.201,.058,.013,.018,ink)
 }
 if(hero||n.officer){
 b.ball(0,Y+.797,-.029,.367,.214,.393,0x192139)
 b.ball(0,Y+.773,-.213,.319,.039,.249,0x202c42)
 if(n.officer){b.box(.11,Y+.33,-.176,.078,.085,.026,0xffd453)}
 else {
 b.soft(0,Y+.17,.164,.358,.439,.184,0x162637)
 b.soft(0,Y+.115,.265,.29,.159,.05,0x30465a)
 b.box(0,Y+.147,.292,.203,.016,.018,0xf5b257)
 for(let s of [-1,1])b.limb([.143*s,Y+.37,.143],[.16*s,Y+.056,-.133],.041,ink)
 }}}
 for(let s of [-1,1]){
 let f=s*swing,knee=[s*.117,.535+bob+.071*max(0,f),-.205*f-.032],ankle=[s*.135,.107+.146*max(0,f),-.367*f+.019]
 let hip=[s*.099,Y-.063,.016]
 b.limb(hip,knee,.194,jeans);b.limb(knee,ankle,.15,jeans)
 if(rich){b.limb(hip,knee,.218,jeans,'ball');b.limb(knee,ankle,.176,jeans,'ball')
 b.ball(s*.119,ankle[1],.033+ankle[2],.161,.163,.144,ink)}
 b.ball(...knee,.184,.198,.189,jeans)
 b.ball(ankle[0],ankle[1]-.017,ankle[2]-.064,.174,.165,.316,sole)
 if(rich)b.ball(ankle[0],ankle[1]-.065,ankle[2]-.061,.185,.066,.331,0xe6e1d4)
 let shoulder=[s*.235,Y+.361,-.011],elbow=[s*.304,Y+.063,.027+.144*f]
 let phone=s===1&&n.state==='call',hand=phone?[.193,Y+.62,-.1]:[s*.303,Y-.185+.09*abs(f),-.067+.337*f]
 if(phone)elbow=[.422,Y+.289,-.158]
 b.ball(...shoulder,.191,.209,.204,shirt)
 b.limb(shoulder,elbow,.164,shirt);b.ball(...elbow,.15,.157,.15,shirt)
 b.limb(elbow,hand,.119,k);b.ball(...hand,.117,.154,.124,k)
 if(phone)b.soft(.177,Y+.644,-.07,.028,.183,.09,ink)
 }}
function dog(b,n,t){
 let cat=n.kind==='cat',coat=cat?0x92664a:0xbf853e,paw=cat?0x342e32:0xf2dab0,scale=cat?.69:1
 let X=n.x,Z=n.z
 b.group(X,level(n),Z,n.a)
 let phase=t*(n.fly?21:6)+n.seed*6
 b.ball(0,.39*scale,0,.32*scale,.37*scale,.77*scale,coat)
 b.ball(0,.56*scale,-.314*scale,.31*scale,.39*scale,.32*scale,coat)
 b.ball(0,.67*scale,-.392*scale,.36*scale,.344*scale,.348*scale,coat)
 b.ball(0,.626*scale,-.541*scale,.213*scale,.146*scale,.193*scale,paw)
 b.ball(0,.65*scale,-.633*scale,.089*scale,.069*scale,.048*scale,ink)
 b.add('rod',0,.505*scale,-.324*scale,.326*scale,.061*scale,.348*scale,0xd64639)
 for(let s of [-1,1]){
 b.add('cone',s*.131*scale,.815*scale,-.339*scale,.14*scale,.201*scale,.121*scale,coat,'matte',0,0,-s*.33)
 b.ball(s*.082*scale,.705*scale,-.538*scale,.044*scale,.043*scale,.044*scale,ink)
 for(let j of [-1,1]){
 let a=[s*.092*scale,.335*scale,j*.236*scale],f=[a[0],.065*scale,(j*.236+sin(phase)*j*s*.075)*scale]
 b.limb(a,f,.092*scale,coat);b.ball(...f,.098*scale,.124*scale,.148*scale,paw)
 }}
 b.limb([0,.42*scale,.3*scale],[sin(phase)*.081,.663*scale,.608*scale],.068*scale,coat)
}

export function animal(b,n,t){
 if(n.kind==='dog'||n.kind==='cat')return dog(b,n,t)
 let bird=n.kind==='bird',f=n.fly>0
 b.detail=true;b.group(n.x,level(n)+(bird&&f?sin(n.fly*1.96)*2:0),n.z,n.a)
 if(bird){
 b.ball(0,.159,0,.175,.193,.32,0x728396)
 b.ball(0,.243,-.094,.139,.198,.16,0x305b65)
 b.ball(0,.32,-.13,.124,.133,.127,0x48515f)
 b.add('cone',0,.314,-.21,.04,.078,.049,0xe6ba78,'matte',-PI/2)
 b.ball(0,.158,.172,.139,.058,.193,0x364050)
 for(let s of [-1,1]){
 b.ball(.052*s,.337,-.153,.019,.019,.019,0xf99722)
 b.ball((f?.149:.068)*s,.177,.024,f?.35:.083,.077,.256,0x586579,'matte',0,0,f?sin(t*22)*s:0)
 b.limb([s*.041,.091,0],[s*.045,.008,-.014],.014,0xd05e40)
 }}else{
 b.ball(0,.067,0,.12,.12,.217,0x837474)
 b.ball(0,.068,-.101,.102,.093,.139,0x978685)
 for(let s of [-1,1]){
 b.ball(s*.04,.119,-.097,.049,.054,.027,0xbb8b86)
 b.ball(s*.035,.082,-.141,.017,.017,.017,ink)}
 b.limb([0,.034,.065],[.063*sin(t*7),.018,.266],.012,0xbd8b8b)
 }}
