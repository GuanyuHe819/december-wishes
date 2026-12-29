// A unit-wide drawing shared by the 3D points, Studio stamp and card.
export const luminous=key=>key==='circlet'||key==='tiara'||key==='bird'
const tau=Math.PI*2
export function filigree(key,put){
  let seed=783
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  const pearl=key==='tiara'
  function dot([x,y,z],weight=1,accent=0,scatter=.004){
    const fog=rand()<.19
    const r=scatter*(fog?4:1)
    put(x+(rand()-.5)*r,y+(rand()-.5)*r,z+(rand()-.5)*r,
      weight*(fog?.58:.74+rand()*.59),accent,rand())
  }
  function thread(n,fn,weight=1,accent=0){
    for(let i=0;i<n;i++)dot(fn((i+rand()*.65)/n),weight,accent,.014)
  }
  function bead(position,w=1,accent=0){
    put(...position,3*w,accent,rand())
    for(let i=0;i<16;i++)dot(position,w*.78,accent,.032*w)
  }
  if(key==='bird'){
    // Swept wings curve away from the viewer. The long tail is split in two.
    function arc(a,b,c,w=1,ink=0){
      const n=Math.ceil(150*(Math.hypot(a[0]-b[0],a[1]-b[1])+Math.hypot(b[0]-c[0],b[1]-c[1])))
      thread(n,t=>a.map((v,i)=>v*(1-t)**2+2*b[i]*t*(1-t)+c[i]*t*t),w,ink)
    }
    const neck=[.235,.074,0],tip=[-.18,.41,.1],breast=[.40,.011,0],tail=[-.185,-.15,0]
    arc(neck,[.15,.33,.06],tip,1.28)
    arc(tip,[-.13,.15,.11],[.006,-.015,.1],1.07)
    arc([-.045,.094,-.03],[-.235,.265,-.16],[-.47,.22,-.23],1.1)
    arc([-.47,.22,-.23],[-.29,.023,-.09],[-.1,-.054,0],1.12)
    for(let i=0;i<4;i++){
      arc([-.16+.047*i,.36-.023*i,.099],[.019,.16+.01*i,.11],[.08+i*.034,-.045,.004],.77,1)
      arc([-.42+.065*i,.21,-.21],[-.24,.12,-.12],[-.1+i*.026,-.023,.01],.74,1)
    }
    arc(neck,[.323,.19,.014],[.407,.07,.014],1.18)
    arc([.407,.07,.014],[.45,.048,0],[.498,.03,0])
    arc([.498,.03,0],[.44,.025,0],breast)
    arc(breast,[.202,-.25,.03],tail,1.32)
    arc(tail,[-.38,-.26,0],[-.456,-.362,.05],1.23)
    arc([-.456,-.362,.05],[-.36,-.18,.04],[-.28,-.1,0])
    arc([-.28,-.1,0],[-.371,-.061,0],[-.49,-.066,-.04])
    arc([-.49,-.066,-.04],[-.35,.013,0],[-.1,-.054,0],1.07)
    for(let i=0;i<6;i++)arc([-.235,-.101,0],[.075,-.145+.027*i,.06],[.288,.004,.02],.78,i%2)
    bead([.35,.077,.018],.64)
    return
  }
  const point=(a,y,r=.395)=>[Math.sin(a)*r,y,Math.cos(a)*r]
  const count=pearl?8:6, step=tau/count
  // Two beaded rails, with air between them.
  for(const y of [-.307,-.244])thread(370,t=>point(t*tau,y),1.04)
  for(let i=0;i<48;i++)dot(point(tau*i/48,-.276),1.4,1,0)
  for(let j=0;j<count;j++){
    const a=j*step,high=j%2===0
    const top=pearl?(high?(j%4===0?.405:.24):.125):(high?.346:.187)
    const reach=pearl?.422:.473
    const base=pearl?-.244:-.225
    for(const side of [-1,1]){
      const edge=(t,inset=0)=>{
        const curve=pearl?Math.pow(1-t, .73)*(1+.54*t):(1-t)**1.63
        return point(a+side*step*.5*curve*(1-inset),base+t*(top-base-inset*.22),.395+(reach-.395)*t)
      }
      thread(96,t=>edge(t),1.04)
      thread(76,t=>edge(t,.24),.72,1)
      if(!pearl)thread(54,t=>point(a+side*step*.5*(1-t),-.24+.255*Math.sin(t*Math.PI/2),.396+.024*t),.79)
    }
    if(high||pearl){
      const h=high?.096:.048,y=high?-.056:-.115
      thread(high?69:36,t=>point(a+.111*(high?1:.66)*Math.sin(t*tau),y+h*Math.cos(t*tau),.42),.93,2)
      dot(point(a,y,.42),1.91,2,0)
    }
    bead(point(a,top+.015,reach),high?1.23:.88)
    if(high)dot(point(a,top+.078,reach),1.51,1,0)
  }
}

export function stamp(ctx,key){
  ctx.save()
  ctx.translate(50,50)
  ctx.rotate(-.035)
  const bird=key==='bird'
  filigree(key,(x,y,z,w,ink,seed)=>{
    if(!bird&&z<-.10)return
    ctx.fillStyle=ink===2?(key==='tiara'?'#9ce9da':'#ffc0ad'):ink?'#fff6dd':'#ffda8f'
    ctx.globalAlpha=Math.min(1,.46*w+.23*seed)
    ctx.beginPath();ctx.arc(x*90,(-y*(bird?1:.86)+z*.105)*90,w*.74,0,tau);ctx.fill()
  })
  ctx.restore()
}
