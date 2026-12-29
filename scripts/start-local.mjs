import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const host='127.0.0.1'
const port=4187
const base=resolve(fileURLToPath(new URL('./site/',import.meta.url)))
await stat(resolve(base,'index.html'))
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
 '.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
 '.webp':'image/webp','.svg':'image/svg+xml','.woff':'font/woff','.woff2':'font/woff2',
 '.wasm':'application/wasm','.task':'application/octet-stream','.txt':'text/plain; charset=utf-8','.json':'application/json; charset=utf-8'}
const server=createServer(async (req,res)=>{
  if(req.headers.host!==host+':'+port&&req.headers.host!=='localhost:'+port){res.writeHead(403).end();return}
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return}
  try{
    const raw=new URL(req.url,'http://'+host).pathname
    const relative=raw==='/'?'index.html':decodeURIComponent(raw.slice(1))
    if(!relative.split('/').every(part=>/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(part)))throw Error()
    const f=resolve(base,relative)
    const type=types[extname(f)]
    if(!f.startsWith(base+sep)||!type)throw Error()
    const body=await readFile(f)
    res.writeHead(200,{'Content-Type':type,'Content-Length':body.length,'Cache-Control':'no-store',
      'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'})
    res.end(req.method==='HEAD'?undefined:body)
  }catch{res.writeHead(404).end('Not found')}
})
server.on('error',error=>{console.error('Could not start Studio:',error.code??error.message);process.exitCode=1})
server.listen(port,host,()=>console.log('December Wishes Studio: http://'+host+':'+port+'/'))
