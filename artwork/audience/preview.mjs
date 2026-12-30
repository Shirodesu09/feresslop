import {build} from 'vite'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const read=p=>readFileSync(p,'utf8')
const [result]=await build({configFile:false,publicDir:false,define:{'process.env.NODE_ENV':'"production"'},
  build:{write:false,target:'es2022',lib:{entry:'artwork/audience/viewer.js',name:'Audience',fileName:'audience',formats:['iife']},
    rollupOptions:{output:{inlineDynamicImports:true}}}})
const resource=(file,mime)=>'data:'+mime+';base64,'+readFileSync(file).toString('base64')
const font=name=>resource('node_modules/@fontsource/'+name+'/files/'+name+'-latin-700-normal.woff2','font/woff2')
const script='/* '+read('public/sprites/Spine-LICENSE.txt')+' */\nwindow.pageSource='+JSON.stringify(resource('public/sprites/guests.webp','image/webp'))+';\n'+result.output.find(o=>o.type==='chunk').code
const html=read('artwork/audience/viewer.html').replace('@cinzel',font('cinzel')).replace('@barlow',font('barlow-condensed'))
  .replace('@script',()=>script.replaceAll('</script','<\\/script'))
mkdirSync('../outputs',{recursive:true})
writeFileSync('../outputs/Audience.html',html)
