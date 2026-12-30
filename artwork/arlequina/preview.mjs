import {build} from 'vite'
import {svelte} from '@sveltejs/vite-plugin-svelte'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const read=path=>readFileSync(path,'utf8')
const resource=(path,type='image/webp')=>'data:'+type+';base64,'+readFileSync(path).toString('base64')
const dir='artwork/arlequina/',sprites='public/sprites/'
const [result]=await build({configFile:false,publicDir:false,plugins:[svelte()],
  define:{'process.env.NODE_ENV':'"production"'},
  build:{write:false,target:'es2022',lib:{entry:dir+'rehearsal.js',name:'Rehearsal',fileName:'rehearsal',cssFileName:'rehearsal',formats:['iife']},
    rollupOptions:{output:{inlineDynamicImports:true}}}})
const art={texture:resource(sprites+'arlequina.webp'),atlas:read(sprites+'arlequina.atlas'),rig:JSON.parse(read(sprites+'arlequina.json'))}
art.theatre={hall:resource(sprites+'auditorium.webp'),guests:resource(sprites+'guests.webp')}
const data='/* '+read(sprites+'Spine-LICENSE.txt')+' */\nwindow.art='+JSON.stringify(art)+';\n'
const html=read(dir+'rehearsal.html')
  .replace('@mask',resource(sprites+'press-mask.webp'))
  .replace('@cinzel',resource('node_modules/@fontsource/cinzel/files/cinzel-latin-700-normal.woff2','font/woff2'))
  .replace('@barlow',resource('node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2','font/woff2'))
  .replace('@css',()=>result.output.find(item=>item.fileName.endsWith('.css'))?.source??'')
  .replace('@script',()=>(data+result.output.find(item=>item.type==='chunk').code).replaceAll('</script','<\\/script'))
mkdirSync('../outputs',{recursive:true})
writeFileSync('../outputs/Arlequina.html',html)



