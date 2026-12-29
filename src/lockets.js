import * as THREE from 'three'
import {brushAt} from './ribbon.js'
import {square} from './photos.js'
import {engrave} from './motifs.js'

import {branchAnchors,branchScale} from './branch-layout.js'
import {jewels} from './jewels.js'
import {jewelry} from './jewel-mesh.js'

export function keepsakes(scene){
  const enamelPiece=jewelry(scene)
  const cache=new Map(),ornaments=[]
  const gold=new THREE.MeshStandardMaterial({color:0xefbd62,metalness:.48,roughness:.24})
  const colors={Heart:0xbd152b,Gem:0x159f98,Star:0xffc053,Snowflake:0xbfeaff}
  function shape(name){
    if(Object.hasOwn(jewels,name))return enamelPiece(name,true)
    if(cache.has(name))return cache.get(name)
    const outline=new THREE.Shape()
    if(name==='Heart'){
      outline.moveTo(0,7)
      outline.bezierCurveTo(-18,-2,-6,-15,0,-7)
      outline.bezierCurveTo(6,-15,18,-2,0,7)
    }else if(name==='Gem'){
      outline.moveTo(-9,-3)
      for(const point of [[-5,-8],[5,-8],[9,-3],[0,9]])outline.lineTo(...point)
    }else{
      const tips=name==='Star'?5:6
      for(let step=0;step<tips*2;step++){
        const radius=step%2?4.35:10,angle=step*Math.PI/tips
        outline[step?'lineTo':'moveTo'](Math.sin(angle)*radius,-Math.cos(angle)*radius)
      }
    }
    outline.closePath()
    const body=new THREE.ExtrudeGeometry(outline,{depth:2,bevelThickness:1.1,bevelSize:.8,bevelSegments:2})
    body.rotateX(Math.PI);body.center();body.scale(.05,.05,.05)
    const face=new THREE.MeshStandardMaterial({color:colors[name],roughness:.23,metalness:.25})
    const design=new THREE.Mesh(body,[face,gold])
    design.visible=false;scene.add(design)
    cache.set(name,design)
    return design
  }
  return (view,names)=>{
    for(let index=0;index<Math.max(names.length,ornaments.length);index++){
      const name=names[index]
      let mesh=ornaments[index]
      if(!name){if(mesh)mesh.visible=false;continue}
      if(!mesh||mesh.name!==name){
        const design=shape(name)
        if(mesh)scene.remove(mesh)
        mesh=design.clone(true);mesh.name=name
        scene.add(mesh);ornaments[index]=mesh
      }
      const spot=branchAnchors[index],phase=view.angle+spot.angle,level=spot.level,distance=spot.reach
      const visible=THREE.MathUtils.smoothstep(Math.cos(phase),-.28,.16)
      const start=brushAt(level,spot.angle)
      const scale=branchScale(Object.hasOwn(jewels,name))*visible*THREE.MathUtils.smoothstep(view.progressAlongWire,start+.02,start+.14)*(1-view.progress)**2
      mesh.visible=scale>.0004
      mesh.scale.setScalar(scale)
      mesh.position.set(Math.sin(phase)*distance,.5-level,Math.cos(phase)*distance)
      mesh.rotation.set(.06,phase,.09*Math.sin(view.time+index),'YXZ')
    }
  }
}

function enamel(index,mark){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const pen=canvas.getContext('2d')
  pen.translate(128,128)
  const colors=[['#247471','#09302f'],['#b3454b','#521322'],['#455974','#142435'],['#307758','#0b3528']][index%4]
  const glass=pen.createRadialGradient(-48,-68,2,-24,-36,188)
  glass.addColorStop(0,colors[0]);glass.addColorStop(.56,colors[1]);glass.addColorStop(1,'#090f15')
  pen.fillStyle=glass;pen.fillRect(-128,-128,256,256)
  const metal=pen.createLinearGradient(-74,-112,48,108)
  for(const [offset,color] of [[0,'#f6cd83'],[.32,'#fff7d1'],[.53,'#eeb865'],[.8,'#fff5cb'],[1,'#b47c43']])metal.addColorStop(offset,color)
  pen.strokeStyle=metal;pen.fillStyle=metal
  for(const radius of [106,121]){
    pen.lineWidth=radius===106?3:7
    pen.beginPath();pen.arc(0,0,radius,0,Math.PI*2);pen.stroke()
  }
  for(let bead=0;bead<36;bead++){
    pen.rotate(Math.PI/18)
    pen.beginPath();pen.arc(0,-92,bead%3===0?3.6:1.3,0,Math.PI*2);pen.fill()
  }
  engrave(pen,mark,0,0,80,metal)
  return new THREE.CanvasTexture(canvas)
}

