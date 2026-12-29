const clamp=value=>Math.min(1,Math.max(0,value))
export function cropOf(photo) {
  return photo.crop||{x:.5,y:.5,zoom:1}
}

export function placeCrop(image,photo) {
  const {x,y,zoom}=cropOf(photo)
  const origin=x*100+'% '+y*100+'%'
  image.style.objectPosition=origin
  image.style.transformOrigin=origin
  image.style.transform='scale('+zoom+')'
}

export function drawCrop(brush,image,photo,left,top,size) {
  const width=image.naturalWidth||image.width,height=image.naturalHeight||image.height
  const {x,y,zoom}=cropOf(photo)
  const side=Math.min(width,height)/zoom
  brush.imageSmoothingEnabled=true
  brush.imageSmoothingQuality='high'
  brush.drawImage(image,(width-side)*x,(height-side)*y,side,side,left,top,size,size)
}

export function loadImage(source) {
  const image=new Image()
  image.decoding='async'
  image.src=source
  return image.decode().then(()=>image)
}

const cache=new WeakMap()
export function setCrop(photo,crop){
  photo.crop=crop
  cache.delete(photo)
}
let queue=Promise.resolve()
export function square(photo){
  if(cache.has(photo))return cache.get(photo)
  const ready=queue.then(async()=>{
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=384
    const brush=canvas.getContext('2d',{alpha:false})
    brush.fillStyle='#132827';brush.fillRect(0,0,384,384)
    try{
      const image=await loadImage(photo.src)
      drawCrop(brush,image,photo,0,0,384)
      image.removeAttribute('src')
    }catch{
      brush.fillStyle='#f7dca5';brush.textAlign='center';brush.font='24px serif';brush.fillText('Photo unavailable',192,200)
    }
    return canvas
  })
  queue=ready.then(()=>new Promise(finish=>setTimeout(finish,12)),()=>{})
  cache.set(photo,ready)
  return ready
}

export function editCrop(frame,slider,reset,photo,onChange) {
  const image=frame.querySelector('img')
  let pointer
  const extent=()=>{
    const width=image.naturalWidth||1,height=image.naturalHeight||1
    const factor=cropOf(photo).zoom/Math.min(width,height)
    return {horizontal:width*factor-1,vertical:height*factor-1}
  }
  function update(crop){
    setCrop(photo,crop)
    placeCrop(image,photo)
    slider.value=crop.zoom
    slider.setAttribute('aria-valuetext',Math.round(crop.zoom*100)+' percent')
    onChange()
  }
  function move(start,across,down){
    const {horizontal,vertical}=extent()
    update({
      x:horizontal>.0001?clamp(start.x-across/horizontal):.5,
      y:vertical>.0001?clamp(start.y-down/vertical):.5,
      zoom:start.zoom
    })
  }
  frame.onpointerdown=event=>{
    if(!event.isPrimary||event.button!==0)return
    frame.setPointerCapture(event.pointerId)
    pointer={left:event.clientX,top:event.clientY,crop:cropOf(photo),size:frame.clientWidth}
    frame.classList.add('framing')
  }
  frame.onpointermove=event=>{
    if(!pointer||!event.isPrimary)return
    move(pointer.crop,(event.clientX-pointer.left)/pointer.size,(event.clientY-pointer.top)/pointer.size)
  }
  frame.onlostpointercapture=()=>{pointer=null;frame.classList.remove('framing')}
  frame.onkeydown=event=>{
    const step=event.shiftKey?.1:.025
    const delta={ArrowRight:[step,0],ArrowLeft:[-step,0],ArrowDown:[0,step],ArrowUp:[0,-step]}[event.key]
    if(delta){event.preventDefault();move(cropOf(photo),...delta)}
  }
  slider.oninput=()=>{
    const start=cropOf(photo),zoom=+slider.value
    const {horizontal,vertical}=extent()
    const holdCenter=(value,overflow)=>{
      const next=(1+overflow)*zoom/start.zoom-1
      return next>.0001?clamp(((.5+overflow*value)*zoom/start.zoom-.5)/next):.5
    }
    update({x:holdCenter(start.x,horizontal),y:holdCenter(start.y,vertical),zoom})
  }
  reset.onclick=()=>update({x:.5,y:.5,zoom:1})
  slider.value=cropOf(photo).zoom
  slider.setAttribute('aria-valuetext',Math.round(slider.value*100)+' percent')
  placeCrop(image,photo)
}
