import {objective,storyTick} from './story.mjs'
import {sin,cos,hypot,abs,min,max,round,floor,PI,atan2,clamp,wrap,dist,at,bearing,hash,street,town,region,local,solid,cityAt,paved,light,fleet,vehicle,obstruct,insideCar,ramps,service,gems,nearbyFeature,nearest,venues,lake,water} from './world.mjs'
const approach=(x,y,n)=>x+clamp(y-x,-n,n)
const routes=[
 ['Ночная смена',0,[[64,0,'Забери конверт у почты'],[64,-192,'Отвези конверт в деловой центр'],[-128,-192,'Передай код связному'],[-128,0,'Вернись на набережную']]],
 ['Кольцо',150,[[0,-128,'Старт'],[384,-128,'Восточный поворот'],[384,320,'Сады'],[-320,320,'Старая площадь'],[-320,-128,'Прямая'],[0,-128,'Финиш']]],
 ['Перехват',105,[[0,-64,'Подбери кейс'],[0,-448,'Уходи от патруля'],[-320,-448,'Сверни у моста'],[-320,0,'Доставь кейс']]],
 ['Такси',0,[[64,64,'Забери пассажира'],[192,-128,'Остановка у офиса'],[-192,-128,'Высади у рынка']]],
 ['Дальний рейс',0,[[128,0,'Забери груз'],[1536,0,'Выезд на шоссе'],[3328,0,'Контрольный пункт'],[5120,0,'Сдай груз в соседнем городе']]],
 ['Прогулка',0,[]],
 ['По следам',0,[[0,128,'Встреться с курьером'],[-64,128,'Найди фотоаппарат'],[-64,256,'Отнеси его в студию']]],
 ['Северный экспресс',240,[[0,-256,'Старт на север'],[0,-1856,'Первая застава'],[0,-3648,'Лесная прямая'],[0,-5120,'Северный вокзал']]]
]
export {routes}
const pos=(p,q)=>{p.x=q.x;p.z=q.z}
function avoid(p,others,d){return !others.some(c=>c!==p&&dist(p,c)<d)}
export class Game{
 constructor(old={}){
 this.s={story:false,chapter:0,deal:false,money:0,inventory:{food:1,kit:0,coffee:0},owned:[],gems:[],paint:{},tune:{},best:{},finished:0,jump:0,days:0,cities:[],health:100,energy:100,hour:17.65,weather:0,quality:1,sound:true,outfit:0,mode:0,stage:0,city:[0,0],...old}
 this.p={x:9.75,z:29,a:0,pace:0,walk:0,y:0,vy:0}
 this.s.hour=Number(this.s.hour)||17.65
 this.time=0;this.notice='';this.until=0;this.heat=0;this.heatTime=0;this.reports=[]
 this.car=null;this.last=null;this.room=null;this.pin=null;this.tracks=[];this.cam=0;this.orbit=0;this.pitch=0;this.view=0;this.fx=()=>{};this.persist=()=>{}
 this.cars=[];this.ai=[];this.npc=[];this.fauna=[];this.cool=0;this.rescue=0;this.call=0;this.scare=0;this.refresh=0;this.distance=0
 this.officers=[];this.arrive(town(...this.s.city))
 if(!routes[this.s.mode]||routes[this.s.mode][1])this.s.stage=0
 this.startRoute(this.s.mode,this.s.stage,true)
 this.since=0
 }
 get actor(){return this.car||this.p}
 get target(){return this.pin||objective(this)||this.course[this.s.stage]}
 get city(){return region(this.p)}
 msg(m,seconds=3){this.notice=m;this.until=this.time+seconds}
 save(){this.persist(this.s)}
 pay(n){if(this.s.money<n){this.msg('Нужно ещё $'+(n-this.s.money));return false}this.s.money-=n;return true}
 startRoute(n,k=0,keep=false){
 if(!keep)this.s.story=false
 this.s.mode=n;this.s.stage=k;this.elapsed=0;this.pin=null
 let t=this.city,rx=t.i===10?-1:1,rz=t.j===-10?-1:1
 this.course=routes[n][2].map(([x,z,title])=>({x:t.x+x*rx,z:t.z+z*rz,title}))
 if(k>=this.course.length)this.s.stage=0
 this.save()
 }
 arrive(t){
 this.room=null;this.car=null;this.sailing=false;this.spawnBoat(t);this.officers=[];this.last=null;this.cars=[];this.ai=[];this.npc=[];this.fauna=[]
 Object.assign(this.p,{x:t.x+9.75,z:t.z+29,a:0,y:0,vy:0,swim:false});this.cam=this.orbit=0
 this.s.city=[t.i,t.j]
 if(!this.s.cities.includes(t.id))this.s.cities.push(t.id)
 this.populate(true);this.location=t.id
 }
 spawnBoat(t){
 const l=lake(t);this.boat={x:l.x+12,z:l.z,a:PI/2,v:0,turn:0}
 }
 waterTrip(){
 if(this.heat||this.car||this.room||this.reports.length||this.sailing)return false
 let t=this.city
 if(!this.pay(25))return false
 this.arrive(t);Object.assign(this.p,{x:this.boat.x-3.23,z:this.boat.z,a:PI/2});this.cam=PI/2
 this.ai=[];this.cars=[];this.npc=[];this.fauna=[];this.populate()
 this.startRoute(5,0,true);this.msg('Причал · подойди к гидроциклу');return true
 }
 travel(t){
 if(this.heat||this.reports.length||this.car||this.room||this.sailing){this.msg('Нужно выйти на улицу пешком и снять розыск');return}
 if(!this.pay(60))return
 this.arrive(t);this.startRoute(5,0,true);this.s.hour=(this.s.hour+1.5)%24;this.msg('Прибытие · '+t.name)
 }
 populate(first=false){
 let p=this.p,t=this.city,urban=cityAt(p)
 this.blocks=local(p,2);this.lots=this.blocks.flatMap(b=>b.lots)
 this.ramps=nearbyFeature(p,ramps);this.service=nearbyFeature(p,service);this.gems=nearbyFeature(p,gems)
 this.cars=this.cars.filter(c=>c===this.last||dist(c,p)<195)
 this.ai=this.ai.filter(c=>dist(c,p)<190)
 this.npc=this.npc.filter(n=>dist(n,p)<115)
 this.fauna=this.fauna.filter(n=>dist(n,p)<75)
 this.refresh=.72
 if(first){
 this.cars.push(vehicle({x:t.x+6,z:t.z+24},0,0,0),vehicle({x:t.x+6,z:t.z+40},0,7,9),vehicle({x:t.x-6,z:t.z+15},PI,3,4))
 this.npc.push({x:p.x,z:p.z-8,a:PI,walk:0,state:'walk',style:2,seed:.3})
 this.fauna.push({x:p.x+.85,z:p.z-3,kind:'bird',a:1,fly:0,seed:.5},{x:p.x-1,z:p.z-4,kind:'mouse',a:-1,fly:0,seed:.8})
 }
 for(let b of this.blocks){
 if(!b.urban)continue
 for(let k=0;k<2;k++){
 let q={x:b.x+(k?26:-26),z:b.z+(hash(b.i,b.j,k+92)-.5)*29}
 if(dist(q,p)<138&&(first||dist(q,p)>55)&&avoid(q,this.cars,11)&&(!this.car||dist(q,p)>8)&&!this.cars.some(c=>c.spot===b.id+':'+k)){
 let type=floor(hash(b.i,b.j,103+k)*13);if(type===10)type=13
 let c=vehicle(q,k?0:PI,type,floor(hash(b.i,b.j,105+k)*12));c.spot=b.id+':'+k;this.cars.push(c)
 }}
 }
 for(let n=0;n<160&&this.ai.length<(urban?38:9);n++){
 let h=floor(this.time*9)+n+1,i=street(p.x)+(n%5-2)*64,j=street(p.z)+(floor(n/5)%5-2)*64,a=(n%4)*PI/2
 let u=at({x:i,z:j},a,13+hash(n,h)*37,2.95)
 if(!paved(u)||dist(u,p)>(urban?160:185)||dist(u,p)<(first?18:75)||!avoid(u,this.ai,14)||!avoid(u,this.cars,4)||solid(u,1.3))continue
 let police=this.ai.filter(c=>c.type===10).length<(urban?3:1)
 let type=police?10:floor(hash(h,n,57)*14);if(type===10&&!police)type=9
 let c=vehicle(u,a,type,type===6?2:floor(hash(n,h,4)*10),'traffic')
 c.cruise=9+hash(n,h,251)*6;c.v=5;c.decision=-1;this.ai.push(c)
 }
 if(!urban)return
 for(let i=0;i<120&&this.npc.length<55;i++){
 let h=i+floor(this.time*11),a=i%4*PI/2
 let q=at({x:street(p.x)+(i%3-1)*64,z:street(p.z)+(floor(i/3)%3-1)*64},a,11+hash(i,h,4)*42,9.24)
 if(dist(q,p)<4||dist(q,p)>(first?96:108)||!first&&dist(q,p)<54||!avoid(q,this.npc,2)||solid(q))continue
 this.npc.push({...q,a,walk:0,state:'walk',style:i%8,seed:hash(i,h,5)})
 }
 for(let i=0;i<20&&this.fauna.length<15;i++){
 let q=at(p,i*2.39,8+hash(i,floor(this.time))*53)
 if(!solid(q))this.fauna.push({...q,a:i,kind:['bird','bird','dog','mouse','cat'][i%5],fly:0,seed:hash(i,8)})
 }
 }
 alert(level){
 this.heat=clamp(this.heat+level,1,5);this.heatTime=20+this.heat*8;this.fx('siren')
 this.msg('Розыск · '+'★'.repeat(this.heat)+'   Оторвись от патруля')
 }
 crime(where,level=1){
 let witness=nearest(where,this.npc,35,n=>n.state!=='call')
 let cop=nearest(where,this.ai,48,c=>c.type===10)
 if(cop){this.alert(level);return}
 if(witness){witness.state='call';witness.timer=3.1;this.reports.push({due:this.time+3,level});this.msg('Свидетель звонит в полицию')}
 else {this.reports.push({due:this.time+6,level});this.msg('Сработала сигнализация')}
 }
 context(){
 if(this.sailing)return {key:'dock',label:'Спрыгнуть'}
 if(!this.room&&!this.car&&dist(this.p,this.boat)<4.4)return {key:'ski',label:'Гидроцикл'}
 if(this.car)return {key:'leave',label:'Выйти'}
 if(this.room){
 if(this.p.z>2.65)return {key:'exit',label:'На улицу'}
 return {key:'counter',label:venues[this.room.kind]}
 }
 let c=nearest(this.p,this.cars,4.35)
 let lot=nearest(this.p,this.lots.map(b=>({...b.door,b})),2.55)
 let npc=nearest(this.p,this.npc,2.45)
 if(lot&&(!c||dist(lot,this.p)<dist(c,this.p)))return {key:'door',label:'Войти',b:lot.b}
 if(c)return {key:'drive',label:c.owner==='mine'?'Сесть':'Угнать',c}
 if(npc)return {key:'talk',label:'Говорить',npc}
 return {key:'find',label:'Рядом'}
 }
 use(){
 const r=this.context(),p=this.p
 switch(r.key){
 case 'ski':this.sailing=true;this.p.swim=false;this.p.y=this.p.vy=0;this.p.a=this.cam=this.boat.a;pos(this.p,this.boat);this.orbit=0;return
 case 'dock':{
 if(abs(this.boat.v)>3){this.msg('Сбрось скорость');return}
 this.boat.v=0;this.sailing=false;pos(this.p,at(this.boat,this.boat.a,0,1.66));this.p.swim=water(this.p);return}
 case 'find':{
 let c=nearest(p,this.cars),door=nearest(p,this.lots.map(l=>l.door))
 let q=nearest(p,[c,door].filter(Boolean))
 if(q){this.pin={x:q.x,z:q.z,title:q===c?'Машина':'Вход'};this.msg('Подойди к метке и нажми действие')}
 else this.msg('Вызови транспорт через телефон')
 break}
 case 'drive':{
 let c=r.c;this.cars.splice(this.cars.indexOf(c),1)
 this.car=c;this.last=c;this.cam=p.a=c.a;pos(p,c);p.y=p.vy=this.orbit=0
 if(c.owner==='public'){c.owner='taken';this.crime(c)}
 this.fx('start');break}
 case 'leave':{
 let c=this.car
 if(abs(c.v)>2||c.air>.05){this.msg('Сначала остановись');return}
 let q=[-1,1].map(s=>at(c,c.a,0,s*(c.W/2+.92))).find(n=>!solid(n)&&!this.cars.some(k=>insideCar(n,k,.32)))
 if(!q){this.msg('У двери нет места');return}
 pos(p,q);p.a=c.a;c.v=c.slip=0;c.boost=false;this.cars.push(c);this.car=null;this.orbit=0;break}
 case 'door':this.room=r.b;this.out={...r.b.door};Object.assign(p,{x:0,z:2.79,a:0,y:0,vy:0});this.cam=this.orbit=0;this.msg(venues[r.b.kind]+' · подойди к стойке');break
 case 'exit':this.exitRoom();break
 case 'counter':return 'shop'
 case 'talk':r.npc.state='chat';r.npc.timer=7;r.npc.a=bearing(r.npc,p);this.speaker=r.npc;return 'talk'
 }
 }
 exitRoom(){
 if(!this.room)return
 Object.assign(this.p,this.out,{a:this.room.a,y:0,vy:0});this.cam=this.p.a;this.orbit=0;this.room=null
 }
 order(type,rent=false){
 if(this.room||this.car||this.heat||this.sailing||this.p.swim){this.msg('Выйди на улицу пешком без розыска');return false}
 if(type===10||!fleet[type])return false
 let p=this.p,c
 for(let i=1;i<=9&&!c;i++)for(let j=0;j<12;j++){
 let q=at(p,PI*j/6,4+i*2)
 let v=vehicle(q,p.a,type,this.s.paint[type]??(type===6?2:1),rent?'rent':'mine')
 if(!water(v)&&!obstruct(v)&&avoid(q,this.cars.concat(this.ai),7)){c=v;break}
 }
 if(!c){this.msg('Нет места для подачи');return false}
 if(rent){if(!this.pay(45))return false}
 else if(!this.s.owned.includes(type)){
 if(!this.pay(fleet[type][6]))return false
 this.s.owned.push(type)
 }
 this.cars=this.cars.filter(v=>v.owner!=='mine'&&v.owner!=='rent')
 this.cars.push(c);this.last=c;this.pin={...c,title:fleet[type][0]};this.save();this.msg('Машина на карте · подойди и сядь');return true
 }
 traffic(dt){
 let p=this.p
 let active=this.ai.filter(q=>q.type===10).sort((a,b)=>dist(a,p)-dist(b,p)).slice(0,this.heat)
 let close=false
 for(let c of this.ai){
 let chase=this.heat&&active.includes(c)
 let direction=round(c.a/(PI/2)),axis=abs(direction)%2
 let front=at(c,c.a,c.L*.5),q=at(front,c.a,20)
 let X=street(q.x),Z=street(q.z),d=axis?(X-front.x)*sin(c.a):(front.z-Z)*cos(c.a)
 let urban=cityAt(c),speed=urban?c.cruise:23,reason=''
 let intersection=urban&&d>0&&d<27
 if(chase){
 speed=26+this.heat*2
 if(dist(p,c)<19)close=true
 if(dist(p,c)<19&&abs(this.car?.v||0)<3&&this.officers.length<this.heat&&!this.officers.some(n=>n.unit===c)){
 let q=at(c,c.a,0,-1.62)
 this.officers.push({...q,a:0,state:'pursue',style:3,walk:0,officer:true,unit:c})
 }
 }
 if(this.officers.some(n=>n.unit===c)){speed=0;reason='officer'}
 if(intersection){
 let signal=light(X,Z,this.time,axis)
 if(!chase&&(signal==='red'||signal==='amber'&&d>13)&&d>8.3){
 speed=min(speed,max(0,(d-10)*1.6));reason='light'}
 let turnId=X+','+Z
 if(d<14&&d>9&&c.decision!==turnId){
 c.decision=turnId
 let options=[0,1,-1].filter(k=>paved(at({x:X,z:Z},c.a+k*PI/2,36)))
 if(chase)options.sort((a,b)=>dist(at({x:X,z:Z},c.a+a*PI/2,55),p)-dist(at({x:X,z:Z},c.a+b*PI/2,55),p))
 c.next=chase?options[0]||0:(hash(X+direction,Z,c.type)<.34||!options.includes(0)?options[1]??options[0]??0:0)
 }
 if(c.next&&d<15)speed=min(speed,7)
 }
 // Project nearby road users onto the lane. Braking distance grows with speed.
 const watch=(other,w,l,tag)=>{
 if(other===c)return
 let dx=other.x-c.x,dz=other.z-c.z,along=dx*sin(c.a)-dz*cos(c.a)
 if(along<=0||along>32||abs(dx*cos(c.a)+dz*sin(c.a))>w+c.W*.46)return
 let gap=along-l-c.L*.5
 let safe=max(0,(gap-1.6)*1.12)
 if(safe<speed){speed=safe;reason=tag}
 }
 for(let k of this.ai)watch(k,k.W*.45,k.L*.5,'car')
 for(let n of this.npc)watch(n,.42,.3,'pedestrian')
 for(let parked of this.cars)watch(parked,parked.W*.46,parked.L*.46,'parked')
 if(!this.room)watch(p,this.car?this.car.W*.45:.46,this.car?this.car.L*.46:.38,'player')
 c.braking=speed<c.v-.2||speed<.4;c.reason=reason
 c.v=approach(c.v,speed,dt*(c.v>speed?14:3.6))
 let move=c.v*dt,center=d+c.L*.5
 if(c.arc){
 let r=c.arc; r.progress=min(PI/2,r.progress+move/r.radius)
 c.a=r.a+r.turn*r.progress
 pos(c,at(r,c.a,0,-r.turn*r.radius))
 if(r.progress>=PI/2)c.arc=null
 }else if(c.next&&center<=8.4&&center>6.8&&urban){
 let radius=8.4-c.next*2.95
 c.arc={...at(c,c.a,0,c.next*radius),radius,a:c.a,turn:c.next,progress:0};c.next=0
 }else pos(c,at(c,c.a,move))
 c.spin+=move/.37;c.chase=!!chase
 c.still=c.v<.05&&reason!=='light'?(c.still||0)+dt:0
 if(solid(c,.8)||c.still>14&&dist(c,p)>38)c.x=1e6
 }
 if(this.heat){
 this.heatTime-=dt*(close?.38:1)
 let caught=false
 this.officers=this.officers.filter(n=>dist(n,p)<46)
 for(let n of this.officers){
 n.a=bearing(n,p);let d=dist(n,p)
 if(d<2.1&&abs(this.car?.v||0)<3){caught=true;n.pace=0;continue}
 if(d<.4)continue
 n.pace=1
 let q=at(n,n.a,dt*4.44)
 if(!solid(q,.29))pos(n,q)
 else{
 let side=at(n,n.a+PI/2,dt*3.68)
 if(!solid(side,.26))pos(n,side)
 }
 n.walk+=dt*13
 }
 this.rescue=clamp(this.rescue+(caught?1:-2)*dt,0,5)
 if(caught)this.msg('Задержание через '+max(0,Math.ceil(4-this.rescue))+' с · уходи!',.24)
 if(this.heatTime<=0){this.heat--;this.heatTime=14;this.msg(this.heat?'Розыск ослаб':'Погоня окончена')}
 if(this.rescue>4)this.recover('Задержание')
 }else{this.rescue=0;this.officers=[]}
 }
 people(dt){
 for(let n of this.npc){
 if(n.timer>0){n.timer-=dt;if(n.timer<=0){n.state='walk';n.a=round(n.a/(PI/2))*PI/2}continue}
 let scare=this.car&&abs(this.car.v)>6&&dist(this.car,n)<7
 let p=at(n,n.a,1)
 if(scare){n.state='run';n.a=bearing(this.p,n);n.timer=0}
 else if(n.state==='run'){n.state='walk';n.a=round(n.a/(PI/2))*PI/2}
 let cross=abs(p.x-street(p.x))<8&&abs(p.z-street(p.z))<8
 if(!scare&&cross&&light(street(n.x),street(n.z),this.time,abs(round(n.a/(PI/2)))%2)!=='green'&&
 (abs(n.x-street(n.x))>=8||abs(n.z-street(n.z))>=8))continue
 if(this.ai.some(c=>insideCar(p,c,1))||this.cars.some(c=>insideCar(p,c,.4)))continue
 let move=dt*(scare?4.7:1.04+n.seed*.55),q=at(n,n.a,move)
 if(solid(q,.38)||!cityAt(q)){n.a+=PI/2;continue}
 if(!scare&&dist(q,this.p)<.9)continue
 pos(n,q);n.walk+=move*4
 }
 for(let b of this.fauna){
 let d=dist(b,this.p),flee=d<2.8||this.car&&d<6
 if(flee){b.a=bearing(this.p,b);b.fly=1.6}
 b.fly=max(0,b.fly-dt);b.a+=dt*.7*sin(this.time*2+b.seed*113)
 let q=at(b,b.a,dt*(b.fly?b.kind==='bird'?5.4:3:.29))
 if(!solid(q,.15))pos(b,q);else b.a+=PI
 }
 }
 walk(dt,input){
 let p=this.p,u=input.gas,r=input.turn,len=min(1,hypot(u,r)),s=this.s
 p.swim=!this.room&&water(p)
 let run=input.boost&&s.energy>1
 if(len>.05){
 let goal=this.cam+this.orbit+atan2(r,u)
 p.a+=wrap(goal-p.a)*min(1,dt*15)
 let step=dt*len*(p.swim?(run?3.7:1.9):run?6.6:2.9)
 p.walk+=step*(run?2.45:3.72)
 let q=at(p,goal,step)
 if(this.room){
 q.x=clamp(q.x,-4.3,4.3);q.z=clamp(q.z,-2.05,4.25)
 let bed=(this.room.kind===2||this.room.kind===6)&&abs(q.x)<1.32&&q.z<.51
 let table=!(this.room.kind===2||this.room.kind===6)&&abs(abs(q.x)-2)<.84&&abs(q.z)<.88
 if(abs(q.x)<3.1&&!bed&&!table)pos(p,q)
 }else{
 const free=n=>!solid(n)&&!this.cars.some(c=>insideCar(n,c,.29))&&!this.ai.some(c=>insideCar(n,c,.26))
 if(free({x:q.x,z:p.z}))p.x=q.x
 if(free({x:p.x,z:q.z}))p.z=q.z
 }
 if(run)s.energy=max(0,s.energy-dt*4)
 }
 p.pace=approach(p.pace,len,dt*6)
 if(input.jump&&p.y===0&&!this.room&&!p.swim&&s.energy>6){p.vy=5.1;s.energy-=6}
 p.vy-=dt*12;p.y=max(0,p.y+p.vy*dt)
 if(!p.y)p.vy=0
 if(!run)s.energy=min(100,s.energy+dt*1.3)
 }
 drive(dt,k){
 let c=this.car,wet=this.s.weather===1,power=this.s.tune[c.type]||0
 let road=paved(c),grip=(wet?.75:1)*(road?1:.63),v=abs(c.v)
 c.boost=k.boost&&k.gas>0&&c.nitro>0&&c.hp>0
 c.nitro=clamp(c.nitro+(c.boost?-28:4)*dt,0,100)
 c.turn=approach(c.turn,k.turn,dt*3.9)
 const brake=k.brake||c.v*k.gas<0
 c.braking=brake||k.drift
 let vmax=(c.top+power*3+(c.boost?17:0))*(c.hp<24?.6:1)*(road?1:.57)
 let accel=(c.power+power*1.1)*(c.boost?1.57:1)*k.gas*(1-.57*min(1,v/vmax))
 if(!c.air){
 if(!brake&&c.hp>0)c.v+=dt*accel*grip
 c.v=approach(c.v,0,dt*((brake?16*grip:k.drift?9:!k.gas||!c.hp?1.6:.16)+.0018*v*v))
 if(c.v>vmax)c.v=approach(c.v,vmax,dt*8)
 c.v=max(-10,c.v)
 }
 let steering=c.turn*(.61/(1+v*.061))*(k.drift?1.5:1)
 let yaw=clamp(c.v*Math.tan(steering)/max(1.3,c.L*.59),-2.28,2.28)
 let angle=c.a+dt*yaw*(c.air?.07:grip)
 if(!obstruct(c,c,angle))c.a=wrap(angle)
 c.slip+=(-c.turn*c.v*(k.drift?.47:wet?.17:.048)-c.slip)*min(1,dt*5*grip)
 let q=at(c,c.a,c.v*dt,c.slip*dt)
 let crash=obstruct(c,q)||water(q)
 for(let other of this.ai.concat(this.cars)){
 if(c.air>1.5||dist(q,other)>9)continue
 for(let k of [-1,0,1])if(insideCar(at(q,c.a,k*(c.L-c.W)*.49),other,c.W*.4)){crash=true;break}
 if(crash)break
 }
 if(crash){
 if(v>5&&this.cool<=0){c.hp=max(0,c.hp-round(v*.8));this.s.health=max(0,this.s.health-max(0,round(v-19)));this.fx('crash');this.cool=1.6;if(v>14)this.crime(c)}
 c.v*=-.26;c.slip=0
 }else{pos(c,q);c.spin+=c.v*dt/.36}
 if(k.drift&&v>6&&(!this.tracks.length||this.time-this.tracks.at(-1).time>.049))this.tracks.push({x:c.x,z:c.z,a:c.a,time:this.time})
 this.tracks=this.tracks.filter(p=>this.time-p.time<3)
 for(let n of this.npc)if(insideCar(at(n,n.a,0),c,.75)&&v>5&&this.cool<=0){
 c.v*=.18;this.cool=2.5;n.a=bearing(c,n);this.crime(c,2);this.msg('Опасное вождение · свидетель вызвал патруль')
 }
 let ramp=this.ramps.find(r=>abs(c.x-r.x)<2.1&&abs(c.z-r.z)<=4)
 if(!c.vy&&ramp&&c.v*cos(c.a)>=0){
 c.air=(4+ramp.z-c.z)*.16
 if(c.air>1.11&&c.v*cos(c.a)>10){c.vy=4.8+v*.12;c.travel=0}
 }else if(c.air||c.vy){
 c.vy-=15*dt;c.air+=dt*c.vy;c.travel+=v*dt
 if(c.air<=0){c.air=c.vy=0
 if(c.travel>10&&floor(c.travel)>this.s.jump){
 this.s.jump=floor(c.travel);this.s.money+=75;this.msg('Рекорд прыжка · '+this.s.jump+' м   +$75');this.save()
 }
 c.travel=0}
 }
 for(let r of this.service)if(dist(c,r)<4&&c.hp<100){c.hp=c.nitro=100;this.msg('Мастерская · машина восстановлена')}
 this.cam+=wrap(c.a-this.cam)*min(1,dt*(k.drift?3:6))
 pos(this.p,c);this.p.a=c.a
 }
 recover(text){
 this.heat=this.rescue=0;this.reports=[];this.s.money=max(0,this.s.money-90);this.s.health=this.s.energy=100
 this.arrive(this.room?region(this.out):this.city);this.startRoute(5,0,true);this.msg(text+' · возвращение на площадь')
 }
 step(dt,k){
 this.time+=dt;this.cool-=dt;this.refresh-=dt;this.since+=dt
 this.s.hour+=dt*.044
 if(this.s.hour>=24){this.s.hour-=24;this.s.days++}
 if(this.since>9){this.save();this.since=0}
 if(this.s.health<=0){this.recover('Клиника');return}
 for(let r of this.reports)if(r.due<=this.time)this.alert(r.level)
 this.reports=this.reports.filter(r=>r.due>this.time)
 if(this.room){
 this.walk(dt,k)
 if(this.heat)this.heatTime-=dt
 if(this.heatTime<0)this.heat=0
 return
 }
 if(this.refresh<=0)this.populate()
 if(this.sailing){
 let m=this.boat
 m.turn=approach(m.turn,k.turn,dt*4);m.v=approach(m.v,k.gas*(k.boost?32:21),dt*(k.brake||k.drift?24:11))
 m.a=wrap(m.a+dt*m.turn*1.63)
 let q=at(m,m.a,dt*m.v)
 if(water(q))pos(m,q);else m.v*=-.25
 pos(this.p,m);this.p.a=m.a;this.cam+=wrap(m.a-this.cam)*min(1,dt*6)
 }else if(this.car)this.drive(dt,k);else this.walk(dt,k)
 this.traffic(dt);this.people(dt)
 let t=this.city
 if(t.id!==this.location){
 this.location=t.id;this.spawnBoat(t);this.s.city=[t.i,t.j]
 if(!this.s.cities.includes(t.id)){this.s.cities.push(t.id);this.s.money+=150;this.msg('Новый регион · '+t.name+'   +$150');this.save()}
 }
 if(this.pin&&dist(this.p,this.pin)<(this.pin.b?2:3))this.pin=null
 for(let q of this.gems)if(dist(this.p,q)<3.6&&!this.s.gems.includes(q.id)){
 this.s.gems.push(q.id);this.s.money+=100;this.msg('Кристалл · +$100');this.fx('reward');this.save()
 }
 storyTick(this)
 let mode=this.s.mode,stage=this.s.stage,goal=this.course[stage],limit=routes[mode][1]
 if(!goal)return
 if(stage>0)this.elapsed+=dt
 if(limit&&this.elapsed>limit){this.startRoute(mode);this.msg('Время вышло · повтори заезд');return}
 if(dist(this.p,goal)>7)return
 if([1,3,4,7].includes(mode)&&!this.car){if(this.time>this.until)this.msg('Для этого заказа нужен транспорт');return}
 this.s.stage++
 let end=this.s.stage===this.course.length
 if(!stage&&mode===2)this.alert(2)
 if(end){
 let reward=[550,680,820,420,1200,0,375,1350][mode]
 if(mode===3&&this.car?.type===6)reward*=2
 if(limit)this.s.best[mode]=min(this.elapsed,this.s.best[mode]||Infinity)
 this.s.money+=reward;this.s.finished++;this.msg('Заказ выполнен · +$'+reward+'   '+this.elapsed.toFixed(1)+' с',5)
 this.startRoute(5)
 }else{
 let reward=stage?65:0;this.s.money+=reward
 this.msg((stage?'Точка пройдена · +$65':'Заказ принят')+'   '+this.s.stage+'/'+this.course.length)
 }
 this.fx('reward');this.save()
 }
}
