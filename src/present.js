import './recipient-journey.css'
import { charmCabinet } from './charm-cabinet.js'
import { orbit } from './orbit.js'
import { byId, icon, button, toast, brand } from './ui.js'
import { escapeHTML as safe, landscapes, themes, validCrop } from './data.js'
import { music } from './music.js'
import { square, setCrop } from './photos.js'
import {extrasCatalog,jewels,jewelIcon} from './jewels.js'
import { gestures } from './gesture.js'
import {horizon} from './scenery.js'
import {crowns} from './motifs.js'

const star='<svg viewBox="0 0 24 32" class="star" fill="currentColor" aria-hidden="true"><path d="M12 0C13.4 13 14 14 24 16C14 17.6 13.4 19 12 32C10.6 19 10 17.6 0 16C10 14 10.6 13 12 0"/></svg>'
const decorations=Object.keys(extrasCatalog)
// The giver's pieces always stay first. Old saves held the whole tree;
// recover only its personal suffix, without editing the sealed composition.
function addedPieces(saved,original){
  const valid=k=>typeof k==='string'&&Object.hasOwn(extrasCatalog,k)
  if(Array.isArray(saved.added))return saved.added.filter(valid).slice(0,8-original.length)
  if(!Array.isArray(saved.extra))return []
  const old=saved.extra.filter(valid)
  if(original.every((k,i)=>k===old[i]))return old.slice(original.length,8)
  const remaining=original.slice()
  return old.filter(k=>{const i=remaining.indexOf(k);if(i<0)return true;remaining.splice(i,1);return false}).slice(0,8-original.length)
}

