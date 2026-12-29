import './studio.css'
import {extrasCatalog,jewelIcon} from './jewels.js'
import {panoramas} from './scenery.js'
import {crowns,marks,engrave} from './motifs.js'
import {drawCrop,editCrop,loadImage,square} from './photos.js'
import { sample, landscapes, themes, tracks, validate, letterLimit, maxGiftBytes, sealedGiftBytes, selectOptions, escapeHTML as safe } from './data.js'
import { byId, button, icon, brand, toast } from './ui.js'

function branchCapacity(gift){
  const count=gift.ornaments?.length||0
  const detail=gift.editable?(count===8?'Full. Leave a place open if you want them to hang something.':(8-count)+' open for the recipient.'):(count===8?'All places filled.':'')
  return count+' / 8 placed'+(detail?' · '+detail:'')
}

async function openBook() {
  const store=await new Promise((resolve,reject)=>{
    const request=indexedDB.open('december-wishes-public-maker',1)
    request.onupgradeneeded=()=>request.result.createObjectStore('studio')
    request.onerror=()=>reject(request.error);request.onsuccess=()=>resolve(request.result)
  })
  const transact=(mode,action)=>new Promise((resolve,reject)=>{
    const transaction=store.transaction('studio',mode)
    const shelf=transaction.objectStore('studio')
    transaction.oncomplete=()=>resolve(operation?.result)
    transaction.onabort=()=>reject(transaction.error || new Error('Draft save was interrupted.'))
    let operation
    try{operation=action(shelf)}catch(error){transaction.abort();reject(error)}
  })
  const load=key=>transact('readonly',shelf=>shelf.get(key))
  let binary=false
  try{await transact('readwrite',shelf=>{shelf.put(new Blob(['1']),'probe');shelf.delete('probe')})}
  catch{binary=true}
  const changes=new Map()
  return {
    binary,
    load,
    attach(entry){
      const id='original:'+crypto.getRandomValues(new Uint32Array(4)).join('-')
      changes.set(id,entry.original)
      entry.original={id,name:entry.filename,type:entry.mime}
      delete entry.filename;delete entry.mime
    },
    discard(entry){if(entry.original?.id)changes.set(entry.original.id,null)},
    async retrieve(original){
      const file=changes.get(original.id)||await load(original.id)
      if(!file)throw Error('Original unavailable')
      return file instanceof Blob?file:new Blob([file],{type:original.type})
    },
    async save(library){
      const batch=new Map(changes)
      await transact('readwrite',shelf=>{
        for(const [key,file] of batch)file?shelf.put(file,key):shelf.delete(key)
        return shelf.put(library,'drafts')
      })
      for(const [key,file] of batch)if(changes.get(key)===file)changes.delete(key)
    }
  }
}

function portable(gift) {
  const photos=gift.photos.map(({src,title,note,crop,mark})=>({src,title,note,crop,mark}))
  return {...gift,photos}
}

// An example image may already have a maker's own caption. Compare the
// fields independently so only untouched illustrative text is removed.
const examplePhotoText=new Map(sample().photos.map(entry=>[entry.src,entry]))
function replacePhoto(old,fresh) {
  const example=examplePhotoText.get(old.src)
  return {...fresh,
    title:example && old.title===example.title?'':old.title,
    note:example && old.note===example.note?'':old.note,
    mark:old.mark
  }
}

function asDataURL(blob){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob)
  })
}

async function ingest(file,binary) {
  const heif=/^image\/hei[cf](-sequence)?$/i.test(file.type)||/\.hei[cf]$/i.test(file.name)
  if((!heif&&!/^image\/(jpeg|webp|png)$/.test(file.type)) || file.size>24*1024**2)throw Error('Choose a HEIC, HEIF, JPG, PNG or WebP up to 24 MiB. Your photos have not changed.')
  const canvas=document.createElement('canvas')
  const url=URL.createObjectURL(file)
  let image
  try{
    image=await loadImage(url)
    const width=image.naturalWidth??image.width,height=image.naturalHeight??image.height
    if(!width||!height)throw Error()
    const ratio=Math.min(1,2560/Math.max(width,height))
    canvas.width=Math.max(1,Math.round(width*ratio))
    canvas.height=Math.max(1,Math.round(height*ratio))
    const brush=canvas.getContext('2d',{alpha:false})
    brush.fillStyle='#fff';brush.fillRect(0,0,canvas.width,canvas.height)
    brush.imageSmoothingQuality='high'
    brush.drawImage(image,0,0,canvas.width,canvas.height)
    image.close?.();image.removeAttribute?.('src');image=null
    for(const quality of [.9,.82,.72,.61]){
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality))
      if(blob&&blob.size<=2250000)return {src:await asDataURL(blob),title:'',note:'',original:binary?await file.arrayBuffer():file,filename:file.name,mime:file.type||(/\.heif$/i.test(file.name)?'image/heif':'image/heic')}
    }
    throw Error()
  }catch{
    if(heif)throw Error('Could not open this HEIC/HEIF. Try exporting it as a JPEG. Your photos have not changed.')
    throw Error('Could not read this photo. Try a smaller JPG, PNG or WebP. Your photos have not changed.')
  }finally{
    image?.close?.();image?.removeAttribute?.('src')
    canvas.width=canvas.height=1
    URL.revokeObjectURL(url)
  }
}

