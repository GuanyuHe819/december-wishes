import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
const expected='fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1'
const modelURL='https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'
const wasmFiles=['vision_wasm_internal.js','vision_wasm_internal.wasm','vision_wasm_nosimd_internal.js','vision_wasm_nosimd_internal.wasm']
export async function installHandAssets(folder){
  const cache=resolve('.cache/hand-landmarker-v1.task')
  let bytes
  try{bytes=await readFile(cache)}
  catch(error){
    if(error.code!=='ENOENT')throw error
    const response=await fetch(modelURL,{signal:AbortSignal.timeout(40000)})
    if(!response.ok)throw Error('Official Hand Landmarker could not be fetched')
    bytes=Buffer.from(await response.arrayBuffer())
  }
  if(createHash('sha256').update(bytes).digest('hex')!==expected)throw Error('Hand Landmarker integrity check failed')
  await mkdir('.cache',{recursive:true});await writeFile(cache,bytes)
  await mkdir(folder,{recursive:true})
  await writeFile(resolve(folder,'hand_landmarker.task'),bytes)
  for(const name of wasmFiles)await copyFile(resolve('node_modules/@mediapipe/tasks-vision/wasm',name),resolve(folder,name))
  return ['hand_landmarker.task',...wasmFiles]
}
