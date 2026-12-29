import {extrasCatalog} from './jewels.js'
import {crowns,marks} from './motifs.js'

export function sample() {
  return {version:1, recipient:'Winter Guest', sender:'Your Friend', intro:'A little winter light for you.',
    letter:'This is a fictional example. Your own notes and photos will make it yours.',
    secret:'', wish:'May winter bring you a quiet moment.', theme:'night', snow:65, track:0,
    custom:null, editable:true, crown:'star',
    photos:[{src:'/memory3.webp',title:'Paper mountains',note:'An original illustrated placeholder.',mark:'star'}]}
}
export const landscapes={shore:'Winter cabin',aurora:'Aurora lake',beacon:'Moonlit cape',belfry:'Bell town'}
export const themes = {night:'Midnight',pine:'Pine',wine:'Merlot'}
export const tracks = ['No music','No music']
export const validCrop=crop=>crop==null||([crop.x,crop.y,crop.zoom].every(Number.isFinite)&&crop.x>=0&&crop.x<=1&&crop.y>=0&&crop.y<=1&&crop.zoom>=1&&crop.zoom<=3)
export const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))
export const selectOptions = (items,current) => Object.entries(items).map(([key,label])=>`<option value="${key}" ${key==current?'selected':''}>${escapeHTML(label)}</option>`).join('')
export const letterLimit=50000
export function validate(gift,draft=false) {
  const text = (value,limit) => typeof value === 'string' && value.length <= limit
  if (gift?.version !== 1 || !['sender','recipient'].every(key=>text(gift[key],24)) || !text(gift.intro,48) || !text(gift.letter,letterLimit) || !text(gift.secret,400) || !text(gift.wish,60)) throw Error('Check your names and messages.')
  if (!draft && (!gift.sender.trim() || !gift.recipient.trim())) throw Error('Add both names before publishing.')
  if (typeof gift.theme!=='string' || !Object.hasOwn(themes,gift.theme) || !Number.isFinite(gift.snow) || gift.snow<0 || gift.snow>100 || typeof gift.editable !== 'boolean') throw Error('Invalid scene settings.')
  if (!Array.isArray(gift.photos) || gift.photos.length < 1 || gift.photos.length > 12 || !gift.photos.every(photo=>text(photo.title,40) && text(photo.note,400) && text(photo.src,3000000) && /^(\/memory[0-3]\.webp$|data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/]+=*$)/.test(photo.src))) throw Error('Choose 1 to 12 valid photos.')
  if(!gift.photos.every(photo=>validCrop(photo.crop)))throw Error('Invalid photo crop.')
  if(gift.ornaments!==undefined&&(!Array.isArray(gift.ornaments)||gift.ornaments.length>8||!gift.ornaments.every(k=>typeof k==='string'&&Object.hasOwn(extrasCatalog,k))))throw Error('Unknown branch ornament or too many pieces.')
  const known=(value,choices)=>value===undefined||typeof value==='string'&&Object.hasOwn(choices,value)
  if(!known(gift.landscape,landscapes)||!known(gift.crown,crowns)||!gift.photos.every(photo=>known(photo.mark,marks)))throw Error('Unknown tree or locket design.')
  if (![0,1,...(gift.custom?[2]:[])].includes(gift.track) || (gift.custom && (!text(gift.custom.name,160) || !text(gift.custom.src,17000000) || !/^data:audio\/[\w.+-]+;base64,[A-Za-z0-9+/]+=*$/.test(gift.custom.src)))) throw Error('Unsupported music format.')
  return gift
}

export const maxGiftBytes=24*1024**2
export const sealedGiftBytes=plainBytes=>plainBytes+28
