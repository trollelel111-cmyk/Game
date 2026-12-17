const assert=require('node:assert/strict')
;(async()=>{
 const {Game,routes}=await import('./src/sim.mjs')
 const {light,vehicle,dist,local,solid,fleet,region,edge,town,spacing,at,obstruct}=await import('./src/world.mjs')
 let g=new Game(),idle={turn:0,gas:0}
 const tick=(n,k=idle)=>{for(let i=0;i<n;i++)g.step(.02,k)}
 assert(!g.car&&!g.s.owned.length&&!g.s.money)
 assert.equal(g.s.cities.length,1)
 assert.equal(new Set(Array.from({length:441},(_,i)=>town(i%21-10,Math.floor(i/21)-10).name)).size,441)
 assert(!solid({x:edge-1,z:0}));assert(solid({x:edge+1,z:0}))
 let lots=local(g.p,4).flatMap(b=>b.lots)
 for(let b of lots)assert(!solid(b.door))
 tick(55,{turn:0,gas:1})
 console.log('Initial action',g.context().key,g.p)
 assert.equal(g.context().key,'drive');g.use();assert(g.car)
 tick(165);assert(g.heat>0)
 g.use();assert(!g.car);assert.equal(g.context().key,'drive')
 let b=g.lots[0];Object.assign(g.p,b.door);g.populate();g.use();assert(g.room)
 g.exitRoom();assert(dist(g.p,b.door)<.01)
 g=new Game();g.cars=[];g.npc=[];g.p.x=50
 let c=vehicle({x:3,z:17},0,3,2,'traffic');c.cruise=12;c.v=7;g.ai=[c]
 g.time=Array.from({length:18},(_,i)=>i).find(i=>light(0,0,i,0)==='red'&&light(0,0,i+4,0)==='red')
 for(let n=0;n<170;n++){g.traffic(.02);g.time+=.02}
 assert(c.z>10&&c.v<.5,'red light '+c.z+' / '+c.v)
 for(let reason of ['player','car','pedestrian']){
 c=vehicle({x:3,z:50},0,3,4,'traffic');c.cruise=11;c.v=7;g.ai=[c];g.npc=[];g.p.x=50
 let q={x:3,z:40}
 if(reason==='player')Object.assign(g.p,q)
 if(reason==='car'){let lead=vehicle(q,0,3,2);lead.cruise=0;g.ai.push(lead)}
 if(reason==='pedestrian')g.npc=[q]
 for(let n=0;n<200;n++)g.traffic(.02)
 assert(c.z>43&&c.v<.5&&c.reason===reason,reason+' '+c.z+' '+c.v)
 }
 g=new Game();g.s.money=100000
 for(let i=0;i<fleet.length;i++){
 if(i===10)continue
 assert(g.order(i));assert(!obstruct(g.last));assert(g.s.owned.includes(i))
 }
 for(let i=0;i<routes.length;i++){
 g=new Game();g.startRoute(i);g.ai=[];g.npc=[];g.cars=[]
 if(i===5)continue
 for(let q of g.course.slice()){
 assert(!solid(q));Object.assign(g.p,{x:q.x,z:q.z});g.car=vehicle(q,0,0,0,'mine');g.refresh=10;g.step(.02,idle)
 }
 assert.equal(g.s.finished,1,routes[i][0])
 }
 g=new Game();g.startRoute(5);g.refresh=20;g.ai=[];g.npc=[];g.cars=[]
 g.car=vehicle({x:3,z:-92},0,1,1,'mine');g.car.v=28
 tick(110,{turn:0,gas:1});assert(g.s.jump>15);assert.equal(g.car.air,0)
 g.car=null;g.s.money=200;g.travel(town(1,0));assert.equal(g.s.money,140);assert.equal(region(g.p).x,spacing)
 g=new Game();tick(1600);assert(g.ai.every(c=>Number.isFinite(c.x+c.z+c.a)))
 g=new Game();g.s.money=100;assert(g.waterTrip());assert.equal(g.context().key,'ski')
 let pier=g.p.x
 g.use();tick(100,{gas:1,turn:0,boost:true})
 assert(g.sailing&&g.p.x>pier+10);tick(120);g.use();assert(!g.sailing);tick(10);assert(g.p.swim)
 g=new Game();g.ai=[vehicle({x:3,z:g.p.z},0,10,5,'traffic')];g.ai[0].cruise=10;g.alert(1)
 tick(20);assert.equal(g.officers.length,1);tick(320);assert.equal(g.heat,0);assert(g.notice.includes('Задержание'))
 g=new Game()
 for(let kind=0;kind<8;kind++){
 let b=local(g.p,4).flatMap(m=>m.lots).find(m=>m.kind===kind);assert(b)
 Object.assign(g.p,b.door);g.populate();g.use();assert(g.room)
 tick(15,{turn:0,gas:1});assert.equal(g.use(),'shop');g.exitRoom();assert(dist(g.p,b.door)<.01)
 }
 const {startStory,advance,objective}=await import('./src/story.mjs')
 for(let deal of [true,false]){
 g=new Game();startStory(g)
 assert.equal(g.s.chapter,0)
 let enter=()=>{
 let q=objective(g);Object.assign(g.p,{x:q.x,z:q.z});g.populate();g.use();assert.equal(g.room?.id,q.id)
 tick(12,{gas:1,turn:0});assert.equal(g.use(),'shop');advance(g);g.exitRoom()
 }
 enter();assert.equal(g.s.money,120)
 assert(g.waterTrip());tick(2);assert.equal(g.s.chapter,2)
 g.use();assert(g.sailing)
 tick(220,{gas:1,turn:0});assert.equal(g.s.chapter,3)
 for(let i=0;i<4;i++){let q=objective(g);Object.assign(g.boat,{x:q.x,z:q.z,v:0});tick(2);if(g.s.chapter===4)break}
 assert.equal(g.s.chapter,4);let d=objective(g);Object.assign(g.boat,{x:d.x+2,z:d.z,v:0});tick(2);g.use();assert(!g.sailing)
 g.s.deal=deal;advance(g);g.arrive(town(0,0));enter();assert.equal(g.s.chapter,6)
 for(let i=0;i<2;i++){let q=objective(g);g.car=vehicle(q,0,1,1,'rent');g.ai=[];g.npc=[];g.cars=[];tick(1)}
 assert.equal(g.s.chapter,8);assert.equal(g.s.owned.includes(3),!deal);assert.equal(g.heat>0,deal)
 }
 let count=0,doors=0
 const {block,paved,water}=await import('./src/world.mjs')
 for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
 let t=town(i,j)
 for(let dx=-t.size;dx<t.size;dx++)for(let dz=-t.size;dz<t.size;dz++){
 let b=block(i*80+dx,j*80+dz);count++
 for(let lot of b.lots){assert(!solid(lot.door));doors++}
 }}
 for(let i=-10;i<=10;i++){
 const center=town(i,i)
 for(let n=-52480;n<=52480;n+=8){
 for(let q of [{x:center.x+3,z:n},{x:n,z:center.z+3}])assert(!water(q)&&paved(q)&&!solid(q,1.3))
 }
 }
 console.log('Procedural map',count,'blocks',doors,'unobstructed entrance points')
 console.log('World, doors, theft, traffic, garage, missions, jumps and travel OK')
})().catch(err=>{console.error(err);process.exitCode=1})
