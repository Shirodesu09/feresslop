// A static fallback for a lost or unsupported WebGL context.
import {chromium} from 'playwright'
import sharp from 'sharp'
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:922,height:1335},reducedMotion:'reduce'})
  await page.goto(new URL('../../../outputs/Arlequina.html',import.meta.url).href)
  await page.locator('.performer canvas').waitFor()
  await page.addStyleTag({content:`
    body,main{background:transparent!important}
    main{width:100vw!important;height:100vh!important}
    main>*:not(.performer),.rostrum{display:none!important}
    main .performer{position:fixed;inset:0;transform:none;filter:none;width:100%;height:100%}`})
  const png=await page.screenshot({omitBackground:true})
  await sharp(png).webp({quality:92,smartSubsample:true}).toFile('public/sprites/arlequina-still.webp')
}finally{await browser.close()}