export function present(app,gift,id,selected,options={}) {
  const preview=id==='preview',storageKey='wishes-v1:'+id
  const state={preview,skipLaunch:preview&&selected!=null,open:false,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,snow:gift.snow,theme:gift.theme,extra:[...(gift.ornaments||[])],seen:[],layout:{},fallback:false}
  let starNote='', personal=[], legacyLook=null
  const gifted=()=>gift.ornaments||[]
  function assemble(){state.extra=[...gifted(),...personal]}
  state.crown=gift.crown||'star'
  if (!preview) try {
    const saved=JSON.parse(localStorage.getItem(storageKey))
    if(Array.isArray(saved?.seen))state.seen=[...new Set(saved.seen.filter(index=>Number.isInteger(index)&&index>=0&&index<gift.photos.length))]
    if(saved && gift.editable){
      personal=addedPieces(saved,gifted());assemble()
      const oldLook=Array.isArray(saved.added)?saved.legacyLook:saved
      if(oldLook&&typeof oldLook==='object'){
        if(Number.isFinite(oldLook.snow))state.snow=Math.min(100,Math.max(0,oldLook.snow))
        if(Object.hasOwn(themes,oldLook.theme))state.theme=oldLook.theme
        if(state.snow!==gift.snow||state.theme!==gift.theme)legacyLook={snow:state.snow,theme:state.theme}
      }
      if(typeof saved.starNote==='string')starNote=saved.starNote.slice(0,60)
    }
  } catch {}
  function save(){
    if(preview) return
    try {localStorage.setItem(storageKey,JSON.stringify({snow:state.snow,theme:state.theme,extra:state.extra,added:personal,legacyLook,seen:state.seen,starNote}));return true}
    catch {toast('Storage unavailable. Changes last until you leave.')}
  }
  const photos=gift.photos,total=photos.length
  const fullPhotos=new Map()
  window.addEventListener('pagehide',()=>{for(const url of fullPhotos.values())URL.revokeObjectURL(url);fullPhotos.clear()},{once:true})
  app.className='gift'
  horizon(app,gift.landscape)
  app.dataset.theme=state.theme
  app.classList.toggle('long-intro',gift.intro.length>42||gift.recipient.length>15)
  if(gift.sender.length>8)app.style.setProperty('--byline','15px')
  app.innerHTML=`<div class="landscape"></div><div class="shade"></div><div class="comet"></div>
    <div class="fir" aria-hidden="true"></div>
    <canvas id="world" aria-hidden="true"></canvas>
    <header><div class="brand">${brand}</div><div class="utilities">
    <button id="music" title="Music settings" aria-label="Music settings" aria-expanded="false"><i class="bars"><i></i><i></i><i></i><i></i><i></i></i><span>Music</span></button>
    ${button('full','Maximize','Full screen',false)}</div></header><section hidden id="player"></section>
    <section class="cover">
      <div class="dedication"><i></i>${star}<span>For ${safe(gift.recipient)}</span>${star}<i></i></div>
      <h1>December<em>${star}Wishes${star}</em></h1>
      <p>${safe(gift.intro)}</p><button class="gold" id="open">${icon('Gift')}<span aria-live="polite">Open your gift</span>${icon('ArrowRight')}</button>
    </section>
    <footer><span>25 ${star} DEC ${star} 2026</span><span>From <b>${safe(gift.sender)}</b></span></footer>
    <section id="explore" hidden>
      <div id="orbit"></div><div id="extras"></div>
      <button id="peak" aria-label="Make a wish"></button>
      <div class="heading">${button('back','ArrowLeft','Back to cover',false)}<span>For ${safe(gift.recipient)}</span></div>
      <nav aria-label="Tree controls">${button('spread','Sparkles','Scatter')}${button('gallery','Images','Album')}${button('letter','Mail','Letter')}${gift.editable?button('decorate','Palette','Decorate'):''}${button('card','Download','Card')}${button('gesture','Hand','Hands')}</nav>
      <aside id="camera" hidden><video id="handVideo" muted playsinline webkit-playsinline x5-playsinline></video><span id="signal"></span>${button('stopCamera','X','Stop camera',false)}</aside>
      <div id="hint">Turn the tree. Tap a gold locket.</div>
    </section>
    <dialog id="dialog"></dialog><output role="status" hidden id="toast"></output>`
  const soundtrack=music(gift,options.loadMusic),dialog=byId('dialog'),explore=byId('explore')
  // Give the dedication its own first paint. Warm the controls behind
  // the opaque landscape while the renderer draws its first frame.
  if(!preview)requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(state.open||document.hidden)return
    explore.setAttribute('inert','')
    explore.classList.add('priming')
    requestAnimationFrame(()=>explore.classList.remove('priming'))
  }))
  const space=orbit(app,state,photos,focus,dialog)
  function show(content,kind='',furniture='') {
    dialog.oncancel=null
    const paper=kind.startsWith('paper')
    app.classList.toggle('reading',kind==='envelope'||paper)
    dialog.className=kind
    const body=paper?'<div class="paper-body" tabindex="0">'+content+'</div>':content
    dialog.innerHTML=`<div class="closer">${furniture}${button('close','X','Close',false)}</div>${body}`
    const heading=dialog.querySelector('h2')
    dialog.removeAttribute('aria-labelledby')
    if(heading){heading.id=heading.id||'gift-dialog-heading';dialog.setAttribute('aria-labelledby',heading.id);dialog.removeAttribute('aria-label')}
    else dialog.setAttribute('aria-label','Gift details')
    byId('close').onclick=()=>dialog.close()
    if(!dialog.open) dialog.showModal()
    dialog.scrollTop=0;byId('close').focus({preventScroll:true})
  }
  dialog.onclick=event=>{if(event.target===dialog){const box=dialog.getBoundingClientRect();if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dialog.close()}}
  dialog.addEventListener('close',()=>{if(!dialog.open)app.classList.remove('reading')})
  byId('full').onclick=async()=>{
    try {
      if(document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{toast('Full screen is unavailable here.')}
  }
  document.addEventListener('fullscreenchange',()=>{
    const full=!!document.fullscreenElement
    byId('full').innerHTML=icon(full?'Minimize':'Maximize');byId('full').setAttribute('aria-label',full?'Exit full screen':'Full screen')
  })
  if(!document.fullscreenEnabled)byId('full').hidden=true
  let spread=false,current=0
  byId('spread').setAttribute('aria-pressed','false')
  function scatter(value) {
    spread=value;space.spread(value)
    byId('spread').setAttribute('aria-pressed',String(value))
    byId('spread').innerHTML=icon(value?'TreePine':'Sparkles')+`<span>${value?'Gather':'Scatter'}</span>`
    byId('spread').setAttribute('aria-label',value?'Gather':'Scatter')
    byId('spread').title=value?'Gather':'Scatter'
    byId('hint').textContent=value?'Drag to explore. Tap a photo to read.':'Turn the tree. Tap a gold locket.'
  }
  function surprise() {
    if(state.seen.length<total) {
      const next=photos.findIndex((photo,index)=>!state.seen.includes(index))
      show(`${icon('Gift')}<h2>${total-state.seen.length} more to find</h2><p>Read each little story to untie the ribbon.</p><button class="gold" id="readNext">Find the next one ${icon('ArrowRight')}</button>`)
      byId('readNext').onclick=()=>focus(next)
    } else {
      soundtrack.twinkle()
      show(`<div class="seal">${icon('Gift')}</div><h2>One last thing</h2><p class="prose">${safe(gift.secret)}</p><div class="signature">${safe(gift.sender)}</div><button id="keep" class="gold">Make a keepsake</button>`,'paper')
      byId('keep').onclick=()=>card(current)
    }
  }
  function focus(index,origin){
    const previous=current
    current=(index+total)%total
    const photo=photos[current]
    const location=origin?.getBoundingClientRect()
    const paging=dialog.open&&dialog.classList.contains('photo')
    const enlarged=paging&&dialog.classList.contains('lightbox')
    const priorControl=paging&&document.activeElement?.matches(':focus-visible')&&['previous','next','toAlbum'].includes(document.activeElement.id)?document.activeElement.id:null
    if(!state.seen.includes(current)){state.seen.push(current);save();soundtrack.twinkle()}
    const furniture=`<span class="folio-label">Memory <b>${String(current+1).padStart(2,'0')}</b></span><button id="photoZoom" type="button" aria-label="Enlarge photo" title="Enlarge photo" aria-pressed="false">${icon('Expand')}</button>`
    show(`<button class="picture" aria-label="Enlarge photo"><img class="portrait" draggable="false" alt="${safe(photo.title)}"></button><div class="story"><div class="paging">${button('previous','ChevronLeft','Previous photo',false)}<button id="toAlbum" aria-label="Back to album">${icon('Images')}${current+1} &nbsp;/&nbsp; ${total}</button>${button('next','ChevronRight','Next photo',false)}</div><h2>${safe(photo.title)||'Photo '+(current+1)}</h2><p class="prose">${safe(photo.note)}</p>${state.seen.length===total?button('surprise','Gift','Unwrap your surprise'):''}${button('photoCard','Download','Make a card')}</div>`,'photo',furniture)
    const picture=dialog.querySelector('.picture'),image=picture.querySelector('img')
    const zoom=byId('photoZoom')
    image.onerror=()=>{if(!picture.isConnected)return;dialog.classList.remove('lightbox');picture.textContent='Photo unavailable.';picture.disabled=true;zoom.disabled=true}
    const photoIndex=current
    image.src=fullPhotos.get(photoIndex)||photo.src
    if(options.loadPhoto&&!fullPhotos.has(photoIndex))options.loadPhoto(photoIndex).then(async blob=>{
      if(!image.isConnected||!dialog.open)return
      const url=URL.createObjectURL(blob)
      const check=new Image()
      check.src=url
      try{await check.decode()}catch{URL.revokeObjectURL(url);return}
      if(!image.isConnected||!dialog.open){URL.revokeObjectURL(url);return}
      fullPhotos.set(photoIndex,url)
      image.src=url
    }).catch(()=>{}) // Keep the authenticated preview if the full-size asset fails.
    byId('next').onclick=()=>focus(current+1);byId('previous').onclick=()=>focus(current-1)
    byId('toAlbum').setAttribute('aria-label','Back to album, memory '+(current+1)+' of '+total)
    byId('toAlbum').innerHTML=(current+1)+' / '+total+'<span aria-hidden="true">·</span>'+icon('Images')+'Album'
    byId('toAlbum').onclick=()=>openAlbum(current)
    if(priorControl)byId(priorControl).focus({preventScroll:true})
    byId('photoCard').onclick=()=>card(current,true)
    if(total===1){byId('previous').hidden=true;byId('next').hidden=true;byId('toAlbum').style.marginInline='auto'}
    if(byId('surprise'))byId('surprise').onclick=surprise
    function enlarge(full){
      dialog.classList.toggle('lightbox',full)
      const label=full?'Return to story':'Enlarge photo'
      picture.setAttribute('aria-label',label)
      zoom.setAttribute('aria-label',label);zoom.title=label;zoom.setAttribute('aria-pressed',String(full))
      zoom.innerHTML=icon(full?'Minimize':'Expand')
      dialog.scrollTop=0
    }
    const toggle=()=>enlarge(!dialog.classList.contains('lightbox'))
    zoom.onclick=toggle
    dialog.oncancel=event=>{
      if(dialog.classList.contains('lightbox')&&picture.isConnected){event.preventDefault();enlarge(false);picture.focus({preventScroll:true})}
    }
    if(enlarged)enlarge(true)
    let start,handled=false
    picture.onpointerdown=event=>{
      if(!event.isPrimary){start=null;handled=true;return}
      if(event.button!==0)return
      handled=false
      start={left:event.clientX,top:event.clientY,time:event.timeStamp}
      picture.setPointerCapture(event.pointerId)
    }
    picture.onpointercancel=()=>{start=null;handled=true}
    picture.onpointerup=event=>{
      if(!start||!event.isPrimary)return
      const across=event.clientX-start.left,down=event.clientY-start.top,duration=event.timeStamp-start.time
      start=null
      handled=event.pointerType==='touch'||Math.hypot(across,down)>12
      if(total>1&&Math.abs(across)>42&&Math.abs(across)>Math.abs(down)*1.45){
        requestAnimationFrame(()=>{
          if(dialog.open&&picture.isConnected)focus(current+(across<0?1:-1))
        })
      }else if(event.pointerType==='touch'&&Math.hypot(across,down)<=12&&duration<550)toggle()
    }
    picture.onclick=event=>{if(!event.detail||!handled)toggle()}
    if(!state.reduced&&dialog.animate){
      if(paging){
        const direction=index>previous?1:-1
        picture.animate([{opacity:.3,transform:'translateX('+direction*26+'px)'},{opacity:1,transform:'none'}],{duration:280,easing:'ease-out'})
      }else if(location?.width){
        const horizontal=location.left+location.width/2-innerWidth/2
        const vertical=location.top+location.height/2-innerHeight/2
        const scale=Math.min(.76,location.width/dialog.offsetWidth)
        dialog.animate([{opacity:.35,transform:'translate('+horizontal+'px,'+vertical+'px) scale('+scale+') rotateY(35deg)'},{opacity:1,transform:'none'}],{duration:480,easing:'cubic-bezier(.18,.75,.23,1)'})
      }
    }
  }
  byId('peak').onclick=()=>{
    space.bless()
    soundtrack.twinkle()
    show(`${star}<h2>${safe(gift.wish)}</h2><div class="signature">${safe(gift.sender)}</div>${gift.editable?`<label for="starNote">A note to your future self</label><textarea id="starNote" maxlength="60" rows="3" placeholder="When I come back next Christmas…">${safe(starNote)}</textarea><small>Saved only in this browser. Never sent.</small><button class="gold" id="hangWish">${icon('Star')}Keep in the star</button>`:''}`,'star-letter')
    if(gift.editable)byId('hangWish').onclick=()=>{
      starNote=byId('starNote').value.trim();dialog.close();space.bless();soundtrack.twinkle()
      if(save())toast(starNote?'Your note is tucked inside the star.':'Your note has been removed.')
    }
  }
  function openAlbum(returnTo){
    const opened=state.seen.length, next=photos.findIndex((_,i)=>!state.seen.includes(i))
    const action=next<0?'Unwrap your surprise':opened?'Open the next memory':'Open the first memory'
    const tiles=photos.map((photo,i)=>{
      const read=state.seen.includes(i),name=photo.title||'Photo '+(i+1)
      return '<button class="album-print" data-photo="'+i+'" aria-label="'+safe(name)+', memory '+(i+1)+' of '+total+(read?', opened':'')+'"><span class="thumb" aria-hidden="true">'+(read?'<i class="read-mark">'+icon('Check')+'</i>':'')+'</span><span class="print-caption"><span class="print-no">'+String(i+1).padStart(2,'0')+'</span><span>'+safe(name)+'</span></span></button>'
    }).join('')
    show('<div class="album-heading"><h2>Our little moments</h2><p>A December album for '+safe(gift.recipient)+'.</p></div><div class="album-index"><span>'+opened+' of '+total+' opened</span><button id="albumContinue">'+action+icon(next<0?'Gift':'ArrowRight')+'</button></div><div class="gallery">'+tiles+'</div>','album-sheet')
    byId('albumContinue').onclick=next<0?surprise:()=>focus(next)
    dialog.querySelectorAll('[data-photo]').forEach((node,index)=>{
      const slot=node.querySelector('.thumb')
      square(photos[index]).then(canvas=>{
        if(!node.isConnected)return
        const copy=canvas.cloneNode(false)
        copy.getContext('2d').drawImage(canvas,0,0)
        slot.prepend(copy)
      })
      node.onclick=()=>focus(index,node)
    })
    if(Number.isInteger(returnTo)){
      const previous=dialog.querySelector('[data-photo="'+returnTo+'"]')
      if(previous){previous.focus({preventScroll:true});previous.scrollIntoView({block:'nearest'})}
    }
  }
  byId('gallery').onclick=()=>openAlbum()
  byId('letter').onclick=()=>{
    const chinese=/[\u3400-\u9fff]/.test(gift.letter)
    if(chinese)document.fonts?.load('400 19px "December Ink"','信').catch(()=>{})
    const recipient=safe(gift.recipient)
    show(`<div class="post-display">
      <p class="post-edition">December post <i aria-hidden="true"></i> 25 December 2026</p>
      <h2>A letter for ${recipient}</h2>
      <button id="unseal" type="button" aria-label="Break the seal and open the letter" aria-describedby="post-hint">
        <span class="post-object" aria-hidden="true">
          <span class="post-back"></span>
          <span class="post-sheet"><span>${star}</span><em>Dear ${recipient},</em><i></i></span>
          <span class="post-pocket"></span><span class="post-flap"></span>
          <span class="post-wax">${star}</span>
        </span>
      </button>
      <p id="post-hint">Break the wax seal to open.</p>
    </div>`,'envelope')
    const seal=byId('unseal'),sheet=seal.querySelector('.post-sheet')
    seal.focus({preventScroll:true})
    seal.onclick=()=>{
      if(seal.getAttribute('aria-disabled')==='true')return
      seal.setAttribute('aria-disabled','true')
      soundtrack.twinkle()
      const read=()=>{
        if(!dialog.open||!seal.isConnected)return
        // Preserve the original text, including blank lines, for copying.
        const body=chinese?safe(gift.letter).replace(/(\r?\n){2}/g,breaks=>'<span class="ink-break">'+breaks+'</span>'):safe(gift.letter)
        show(`<div class="seal">${icon('Mail')}</div><h2 tabindex="-1">Dear ${recipient},</h2><p class="prose"${chinese?' lang="zh-Hans"':''}>${body}</p><div class="signature">${safe(gift.sender)}</div><small>Christmas · 2026</small>`,'paper letter')
        dialog.querySelector('h2').focus({preventScroll:true})
      }
      if(state.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches){read();return}
      dialog.classList.add('unsealing')
      const slide=sheet.getAnimations?.().find(animation=>animation.animationName==='post-extract')
      if(slide)slide.finished.then(read,read)
      else read()
    }
  }
  function extras() {
    byId('extras').innerHTML=state.extra.map(name=>Object.hasOwn(jewels,name)?'<i class="atelier-piece"><canvas data-piece="'+name+'" width="96" height="96" aria-hidden="true"></canvas></i>':'<i>'+icon(name)+'</i>').join('')
    byId('extras').querySelectorAll('[data-piece]').forEach(n=>jewelIcon(n,n.dataset.piece))
    app.dataset.theme=state.theme;save()
  }
  let guestSelection='circlet'
  if(gift.editable) byId('decorate').onclick=()=>{
    const made=gifted().length,free=8-state.extra.length,fixedFull=made===8
    const room=free===0?(fixedFull?'All eight places were filled by the giver.':'Your tree is full. Remove your last ornament to make room.'):(free===1?'One open place':free+' open places')
    show(`<div class="branch-heading"><h2>${fixedFull?'A finished tree':'Hang an ornament'}</h2><p>${fixedFull?'This tree came fully dressed. You can still tuck a private wish into the star.':'Choose one for your tree. The gift stays as it was sent.'}</p></div>
      ${fixedFull?'':`<div class="charm-picker"><div class="charm-choice">
        <button id="guestCharm" type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="guestChoices" aria-labelledby="guestCharmLabel guestCharmValue">
          <canvas id="guestStamp" width="96" height="96" aria-hidden="true"></canvas><span><small id="guestCharmLabel">Ornament box</small><strong id="guestCharmValue"></strong></span>${icon('ChevronRight')}
        </button><button type="button" id="guestHang" ${free===0?'disabled':''} aria-describedby="guestCount">Hang</button></div>
        <div id="guestCabinet" hidden><div class="charm-cabinet-cap" aria-hidden="true">Choose an ornament <small>${decorations.length} designs</small></div>
          <div class="charm-shelf" id="guestChoices" role="listbox" aria-label="Tree ornaments">
            ${Object.entries(extrasCatalog).map(([key,label])=>`<button class="charm-tile" type="button" role="option" tabindex="-1" aria-selected="false" data-charm="${key}"><canvas width="72" height="72" aria-hidden="true"></canvas><span>${safe(label)}</span>${icon('Check')}</button>`).join('')}
          </div></div></div>`}
      <div class="branch-foot"><small id="guestCount" role="status">${safe(room)}</small>
        ${personal.length?`<button type="button" id="undoPiece" aria-label="Remove your last ornament: ${safe(extrasCatalog[personal.at(-1)])}">${icon('RotateCcw')}Undo last</button>`:''}
      </div>
      ${legacyLook?`<div class="legacy-look"><small>Your earlier light and snow are still saved here.</small>${button('reset','RotateCcw','Use gifted light & snow')}</div>`:''}
      ${fixedFull?button('branchWish','Star','Open the wish'):''}`,'branch-room')
    if(!fixedFull){
      charmCabinet(dialog,extrasCatalog,guestSelection,jewelIcon,key=>{guestSelection=key})
      byId('guestHang').onclick=()=>{
        if(state.extra.length>=8)return
        personal.push(guestSelection);assemble();space.hang(state.extra.length-1);scatter(false);extras();soundtrack.twinkle();dialog.close()
      }
    }else byId('branchWish').onclick=()=>byId('peak').click()
    if(personal.length)byId('undoPiece').onclick=()=>{
      personal.pop();assemble();extras();space.wake();dialog.close()
    }
    if(legacyLook)byId('reset').onclick=()=>{
      legacyLook=null;state.theme=gift.theme;state.snow=gift.snow;extras();space.wake();dialog.close()
    }
  }
  async function card(index,fromStory=false) {
    if(fromStory){
      const scroll=dialog.scrollTop
      dialog.addEventListener('close',()=>{
        if(dialog.open||!state.open)return
        focus(index)
        byId('photoCard').focus({preventScroll:true})
        dialog.scrollTop=scroll
        const img=dialog.querySelector('.portrait')
        if(!img.complete)img.addEventListener('load',()=>{
          if(img.isConnected&&dialog.open)dialog.scrollTop=scroll
        },{once:true})
      },{once:true})
    }
    show('<p id="printing">Printing your card…</p>')
    const placeholder=byId('printing')
    try {
      const {printCard}=await import('./card.js')
      if(!dialog.open||!placeholder.isConnected)return
      await printCard(dialog,gift,state,index,show)
    } catch {if(dialog.open) show('<p>Please check the photo and try again.</p>')}
  }
  byId('card').onclick=()=>card(-1)
  const hands=options.hands ? gestures({
    report:space.report,
    spread(value){
      if(dialog.open){if(value||!dialog.classList.contains('photo'))return;dialog.close()}
      scatter(value)
    },
    tracking:space.tracking,lock:space.lock,
    busy:space.busy,suspended:space.suspended,rotate:space.rotate,focus:space.pinch,interval:space.interval
  }) : {stop(){}}
  byId('gesture').hidden=!options.hands
  byId('gesture').disabled=!options.hands
  if(options.hands)byId('gesture').onclick=()=>{
    if(hands.active())return hands.stop()
    if(!window.isSecureContext){
      show(`${icon('Hand')}<h2>Camera needs HTTPS</h2><p>This preview supports touch. For hand tracking, open the private HTTPS preview in Safari or Chrome.</p>`)
      return
    }
    show(`${icon('Hand')}<h2>Conduct the stars</h2><p>Open your palm to scatter the photos. Move sideways to bring one to the front. Pinch anywhere to open the gold-framed photo. Make a fist to return.</p><p>Video stays on this device and is never saved. Leaving the tab stops the camera.</p><button class="gold" id="activate">${icon('Camera')}Start camera</button>`)
    byId('activate').onclick=()=>{dialog.close();hands.start()}
  }
  byId('spread').onclick=()=>scatter(!spread)
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'){byId('player').hidden=true;byId('music').setAttribute('aria-expanded','false')}
    if(!state.open||event.target.matches('input,select,textarea'))return
    const direction=event.key==='ArrowLeft'?-1:event.key==='ArrowRight'?1:0
    if(!direction)return
    if(dialog.open){if(dialog.classList.contains('photo'))focus(current+direction)}
    else space.key(direction)
  })
  let opening=false
  function dismissHint(){
    if(state.open)byId('hint').hidden=true
  }
  app.addEventListener('pointerdown',dismissHint)
  app.addEventListener('keydown',dismissHint)
  function enterScene(moveFocus){
    state.open=true;opening=false
    const unwrap=byId('open')
    unwrap.removeAttribute('aria-busy');unwrap.querySelector('span').textContent='Open your gift'
    // Establish the new controls before moving focus out of the cover.
    byId('hint').hidden=!!state.seen.length||preview
    explore.classList.remove('priming')
    explore.removeAttribute('inert')
    app.classList.toggle('rising',!state.reduced&&!state.skipLaunch)
    app.classList.add('opened');explore.hidden=false
    if(moveFocus)byId('back').focus({preventScroll:true})
    if(state.seen.length===total&&gift.editable&&!starNote&&!preview){
      byId('hint').textContent='Tap the star to leave a wish for next year.'
      byId('hint').hidden=false
    }
    extras();space.enter()
  }
  function openGift(play){
    if(state.open||opening||app.classList.contains('returning'))return
    if(play)soundtrack.enter()
    if(!play||space.ready){enterScene(play);return}
    opening=true
    const unwrap=byId('open')
    unwrap.setAttribute('aria-busy','true');unwrap.querySelector('span').textContent='Opening gift…'
    // Let the browser composite the first cover draw before the camera moves.
    space.waitForTree().then(()=>requestAnimationFrame(()=>{
      if(unwrap.isConnected)enterScene(play)
    }))
  }
  byId('open').onclick=()=>openGift(true)
  if(preview){
    function arrange(index,crop){
      if(!Number.isInteger(index)||!photos[index]||!validCrop(crop))return
      if(crop)setCrop(photos[index],crop)
      openGift(false)
      if(!spread)scatter(true)
      space.arrange(index)
    }
    window.addEventListener('message',event=>{
      if(event.origin!==location.origin||event.source!==parent)return
      if(event.data?.type==='frame')arrange(event.data.selected,event.data.crop)
      if(event.data?.type==='pieces'&&Array.isArray(event.data.pieces)&&event.data.pieces.length<=8&&event.data.pieces.every(k=>Object.hasOwn(extrasCatalog,k))){
        gift.ornaments=event.data.pieces.slice();personal=[];assemble();extras();if(state.extra.length)space.hang(state.extra.length-1);space.wake()
      }
      if(event.data?.type==='scene'){
        const {theme,snow,crown,landscape='shore'}=event.data
        if(!Object.hasOwn(landscapes,landscape))return
        if(!Object.hasOwn(themes,theme)||!Object.hasOwn(crowns,crown)||!Number.isFinite(snow)||snow<0||snow>100)return
        horizon(app,landscape)
        Object.assign(gift,{theme,snow,crown,landscape});Object.assign(state,{theme,snow,crown})
        app.dataset.theme=theme
        space.wake()
      }
      if(event.data?.type==='scale'&&Number.isFinite(event.data.factor))space.fitPreview(event.data.factor)
    })
    if(selected==='tree')openGift(false)
    else arrange(selected)
  }
  byId('back').onclick=()=>{
    state.open=false;hands.stop();byId('explore').hidden=true
    app.classList.remove('opened');scatter(false);space.leave()
  }
}
