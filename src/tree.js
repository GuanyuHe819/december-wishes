import * as THREE from 'three'
import {baubleAnchors} from './branch-layout.js'
import {brushAt,landingEnd} from './ribbon.js'
import {seeded,scatterPoints,pointCount} from './stardust.js'
import {lockets,keepsakes} from './lockets.js'
import {atmosphere} from './snow.js'

const motes=3600
function particleTree(){
  const stride=14,storage=new Float32Array((pointCount+motes)*stride),random=seeded()
  const pointsData=storage.subarray(motes*stride)
  const palette=new Map()
  let count=0
  scatterPoints((across,down,depth,width,tint,alpha,kind,fraction=0)=>{
    const offset=Math.floor(random()*(count+1))*stride
    pointsData.copyWithin(count*stride,offset,offset+stride)
    count++
    const angle=random()*Math.PI*2,reach=.024+random()**.72*.531
    if(!palette.has(tint))palette.set(tint,new THREE.Color(tint).convertLinearToSRGB())
    const color=palette.get(tint)
    pointsData[offset]=across;pointsData[offset+1]=.5-down;pointsData[offset+2]=depth
    pointsData[offset+3]=Math.sin(angle)*reach;pointsData[offset+4]=(random()-.5)*1.03*Math.sqrt(1.-reach*reach*2.45);pointsData[offset+5]=Math.cos(angle)*reach
    pointsData[offset+6]=color.r;pointsData[offset+7]=color.g;pointsData[offset+8]=color.b
    pointsData[offset+9]=width;pointsData[offset+10]=alpha;pointsData[offset+11]=kind;pointsData[offset+12]=random();pointsData[offset+13]=kind===1?1-fraction:brushAt(down,Math.atan2(across,depth))
  })
  const geometry=new THREE.BufferGeometry()
  // A separate range lets the halo travel with the tip as the first lights appear.
  // Reuse the seeded attributes and the same draw call, culling the motes at rest.
  storage.set(pointsData.subarray(0,motes*stride))
  const buffer=new THREE.InterleavedBuffer(storage,stride)
  for(const [name,offset,size] of [['position',0,3],['destination',3,3],['tint',6,3],['effect',9,4],['fraction',13,1]])geometry.setAttribute(name,new THREE.InterleavedBufferAttribute(buffer,size,offset))
  const uniforms={brushTip:{value:new THREE.Vector4()},wire:{value:0},entrance:{value:0},time:{value:0},spread:{value:0},unit:{value:1},ratio:{value:1},detail:{value:1},eye:{value:0},palette:{value:0}}
  const material=new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,premultipliedAlpha:true,
    vertexShader:`attribute vec3 destination,tint;
      attribute vec4 effect;
      attribute float fraction;
      uniform float wire;
      uniform vec4 brushTip;
      uniform float entrance,time,spread,unit,ratio,detail,eye,palette;
      varying vec3 tone;
      varying vec4 shape;
      void main(){
        float seed=effect.w;
        bool band=effect.z==1.;
        float along=fraction;
        float passed=wire-along;
        float stage=band?smoothstep(0.,.007,passed):smoothstep(.002,.072+seed*.058,passed);
        bool mote=gl_VertexID<${motes};
        if(mote)stage=0.;
        if(mote ? entrance>=1. : stage<.001){
          gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;
        }
        float move=smoothstep(seed*.22,.70+seed*.30,spread);
        vec3 point=mix(position,destination,move);
        float wave=sin(time*.79+seed*330.);
        point.y+=wave*(.0008+move*.037);
        point.x+=sin(move*3.14159)*cos(25.*seed+move*4.)*.16;
        float lift=1.-smoothstep(.012,.109,passed);
        if(mote){
          float turn=seed*18.84956+time*.23+entrance*5.8;
          float r=.162+.097*seed+.014*destination.y+.019*wave;
          point=vec3(cos(turn)*r,sin(turn)*r*.61+destination.z*.09,sin(turn)*r)*brushTip.w;
        }else if(!band && stage<1.){
          // Paint out from the exact place on the wire, then settle onto the branch.
          float f=1.-along;
          vec2 root=position.xz*((.014+.326*f)/max(.0001,length(position.xz)));
          vec3 ink=vec3(root.x,.445-.81*f-.006*sin(f*38.),root.y);
          point=mix(ink,point,sqrt(stage));
        }
        vec4 camera=modelViewMatrix*vec4(point,1.);
        // The light strand rotates in model space. Its tip is already in world space.
        if(mote)camera.xyz+=brushTip.xyz;
        // A gold current between the prints. Depth testing keeps the nearest faces clean.
        camera.z-=.085*move;
        float ribbon=sin(11.*point.y+time*.35+seed*.55);
        camera.x+=move*(.047*ribbon+.019*wave);
        camera.y+=move*(.029+.045*sin(point.x*7.+time*.24));

        float depth=camera.z+eye;
        float front=smoothstep(-.15,.20,depth);
        bool floorDust=effect.z>2.5;
        bool garland=effect.z==1.;
        if(floorDust && !mote){
          camera.y=mix((camera.y+.122*(position.z-depth))*(-camera.z/eye),camera.y,move);
          front=.68;
        }
        gl_Position=projectionMatrix*camera;
        float blink=.5+.5*sin(time*(1.25+seed)+seed*231.);
        float twinkle=blink*blink*blink*blink*blink*blink;
        float spark=effect.z==2.?1.:0.;
        float halo=spark+(garland?.65:.42)*step(3.6,effect.x);
        float emphasis=garland?1.04:1.02;
        float strength=effect.y*(.74+twinkle*.94)*(.24+.81*front);
        if(garland)strength*=.64+.44*front;
        if(floorDust)strength*=.82+.26*sin(42.*length(position.xz)-time*1.1);
        // A single glint follows the gilded strand from the crown towards the ground.
        if(garland)strength*=1.+.75*(1.-smoothstep(0.,.055,abs(.5-position.y-(fract(time*.095)*1.25-.15))));
        float scatterLight=effect.y*(.72+.59*twinkle+.35*spark)*(.74+.26*front);
        float brightness=mix(strength*emphasis,scatterLight,move);
        vec3 pigment=tint;
        if(tint.g>tint.r){
          if(palette>1.5)pigment=vec3(tint.g,tint.r*.75+.12,tint.b*.79);
          else if(palette>.5)pigment*=vec3(.89,1.08,.70);
        }
        vec3 pearl=mix(vec3(1.,.64,.27),vec3(1.,.94,.77),seed);
        pigment=mix(pigment,pearl,move*(.76+.19*wave));
        tone=pigment*brightness*(1.+.52*sin(3.14159*move)+lift*.68);
        tone=mix(vec3(1.,.76,.43)*(.17+.74*twinkle)*(.3+.7*front)*effect.y,tone,stage);
        if(mote)tone*=pow(brushTip.w,1.28)*(1.-smoothstep(.90,1.,entrance));
        else tone*=stage*(band?1.+lift*1.45:1.);
        spark*=stage;
        float scale=mix(mix(.76,1.12,front),.80+.34*front,move);
        float core=(.26+effect.x*.49)*unit*scale*(1.+.09*twinkle);
        core=max(.82,core*ratio*(.62+.38*stage));
        float glow=halo*mix(.78,1.,detail)*(1.-.54*move);
        float diameter=ceil(core*(1.8+glow*5.)+2.);
        if(spark>.5)diameter=ceil((49.+17.*twinkle)*unit*ratio*(.54+.56*twinkle)*detail);
        gl_PointSize=diameter;
        shape=vec4(diameter,core*.5,glow,spark);
      }`,
    fragmentShader:`varying vec3 tone;
      varying vec4 shape;
      void main(){
        vec2 delta=abs(gl_PointCoord-.5)*shape.x;
        float radius=length(delta);
        float edge=shape.y;
        float light=1.-smoothstep(edge-.55,edge+.55,radius);
        float glow=max(0.,1.-radius*2./shape.x);
        light+=.12*glow*glow;
        if(shape.z>0.)light+=.38*shape.z*glow*glow*glow;
        if(shape.w>.5){
          float rays=exp(-min(delta.x,delta.y)*1.7/max(.7,edge*.5))*glow*glow;
          light+=rays*1.6+.84*exp(-radius/max(edge*1.9,1.));
        }
        vec3 colour=tone*light;
        gl_FragColor=vec4(colour,max(colour.r,max(colour.g,colour.b)));
      }`
  })
  const points=new THREE.Points(geometry,material)
  points.frustumCulled=false;points.renderOrder=2
  return points
}

