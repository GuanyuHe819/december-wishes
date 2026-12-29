import {button,byId,icon} from './ui.js'
import {escapeHTML as safe,selectOptions} from './data.js'
import {printTree} from './stardust.js'
import {drawCrop,loadImage} from './photos.js'
import {engrave} from './motifs.js'

import {panoramas} from './scenery.js'
import {film,canFilm} from './movie.js'
const gold='#f3d49d',paper='#fff6df'
const display='"Cormorant Garamond", STSong, SimSun, serif',script='"Great Vibes", STSong, SimSun, serif'
const sans='"Public Sans", sans-serif'
function title(ctx,value,y,size,font,color,max=1150,style=''){
  ctx.textAlign='center'
  ctx.font=style+' '+size+'px '+font
  ctx.fillStyle=color
  ctx.fillText(value,720,y,max)
}

function sky(brush,theme,shore){
  const ink={night:'#040e19',pine:'#061914',wine:'#200915'}[theme]
  brush.fillStyle=ink;brush.fillRect(0,0,1440,1920)
  const shade=brush.createRadialGradient(710,938,52,710,938,925)
  shade.addColorStop(0,theme==='wine'?'#86334c':theme==='pine'?'#215742':'#154447')
  shade.addColorStop(1,ink)
  brush.fillStyle=shade;brush.fillRect(0,0,1440,1920)
  brush.save()
  brush.globalAlpha=theme==='wine'?.39:.84
  brush.drawImage(shore,0,605,1440,840)
  brush.restore()
  for(let i=0;i<680;i++){
    const x=720+715*Math.sin(i*81.47),y=30+(i*173.56)%1400
    brush.fillStyle=i%4?'#fff4d45c':'#ffcc7eaa'
    brush.beginPath();brush.arc(x,y,.55+1.65*(i%9)/9,0,Math.PI*2);brush.fill()
    if(i%39===0)engrave(brush,'star',x,y,7+i%8,'#ffda917a')
  }
}

function compose(brush,gift,theme,request,photo,source,fir,shore) {
  sky(brush,theme,shore)
  title(brush,'F O R    '+gift.recipient.toUpperCase(),141,38,sans,gold,1060)
  title(brush,'December',294,164,display,paper)
  title(brush,'Wishes',428,158,display,gold,1130,'italic')
  if(photo){
    brush.save()
    brush.translate(720,897)
    brush.rotate(-.046)
    brush.fillStyle='#eedaba';brush.shadowColor='#010711bd';brush.shadowBlur=60;brush.shadowOffsetY=26
    brush.fillRect(-363,-376,726,782)
    brush.shadowColor='transparent'
    drawCrop(brush,source,photo,-347,-360,694)
    engrave(brush,photo.mark,0,371,21,'#926336')
    brush.restore()
  }else brush.drawImage(fir,228,448,984,984)
  const chars=Array.from(request.replace(/\s+/g,' ').trim()),rows=[]
  const size=chars.some(c=>c.charCodeAt(0)>255)?48:56
  brush.font=size+'px '+display
  let row=''
  for(const char of chars) {
    if(brush.measureText(row+char).width>1110){
      const split=row.lastIndexOf(' ')
      if(split>row.length*.65){rows.push(row.slice(0,split));row=row.slice(split+1)}
      else{rows.push(row);row=''}
    }
    row+=char
  }
  rows.push(row)
  rows.forEach((value,i)=>title(brush,value,1500+(i-(rows.length-1)/2)*61,size,display,paper))
  title(brush,'From '+gift.sender,1730,90,script,gold)
  title(brush,'2 5    D E C    2 0 2 6',1830,28,sans,paper)
}

