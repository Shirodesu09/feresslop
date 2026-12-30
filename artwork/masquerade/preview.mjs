import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../',import.meta.url))
const read=path=>readFileSync(root+path,'utf8')
const resource=(path,mime)=>'data:'+mime+';base64,'+readFileSync(root+path).toString('base64')
const manifest=JSON.parse(read('artwork/masquerade/symbols.json'))
const font=name=>resource('node_modules/@fontsource/'+name+'/files/'+name+'-latin-700-normal.woff2','font/woff2')
const frames=manifest.symbols.map(s=>resource('public/sprites/'+s.file+'-frames.webp','image/webp'))
const html=read('artwork/masquerade/preview.html').replace('@cinzel',font('cinzel')).replace('@barlow',font('barlow-condensed'))
  .replace('@manifest',()=>JSON.stringify({...manifest,framesheets:frames}))
mkdirSync(root+'../outputs',{recursive:true})
writeFileSync(root+'../outputs/Masquerade-symbols.html',html)
