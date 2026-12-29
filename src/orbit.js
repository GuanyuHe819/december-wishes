import {trace,flightSeconds,landingEnd,rewind,brushAt} from './ribbon.js'
import {branchAnchors,branchScale,locketAnchors} from './branch-layout.js'
import {luminous} from './filigree.js'
import {engrave} from './motifs.js'
import {byId} from './ui.js'
import {performanceBudget} from './quality.js'
import {square} from './photos.js'
import {printTree} from './stardust.js'

const circle=Math.PI*2
const mix=(from,to,amount)=>from+(to-from)*amount
const bound=(value,low=0,high=1)=>Math.max(low,Math.min(high,value))
const smooth=value=>value*value*(3-2*value)

// A spiral through a volume. Adjacent prints in depth are far apart in height.
const bearing=index=>index*2.39996323+.55

function frontAt(poses,x,y){
  let front=-Infinity,hit=-1
  poses.forEach((p,i)=>{
    if(!p.selectable||p.depth<=front)return
    const dx=x-p.left,dy=y-p.top,c=Math.cos(p.roll),s=Math.sin(p.roll)
    if(Math.abs(dx*c-dy*s)<=p.width*.5*Math.abs(Math.cos(p.yaw))&&Math.abs(dx*s+dy*c)<=p.width*.5){
      hit=i;front=p.depth
    }
  })
  return hit
}

function poseAt(pose,index,total,view,highlight){
  const {width,angle,size,time,progress,entrance,eye,speed}=view
  const {level,angle:offset,reach}=locketAnchors[index]
  const phase=angle+offset
  const facing=Math.cos(phase)
  const slip=(index%4)*.038
  const flight=bound((progress-slip)/.886)
  const release=Math.sin(flight*Math.PI)
  const reveal=smooth(bound((flight-.25)/.50))
  const panoramic=total>6&&width>view.height*1.25&&view.height<540
  const layered=total>=7&&flight>0
  const rotation=angle+(layered?bearing(index):circle*index/total+(total===2?1.12:.22))
  const across=total===1?0:Math.sin(rotation),near=total===1?.15:Math.cos(rotation)
  const depth=mix(facing*reach,near*(layered?.88:.57),flight)+release*(.08+.12*Math.sin(index*5.3))
  const perspective=eye/(eye-depth)
  const crowded=total>4
  const frontWidth=bound((.038+level*.007)*size,total>8?15:19,44)/size
  const bob=Math.sin(time*.68+index*1.91)
  const arc=release*.055*Math.sin(index*3.8+phase)
  const swing=bound(speed*21,-.19,.19)
  let x,y,photoWidth
  if(layered){
    const height=1-2*index/(total-1)
    const span=Math.min(width/size,panoramic?2.48:1.86)
    const power=(near+1)*.5
    const breadth=Math.min(Math.min(span,.84)*(.082+.239*power**5),panoramic?.233:.248)
    photoWidth=breadth/perspective
    const radius=.375-.083*height*height
    x=span*(radius*across+.027*Math.sin(index*4.32))
    y=(panoramic?.068:.028)+height*(panoramic?.22:.286)*(.82+.23*near)
      +.061*across+.019*bob-.021*near
    // Keep the nearest print clear of the dock and the star, including its tilted corners.
    const half=breadth*.61
    y=bound(y,(view.middle-view.photoFloor+28)/size+half,view.crownY-23/size-half)
  }else{
    const radius=Math.min(width*(crowded?.34:.31)/size,.62)
    const rise=Math.min(.242+.038*bound((total-4)/4),.177+Math.max(0,size-200)*.00046)
    const maxWidth=total===1?Math.min(.40,width*.57/size):Math.min(.205,width*.308/size)
    const halfStep=Math.PI/total
    const chord=(side)=>Math.max(radius*Math.abs(Math.cos(side)),rise*Math.abs(Math.sin(side)))
    const gap=total>1?Math.min(chord(rotation+halfStep),chord(rotation-halfStep))*2*Math.sin(halfStep):1
    const span=total>1?Math.min(radius,rise)*2*Math.sin(halfStep):1
    const clearance=Math.min(gap*.84,(width*.48/size-Math.abs(across)*radius)*1.79)
    photoWidth=Math.min(maxWidth,span*.85,clearance*(1-.57*near/eye))
    x=across*radius
    y=.026-rise*near+(crowded?.004:.009)*bob
  }
  pose.across=mix(Math.sin(phase)*reach,x/perspective,flight)+arc
  pose.upward=mix(.5-level,y/perspective,flight)+release*.083
  pose.depth=depth
  pose.flight=flight
  pose.reveal=reveal
  const home=phase+swing
  const target=-Math.PI-across*.27
  if(!flight||flight===1||pose.turn==null)pose.turn=Math.round((home-target)/circle)
  pose.yaw=mix(home,target+circle*pose.turn,smooth(flight))
  pose.tilt=mix(-.08,-.07+.14*near,flight)
  pose.roll=mix(bob*.052+swing,Math.sin(index*4.12+4)*(layered?.177:.098)+bob*.03,flight)+release*.16
  pose.emphasis=highlight
  pose.scale=mix(frontWidth,photoWidth,flight)*(1+highlight*.09)*(1-.14*release)
  const sight=(eye*facing-reach)/Math.hypot(eye-facing*reach,Math.sin(phase)*reach)
  const cover=Math.max(0,-sight)*reach*2
  const transmission=Math.exp(-cover*(13+1.3/reach))
  pose.opacity=mix(transmission,1,smooth(bound(flight*1.95)))*smooth(bound((view.progressAlongWire-brushAt(level,offset)-.018-slip*.22)/.11))
  pose.selectable=pose.opacity>.32&&(flight>.42||sight>.09)
  pose.left=view.center+pose.across*size*perspective
  pose.top=view.middle-pose.upward*size*perspective
  pose.width=pose.scale*size*perspective
}

