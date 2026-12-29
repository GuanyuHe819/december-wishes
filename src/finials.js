import * as T from 'three'
import {filigree,luminous} from './filigree.js'

function outline(key){
  const positions=[],details=[]
  filigree(key,(x,y,z,w,ink,seed)=>{
    positions.push(x,y,z)
    details.push(w,ink,seed)
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('detail',new T.Float32BufferAttribute(details,3))
  return geo
}

export function finials(scene){
  const versions=new Map()
  const uniforms={form:{value:1},clock:{value:0},width:{value:1},bird:{value:0},accent:{value:new T.Vector3()}}
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,premultipliedAlpha:true,
    vertexShader:`
      attribute vec3 detail;
      uniform float clock,width,bird,form;
      uniform vec3 accent;
      varying vec3 light;
      varying vec3 shape;
      void main(){
        float seed=detail.z;
        float gather=smoothstep(seed*.36,.64+seed*.36,form);
        float drift=sin(3.14159*gather);
        float phase=seed*43.+clock*.9+(1.-gather)*3.2;
        vec3 p=position;
        if(bird>.5)p.z+=.09*sin(clock*1.4)*smoothstep(.12,.40,p.y);
        p=p*gather+vec3(cos(phase),sin(phase),seed-.5)*(.004+.022*(1.-gather)+drift*(.06+.20*seed));
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        float front=smoothstep(-.25,.16,(modelViewMatrix*vec4(position,0.)).z/length(modelViewMatrix[0].xyz));
        float depth=mix(.034+.966*front,1.,bird);
        float flicker=.5+.5*sin(seed*119.+clock*(1.1+seed*1.3));
        float pearl=step(2.35,detail.x);
        float w=detail.x;
        float size=max(.72,width*.0061);
        float core=max(.63,w*size);
        float span=ceil(max(3.,core*(4.+pearl*4.)));
        gl_PointSize=span;
        shape=vec3(span/core,pearl,flicker);
        vec3 ink=detail.y>1.5?accent:mix(vec3(1.,.61,.23),vec3(1.,.91,.68),detail.y*.6+seed*.27);
        float strength=clamp(width/122.,.31,1.);
        light=ink*depth*gather*(.54+.48*flicker+.42*pow(flicker,8.))*
          mix(strength,.92,pearl)*min(1.,w*w);
      }`,
    fragmentShader:`
      varying vec3 light;
      varying vec3 shape;
      void main(){
        vec2 d=(gl_PointCoord-.5)*shape.x;
        float q=dot(d,d);
        float glow=exp(-q*1.8)+.14*exp(-q*.55);
        float ray=exp(-abs(d.x*d.y)*7.-q*.18);
        vec3 tint=light*(glow+shape.y*(.36+.54*shape.z)*ray);
        gl_FragColor=vec4(tint,max(tint.r,max(tint.g,tint.b)));
      }`
  })
  let active
  return (view,state,ratio=1)=>{
    const key=state.crown
    if(active&&active.name!=='finial:'+key){active.visible=false;active=null}
    if(!luminous(key))return false
    if(!versions.has(key)){
      const points=new T.Points(outline(key),material)
      points.name='finial:'+key
      points.frustumCulled=false
      points.renderOrder=4
      versions.set(key,points);scene.add(points)
    }
    active=versions.get(key)
    const time=state.reduced?0:view.time
    const bird=key==='bird'
    const scale=(bird?.103:.102)*(view.crownScale??1)
    const form=view.form??1
    active.visible=form>.001
    active.scale.set(scale,bird?scale:scale*.86,scale)
    active.rotation.set(.105,bird?.26*Math.sin(view.angle):view.angle,.018*Math.sin(time*.81)+(view.roll||0)*.42,'YXZ')
    active.position.set(view.crownX||0,(view.crownY??.451)-.002*form,view.crownZ||0)
    uniforms.form.value=form
    uniforms.width.value=scale*ratio*(view.size??480)
    uniforms.bird.value=Number(bird)
    if(key==='tiara')uniforms.accent.value.set(.42,1,.85)
    else uniforms.accent.value.set(1,.45,.37)
    uniforms.clock.value=time
    return true
  }
}
