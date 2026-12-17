import * as T from 'three'
import {Batch,materials,geometry,vehicleMesh,person,animal} from './models.mjs'
import {sin,cos,abs,min,max,round,floor,PI,hypot,hash,dist,local,light,at,solid,signs,clamp,paints,street,region,cityAt,lake,water,level} from './world.mjs'
const ink=0x203040,white=0xf5ebd7
const schemes=[
 [0xffffea,0xffbda2,0xf5d8a2,0xb7dcce,0xe3eafa],
 [0xb9674c,0xa7583f,0xa28d72,0xc78268,0x95614d],
 [0x819db3,0x8dbdc7,0xbfd2d3,0x7487a2,0x4e758d],
 [0xc6ceca,0xadb5bd,0x8b9b9d,0xc6b29a,0x729198],
 [0xf8c472,0xf49369,0xe8c5a6,0xe9a989,0xe6b666],
 [0xc9a592,0xb4a598,0xf2e5be,0xc5aea3,0xdfd5c3]]
const theme=[0xde6040,0x138978,0xec9852,0x156794,0x144849,0x9b3733,0x746256,0x2d4565]
function texture(w,h,draw){
 let c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
}
function gradient(ctx,y,colors){
 let g=ctx.createLinearGradient(0,0,0,y);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
}
function textures(scene){
 let sky=texture(1024,512,(c,w,h)=>{
 c.fillStyle=gradient(c,h,['#41649d','#8aaed8','#fff0d6','#b6a48b','#4a5365']);c.fillRect(0,0,w,h)
 for(let i=0;i<120;i++){let H=18+hash(i,8)*98;c.fillStyle=i%2?'#505c6f':'#283a55';c.fillRect(i*9,280-H,8,H)}
 })
 sky.mapping=T.EquirectangularReflectionMapping;scene.environment=sky
 const blob=texture(128,128,c=>{
 let r=c.createRadialGradient(64,64,5,64,64,64)
 r.addColorStop(0,'#ffffffcd');r.addColorStop(.48,'#ffffff93');r.addColorStop(1,'#ffffff00')
 c.fillStyle=r;c.fillRect(0,0,128,128)
 })
 materials.shadow=new T.MeshBasicMaterial({map:blob,transparent:true,color:0x101324,depthWrite:false,opacity:.77})
 materials.halo=new T.MeshBasicMaterial({map:blob,transparent:true,blending:T.AdditiveBlending,opacity:.53,depthWrite:false})
 materials.water=new T.ShaderMaterial({uniforms:{clock:{value:0},night:{value:0}},vertexShader:`varying vec3 world;void main(){vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:`varying vec3 world;uniform float clock,night;
 void main(){vec2 p=world.xz;float w=sin(p.x*.51+clock+sin(p.y*.369))+sin(p.y*3.+clock*2.+cos(p.x*.97+clock));float f=pow(max(0.,w*.5),7.);vec3 c=mix(vec3(.006,.185,.25),vec3(.04,.44,.49),w*.22+.5)+vec3(.68,.56,.47)*f;gl_FragColor=vec4(c*(1.-.85*night),1.);
 #include <colorspace_fragment>
 }`})
 const road=texture(512,512,c=>{
 c.fillStyle='#40434c';c.fillRect(0,0,512,512)
 for(let i=0;i<60000;i++){c.fillStyle=i%2?'#ffffff0d':'#0000001a';c.fillRect(hash(i,8)*512,hash(i,3)*512,1.7,1.7)}
 for(let i of [68,139,371,444]){c.fillStyle='#16122039';c.fillRect(i-14,0,28,512)}
 c.fillStyle='#e7e5d7';for(let i of [17,492])c.fillRect(i,0,4,512)
 c.fillStyle='#f0bf50';c.fillRect(251,0,3,512);c.fillRect(258,0,3,512)
 })
 road.wrapT=T.RepeatWrapping;road.repeat.y=3
 materials.road=new T.MeshStandardMaterial({map:road,roughness:.88})
 let paving=texture(512,512,c=>{
 c.fillStyle='#c9bfb1';c.fillRect(0,0,512,512);for(let i=0;i<16;i++)for(let j=0;j<16;j++){
 c.fillStyle='rgba(255,255,255,'+(.14+hash(i,j)*.19)+')';c.fillRect(i*32,j*32,31.25,31.25)}
 })
 materials.paving=new T.MeshLambertMaterial({map:paving})
 for(let i=0;i<8;i++){
 let image=texture(512,96,(ctx,w,h)=>{
 ctx.fillStyle='#'+theme[i].toString(16).padStart(6,'0');ctx.fillRect(0,0,w,h)
 ctx.fillStyle='#fff7dd';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 54px Arial'
 ctx.fillText(signs[i].split('').join(' '),256,50)
 ctx.fillRect(10,9,38,5);ctx.fillRect(464,82,38,5)
 })
 materials['sign'+i]=new T.MeshBasicMaterial({map:image})
 }
 for(let i=0;i<3;i++){
 let tex=texture(512,1024,(ctx,w,h)=>{
 ctx.fillStyle='#fdfcf3';ctx.fillRect(0,0,w,h)
 let n=[4,8,14][i],dy=h/n
 for(let j=0;j<n;j++){
 ctx.fillStyle='#00000020';ctx.fillRect(0,j*dy,w,dy*.075)
 for(let k=0;k<6;k++){
 let x=k*85.33+8,y=j*dy+dy*.14,W=69,H=dy*.675
 ctx.fillStyle='#555966';ctx.fillRect(x-2,y-2,W+4,H+5)
 ctx.fillStyle='#ced6d2';ctx.fillRect(x+1,y+1,W-1,H)
 let g=ctx.createLinearGradient(x,y,x+W,y+H)
 let lit=hash(j,k,77)>.75
 g.addColorStop(0,lit?'#ffe5ab':'#40566c');g.addColorStop(.52,lit?'#f0c699':'#728da2');g.addColorStop(1,lit?'#c28d64':'#233c54')
 ctx.fillStyle=g;ctx.fillRect(x+4,y+3,W-7,H-7)
 ctx.fillStyle='#b9ccce';ctx.fillRect(x+W*.5,y,2,H);ctx.fillRect(x,y+H*.23,W,2)
 ctx.fillStyle='#1f2c392e';ctx.fillRect(x,y,W,H*.16)
 ctx.fillStyle='#fff8e4';ctx.fillRect(x-4,y+H,W+8,4)
 }} })
 let glow=texture(512,1024,(ctx,w,h)=>{
 ctx.fillStyle='#000';ctx.fillRect(0,0,w,h)
 let n=[4,8,14][i],dy=h/n
 for(let j=0;j<n;j++)for(let k=0;k<6;k++){
 let x=k*85.33+8,y=j*dy+dy*.14,H=dy*.675
 if(hash(j,k,77)<.69)continue
 ctx.fillStyle=hash(k,j,45)>.31?'#ffc472':'#a7d6fa'
 ctx.fillRect(x+4,y+3,62,H-7)
 ctx.fillStyle='#241719';ctx.fillRect(x+33,y,3,H);ctx.fillRect(x,y+H*.23,69,2)
 }
 })
 materials['wall'+i]=new T.MeshLambertMaterial({map:tex,emissiveMap:glow,emissive:0xffffff})
 }
 geometry('plane',new T.PlaneGeometry())
 let leaf=new T.PlaneGeometry(1,1,6,2),A=leaf.attributes.position
 for(let i=0;i<A.count;i++){
 let u=A.getX(i)+.5
 A.setXYZ(i,u,sin(u*PI)*.24-u*.27+abs(A.getY(i))*.045,A.getY(i)*sin(u*PI))
 }
 leaf.computeVertexNormals();geometry('palm',leaf);materials.foliage=new T.MeshLambertMaterial({side:T.DoubleSide})
}
function tree(b,x,z,kind,seed,near){
 let h=4+hash(seed,12)*4
 if(kind===3){
 b.add('rod',x,h*.25,z,.39,h*.5,.39,0x594436)
 for(let j=0;j<3;j++)b.add('cone',x,h*(.42+.21*j),z,4-j,h*.58,4-j,[0x174d45,0x215e43,0x2e7053][j])
 }else if(kind===0||kind===4){
 b.add('cone',x,h*.5,z,.48,h,.48,0x80523c,'matte',.078)
 if(near)for(let k=0;k<7;k++)b.add('rod',x,h*.5+k*.46,z+(h*.5+k*.46-h*.5)*.078,.28-k*.014,.063,.28-k*.014,0x654130)
 for(let j=0;j<(near?12:6);j++)b.add('palm',x,h-.1,z+h*.039,2.9+hash(j,seed),j%2?2:4.7,.91,j%2?0x2e8450:0x175842,'foliage',0,j*2.4,.15+sin(j)*.25)
 }else{
 b.add('rod',x,1.9,z,.47,3.8,.47,0x724935)
 for(let j=0;j<4;j++)b.add('rock',x+sin(j*2.1)*1.3,3.8+j*.56,z+cos(j*2.1)*1.38,4,3.68,4,[0x44844c,0x549358,0x316b48,0x89a85b][j])
 }}
function house(b,m,near){
 let {x,z,w,d,h,a,kind:k,col,style}=m,K=schemes[style][col],r=abs(sin(a))>.5?w:d,L=(abs(sin(a))>.5?d:w)*2
 b.group(x,0,z,a)
 let W=L,D=r*2
 b.box(0,(h+3.45)*.5,0,W,h-3.45,D,K,'wall'+(h<17?0:h<33?1:2))
 b.box(0,1.8,0,W,3.6,D,0x2c4958)
 b.box(0,h,0,W+.45,.41,D+.45,0xede1d1)
 b.box(0,h+.84,0,W*.48,1.75,D*.47,0x969da0)
 if(h>19&&col===0){
 b.add('pipe',0,h+3.26,0,W*.82,6.52,D*.82,K,'wall0')
 b.add('pipe',0,h+6.6,0,W*.86,.31,D*.86,0xf6d8b8)
 }else if(h>14&&col===1){
 for(let j=0;j<3;j++){
 b.box(0,h+j*3+1.6,0,W*(.82-.14*j),3.2,D*(.82-.14*j),0x637984)
 b.box(0,h+j*3+3.1,0,W*(.84-.14*j),.18,D*(.84-.14*j),0xffbd82,'flat')
 }
 }else if(h<17&&col>=2){
 b.add('cone',0,h+1.1,0,W*1.32,2.76,D*1.32,style===3?0x44475a:0xaa573d)
 }
 if(h>30){
 b.box(0,h+2,0,W*.5,.15,D*.51,0xffb35d,'flat')
 b.add('rod',1,h+4,0,.135,6,.135,ink)
 b.add('oval',1,h+7,0,.38,.38,.38,0xff3633,'flat')
 }
 if(!near)return
 if(col===0||col===4){
 for(let j=-2;j<=2;j++)for(let side of [-1,1])b.box(j*W/5.15,(h+3.67)/2,side*(r+.18),.34,h-3.68,.37,col===0?0xf7ebd8:0x544e57)
 }
 if(col===3){
 for(let i=6.7;i<h;i+=3.35)b.box(0,i,0,W+.57,.16,D+.57,0x526378)
 }
 if(k===2||k===1){
 b.box(-W*.37,5.41,-r-.78,.13,3.59,1.6,theme[k])
 b.box(-W*.37,5.43,-r-.78,.147,1.46,.38,0xfffcf2,'flat')
 b.box(-W*.37,5.43,-r-.78,.147,.38,1.34,0xfffcf2,'flat')
 }
 b.box(0,3.45,0,W+.62,.25,D+.62,0xffeddb)
 for(let s of [-1,1]){
 b.box(s*W*.495,1.78,0,.41,3.56,D+.26,K)
 b.box(s*W*.495,1.72,0,.44,2.81,D-.37,0x39526a,'glass')
 for(let j of [-1,1])b.box(s*(W*.5-.25),h*.5,j*(r-.22),.65,h,.58,K)
 if((style===0||style===4||k===2)&&h<30)for(let y=6.9;y<h;y+=3.35){
 b.box(0,y,s*(r+.32),W*.97,.18,.94,0xf8eddf)
 b.box(0,y+.54,s*(r+.76),W*.967,.93,.055,0x557483,'glass')
 b.box(0,y+1.04,s*(r+.76),W*.974,.07,.092,0xddd5bb)}
 b.box(0,1.52,s*(r+.06),W-.84,2.8,.088,0x365466,'glass')
 for(let j=-3;j<=3;j++)b.box(j*W/7.4,1.62,s*(r+.14),.106,3.05,.14,0xd3c2b9)
 }
 b.box(0,1.44,-r-.18,2.45,2.85,.29,ink)
 b.box(0,1.39,-r-.35,2.11,2.62,.066,0x875238)
 for(let j of [-1,1]){
 b.box(j*.52,1.61,-r-.394,.88,1.93,.041,0xe8b16b,'glass')
 b.box(j*.16,1.34,-r-.459,.046,.53,.066,0xffdfa1,'flat')
 b.box(j*1.49,2.11,-r-.18,.16,.69,.19,0xffebb2,'flat')
 }
 b.box(0,.147,-r-.47,2.95,.25,1.1,0x918579)
 b.box(0,3.35,-r-.39,5.61,.96,.32,theme[k])
 b.add('plane',0,3.35,-r-.561,5.41,.93,1,0xffffff,'sign'+k,0,PI)
 if(k===0||k===3)for(let j=-6;j<=6;j++)b.box(j*.61,2.82,-r-.84,.62,.155,1.68,j%2?theme[k]:white,'matte',-.21)
}
function roads(b,m){
 let {x,z,urban,T}=m
 b.group(x,0,z)
 if(urban){
 b.box(0,.029,0,48,.171,48,0xe4ddcc,'paving')
 if(m.park)b.box(0,.119,0,42,.059,42,0x638d54)
 }
 let sides=urban?[0,1]:[]
 for(let a of sides){
 let X=x-(a?0:32),Z=z-(a?32:0)
 b.group(X,0,Z,a*PI/2)
 b.add('plane',0,.015,0,16,48,1,0xffffff,'road',-PI/2)
 for(let j of [-1,1])for(let n=-6;n<=6;n++)b.box(n,.028,j*22.75,.48,.012,1.97,0xe6e1d3)
 }
 if(!urban){
 for(let sign of [-1,1]){
 if(sign===1&&x+sign*32===T.x){b.group(T.x,0,z);b.add('plane',0,.011,0,16,64,1,0xffffff,'road',-PI/2)}
 if(sign===1&&z+sign*32===T.z){b.group(x,0,T.z);b.add('plane',0,.012,0,64,16,1,0xffffff,'road',-PI/2,PI/2)}
 }}
 if(urban){
 b.group(x-32,0,z-32);b.box(0,-.024,0,16,.061,16,0x454953)
 }
}
function nature(b,lakePoint,t){
 let {x,z}=lakePoint
 for(let s of [-1,1]){
 b.group(x+178*s,0,z)
 b.add('plane',0,.028,0,336,212,1,0xffffff,'water',-PI/2)
 b.box(0,-.071,0,361,.15,239,0xf2d092)
 for(let j of [-1,1])for(let n=-4;n<5;n++){
 let u=x+178*s+31*n,w=z+j*112
 b.group(u,0,w,n*.712)
 b.add('rod',0,1.21,0,.088,2.4,.088,white)
 b.add('cone',0,2.4,0,3.55,.91,3.55,n%2?0xd84747:0xf9c049)
 b.soft(.7,.19,1.4,.95,.27,2.3,white)
 b.soft(.7,.56,2.38,.95,.84,.16,white,'matte',-.52)
 }
 for(let n=0;n<3;n++){
 let u=x+s*(62+99*n+12*sin(t*.09+n)),w=z+sin(t*.084+3*n)*57
 b.group(u,.38+.093*cos(t*2+n),w,1.3,0,.08*sin(t+n))
 b.ball(0,-.13,0,3.16,1.94,9.25,white)
 b.soft(0,.61,0,2.52,.62,5.3,0x214158,'glass')
 b.box(0,.98,0,2.62,.12,5.41,white)
 b.add('rod',0,5.25,.25,.115,9,.115,ink)
 b.add('cone',0,5.1,-1.47,.74,7.88,3.79,n%2?0xf9eee5:0xff9f58,'matte',.25)
 }}
 b.group(x,0,z)
 for(let s of [-1,1])for(let j=-5;j<=5;j++){
 b.add('rod',s*9,.52,j*19,.16,1.02,.16,ink)
 b.box(s*9,1.03,j*19,.17,.13,17,white)
 }
}
function marina(b,g){
 let m=g.boat,hero=g.sailing
 if(!m)return
 b.group(m.x,.18+.068*sin(g.time*3),m.z,m.a,.034*sin(g.time*2),hero?m.turn*.17:0)
 b.detail=true
 b.ball(0,.13,0,1.55,.65,3.5,0xd66a33,'paint')
 b.ball(0,.24,-.62,1.28,.68,2.21,0xeaf0ee,'paint')
 b.soft(0,.55,.49,.79,.32,1.5,ink)
 b.limb([0,.44,-.72],[0,1.12,-.49],.13,ink)
 b.limb([-.52,1.12,-.49],[.52,1.12,-.49],.078,ink)
 if(hero){
 b.ball(0,1.13,0,.51,.84,.39,0x168581,'matte',-.28)
 b.soft(0,1.08,.17,.367,.473,.18,ink)
 b.box(0,1.132,.269,.298,.061,.035,0xf6a736)
 b.ball(0,1.66,-.16,.33,.41,.35,0xc58b66)
 b.ball(0,1.81,-.15,.38,.225,.39,ink)
 for(let s of [-1,1]){
 b.limb([s*.22,1.39,-.08],[s*.41,1.14,-.49],.141,0x288a87)
 b.limb([s*.22,.84,.2],[s*.42,.54,-.22],.19,ink)
 b.limb([s*.42,.54,-.22],[s*.48,.29,.12],.16,ink)
 }
 if(abs(m.v)>5)for(let i=0;i<20;i++)b.ball(sin(i)*(.73+i*.065),.012,.73+i*.2,.36,.076,.57,0xcbf3f5)
 }}

function room(b,k){
 b.group()
 b.box(0,-.18,0,10,.36,10,0xc5a985,'paving')
 for(let j of [-1,1]){
 b.box(j*4.88,1.92,0,.24,4,10,0xe1d0b6)
 b.box(0,1.92,j*4.88,10,4,.24,j<0?theme[k]:0xe6d7bd)
 b.box(j*2.9,3.75,0,1.55,.09,1.55,0xffecc9,'flat')
 b.box(j*4.26,.81,0,.79,1.66,4,0x62442f)
 for(let i=0;i<9;i++)b.add('rod',j*4.26,1.88,i*.414-1.6,.24,.52,.24,paints[i])
 b.box(j*4.75,2.26,2.75,.034,1.66,2.61,0x91ceea,'flat')
 b.soft(j*3.71,.56,2.92,1.18,.79,1.94,theme[k])
 b.soft(j*4.19,1.02,2.92,.34,1.12,1.98,theme[k])
 }
 b.box(0,3.98,0,10,.13,10,0xe7d9bd)
 b.box(0,1.47,4.7,2.35,2.96,.14,0x774832)
 b.box(0,.52,-2.91,6,1.04,.92,0x754836)
 b.box(0,1.08,-2.91,6.1,.12,1.05,white)
 for(let i=0;i<4;i++){
 let X=-1.87+i*.24
 b.add('rod',X,1.294,-2.91,.158,.303,.158,i%2?theme[k]:white)
 b.add('rod',X,1.461,-2.91,.174,.046,.174,ink)
 }
 for(let s of [-1,1]){
 b.add('cone',s*3.86,.42,-3.95,.76,.82,.76,0xb67048,'matte',PI)
 for(let n=0;n<9;n++)b.ball(s*3.86+sin(n*2)*.21,1.24,-3.95+cos(n*2)*.21,.17,1.41,.18,0x387652,'matte',cos(n*2)*.54,0,-sin(n*2)*.54)
 }
 b.box(0,.011,1.71,3.8,.019,1.4,theme[k])
 b.box(0,.021,1.71,3.63,.011,1.27,0xd0b897)
 b.box(1.5,1.41,-2.88,.84,.54,.12,ink)
 b.add('plane',0,2.64,-4.73,3.6,.68,1,0xffffff,'sign'+k)
 if(k===6||k===2){b.soft(0,.35,-.84,2.16,.73,2.28,white);b.soft(0,.75,-.53,2.21,.23,1.52,0x456789)}
 else for(let j of [-1,1]){b.add('rod',2*j,.81,0,1.19,.12,1.19,0x8e5e3a);b.add('rod',2*j,.4,0,.18,.8,.18,ink)}
}
function ferris(b,x,z,t){
 b.group(x,0,z,.53)
 for(let s of [-1,1])b.limb([s*11,0,0],[0,20,0],.67,white)
 for(let j=0;j<28;j++){
 let a=j*PI/14+t*.12,e=a+PI/14
 let p=[16*sin(a),20+16*cos(a),0]
 b.limb(p,[16*sin(e),20+16*cos(e),0],.18,0xffbc53,'rod','flat')
 if(j%2===0){b.limb([0,20,0],p,.08,white);b.soft(p[0],p[1]-1,0,2.25,1.58,2,paints[j%11]);b.box(p[0],p[1]-.23,0,2.32,.16,2.08,0xffedad,'flat')}
 }}
export class Renderer{
 constructor(canvas,g){
 this.g=g
 const R=this.r=new T.WebGLRenderer({canvas,antialias:!!g.s.quality,powerPreference:'high-performance',preserveDrawingBuffer:/Android/.test(navigator.userAgent)})
 R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap
 const s=this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(63,1,.075,760)
 s.fog=new T.FogExp2(0xf7ceb6,.0065)
 this.hemi=new T.HemisphereLight(0xfff8ea,0xb0a091,1.85)
 this.sun=new T.DirectionalLight(0xffe6c1,2.27)
 s.add(this.hemi,this.sun,this.sun.target)
 this.sun.castShadow=true;this.sun.shadow.mapSize.set(1024,1024)
 Object.assign(this.sun.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:1,far:190})
 this.sun.shadow.camera.updateProjectionMatrix();this.sun.shadow.normalBias=.035;this.sun.shadow.bias=-.00032
 this.lamp=new T.SpotLight(0xffe3a2,0,39,.63,.54,1.24);s.add(this.lamp,this.lamp.target)
 this.inside=new T.PointLight(0xffe4be,24,16,1.4);this.inside.position.set(0,3,0);s.add(this.inside)
 textures(s)
 this.fixed=new Batch(s);this.moving=new Batch(s)
 let plane=new T.Mesh(new T.PlaneGeometry(1400,1400),new T.MeshLambertMaterial({color:0x729452}))
 plane.rotation.x=-PI/2;plane.position.y=-.062;plane.receiveShadow=true;s.add(plane);this.floor=plane
 let sky=new T.Mesh(new T.SphereGeometry(640,36,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{low:{value:new T.Color()},high:{value:new T.Color()},night:{value:0},clock:{value:0}},
 vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 ray;uniform vec3 low,high;uniform float night,clock;
 float noise2(vec2 uv){return fract(sin(dot(uv,vec2(23.17,71.9)))*31254.23);}
 float n(vec2 p){vec2 u=fract(p);u=u*u*(3.-2.*u);vec2 i=floor(p);return mix(mix(noise2(i),noise2(i+vec2(1,0)),u.x),mix(noise2(i+vec2(0,1)),noise2(i+1.),u.x),u.y);}
 void main(){vec3 v=normalize(ray);float a=max(.0,v.y);
 vec3 c=mix(low,high,smoothstep(.0,.63,a));vec2 p=v.xz/(a+.02)*2.+clock*.008;
 float cloud=n(p)*.5+.28*n(p*2.1)+.14*n(p*5.)+.08*n(p*11.);
 c=mix(c,vec3(1.,.924,.859),smoothstep(.48,.79,cloud)*smoothstep(.03,.24,a)*.67*(1.-night*.95));
 float d=distance(v,normalize(vec3(-.055,.18,-1.)));
 c+=mix(vec3(1.,.59,.18),vec3(.27,.34,.45),night)*(pow(max(0.,1.-d),7.)*.6+1.-smoothstep(.041,.044,d));
 c+=night*step(.9985,noise2(floor(v.xy*454.)))*smoothstep(.1,.45,a);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}))
 s.add(sky);this.sky=sky
 this.resize()
 }
 resize(){
 const w=innerWidth,h=innerHeight
 this.r.setPixelRatio(min(devicePixelRatio,(this.g.s.quality?1440:800)/max(w,h)))
 this.r.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
 this.r.shadowMap.enabled=!!this.g.s.quality;this.key=''
 }
 build(){
 let b=this.fixed,g=this.g,p=g.p
 b.begin();b.detail=false;this.lights=[];this.wheels=[];this.lamps=[]
 this.floor.visible=!g.room
 if(g.room){b.detail=true;room(b,g.room.kind);b.end();return}
 let all=local(p,g.s.quality?4:2)
 for(let m of all){
 let {x,z,T,urban}=m,D=hypot(x-p.x,z-p.z),near=D<(g.s.quality?116:78)
 roads(b,m)
 for(let h of m.lots)house(b,h,near)
 b.group()
 if(urban){
 if(m.wheel)this.wheels.push(m)
 if(near){
 for(let s of [-1,1]){
 this.lamps.push({x:x+26*s,z:z-11});tree(b,x+21*s,m.wheel?z+8:z+1,T.style,m.id+s,true);tree(b,x-5,z+21*s,T.style,m.id+s*4,true)
 b.add('rod',x+22*s,3,z-11,.151,6,.151,ink)
 b.limb([x+22*s,5.92,z-11],[x+26*s,6.51,z-11],.13,ink)
 b.box(x+26*s,6.43,z-11,1.4,.13,.45,0xffefb2,'flat')
 b.add('rod',x+21*s,.67,z+6,.68,1.22,.68,0x324743)
 b.box(x+21*s,.66,z+12,.77,.13,2.65,0xa26b47)
 b.box(x+20.69*s,1.06,z+12,.14,.72,2.65,0x915237)
 for(let n of [-1,1])b.box(x+21*s,.32,z+12+n,.16,.64,.14,ink)
 }
 let X=x-32,Z=z-32
 for(let j=0;j<4;j++){
 let a=j*PI/2,u=at({x:X,z:Z},a,-8.6,8.52)
 b.group(u.x,0,u.z,a);b.add('rod',0,2.06,0,.126,4.12,.126,ink)
 b.box(0,3.64,0,.54,1.46,.46,ink);this.lights.push({...u,X,Z,a,axis:j%2})
 }
 b.group()
 }
 if(m.park&&near){
 b.box(x,.157,z,39,.019,2.4,0xd1ad85)
 b.box(x,.159,z,2.4,.021,39,0xd1ad85)
 for(let n=0;n<11;n++){
 let X=x+16*sin(n*6.28/11),Z=z+16*cos(n*6.28/11)
 b.add('rock',X,.59,Z,2.4,1.1,1.73,0x397047)
 for(let j=0;j<5;j++)b.add('oval',X+cos(j*2.4)*.68,1.08,Z+sin(j*2.4)*.52,.245,.18,.22,j%2?0xff8355:0xffdd9b)
 }
 }
 if(m.park)for(let i=0;i<8;i++)tree(b,x+17*sin(i*2.4),z+17*cos(i*2.4),T.style,m.id+i,near)
 }else{
 if(abs(x-T.x)<398&&abs(z-lake(T).z)<157)continue
 for(let k=0;k<6;k++){
 let u=x+hash(m.id,k)*40-20,w=z+hash(k,m.id)*40-20
 tree(b,u,w,T.style===0?3:T.style,m.id+k,near)
 }
 if(hash(m.i,m.j,81)>.65)b.add('rock',x,1.2,z,7,5,6,0xa19986)
 }}
 b.group()
 for(let n=0;n<28;n++){
 let a=n*PI/14,d=353+hash(n,7)*85
 b.add('rock',p.x+sin(a)*d,-35,p.z+cos(a)*d,230,145+hash(n,3)*138,193,0x6a7281)
 }
 b.end()
 }
 render(menu=false,intro=0){
 let g=this.g,p=g.p,c=g.car,t=g.time,high=g.s.quality,cam=this.camera,s=this.scene
 let key=g.room?'room'+g.room.id:floor(p.x/32)+':'+floor(p.z/32)+':'+high
 if(key!==this.key){this.key=key;this.build()}
 let h=g.s.hour,night=clamp((abs(h-12)-5.8)/1.8,0,1),evening=clamp((abs(h-12)-3)/2.3,0,1),wet=g.s.weather
 let low=new T.Color(0xaccfe8).lerp(new T.Color(0xffc19b),evening).lerp(new T.Color(0x263355),night)
 if(wet)low.lerp(new T.Color(0x9eabbc),.51*(1-night))
 let uni=this.sky.material.uniforms
 uni.low.value.copy(low);uni.high.value.set(wet?0x42617c:0x427ec9).lerp(new T.Color(0x111931),night);uni.clock.value=t;uni.night.value=night
 s.fog.color.copy(low);s.fog.density=wet===2?.019:wet?.011:high?.0067:.009
 this.hemi.intensity=g.room?1.64:1.75-1.23*night
 this.hemi.color.set(0xfff9f2).lerp(new T.Color(0x9bbdff),night)
 this.sun.intensity=g.room?.18:((wet?.85:2.33)*(1-.9*night))
 this.sun.position.set(p.x-34,50,p.z-32);this.sun.target.position.set(p.x,0,p.z)
 this.inside.visible=!!g.room;this.sky.visible=!g.room
 materials.water.uniforms.clock.value=t;materials.water.uniforms.night.value=night
 materials.road.roughness=wet===1?.32:.88
 for(let i=0;i<3;i++)materials['wall'+i].emissiveIntensity=night*1.16
 this.floor.position.x=p.x;this.floor.position.z=p.z
 let B=this.moving;B.begin()
 if(g.room){
 person(B,{x:.61,z:-3.86,a:PI,walk:0,pace:0,style:g.room.kind,indoor:true},false,true,t)
 }else{
 let lk=lake(g.city)
 if(dist(p,lk)<632){nature(B,lk,t);marina(B,g)}
 if(night>.08){
 materials.halo.opacity=.55*night
 B.group()
 for(let q of this.lamps)if(dist(p,q)<75){
 B.add('plane',q.x,.055,q.z,10,.1+15,1,0xffb05a,'halo',-PI/2)
 B.add('plane',q.x,6.41,q.z,3.46,3.46,1,0xffd791,'halo',0,-g.cam)
 }}
 for(let w of this.wheels)ferris(B,w.x,w.z,t)
 for(let l of this.lights){
 let state=light(l.X,l.Z,t,l.axis)
 B.group(l.x,0,l.z,l.a)
 for(let i=0;i<3;i++)B.add('oval',0,4.09-i*.44,.234,.33,.33,.12,state===['red','amber','green'][i]?[0xff263c,0xffb915,0x4bff94][i]:0x36393e,'flat')
 }
 for(let v of g.cars.concat(g.ai)){
 v.night=night>.4;let d=dist(p,v)
 if(d>20&&!menu&&(v.x-p.x)*sin(g.cam+g.orbit)-(v.z-p.z)*cos(g.cam+g.orbit)<-10)continue
 if(d<(high?98:57))vehicleMesh(B,v,d<(high?29:13),false,t)
 }
 for(let n of g.officers)person(B,n,false,true,t)
 for(let n of g.npc){let d=dist(p,n);if(d<(high?49:26))person(B,n,false,d<(high?17:9),t)}
 for(let n of g.fauna)if(dist(p,n)<24)animal(B,n,t)
 for(let m of g.tracks){B.group(m.x,.056,m.z,m.a);for(let sign of [-1,1])B.box(sign*.79,0,0,.21,.014,1.42,ink)}
 for(let r of g.ramps)if(dist(r,p)<120){
 B.group(r.x,0,r.z);B.box(0,.638,0,4,.12,8,0x394659,'matte',.16)
 for(let n of [-1,1])B.box(n*1.86,.728,0,.133,.066,8,0xffb126,'flat',.16)
 }
 for(let r of g.service)if(dist(r,p)<110){
 B.group(r.x,.075,r.z,t);B.box(0,1.22,0,1.48,.39,.39,0x30ed97,'flat');B.box(0,1.22,0,.39,1.48,.39,0x30ed97,'flat')
 }
 for(let gem of g.gems)if(dist(gem,p)<105&&!g.s.gems.includes(gem.id)){
 B.group(gem.x,1.3+sin(t*3)*.21,gem.z,t)
 B.add('rock',0,0,0,.77,1.22,.77,0x51e9ef,'flat')
 }
 if(g.target&&dist(g.target,p)<165){
 let q=g.target;B.group(q.x,1.9+sin(t*3)*.28,q.z,t)
 B.add('cone',0,.41,0,.83,1.14,.83,0xffc33e,'flat',PI)
 if(g.s.story&&[2,3].includes(g.s.chapter))B.add('ring',0,.72,0,6.8,6.8,1.6,0xffcf46,'flat',0,-t+PI/2)
 }
 if(wet===1){
 B.group(p.x,0,p.z)
 for(let i=0;i<(high?294:96);i++)B.box(sin(i*47)*10,11-(i*.371+t*14)%11,cos(i*13)*10,.011,.39,.011,0xa0b2ca,'flat',0,0,.16)
 }
 }
 if(c){c.night=night>.4;vehicleMesh(B,c,true,true,t)}
 else if(!g.sailing)person(B,{...p,indoor:!!g.room,style:g.s.outfit},true,true,t)
 B.end()
 let a=g.cam+g.orbit,back=g.room?2.45:c?[6.9,10.6,4.86][g.view]+(c.L-4)*.5:[3.94,6,2.31][g.view]
 let height=g.room?2.03:c?[2.86,5.37,1.71][g.view]+(c.H-1.22)*.9+c.air*.78:[1.89,3.36,1.66][g.view]+p.y*.41
 let tilt=(g.room?.265:c?[.184,.38,.093][g.view]:[.121,.27,.12][g.view])+g.pitch
 if(menu&&!g.room){
 a=g.cam-.59+intro*.68
 back=5.1+intro*13;height=1.48+intro*13;tilt=.03+intro*.54
 }
 if(!g.room)for(let f=.3;f<back;f+=.37)if(solid(at(p,a,-f),.2)){back=max(.25,f-.31);break}
 let eye=at(p,a,-back)
 if(g.room){eye.x=clamp(eye.x,-4.54,4.54);eye.z=clamp(eye.z,-4.54,4.54)}
 
 cam.position.set(eye.x,height,eye.z)
 cam.rotation.set(-tilt,-a,c&&c.boost?.012*sin(t*9):0,'YXZ')
 cam.fov=c&&c.boost?71:menu?54:62;cam.clearViewOffset()
 if(menu&&innerWidth>innerHeight)cam.setViewOffset(innerWidth,innerHeight,-innerWidth*.17,0,innerWidth,innerHeight)
 cam.updateProjectionMatrix()
 this.sky.position.copy(cam.position)
 this.lamp.intensity=c?night*158:0
 if(c){
 let q=at(c,c.a,c.L*.51),l=at(c,c.a,16)
 this.lamp.position.set(q.x,.81,q.z);this.lamp.target.position.set(l.x,0,l.z)
 }
 this.r.render(s,cam)
 }
}
