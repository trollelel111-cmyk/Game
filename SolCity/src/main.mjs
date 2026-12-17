import {message,objective,startStory,advance} from './story.mjs'
import {Game,routes} from './sim.mjs'
import {Renderer} from './render.mjs'
import {sin,cos,hypot,abs,min,max,round,floor,PI,clamp,wrap,at,bearing,dist,nearest,street,town,region,fleet,venues,styles,local,hash,lake} from './world.mjs'
const $=id=>document.getElementById(id)
let old={}
try{old=JSON.parse(localStorage.horizon3)||{}}catch{}
// Save GPU memory on smaller phones. The high quality preset remains selectable.
if(old.quality==null&&/Android/i.test(navigator.userAgent)&&((navigator.hardwareConcurrency||4)<=4||(navigator.deviceMemory||4)<4))old.quality=0
const g=new Game(old),s=g.s
g.persist=data=>{try{localStorage.horizon3=JSON.stringify(data)}catch{}}
let view
try{view=new Renderer($('world'),g)}catch(e){$('loading').textContent='Нужен WebGL. Обнови Android System WebView.';throw e}
let lost=false,restoreTimer
$('world').addEventListener('webglcontextlost',event=>{
 event.preventDefault();lost=true;clear();s.quality=0;g.save()
 $('loader').hidden=false;$('loading').textContent='Восстановление графики…'
 console.warn('Horizon: GPU context lost')
 restoreTimer=setTimeout(()=>{if(lost)location.reload()},9000)
})
$('world').addEventListener('webglcontextrestored',()=>{
 clearTimeout(restoreTimer);lost=false;view.resize();view.render(phase!=='game')
 $('loader').hidden=true
})
let phase='intro',screenId='',parent='',intro=0,startTime=performance.now(),keys={},joy={x:0,y:0},drag=null,release=0,lastPaint=-1,hold=new Map(),toastUntil=0,appSound=null,motor,amp,radio=false,lastBeat=-1,mapScale=640,dialog='',selectCity={i:0,j:0},radioBase=0
function audio(){
 if(!window.AudioContext)return
 if(!appSound){
 appSound=new AudioContext()
 motor=appSound.createOscillator();motor.type='triangle';amp=appSound.createGain();amp.gain.value=0
 motor.connect(amp);amp.connect(appSound.destination);motor.start()
 }
 appSound.resume()
}
function sound(freq,dur=.17,gain=.06,shape='sine'){
 if(!s.sound||!appSound)return
 let now=appSound.currentTime,o=appSound.createOscillator(),a=appSound.createGain()
 o.type=shape;o.frequency.value=freq;a.gain.value=gain;a.gain.exponentialRampToValueAtTime(.0001,now+dur)
 o.connect(a);a.connect(appSound.destination);o.start();o.stop(now+dur)
}
g.fx=name=>sound(({siren:680,start:83,reward:840,crash:34})[name],.46,.13,'triangle')
function mix(){
 if(!appSound)return
 amp.gain.value=(g.car||g.sailing)&&s.sound?.045:0
 motor.frequency.value=43+abs(g.sailing?g.boat.v:g.car?.v||0)*3
 const tick=floor(g.time*4)
 if(tick!==lastBeat){lastBeat=tick
 if(!g.car&&!g.sailing&&g.p.pace>.3&&tick%2===0)sound(g.p.swim?180:82,.078,.032,'triangle')
 if(!g.room&&tick%41===11&&g.fauna.some(n=>n.kind==='bird'&&dist(n,g.p)<12))sound(1470,.18,.008)
 if(g.car&&g.car.braking&&abs(g.car.v)>14)sound(226,.092,.012,'sawtooth')
 if(radio){
 let notes=[110,165,220,329.63,246.94,196,164.81,146.83]
 if(tick%2===0)sound(notes[(tick/2+radioBase)%8],.53,.042,'triangle')
 if(tick%4===0)sound(55,.34,.09)
 if(tick%8===3)sound(notes[(tick+radioBase)%8]*2,.51,.025)
 }
 if(g.ai.some(c=>c.chase&&dist(g.p,c)<42)&&tick%2===0)sound(tick%4?570:760,.34,.039)
 }}
