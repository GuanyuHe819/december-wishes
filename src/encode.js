import {Output,BufferTarget,Mp4OutputFormat,CanvasSource,AudioBufferSource,canEncodeVideo,canEncodeAudio} from 'mediabunny'

// Give every frame its own timestamp. Awaiting add() bounds the encoder queue on phones.
export async function encode(surface,draw,score,track,duration,signal,update){
  const frameRate=60,bitrate=9_000_000,sampleRate=48000
  const {width,height}=surface
  const [avc,aac]=await Promise.all([
    canEncodeVideo('avc',{width,height,bitrate,frameRate}),
    canEncodeAudio('aac',{numberOfChannels:2,sampleRate,bitrate:128000})
  ])
  if(!avc||!aac)return null
  const target=new BufferTarget()
  const output=new Output({format:new Mp4OutputFormat({fastStart:'in-memory'}),target})
  const video=new CanvasSource(surface,{codec:'avc',bitrate,latencyMode:'quality',keyFrameInterval:1})
  const audio=new AudioBufferSource({codec:'aac',bitrate:128000})
  output.addVideoTrack(video,{frameRate})
  output.addAudioTrack(audio)
  const soundtrack=new OfflineAudioContext(2,sampleRate*duration,sampleRate)
  score(soundtrack,soundtrack.destination,track)
  const music=await soundtrack.startRendering()
  signal.throwIfAborted()
  await output.start()
  try{
    await audio.add(music)
    audio.close()
    const total=duration*frameRate
    for(let i=0;i<total;i++){
      signal.throwIfAborted()
      draw(i/frameRate)
      await video.add(i/frameRate,1/frameRate)
      if(i%6===0){
        update(Math.floor(i*100/total))
        if(i%24===0)await new Promise(done=>setTimeout(done,0))
      }
    }
    video.close()
    await output.finalize()
    return new File([target.buffer],'December-Wishes.mp4',{type:'video/mp4'})
  }catch(error){
    await output.cancel().catch(()=>{})
    throw error
  }
}
