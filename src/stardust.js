import {strand as wire,brushAt} from './ribbon.js'
import {branchAnchors,seeded} from './branch-layout.js'
import {paintJewel} from './jewels.js'
import {engrave} from './motifs.js'

const turn=Math.PI*2
const heights=Array.from({length:18},(_,index)=>(index+1)/18)
const branches=height=>8+Math.floor(height*20)
const needles=90,garland=11500,twinkles=2200,powder=3200
export const pointCount=heights.reduce((sum,height)=>sum+branches(height)*needles,garland+twinkles+powder)

export {seeded}

export function scatterPoints(emit,compact=false) {
  const random=seeded()
  const drift=()=>random()+random()+random()-1.5
  const greens=['#2d8478','#6ad1a3','#9fcdb4','#82a994','#19756d','#166761']
  const gold=['#ff9d3d','#ffe3ac','#ffb75e','#fff6e4']
  for(const [layer,height] of heights.entries()) {
    const level=.063+height*.798
    const arms=branches(height)
    for(let branch=0;branch<arms;branch++) {
      const azimuth=turn*(branch+random()*.45)/arms+layer*2.4
      const length=(.009+.306*height)*(.82+random()*.22)
      const fall=.04+height*.072
      const sweep=drift()*.36
      const tone=greens[Math.floor(random()*greens.length)]
      const offset=drift()*.023
      for(let index=0;index<(compact?48:needles);index++) {
        const along=random()**.67
        const fuzz=(.012+.026*height)*(1-along*.58)
        const angle=azimuth+sweep*along
        const reach=length*along+drift()*fuzz
        const down=level+offset-fall*(1-along)**1.65+drift()*fuzz-.015*along**8
        const light=random(),edge=along**4
        const tint=light>.94?gold[index%4]:light>.87?'#bdedda':tone
        emit(Math.sin(angle)*reach+drift()*fuzz,down,Math.cos(angle)*reach,
          1.2+random()**3*3.1,tint,(.28+random()*.57+edge*.34)*(light>.94?1.65:1),0)
      }
    }
  }
  for(let index=0;index<(compact?6300:garland);index++) {
    const fraction=random()**.72
    const {phase,radius:base,down:level}=wire(fraction)
    const strand=index%5
    const fuzz=strand===0?.001:strand===1?.004:.025*random()**2+.005
    const angle=phase+drift()*fuzz*3
    const radius=base+drift()*fuzz+strand*.0012
    const down=level+drift()*fuzz+Math.sin(fraction*38+strand*.55)*.006
    emit(Math.sin(angle)*radius,down,Math.cos(angle)*radius,
      .9+random()**4*3.9,gold[index%4],.43+random()*.74,1,fraction)
  }
  for(let index=0;index<twinkles;index++) {
    const down=.08+random()**.7*.78
    const radius=(.025+down*.36)*(.68+random()**2*.66)
    const angle=random()*turn
    const flare=index%32===0
    emit(Math.sin(angle)*radius,down,Math.cos(angle)*radius,
      flare?3+random()*4.8:1+random()**4*3.3,gold[index%4],flare?1:.2+random()*.68,flare?2:0)
  }
  for(let index=0;index<(compact?1600:powder);index++) {
    const angle=random()*turn
    const radius=index%3===0?(.30+(index%2)*.082)+drift()*.004:random()**.62*.57
    emit(Math.sin(angle)*radius,.915+.122*Math.cos(angle)*radius+drift()*(index%3===0?.003:.014),Math.cos(angle)*radius,
      1.1+random()**3*2.7,index%3===0?'#ffc476':'#bcebdb',(.22+random()*.88)*(1-radius),3)
  }
}

export function printTree(canvas,state={},includeCharms=false,progressive=false) {
  const size=canvas.height=1100
  canvas.width=1100
  const brush=canvas.getContext('2d')
  brush.globalCompositeOperation='lighter'
  function shine(left,top,extent) {
    const fill=brush.createRadialGradient(left,top,0,left,top,extent)
    fill.addColorStop(0,'#fffed5');fill.addColorStop(.13,'#ffd89288');fill.addColorStop(.35,'#ffb54533');fill.addColorStop(1,'#ffa23d00')
    brush.fillStyle=fill;brush.fillRect(left-extent,top-extent,extent*2,extent*2)
  }
  function dab(horizontal,down,depth,width,tint,alpha,kind){
    const left=(.5+horizontal)*size,top=down*size
    brush.globalAlpha=Math.min(1,alpha*(depth<0?.3:1))
    const pine=state.theme==='pine',wine=state.theme==='wine'
    const leaf=kind===0&&!tint.startsWith('#ff')
    brush.fillStyle=leaf&&wine?'#e7a1a2':leaf&&pine?'#67dd8c':tint
    brush.beginPath();brush.arc(left,top,width*.58,0,turn);brush.fill()
    if(kind===2||kind===1&&width>4.4)shine(left,top,width*4.3)
  }
  if(progressive){
    // The 2D fallback paints each dab just once, even on a slow device.
    const strokes=Array.from({length:241},()=>[])
    scatterPoints((x,y,z,w,color,alpha,kind,f)=>{
      const at=kind===1?1-f:brushAt(y,Math.atan2(x,z))+.024+w*.005
      strokes[Math.min(240,Math.ceil(at*222))].push([x,y,z,w,color,alpha,kind])
    },true)
    let next=0
    return amount=>{
      if(amount<=0&&next){brush.clearRect(0,0,size,size);next=0}
      // Erase only the strokes the tip has just retraced on the way home.
      const end=Math.min(strokes.length,Math.ceil(amount*222))
      if(next>end){
        brush.globalCompositeOperation='destination-out'
        brush.globalAlpha=1
        brush.fillStyle='#000'
        while(next>end){
          for(const [x,y,,w] of strokes[--next]){
            brush.beginPath();brush.arc((.5+x)*size,y*size,w*.83+1,0,turn);brush.fill()
          }
        }
        brush.globalCompositeOperation='lighter'
      }
      while(next<end){
        for(const args of strokes[next++])dab(...args)
      }
    }
  }
  scatterPoints(dab)
  brush.globalAlpha=1
  shine(550,58,95)
  brush.globalCompositeOperation='source-over'
  if(includeCharms){
    // A front-facing arrangement for the still print, including back branches.
    ;(state.extra||[]).slice(0,8).forEach((key,i)=>{
      const {level,reach}=branchAnchors[i],x=550+(i%2?1:-1)*reach*(i%3===1?388:630),y=level*size,side=49
      brush.save();brush.translate(x,y);brush.rotate((i%3-1)*.08);brush.strokeStyle='#e6c792';brush.lineWidth=2;brush.beginPath();brush.moveTo(0,-30);brush.lineTo(0,-16);brush.stroke();brush.translate(-side/2,-side/2);brush.scale(side/100,side/100);paintJewel(brush,key);brush.restore()
    })
  }
  engrave(brush,state.crown,550,58,state.crown==='moon'?37:53,state.crown==='frost'?'#e5fcff':'#fff3bb',true)
  return canvas
}
