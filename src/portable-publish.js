import qrcode from 'qrcode-generator'
import {audioTypes} from './portable-mime.js'
import { validate } from './data.js'
import { createPortableEnvelope } from './portable-envelope.js'
import { storedZip } from './stored-zip.js'
const utf8=new TextEncoder()
function base64(bytes){
  let result=''
  const chunk=16383
  for(let i=0;i<bytes.length;i+=chunk) result+=btoa(String.fromCharCode(...bytes.subarray(i,i+chunk)))
  return result
}
const asset=async(id,blob)=>({id,type:blob.type,bytes:new Uint8Array(await blob.arrayBuffer())})
async function imagePreview(blob){
  const bitmap=await createImageBitmap(blob),canvas=document.createElement('canvas')
  try{
    const scale=Math.min(1,420/Math.max(bitmap.width,bitmap.height))
    canvas.width=Math.max(1,Math.round(scale*bitmap.width))
    canvas.height=Math.max(1,Math.round(scale*bitmap.height))
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
    return canvas.toDataURL('image/webp',0.76)
  }finally{bitmap.close()}
}
async function checkedBlob(src){
  if(typeof src!=='string'||!(/^(?:data:|\/memory3\.webp$)/.test(src)))throw Error('Unexpected asset source')
  const response=await fetch(src)
  if(!response.ok)throw Error('A selected file is unavailable')
  return response.blob()
}
export async function exportGift(input) {
  if(!isSecureContext||!crypto.subtle)throw Error('Open Studio on its local address or HTTPS.')
  const gift=validate(input)
  const {sender,recipient,letter,intro,secret,wish,theme,snow,crown,landscape,ornaments,editable}=gift
  const story={version:1,sender,recipient,letter,intro,secret,wish,theme,snow,crown,landscape,ornaments,editable,track:0,custom:null,photos:[]}
  const entries=[]
  for(const [i,photo] of gift.photos.entries()){
    const blob=await checkedBlob(photo.src), {title,note,crop,mark}=photo
    if(!['image/jpeg','image/png','image/webp'].includes(blob.type))throw Error('Unsupported processed image')
    entries.push(await asset('photo-'+(i+1),blob))
    story.photos.push({title,note,crop,mark,src:await imagePreview(blob)})
  }
  if(gift.custom){
    const blob=await checkedBlob(gift.custom.src)
    if(!audioTypes.has(blob.type)||blob.size>16*1024*1024)throw Error('Use an MP3, WAV, AAC or another supported audio format up to 16 MiB.')
    entries.push(await asset('audio',blob))
  }
  entries.unshift({id:'story',type:'application/json',bytes:utf8.encode(JSON.stringify(story))})
  const {manifest,files,keyFragment}=await createPortableEnvelope(entries)
  const inline=base64(files.get('media/story.bin'))
  files.delete('media/story.bin')
  const base=new URL('./portable-runtime/',location.href)
  const download=async path=>{
    const r=await fetch(new URL(path,base),{redirect:'error'})
    if(!r.ok)throw Error('Recipient runtime unavailable. Use the built Studio.')
    return new Uint8Array(await r.arrayBuffer())
  }
  const names=JSON.parse(new TextDecoder().decode(await download('runtime.json')))
  if(!Array.isArray(names)||names.length>512||!names.includes('index.html')||
      names.some(f=>typeof f!=='string'||f.endsWith('/.')||f.endsWith('/..')||! /^(index\.html|assets\/[\w.-]+|hand-assets\/(?:hand_landmarker\.task|vision_wasm_(?:nosimd_)?internal\.(?:js|wasm)))$/.test(f))||
      new Set(names).size!==names.length)throw Error('Unexpected recipient runtime')
  for(const name of names){
    let bytes=await download(name)
    if(name==='index.html'){
      const original=new TextDecoder().decode(bytes)
      const marker=/(<script[^>]*\bid=["']gift-envelope["'][^>]*>)[\s\S]*?(<\/script>)/i
      if(!marker.test(original))throw Error('Recipient entry is incomplete.')
      bytes=utf8.encode(original.replace(marker,(_,a,b)=>a+JSON.stringify({manifest,inline})+b))
    }
    files.set(name,bytes)
  }
  files.set('.nojekyll',new Uint8Array())
  return {zip:await storedZip(files),keyFragment}
}
export function shareLink(raw, keyFragment){
  const url=new URL(raw.trim())
  if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)throw Error('Enter the published HTTPS address without a query or fragment.')
  if(!/^#key=[A-Za-z0-9_-]{43}$/.test(keyFragment))throw Error('Invalid gift key.')
  url.hash=keyFragment
  return url.href
}
export function shareQR(link){
  const qr=qrcode(0,'M');qr.addData(link);qr.make()
  return qr.createDataURL(5,18)
}