export function printCard(dialog,gift,state,index,show) {
  const options=['Tree of light',...gift.photos.map((photo,position)=>photo.title||'Photo '+(position+1))]
  const inWeChat=/MicroMessenger/i.test(navigator.userAgent)
  const hint=inWeChat?'Open the image, then press and hold to save.':'1440 × 1920 PNG · 8s video with chimes'
  show(`<div class="print-mat"><img width="1440" height="1920" id="print" alt="Keepsake preview. Tap to enlarge. Press and hold to save." role="button" tabindex="0"></div><div class="print-options"><label>Image<select id="picture">${selectOptions(options,index+1)}</select></label><textarea id="line" aria-label="Your wish" maxlength="60" rows="2">${safe(gift.wish)}</textarea><div class="row"><a class="gold" download="December-Wishes-2026.png" id="download">${icon(inWeChat?'Expand':'Download')}${inWeChat?'Open image':'Save PNG'}</a><button type="button" id="movie" disabled>Make video</button><a hidden class="gold" id="saveMovie" download>Save video</a>${button('share','Share2','Share',false)}</div></div><small id="printNote" role="status"></small>`,'print-dialog')
  const preview=byId('print'),picture=byId('picture'),line=byId('line'),download=byId('download'),share=byId('share'),note=byId('printNote')
  const canvas=document.createElement('canvas')
  canvas.width=1440;canvas.height=1920
  const brush=canvas.getContext('2d',{alpha:false})
  const movie=byId('movie'),saveMovie=byId('saveMovie')
  const supported=!state.fallback&&canFilm
  const player=document.createElement('video')
  player.hidden=true;player.controls=true;player.playsInline=true
  player.setAttribute('aria-label','Play your keepsake')
  preview.after(player)
  let movieUrl,recording,shore
  function resetMovie(){
    recording?.abort()
    recording=null
    if(movieUrl){
      player.pause();player.removeAttribute('src');player.load()
      player.hidden=true;preview.hidden=false
      URL.revokeObjectURL(movieUrl)
    }
    movieUrl=null
    saveMovie.hidden=true;saveMovie.removeAttribute('href')
    movie.hidden=!supported;movie.disabled=true;movie.textContent='Make video'
    picture.disabled=line.disabled=false
  }
  movie.onclick=async()=>{
    if(recording){resetMovie();movie.disabled=false;note.textContent=readyHint;return}
    if(!supported)return
    if(dialog.classList.contains('print-full'))fullscreen()
    const controller=recording=new AbortController()
    picture.disabled=line.disabled=true
    movie.textContent='Cancel'
    note.textContent='Preparing your film…'
    const cancelHidden=()=>{if(document.hidden)controller.abort()}
    document.addEventListener('visibilitychange',cancelHidden)
    try{
      const background=document.createElement('canvas')
      background.width=1440;background.height=1920
      const backing=background.getContext('2d')
      sky(backing,state.theme,shore)
      backing.drawImage(canvas,0,0,1440,449,0,0,1440,449)
      title(backing,gift.intro,1550,53,display,paper,1170)
      title(backing,'From '+gift.sender,1730,90,script,gold)
      title(backing,'2 5    D E C    2 0 2 6',1830,28,sans,paper)
      let previous=-1
      const file=await film(canvas,background,state,gift.track,controller.signal,percent=>{
        if(percent!==previous){note.textContent='Keep this page open · '+percent+'%';previous=percent}
      })
      if(!alive()||controller!==recording)return
      movieUrl=URL.createObjectURL(file)
      saveMovie.href=movieUrl;saveMovie.download=file.name
      saveMovie.hidden=false;movie.hidden=true
      dialog.classList.remove('print-full')
      preview.hidden=true;player.src=movieUrl;player.hidden=false
      player.poster=output
      note.textContent='8 seconds · '+file.name.split('.').pop().toUpperCase()+' · Ready to save'
      const canShare=navigator.share&&navigator.canShare?.({files:[file]})
      share.hidden=!canShare;share.disabled=!canShare
      share.onclick=async()=>{try{await navigator.share({files:[file]})}catch(error){if(error.name!=='AbortError')note.textContent='Save the video first, then share it.'}}
    }catch{
      if(alive()&&controller===recording){
        note.textContent=controller.signal.aborted?'Recording stopped. Keep the page open to retry.':'Video unavailable here. Try Safari or Chrome, or save the PNG.'
        movie.textContent='Try again'
      }
    }finally{
      document.removeEventListener('visibilitychange',cancelHidden)
      if(controller===recording){recording=null;picture.disabled=line.disabled=false}
    }
  }
  let fir,output,timer,revision=0,working=false,disposed=false,readyHint=hint
  const alive=()=>!disposed&&dialog.open&&preview.isConnected
  function fullscreen(){
    if(!recording&&download.hasAttribute('href')){
      const expanded=dialog.classList.toggle('print-full')
      preview.setAttribute('aria-pressed',String(expanded))
      note.textContent=expanded?'Press and hold to save. Tap to return.':readyHint
      dialog.scrollTop=0
    }
  }
  preview.onclick=fullscreen
  dialog.oncancel=event=>{
    if(dialog.classList.contains('print-full')){event.preventDefault();fullscreen()}
  }
  preview.onkeydown=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();fullscreen()}}
  download.onclick=event=>{
    if(inWeChat||!('download' in HTMLAnchorElement.prototype)){event.preventDefault();fullscreen()}
  }
  async function draw(){
    if(!alive()||working)return
    working=true
    const run=revision
    let photo=gift.photos[+picture.value-1],image,fallback=false
    try{
      if(photo){
        try{image=await loadImage(photo.src)}
        catch{photo=null;fallback=true}
      }
      shore??=await loadImage(panoramas[gift.landscape||'shore'])
      await Promise.all([document.fonts.ready,document.fonts.load('italic 158px "Cormorant Garamond"'),document.fonts.load('90px "Great Vibes"')])
      if(!alive()||run!==revision)return
      if(!photo&&!fir)fir=printTree(document.createElement('canvas'),state,true)
      compose(brush,gift,state.theme,line.value,photo,image,fir,shore)
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
      if(!alive()||run!==revision)return
      if(!blob)throw Error()
      if(output)URL.revokeObjectURL(output)
      output=URL.createObjectURL(blob)
      preview.src=download.href=output
      preview.style.visibility=''
      download.removeAttribute('aria-disabled')
      movie.disabled=false
      if(fallback)picture.value='0'
      readyHint=fallback?'This photo could not be opened. The tree card is ready instead.':hint
      if(!supported)readyHint='PNG only here. For video, open the gift in Safari or Chrome.'
      note.textContent=readyHint
      if(navigator.share&&navigator.canShare&&typeof File!=='undefined'){
        const file=new File([blob],'December-Wishes.png',{type:'image/png'})
        if(navigator.canShare({files:[file]})){
          share.hidden=false;share.disabled=false
          share.onclick=async()=>{try{await navigator.share({files:[file]})}catch(error){if(error.name!=='AbortError')note.textContent='Save the image first, then share it.'}}
        }
      }
    }catch{
      if(alive()&&run===revision){
        preview.removeAttribute('src');preview.style.visibility='hidden'
        note.textContent='Could not print this card. Try another image.'
      }
    }finally{
      image?.removeAttribute('src')
      working=false
      if(alive()&&run!==revision){clearTimeout(timer);timer=setTimeout(draw,120)}
    }
  }
  function refresh(delay){
    // The image itself is also a save surface on touch devices.
    preview.style.visibility='hidden';preview.removeAttribute('src')
    resetMovie()
    revision++
    clearTimeout(timer)
    note.textContent='Printing your card…'
    download.removeAttribute('href');download.setAttribute('aria-disabled','true')
    share.hidden=true;share.disabled=true;share.onclick=null
    timer=setTimeout(draw,delay)
  }
  dialog.addEventListener('close',()=>{
    disposed=true;resetMovie();clearTimeout(timer)
    if(output)URL.revokeObjectURL(output)
    preview.removeAttribute('src');download.removeAttribute('href');share.onclick=null
    canvas.width=canvas.height=1
    if(fir)fir.width=fir.height=1
  },{once:true})
  picture.onchange=()=>refresh(0)
  line.oninput=()=>refresh(235)
  refresh(0)
}
