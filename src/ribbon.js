// The same curve drives the strand, the brush and the exported film.
const tau=2*Math.PI,turns=tau*4.55,start=turns-1.15
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>{const t=clamp(x);return t*t*(3-2*t)}
export const flightSeconds=4.8,landingEnd=.225,tip=.94
export function strand(f){
  return {phase:f*turns-1.15,radius:.014+f*.326,down:.055+f*.81}
}

// Pick the nearest pass of the spiral at this azimuth. Bake once per needle.
// Ground reflections follow the first turn even where the spiral has no lower pass.
export function brushAt(level,angle){
  const first=((start-angle)/tau%1+1)%1
  const pass=Math.max(0,Math.round((.865-level)*4.55/.81-first))
  return Math.min(1,(first+pass)/4.55)
}

export function trace(view,t,peak=.451){
  const u=clamp(t/landingEnd),landing=ease(u)
  const q=clamp((t-landingEnd)/(tip-landingEnd))
  const travel=q*(.31+q*(1.42-.73*q))
  const finish=ease((t-tip)/(1-tip))
  const f=1-travel
  const {phase,radius,down}=strand(f)
  const a=phase+view.angle
  const orbit=landing*(1-finish)
  // A cubic lead-in arrives tangent to the moving ribbon instead of stopping at its foot.
  const tangent=u*u*(u-1)*landingEnd*.31/(tip-landingEnd)
  const lift=u*(1-u)
  view.crownX=orbit*radius*Math.sin(a)-tangent*(radius*turns*Math.cos(a)+.326*Math.sin(a))
  view.crownZ=orbit*radius*Math.cos(a)+tangent*(radius*turns*Math.sin(a)-.326*Math.cos(a))
  view.crownY=orbit*(.5-down-.006*Math.sin(f*38))+finish*peak+tangent*(.81+.228*Math.cos(38))+.60*lift*lift
  view.crownScale=1+2.55*(1-landing)-.26*orbit+.14*Math.sin(Math.PI*finish)
  view.roll=(1-landing)*.11*Math.sin(view.time)+orbit*.16*Math.sin(a)
  view.progressAlongWire=travel+.16*finish
  // The seal dissolves into the brush light and reforms only at the tip.
  view.form=1-ease((t-.012)/.133)+ease((t-.926)/.074)
  view.entrance=t
  view.landing=landing
}

// Reverse the same paint parameter. A short ramp avoids snapping into reverse.
export function rewind(initial,phase){
  const ramp=.10
  const p=clamp(phase)
  const distance=p<ramp?p*p/(2*ramp):p-ramp/2
  return initial*(1-distance/(1-ramp/2))
}
