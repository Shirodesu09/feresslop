// Run node artwork/concepts/build.mjs from slot. No game files are written.
import {build} from 'vite'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {dir} from './pack.mjs'
import {rigs} from './rig.mjs'
const read=path=>readFileSync(path,'utf8')
const resource=(path,mime)=>'data:'+mime+';base64,'+readFileSync(path).toString('base64')
const [result]=await build({configFile:false,publicDir:false,define:{'process.env.NODE_ENV':'"production"'},
  build:{write:false,target:'es2022',lib:{entry:dir+'viewer.js',name:'Premium',formats:['iife']},
    rollupOptions:{output:{inlineDynamicImports:true}}}})
const art={texture:resource(dir+'concepts.webp','image/webp'),atlas:read(dir+'concepts.atlas'),rigs}
const data='/* '+read(dir+'../../public/sprites/Spine-LICENSE.txt')+' */\nwindow.art='+JSON.stringify(art)+';\n'
const font=name=>resource(dir+'../../node_modules/@fontsource/'+name+'/files/'+name+'-latin-700-normal.woff2','font/woff2')
const html=read(dir+'viewer.html').replace('@cinzel',font('cinzel')).replace('@barlow',font('barlow-condensed'))
  .replace('@script',()=>(data+result.output.find(item=>item.type==='chunk').code).replaceAll('</script','<\\/script'))
mkdirSync(dir+'../../../outputs',{recursive:true})
writeFileSync(dir+'../../../outputs/Premium-concepts.html',html)
console.log(rigs.map(({name,rig})=>[name,rig.bones.length,rig.slots.length]))
