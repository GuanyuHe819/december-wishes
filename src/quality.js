const profiles=[
  {ratio:1.25,pixels:1350000,density:.46,lights:.45,idle:30,active:60,inference:120},
  {ratio:1.65,pixels:2250000,density:.66,lights:.68,idle:30,active:60,inference:90},
  {ratio:2.1,pixels:4250000,density:.84,lights:.86,idle:30,active:60,inference:68},
  {ratio:2.65,pixels:6600000,density:1,lights:1,idle:30,active:60,inference:60}
]

export function performanceBudget(){
  const memory=navigator.deviceMemory||6,threads=navigator.hardwareConcurrency||6
  const conserve=navigator.connection?.saveData||memory<=2||threads<=2
  const touch=matchMedia('(pointer: coarse)').matches
  const ceiling=conserve?1:3
  let level=conserve?0:memory<=4||threads<=4?1:threads>=8?3:2
  let recovery=12000
  let elapsed=0,frames=0,late=0,stable=0,nextChange=0,previous=0,lastTarget=0
  function reset(){
    elapsed=frames=late=previous=0
  }
  return {
    get level(){return level},
    get settings(){return profiles[level]},
    ratio(width,height,scale=1){
      const profile=profiles[level]
      const target=Math.min(profile.ratio,Math.max(.52,scale*Math.max(devicePixelRatio,level===3?1.25:1)))
      return Math.min(target,touch?2:Infinity,Math.sqrt(profile.pixels/(width*height)),4096/Math.max(width,height))
    },
    sample(now,target,lastCost){
      if(!target||now<nextChange){reset();return}
      if(target!==lastTarget){lastTarget=target;reset()}
      const gap=previous?now-previous:0
      previous=now
      if(!gap||gap>500)return
      const active=target>=60
      const frameBudget=active?23.5:1500/target+6
      elapsed+=gap;frames++
      if(gap>frameBudget||lastCost>(active?13:21))late++
      if(elapsed<(active?1250:2600))return
      if(late>frames*.16||elapsed/frames>frameBudget){
        if(level>0){level--;recovery=Math.min(96000,recovery*2);nextChange=now+2000}
        stable=0
      }else if(active){
        if(late<=frames*.035&&elapsed/frames<18.5)stable+=elapsed
        else stable=0
        if(stable>recovery&&level<ceiling){level++;stable=0;nextChange=now+3200}
      }
      reset()
    }
  }
}
