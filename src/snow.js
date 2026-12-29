import * as THREE from 'three'
import {finials} from './finials.js'
import {seeded} from './stardust.js'

export function atmosphere(scene) {
  const random=seeded(),positions=[],lightCount=1150,snowCount=600
  for(let index=0;index<lightCount+snowCount;index++)positions.push(random(),random(),random())
  const points=new THREE.BufferGeometry()
  points.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  const uniforms={clock:{value:0},resolution:{value:new THREE.Vector2()},ratio:{value:1},density:{value:1}}
  const dust=new THREE.Points(points,new THREE.ShaderMaterial({
    uniforms,depthWrite:false,depthTest:false,transparent:true,blending:THREE.AdditiveBlending,
    vertexShader:`uniform float clock,ratio,density;
      uniform vec2 resolution;
      varying vec4 light;
      void main(){
        vec2 screen=position.xy*resolution;
        float seed=position.z;
        float phase=screen.x*.16+screen.y;
        float size;
        if(gl_VertexID<1150){
          float factor=sin(phase+clock*(.24+seed*.36));
          float halo=step(.975,seed);
          screen+=vec2(2.*sin(phase+clock*.24),clock*(1.+seed));
          size=1.3+seed*1.4+halo*18.;
          light=vec4(1.,.81,.54,.10+factor*factor*.46);
          if(float(gl_VertexID)>=1150.*density){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
        }else{
          float distance=seed*seed*seed;
          screen+=vec2(21.*sin(clock*.35+phase)+clock*4.,-clock*(11.+42.*distance));
          size=2.+distance*6.;
          light=vec4(.76,.88,1.,(.24+.42*abs(sin(clock*.45+phase)))*(1.-.48*distance));
        }
        gl_Position=vec4(fract(screen/resolution)*2.-1.,.99,1.);
        gl_PointSize=max(1.,size*ratio);
      }`,
    fragmentShader:`varying vec4 light;
      void main(){
        float radius=length(gl_PointCoord-.5)*2.;
        float alpha=max(0.,1.-radius);
        if(light.r==1.)alpha=alpha*alpha*(.8+1.45*alpha);
        else alpha=smoothstep(0.,.69,alpha);
        gl_FragColor=vec4(light.rgb,light.a*alpha);
      }`
  }))
  dust.frustumCulled=false;dust.renderOrder=-1
  const crown=new THREE.Mesh(new THREE.PlaneGeometry(.37,.37),new THREE.ShaderMaterial({
    uniforms:{clock:uniforms.clock,styleId:{value:0},echo:{value:0},form:{value:1}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,premultipliedAlpha:true,
    vertexShader:`varying vec2 coord;
      void main(){
        coord=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`uniform float clock,styleId,echo,form;
      varying vec2 coord;
      float glint(vec2 point,float span,float edge){
        vec2 offset=abs(point);
        float major=max(offset.x,offset.y)/span;
        float minor=min(offset.x,offset.y);
        float stroke=.036*exp(-major*6.)+.006*(1.-major);
        return (1.-smoothstep(stroke-edge,stroke+edge,minor))*(1.-smoothstep(.55,1.,major));
      }
      void main(){
        float breath=.5+.5*sin(clock*1.33+sin(clock*.69));
        float flicker=pow(.5+.5*sin(clock*2.17),7.);
        float edge=max(.003,fwidth(coord.x)*.8);
        float dist=length(coord);
        float sway=.056*sin(clock*.68)+.14*echo;
        vec2 local=mat2(cos(sway),sin(sway),-sin(sway),cos(sway))*coord;
        float energy=.76+.26*breath+.35*echo;
        float haze=pow(max(0.,1.-dist),4.);
        float spark;
        vec3 gold=vec3(1.,.60,.22);
        if(styleId<.5){
          vec2 diagonal=vec2(local.x+local.y,local.y-local.x)*.707;
          spark=glint(local*vec2(1.13,.93),.39+.10*breath+.13*echo,edge);
          spark+=glint(diagonal,.18+.09*(1.-breath)+.05*flicker,edge)*.82;
        }else if(styleId<1.5){
          float radius=.186;
          float crescent=max(dist-radius,.17-length(local-vec2(.087,.061)));
          spark=1.-smoothstep(-edge,edge,crescent);
          spark+=glint(local-vec2(.123,.092),.105+.04*breath,edge);
          spark+=.48*glint(local-vec2(.23,.23),.06+.04*flicker,edge);
        }else if(styleId<2.5){
          gold=vec3(.58,.83,1.);
          float angle=mod(atan(local.x,local.y)+.523599,1.047198)-.523599;
          vec2 arm=vec2(abs(sin(angle)),cos(angle))*dist/(.96+.06*breath);
          float spine=max(arm.x-.009,arm.y-.263);
          float barb=max(abs(arm.y-arm.x*.81-.128)-.009,arm.x-.066);
          spark=1.-smoothstep(-edge,edge,min(spine,barb));
          spark+=glint(local,.18+.13*flicker,edge)*.48;
        }else{
          float ember=1.-form;
          spark=ember*(glint(local,.385,edge)+.5*glint(mat2(.707,.707,-.707,.707)*local,.18,edge));
          energy*=.16+.84*ember;
        }
        float mote=clock*.39;
        for(int index=0;index<3;index++){
          float phase=mote+float(index)*2.094;
          vec2 relative=coord-vec2(cos(phase),sin(phase))*(.32+.06*sin(phase*4.)+.13*echo);
          spark+=(styleId>2.5?1.-.81*form:1.)*glint(relative,.044+edge,edge)*(.5+.5*sin(phase*4.))*.84;
        }
        vec3 light=gold*(.31*haze+.66*exp(-dist*16.))*energy;
        light+=mix(gold,vec3(1.,.98,.87),.72)*spark*(.88+.19*breath+.24*flicker);
        gl_FragColor=vec4(light,max(light.r,max(light.g,light.b)));
      }`
  }))
  crown.position.y=.451;crown.renderOrder=3
  scene.add(dust,crown)
  const dressed=finials(scene)
  return (view,state,ratio,detail)=>{
    uniforms.clock.value=view.time
    const top=crown.material.uniforms
    crown.position.set(view.crownX,view.crownY,view.crownZ)
    crown.scale.setScalar(view.crownScale)
    crown.rotation.z=view.roll
    top.form.value=view.form??1
    top.styleId.value=dressed(view,state,ratio)?3:state.crown==='moon'?1:state.crown==='frost'?2:0
    top.echo.value=state.reduced?0:Math.max(Math.sin(view.progress*Math.PI),Math.sin(view.entrance*Math.PI)*.28,Math.max(0,1-(view.time-(state.wishAt??-3))/1.65)**2)
    uniforms.ratio.value=ratio
    uniforms.resolution.value.set(view.width,view.height)
    const area=view.width*view.height
    uniforms.density.value=Math.min(1,.22+area/1550000)*detail
    const count=Math.min(snowCount,Math.round((area/4650+72)*state.snow/65*detail))
    points.setDrawRange(0,lightCount+count)
  }
}