function bodyGeometry(){
  const start=[],finish=[],detail=[],faces=[],steps=12,ringSize=4*(steps+1)
  const profile=[
    [0,0,.056,1,1],[.414,.466,.056,1,1],[.414,.466,.056,0,.36],
    [.424,.472,.074,0,1],[.446,.48,.081,0,.83],[.456,.484,.074,0,.44],
    [.482,.496,.077,0,1],[.5,.5,.043,0,.64],[.5,.5,-.036,0,.38],
    [.483,.494,-.065,0,1],[.438,.478,-.065,0,.75],[.422,.469,-.054,0,.4],
    [.422,.469,-.054,-1,1],[0,0,-.054,-1,1]
  ]
  for(const [level,[radius,half,depth,face,light]] of profile.entries()){
    for(let index=0;index<ringSize;index++){
      const quadrant=Math.floor(index/(steps+1))
      const phase=(quadrant+(index%(steps+1))/steps)*Math.PI/2
      const across=Math.cos(phase),up=Math.sin(phase)
      const round=Math.min(half,.028)
      start.push(radius*across,radius*up,depth)
      finish.push((half-round)*(quadrant===0||quadrant===3?1:-1)+round*across,(half-round)*(quadrant<2?1:-1)+round*up)
      detail.push(face,light,phase)
      if(level){
        const current=level*ringSize+index,next=level*ringSize+(index+1)%ringSize
        faces.push(current-ringSize,current,next,next,next-ringSize,current-ringSize)
      }
    }
  }
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(start,3))
  geometry.setAttribute('opened',new THREE.Float32BufferAttribute(finish,2))
  geometry.setAttribute('detail',new THREE.Float32BufferAttribute(detail,3))
  geometry.setIndex(faces)
  return geometry
}

const vertexShader=`
  attribute vec2 opened;
  attribute vec3 detail;
  uniform float reveal;
  varying vec2 faceUV;
  varying vec3 trim;
  void main(){
    vec2 point=mix(position.xy,opened,reveal);
    faceUV=point;
    trim=detail;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(point,position.z*(1.-.80*reveal),1.);
  }
`
const fragmentShader=`
  uniform sampler2D seal,photo;
  uniform float printDepth,reveal,visibility,glint,rotation,emphasis,aimed;
  varying vec2 faceUV;
  varying vec3 trim;
  void main(){
    vec3 light;
    if(trim.x>.5){
      vec2 uv=faceUV/.828+.5;
      light=texture2D(seal,uv).rgb;
      float shine=length((uv-vec2(.35+.25*rotation,.76))*vec2(.86,1.55));
      light+=vec3(.22,.22,.19)*pow(max(0.,1.-shine*3.),2.);
      light+=vec3(.32,.25,.13)*emphasis;
    }else if(trim.x<-.5){
      vec2 uv=vec2(-faceUV.x,faceUV.y)/mix(.844,.938,reveal)+.5;
      vec3 back=vec3(.29,.15,.048)+.22*texture2D(seal,uv).rgb;
      light=mix(back,texture2D(photo,uv).rgb,smoothstep(.14,.94,reveal));
      light*=.954-.046*cos(rotation);
      light*=1.-.34*reveal*smoothstep(-.72,.76,-printDepth);
      light+=.08*emphasis;
    }else{
      float ref=trim.z+rotation;
      float gleam=pow(abs(cos(ref*1.6+1.1)),8.);
      light=mix(vec3(.81,.49,.19),vec3(1.,.902,.65),.5+.5*sin(ref*5.4));
      light=light*trim.y+gleam*vec3(.5,.45,.38);
    }
    if(aimed>.5){
      // Inlaid luminous corners stay on the print through roll and perspective.
      vec2 edge=abs(faceUV);
      float rim=smoothstep(.461,.484,max(edge.x,edge.y));
      float corner=smoothstep(.285,.375,min(edge.x,edge.y));
      light=mix(light,vec3(1.,.81,.41),rim*.74);
      light+=vec3(1.,.86,.57)*corner*rim*.36;
    }
    float strip=max(0.,1.-abs(faceUV.x+.44*faceUV.y-glint)*5.);
    light+=vec3(.65,.53,.32)*strip*strip;
    gl_FragColor=vec4(light*mix(.62,1.,visibility),visibility);
  }
`

