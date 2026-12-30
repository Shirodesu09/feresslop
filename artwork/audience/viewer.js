import {mountAudience} from '../../src/audience'
import {sections} from './rows.mjs'
const stage=document.querySelector('main')
const host=document.querySelector('figure')
const controls=document.querySelector('nav')
const glow=document.querySelector('#curse')
let focus
const labels=['Left stalls','Right stalls','Upper left','Upper right','Lower left','Lower right']
for(const [i,name] of labels.entries()){
  const button=document.createElement('button')
  button.textContent=name
  button.onclick=()=>{
    focus=sections[i]
    host.style.setProperty('--ratio',focus.rect[2]/focus.rect[3])
    for(const b of controls.children)b.setAttribute('aria-pressed',String(b===button))
  }
  controls.appendChild(button)
}
controls.firstElementChild.click()
glow.onclick=()=>glow.setAttribute('aria-pressed',String(stage.classList.toggle('free')))
mountAudience(host,window.pageSource,()=>focus).catch(error=>{
  host.textContent=error.message
  console.error(error)
})
