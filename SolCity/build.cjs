const fs=require('fs')
const dir='app/src/main/assets/'
require('esbuild').buildSync({entryPoints:['src/main.mjs'],bundle:true,minify:true,format:'iife',target:'chrome95',outfile:dir+'sol.js'})
const license=fs.readFileSync('node_modules/three/LICENSE','utf8')
fs.writeFileSync(dir+'three-license.txt',license)
const page=fs.readFileSync(dir+'index.html','utf8'),js=fs.readFileSync(dir+'sol.js','utf8')
fs.writeFileSync('Horizon.html',page.replace('<script src="sol.js"></script>',()=>'<script>/*'+license+'*/\n'+js.replace(/<\/script/ig,'<\\/script')+'</script>'))
