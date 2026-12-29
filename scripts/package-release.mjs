import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { storedZip } from '../src/stored-zip.js'
const version='0.1.0-rc.2'
const stage=new Map()
async function add(source, target){
 const bytes=new Uint8Array(await readFile(source))
 stage.set(target,bytes)
}
async function walk(relative=''){
 for(const item of await readdir('dist/'+relative,{withFileTypes:true})){
   const path=relative+item.name
   if(!/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(item.name)||
       /(?:demo|vault|recipient[0-9]|\.map$|\.zip$|\.wav$|\.mp4$|\.heic$)/i.test(item.name)||
       !(item.isDirectory()||item.isFile()))throw Error('Unexpected built path: '+path)
   if(item.isDirectory())await walk(path+'/')
   else {
      if(!/\.(html|js|mjs|css|svg|webp|woff2?|txt|json|wasm|task)$/.test(item.name))throw Error('Unexpected file type')
      if(/\.(?:task|wasm)$/.test(item.name)&&!/^portable-runtime\/hand-assets\/(?:hand_landmarker\.task|vision_wasm_(?:nosimd_)?internal\.wasm)$/.test(path))throw Error('Unexpected model/wasm path')
      await add('dist/'+path,'site/'+path)
   }
 }
}
await walk()
await add('LICENSE','LICENSE.txt')
await add('scripts/start-local.mjs','start-local.mjs')
await add('docs/ZIP-QUICK-START.md','START-HERE.md')
for(const doc of ['CREATE','DEPLOY','PRIVACY','VERIFICATION','ASSET-PROVENANCE'])await add('docs/'+doc+'.md','docs/'+doc+'.md')
const utf=new TextEncoder()
stage.set('Open-Studio-Windows.cmd',utf.encode('@echo off\r\ncd /d "%~dp0"\r\nnode start-local.mjs\r\npause\r\n'))
const filename='December-Wishes-v'+version+'-Studio.zip'
const bytes=new Uint8Array(await (await storedZip(stage)).arrayBuffer())
await mkdir('release',{recursive:true})
await writeFile('release/'+filename,bytes)
await writeFile('release/SHA256SUMS.txt',createHash('sha256').update(bytes).digest('hex')+'  '+filename+'\n')
console.log(filename,bytes.length,stage.size+' entries')