function downloadFile(file,name) {
  const link=document.createElement('a')
  link.href=URL.createObjectURL(file);link.download=name;link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}

function musicData(file) {
  if(!file.type.startsWith('audio/')||!new Audio().canPlayType(file.type)||file.size>12*1024**2)throw Error('Choose a playable audio file up to 12 MB. MP3 works best.')
  return asDataURL(file).then(src=>({name:file.name.slice(0,160),src}))
}

export async function studio(app) {
  app.className='studio'
  let book,stored
  try{book=await openBook();stored=await book.load('drafts')}catch{book=null}
  const library=stored||{drafts:[sample(),sample(true)],links:[],active:0}
  const compactView=matchMedia('(max-width: 1119px)')
  const automaticMode=()=>compactView.matches?'phone':'desktop'
  let tab=0,photo=0,mode=automaticMode(),timer,pending=0,saveTimer,cropTimer
  let showPhotos=false,selectedView=false
  const active=()=>library.drafts[library.active]
  // Draft indices are stable (append-only). Keep numeric editor locations apart
  // from personal media, so moving between photos does not re-save a large gift.
  const placeKey='december-wishes-public-maker-places-v1'
  let places={}
  if(book)try {
    const value=JSON.parse(localStorage.getItem(placeKey)||'{}')
    if(value && typeof value==='object' && !Array.isArray(value))places=value
  }catch{}
  function rememberPlace() {
    if(places[library.active]?.tab===tab && places[library.active]?.photo===photo)return
    places[library.active]={tab,photo}
    if(book)try{localStorage.setItem(placeKey,JSON.stringify(places))}catch{}
  }
  function restorePlace() {
    const saved=places[library.active]
    tab=Number.isInteger(saved?.tab)&&saved.tab>=0&&saved.tab<=2?saved.tab:0
    photo=Number.isInteger(saved?.photo)?Math.max(0,Math.min(saved.photo,active().photos.length-1)):0
    showPhotos=tab===1
  }
  restorePlace()
  app.innerHTML=`<header><h1 class="brand">${brand}</h1><select id="drafts" aria-label="Choose a draft"></select>${button('create','Plus','New')}<span id="status"></span>${button('manage','BookOpen','Links')}<button id="publish" class="primary">${icon('Send')}Publish</button></header>
    <div class="workspace"><aside><div id="tabs">${['Letter','Photos','Scene'].map((text,index)=>`<button data-tab="${index}">${text}</button>`).join('')}</div><div id="fields"></div>
    <div id="saveRecovery" class="save-recovery" hidden><span id="saveProblem" role="status"></span><button id="retrySave" type="button">Retry save</button></div>
    <div class="backup">${button('export','Save','Export draft')}${button('import','FileUp','Import draft')}<input hidden type="file" id="load" accept=".json"></div></aside>
    <section class="stage"><div class="tools">${button('desktop','Monitor','Desktop',false)}${button('phone','Smartphone','Phone',false)}${button('refresh','RotateCcw','Replay',false)}${button('enlarge','Expand','Full preview')}</div><div id="screen"><iframe src="?view=preview" title="Live preview" allowfullscreen></iframe><div id="previewHelp" class="preview-help" hidden><span id="previewMessage" role="status"></span><button id="retryPreview" type="button">Retry preview</button></div></div></section></div>
    <dialog id="dialog"></dialog><output id="toast" hidden></output>`
  const frame=app.querySelector('iframe'),dialog=byId('dialog')
  function fit() {
    const screen=byId('screen'),width=mode==='phone'?390:1440,height=mode==='phone'?844:900
    const factor=Math.min(screen.clientWidth/width,screen.clientHeight/height)
    frame.style.cssText=`width:${width}px;height:${height}px;transform:translate(-50%,-50%) scale(${factor})`
    frame.contentWindow.postMessage({type:'scale',factor},location.origin)
    for(const key of ['desktop','phone']){
      byId(key).classList.toggle('selected',key===mode)
      byId(key).setAttribute('aria-pressed',String(key===mode))
    }
  }
  const previewHelp=byId('previewHelp'),retryPreview=byId('retryPreview')
  let previewWatch
  function watchPreview(){
    clearTimeout(previewWatch)
    previewWatch=setTimeout(()=>{
      byId('previewMessage').textContent=navigator.onLine
        ?'The preview hasn’t loaded. You can keep editing.'
        :'The preview is offline. You can keep editing.'
      previewHelp.hidden=false;retryPreview.disabled=false
    },navigator.onLine?7000:1200)
  }
  function updatePreview() {
    clearTimeout(timer);clearTimeout(cropTimer);showPhotos=tab===1
    watchPreview();frame.src='?view=preview'
  }
  function retryFrame(){
    byId('previewMessage').textContent='Reopening the preview…'
    retryPreview.disabled=true;updatePreview()
  }
  retryPreview.onclick=retryFrame
  window.addEventListener('online',()=>{if(!previewHelp.hidden)retryFrame()})
  watchPreview()
  window.addEventListener('message',event=>{
    if(event.source!==frame.contentWindow || event.origin!==location.origin ||event.data!=='ready')return
    clearTimeout(previewWatch);previewHelp.hidden=true;retryPreview.disabled=false
    const gift={...portable(active()),recipient:active().recipient.trim()||'You',sender:active().sender.trim()||'Me'}
    frame.contentWindow.postMessage({gift,selected:showPhotos?photo:tab===2&&!replay?'tree':null},location.origin)
    fit()
  })
  new ResizeObserver(fit).observe(byId('screen'))
  compactView.addEventListener('change',()=>{if(!selectedView){mode=automaticMode();fit()}})
  byId('desktop').onclick=()=>{selectedView=true;mode='desktop';fit()};byId('phone').onclick=()=>{selectedView=true;mode='phone';fit()}
  function enlarge(){
    const expanded=app.classList.toggle('zoomed')
    const label=expanded?'Close preview':'Expand preview'
    byId('enlarge').innerHTML=icon(expanded?'X':'Expand')+'<span>'+(expanded?'Close':'Full preview')+'</span>'
    byId('enlarge').title=label;byId('enlarge').setAttribute('aria-label',label)
  }
  byId('enlarge').onclick=enlarge
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!dialog.open&&app.classList.contains('zoomed'))enlarge()})
  let replay=false
  byId('refresh').onclick=()=>{updatePreview();showPhotos=false;replay=true}
  function choices(){byId('drafts').innerHTML=selectOptions(library.drafts.map((gift,index)=>`${index+1}. For ${gift.recipient||'…'}`),library.active)}
  // Protect the unsaved in-memory revision; only its completed transaction
  // clears the guard. Retry never modifies the draft itself.
  const recovery=byId('saveRecovery'),retry=byId('retrySave'),problem=byId('saveProblem')
  let leaveGuardOn=false
  function warnBeforeLeave(event){event.preventDefault();event.returnValue=true}
  function protectEdits(on){
    if(leaveGuardOn===on)return
    leaveGuardOn=on
    if(on)window.addEventListener('beforeunload',warnBeforeLeave)
    else window.removeEventListener('beforeunload',warnBeforeLeave)
  }
  function showRecovery(message,canRetry){
    recovery.hidden=false;retry.hidden=!canRetry;retry.disabled=false;problem.textContent=message
  }
  retry.onclick=()=>{byId('status').textContent='Saving…';retry.disabled=true;void flush()}
  async function flush(){
    clearTimeout(saveTimer);saveTimer=null
    const version=pending
    if(!book){
      byId('status').textContent='Export to save'
      showRecovery('Local storage is unavailable. Export each edited draft before leaving.',false)
      return
    }
    try{
      await book.save(library)
      if(version===pending){
        byId('status').textContent='Saved locally'
        recovery.hidden=true;retry.disabled=false;problem.textContent='';protectEdits(false)
      }
    }catch(error){
      if(version!==pending)return
      byId('status').textContent='Not saved'
      const reason=error?.name==='QuotaExceededError'?'Storage is full.':'Could not save locally.'
      showRecovery(reason+' Retry, or export each edited draft before leaving.',true)
    }
  }
  function save(refresh=true,later=false,edited=true){
    if(edited)protectEdits(true)
    if(refresh)replay=false
    pending++
    byId('status').textContent='Saving…'
    if(refresh){clearTimeout(timer);timer=setTimeout(updatePreview,540)}
    if(!later){choices();return flush()}
    clearTimeout(saveTimer);saveTimer=setTimeout(flush,300)
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&saveTimer)flush()})
  window.addEventListener('pagehide',()=>{if(saveTimer)flush()})
  function previewPosition(){
    showPhotos=true;clearTimeout(cropTimer)
    cropTimer=setTimeout(()=>{
      const current=active().photos[photo]
      if(tab===1&&current)frame.contentWindow.postMessage({type:'frame',selected:photo,crop:current.crop},location.origin)
    },180)
  }
  function focusPhoto(key) {
    const control=key && byId(key)
    const target=control && !control.disabled?control:byId('fields').querySelector('[data-position="'+photo+'"]')
    target?.focus({preventScroll:true})
  }
  function render() {
    const gift=active(),fields=byId('fields')
    app.classList.toggle('editing-photo',tab===1)
    app.classList.toggle('editing-scene',tab===2)
    rememberPlace()
    app.querySelectorAll('[data-tab]').forEach(node=>{
      const chosen=+node.dataset.tab===tab
      node.classList.toggle('selected',chosen);node.setAttribute('aria-pressed',String(chosen))
    })
    function field(key,label,limit,rows=0,source=gift) {
      const required=tab===0&&requiredLetterFields.some(([name])=>name===key)
      const attrs=`data-field="${key}" maxlength="${limit}" ${required?'aria-required="true"':''}`
      if(key==='letter')return `<label><span class="letter-line">${label}<small id="letterCount"></small></span><textarea ${attrs} rows="${rows}" aria-describedby="letterCount letterWarning">${safe(source[key])}</textarea><small id="letterWarning" role="alert" hidden></small></label>`
      return `<label>${label}${rows?`<textarea ${attrs} rows="${rows}">${safe(source[key])}</textarea>`:`<input ${attrs} value="${safe(source[key])}">`}</label>`
    }
    if(tab===0) {
      fields.innerHTML=`<h2>For ${safe(gift.recipient)}</h2><div class="pair">${field('recipient','Recipient',24)}${field('sender','Your name',24)}</div>${field('intro','Opening line',48,2)}${field('letter','Christmas letter',letterLimit,10)}${field('wish','Wish for the star and card',60,2)}${field('secret','Surprise after the last photo',400,3)}`
    } else if (tab===1) {
      const item=gift.photos[photo]
      fields.innerHTML=`<h2>Photos for ${safe(gift.recipient.trim()||'this gift')} <small>${gift.photos.length} / 12</small></h2>
        <div class="thumbnails">${gift.photos.map((entry,index)=>`<button data-position="${index}" aria-label="Photo ${index+1}" aria-pressed="${index===photo}" class="${index===photo?'picked':''}"></button>`).join('')}${gift.photos.length<12?button('add','ImagePlus','Add photos',false):''}</div>
        <input id="imageFiles" hidden type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/heic-sequence,image/heif-sequence,.heic,.heif" multiple>
        <div id="cropFrame" tabindex="0" role="group" aria-label="Reposition photo by dragging or using arrow keys"><img id="chosenPhoto" alt="Selected photo" draggable="false"></div>
        <div class="crop-help"><span><strong>Photo ${photo+1} of ${gift.photos.length}</strong> &middot; Drag to frame</span><button id="resetCrop">Reset</button></div>
        <label class="crop-size">Zoom<input type="range" min="1" max="3" step=".01" id="cropZoom"><output id="magnification"></output></label>
        <div class="tools photo-tools">${button('replace','ImagePlus','Replace')}${button('earlier','ArrowLeft','Move earlier',false)}${button('later','ArrowRight','Move later',false)}${button('remove','Trash2','Remove',false)}</div>
        <p class="photo-guidance" id="photoGuidance" role="status">Replace keeps your own title, story and engraving. JPG, PNG and WebP, up to 24 MiB each. HEIC/HEIF only if your browser opens it.</p>
        <fieldset class="engraving"><legend>Locket & card engraving</legend><div>${Object.entries(marks).map(([key,label])=>
          `<button type="button" data-mark="${key}" aria-pressed="${key===(item.mark||'star')}"><canvas width="96" height="96" aria-hidden="true"></canvas>${label}</button>`).join('')}</div></fieldset>
        ${field('title','Photo title',40,0,item)}${field('note','A story to go with it',400,4,item)}
        ${item.original?button('original','Download','Save original'):''}
        <p>The square crop is for lockets, the album and cards. Open a photo to see the full frame. Original files stay in this browser. Gifts and draft exports include a resized, uncropped copy.</p>`
      const chosen=byId('chosenPhoto'),slider=byId('cropZoom')
      const motifs=fields.querySelectorAll('[data-mark]')
      for(const option of motifs){
        const key=option.dataset.mark
        engrave(option.querySelector('canvas').getContext('2d'),key,48,48,38,'#ffe1a1')
        option.onclick=()=>{
          item.mark=key
          for(const node of motifs)node.setAttribute('aria-pressed',String(node===option))
          save(true,true)
        }
      }
      const small=document.createElement('canvas')
      small.width=small.height=180
      const refreshThumb=()=>{
        byId('magnification').textContent=Math.round(slider.value*100)+'%'
        if(chosen.naturalWidth)drawCrop(small.getContext('2d'),chosen,item,0,0,180)
      }
      fields.querySelectorAll('[data-position]').forEach(node=>{
        const index=+node.dataset.position
        if(index===photo)node.append(small)
        else square(gift.photos[index]).then(canvas=>{if(node.isConnected)node.append(canvas)})
        node.onclick=()=>{photo=index;render();previewPosition();focusPhoto()}
      })
      editCrop(byId('cropFrame'),slider,byId('resetCrop'),item,()=>{
        refreshThumb();previewPosition();save(false,true)
      })
      chosen.onload=refreshThumb;chosen.src=item.src;refreshThumb()
      if(byId('original'))byId('original').onclick=async()=>{
        try{downloadFile(item.original instanceof Blob?item.original:await book.retrieve(item.original),item.original.name||'Original')}
        catch{toast('The original file is unavailable on this device.')}
      }
      const picker=byId('imageFiles')
      for(const control of [picker,byId('replace'),byId('add')])control?.setAttribute('aria-describedby','photoGuidance')
      const photoProblem=message=>{
        const note=byId('photoGuidance')
        if(note && picker.isConnected){note.setAttribute('data-problem','');note.textContent=message}
      }
      if(byId('add'))byId('add').onclick=()=>{picker.multiple=true;picker.click()}
      byId('replace').onclick=()=>{picker.multiple=false;picker.click()}
      picker.onchange=async()=>{
        const replacing=!picker.multiple,original=photo,files=Array.from(picker.files)
        picker.value=''
        if(!files.length)return
        if(!replacing && files.length+gift.photos.length>12)return photoProblem('This tree already has '+gift.photos.length+' photos. Choose at most '+(12-gift.photos.length)+' more.')
        try {
          const entries=[]
          app.querySelector('aside').inert=true
          byId('publish').disabled=true
          for(const file of files){
            byId('status').textContent='Preparing '+(entries.length+1)+' / '+files.length
            entries.push(await ingest(file,book?.binary))
            if(!picker.isConnected)return
          }
          for(const entry of entries)book?.attach(entry)
          if(replacing){
            book?.discard(item)
            gift.photos[original]=replacePhoto(item,entries[0])
          }else{photo=gift.photos.length;gift.photos.push(...entries)}
          render();save()
        }catch(error){
          if(picker.isConnected){byId('status').textContent='Photo unchanged';photoProblem(error.message)}
        }
        finally{app.querySelector('aside').inert=false;byId('publish').disabled=false}
      }
      byId('remove').onclick=()=>{
        if(gift.photos.length===1)return toast('Keep at least one photo. You can replace it.')
        if(!confirm('Remove this photo and its story?'))return
        book?.discard(item);gift.photos.splice(photo,1);photo=Math.max(0,photo-1);render();save();focusPhoto()
      }
      for(const [key,delta] of [['earlier',-1],['later',1]]){
        byId(key).disabled=!gift.photos[photo+delta]
        byId(key).onclick=()=>{const entry=gift.photos.splice(photo,1)[0];photo+=delta;gift.photos.splice(photo,0,entry);render();save();focusPhoto(key)}
      }
    } else {
      const list=gift.custom?[...tracks,gift.custom.name]:tracks
      fields.innerHTML=`<h2>Scene for ${safe(gift.recipient.trim()||'this gift')}</h2><label>Palette<select data-field="theme">${selectOptions(themes,gift.theme)}</select></label><label>Snowfall<input data-field="snow" type="range" value="${gift.snow}"></label><label>Opening music<select data-field="track">${selectOptions(list,gift.track)}</select></label><input type="file" hidden id="song" accept="audio/*"><div class="tools">${button('upload','Music2',gift.custom?'Replace music':'Add music')}${gift.custom?button('clear','X','Remove'):''}</div><p>Choose music you have permission to share (MP3, up to 12 MB). Open the gift to listen.</p><label class="check"><input type="checkbox" data-field="editable" ${gift.editable?'checked':''}>Let the recipient decorate</label><p>They can hang ornaments in open places and leave a private wish on their device. Your scene, photos and letter stay as sent.</p>`
      fields.querySelector('[data-field="theme"]').parentElement.insertAdjacentHTML('afterend',`<fieldset class="branch-tray"><legend>Landscape</legend><div class="vistas">${Object.entries(landscapes).map(([key,label])=>`<label><input type="radio" name="vista" data-field="landscape" value="${key}" ${(gift.landscape||'shore')===key?'checked':''}><img src="${panoramas[key]}" alt=""><span>${label}</span></label>`).join('')}</div></fieldset><label>Tree topper<span class="atelier-line"><canvas id="topperStamp" width="96" height="96" aria-hidden="true"></canvas><select data-field="crown">${selectOptions(crowns,gift.crown||'star')}</select></span></label><fieldset class="branch-tray"><legend>Branch ornaments</legend><p>Set the ornaments the gift opens with. Leave open places for the recipient to fill.</p><div class="atelier-line"><canvas id="branchStamp" width="96" height="96" aria-hidden="true"></canvas><select id="branchChoice" aria-label="Choose a branch ornament">${selectOptions(extrasCatalog,'circlet')}</select><button type="button" id="hangPiece">Hang</button></div><div id="placedPieces" aria-label="Ornaments on this tree"></div><p id="pieceCount" role="status"></p></fieldset>`)
      const top=fields.querySelector('[data-field="crown"]'),stamp=byId('topperStamp'),branch=byId('branchChoice'),swatch=byId('branchStamp'),placed=byId('placedPieces'),hang=byId('hangPiece')
      const redrawTop=()=>{const p=stamp.getContext('2d');p.clearRect(0,0,96,96);engrave(p,top.value,48,48,40,'#ffe4ab',true)}
      redrawTop();top.addEventListener('input',redrawTop)
      branch.onchange=()=>{swatch.getContext('2d').clearRect(0,0,96,96);jewelIcon(swatch,branch.value)}
      branch.onchange()
      function shelf(){
        const pieces=gift.ornaments||[]
        placed.innerHTML=pieces.map((k,i)=>'<button type="button" data-remove-piece="'+i+'" aria-label="Remove '+extrasCatalog[k]+', piece '+(i+1)+'">'+extrasCatalog[k]+'<span aria-hidden="true">×</span></button>').join('')
        hang.disabled=pieces.length>=8
        byId('pieceCount').textContent=branchCapacity(gift)
        placed.querySelectorAll('button').forEach((node,i)=>node.onclick=()=>{gift.ornaments.splice(i,1);changePieces();(placed.children[Math.min(i,placed.children.length-1)]||hang).focus()})
      }
      function changePieces(){shelf();frame.contentWindow.postMessage({type:'pieces',pieces:gift.ornaments},location.origin);save(false,true)}
      hang.onclick=()=>{if((gift.ornaments||[]).length>=8)return;(gift.ornaments||=[]).push(branch.value);changePieces()}
      shelf()
      byId('upload').onclick=()=>byId('song').click()
      byId('song').onchange=async event=>{
        const file=event.target.files[0];if(!file)return
        try {const custom=await musicData(file);if(!event.target.isConnected)return;gift.custom=custom;gift.track=2;render();save()}catch(error){toast(error.message)}
      }
      if(gift.custom)byId('clear').onclick=()=>{gift.custom=null;gift.track=0;render();save()}
    }
    const letter=fields.querySelector('[data-field="letter"]')
    if(letter){
      const count=byId('letterCount'),warning=byId('letterWarning')
      const format=n=>n.toLocaleString('en-US')
      const updateCount=()=>{
        count.textContent=format(letter.value.length)+' / '+format(letterLimit)
        warning.hidden=true
      }
      updateCount()
      letter.addEventListener('input',updateCount)
      letter.addEventListener('paste',event=>{
        if(!event.clipboardData)return
        const length=event.clipboardData.getData('text/plain').replace(/\r\n?/g,'\n').length
        const excess=letter.value.length+length-(letter.selectionEnd-letter.selectionStart)-letterLimit
        if(excess<=0)return
        event.preventDefault()
        warning.textContent='Nothing pasted. Shorten the letter by '+format(excess)+' characters to fit.'
        warning.hidden=false
      })
    }
    fields.querySelectorAll('[data-field]').forEach(node=>node.oninput=()=>{
      const key=node.dataset.field,source=tab===1?gift.photos[photo]:gift
      source[key]=node.type==='checkbox'?node.checked:['snow','track'].includes(key)?+node.value:node.value
      if(key==='editable')byId('pieceCount').textContent=branchCapacity(gift)
      if(key==='recipient'){fields.querySelector('h2').textContent='For '+node.value;choices()}
      if(tab===2&&['crown','snow','theme','landscape'].includes(key)){
        frame.contentWindow.postMessage({type:'scene',landscape:gift.landscape||'shore',theme:gift.theme,snow:gift.snow,crown:gift.crown||'star'},location.origin)
        save(false,true)
      }else save(true,true)
    })
  }
  function use(index){
    library.active=index;restorePlace();render();save();byId('fields').scrollTop=0
    // Begin replacing the previous recipient's preview immediately.
    updatePreview()
  }
  byId('drafts').onchange=event=>use(+event.target.value)
  byId('create').onclick=()=>{
    const gift=sample();Object.assign(gift,{recipient:'',sender:'',letter:'',secret:'',wish:'',photos:[{src:'/memory3.webp',title:'',note:''}]})
    library.drafts.push(gift);use(library.drafts.length-1);app.querySelector('[data-field]').focus()
  }
  app.querySelectorAll('[data-tab]').forEach(node=>node.onclick=()=>{tab=+node.dataset.tab;replay=false;render();byId('fields').scrollTop=0
    if(tab===1)previewPosition()
    else updatePreview()})
  byId('export').title='Download this draft only. Keep original photo files and published links separately.'
  byId('export').onclick=()=>{
    const gift=active()
    downloadFile(new Blob([JSON.stringify(portable(gift))],{type:'application/json'}),'December-Wishes-'+gift.recipient+'.json')
    toast('Backup requested for '+(gift.recipient||'this draft')+' only. Original files and published links are not included.')
  }
  byId('import').onclick=()=>byId('load').click()
  byId('load').onchange=async event=>{
    const file=event.target.files[0];if(!file)return
    const input=event.currentTarget
    try {
      if(file.size>56*1024**2)throw Error('File too large.')
      let content
      try{content=JSON.parse(await file.text())}catch{throw Error('Choose a readable December Wishes JSON export.')}
      const gift=portable(validate(content,true))
      // A well-formed data URL can still hold a damaged photo. Check embedded
      // images one by one before mutating the draft list.
      for(const [index,item] of gift.photos.entries()){
        if(!item.src.startsWith('data:'))continue
        try{const image=await loadImage(item.src);image.removeAttribute('src')}
        catch{throw Error('Photo '+(index+1)+' could not be read. No draft was added.')}
      }
      library.drafts.push(gift);use(library.drafts.length-1)
    }catch(error){toast('Import failed: '+error.message)}
    input.value=''
  }
  function modal(content){dialog.removeAttribute('aria-labelledby');dialog.innerHTML=button('close','X','Close',false)+content;byId('close').onclick=()=>dialog.close();if(!dialog.open)dialog.showModal()}
  byId('manage').hidden=true
  // Reading the checklist does not modify the draft or create a link. Every
  // correction/optional review targets one visible control in the current gift.
  const requiredLetterFields=[
    ['recipient','Recipient name'],['sender','Your name'],['letter','Christmas letter'],
    ['wish','Wish for the star and card'],['secret','Surprise after the last photo']
  ]
  const examples=[sample(),sample(true)]
  const normalized=text=>text.normalize('NFKC').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim().toLowerCase()
  function goToReviewTarget(action) {
    dialog.close()
    tab=action.tab
    if(action.photo!==undefined)photo=action.photo
    replay=false;render()
    if(tab===1)previewPosition();else updatePreview()
    const control=byId('fields').querySelector(action.target)
    if(!control)return
    if(action.missing){
      control.setAttribute('aria-invalid','true')
      const clear=()=>{if(control.value.trim()){control.removeAttribute('aria-invalid');control.removeEventListener('input',clear)}}
      control.addEventListener('input',clear)
    }
    // Synchronous focus retains the user gesture on touch devices; scroll the
    // editing pane, not the preview or the page behind the former dialog.
    control.focus({preventScroll:true})
    control.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})
  }
  byId('publish').onclick=()=>{
    const gift=portable(active())
    try{validate(gift,true)}catch(error){return toast(error.message)}
    const required=[],optional=[],actions=[]
    const target=key=>'[data-field="'+key+'"]'
    for(const [key,label] of requiredLetterFields)if(!gift[key].trim())
      required.push({label,tab:0,target:target(key),missing:true})
    const bytes=sealedGiftBytes(new Blob([JSON.stringify(gift)]).size),over=bytes>maxGiftBytes
    const number=(n,unit)=>n.toLocaleString('en-US')+' '+unit
    if(over){
      const largest=gift.photos.reduce((best,item,i,photos)=>item.src.length>photos[best].src.length?i:best,0)
      const excess=number(Math.ceil((bytes-maxGiftBytes)/1024),'KiB')
      required.push(gift.custom&&gift.custom.src.length>gift.photos[largest].src.length
        ?{label:'Reduce gift size',detail:excess+' over. Replace or remove the custom music.',tab:2,target:'#upload'}
        :{label:'Reduce gift size',detail:excess+' over. Start with photo '+(largest+1)+'.',tab:1,photo:largest,target:'#replace'})
    }
    const sampleIndex=gift.photos.findIndex(item=>item.src.startsWith('/memory'))
    if(sampleIndex!==-1){
      const count=gift.photos.filter(item=>item.src.startsWith('/memory')).length
      optional.push({label:'Review sample photos',detail:gift.photos.length===1?'This photo is from the example gift.':count+' of '+gift.photos.length+' photos are from the example gift.',tab:1,photo:sampleIndex,target:'#replace'})
    }
    const matches=key=>examples.some(example=>normalized(example[key])===normalized(gift[key]))
    const stockPromise=matches('secret')
    const checks=[]
    for(const [key,label] of [['secret','Review the example surprise'],['letter','Review the example letter'],['wish','Review the example wish'],['intro','Review the opening line'],['sender','Check the signature'],['recipient','Check the recipient']]){
      if(matches(key))checks.push({label,detail:key==='secret'?'This invitation will be signed with your name.':gift[key].trim().slice(0,76)+(gift[key].trim().length>76?'…':''),tab:0,target:target(key)})
    }
    const missing=gift.photos.flatMap((item,i)=>!item.src.startsWith('/memory')&&(!item.title.trim()||!item.note.trim())?[i]:[])
    if(missing.length){
      const caption=missing[0]
      const key=!gift.photos[caption].title.trim()?'title':'note'
      optional.push({label:'Add a photo '+(key==='title'?'title':'story'),detail:(missing.length===1?'Photo ':'Photos ')+missing.map(i=>i+1).join(', ')+' can be left as '+(missing.length===1?'it is.':'they are.'),tab:1,photo:caption,target:target(key)})
    }
    const stockCaptions=gift.photos.flatMap((photo,i)=>{
      if(photo.src.startsWith('/memory'))return []
      const key=['note','title'].find(k=>examples.some(g=>g.photos.some(p=>normalized(p[k])===normalized(photo[k]))))
      return key?[{i,key}]:[]
    })
    if(stockCaptions.length)checks.push({label:'Review example captions',detail:'Photos with example wording · '+stockCaptions.map(p=>p.i+1).join(', '),tab:1,photo:stockCaptions[0].i,target:target(stockCaptions[0].key)})
    function section(title,rows,kind){
      if(!rows.length)return ''
      return '<section class="review-section '+kind+'"><h3>'+title+'</h3><ul>'+rows.map(action=>{
        const index=actions.push(action)-1
        return '<li><button type="button" data-review="'+index+'"><span>'+safe(action.label)+(action.detail?'<small>'+safe(action.detail)+'</small>':'')+'</span>'+icon('ChevronRight')+'</button></li>'
      }).join('')+'</ul></section>'
    }
    const name=gift.recipient.trim(),blocked=required.length>0
    modal(`<div class="publish-review"><h2 id="reviewTitle" tabindex="-1">${name?'A gift for '+safe(name):'Before you send'}</h2>
      <p class="review-intro">${blocked?'Choose an item below to finish your gift.':checks.length?'Check the wording before you seal your gift.':'Your gift is ready to seal.'}</p>
      ${section('Required before publishing',required,'required')}
      ${!blocked?'<div class="review-note"><strong>From '+safe(gift.sender.trim())+'</strong><small>After the last photo</small><p>'+safe(gift.secret.trim())+'</p></div>':''}
      ${section('Still matches an example',checks,'examples')}
      ${section('Optional touches',optional,'optional')}
      <p class="review-size">${gift.photos.length} ${gift.photos.length===1?'photo':'photos'} &middot; ${gift.editable?'Decorating allowed':'Read only'} &middot; ${bytes<1024**2?number(Math.ceil(bytes/1024),'KiB'):(bytes/1024**2).toFixed(2)+' MiB'} / 24 MiB</p>
      <p class="review-privacy">Your ZIP contains an encrypted gift, not its key. Only share the full link with the recipient.</p>
      ${stockPromise&&!blocked?'<label class="check promise"><input id="keepPromise" type="checkbox">I want to send this example invitation.</label>':''}
      <button type="button" class="primary" id="confirm" ${blocked||stockPromise?'disabled':''}>Download gift ZIP</button><p id="error" role="status"></p></div>`)
    dialog.setAttribute('aria-labelledby','reviewTitle')
    byId('reviewTitle').focus({preventScroll:true});dialog.scrollTop=0
    dialog.querySelectorAll('[data-review]').forEach(node=>{node.onclick=()=>goToReviewTarget(actions[+node.dataset.review])})
    if(blocked)return
    const consent=byId('keepPromise')
    if(consent)consent.onchange=()=>{byId('confirm').disabled=!consent.checked}
    byId('confirm').onclick=async event=>{
      if(stockPromise&&!consent?.checked)return
      const controls=dialog.querySelectorAll('[data-review],#keepPromise')
      controls.forEach(control=>control.disabled=true)
      event.target.disabled=true;byId('close').disabled=true;dialog.oncancel=event=>event.preventDefault()
      try {
        const {exportGift,shareLink,shareQR}=await import('./portable-publish.js')
        const {zip,keyFragment}=await exportGift(gift)
        downloadFile(zip,'december-wishes-gift.zip')
        modal('<h2>Gift ZIP ready</h2><p>Deploy the ZIP with your own static host. Keep this key private; it is not stored in the ZIP.</p><label>Key backup<input readonly id="keyBackup"></label><label>Published HTTPS URL<input type="url" id="hostedURL" placeholder="https://example.com/my-gift/"></label><button id="makeShare" type="button" class="primary">Create link &amp; QR</button><label>Full link<input id="fullLink" readonly></label><button type="button" id="copyShare">Copy full link</button><img id="shareQR" alt="Gift QR code" hidden><output id="shareStatus" role="status"></output>')
        byId('keyBackup').value=keyFragment
        byId('makeShare').onclick=()=>{
          const img=byId('shareQR'), full=byId('fullLink'), status=byId('shareStatus')
          full.value='';img.hidden=true;img.removeAttribute('src')
          try{const link=shareLink(byId('hostedURL').value,keyFragment);img.src=shareQR(link);full.value=link;img.hidden=false;status.textContent='Anyone with this link can open the gift.'}
          catch(error){status.textContent=error.message}
        }
        byId('copyShare').onclick=async()=>{
          const input=byId('fullLink')
          if(!input.value)return
          try{await navigator.clipboard.writeText(input.value);byId('shareStatus').textContent='Link copied.'}
          catch{input.select();byId('shareStatus').textContent='Copy the selected link.'}
        }
      }catch(error){byId('error').textContent=error.message;event.target.disabled=false}
      finally{controls.forEach(control=>control.disabled=false);byId('close').disabled=false;dialog.oncancel=null}
    }
  }
  choices();render();fit()
  save(false,false,false)
}