function baubles(scene) {
  const dummy=new THREE.Object3D(),total=baubleAnchors.length
  const balls=new THREE.InstancedMesh(new THREE.SphereGeometry(1,20,14),new THREE.MeshStandardMaterial({metalness:.4,roughness:.23}),total)
  const caps=new THREE.InstancedMesh(new THREE.CylinderGeometry(.23,.32,.35,10),new THREE.MeshStandardMaterial({color:0xecca83,metalness:.36,roughness:.39}),total)
  balls.frustumCulled=caps.frustumCulled=false
  for(let index=0;index<total;index++) {
    balls.setColorAt(index,new THREE.Color([0xaf1122,0xffbb57,0xecc188,0xa3101e][index%4]))
  }
  scene.add(balls,caps)
  return (angle,progress,entrance)=>{
    baubleAnchors.forEach(({reach,level,angle:azimuth,size:scale,flight},index)=>{
      const start=brushAt(level,azimuth)
      scale*=THREE.MathUtils.smoothstep(entrance,start+.023,start+.127)
      const distance=reach+progress*(.16+flight*.47),facing=Math.cos(azimuth+angle)
      dummy.position.set(Math.sin(azimuth+angle)*distance,.5-level+progress*(flight-.5)*.53,facing*distance-1.58*progress)
      dummy.scale.setScalar(scale*Math.min(1,Math.max(.001,facing*3+.38)+progress))
      dummy.updateMatrix();balls.setMatrixAt(index,dummy.matrix)
      dummy.position.y+=scale;dummy.updateMatrix();caps.setMatrixAt(index,dummy.matrix)
    })
    balls.instanceMatrix.needsUpdate=caps.instanceMatrix.needsUpdate=true
  }
}

