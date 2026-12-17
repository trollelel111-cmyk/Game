export const {sin,cos,hypot,abs,min,max,round,floor,PI,atan2}=Math
export const clamp=(n,l,h)=>max(l,min(n,h)),wrap=a=>atan2(sin(a),cos(a)),dist=(u,v)=>hypot(u.x-v.x,u.z-v.z)
export const forward=a=>({x:sin(a),z:-cos(a)}), side=a=>({x:cos(a),z:sin(a)})
export const at=(p,a,d,r=0)=>({x:p.x+d*sin(a)+r*cos(a),z:p.z-d*cos(a)+r*sin(a)})
export const bearing=(p,q)=>atan2(q.x-p.x,p.z-q.z)
export function hash(i,j,n=1){
 let h=Math.imul(i,1597334677)^Math.imul(j,3812015801)^Math.imul(n,2798796415)
 h=Math.imul(h^h>>>16,0x7feb352d);h=Math.imul(h^h>>>15,0x846ca68b)
 return ((h^h>>>16)>>>0)/4294967296
}
export const cell=64,spacing=5120,edge=52500
export const street=n=>round(n/cell)*cell, townAxis=n=>clamp(round(n/spacing),-10,10)
const names=['Лагуна','Коста','Сан-Мира','Альба','Рокко','Солана','Кедровск','Терра','Эль-Пино','Нева','Вега','Вилья','Эстель','Маяк','Лиман','Корал','Ривьера','Арка','Каскад','Сиена','Луна']
const endings=['','Восток','Дельта','Сады','Холмы','Виста','Высоты','Парк','Роща','Ключи','Поляна','Бриз','Каньон','Озёра','Сити','Край','Река','Лес','Долина','Ручей','Юг']
export const styles=['Пальмовый берег','Кирпичные кварталы','Стеклянный центр','Северные сосны','Солнечный юг','Старые улицы']
export function town(i,j){
 let style=i===0&&j===0?0:((i*5+j*7)%6+6)%6
 let size=!i&&!j?16:6+floor(hash(i,j,7)*12)
 return {x:i*spacing,z:j*spacing,i,j,style,size,name:(names[(i+21)%21]+' '+endings[(j+21)%21]).trim(),id:i+','+j}
}
export const region=p=>town(townAxis(p.x),townAxis(p.z))
export const venues=['Кафе','Аптека','Отель','Магазин','Автосалон','Мастерская','Квартира','Офис']
export const signs=['CAFÉ','MED +','HOTEL','MARKET','MOTORS','GARAGE','CASA','STUDIO']
const cache=new Map()
export function block(i,j){
 const id=i*10000+j
 if(cache.has(id))return cache.get(id)
 let x=i*64+32,z=j*64+32,T=region({x,z}),dx=abs(x-T.x),dz=abs(z-T.z)
 let ring=max(dx,dz)/64,urban=ring<T.size,central=ring<T.size*.42
 const plaza=urban&&((i===0&&j===0)||hash(i,j,12)<.065)
 const lots=[]
 let wheel=(x-T.x===32&&z-T.z===32)
 const park=plaza||wheel
 if(!park&&urban){
 for(let q=0;q<4;q++){
 let s=q%2?1:-1,d=q>1?1:-1
 let X=x+11*s,Z=z+11*d,W=7+hash(i,j,q+20)*3,D=7+hash(i,j,q+26)*3
 let height=central?3+floor(hash(i,j,q+32)**2*(T.style===2?23:13)):1+floor(hash(i,j,q+32)*4)
 let kind=floor(hash(i,j,q+50)*8)
 if(i===-1&&j===0)kind=[7,0,6,3][q]
 if(i===0&&j===-1)kind=[1,4,5,2][q]
 if(i===-1&&j===-1)kind=[3,6,4,7][q]
 if(i===-1&&j===0&&q===1)height=3
 let axis=q===1||q===2?'x':'z'
 let a=axis==='x'?s*PI/2:d===1?PI:0
 let door=at({x:X,z:Z},a,(axis==='x'?W:D)+.85)
 lots.push({x:X,z:Z,w:W,d:D,h:height*3.35+1,kind,a,door,id:id+':'+q,style:T.style,col:floor(hash(i,j,q+60)*5)})
 }}
 const b={id,x,z,i,j,T,urban,central,park,wheel,lots,
 ns:urban||abs(x-T.x)===32,ew:urban||abs(z-T.z)===32}
 if(cache.size>1200)cache.clear()
 cache.set(id,b);return b
}
export function local(p,r=2){
 let l=[],i=floor(p.x/64),j=floor(p.z/64)
 for(let m=i-r;m<=i+r;m++)for(let n=j-r;n<=j+r;n++)l.push(block(m,n))
 return l
}
export function solid(p,r=.32){
 if(max(abs(p.x),abs(p.z))+r>edge)return true
 let b=block(floor(p.x/64),floor(p.z/64))
 return b.lots.some(t=>abs(p.x-t.x)<t.w+r&&abs(p.z-t.z)<t.d+r)
}
export function cityAt(p){
 let t=region(p)
 return max(abs(p.x-t.x),abs(p.z-t.z))<64*t.size
}
export function paved(p){
 const T=region(p),dx=abs(p.x-T.x),dz=abs(p.z-T.z)
 return min(dx,dz)<8||max(dx,dz)<T.size*64+8&&min(abs(p.x-street(p.x)),abs(p.z-street(p.z)))<8
}
// Each phase has a short interval during which both directions stop.
export function light(x,z,t,axis){
 let k=(t+floor(hash(round(x/64),round(z/64),121)*16)+(axis?9:0))%18
 return k<6.9?'green':k<8?'amber':'red'
}
export const fleet=[
 ['Vega GT',4.72,2,1.34,38,8.2,1800,'sport'],
 ['Canyon 4×4',4.95,2.1,1.92,32,6.1,2100,'suv'],
 ['Rift RS',4.88,2.09,1.17,55,11.3,4400,'sport'],
 ['Metro',3.76,1.77,1.55,29,6,700,'hatch'],
 ['Dune',5.51,2.09,1.94,36,6.4,1950,'pickup'],
 ['Atlas',5.7,2.16,2.56,27,4.7,1350,'van'],
 ['Solar Taxi',4.81,1.98,1.55,35,7.3,1250,'sedan'],
 ['Pulse',2.24,.8,1.21,48,10.8,900,'bike'],
 ['Coast Bus',8.62,2.5,3.04,23,3.3,3000,'bus'],
 ['Volt',4.33,1.89,1.5,42,9.3,2600,'hatch'],
 ['Patrol',4.94,2,1.56,45,9,0,'police'],
 ['Mirage',4.46,1.96,1.12,49,10,3600,'roadster'],
 ['Trail',2.32,.82,1.37,39,9.3,1150,'bike'],
 ['Pacific',5.45,2.03,1.54,39,6.9,2200,'classic']
]
export const paints=[0xe13624,0x1bb9ba,0xffbd18,0x8155d8,0xeaf0ff,0x191f31,0xb8db23,0xcb4479,0x1e6acb,0x147457,0x839bb1,0x782035]
export function vehicle(p,a,type,color,owner='public'){
 const [,L,W,H,top,power]=fleet[type]
 return {...p,a,type,color,owner,L,W,H,top,power,v:0,turn:0,slip:0,spin:0,hp:100,nitro:100,air:0,vy:0,travel:0,boost:false}
}
export function obstruct(car,p=car,a=car.a){
 for(let k of [-1,0,1])if(solid(at(p,a,k*(car.L-car.W)*.5),car.W*.52))return true
 return false
}
export function insideCar(p,c,extra=0){
 let dx=p.x-c.x,dz=p.z-c.z
 return abs(dx*cos(c.a)+dz*sin(c.a))<c.W*.5+extra&&abs(dx*sin(c.a)-dz*cos(c.a))<c.L*.5+extra
}
export const ramps=[{x:3,z:-101},{x:195,z:-160},{x:-125,z:35},{x:387,z:158},{x:-381,z:-287},{x:67,z:30}]
export const service=[{x:-64,z:64},{x:320,z:128},{x:384,z:-384},{x:-384,z:384},{x:-256,z:0},{x:128,z:384}]
export const gems=Array.from({length:36},(_,i)=>({x:(i%6-3)*128+5,z:(floor(i/6)-3)*128-5}))
export function nearbyFeature(p,list){
 let T=region(p)
 return list.map((v,id)=>({x:T.x+v.x,z:T.z+v.z,id:T.id+':'+id}))
}
export function nearest(p,arr,r=Infinity,test=()=>true){
 let best
 for(let q of arr){let d=dist(q,p);if(d<r&&test(q)){best=q;r=d}}
 return best
}

// A lake crossed by a north-south causeway outside each town.
export function lake(t){
 const direction=t.j===10?-1:1
 return {x:t.x,z:t.z+direction*(t.size+3)*64}
}
export function water(p,T=region(p)){
 const l=lake(T),dx=abs(p.x-l.x),dz=abs(p.z-l.z)
 return dx>10&&dx<346&&dz<106
}
export function level(p){
 let m=block(floor(p.x/64),floor(p.z/64))
 let r=max(abs(p.x-m.x),abs(p.z-m.z))
 return m.urban&&r<24?(m.park&&r<21?.145:.11):.022
}
