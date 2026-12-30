import {defineConfig} from 'vite'
import {svelte} from '@sveltejs/vite-plugin-svelte'
import {readdirSync,readFileSync} from 'node:fs'

// Keep older art available in the workspace, outside the upload bundle.
const legacy=/^(gallery(-portrait)?|ink-(mask|splash|title)|masque-title|press-mask|press-title|press-mural|press-face|press-streak|press-slash|press-tear|curtains)\.webp$/
const publicAssets={
  name:'masque-public-assets',
  apply:'build',
  generateBundle(){
    for(const dir of ['audio','sprites']){
      for(const name of readdirSync('public/'+dir)){
        if(dir==='sprites'&&(legacy.test(name)||name==='hostess.webp'))continue
        if(dir==='audio'&&(name.endsWith('.wav')||['gallery.mp3','ritual.mp3'].includes(name)))continue
        const fileName=dir+'/'+name
        this.emitFile({type:'asset',fileName,source:readFileSync('public/'+fileName)})
      }
    }
  }
}
export default defineConfig({
  plugins:[svelte(),publicAssets],
  optimizeDeps:{entries:['index.html']},
  build:{
    copyPublicDir:false,chunkSizeWarningLimit:850,
    // Keep the crowd animation data cacheable across game code changes.
    rollupOptions:{output:{manualChunks(id){
      if(id.endsWith('/audience/Guests.json'))return 'guests'
    }}}
  }
})
