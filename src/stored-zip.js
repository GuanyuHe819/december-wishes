// ZIP writer for generated export sets. Static code/model assets may be
// compressed; do not compress encrypted gift payloads or their inline story.
const encoder = new TextEncoder()
const table = Uint32Array.from({length:256}, (_, n) => {
  for (let i=0;i<8;i++) n=(n>>>1)^((n&1)?0xedb88320:0)
  return n>>>0
})
function crc(bytes){
  let n=0xffffffff
  for(const b of bytes) n=(n>>>8)^table[(n^b)&255]
  return (n^0xffffffff)>>>0
}
function record(size){
  const bytes=new Uint8Array(size), view=new DataView(bytes.buffer)
  return {bytes,u16:(at,n)=>view.setUint16(at,n,true),u32:(at,n)=>view.setUint32(at,n,true)}
}
export async function storedZip(files){
  if(!(files instanceof Map)||!files.size||files.size>1024) throw Error('Invalid ZIP file set')
  const bodies=[], directory=[]
  let offset=0,dirBytes=0,total=0
  for(const [path,bytes] of files){
    if(typeof path!=='string'||path.length>240||!path.split('/').every(p=>/^[a-zA-Z0-9_.-]+$/.test(p)&&p!=='.'&&p!=='..')||!(bytes instanceof Uint8Array)) throw Error('Invalid ZIP entry')
    total+=bytes.length
    if(total>256*1024**2) throw Error('Export is too large')
    let data=bytes, method=0
    // Do not compress HTML containing the personalised inline ciphertext.
    if(bytes.length>1024&&!path.startsWith('media/')&&!path.endsWith('.html')&&globalThis.CompressionStream){
      try{
        const stream=new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))
        const candidate=new Uint8Array(await new Response(stream).arrayBuffer())
        if(candidate.length<bytes.length){data=candidate;method=8}
      }catch{} // Stored entries are valid on browsers without raw deflate.
    }
    const name=encoder.encode(path), sum=crc(bytes), h=record(30), c=record(46)
    h.u32(0,0x04034b50);h.u16(4,20);h.u16(8,method);h.u16(12,33);h.u32(14,sum);h.u32(18,data.length);h.u32(22,bytes.length);h.u16(26,name.length)
    c.u32(0,0x02014b50);c.u16(4,20);c.u16(6,20);c.u16(10,method);c.u16(14,33);c.u32(16,sum);c.u32(20,data.length);c.u32(24,bytes.length);c.u16(28,name.length);c.u32(42,offset)
    bodies.push(h.bytes,name,data);directory.push(c.bytes,name)
    offset+=30+name.length+data.length;dirBytes+=46+name.length
  }
  const end=record(22)
  end.u32(0,0x06054b50);end.u16(8,files.size);end.u16(10,files.size);end.u32(12,dirBytes);end.u32(16,offset)
  return new Blob([...bodies,...directory,end.bytes],{type:'application/zip'})
}
