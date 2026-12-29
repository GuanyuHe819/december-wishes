import './portable-reader.css';
import { validate } from './data.js';
import { openPortableEnvelope } from './portable-envelope.js';
const root = document.querySelector('#gift-reader'), status = document.querySelector('#gift-status');
let generation=0;
const imageTypes = new Set(['image/jpeg','image/png','image/webp']);
import {audioTypes} from './portable-mime.js';
const node = (tag, text) => {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  return el;
};
async function download(path) {
  const r = await fetch(new URL(path,location.href),{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
  const cap = 16*1024*1024+16;
  if (!r.ok || !r.body || Number(r.headers.get('content-length'))>cap) throw Error('media');
  const chunks = []; let size=0;
  const stream=r.body.getReader();
  try {
    while (true) {
      const {value,done}=await stream.read();
      if (done) break;
      size+=value.byteLength;
      if (size>cap) { await stream.cancel(); throw Error('media'); }
      chunks.push(value);
    }
  } finally { stream.releaseLock(); }
  const bytes=new Uint8Array(size);
  let offset=0;
  for (const chunk of chunks) { bytes.set(chunk,offset); offset+=chunk.byteLength; }
  return bytes;
}
function action(label, handle) {
  const controls=node('div'), button=node('button',label), feedback=node('span');
  button.type='button';
  feedback.setAttribute('role','status');
  controls.append(button,feedback);
  button.addEventListener('click',async () => {
    button.disabled=true;
    feedback.textContent='Loading...';
    try { await handle(controls,button,feedback); button.hidden=true; feedback.textContent=''; }
    catch { feedback.textContent='Could not load this item. Try again when connected.'; }
    finally { button.disabled=false; }
  });
  return controls;
}

async function immersive(gift, story, stamp, deadline, loadMusic, loadPhoto) {
  // The separate view has its own document: styles and animation never take over the reader.
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2');
  if (!gl) return false;
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  let mount;
  try {
    const [{present}] = await Promise.all([import('./present.js'), import('./style.css'),
      import('@fontsource/cormorant-garamond/latin-500.css'),
      import('@fontsource/great-vibes/latin-400.css'),
      import('@fontsource/public-sans/latin-400.css')]);
    if (stamp!==generation || deadline.aborted) return false;
    document.documentElement.classList.add('gift-immersive');
    mount=node('div'); document.body.append(mount);
    present(mount, structuredClone(gift), 'portable-' + story, undefined, {loadMusic,loadPhoto,hands:true});
    root.hidden=true;
    return true;
  } catch {
    mount?.remove();
    document.documentElement.classList.remove('gift-immersive');
    return false;
  }
}

async function render(stamp) {
  if (!globalThis.crypto?.subtle) throw Error('secure');
  if (!location.hash) throw Error('key');
  const text=document.querySelector('#gift-envelope')?.textContent;
  if (!text || text.length>18*1024*1024) throw Error('invalid');
  const {manifest,inline}=JSON.parse(text);
  const bundle=await openPortableEnvelope(manifest,location.hash);
  const assets=new Map(bundle.assets.map(x=>[x.id,x]));
  if (assets.get('story')?.type!=='application/json' || typeof inline!=='string' ||
      inline.length>16*1024*1024 || inline.length%4 || !/^[A-Za-z0-9+/]+={0,2}(?![\s\S])/.test(inline))
    throw Error('invalid');
  const raw=atob(inline);
  if (btoa(raw)!==inline) throw Error('invalid');
  const bytes=await bundle.decrypt('story',Uint8Array.from(raw,c=>c.charCodeAt(0)));
  if (stamp!==generation) return;
  const gift=validate(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
  if (gift.custom!=null || !gift.photos.every(p=>/^data:image\/(?:jpeg|webp|png);base64,/.test(p.src))) throw Error('invalid');
  const viewMode=new URLSearchParams(location.search).get('view');
  const weak=navigator.connection?.saveData || /^(slow-)?2g$/.test(navigator.connection?.effectiveType??'');
  const request3d=viewMode==='3d' || (viewMode!=='letter' && !weak);
  const musicAsset=assets.get('audio');
  const loadMusic=musicAsset && audioTypes.has(musicAsset.type) ? async () => {
    const plain=await bundle.decrypt(musicAsset.id,await download(musicAsset.path));
    if(stamp!==generation) throw Error('Gift changed');
    return new Blob([plain],{type:musicAsset.type});
  } : undefined;
  const loadPhoto=async index=>{
    const item=assets.get('photo-'+(index+1));
    if(!item||!imageTypes.has(item.type))throw Error('Full photo unavailable');
    const plain=await bundle.decrypt(item.id,await download(item.path));
    if(stamp!==generation)throw Error('Gift changed');
    return new Blob([plain],{type:item.type});
  };
  if (request3d) {
    const deadline=new AbortController();
    let timer;
    try{
      const timeout=new Promise(resolve=>{timer=setTimeout(()=>{deadline.abort();resolve(false)},4200)});
      if(await Promise.race([immersive(gift,manifest.giftId,stamp,deadline.signal,loadMusic,loadPhoto),timeout]))return;
    }finally{clearTimeout(timer)}
  }
  if (stamp!==generation) return;
  const story=node('article');
  story.append(node('h1','For '+gift.recipient),node('p',gift.intro));
  const letter=node('section');
  letter.className='letter';
  letter.append(node('h2','A letter'),node('p',gift.letter),node('p','From '+gift.sender));
  story.append(letter);
  if (request3d) story.append(node('p','The 3D scene is unavailable here. Your letter and photos are still below.'));
  if(viewMode!=='3d'){
    const scene=node('a','Open the 3D gift');
    const view=new URL(location.href); view.searchParams.set('view','3d');
    scene.href=view.href; scene.target='_blank'; scene.rel='noopener noreferrer'; scene.className='gift-3d-link';
    story.append(scene);
  }
  if (gift.wish.trim()) story.append(node('blockquote',gift.wish));
  if (gift.secret.trim()) {
    const secret=node('details');
    secret.append(node('summary','A little surprise'),node('p',gift.secret));
    story.append(secret);
  }
  story.append(node('h2','Little memories'));
  const album=node('div'); album.className='album';
  gift.photos.forEach((photo,i)=>{
    const figure=node('figure'), img=new Image(), caption=node('figcaption');
    img.alt=photo.title||('Memory '+(i+1)); img.src=photo.src; img.decoding='async';
    if (photo.title) caption.append(node('strong',photo.title));
    if (photo.note) caption.append(node('p',photo.note));
    figure.append(img,caption);
    const asset=assets.get('photo-'+(i+1));
    if (asset && imageTypes.has(asset.type)) figure.append(action('Load full photo',async ()=>{
      const plain=await bundle.decrypt(asset.id,await download(asset.path));
      const object=URL.createObjectURL(new Blob([plain],{type:asset.type}));
      const probe=new Image(); probe.src=object;
      try { await probe.decode(); img.src=object; }
      catch(e) { URL.revokeObjectURL(object); throw e; }
    }));
    album.append(figure);
  });
  story.append(album);
  const music=assets.get('audio');
  if (music && audioTypes.has(music.type)) story.append(action('Load soundtrack',async (wrap,button,feedback)=>{
    const plain=await bundle.decrypt(music.id,await download(music.path));
    const player=node('audio');
    const url=URL.createObjectURL(new Blob([plain],{type:music.type}));
    player.controls=true;
    player.addEventListener('error',()=>{
      URL.revokeObjectURL(url);
      player.remove(); button.hidden=false;
      feedback.textContent='This browser could not play the soundtrack.';
    },{once:true});
    player.src=url; wrap.append(player);
  }));
  root.append(story);
  status.hidden=true;
}
function unlock() {
  const stamp=++generation;
  root.querySelector('article')?.remove();
  status.hidden=false;
  status.textContent='Opening your gift...';
  root.setAttribute('aria-busy','true');
  render(stamp).catch(error=>{
    if (stamp!==generation) return;
    status.textContent=error.message==='key'?'Ask the sender for the complete gift link, including its key.':
      error.message==='secure'?'Open the gift over HTTPS or through a local preview server.':
      'This gift could not be unlocked. Check that you have the complete link.';
  }).finally(()=>{if(stamp===generation) root.removeAttribute('aria-busy');});
}

addEventListener('hashchange', () => {
  if (document.documentElement.classList.contains('gift-immersive')) {
    // Stop displaying the previous interactive gift immediately before a clean runtime restart.
    ++generation;
    document.body.style.visibility='hidden';
    location.reload();
    return;
  }
  unlock();
});
unlock();