function positionButton(node,left,top,size,depth,visible){
  if(node.hidden===visible)node.hidden=!visible
  if(!visible)return
  const transform='translate3d('+left.toFixed(1)+'px,'+top.toFixed(1)+'px,0) translate(-50%,-50%) scale('+(size/44).toFixed(3)+')'
  if(node.lastTransform!==transform){node.style.transform=transform;node.lastTransform=transform}
  const order=20+Math.round(depth*12)
  if(node.order!==order){node.style.zIndex=order;node.order=order}
}

export function orbit(app,state,photos,focus,dialog) {
  const budget=performanceBudget()
  const canvas=byId('world'),anchor=app.querySelector('.fir')
  const checking=new URLSearchParams(location.search).has('check')
  let meter,lastReport=0,deadline=0,lastFps=0,lastTick=0
  const intervals=[],ticks=[]
  function report(now,fps,reason){
    if(!lastReport||now-lastReport>3000||lastFps!==fps){
      lastReport=now
      intervals.length=ticks.length=0
    }else intervals.push(now-previous)
    if(now-lastReport<1500&&meter.textContent&&lastFps===fps)return
    const rate=list=>list.length?Math.round(1000*list.length/list.reduce((a,b)=>a+b,0)):'…'
    const line=reason+' '+fps+' → '+rate(intervals)+' draws/s · Q'+budget.level+' · '+canvas.width+'×'+canvas.height
    intervals.sort((a,b)=>a-b)
    const stat=q=>intervals[Math.floor(intervals.length*q)]?.toFixed(1)??'–'
    const slow=Math.round(100*intervals.filter(dt=>dt>33.4).length/Math.max(1,intervals.length))
    meter.textContent=line+'\n'+(fps===60?'rAF '+rate(ticks)+' · ':'')+'p50/95 '+stat(.5)+'/'+stat(.95)+' ms · >33 '+slow+'%'+(state.inference?' · '+state.inference:'')
    lastReport=now
    intervals.length=ticks.length=0
  }
  if(checking){
    meter=document.createElement('div')
    meter.id='readout'
    app.append(meter)
  }
  const peak=byId('peak'),extras=byId('extras')
  const poses=photos.map(()=>({emphasis:0}))
  const view={width:0,height:0,size:1,center:0,middle:0,time:0,eye:2.95,poses,angle:0,progress:0,entrance:0,speed:0,scale:1}
  let render,animation,timer,dirty=true,disposed=false
  let cover,previous=0,lastCost=0,activeUntil=0
  // An allocated WebGL context isn't a visible tree yet. Resolve after either
  // renderer has painted a cover frame, including the no-WebGL path.
  let resolveFirstFrame
  const firstFrame=new Promise(resolve=>{resolveFirstFrame=resolve})
  // A stalled module request may never reject in a mobile webview.
  // Only start this deadline if the recipient is actually waiting.
  function waitForTree(){
    const deadline=setTimeout(()=>{if(resolveFirstFrame&&!render)fallback()},8000)
    return firstFrame.finally(()=>clearTimeout(deadline))
  }
  let angle=0,gestureTurn=0,velocity=0,zoom=1,targetZoom=1,spread=false
  let tracking=false,front=-1,queuedPinch=false
  let returning=null,preload
  let opening=0,expansion=0,hovered=-1,held=-1,dragStart,pinch,dragged=false
  const pointers=new Map()
  const buttons=photos.map((photo,index)=>{
    const node=document.createElement('button')
    node.type='button';node.className='pendant';node.hidden=true
    node.setAttribute('aria-label',photo.title||'Photo '+(index+1))
    node.onpointerenter=event=>{if(event.pointerType==='mouse'&&!event.buttons){hovered=index;wake(260)}}
    node.onpointerleave=()=>{if(hovered===index){hovered=-1;wake(260)}}
    node.onfocus=()=>{if(node.matches(':focus-visible')){held=index;wake(260)}}
    node.onblur=()=>{held=-1;wake(260)}
    node.onclick=event=>{
      if(event.detail&&dragged)return
      // The 44px hit areas may overlap on a short screen. Resolve a touch
      // to the nearest visible print, keeping keyboard activation exact.
      if(event.detail&&spread&&view.progress>.94&&photos.length>6){
        const hit=frontAt(poses,event.clientX,event.clientY)
        if(hit>=0)return focus(hit,buttons[hit])
        const visible=poses[index]
        let chosen=index,best=Math.hypot(visible.left-event.clientX,visible.top-event.clientY)
        poses.forEach((pose,i)=>{
          const distance=Math.hypot(pose.left-event.clientX,pose.top-event.clientY)
          if(pose.selectable&&distance<best){chosen=i;best=distance}
        })
        return focus(chosen,buttons[chosen])
      }
      focus(index,node)
    }
    byId('orbit').append(node)
    return node
  })

  async function stillLocket(index){
    const p=photos[index],stamp=document.createElement('canvas');stamp.width=stamp.height=96;stamp.className='fallback-seal'
    engrave(stamp.getContext('2d'),p.mark||'star',48,48,39,'#ffe0a6')
    const image=await square(p);buttons[index].replaceChildren(stamp,image)
  }
  let paintPaper
  function fallback(){
    if(state.fallback||disposed)return
    state.fallback=true;canvas.hidden=true;app.classList.add('fallback')
    render?.dispose();render=null
    const sign=document.createElement('canvas')
    sign.width=sign.height=400
    sign.className='cover-sign'
    anchor.append(document.createElement('canvas'),sign)
    buttons.forEach((_,index)=>stillLocket(index))
    wake(500)
  }
  function schedule(){
    if(disposed||document.hidden||animation||!view.scale)return
    animation=requestAnimationFrame(frame)
  }
  function wake(duration=320){
    activeUntil=Math.max(activeUntil,performance.now()+duration)
    clearTimeout(timer)
    schedule()
  }
  function measure(){
    const box=anchor.getBoundingClientRect()
    view.width=app.clientWidth;view.height=app.clientHeight
    const style=getComputedStyle(app)
    view.topInset=parseFloat(style.getPropertyValue('--safe-top'))||0
    view.bottomInset=parseFloat(style.getPropertyValue('--safe-bottom'))||0
    cover={size:box.height,center:box.left+box.width/2,middle:box.top+box.height/2}
    dirty=false
  }
  function updateView(delta,elapsed){
    const snap=state.reduced
    const approach=(from,to,rate)=>snap||Math.abs(from-to)<.00015?to:mix(from,to,1-Math.exp(-delta/rate))
    if(!pointers.size&&!dialog.open){
      if(!tracking&&spread&&expansion===1&&!state.fallback&&!snap&&!state.preview&&held<0&&hovered<0&&performance.now()>activeUntil+900)
        angle+=delta*.000092
      angle+=velocity*delta
      velocity*=Math.exp(-delta/225)
      if(Math.abs(velocity)<.000005)velocity=0
      const hand=approach(gestureTurn,0,58)
      angle+=gestureTurn-hand;gestureTurn=hand
    }
    const advance=(value,sign,duration)=>snap?Number(sign):bound(value+(sign?1:-1)*elapsed/duration)
    if(returning){
      returning.phase=snap?1:Math.min(1,returning.phase+elapsed/returning.duration)
      opening=rewind(returning.initial,returning.phase)
      if(returning.phase===1){
        returning=null
        app.classList.remove('returning')
        byId('open').focus({preventScroll:true})
      }
    }else opening=state.skipLaunch||spread?Number(state.open):advance(opening,state.open,flightSeconds*1000)
    if((state.open&&opening<1)!==view.rising){
      view.rising=state.open&&opening<1
      app.classList.toggle('rising',view.rising)
    }
    expansion=advance(expansion,spread,960)
    zoom=approach(zoom,targetZoom,100)
    const entrance=smooth(bound(opening/landingEnd))
    const {width,height}=view
    const wide=width>height&&height<540
    const middle=height/2-(wide?5:17)
    const floor=height-(wide?Math.max(90,view.bottomInset+80):height<=670?Math.max(120,view.bottomInset+98):Math.max(153,view.bottomInset+124))
    const usableHeight=wide?height*.76:Math.min(height*.755,height-160)
    const crownLimit=width<height?(middle-Math.max(height*.021,view.topInset)-79)/.451:height
    const panorama=wide&&width>height*1.25&&poses.length>6
    const orbitLimit=panorama?(floor-79)/.83:wide?height:(floor-middle-32)/(poses.length>4?.387:.36)
    const treeSize=Math.max(155,Math.min(Math.min(usableHeight,width*(1.22+.10*smooth(bound(opening/.63))),crownLimit*.94)*zoom,crownLimit))
    view.progress=smooth(expansion)
    const size=mix(treeSize,Math.max(155,Math.min(treeSize,orbitLimit)),view.progress)
    view.size=mix(cover.size,size,entrance)
    view.center=mix(cover.center,width/2,entrance)
    const lift=panorama?Math.max(0,middle+size*.335-floor+28):0
    view.middle=mix(cover.middle,middle-lift*view.progress,entrance)
    view.crownY=panorama?mix(.451,(view.middle-32)/view.size,view.progress):.451

    view.photoFloor=Math.min(floor,middle+size*.435)
    view.angle=mix(Math.sin(view.time*.19)*.20,angle,entrance)
    trace(view,opening,view.crownY)
    view.speed=velocity
    if(state.fallback){
      const paper=anchor.firstChild
      const motif=luminous(state.crown)&&view.form<.5?'star':state.crown
      const edition=state.theme
      if(paper.dataset.edition!==edition){
        paintPaper=printTree(paper,state,false,true);paper.dataset.edition=edition
      }
      if(anchor.lastChild.dataset.motif!==motif){
        anchor.lastChild.dataset.motif=motif
        const icon=anchor.lastChild.getContext('2d')
        icon.clearRect(0,0,400,400)
        engrave(icon,motif,200,200,130,'#ffe2a2',true)
      }
      const ratio=view.size/cover.size
      paper.style.transform='translate('+(view.center-cover.center)+'px,'+(view.middle-cover.middle)+'px) scale('+ratio+')'
      paper.style.opacity=1-.94*view.progress
      paintPaper(view.progressAlongWire)
      anchor.lastChild.style.opacity=1-.94*view.progress
      anchor.lastChild.style.transform='translate(-50%,-50%) translate('+(view.center-cover.center+view.crownX*view.size)+'px,'+(view.middle-cover.middle-view.size*view.crownY)+'px) scale('+(view.crownScale/3.55)+') rotate('+view.roll+'rad)'
    }
    if(!state.open&&!entrance&&!returning)return
    // Gesture selection follows the same depth used by the renderer. It is
    // independent of the camera crop and of where the fingers meet on screen.
    let target=-1
    for(let index=0;index<poses.length;index++){
      const pose=poses[index],button=buttons[index]
      const emphasis=approach(pose.emphasis,Number(index===hovered||index===held),65)
      poseAt(pose,index,poses.length,view,emphasis)
      if(tracking&&spread&&expansion===1&&pose.selectable&&
        (target<0||pose.depth>poses[target].depth))target=index
      const visible=pose.selectable
      positionButton(button,pose.left,pose.top,Math.max(pose.width,44),pose.depth,visible)
      if(state.fallback&&visible){
        button.style.opacity=pose.opacity
        button.style.setProperty('--reveal',pose.reveal)
        button.style.setProperty('--diameter',Math.min(44,pose.width)+'px')
      }
    }
    if(front!==target){
      if(front>=0){
        poses[front].aimed=false
        buttons[front].removeAttribute('data-aimed')
      }
      front=target
      if(front>=0){
        poses[front].aimed=true
        buttons[front].setAttribute('data-aimed','')
      }
    }
    if(queuedPinch&&front>=0){
      queuedPinch=false
      if(!dialog.open&&!pointers.size)focus(front,buttons[front])
    }
    for(let index=0;state.fallback&&index<extras.children.length;index++){
      const {level,reach,angle:offset}=branchAnchors[index],phase=view.angle+offset
      const depth=Math.cos(phase)*reach
      const factor=view.size*view.eye/(view.eye-depth)
      positionButton(extras.children[index],view.center+Math.sin(phase)*factor*reach,view.middle-(.5-level)*factor,factor*branchScale(!!extras.children[index].firstElementChild?.matches('canvas')),depth,depth>0&&view.progress<.6&&view.progressAlongWire>brushAt(level,offset)+.06)
    }
    const apex='translate3d('+(view.center+view.size*view.crownX).toFixed(1)+'px,'+(view.middle-view.size*view.crownY).toFixed(1)+'px,0) translate(-50%,-50%)'
    if(peak.lastTransform!==apex){peak.style.transform=apex;peak.lastTransform=apex}
  }
  function frame(now){
    animation=0
    if(document.hidden||disposed||!view.scale)return
    const busy=now<activeUntil||pointers.size>0||Math.abs(velocity)>.00001||Math.abs(gestureTurn)>.001||opening!==Number(state.open)||expansion!==Number(spread)
    const gap=previous?now-previous:17
    const resting=!busy&&now-activeUntil>90000
    const fps=dialog.open?8:resting?budget.settings.idle:budget.settings.active
    if(meter&&render&&lastTick&&lastFps===fps)ticks.push(now-lastTick)
    lastTick=now
    // Phase lock to the target, allowing fractional refresh ratios and early vsync.
    const period=1000/fps
    if(lastFps!==fps||dirty||!previous||now-deadline>period)deadline=now
    if(now<deadline-1.25){schedule();return}
    deadline+=period
    const start=performance.now()
    if(dirty)measure()
    if(!view.width||!view.height){dirty=true;timer=setTimeout(schedule,220);return}
    budget.sample(now,dialog.open||!render||resolveFirstFrame?0:fps,lastCost)
    if(meter&&render)report(now,fps,dialog.open?"Read":resting?"Rest":busy?"Move":"View")
    lastFps=fps
    previous=now
    const delta=Math.min(52,gap)
    if(!state.reduced)view.time+=Math.min(gap,120)/1000
    updateView(delta,Math.min(160,gap))
    if(render){
      try{
        render.draw(view,state,budget)
      }catch{
        fallback()
        return
      }
      if(resolveFirstFrame)app.classList.add('planted')
    }
    if(resolveFirstFrame&&(render||state.fallback)){
      resolveFirstFrame()
      resolveFirstFrame=null
    }
    if(meter&&state.fallback)meter.textContent='Canvas fallback'
    else if(meter&&!busy&&state.reduced)meter.textContent='Motion paused · Q'+budget.level
    lastCost=performance.now()-start
    if(!busy&&(state.reduced||state.fallback))return
    if(fps<=30)timer=setTimeout(schedule,Math.max(0,1000/fps-14))
    else schedule()
  }
  function nearest(horizontal,vertical){
    let best=Infinity,index=-1
    poses.forEach((pose,slot)=>{
      if(!pose.selectable)return
      const distance=Math.hypot(pose.left/view.width-horizontal,pose.top/view.height-vertical)
      if(distance<best){best=distance;index=slot}
    })
    return Number.isFinite(best)?index:-1
  }
  const separation=()=>{
    const [first,second]=pointers.values()
    return Math.max(1,Math.hypot(first.x-second.x,first.y-second.y))
  }
  function startDrag(event){
    if(!state.open||dialog.open||event.button!==0||event.target.closest('button:not(.pendant),nav,dialog,aside,#player'))return
    // Only a deliberate drag skips the brush stroke.
    queuedPinch=false
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY})
    if(pointers.size===1){
      dragStart={x:event.clientX,y:event.clientY,time:performance.now(),angle}
      dragged=false;velocity=gestureTurn=0
    }else if(pointers.size===2){
      pinch={distance:separation(),zoom:targetZoom}
      dragged=true;velocity=0
    }
    event.target.setPointerCapture(event.pointerId)
    wake()
  }
  app.onpointerdown=startDrag
  app.onpointermove=event=>{
    if(!pointers.has(event.pointerId))return
    const pointer=pointers.get(event.pointerId),now=performance.now()
    const movement=event.clientX-pointer.x
    pointer.x=event.clientX;pointer.y=event.clientY
    if(pointers.size>1){
      opening=1
      targetZoom=bound(pinch.zoom*separation()/pinch.distance,.79,1.17)
    }else if(dragStart){
      const travel=event.clientX-dragStart.x
      if(Math.abs(travel)>5||Math.abs(event.clientY-dragStart.y)>6)dragged=true
      if(!dragged)return
      opening=1
      const rate=circle/bound(view.width*.89,450,1020)
      angle=dragStart.angle+travel*rate
      velocity=state.reduced?0:bound(movement*rate/Math.max(8,now-dragStart.time),-.006,.006)
      dragStart.time=now;hovered=-1
    }
    wake()
  }
  app.onpointerup=app.onpointercancel=app.onlostpointercapture=event=>{
    if(!pointers.delete(event.pointerId))return
    if(pointers.size===1){
      const point=pointers.values().next().value
      dragStart={...point,time:performance.now(),angle}
    }else if(!pointers.size){
      if(!dragStart||performance.now()-dragStart.time>100)velocity=0
      dragStart=pinch=null
    }
    wake()
  }
  app.onwheel=event=>{
    if(!state.open||dialog.open||event.target.closest('#player'))return
    targetZoom=bound(targetZoom-event.deltaY*.00065,.79,1.17);wake(580)
  }
  function resize(){dirty=true;wake()}
  new ResizeObserver(resize).observe(app)
  window.addEventListener('resize',resize)
  function pause(){
    lastTick=lastReport=0
    pointers.clear();velocity=gestureTurn=previous=0
    cancelAnimationFrame(animation);animation=0;clearTimeout(timer)
  }
  // A recipient may change this in system settings while reading the gift.
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  function syncMotion(){
    if(disposed||state.reduced===motion.matches)return
    state.reduced=motion.matches
    velocity=gestureTurn=0
    if(state.reduced){
      // Stop any in-flight entrance or photo transition; keep the dialog and focus intact.
      for(const node of [dialog,dialog.querySelector('.picture')]){
        for(const effect of node?.getAnimations?.()||[])effect.cancel()
      }
    }
    previous=lastReport=activeUntil=0;dirty=true
    wake(0)
  }
  function resume(){syncMotion();resize()}
  motion.addEventListener('change',syncMotion)
  document.addEventListener('visibilitychange',()=>document.hidden?pause():resume())
  window.addEventListener('pagehide',event=>{
    pause()
    if(!event.persisted){disposed=true;motion.removeEventListener('change',syncMotion);render?.dispose()}
  })
  window.addEventListener('pageshow',resume)
  dialog.addEventListener('close',()=>wake())
  anchor.onclick=()=>byId('open').click()
  canvas.addEventListener('webglcontextlost',fallback)
  const tree=import('./tree.js')
  const coverPaint=new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))
  Promise.all([tree,coverPaint]).then(([{plant}])=>{
    if(disposed||state.fallback)return
    render=plant(canvas,photos,wake)
    if(spread||state.open)render.prepare()
    wake(440)
  }).catch(fallback)
  wake()
  return {
    wake,
    waitForTree,
    get ready(){return !resolveFirstFrame},
    report:checking?value=>{state.inference=value}:null,
    bless(){state.wishAt=view.time;wake(1650)},
    fitPreview(factor){
      view.scale=bound(factor)
      if(!factor)pause()
      else resize()
    },
    spread(value){if(!value)queuedPinch=false;spread=value;if(value)render?.prepare();wake(1150)},
    async arrange(index){
      angle=photos.length>=7?-bearing(index):
        -circle*index/photos.length-(photos.length===2?.94:0)
      velocity=gestureTurn=0
      if(state.fallback)await stillLocket(index)
      else await render?.refresh(index)
      wake(600)
    },
    enter(){
      clearTimeout(preload)
      returning=null;app.classList.remove('returning')
      view.rising=null;angle=0;wake(flightSeconds*1000)
      // Closed lockets display enamel. Defer the photo queue until the camera settles.
      preload=setTimeout(()=>{if(state.open&&!disposed)render?.prepare()},flightSeconds*1000+1080)
    },
    leave(){
      clearTimeout(preload)
      pointers.clear();dragged=false;zoom=targetZoom=1;velocity=gestureTurn=0
      angle%=circle
      if(Math.abs(angle)>Math.PI)angle-=Math.sign(angle)*circle
      if(!state.reduced&&opening>0){
        const duration=3450*opening+270*Math.sqrt(opening)
        returning={phase:-expansion*680/duration,initial:opening,duration}
        app.classList.add('returning')
      }else byId('open').focus({preventScroll:true})
      wake(1850)
    },
    hang(index){angle=-branchAnchors[index].angle;velocity=0;wake()},
    key(direction){angle+=direction*.36;wake()},
    rotate(delta){if(!dialog.open&&!pointers.size){gestureTurn+=delta;wake(350)}},
    busy:()=>pointers.size>0,
    suspended:()=>dialog.open&&!dialog.classList.contains('photo'),
    interval:()=>budget.settings.inference,
    tracking(active){
      tracking=active;queuedPinch=false;gestureTurn=velocity=0;wake()
    },
    lock(){
      gestureTurn=velocity=0
      return front
    },
    pinch(horizontal,vertical,locked){
      if(!tracking||dialog.open||pointers.size)return
      if(spread&&front<0){queuedPinch=true;wake(1100);return}
      const index=spread?(locked>=0?locked:front):nearest(horizontal,vertical)
      if(index>=0)focus(index,buttons[index])
    },
    origin:index=>buttons[index]
  }
}