function hint(m){$('toast').textContent=m;toastUntil=performance.now()+2600}
function clock(){return [floor(s.hour),floor((s.hour%1)*60)].map(n=>String(n).padStart(2,'0')).join(':')}
function clear(){
 keys={};hold.clear();joy.x=joy.y=0;drag=null
 $('knob').style.transform='none';document.querySelectorAll('.on').forEach(b=>b.classList.remove('on'))
 if(amp)amp.gain.value=0
}
function showMenu(){
 phase='menu';$('intro').hidden=$('hud').hidden=true;$('cover').hidden=false
 $('location').textContent=(g.room?region(g.out):g.city).name.toUpperCase()+'　 /　 '+clock()+'　 •　 03'
 if(old.city||s.finished>0||g.time>0){$('lead').textContent='Заказов выполнено '+s.finished+'　·　Посещено регионов '+s.cities.length+'　·　$'+s.money;$('start').textContent='Продолжить　 →'}
 $('story').hidden=s.chapter===8
 $('story').textContent=s.chapter?'Продолжить сюжет':'Сюжет　›'
 view.render(true)
}
$('skip').onclick=showMenu
$('story').onclick=()=>{
 if(g.room)g.exitRoom()
 startStory(g);$('start').click()
}
$('start').onclick=()=>{
 audio();sound(430);phase='game';$('cover').hidden=true;$('hud').hidden=false;clear();g.save();paint()
 if(navigator.maxTouchPoints&&!navigator.userAgent.includes('; wv)')&&document.documentElement.requestFullscreen&&!document.fullscreenElement)document.documentElement.requestFullscreen().then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{})
}
function close(){
 screenId='';$('overlay').hidden=true;clear();g.save();view.render(phase!=='game')
 if(phase==='game')paint()
}
function action(){
 let next=g.use()
 if(next)open(next)
 paint()
}
$('back').onclick=()=>parent?open(parent):close()
$('close').onclick=close
$('phone').onclick=()=>open('phone')
$('pause').onclick=()=>open('pause')
$('help').onclick=()=>open('help')
$('settings').onclick=()=>open('settings')
$('camera').onclick=()=>{g.view=(g.view+1)%3;g.pitch=g.orbit=0;hint(['Сзади','Обзор','Близко'][g.view])}
$('map').onclick=()=>open('map')
$('action').onclick=action
const names={pause:'Пауза',phone:'Телефон',map:'Карта',inventory:'Рюкзак',jobs:'Заказы',shop:'Стойка',talk:'Разговор',garage:'Транспорт',travel:'Автовокзал',settings:'Настройки',help:'Управление',cash:'Банк',contacts:'Контакты',radio:'Музыка',places:'Поблизости',style:'Гардероб',record:'Достижения',messages:'Сообщения'}
function open(id){
 clear();screenId=id;parent=['pause','phone','talk','shop'].includes(id)||phase!=='game'?'':'phone'
 $('overlay').hidden=false;$('title').textContent=names[id];$('credit').textContent=clock()+'　$'+s.money
 $('back').hidden=!parent;$('toast').textContent='';$('sheet').scrollTop=0
 const body=$('body');body.replaceChildren()
 const text=m=>{let p=document.createElement('p');p.textContent=m;body.append(p)}
 const group=className=>{let e=document.createElement('div');e.className=className;body.append(e);return e}
 function row(title,note,handler,box=body,sel=false){
 let b=document.createElement('button');b.className='row'+(sel?' choice':'')
 b.textContent=title;let small=document.createElement('span');small.textContent=note;b.append(small);box.append(b)
 b.onclick=()=>{sound(518,.074,.025);handler();g.save()};return b
 }
 function apps(list){
 let a=group('apps')
 for(let [key,icon] of list){
 let b=document.createElement('button');b.dataset.app=key;b.innerHTML='<span>'+icon+'</span>'+names[key];b.onclick=()=>{sound(630,.092);open(key)};a.append(b)
 }}
 function finish(message){close();if(message)hint(message)}
 function purchase(cost,fn){if(!g.pay(cost)){hint(g.notice);return}fn();g.save();open(id)}
 const free=()=>!g.room&&!g.car&&!g.heat&&!g.reports.length
 if(id==='phone'){
 if(s.story)row('Чужая плёнка · '+(s.chapter+1)+'/8','Читать',()=>open('messages'))
 text((g.room?region(g.out):g.city).name+'　·　'+(g.heat?'Розыск '+g.heat+'★':'Сеть 5G')+'　·　'+['Ясно','Ливень','Туман'][s.weather])
 apps([['map','◎'],['jobs','✉'],['inventory','▣'],['garage','◆'],['contacts','☎'],['travel','↗'],['places','⌂'],['radio','♫'],['messages','◌'],['cash','$'],['record','★'],['settings','⚙']])
 }else if(id==='pause'){
 row('Вернуться в игру','▶',close)
 apps([['phone','▣'],['settings','⚙'],['help','?'],['map','◎']])
 row('Сохранить и выйти в меню','',()=>{g.save();close();showMenu()})
 row('Вернуться на площадь','до $90',()=>{g.recover('Эвакуация');finish()})
 }else if(id==='help'){
 text('Слева двигай джойстик, справа веди пальцем для обзора. Подойди к машине, двери с вывеской или человеку. Кнопка действия изменится сама.')
 text('Первое купе стоит у бордюра слева впереди. За угон могут сообщить в полицию. Чтобы заработать пешком, заговори с прохожим или выполни «Ночную смену».')
 text('Кнопка ▣ открывает телефон. На мини-карте золотая точка ведёт к цели, белые точки обозначают машины. Нажми «Вид», чтобы сменить камеру.')
 text('За рулём отклоняй джойстик в стороны. «Назад» сначала тормозит. Для нитро одновременно держи газ и ускорение. Направление движения камеры возвращается автоматически.')
 text('Клавиатура · WASD, E действие, Shift ускорение, пробел прыжок или ручник, C камера, M карта, P телефон, Esc пауза. Для поворота камеры тяни мышью.')
 text('Сохранение включает деньги, имущество, регион и достижения. При перезапуске герой возвращается пешком на площадь. Таймеры и состояние улицы сбрасываются.')
 }else if(id==='settings'){
 row('Детализация',s.quality?'Высокая':'Экономная',()=>{s.quality=1-s.quality;view.resize();open(id)})
 row('Звук',s.sound?'Вкл':'Выкл',()=>{s.sound=!s.sound;open(id)})
 row('Погода',['Ясно','Ливень','Туман'][s.weather],()=>{s.weather=(s.weather+1)%3;open(id)})
 row('Время дня',clock(),()=>{s.hour=([8,13,17.6,22].find(n=>n>s.hour+.1)??8);open(id)})
 row('Одежда','Цвет '+(s.outfit+1),()=>{s.outfit=(s.outfit+1)%8;open(id)})
 row('Помощь','›',()=>open('help'))
 }else if(id==='inventory'){
 text('Здоровье '+round(s.health)+'%   •   Выносливость '+round(s.energy)+'%')
 for(let [key,title,amount] of [['food','Сэндвич',32],['coffee','Кофе',65],['kit','Аптечка',65]]){
 row(title+' × '+s.inventory[key],'Использовать',()=>{
 if(!s.inventory[key])return hint('Купи в магазине, кафе или аптеке')
 let prop=key==='kit'?'health':'energy'
 if(s[prop]>=99)return hint('Шкала уже заполнена')
 s.inventory[key]--;s[prop]=min(100,s[prop]+amount);open(id)
 })}
 if(s.inventory.film)text('Вещи по делу · конверт Миры'+(s.inventory.tape?', кассета Рэя':''))
 text('Кристаллы '+s.gems.length+'　·　Ключи '+s.owned.length)
 }else if(id==='jobs'){
 if(g.room||g.sailing)return text('Для старта выйди на улицу.')
 text('Выбор заказа заменит маршрут. Прогресс сюжета сохранится.')
 if(s.chapter<8)row('Чужая плёнка · сюжет','Глава '+(s.chapter+1),()=>{startStory(g);close()})
 const a=group('grid')
 routes.forEach(([name,time],i)=>row(name,time?time+' с':i===5?'Без цели':['Заказ','Заказ','Заказ','Такси','Фургон','—','Пешком'][i],()=>{g.startRoute(i);finish(name)},a,i===s.mode))
 if(g.course.length)text('Этап '+(s.stage+1)+' из '+g.course.length+' · '+g.course[s.stage].title)
 }else if(id==='shop'){
 let k=g.room.kind
 text(venues[k]+' · Добро пожаловать!')
 if(s.story&&[0,5].includes(s.chapter)&&objective(g)?.id===g.room.id){
 text(message(s))
 row(s.chapter?'Отдать плёнку':'Взять конверт Миры',s.chapter?'Завершить сделку':'+$120',()=>{
 advance(g);g.exitRoom();close()
 })
 }
 if([0,3].includes(k)){
 row('Сэндвич','$12',()=>purchase(12,()=>s.inventory.food++))
 row('Кофе','$8',()=>purchase(8,()=>s.inventory.coffee++))
 }
 if(k===1||k===3)row('Аптечка','$35',()=>purchase(35,()=>s.inventory.kit++))
 if(k===2||k===6)row('Отдохнуть 8 часов',k===6?'Бесплатно':'$30',()=>purchase(k===6?0:30,()=>{s.hour=(s.hour+8)%24;s.energy=s.health=100}))
 if([4,5].includes(k))row('На площадку','Выбрать машину',()=>{g.exitRoom();open('garage')})
 if(k===7||k===0||k===3)row('Отработать смену','+$110',()=>{
 if(s.energy<30)return hint('Сначала отдохни')
 s.energy-=30;s.money+=110;s.hour=(s.hour+4)%24;finish('Смена завершена · +$110')
 })
 row('Выйти на улицу','›',()=>{g.exitRoom();close()})
 }else if(id==='talk'){
 let n=g.speaker
 text(['Ты здесь впервые? На углу ищут курьера.','Все машины перед отелем под сигнализацией.','Загляни в кафе. Там платят за смену.','На трамплине севернее площади дают бонус за рекорд.'][n.style%4])
 row('Помочь с доставкой','Пешком',()=>{g.startRoute(6);finish('Отнеси посылку по меткам')})
 row('Спросить о работе','Показать кафе',()=>goPlace(0))
 if(!n.helped)row('Помочь с покупками','+$25',()=>{n.helped=true;s.money+=25;s.energy=max(0,s.energy-7);finish('Спасибо!  +$25')})
 }else if(id==='garage'){
 if(g.car){
 let c=g.car
 text(fleet[c.type][0]+'　·　Кузов '+round(c.hp)+'%　·　'+({mine:'В собственности',rent:'Аренда',taken:'Чужая машина'})[c.owner])
 row('Мобильный ремонт','$65',()=>purchase(65,()=>c.hp=100))
 if(c.owner==='mine'){
 row('Перекрасить','$80',()=>purchase(80,()=>s.paint[c.type]=c.color=(c.color+1)%12))
 if((s.tune[c.type]||0)<3)row('Улучшить двигатель','$225',()=>purchase(225,()=>s.tune[c.type]=(s.tune[c.type]||0)+1))
 }return
 }
 text('Аренда Metro стоит $45. Личный транспорт можно подать бесплатно. Подойди к машине на карте и нажми «Сесть».')
 function order(i,rent){if(g.order(i,rent))finish('Транспорт подан');else hint(g.notice)}
 row('Арендовать Metro','$45',()=>order(3,true))
 let a=group('grid')
 fleet.forEach(([name,L,W,H,speed,power,price],i)=>{if(i!==10)row(name,s.owned.includes(i)?'Подать':'$'+price,()=>order(i,false),a,s.owned.includes(i))})
 }else if(id==='travel'){
 if(!free()||g.sailing)return text('Посадка доступна пешком на улице после снятия розыска.')
 text('Билет $60. Поездка занимает час с половиной и отменяет заказ. Можно добраться самостоятельно по трассе.')
 row('На озеро · гидроцикл','$25',()=>{if(g.waterTrip())finish('Подойди к гидроциклу');else hint('Нужно $25')})
 let t=g.city,a=group('grid')
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
 let n=town(t.i+i,t.j+j)
 if(abs(n.i)>10||abs(n.j)>10||!i&&!j)continue
 row(n.name,Math.round(dist(t,n)/100)/10+' км',()=>{if(s.money<60)return hint('Нужно $60');g.travel(n);finish(n.name)},a)
 }
 }else if(id==='map'){
 if(g.room)return text('На улице будет доступна карта региона.')
 text('Коснись карты для метки. Бирюзовый круг — герой. Белые точки — машины. Оранжевые метки — трамплины, зелёные — ремонт.')
 let a=group('flex')
 for(let [r,label] of [[170,'Улицы'],[1250,'Город'],[8250,'Регион'],[53500,'Мир']])row(label,'',()=>{mapScale=r;open('map')},a,mapScale===r).style.width='auto'
 let canvas=document.createElement('canvas');canvas.width=canvas.height=600;canvas.id='atlas';body.append(canvas)
 radar(canvas,mapScale,true)
 canvas.onclick=e=>{
 let b=canvas.getBoundingClientRect(),center=mapScale>50000?{x:0,z:0}:g.p
 let x=center.x+((e.clientX-b.left)/b.width-.5)*mapScale*2,z=center.z+((e.clientY-b.top)/b.height-.5)*mapScale*2
 g.pin={x:clamp(street(x),-52480,52480),z:clamp(street(z),-52480,52480),title:'Моя метка'};finish('Метка установлена')
 }
 row('Снять метку','',()=>{g.pin=null;close()})
 }else if(id==='places'){
 if(g.room)return text('Сначала выйди на улицу.')
 let a=group('grid')
 venues.forEach((v,k)=>row(v,'›',()=>goPlace(k),a))
 row('Гидроцикл у озера','›',()=>{g.pin={...g.boat,title:'Причал'};close()})
 row('Ближайшая машина','›',()=>{let c=nearest(g.p,g.cars);if(!c)return hint('На улице нет машин');g.pin={...c,title:fleet[c.type][0]};close()})
 }else if(id==='contacts'){
 row('Эвакуатор','до $90',()=>{g.recover('Эвакуация');finish('Возвращение на площадь')})
 row('Врач','$45',()=>purchase(45,()=>s.health=100))
 row('Диспетчер','Заказы',()=>open('jobs'))
 row('Прокат','Транспорт',()=>open('garage'))
 }else if(id==='messages'){
 text(message(s))
 if(s.chapter<8&&!s.story&&!g.room)row('Чужая плёнка','Начать главу',()=>{startStory(g);close()})
 if(s.story&&s.chapter===4){
 if(g.sailing||g.room||dist(g.p,objective(g))>14)text('Сначала вернись к дамбе и покинь гидроцикл.')
 else for(let deal of [false,true])row(deal?'Продать застройщику':'Передать в редакцию',deal?'$700':'$250',()=>{s.deal=deal;advance(g);close()})
 }
 if(s.story&&s.chapter>0&&s.chapter<5)row('Автовокзал','К озеру',()=>open('travel'))
 if(s.story&&s.chapter===5&&!g.room&&!g.car&&!g.sailing&&!g.heat&&g.s.origin){
 row('Вернуться в город','Автобус · $25',()=>{
 if(!g.pay(25))return hint(g.notice)
 g.arrive(town(...s.origin));close()
 })
 }
 text('Мира · «Для первой работы машина не нужна. Пройди четыре метки, получишь $550 плюс чаевые. Если срежешь через двор, ищи выход между домами».')
 text('Рэй · «В гонке надо тормозить до поворота. На мокрой дороге теряешь сцепление. Для рывка жми газ вместе с нитро».')
 text('Патруль · «Держитесь подальше от преследователей. Звёзды пропадают постепенно. Не оставайтесь рядом с патрулём дольше четырёх секунд».')
 }else if(id==='record'){
 text('Регионы '+s.cities.length+'/441　·　Заказы '+s.finished+'　·　Прыжок '+s.jump+' м　·　Кристаллы '+s.gems.length)
 for(let n in s.best)text(routes[n][0]+'   '+s.best[n].toFixed(2)+' с')
 }else if(id==='cash'){
 text('Наличные $'+s.money+'　·　Машин '+s.owned.length)
 text('Доходы · Кристалл $100, рекорд прыжка $75, рабочая смена $110, открытие нового региона $150.')
 }else if(id==='radio'){
 row('Радио',radio?'Включено':'Выключено',()=>{radio=!radio;open(id)})
 row('Сменить мотив','♫',()=>{radioBase=(radioBase+3)%8;radio=true;close()})
 }
 function goPlace(k){
 let h=nearest(g.p,local(g.p,5).flatMap(b=>b.lots),Infinity,b=>b.kind===k)
 if(!h)return hint('Рядом нет такого заведения')
 g.pin={...h.door,b:true,title:venues[k]};finish('Вход отмечен на карте')
 }
}
function radar(canvas,r,big=false){
 let ctx=canvas.getContext('2d'),n=canvas.width,center=r>50000?{x:0,z:0}:g.p,k=n/(r*2)
 ctx.fillStyle='#182a3b';ctx.fillRect(0,0,n,n);ctx.save();ctx.translate(n/2,n/2)
 if(!big)ctx.rotate(-g.cam-g.orbit)
 ctx.scale(k,k);ctx.translate(-center.x,-center.z)
 function dot(q,size,color){
 ctx.beginPath();ctx.fillStyle=color;ctx.arc(q.x,q.z,size/k,0,7);ctx.fill()
 }
 if(r<4000){
 ctx.fillStyle='#202e3a'
 for(let b of big?local(g.p,Math.ceil(r/64)+1):g.blocks){
 let {x,z,urban,T}=b
 ctx.fillStyle=urban?b.park?'#29594f':'#324358':'#234938'
 ctx.fillRect(x-32,z-32,64,64)
 ctx.fillStyle='#718395'
 if(urban||x-32===T.x)ctx.fillRect(x-32,z-32,8,64)
 if(urban||x+32===T.x)ctx.fillRect(x+24,z-32,8,64)
 if(urban||z-32===T.z)ctx.fillRect(x-32,z-32,64,8)
 if(urban||z+32===T.z)ctx.fillRect(x-32,z+24,64,8)
 if(r<320)for(let l of b.lots){ctx.fillStyle='#1b2839';ctx.fillRect(l.x-l.w,l.z-l.d,l.w*2,l.d*2);if(big)dot(l.door,3,'#c2ffdd')}
 }
 let lakeCenter=lake(g.city)
 ctx.fillStyle='#187692'
 for(let i of [-1,1])ctx.fillRect(lakeCenter.x+(i===1?10:-346),lakeCenter.z-106,336,212)
 dot(g.boat,6,'#42d7ff')
 for(let q of g.cars)dot(q,q===g.last?7:3.1,q===g.last?'#82ffb9':'#f1ffff')
 for(let q of g.ai)if(q.type===10)dot(q,5,q.chase?'#ff3e47':'#79a8ff')
 for(let q of g.ramps)dot(q,4.6,'#ed774d')
 for(let q of g.service)dot(q,6,'#4df885')
 for(let q of g.gems)if(!s.gems.includes(q.id))dot(q,4,'#67d5f8')
 }else{
 for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
 let T=town(i,j)
 if(abs(T.x-center.x)>r+2700||abs(T.z-center.z)>r+2700)continue
 ctx.fillStyle='#506778';ctx.fillRect(T.x-2560,T.z-18,5120,36);ctx.fillRect(T.x-18,T.z-2560,36,5120)
 dot(T,r>50000?3.5:14,s.cities.includes(T.id)?'#aae5bf':'#7a8a9e')
 if(r<50000){ctx.fillStyle='#fff';ctx.font=(18/k)+'px Arial';ctx.textAlign='center';ctx.fillText(T.name,T.x,T.z+35/k)}
 }}
 if(g.target){
 let t=g.target,q=big?t:at(g.p,bearing(g.p,t),min(r*.88,dist(g.p,t)))
 ctx.beginPath();ctx.moveTo(g.p.x,g.p.z);ctx.lineTo(q.x,q.z);ctx.lineWidth=2/k;ctx.strokeStyle='#ffcb6e99';ctx.stroke();dot(q,9,'#ffcb6e')
 }
 ctx.translate(g.p.x,g.p.z);ctx.rotate(g.p.a);ctx.scale(1/k,1/k)
 ctx.fillStyle='#60ffe3';ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(10,11);ctx.lineTo(0,7);ctx.lineTo(-10,11);ctx.fill()
 ctx.restore()
}
function paint(){
 let c=g.car||g.sailing&&g.boat,p=g.p,t=g.target
 $('ctrl').classList.toggle('foot',!c)
 for(let id of ['drift','gas','reverse'])$(id).hidden=!c
 $('jump').hidden=!!c;$('boost').textContent=c?'Нитро':'Бег'
 $('action').textContent=g.context().label
 $('speed').innerHTML=g.sailing?round(abs(c.v)*3.6)+'<small>ГИДРОЦИКЛ</small>':c?round(abs(c.v)*3.6)+' <span style="font-size:11px">КМ/Ч</span><small>'+fleet[c.type][0]+'　·　'+round(c.hp)+'%　⚡'+floor(c.nitro)+'</small>':''
 $('status').innerHTML='<strong>$'+s.money+'</strong>　'+clock()+'<meter value="'+s.health+'" max="100"></meter><meter value="'+s.energy+'" max="100"></meter><div id="stars">'+('★'.repeat(g.heat))+'</div>'
 let ang=t?bearing(p,t)-g.cam-g.orbit:0,arrow='↑↗→↘↓↙←↖'[(round(ang*4/PI)+8)%8],d=t?round(dist(p,t)):0
 let time=routes[s.mode][1]
 $('task').innerHTML=g.room?venues[g.room.kind]+'<small>Стойка впереди · дверь сзади</small>':t?t.title+'<small>'+arrow+'　'+(d>999?(d/1000).toFixed(1)+' км':d+' м')+(time&&s.stage?'　·　'+Math.ceil(time-g.elapsed)+' с':'')+'</small>':g.city.name+'<small>Свободная прогулка</small>'
 $('map').hidden=!!g.room
 if(!g.room)radar($('map'),c?105:67)
 if(performance.now()>toastUntil)$('toast').textContent=g.time<g.until?g.notice:''
}
function input(){
 const down=code=>keys[code]||[...hold.values()].includes(code)
 return {gas:clamp((down('KeyW')||down('go')?1:0)-(down('KeyS')||down('reverse')?1:0)-(g.car||g.sailing?0:joy.y),-1,1),
 turn:clamp(joy.x+(down('KeyD')?1:0)-(down('KeyA')?1:0),-1,1),
 boost:down('boost')||down('ShiftLeft')||down('ShiftRight'),jump:down('jump')||down('Space'),drift:down('drift')||down('Space'),brake:down('KeyB')}
}
const stick=$('stick')
let stickId
function moveStick(e){
 if(e.pointerId!==stickId)return
 let r=stick.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(.32*r.width),y=(e.clientY-r.top-r.height/2)/(.32*r.height),len=max(1,hypot(x,y))
 joy.x=x/len;joy.y=y/len
 $('knob').style.transform='translate('+joy.x*r.width*.31+'px,'+joy.y*r.width*.31+'px)'
}
stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);moveStick(e)}
stick.onpointermove=moveStick
stick.onlostpointercapture=stick.onpointercancel=e=>{if(stickId===e.pointerId){stickId=null;joy.x=joy.y=0;$('knob').style.transform='none'}}
for(let b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);hold.set(e.pointerId,b.dataset.key);b.classList.add('on')}
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{hold.delete(e.pointerId);b.classList.remove('on')}
}
$('hud').onpointerdown=e=>{
 if(e.target!==$('hud'))return
 drag={id:e.pointerId,x:e.clientX,y:e.clientY};$('hud').setPointerCapture(e.pointerId)
}
$('hud').onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 let dx=(e.clientX-drag.x)*.006
 if(g.car||g.sailing)g.orbit=wrap(g.orbit-dx);else g.cam=wrap(g.cam-dx)
 g.pitch=clamp(g.pitch-(e.clientY-drag.y)*.003,-.31,.49)
 drag.x=e.clientX;drag.y=e.clientY;release=g.time+1.6
}
$('hud').onlostpointercapture=e=>{if(e.pointerId===drag?.id)drag=null}
onkeydown=e=>{
 if(e.repeat)return
 if(e.code==='Escape'){
 if(screenId)close();else if(phase==='game')open('pause');else showMenu()
 return
 }
 if(phase!=='game'||screenId)return
 if(e.code==='KeyE')action()
 if(e.code==='KeyP')open('phone')
 if(e.code==='KeyM')open('map')
 if(e.code==='KeyC')$('camera').click()
 if(e.code==='Space')e.preventDefault()
 keys[e.code]=true
}
onkeyup=e=>keys[e.code]=false
onblur=()=>{clear();if(phase==='game'&&!screenId)open('pause')}
document.onvisibilitychange=()=>{if(document.hidden){clear();g.save();if(phase==='game'&&!screenId)open('pause')}}
onresize=()=>{if(!lost){view.resize();view.render(phase!=='game')}}
let last=performance.now()
function frame(now){
 if(!s.quality&&phase==='game'&&now-last<31){requestAnimationFrame(frame);return}
 let dt=clamp((now-last)/1000,0,.115);last=now
 if(lost){requestAnimationFrame(frame);return}
 if(phase==='intro'){
 intro=clamp(1-(now-startTime)/3150,0,1)
 view.render(true,intro*intro)
 if(!intro)showMenu()
 }else if(!screenId&&phase==='game'){
 let k=input()
 while(dt>0){
 let step=min(.025,dt)
 if((g.car||g.sailing)&&!drag&&release<g.time)g.orbit*=Math.exp(-step*5)
 g.step(step,k);dt-=step
 }
 mix();view.render()
 if(g.time-lastPaint>.083){paint();lastPaint=g.time}
 }else if(now>toastUntil)$('toast').textContent=''
 requestAnimationFrame(frame)
}
$('intro').querySelector('strong').textContent=g.city.name.toUpperCase()
view.render(true,1)
$('loader').hidden=true;$('intro').hidden=false;startTime=performance.now();requestAnimationFrame(frame)
window.solPause=()=>{clear();g.save();if(phase==='game'&&!screenId)open('pause')}
window.solBack=()=>{
 if(screenId){if(parent)open(parent);else close();return true}
 if(phase==='game'){open('pause');return true}
 if(phase==='intro'){showMenu();return true}
 return false
}
