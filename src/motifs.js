import {jewels,paintJewel,paintFinial} from './jewels.js'
export const crowns={star:'North star',moon:'Crescent moon',frost:'Snow crystal',circlet:'Petal crown',tiara:'Pearl tiara',bird:'Swallow in flight'}
export const marks={star:'Starlight',moon:'Moon',flight:'Paper plane',lens:'Camera',...Object.fromEntries(Object.entries(jewels).filter(([key])=>key!=='tiara').map(([key,jewel])=>[key,jewel.name]))}

const paths={
  star:'M0 -100 Q7 -19 24 -23 L47 -46 L24 -9 L88 0 L24 9 L47 46 L22 25 Q7 18 0 100 Q-7 18 -22 25 L-47 46 L-24 9 L-88 0 L-24 -9 L-47 -46 L-24 -23 Q-7 -19 0 -100Z',
  moon:'M18 -92 A92 92 0 1 0 84 40 A75 75 0 0 1 18 -92Z M46 -66 L54 -40 L77 -33 L54 -26 L46 1 L38 -26 L14 -33 L38 -40Z',
  flight:'M-96 -5 L86 -76 L37 85 L-15 35 L56 -48 L-38 21 L-43 74 L-16 48 L-24 39 L-30 44 L-28 27 L58 -48 L-49 14Z',
  lens:'M-86 -45 H-42 L-23 -70 H26 L44 -45 H86 V67 H-86Z M-41 10 A41 41 0 1 1 41 10 A41 41 0 1 1 -41 10 M-23 10 A23 23 0 1 1 23 10 A23 23 0 1 1 -23 10 M52 -28 H71 V-14 H52Z',
  frost:'M0 -100 L8 -85 L7 -63 L29 -78 L34 -68 L7 -44 L6 -19 L19 -24 L25 -14 L0 6 L-25 -14 L-19 -24 L-6 -19 L-7 -44 L-34 -68 L-29 -78 L-7 -63 L-8 -85Z'
}

export function engrave(brush,mark,left,top,radius,ink,topper=false){
  brush.save()
  brush.translate(left,top)
  brush.scale(radius/100,radius/100)
  if(Object.hasOwn(jewels,mark)){brush.scale(2,2);brush.translate(-50,-50);;(topper?paintFinial:paintJewel)(brush,mark);brush.restore();return}
  brush.fillStyle=ink
  const design=new Path2D(paths[mark]||paths.star)
  for(let spoke=0;spoke<(mark==='frost'?6:1);spoke++){
    brush.fill(design,'evenodd')
    brush.rotate(Math.PI/3)
  }
  brush.restore()
}
