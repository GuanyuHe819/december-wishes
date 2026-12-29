import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { createServer } from 'node:http'
import { readFile, mkdir, mkdtemp } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { resolve, sep, extname } from 'node:path'

const scratch=await mkdtemp(resolve('test-results')+sep+'release-')
const maker=await preview({configFile:false,preview:{host:'127.0.0.1',port:4191,strictPort:true}})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const png=await readFile('public/memory3.webp')
const checks=[]
const captures=[]
const unexpected=[]
let makerStopped=false,host
const watch=(page,base)=>{
  page.on('pageerror',e=>unexpected.push('page error: '+e.message))
  page.on('request',r=>{const u=r.url();if(!u.startsWith(base+'/')&&!/^(data:|blob:|about:)/.test(u))unexpected.push('non-local request')})
}
function silentWav(){
  const n=8000,b=Buffer.alloc(n+44,128)
  for(const [at,s] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])b.write(s,at)
  b.writeUInt32LE(n+36,4);b.writeUInt32LE(16,16)
  b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(8000,24);b.writeUInt32LE(8000,28)
  b.writeUInt16LE(1,32);b.writeUInt16LE(8,34);b.writeUInt32LE(n,40)
  return 'data:audio/wav;base64,'+b.toString('base64')
}
try{
 const base='http://127.0.0.1:'+maker.httpServer.address().port
 for(const count of [1,12]){
   const context=await browser.newContext({viewport:{width:count===1?1280:390,height:844},acceptDownloads:true})
   const page=await context.newPage()
   watch(page,base)
   await page.goto(base)
   const marker='Imaginary winter letter '+count
   const gift={version:1,sender:'Paper Cabin',recipient:'Snow Guest',intro:'A story for the long night',letter:marker+(count===12?'\n\n'+'冬夜里的一点灯光。'.repeat(4200):''),secret:'Synthetic hidden star.',wish:'A calm winter day.',theme:'night',snow:45,track:count===12?2:0,custom:count===12?{name:'SILENCE-TEST',src:silentWav()}:null,editable:true,crown:'star',photos:Array.from({length:count},(_,i)=>({src:'data:image/webp;base64,'+png.toString('base64'),title:'Paper ridge '+(i+1),note:'Self-generated demonstration',mark:'star'}))}
   await page.locator('#load').setInputFiles({name:'fictional.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(gift))})
   await page.locator('[data-field="recipient"]').filter({visible:true}).waitFor()
   await page.waitForFunction(()=>document.querySelector('[data-field="recipient"]')?.value==='Snow Guest')
   await page.screenshot({path:resolve(scratch,'studio-'+count+'.png')})
   await page.locator('#publish').click()
   assert.equal(await page.locator('#confirm').isEnabled(),true,await page.locator('dialog').innerText())
   const ev=page.waitForEvent('download')
   await page.locator('#confirm').click()
   const zip=resolve(scratch,count+'.zip')
   await (await ev).saveAs(zip)
   const key=await page.locator('#keyBackup').inputValue()
   const bytes=await readFile(zip)
   for(const token of [marker,key.slice(5),'Snow Guest','SILENCE-TEST','Studio key','/api/gifts/'])
     assert(!bytes.includes(Buffer.from(token)),'unexpected plaintext or Studio in ZIP')
   const dir=resolve(scratch,''+count);await mkdir(dir)
   assert.equal(spawnSync('tar',['-xf',zip,'-C',dir]).status,0)
   await context.close()
   captures.push({count,dir,marker,key,size:bytes.length})
 }
 await new Promise((ok,fail)=>maker.httpServer.close(e=>e?fail(e):ok()))
 makerStopped=true
 let corrupt=false
 host=createServer(async(req,res)=>{
    try{
      const pathname=new URL(req.url,'http://localhost').pathname
      const [_,_prefix,count,...parts]=pathname.split('/')
      const record=captures.find(c=>String(c.count)===count)
      if(!record)throw Error()
      const f=resolve(record.dir,parts.join('/')||'index.html')
      if(!f.startsWith(record.dir+sep))throw Error()
      let content=await readFile(f)
      if(corrupt&&pathname.endsWith('/media/photo-1.bin')){content=Buffer.from(content);content[0]^=255}
      const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css'}[extname(f)]||'application/octet-stream'
      res.setHeader('content-type',mime);res.setHeader('cache-control','no-store');res.end(content)
    }catch{res.statusCode=404;res.end()}
 })
 await new Promise(ok=>host.listen(0,'127.0.0.1',ok))
 const base2='http://127.0.0.1:'+host.address().port
 for(const c of captures){
   const page=await browser.newPage({viewport:{width:390,height:844}})
   watch(page,base2)
   const url=base2+'/nested/'+c.count+'/'
   const media=[]
   page.on('request',r=>{if(r.url().includes('/media/'))media.push(r.url())})
   await page.goto(url+c.key)
   const article=page.locator('article')
   await article.getByText(c.marker,{exact:false}).waitFor()
   assert.equal(await article.locator('figure').count(),c.count)
   assert.equal(media.length,0)
   if(c.count===12){
     assert((await article.innerText()).includes('冬夜里的一点灯光。'.repeat(4200)))
     await page.getByRole('button',{name:'Load soundtrack'}).click()
     await page.locator('audio').waitFor({state:'attached'})
     await page.waitForFunction(()=>document.querySelector('audio')?.readyState>=1)
   }
   corrupt=true
   const first=page.getByRole('button',{name:'Load full photo'}).first()
   await first.click()
   await page.waitForFunction(()=>/again|try|retry|load full/i.test(document.querySelector('figure [role=status]')?.textContent??'')&&document.querySelector('figure button')?.disabled===false)
   await article.getByText(c.marker,{exact:false}).waitFor()
   corrupt=false
   await first.click()
   await page.waitForFunction(()=>document.querySelector('figure img')?.src.startsWith('blob:'))
   await page.screenshot({path:resolve(scratch,'gift-'+c.count+'.png')})
   await page.evaluate(()=>location.hash='#key='+'A'.repeat(43))
   await article.waitFor({state:'detached'})
   await page.getByText(/could not be unlocked/i).waitFor()
   if(c.count===1){
     const view=await browser.newPage({viewport:{width:840,height:750}})
     watch(view,base2)
     await view.goto(url+'?view=3d'+c.key)
     await view.getByRole('button',{name:/open your gift/i}).waitFor()
     await view.screenshot({path:resolve(scratch,'gift-3d.png')})
     assert.equal(await view.locator('#gesture').isVisible(),false)
     await view.locator('#open').click()
     await view.locator('#card').click({timeout:20000})
     const make=view.getByRole('button',{name:'Make video'})
     await make.waitFor({timeout:20000})
     await make.click({timeout:20000})
     const save=view.getByRole('link',{name:'Save video'})
     await save.waitFor({timeout:95000})
     const fileEvent=view.waitForEvent('download')
     await save.click()
     const film=await fileEvent
     assert.match(film.suggestedFilename(),/\.(mp4|webm)$/)
     const path=resolve(scratch,film.suggestedFilename())
     await film.saveAs(path)
     const video=view.locator('video[aria-label="Play your keepsake"]')
     await video.evaluate(async el=>{el.muted=true;await el.play()})
     await view.waitForFunction(()=>{const el=document.querySelector('video[aria-label="Play your keepsake"]');return el?.currentTime>0.25&&el.videoWidth>0})
     console.log(JSON.stringify({video:film.suggestedFilename(),bytes:(await readFile(path)).length,playback:await video.evaluate(e=>({width:e.videoWidth,height:e.videoHeight,duration:Number.isFinite(e.duration)?e.duration:null}))}))

     await view.close()
     const fallback=await browser.newPage()
     await fallback.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...p){return t==='webgl2'?null:get.call(this,t,...p)}})
     watch(fallback,base2)
     await fallback.goto(url+'?view=3d'+c.key)
     await fallback.getByText(/3D scene is unavailable/).waitFor()
     await fallback.getByText(c.marker,{exact:false}).waitFor()
     await fallback.close()
   }

   checks.push({photos:c.count,bytes:c.size,largeLetter:c.count===12,customAudio:c.count===12,offlineMaker:true,corruptionRejected:true,wrongKeyRejected:true})
   await page.close()
 }
 assert.deepEqual(unexpected,[])
 console.log(JSON.stringify(checks))
}finally{
 await browser.close()
 host?.close()
 if(!makerStopped)maker.httpServer.close()
}
