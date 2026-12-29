import {FilesetResolver, HandLandmarker} from '@mediapipe/tasks-vision'

export async function createDetector(assetBase) {
  const vision=await FilesetResolver.forVisionTasks(assetBase.replace(/\/$/,''))
  return HandLandmarker.createFromOptions(vision,{
    baseOptions:{modelAssetPath:new URL('hand_landmarker.task',assetBase).href,delegate:'CPU'},
    runningMode:'VIDEO',
    numHands:1
  })
}

export function detect(detector,source,time) {
  const hand=detector.detectForVideo(source,time).landmarks[0]
  if(!hand)return null
  const packed=new Float32Array(42)
  for(let index=0;index<21;index++) {
    packed[2*index]=hand[index].x
    packed[2*index+1]=hand[index].y
  }
  return packed
}
