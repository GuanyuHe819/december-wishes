import * as T from 'three'
import {SVGLoader} from 'three/addons/loaders/SVGLoader.js'
import {jewels,jewelIcon} from './jewels.js'

// Each piece has a cast bevel and a painted enamel face. Geometry and the
// 160px face texture are built only for pieces actually placed on a tree.
export function jewelry(scene){
  const library=new Map(),loader=new SVGLoader()
  // Champagne brass matches the original cap hardware; enamel keeps its own pigment.
  const sides=new T.MeshStandardMaterial({color:0xecca83,metalness:.43,roughness:.34})
  const plane=new T.PlaneGeometry(1,1),loop=new T.TorusGeometry(.052,.014,6,14)
  return (key,hang=false)=>{
    const name=key+(hang?':hang':':top')
    if(library.has(name))return library.get(name)
    const j=jewels[key],group=new T.Group()
    const data=loader.parse('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="'+j.body+'"/></svg>')
    const shapes=data.paths[0].toShapes()
    const geometry=new T.ExtrudeGeometry(shapes,{depth:hang?5.2:13,bevelEnabled:true,bevelSize:hang?1.05:1.7,bevelThickness:hang?1.1:2.3,bevelSegments:2,curveSegments:5})
    geometry.translate(-50,-50,hang?-2.6:-6.5);geometry.rotateX(Math.PI);geometry.scale(.01,.01,.01)
    group.add(new T.Mesh(geometry,sides))
    const stamp=document.createElement('canvas');stamp.width=stamp.height=160;jewelIcon(stamp,key)
    const texture=new T.CanvasTexture(stamp);texture.colorSpace=T.SRGBColorSpace
    const face=new T.Mesh(plane,new T.MeshPhysicalMaterial({map:texture,emissiveMap:texture,emissive:0xaca291,emissiveIntensity:hang?.16:.21,alphaTest:.18,metalness:.18,roughness:hang?.38:.35,clearcoat:hang?.49:.64,clearcoatRoughness:.30,side:T.DoubleSide}))
    face.position.z=hang?.039:.090
    const reverse=face.clone();reverse.position.z=-face.position.z
    group.add(face,reverse)
    if(hang){geometry.computeBoundingBox();const ring=new T.Mesh(loop,sides);ring.position.set(0,geometry.boundingBox.max.y+.025,0);group.add(ring)}
    group.visible=false;scene.add(group);library.set(name,group);return group
  }
}
