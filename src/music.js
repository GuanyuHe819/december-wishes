import { byId, toast } from './ui.js'
export function music(gift) {
  const toggle=byId('music')
  const panel=byId('player')
  panel.hidden=true
  if(!gift.custom){toggle.hidden=true;return {enter(){},twinkle(){}}}
  const player=new Audio(gift.custom.src)
  player.loop=true
  toggle.setAttribute('aria-label','Play or pause music')
  toggle.onclick=async()=>{
    try{if(player.paused)await player.play();else player.pause()
    toggle.classList.toggle('playing',!player.paused)}
    catch{toast('Could not play this audio.')}
  }
  window.addEventListener('pagehide',()=>player.pause())
  return {enter(){},twinkle(){}}
}