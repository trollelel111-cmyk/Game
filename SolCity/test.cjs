const fs=require('fs'),vm=require('vm'),html=fs.readFileSync('app/src/main/assets/index.html','utf8')
let id=0,commands=[]
const stub=new Proxy({canvas:{},getShaderParameter:()=>1,getProgramParameter:()=>1,createLinearGradient:()=>stub,getUniformLocation:(_,n)=>n,bufferData:(_,d)=>id++}, {get:(o,k)=>k in o?o[k]:(...args)=>{if(['uniform3f','uniform4f','uniform1f','uniform3fv','shaderSource','addColorStop','arc'].includes(k))commands.push([k,...args])}})
let elem={getContext:()=>stub,dataset:{},classList:stub}
let env={document:{getElementById:()=>elem,querySelector:()=>elem,querySelectorAll:()=>[]},innerWidth:844,innerHeight:390,devicePixelRatio:1,requestAnimationFrame:()=>{},performance,console,onblur:null,onresize:null,onkeydown:null,onkeyup:null}
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0]+`
playing=true;render()
keys.w=true;for(let i=0;i<240;i++)step(.02)
console.log(x,z,stage,money,count)
if(stage!==1)throw Error('delivery')
v=0;use();if(!foot)throw Error('exit');use();if(foot)throw Error('enter')
for(let i=1;i<6;i++){[x,z]=route[i];step(.01)}
if(stage!==0||money!==740)throw Error('reward '+money)
reset();chase();for(let i=0;i<920;i++){x=-3;z=-140+i*.25;step(.02)}
console.log(heat,damage)
`,env)
