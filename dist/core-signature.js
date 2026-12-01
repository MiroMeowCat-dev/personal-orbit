import * as T from './assets/three.module.js';
import {identityPoint} from './identity.js';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const UP=V(0,1,0),FRONT=V(0,0,1),TAU=Math.PI*2;
export const CORE_HULL_AXIS=V(0,.994,-.105).normalize();
export const CORE_HULL_CUT=Math.acos(-.267);

export function createCoreShellMaterial(shellRotation){
 const width=1024,height=512,pixels=new Uint8Array(width*height*4);
 const crown=V(-.28,.957,-.073).normalize().applyQuaternion(shellRotation.clone().invert());
 const edge=Math.cos(1.07),ivory=[223,209,192],sage=[136,142,119];
 const longitude=Array.from({length:width},(_,i)=>{
  const phi=TAU*(i+.5)/width;
  return crown.x*Math.cos(phi)+crown.z*Math.sin(phi);
 });
 let noise=71637;
 for(let y=0;y<height;y++){
  const theta=Math.PI*(1-(y+.5)/height),pole=crown.y*Math.cos(theta),ring=Math.sin(theta);
  for(let x=0;x<width;x++){
   const gap=pole+ring*longitude[x]-edge;
   const green=T.MathUtils.smoothstep(gap,-.004,.004);
   const groove=Math.max(0,1-Math.abs(gap)/.005)*24;
   noise=(Math.imul(noise,1664525)+1013904223)>>>0;
   const grain=(noise>>>29)*.25-.875,index=(y*width+x)*4;
   for(let c=0;c<3;c++) pixels[index+c]=Math.round(T.MathUtils.lerp(ivory[c],sage[c],green)+grain-groove);
   pixels[index+3]=255;
  }
 }
 const map=new T.DataTexture(pixels,width,height,T.RGBAFormat);
 map.colorSpace=T.SRGBColorSpace;
 map.wrapS=T.RepeatWrapping;
 map.magFilter=T.LinearFilter;
 map.minFilter=T.LinearMipmapLinearFilter;
 map.generateMipmaps=true;
 map.anisotropy=4;
 map.needsUpdate=true;
 return new T.MeshPhysicalMaterial({map,metalness:.09,roughness:.49,clearcoat:.23,clearcoatRoughness:.42,side:T.DoubleSide});
}

function part(parent,geometry,material,name){
 const mesh=new T.Mesh(geometry,material);
 mesh.name=name;
 parent.add(mesh);
 return mesh;
}

function attachFrame(frame,normal,radius){
 const forward=FRONT.clone().projectOnPlane(normal).normalize(),right=normal.clone().cross(forward);
 frame.position.copy(normal).multiplyScalar(radius);
 frame.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,normal,forward));
}

function addEar(parent,radius,side,metal,accent,earFinish){
 const fixture=new T.Group();
 fixture.name=side<0?'port-swept-ear':'starboard-swept-ear';
 parent.add(fixture);
 attachFrame(fixture,V(side*.602,.788,side<0?-.064:-.198).normalize(),radius);
 fixture.rotateY(side*.20);

 const seat=new T.Shape();
 seat.moveTo(-.122,-.053);
 seat.quadraticCurveTo(-.153,-.021,-.144,.023);
 seat.quadraticCurveTo(-.141,.055,-.096,.060);
 seat.lineTo(.111,.058);
 seat.quadraticCurveTo(.152,.055,.154,.013);
 seat.quadraticCurveTo(.151,-.049,.110,-.058);
 seat.closePath();
 const collar=new T.ExtrudeGeometry(seat,{depth:.010,bevelSize:.006,bevelThickness:.004,bevelSegments:3,curveSegments:14});
 collar.rotateX(-Math.PI/2);
 const position=collar.attributes.position;
 for(let i=0;i<position.count;i++){
  const x=position.getX(i)*1.23,z=position.getZ(i)*1.14;
  position.setXYZ(i,x,position.getY(i)+Math.sqrt(radius**2-x*x-z*z)-radius-.005,z);
 }
 collar.computeVertexNormals();
 collar.computeBoundingSphere();
 part(fixture,collar,metal,'conformal-champagne-ear-collar');

 const ear=new T.Shape();
 ear.moveTo(-.132,-.018);
 ear.bezierCurveTo(-.079,.003,-.027,.119,.058,.164);
 ear.quadraticCurveTo(.085,.183,.108,.161);
 ear.bezierCurveTo(.125,.139,.125,.063,.133,-.016);
 ear.closePath();
 const fin=new T.ExtrudeGeometry(ear,{depth:.077,bevelSize:.010,bevelThickness:.011,bevelSegments:4,curveSegments:20});
 fin.translate(0,0,-.0385);
 const finPositions=fin.attributes.position;
 for(let i=0;i<finPositions.count;i++){
  const x=finPositions.getX(i)*1.23,y=finPositions.getY(i)*.88,z=finPositions.getZ(i)*1.14-Math.max(0,y)*.23;
  finPositions.setXYZ(i,x,y+Math.sqrt(radius**2-x*x-z*z)-radius,z);
 }
 fin.computeVertexNormals();
 const hardware=new T.Group();
 hardware.scale.x=side;
 fixture.add(hardware);
 part(hardware,fin,earFinish,'swept-fin');
 const inset=part(hardware,new T.BoxGeometry(.049,.010,.005),accent,'fin-index');
 inset.position.set(.099,.115,.020);
 inset.rotation.z=-.11;
}

