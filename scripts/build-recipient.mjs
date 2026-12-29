import { build } from 'vite'
import { mkdir, readdir, rename, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { installHandAssets } from './hand-assets.mjs'
import { writeDependencyNotices } from './dependency-notices.mjs'
const folder=resolve('public/portable-runtime')
await build({configFile:false,base:'./',publicDir:false,build:{outDir:folder,emptyOutDir:true,
  rolldownOptions:{input:resolve('gift.html')}}})
await rename(resolve(folder,'gift.html'),resolve(folder,'index.html'))
await writeDependencyNotices(resolve(folder,'assets'))
await writeDependencyNotices(resolve('public/dependency-notices'),{studio:true})
const hands=await installHandAssets(resolve(folder,'hand-assets'))
const paths=['index.html',...hands.map(name=>'hand-assets/'+name),...(await readdir(resolve(folder,'assets'))).map(name=>'assets/'+name)]
if(paths.some(path=>! /^(index\.html|assets\/[\w.-]+|hand-assets\/(?:hand_landmarker\.task|vision_wasm_(?:nosimd_)?internal\.(?:js|wasm)))$/.test(path)))throw Error('Unexpected runtime path')
await writeFile(resolve(folder,'runtime.json'),JSON.stringify(paths.sort()))
