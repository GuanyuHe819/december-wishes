import { byId, toast } from './ui.js'

export function interpret(points,aspect=1,holding=false) {
  const distance=(first,second)=>Math.hypot((points[first].x-points[second].x)*aspect,points[first].y-points[second].y)
  const palm=distance(0,9)
  if(palm<.035)return 'idle'
  const fingers=[8,12,16,20].filter(tip=>distance(tip,0)>distance(tip-2,0)*1.14).length
  // Use hysteresis so a short loss of fingertip contact cannot double-trigger.
  const separated=distance(8,0)>palm*1.25&&distance(8,5)>palm*.51
  if(distance(4,8)<palm*(holding?.51:.39)&&(fingers>=1||separated))return 'pinch'
  if(fingers===4)return 'open'
  return fingers===0?'fist':'idle'
}

const labels={open:'Turn · Pinch',fist:'Fist · Gather',pinch:'Pinch · Photo',idle:'Move to turn',none:'Show your hand'}

function motion(actions,video,signal){
  const points=Array.from({length:21},()=>({x:0,y:0}))
  let locked=-1,candidate,latched,since=0,count=0,origin,last=0
  return (packed,time)=>{
    if(packed)for(let index=0;index<21;index++){
      points[index].x=packed[2*index];points[index].y=packed[2*index+1]
    }
    const pose=packed?interpret(points,video.videoWidth/video.videoHeight,candidate==='pinch'):'none'
    if(pose!==candidate||time-last>450){candidate=pose;count=0;since=time}
    count++
    if(actions.busy?.()){origin=undefined;count=0;since=time;last=time;return}
    if(pose==='pinch'&&count===1)locked=actions.lock()
    if(count>=2&&time-since>=(pose==='pinch'?58:100)&&latched!==candidate){
      latched=candidate
      signal.textContent=labels[pose]
      if(pose==='open')actions.spread(true)
      if(pose==='fist')actions.spread(false)
      if(pose==='pinch')actions.focus(1-(points[4].x+points[8].x)/2,(points[4].y+points[8].y)/2,locked)
    }
    if(!signal.dataset.live){
      signal.dataset.live='true'
      signal.textContent=labels[pose]
    }
    const horizontal=points[9].x
    if(!packed||pose==='pinch'||pose==='fist')origin=undefined
    else if(origin==null||time-last>300||Math.abs(horizontal-origin)>.24)origin=horizontal
    else if(Math.abs(horizontal-origin)>.012){
      const movement=(origin-horizontal)*.66
      origin-=movement
      actions.rotate(movement*6.6)
    }
    last=time
  }
}

