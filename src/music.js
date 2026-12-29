import { byId, toast } from './ui.js'
export function music(gift,loadMusic) {
  const toggle=byId('music'),panel=byId('player')
  panel.hidden=true
  if(!gift.custom&&!loadMusic){toggle.hidden=true;return {enter(){},twinkle(){}}}
  const player=new Audio()
  let objectURL='',pending=false,closed=false
  player.loop=true
  if(gift.custom)player.src=gift.custom.src
  toggle.setAttribute('aria-label','Play or pause music')
  player.addEventListener('play',()=>toggle.classList.add('playing'))
  player.addEventListener('pause',()=>toggle.classList.remove('playing'))
  toggle.onclick=async()=>{
    if(pending||closed)return
    pending=true
    try{
      if(!player.src&&loadMusic){
        const blob=await loadMusic()
        if(closed)return
        objectURL=URL.createObjectURL(blob);player.src=objectURL
      }
      if(player.paused)await player.play()
      else player.pause()
    }catch{toast('Could not play this audio. Try again.')}
    finally{pending=false}
  }
  window.addEventListener('pagehide',()=>{closed=true;player.pause();if(objectURL)URL.revokeObjectURL(objectURL)},{once:true})
  return {enter(){},twinkle(){}}
}
