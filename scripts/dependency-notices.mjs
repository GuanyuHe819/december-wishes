import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const packageLock=require('../package-lock.json')
const modules=[
 ['three','LICENSE'],['lucide','LICENSE'],['@fontsource/cormorant-garamond','LICENSE'],
 ['@fontsource/great-vibes','LICENSE'],['@fontsource/public-sans','LICENSE'],
 ['mediabunny','LICENSE']
]
export async function writeDependencyNotices(folder,{studio=false}={}){
  const items=modules
  await mkdir(folder,{recursive:true})
  await writeFile(join(folder,'December-Wishes-LICENSE.txt'),await readFile('LICENSE'))
  for(const [name,file] of items){
    const label=name.replace(/^@/,'').replaceAll('/','-')
    await writeFile(join(folder,label+'-LICENSE.txt'),await readFile(join('node_modules',name,file)))
  }
  if(studio){
    const mit=await readFile('LICENSE','utf8')
    const upstream=await readFile('node_modules/qrcode-generator/dist/qrcode.mjs','utf8')
    if(!upstream.includes('Copyright (c) 2009 Kazuhiko Arase'))throw Error('Unrecognized QR library copyright')
    await writeFile(join(folder,'qrcode-generator-LICENSE.txt'),mit.replace('Copyright (c) 2026 Guanyu He','Copyright (c) 2009 Kazuhiko Arase'))
  }
  const media=packageLock.packages['node_modules/mediabunny']
  await writeFile(join(folder,'corresponding-source.txt'),[
    'The bundled MediaBunny code is subject to MPL 2.0. See mediabunny-LICENSE.txt.',
    'The exact corresponding source is available in the src/ directory of this locked upstream package:',
    media.resolved,
    'Version: '+media.version,
    'This project does not modify the upstream MediaBunny source.', ''
  ].join('\n'))
}
