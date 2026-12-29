import {stamp,luminous} from './filigree.js'
// Original miniature cloisonné designs. One catalogue feeds enamel seals,
// branch pendants, the tree topper, the accessible picker and printed cards.
// Outlines and inlays use a 100-unit box. No fonts, remote images or emoji.
const brass='#e3b86d',gold='#f6d68d',cream='#fff1cd',ink='#282b30',blush='#db8491'
const ellipse=(x,y,rx,ry=rx)=>'M'+(x-rx)+' '+y+'a'+rx+' '+ry+' 0 1 0 '+(2*rx)+' 0a'+rx+' '+ry+' 0 1 0 '+(-2*rx)+' 0Z'
const dots=(points)=>points.map(([x,y,rx,ry])=>ellipse(x,y,rx,ry)).join(' ')
export const jewels={
  circlet:{name:'Petal crown',body:'M10 28 Q24 38 33 47 Q40 30 50 13 Q60 31 67 47 Q79 34 90 28 L80 74 Q51 87 20 74Z',layers:[
    [gold,'M14 32 Q24 43 36 53 L50 22 L64 53 Q76 43 86 33 L77 67 Q50 76 23 67Z'],
    ['#ba6b76','M23 68 Q50 77 78 67 L76 74 Q52 83 24 74Z'],
    [cream,dots([[12,28,4],[50,14,5],[88,28,4]])],['#9e4355','M50 45L56 54L50 62L44 54Z']]},
  tiara:{name:'Pearl tiara',body:'M9 68 Q12 42 25 36 Q28 49 35 54 Q33 25 50 12 Q67 25 65 54 Q76 46 76 34 Q91 45 92 68 L83 78 Q50 68 17 78Z',layers:[
    ['#f9e5b4','M15 63 Q18 50 24 45 Q26 57 38 63 L34 65Z M38 58 Q38 36 50 22 Q63 37 62 56 Q54 45 50 37 Q45 51 38 58Z M65 62 Q78 53 79 44 Q85 51 87 64Z'],
    ['#537a7b','M50 45 Q65 57 51 66 Q35 62 50 45Z'],[cream,dots([[50,14,4],[23,38,3],[78,37,3],[18,71,2],[31,68,2],[50,66,2],[69,68,2],[82,72,2]])]]},
  bird:{name:'Swallow',body:'M6 55 Q18 55 32 61 Q20 45 14 27 Q30 32 47 47 Q44 25 59 7 Q72 28 67 43 Q76 32 85 37 Q90 39 91 45 L99 47 L89 51 Q83 66 65 70 Q46 73 31 66 L11 80 L19 64Z',layers:[
    ['#78aeaf','M20 33 Q34 40 48 51 L48 58 Q33 51 20 33Z M51 46 Q52 28 59 17 Q65 32 60 47Z'],
    [cream,'M33 61 Q53 68 72 55 Q77 52 84 54 Q70 73 49 68Z'],[ink,ellipse(83,43,2.3)]]},
  chick:{name:'Hatchling',body:'M16 62 Q10 47 19 36 Q23 31 30 28 L24 18 Q34 17 39 23 Q43 13 53 14 L52 23 Q75 24 82 40 L95 48 L82 54 Q81 75 63 80 Q37 88 23 73 L12 74Z',layers:[
    ['#f3ce71','M20 52 Q21 30 44 27 Q72 24 77 43 Q82 69 59 76 Q30 82 20 61Z'],[cream,'M27 48 Q23 65 41 68 Q53 68 57 53 Q43 61 27 48Z'],
    ['#d98646','M79 43L91 48L79 52Z'],[ink,ellipse(68,41,3.5)],[blush,ellipse(69,52,4,2.4)]]},
  leopard:{name:'Leopard',body:'M22 32 Q8 21 17 12 Q30 4 39 23 Q52 19 63 23 Q76 5 86 15 Q94 25 80 35 Q89 54 75 74 Q65 86 51 91 Q31 84 21 69 Q13 49 22 32Z',layers:[
    ['#d79950','M25 36 Q14 22 24 18 Q32 18 34 28 Q51 21 68 29 Q72 15 80 18 Q88 22 76 35 Q86 65 51 83 Q19 65 25 36Z'],
    [ink,dots([[26,37,3],[34,31,3.8,2.9],[47,30,3],[61,32,3],[72,39,3.2],[25,52,3.5],[77,54,3.2],[30,62,2.8],[69,65,2.5]])],
    [cream,'M36 60 Q44 52 51 59 Q59 53 66 61 Q68 71 52 77 Q35 72 36 60Z'],
    [ink,'M31 45 Q39 44 43 49 Q35 53 31 45Z M60 49 Q65 43 74 45 Q68 53 60 49Z M45 60 Q51 57 58 60 L52 66Z']]},
  gorilla:{name:'Gorilla',body:'M16 43 Q16 26 32 22 Q36 9 52 9 Q64 9 70 20 Q86 23 87 41 Q97 43 92 55 L85 60 Q87 78 70 84 Q51 97 30 83 Q15 77 17 61 Q6 61 7 50 Q7 43 16 43Z',layers:[
    ['#555362','M21 44 Q21 30 36 26 Q40 16 52 16 Q63 16 66 27 Q80 29 81 44 L77 66 Q70 83 51 86 Q28 80 24 65Z'],
    ['#b39588','M23 42 Q32 31 49 41 Q64 31 77 41 L72 53 Q63 49 60 54 Q75 62 67 74 Q54 86 38 75 Q27 64 40 54 Q34 49 27 54Z'],
    [ink,'M29 42 Q39 40 46 46 Q38 51 29 42Z M55 46 Q63 39 72 41 Q65 50 55 46Z M40 59 Q51 50 62 59 L58 65 L45 65Z M37 71 Q49 76 66 70 Q60 79 48 77Z'],[cream,dots([[39,45,1.3],[63,45,1.3]])]]},
  orangutan:{name:'Orangutan',body:'M11 58 Q5 33 23 29 Q28 16 41 15 L42 9 L51 14 L58 8 L63 18 Q76 16 81 28 Q97 34 91 58 L84 54 Q85 70 76 77 L74 70 Q68 85 51 92 Q34 87 27 71 L23 79 Q14 70 17 55Z',layers:[
    ['#aa5c3d','M15 55 Q11 38 27 33 Q35 19 51 23 Q69 18 77 34 Q90 37 87 53 Q78 53 77 62 Q63 79 51 85 Q28 77 24 54Z'],
    ['#dfaa81','M28 42 Q35 34 49 42 Q65 34 74 42 Q79 54 66 57 Q74 73 53 78 Q32 75 35 60 Q24 55 28 42Z'],
    [ink,'M31 45 Q38 42 44 47 Q37 53 31 45Z M56 47 Q63 42 70 44 Q65 52 56 47Z M44 55 Q51 50 58 55 L56 60 L46 60Z M39 66 Q53 72 65 65 Q56 77 43 71Z']]},
  cat:{name:'Velvet cat',body:'M12 22 Q11 13 18 15 L39 30 Q49 28 60 30 L81 14 Q86 10 86 20 L84 48 Q88 69 73 78 Q50 93 28 79 Q11 71 15 49Z',layers:[
    ['#cbb09e','M18 22 L32 32 L20 40Z M66 34 L80 22 L78 42Z'],[blush,'M46 59 Q51 56 56 59 L51 65Z'],
    ['#634a49','M22 51 Q31 57 39 49 Q34 64 22 53Z M62 50 Q70 56 80 49 Q74 61 64 55Z'],
    [cream,'M16 59 L34 62 L14 64Z M16 70 L35 66 L18 73Z M67 62 L88 59 L86 64Z M67 67 L87 70 L83 73Z']]},
  paw:{name:'Paw print',body:'M22 56 Q13 48 13 42 Q13 34 21 31 Q20 20 29 17 Q35 15 41 23 Q48 9 57 14 Q64 17 64 25 Q76 16 82 26 Q86 31 83 37 Q95 39 90 53 Q86 62 76 63 Q80 74 71 81 Q63 88 52 82 Q35 90 25 81 Q17 71 22 56Z',layers:[
    ['#78545a','M28 67 Q29 60 37 56 Q42 51 46 44 Q52 38 59 47 Q63 54 68 57 Q79 69 68 75 Q63 78 52 74 Q34 81 28 72Z'],[blush,dots([[24,45,6,8],[35,32,6,9],[55,27,6,9],[75,39,6,9]])]]},
  thai:{name:'Thai flag',body:'M7 20 H93 Q96 20 96 24 V77 Q96 80 92 80 H8 Q5 80 5 76 V24 Q5 20 7 20Z',layers:[
    ['#af263f','M8 23H93V77H8Z'],['#fbfaf7','M8 32H93V68H8Z'],['#25355a','M8 41H93V59H8Z']]}
}
export const extrasCatalog={Heart:'Heart',Star:'Star',Gem:'Gem',Snowflake:'Snow crystal',circlet:'Petal crown',thai:'Thai flag',bird:'Swallow',chick:'Hatchling',leopard:'Leopard',gorilla:'Gorilla',orangutan:'Orangutan',cat:'Velvet cat',paw:'Paw print'}
const old={Heart:'M50 85 Q7 58 9 34 Q11 10 32 15 Q45 16 50 29 Q57 11 75 15 Q99 21 90 45 Q79 65 50 85Z',Gem:'M7 38 L27 14 H73 L93 38 L50 88Z',Star:'M50 6L61 36L94 37L68 57L77 89L50 71L23 89L32 57L6 37L39 36Z',Snowflake:'M50 4L55 12L54 31L68 22L72 29L54 43L54 57L72 71L68 78L54 69L55 88L50 96L45 88L46 69L32 78L28 71L46 57L46 43L28 29L32 22L46 31L45 12Z'}
const cache=new Map()
function path(s){if(!cache.has(s))cache.set(s,new Path2D(s));return cache.get(s)}
export function paintJewel(ctx,key){
  const j=jewels[key]
  if(!j){if(!old[key])return;ctx.save();ctx.fillStyle=({Heart:'#d8737d',Gem:'#8ac5b8',Star:gold,Snowflake:cream})[key];if(key==='Snowflake'){ctx.translate(50,50);for(let i=0;i<3;i++){ctx.save();ctx.rotate(i*Math.PI/3);ctx.translate(-50,-50);ctx.fill(path(old[key]));ctx.restore()}}else ctx.fill(path(old[key]));ctx.restore();return}
  ctx.save()
  const metal=ctx.createLinearGradient(12,14,69,89)
  for(const [f,c] of [[0,cream],[.36,gold],[.60,brass],[.83,'#f4d49b'],[1,'#a97b48']])metal.addColorStop(f,c)
  ctx.fillStyle=metal;ctx.fill(path(j.body))
  for(const [color,layer] of j.layers){ctx.fillStyle=color;ctx.fill(path(layer))}
  ctx.lineJoin='round';ctx.lineWidth=1.5;ctx.strokeStyle=brass;ctx.stroke(path(j.body))
  ctx.restore()
}
// The paper version shows a front three-quarter elevation of the real band.
export function paintFinial(ctx,key){
  if(luminous(key))stamp(ctx,key)
  else paintJewel(ctx,key)
}

export function jewelIcon(canvas,key){const ctx=canvas.getContext('2d');ctx.save();ctx.scale(canvas.width/100,canvas.height/100);paintJewel(ctx,key);ctx.restore()}

