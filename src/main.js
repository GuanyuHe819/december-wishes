import '@fontsource/cormorant-garamond/latin-400-italic.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/great-vibes/latin-400.css'
import '@fontsource/public-sans/latin-400.css'
import './style.css'
import { validate } from './data.js'
const app=document.querySelector('#app')
if(new URLSearchParams(location.search).get('view')==='preview'){
  const {present}=await import('./present.js')
  window.addEventListener('message',function onDraft(event){
    if(event.origin!==location.origin||event.source!==parent||!event.data?.gift)return
    window.removeEventListener('message',onDraft)
    present(app,validate(event.data.gift,true),'preview',event.data.selected)
  })
  parent.postMessage('ready',location.origin)
}else{
  await (await import('./studio.js')).studio(app)
}