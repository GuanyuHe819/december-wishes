import {trace,flightSeconds} from './ribbon.js'
import {arrangement} from './scores.js'

const duration=8
const precise=!!(window.VideoEncoder&&window.AudioEncoder&&window.OfflineAudioContext)
export const canFilm=precise||!!(HTMLCanvasElement.prototype.captureStream&&window.MediaRecorder?.isTypeSupported)
function ease(x){
  const t=Math.max(0,Math.min(1,x))
  return t*t*(3-2*t)
}

// Record only the designed surface and a local music-box arrangement.
// No microphone, display capture, other photos or text from the letter.
function score(context,bus,index){
  const start=context.currentTime+.06
  const gain=context.createGain()
  gain.connect(bus)
  gain.gain.setValueAtTime(.78,start)
  gain.gain.setTargetAtTime(.0001,start+6.7,.24)
  for(const [offset,pitch,length,level] of arrangement(index===1?1:0).events){
    if(offset>6.75)break
    const osc=context.createOscillator(),env=context.createGain(),at=start+offset
    osc.frequency.value=440*2**((pitch-69)/12)
    env.gain.setValueAtTime(.00001,at)
    env.gain.linearRampToValueAtTime(level,at+.018)
    env.gain.exponentialRampToValueAtTime(.00001,at+length)
    osc.connect(env).connect(gain)
    osc.start(at);osc.stop(at+length+.01)
  }
}

export async function film(card,background,state,track,signal,update){
  const surface=document.createElement('canvas'),layer=document.createElement('canvas')
  surface.width=864;surface.height=1152
  const ctx=surface.getContext('2d',{alpha:false})
  const Audio=window.AudioContext||window.webkitAudioContext
  let engine,scene,stream,recorder,raf,watchdog
  try{
    if(!precise&&Audio)try{engine=new Audio();engine.resume().catch(()=>{})}catch{}
    const {plant}=await import('./tree.js')
    if(signal.aborted)throw Error('cancelled')
    scene=plant(layer,[],()=>{})
    const budget={level:2,ratio:()=>1.8,settings:{density:.86,lights:.91}}
    const view={width:480,height:640,center:240,middle:312,size:318,eye:2.95,
      progress:0,speed:0,poses:[],scale:1}
    const edition={...state,reduced:false,wishAt:-10}
    function draw(time){
      const t=Math.min(1,Math.max(0,(time-.65)/flightSeconds))
      view.time=time
      view.angle=ease((time-.65-flightSeconds)/1.75)*.62
      trace(view,t)
      scene.draw(view,edition,budget)
      ctx.drawImage(background,0,0,864,1152)
      ctx.drawImage(layer,0,0)
      if(time>6.05){
        ctx.globalAlpha=ease((time-6.05)/.85)
        ctx.drawImage(card,0,0,864,1152)
        ctx.globalAlpha=1
      }
    }
    draw(0)
    if(precise){
      try{
        const {encode}=await import('./encode.js')
        const file=await encode(surface,draw,score,track,duration,signal,update)
        if(file){update(100);return file}
      }catch(error){if(signal.aborted)throw error}
      if(Audio)try{engine=new Audio();engine.resume().catch(()=>{})}catch{}
    }
    if(signal.aborted)throw Error('cancelled')
    if(!surface.captureStream||!window.MediaRecorder)throw Error('unsupported')
    stream=surface.captureStream(60)
    let bus
    if(engine?.state==='running'){
      bus=engine.createMediaStreamDestination()
      stream.addTrack(bus.stream.getAudioTracks()[0])
    }
    const types=['video/mp4;codecs=avc1.42E028,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm']
    for(const mimeType of types){
      if(!MediaRecorder.isTypeSupported(mimeType))continue
      try{
        recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:8500000})
        recorder.start()
        break
      }catch{recorder=null}
    }
    if(!recorder)throw Error('unsupported')
    const chunks=[]
    const type=recorder.mimeType.split(';')[0]
    await new Promise((resolve,reject)=>{
      const start=performance.now()
      let next=0
      const cancel=()=>reject(Error('cancelled'))
      signal.addEventListener('abort',cancel,{once:true})
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
      recorder.onerror=cancel
      recorder.onstop=()=>{signal.removeEventListener('abort',cancel);resolve()}
      watchdog=setTimeout(cancel,16000)
      if(bus)score(engine,bus,track)
      function frame(){
        try{
          const now=performance.now(),seconds=(now-start)/1000
          if(document.hidden||signal.aborted)return cancel()
          if(seconds>=duration){recorder.stop();return}
          if(now-start>=next-1){
            draw(seconds);update(Math.floor(seconds*100/duration))
            next=Math.max(next+1000/60,now-start)
          }
          raf=requestAnimationFrame(frame)
        }catch(error){reject(error)}
      }
      frame()
    })
    if(!chunks.length)throw Error('empty')
    return new File(chunks,'December-Wishes.'+(type==='video/mp4'?'mp4':'webm'),{type})
  }finally{
    cancelAnimationFrame(raf);clearTimeout(watchdog)
    if(recorder?.state==='recording')recorder.stop()
    stream?.getTracks().forEach(track=>track.stop())
    engine?.close().catch(()=>{})
    scene?.dispose()
    if(scene)layer.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()
    layer.width=layer.height=surface.width=surface.height=1
  }
}
