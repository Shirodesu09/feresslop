import {Texture} from 'pixi.js'
import {Spine,SpineTexture,TextureAtlas,SkeletonJson,AtlasAttachmentLoader} from '@esotericsoftware/spine-pixi-v8'
import {mount,unmount} from 'svelte'
import InkFlight from '../../src/InkFlight.svelte'
import Spectators from '../../src/Spectators.svelte'
import Platform from '../../src/Platform.svelte'
import {mountPerformer} from '../../src/performer'
import {planCast} from '../../src/cast'

// This page uses the exact game animation code, with embedded art and a
// single mask in place of the board. It makes no network or wallet calls.
const get=selector=>document.querySelector(selector)
const state={reveal:0,free:false,gathering:false,playing:false,column:-1,win:false,invitation:0}
async function embedded(){
  const image=new Image()
  image.src=window.art.texture
  await image.decode()
  const atlas=new TextureAtlas(window.art.atlas)
  atlas.pages[0].setTexture(SpineTexture.from(Texture.from(image).source))
  const skeletonData=new SkeletonJson(new AtlasAttachmentLoader(atlas)).readSkeletonData(window.art.rig)
  return new Spine({skeletonData,autoUpdate:false})
}
async function start(){
  const host=get('.performer'),target=get('main')
  mount(Spectators,{target:get('.theatre'),props:window.art.theatre})
  mount(Platform,{target:host})
  await mountPerformer(host,get('.hand'),()=>({...state}),embedded)
  get('nav').hidden=false
  get('output').remove()
  let order=0,flight,expiry
  function clear(){
    clearTimeout(expiry)
    if(flight)unmount(flight)
    flight=undefined
    state.cue=state.shot=undefined
    state.playing=false
  }
  function cast(){
    clear()
    const shot=planCast(8,-1,8,order++,false)
    if(get('#slow').checked)shot.duration*=2.8
    state.shot=shot
    state.playing=true
    flight=mount(InkFlight,{target,props:{shot,onimpact(){
      get('.mask').animate([{filter:'brightness(2.7) drop-shadow(0 0 26px #ff002e)'},{filter:'brightness(1)'}],{duration:410})
      state.cue={kind:'lock',at:performance.now(),column:2,row:0,power:1,quick:false}
    },ondone:clear}})
  }
  get('#cast').onclick=cast
  get('.mask').onclick=cast
  get('#moth').onclick=()=>{clear();state.invitation++}
  get('#win').onclick=()=>{
    clear()
    state.playing=true
    state.cue={kind:'crown',at:performance.now(),column:2,row:0,power:1,quick:false}
    expiry=setTimeout(clear,2050)
  }
  get('#zoom').onchange=()=>target.classList.toggle('zoom',get('#zoom').checked)
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)get('.notice').hidden=false
}
start().catch(error=>{get('output').textContent=error.message;console.error(error)})
