// Recipient-only choice. The cabinet stays inside the Decorate dialog and
// selecting a charm does not change the tree; Hang is a separate action.
const binding=new WeakMap()
export function charmCabinet(dialog,entries,selected,paint,onSelect){
  binding.get(dialog)?.()
  const picker=dialog.querySelector('.charm-picker')
  const trigger=picker.querySelector('#guestCharm')
  const panel=picker.querySelector('#guestCabinet')
  const list=picker.querySelector('#guestChoices')
  const stamp=picker.querySelector('#guestStamp')
  const label=picker.querySelector('#guestCharmValue')
  const cards=[...list.querySelectorAll('[role=option]')]
  let active=0, drawn=false, lift
  let prefix='',typedAt=0
  const life=new AbortController(),{signal}=life
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  function stopLift(){lift?.cancel();lift=undefined}
  function dispose(){stopLift();life.abort();binding.delete(dialog)}
  binding.set(dialog,dispose)
  motion.addEventListener('change',event=>{if(event.matches)stopLift()},{signal})
  function render(canvas,key){
    const context=canvas.getContext('2d')
    if(context){context.clearRect(0,0,canvas.width,canvas.height);paint(canvas,key)}
  }
  function update(key){
    selected=key;label.textContent=entries[key]
    render(stamp,key)
    cards.forEach(card=>card.setAttribute('aria-selected',String(card.dataset.charm===key)))
  }
  function point(index){
    active=Math.min(cards.length-1,Math.max(0,index))
    cards.forEach((card,i)=>card.tabIndex=i===active?0:-1)
    const card=cards[active]
    card.focus({preventScroll:true})
    // Scroll the inner shelf without shifting the tree/page underneath it.
    const tile=card.getBoundingClientRect(),shelf=list.getBoundingClientRect()
    if(tile.top<shelf.top+3)list.scrollTop-=shelf.top-tile.top+3
    else if(tile.bottom>shelf.bottom-3)list.scrollTop+=tile.bottom-shelf.bottom+3
  }
  function close(restore){
    if(panel.hidden)return
    panel.hidden=true;stopLift()
    prefix='';trigger.setAttribute('aria-expanded','false')
    if(restore)trigger.focus()
  }
  function open(){
    if(!panel.hidden)return
    const from=dialog.getBoundingClientRect().top
    panel.hidden=false;trigger.setAttribute('aria-expanded','true')
    if(!drawn){cards.forEach(card=>render(card.querySelector('canvas'),card.dataset.charm));drawn=true}
    point(cards.findIndex(card=>card.dataset.charm===selected))
    // Only scroll the dialog (not the main viewport or Studio's iframe).
    // A few pixels of clearance keep the tray easy to swipe in landscape.
    const frame=dialog.getBoundingClientRect(),shelf=panel.getBoundingClientRect()
    const innerTop=frame.top+dialog.clientTop,innerBottom=innerTop+dialog.clientHeight
    if(shelf.bottom>innerBottom-6)dialog.scrollTop+=Math.ceil(shelf.bottom-innerBottom+6)
    else if(shelf.top<innerTop+6)dialog.scrollTop-=Math.ceil(innerTop+6-shelf.top)
    // Commit the taller layout once. Offset its move for a compositor-only
    // settle, so the top of the glass does not teleport while the tray opens.
    const rise=from-dialog.getBoundingClientRect().top
    if(!motion.matches&&Math.abs(rise)>.5&&dialog.animate&&CSS.supports('translate','0px 1px')){
      lift=dialog.animate([{translate:'0 '+rise+'px'},{translate:'0 0px'}],{duration:250,easing:'cubic-bezier(.22,.72,.27,1)'})
      lift.id='ornament-panel-settle'
    }
  }
  update(selected)
  trigger.addEventListener('click',()=>panel.hidden?open():close(true),{signal})
  trigger.addEventListener('keydown',event=>{
    if(event.altKey||event.ctrlKey||event.metaKey||!['ArrowDown','ArrowUp'].includes(event.key))return
    event.preventDefault();panel.hidden?open():point(active)
  },{signal})
  list.addEventListener('click',event=>{
    const card=event.target.closest('[role=option]')
    if(!card||panel.hidden)return
    update(card.dataset.charm);onSelect(selected)
    // The next tap must not hit Hang in place of a disappearing tile.
    if(event.detail===0)close(true)
    else point(cards.indexOf(card))
  },{signal})
  list.addEventListener('keydown',event=>{
    if(event.altKey||event.ctrlKey||event.metaKey)return
    const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3}
    const key=event.key
    if(Object.hasOwn(step,key)||key==='Home'||key==='End'){
      event.preventDefault();point(key==='Home'?0:key==='End'?cards.length-1:active+step[key]);return
    }
    if(!/^[\p{Letter}\p{Number}]$/u.test(key))return
    event.preventDefault()
    const now=performance.now()
    prefix=now-typedAt>650||prefix===key.toLowerCase()?key.toLowerCase():prefix+key.toLowerCase()
    typedAt=now
    const ordered=cards.slice(active+1).concat(cards.slice(0,active+1))
    const match=ordered.find(card=>entries[card.dataset.charm].toLowerCase().startsWith(prefix))
    if(match)point(cards.indexOf(match))
  },{signal})
  picker.addEventListener('focusout',event=>{
    // WebKit may focus the dialog between touchend and click on Hang.
    // Only collapse on keyboard traversal. Outside clicks are handled below.
    if(event.relatedTarget&&event.relatedTarget!==dialog&&!picker.contains(event.relatedTarget)
        &&event.relatedTarget.matches(':focus-visible'))close(false)
  },{signal})
  dialog.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||panel.hidden)return
    event.preventDefault();event.stopPropagation();close(true)
  },{capture:true,signal})
  dialog.addEventListener('cancel',event=>{
    if(panel.hidden)return
    event.preventDefault();close(true)
  },{signal})
  const outside=event=>{
    if(event.target!==dialog)return false
    const box=dialog.getBoundingClientRect()
    return event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom
  }
  dialog.addEventListener('pointerdown',event=>{
    // Don't let backdrop focus tuck the cabinet away before click arrives.
    if(!panel.hidden&&outside(event))event.preventDefault()
  },{capture:true,signal})
  dialog.addEventListener('click',event=>{
    if(panel.hidden||picker.contains(event.target))return
    if(outside(event)){
      // One outside tap dismisses the cabinet, not both layers at once.
      event.stopImmediatePropagation();close(true);return
    }
    close(list.contains(document.activeElement))
  },{capture:true,signal})
  // HTML queues close events. An old close must not unbind a reopened tray.
  dialog.addEventListener('close',()=>{if(!dialog.open)dispose()},{signal})
}