export function gestures(actions) {
  const assetBase=new URL('./hand-assets/',document.baseURI).href
  const badge=byId('camera'),video=byId('handVideo'),signal=byId('signal')
  let cancel
  function stop(){
    actions.tracking(false)
    actions.report?.('')
    cancel?.();cancel=null
    video.srcObject=null;badge.hidden=true
    badge.parentElement.classList.remove('hands-on')
    byId('gesture').classList.remove('active')
    byId('gesture').setAttribute('aria-pressed','false')
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  window.addEventListener('pagehide',stop)
  async function start(){
    stop()
    let alive=true,stream,worker,detector,detect,watchdog,callback,usingVideoClock=false
    let pending=false,previous=-1000,previousVideoTime=-1,averageCost=18
    let nativeFrame=typeof VideoFrame==='function',lastHand=performance.now()
    actions.tracking(true)
    const apply=motion(actions,video,signal)
    cancel=()=>{
      alive=false
      clearTimeout(watchdog)
      if(usingVideoClock)video.cancelVideoFrameCallback(callback)
      else cancelAnimationFrame(callback)
      stream?.getTracks().forEach(track=>track.stop())
      worker?.terminate();detector?.close()
    }
    function fail(message){
      if(!alive)return
      stop();toast(message)
    }
    badge.hidden=false;signal.textContent='Getting ready…';delete signal.dataset.live
    badge.parentElement.classList.add('hands-on')
    byId('gesture').classList.add('active')
    byId('gesture').setAttribute('aria-pressed','true')
    const conserve=actions.interval()>=90
    const constraints={width:{ideal:384,max:640},height:{ideal:288,max:480},frameRate:{ideal:conserve?15:24,max:30},facingMode:'user'}
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw Error()
      const request=video=>navigator.mediaDevices.getUserMedia({video,audio:false})
      const media=await request(constraints).catch(error=>{
        if(error.name!=='OverconstrainedError'||!alive)throw error
        return request({facingMode:'user'})
      })
      if(!alive){media.getTracks().forEach(track=>track.stop());return}
      stream=media
      stream.getVideoTracks()[0].onended=()=>fail('Camera stopped. You can still drag and tap.')
      video.srcObject=stream;video.muted=true;await video.play()
      if(!alive)return
    }catch(error){
      fail(error.name==='NotAllowedError'?'Camera access declined. Drag or tap instead.':'Camera unavailable. Try opening this link in Safari or Chrome over HTTPS.')
      return
    }
    function schedule(){
      if(!alive)return
      usingVideoClock=typeof video.requestVideoFrameCallback==='function'
      callback=usingVideoClock?video.requestVideoFrameCallback(sample):requestAnimationFrame(sample)
    }
    function accept({points,cost}){
      if(!alive)return
      clearTimeout(watchdog);pending=false
      averageCost=averageCost*.78+cost*.22
      actions.report?.((worker?'Worker ':'Main ')+Math.round(averageCost)+' ms')
      if(points)lastHand=performance.now()
      if(!actions.suspended?.()&&performance.now()-previous<650)apply(points,performance.now())
    }
    async function sendFrame(time){
      if(nativeFrame){
        let frame
        try{
          frame=new VideoFrame(video)
          worker.postMessage({frame,time},[frame])
          return
        }catch{
          frame?.close()
          nativeFrame=false
        }
      }
      const frame=await createImageBitmap(video)
      if(!alive||!worker){frame.close();return}
      try{worker.postMessage({frame,time},[frame])}catch(error){frame.close();throw error}
    }
    async function sample(now){
      if(!alive)return
      schedule()
      if(pending||video.readyState<2||video.currentTime===previousVideoTime||actions.suspended?.())return
      const busy=actions.busy?.()
      if(busy&&!worker)return
      const cadence=busy?195:now-lastHand>2000?155:actions.interval()
      const interval=worker?Math.max(cadence,Math.min(240,averageCost*1.7)):Math.max(150,averageCost*3)
      if(now-previous<interval-2)return
      previous=now;previousVideoTime=video.currentTime
      pending=true
      try{
        if(worker){
          await sendFrame(now)
          if(alive&&worker)watchdog=setTimeout(useFallback,3500)
        }else{
          const start=performance.now()
          const points=detect(detector,video,now)
          accept({points,cost:performance.now()-start})
        }
      }catch{
        if(worker)useFallback()
        else fail('Camera interrupted. Drag or tap to continue.')
      }
    }
    let fallback=false
    async function useFallback(){
      if(!alive||fallback)return
      fallback=true;clearTimeout(watchdog)
      worker?.terminate();worker=null;pending=true
      if(usingVideoClock)video.cancelVideoFrameCallback(callback)
      else cancelAnimationFrame(callback)
      try{
        const module=await import('./landmarks.js')
        if(!alive)return
        const engine=await module.createDetector(assetBase)
        if(!alive){engine.close();return}
        detector=engine;detect=module.detect;pending=false
        schedule()
      }catch{fail('Hand tracking is unavailable here. Try a system browser, or drag and tap.')}
    }
    if(!window.Worker||!window.OffscreenCanvas||!(window.VideoFrame||window.createImageBitmap))return useFallback()
    try{
      worker=new Worker(new URL('./hand.worker.js',import.meta.url),{name:'Wish hand tracking'})
      worker.onmessage=event=>{
        if(!alive||fallback)return
        if(event.data.failed)return useFallback()
        if(event.data.ready){clearTimeout(watchdog);schedule();return}
        accept(event.data)
      }
      worker.onerror=event=>{event.preventDefault();useFallback()}
      worker.onmessageerror=useFallback
      watchdog=setTimeout(useFallback,18000)
      worker.postMessage({init:true,assetBase})
    }catch{useFallback()}
  }
  byId('stopCamera').onclick=stop
  return {start,stop,active:()=>!badge.hidden}
}
