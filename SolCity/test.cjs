const fs=require('fs'),vm=require('vm'),html=fs.readFileSync(__dirname+'/app/src/main/assets/index.html','utf8')
let buffers=0
const stub=new Proxy({canvas:{},getShaderParameter:()=>1,getProgramParameter:()=>1,createLinearGradient:()=>stub,getUniformLocation:(_,n)=>n,bufferData:(_,d)=>{
 if(!d.every(Number.isFinite)||d.length%21)throw Error('bad triangles')
 buffers++
}}, {get:(o,k)=>k in o?o[k]:()=>{}})
const elements={}
function get(id){return elements[id]??={getContext:()=>stub,dataset:{},classList:stub}}
let env={document:{getElementById:get,querySelector:get,querySelectorAll:()=>[]},innerWidth:844,innerHeight:390,devicePixelRatio:1,requestAnimationFrame:()=>{},performance,console,onblur:null,onresize:null,onkeydown:null,onkeyup:null,localStorage:{},assert:require('node:assert/strict')}
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0]+`
playing=true;render()
keys.w=true;for(let i=0;i<240;i++)step(.02)
assert.equal(stage,1)
keys={};v=0;use();assert(foot);use();assert(!foot)
for(let i=0;i<10;i++){
 reset();assert.equal(model,i);render()
 keys.w=true;keys[' ']=true;step(.02);assert(v>0&&fuel<100);keys={}
 $('model').onclick()
}
assert.equal(model,0)
for(let j=0;j<5;j++){
 reset();assert.equal(mode,j)
 for(let point of route){[x,z]=point;assert(!blocked(x,z,.4));grace=3;step(.02)}
 assert.equal(stage,0);assert.equal(finished,j+1);$('mission').onclick()
}
assert.equal(mode,5)
reset();chase();for(let i=0;i<920;i++){x=-3;z=-440+i*.25;grace=2;step(.02)}
assert(heat<=0);assert.equal(police.length,0)
for(let X=-475;X<=475;X+=50){x=X;z=X;weather=(weather+1)%3;render()}
assert(chunks.size<=120)
reset();x=-3;z=-294;v=32;keys={w:true}
let peak=0
for(let i=0;i<100;i++){grace=3;step(.02);peak=Math.max(peak,air)}
assert(peak>2);assert.equal(air,0);assert(jumpRecord>10)
keys={};[x,z]=services[0];damage=45;fuel=12;v=0;step(.01)
assert.equal(damage,0);assert.equal(fuel,100)
for(const [u,w] of ramps.concat(services,gems))assert(!blocked(u,w,.4))
reset()
assert(blocked(526,0,1))
$('tune').onclick();assert.equal(tuning,1)
assert.equal(JSON.parse(localStorage.sol4)[10],1)
console.log("All driving, mission, streaming and save checks passed")
`,env)
