import * as T from './assets/three.module.js';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const UP=V(0,1,0),FRONT=V(0,0,1),TAU=Math.PI*2;
export const CORE_HULL_AXIS=V(0,.915,-.403).normalize();
const CORE_TRIM_AXIS=V(0,.988,-.151).normalize();
export const CORE_HULL_CUT=1.255;
const dockLatitude=CORE_HULL_CUT+.34;
export const CORE_DOCK_NORMAL=V(0,Math.cos(dockLatitude),Math.sin(dockLatitude))
 .applyQuaternion(new T.Quaternion().setFromUnitVectors(UP,CORE_HULL_AXIS));

export function createCoreShellMaterial(shellRotation){
 const width=1024,height=512,pixels=new Uint8Array(width*height*4);
 const crown=CORE_TRIM_AXIS.clone().applyQuaternion(shellRotation.clone().invert());
 const edge=Math.cos(1.045),ivory=[223,209,192],sage=[136,142,119];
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
 const grainSize=[512,256],grain=new Uint8Array(grainSize[0]*grainSize[1]);
 for(let i=0;i<grain.length;i++){
  noise=(Math.imul(noise,1664525)+1013904223)>>>0;
  grain[i]=115+(noise>>>27);
 }
 const bumpMap=new T.DataTexture(grain,...grainSize,T.RedFormat);
 bumpMap.wrapS=T.RepeatWrapping;
 bumpMap.magFilter=T.LinearFilter;
 bumpMap.minFilter=T.LinearMipmapLinearFilter;
 bumpMap.generateMipmaps=true;
 bumpMap.needsUpdate=true;
 return new T.MeshPhysicalMaterial({map,bumpMap,bumpScale:.008,metalness:.09,roughness:.49,clearcoat:.23,clearcoatRoughness:.42,side:T.DoubleSide});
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
 attachFrame(fixture,V(side*.602,.788,-.131).normalize(),radius);
 fixture.rotateY(side*.20);
 const hardware=new T.Group();
 hardware.scale.x=side;
 fixture.add(hardware);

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
 part(hardware,collar,metal,'conformal-champagne-ear-collar');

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
 group.quaternion.setFromUnitVectors(UP,CORE_TRIM_AXIS);
 parent.add(group);
 part(group,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),224),metal,'continuous-brushed-belt');
 const tick=new T.Group();
 tick.position.set(0,(top+bottom)/2,outside);
 tick.rotation.x=.06;
 group.add(tick);
 part(tick,new T.BoxGeometry(.066,.014,.006),accent,'belt-alignment-index');
}

export function addCoreSignature(parent,{radius,fixedShell,metal,copper}){
 const earFinish=new T.MeshPhysicalMaterial({color:0x6e795d,metalness:.47,roughness:.41,clearcoat:.27});
 for(const side of [-1,1])addEar(parent,radius,side,metal,copper,earFinish);
 const beltMetal=metal.clone();
 beltMetal.color.setHex(0xa5947d);
 beltMetal.roughness=.30;
 beltMetal.metalness=.78;
 addBelt(fixedShell,radius,beltMetal,copper);
 return{earFinish,beltMetal};
}