function addBelt(parent,radius,metal,accent){
 const top=-.218*radius,bottom=-.286*radius;
 const shellRadiusAt=y=>Math.sqrt(radius*radius-y*y);
 const outside=shellRadiusAt(top)+.007;
 const profile=[
  [shellRadiusAt(bottom-.003)-.001,bottom-.003],
  [outside-.004,bottom],[outside,bottom+.004],
  [outside,top-.004],[outside-.004,top],
  [shellRadiusAt(top+.003)-.001,top+.003],
 ];
 const group=new T.Group();
 group.name='lower-shell-metal-belt';
 parent.add(group);
 part(group,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),224),metal,'continuous-brushed-belt');
 const tick=new T.Group();
 tick.position.set(.018,(top+bottom)/2,outside);
 tick.rotation.x=.06;
 group.add(tick);
 part(tick,new T.BoxGeometry(.066,.014,.006),accent,'belt-alignment-index');
}

function placeInsignia(parent,radius){
 const insignia=new T.Group();
 insignia.name='core-shell-insignia';
 insignia.userData.archivePort='core';
 parent.add(insignia);
 const normal=V(.48,.38,.791).normalize();
 const right=UP.clone().cross(normal).normalize().applyAxisAngle(normal,-.08),up=normal.clone().cross(right);
 const face=new T.MeshPhysicalMaterial({color:0xbd945a,metalness:.72,roughness:.28,clearcoat:.34});
 const shoulder=new T.MeshPhysicalMaterial({color:0x8c633c,metalness:.59,roughness:.36});
 const profile=[[-.008,0],[-.008,.004],[-.005,.008],[.005,.008],[.008,.004],[.008,0]];
 const steps=176,positions=[],indices=[],geometry=new T.BufferGeometry();
 for(let side=0;side<profile.length-1;side++){
  const start=indices.length;
  for(let i=0;i<=steps;i++){
   const t=i/steps*TAU,p=identityPoint(t),tangent=identityPoint(t+.001).sub(identityPoint(t-.001));
   const cross=V(-tangent.y,tangent.x,0).normalize();
   const vertex=positions.length/3;
   for(const [width,height] of [profile[side],profile[side+1]]){
    const v=normal.clone().multiplyScalar(radius).addScaledVector(right,p.x*.055+cross.x*width)
     .addScaledVector(up,p.y*.055+cross.y*width).normalize().multiplyScalar(radius+.006+p.z*.012+height);
    positions.push(v.x,v.y,v.z);
   }
   if(i)indices.push(vertex-2,vertex,vertex-1,vertex-1,vertex,vertex+1);
  }
  geometry.addGroup(start,indices.length-start,side===0||side===4?1:0);
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setIndex(indices);
 geometry.computeVertexNormals();
 part(insignia,geometry,[face,shoulder],'infinity-inlay');

 // A wider, invisible hit area makes the curved mark usable independently of its engraved stroke.
 const hit=part(insignia,new T.CircleGeometry(.102,48),new T.MeshBasicMaterial({visible:false}),'insignia-hit-area');
 hit.position.copy(normal).multiplyScalar(radius+.008);
 hit.quaternion.setFromUnitVectors(FRONT,normal);
 return insignia;
}

export function addCoreSignature(parent,{radius,lid,metal,copper}){
 const earFinish=new T.MeshPhysicalMaterial({color:0x6e795d,metalness:.47,roughness:.41,clearcoat:.27});
 for(const side of [-1,1])addEar(parent,radius,side,metal,copper,earFinish);
 const beltMetal=metal.clone();
 beltMetal.color.setHex(0xa5947d);
 beltMetal.roughness=.30;
 beltMetal.metalness=.78;
 addBelt(lid,radius,beltMetal,copper);
 return placeInsignia(parent,radius);
}