export function plant(canvas,photos,invalidate) {
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:false,powerPreference:'default'})
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera()
  const lights=particleTree(),uniforms=lights.material.uniforms
  const count=lights.geometry.attributes.position.count-motes
  const key=new THREE.DirectionalLight(0xffefcd,4),rim=new THREE.DirectionalLight(0xffcb7d,2.6)
  key.position.set(-3,4,4);rim.position.set(4,1,-2)
  scene.add(lights,key,rim,new THREE.HemisphereLight(0xffedcf,0x714026,1.7))
  const air=atmosphere(scene),ornaments=baubles(scene),memories=lockets(scene,photos,invalidate)
  const gifts=keepsakes(scene)
  let previousWidth,previousHeight,previousRatio,oldAngle,oldProgress,oldEntrance
  function draw(view,state,budget) {
    const {width,height,size,center,middle,eye,angle,progress,time,poses}=view
    const ratio=budget.ratio(width,height,view.scale)
    if(width!==previousWidth||height!==previousHeight||previousRatio!==ratio){
      renderer.setDrawingBufferSize(width,height,ratio)
      previousWidth=width;previousHeight=height;previousRatio=ratio
    }
    if(canvas.dataset.quality!==String(budget.level))canvas.dataset.quality=String(budget.level)
    camera.position.z=eye
    const near=.1,step=near/(size*eye)
    camera.projectionMatrix.makePerspective(-center*step,(width-center)*step,middle*step,(middle-height)*step,near,9)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    uniforms.entrance.value=view.entrance
    uniforms.wire.value=view.progressAlongWire
    uniforms.brushTip.value.set(view.crownX,view.crownY,view.crownZ,view.crownScale/3.55)
    uniforms.time.value=time;uniforms.spread.value=progress
    uniforms.palette.value=state.theme==='wine'?2:state.theme==='pine'?1:0
    uniforms.ratio.value=ratio;uniforms.eye.value=eye
    const density=budget.settings.density
    const physical=size*Math.min(1.5,ratio)
    const sampling=Math.min(density,Math.max(.47,physical/760))
    const limit=Math.round(count*sampling)
    lights.geometry.setDrawRange(0,view.entrance<landingEnd?motes:motes+limit)
    uniforms.unit.value=Math.min(1.38,Math.max(.52,Math.pow(size/755,.69)))*Math.pow(1/sampling,.21)
    uniforms.detail.value=budget.settings.lights
    lights.rotation.y=angle
    if(angle!==oldAngle||progress!==oldProgress||oldEntrance!==view.progressAlongWire){
      ornaments(angle,progress,view.progressAlongWire)
      oldEntrance=view.progressAlongWire
      oldAngle=angle;oldProgress=progress
    }
    memories.draw(poses,view.entrance>.01)
    gifts(view,state.extra)
    air(view,state,ratio,budget.settings.lights)
    renderer.render(scene,camera)
  }
  function dispose(){
    memories.stop()
    const resources=new Set()
    scene.traverse(object=>{
      if(object.material?.uniforms)for(const uniform of Object.values(object.material.uniforms)){
        if(uniform.value?.isTexture)resources.add(uniform.value)
      }
      if(object.material)for(const material of [object.material].flat()){resources.add(material);if(material.map)resources.add(material.map)}
      if(object.geometry)resources.add(object.geometry)
      if(object.isInstancedMesh)resources.add(object)
    })
    resources.forEach(resource=>resource.dispose())
    renderer.dispose()
  }
  return {draw,dispose,prepare:memories.prepare,refresh:memories.refresh}
}