export function lockets(scene,photos,invalidate){
  const geometry=bodyGeometry(),seals=new Map()
  const metal=new THREE.MeshStandardMaterial({color:0xf8cb7d,roughness:.27,metalness:.42})
  const loops=new THREE.InstancedMesh(new THREE.TorusGeometry(.06,.019,7,18),metal,photos.length)
  loops.frustumCulled=false;scene.add(loops)
  const pieces=photos.map((photo,index)=>{
    const key=index%4+':'+photo.mark
    if(!seals.has(key))seals.set(key,enamel(index,photo.mark))
    const seal=seals.get(key)
    const uniforms={printDepth:{value:0},seal:{value:seal},photo:{value:seal},reveal:{value:0},visibility:{value:0},rotation:{value:0},glint:{value:2},emphasis:{value:0},aimed:{value:0}}
    const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,depthWrite:true})
    const mesh=new THREE.Mesh(geometry,material)
    mesh.renderOrder=1;mesh.visible=false
    scene.add(mesh)
    return {mesh,uniforms}
  })
  const dummy=new THREE.Object3D()
  let loading=false,disposed=false
  async function refresh(index){
    const canvas=await square(photos[index])
    if(disposed)return
    const {photo,seal}=pieces[index].uniforms
    if(photo.value!==seal.value)photo.value.dispose()
    photo.value=new THREE.CanvasTexture(canvas)
    photo.value.anisotropy=2
    invalidate(0)
  }
  function prepare(){
    if(loading)return
    loading=true
    photos.forEach((_,index)=>refresh(index))
  }
  // Compile the shared locket material once at zero opacity while the cover is still.
  let cold=true
  function draw(poses,active){
    if(cold&&!active&&pieces.length){
      cold=false
      pieces[0].mesh.visible=true
      pieces[0].mesh.scale.setScalar(.001)
      loops.count=0
      return
    }
    let count=0
    for(const [index,{mesh,uniforms}] of pieces.entries()){
      const pose=poses[index]
      mesh.visible=!!(active&&pose&&pose.opacity>.012)
      if(!mesh.visible)continue
      const {across,upward,depth,scale,yaw,tilt,roll,opacity,reveal,flight,emphasis}=pose
      mesh.position.set(across,upward,depth);mesh.scale.setScalar(scale*(pose.aimed?1.045:1))
      uniforms.aimed.value=pose.aimed?1:0
      mesh.rotation.set(tilt,yaw,roll,'YXZ')
      uniforms.printDepth.value=depth
      uniforms.visibility.value=opacity;uniforms.rotation.value=yaw
      uniforms.glint.value=flight*4-2
      uniforms.reveal.value=reveal;uniforms.emphasis.value=emphasis
      if(flight>.36)continue
      const hold=1-flight/.36
      dummy.position.set(0,.547*scale,0).applyQuaternion(mesh.quaternion).add(mesh.position)
      dummy.quaternion.copy(mesh.quaternion)
      dummy.scale.setScalar(scale*hold*opacity)
      dummy.updateMatrix();loops.setMatrixAt(count++,dummy.matrix)
    }
    loops.count=count
    if(count)loops.instanceMatrix.needsUpdate=true
  }
  return {draw,prepare,refresh,stop(){disposed=true}}
}
