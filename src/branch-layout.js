// World-space sockets. All three objects use these anchors before the same
// global Y turn, so the clearance does not depend on the viewer's side.
export function seeded() {
  let seed=20261225
  return ()=>{seed=seed*16807%2147483647;return seed/2147483647}
}
const lockets=[
  [.294,-.65],[.407,.78],[.548,-.92],[.735,.53],
  [.363,2.21],[.527,-2.76],[.68,2.63],[.792,-1.88],
  [.23,-2.63],[.532,1.68],[.717,-.42],[.433,-1.46]
]
export const locketAnchors=lockets.map(([level,angle])=>({level,angle,reach:level*.354+.012}))
const random=seeded()
export const baubleAnchors=Array.from({length:36},(_,index)=>{
  const level=.13+.69*Math.sqrt((index+.35)/36)
  const offset=index===2?1.21:index===29?-.51:0
  return {level,angle:index*2.4+offset,size:.0045+random()*.0083,reach:level*.338,flight:random()}
})
// Reserve jewelry gaps in the boughs, not sitting on top of existing balls.
// Tested before/after projection at 360 orientations (see regression).
export const branchAnchors=[
  [.171,-.68,.07227],[.27,1.295,.10890],[.36,4.63,.14652],[.446,5.84,.17402],
  [.528,9.005,.20436],[.619,10.98,.23803],[.734,13.72,.28058],[.806,17.65,.30722]
].map(([level,angle,reach])=>({level,angle,reach}))

export const branchScale=(enamel)=>enamel?.052:.036

