import {town,local,dist,nearest,lake} from './world.mjs'
const messages=[
 'Мира · «У нас на причале скупают старые дома за бесценок. Я нашла плёнку с настоящими подписями. Встретимся в кафе под красной вывеской. Пройди внутрь к стойке».',
 'Мира · «Держи конверт и $120 на дорогу. Найди транспорт. На озере поезжай по дамбе к белому буйку. До воды можно доехать и на автобусе».',
 'Рэй · «Я спрятал кассету в бакене. Садись на гидроцикл и иди на восток, к первой метке».',
 'Рэй · «Настоящий бакен дальше. Поверни к жёлтому кольцу, забери кассету и возвращайся. Не потеряй её».',
 'Мира · «Редактор ждёт материал в офисе. Но мне только что позвонил застройщик. Он предлагает $700, если ты отдашь кассету ему. Решай сам».',
 'Мира · «Заверши сделку у стойки. Загляни в сообщения, если забудешь адрес».',
 'Рэй · «Машина прикрытия ждёт. Возьми любую машину и пройди два перекрёстка. Финиш у колеса обозрения».',
 'Мира · «Расскажу, что случилось, когда вернёшься на площадь».'
]
export function message(s){
 if(s.chapter===8)return s.deal?'Застройщик забрал плёнку. На причале ставят ограду. Деньги твои, но Мира заблокировала номер.':'Утренняя газета вышла с твоим снимком. Сделку отменили. Рэй оставил тебе ключи от своего Metro.'
 return messages[s.chapter]
}
export function objective(g){
 let s=g.s
 if(!s.story||s.chapter>=8)return null
 let t=town(...s.origin),l=lake(t),n=s.chapter
 if(n===0||n===5){
 let kind=n===0?0:s.deal?2:7
 if(!g.address||g.address.kind!==kind||g.address.city!==t.id){
 let b=nearest(t,local(t,5).flatMap(m=>m.lots),Infinity,b=>b.kind===kind)
 g.address={...b.door,city:t.id,kind,id:b.id}
 }
 return {...g.address,title:n===0?'Войди в кафе к Мире':s.deal?'Отель · передай кассету':'Офис · передай кассету'}
 }
 if(n===1)return {x:l.x+8,z:l.z,title:'Доберись до причала'}
 if(n===2)return {x:l.x+65,z:l.z,title:'Гидроцикл · пройди ворота'}
 if(n===3)return {x:l.x+171,z:l.z-43,title:'Подбери кассету на воде'}
 if(n===4)return {x:l.x+10,z:l.z,title:'Вернись к дамбе · открой сообщения'}
 if(n===6)return {x:t.x+128,z:t.z,title:'На машине к восточному посту'}
 return {x:t.x,z:t.z,title:'Вернись к колесу на машине'}
}
export function startStory(g){
 let s=g.s
 if(s.chapter===8)return
 g.startRoute(5)
 if(!s.origin)s.origin=[...s.city]
 s.story=true;g.pin=null;g.save();g.msg(message(s),7)
}
export function advance(g){
 let s=g.s
 s.chapter++;g.fx('reward');g.pin=null
 if(s.chapter===1){s.money+=120;s.inventory.film=1}
 if(s.chapter===4)s.inventory.tape=1
 if(s.chapter===6){s.inventory.film=s.inventory.tape=0;s.money+=s.deal?700:250;if(s.deal)g.alert(2)}
 if(s.chapter===8){
 s.story=false;s.finished++;s.money+=300
 if(!s.deal&&!s.owned.includes(3))s.owned.push(3)
 }
 g.msg(message(s),7);g.save()
}
export function storyTick(g){
 let s=g.s,n=s.chapter
 if(!s.story||g.room||n===0||n===5||n===4||n>=8)return
 let q=objective(g)
 if(!q||dist(q,g.p)>8)return
 if((n===2||n===3)&&!g.sailing||n>=6&&!g.car)return
 advance(g)
}
