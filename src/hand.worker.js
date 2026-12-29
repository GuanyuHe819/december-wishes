import {createDetector,detect} from './landmarks.js'

let detector
self.onmessage=async event=>{
  const {frame,time}=event.data
  try{
    if(!frame){
      detector=await createDetector(event.data.assetBase)
      self.postMessage({ready:true})
      return
    }
    const start=performance.now()
    const points=detect(detector,frame,time)
    self.postMessage({points,cost:performance.now()-start},points?[points.buffer]:[])
  }catch{
    self.postMessage({failed:true})
  }finally{
    frame?.close()
  }
}
