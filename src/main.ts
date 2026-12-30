import {mount} from 'svelte'
import '@fontsource/barlow-condensed/latin-900-italic.css'
import '@fontsource/barlow-condensed/latin-900.css'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-800.css'
import '@fontsource/cinzel/latin-900.css'
import './style.css'
import App from './App.svelte'
const target=document.querySelector('#app')!
mount(App,{target})
