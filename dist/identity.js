import * as T from './assets/three.module.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),TAU=Math.PI*2;
const ease=x=>T.MathUtils.smootherstep(x,0,1);
export const OPENING_ORB_RADIUS=20/64;
export function identityPoint(t){const d=1+.45*Math.cos(t)**2;return V(1.65*Math.sin(t)/d*(1+.08*Math.cos(t+.4)),1.65*Math.sin(t)*Math.cos(t)/d+.08*Math.sin(t),.46*Math.cos(t));}
/** At zero volume every projected vertex matches the SVG, including its constant-width stroke. */
export function createIdentityEmblem(){
 const group=new T.Group(),rows=256,cols=12,positions=new Float32Array((rows+1)*(cols+1)*3),indices=[],volumeUniform={value:0};
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=i*(cols+1)+j,b=a+cols+1;indices.push(a,b,a+1,b,b+1,a+1);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions,3));geo.setIndex(indices);
 function finish(color,metalness,roughness){const m=new T.MeshPhysicalMaterial({color,metalness,roughness,clearcoat:.5,side:T.DoubleSide,toneMapped:false});m.onBeforeCompile=shader=>{shader.uniforms.uIdentityVolume=volumeUniform;shader.fragmentShader='uniform float uIdentityVolume;\n'+shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight = mix(diffuseColor.rgb, outgoingLight, uIdentityVolume);\n#include <opaque_fragment>');};return m;}
 const ribbonMaterial=finish(0x080a08,.7,.29),orbMaterial=finish(0xe8e5e1,.25,.22),edgeMaterial=finish(0x080a08,.6,.3),ribbon=new T.Mesh(geo,ribbonMaterial),orb=new T.Mesh(new T.SphereGeometry(OPENING_ORB_RADIUS,64,48),orbMaterial),rim=new T.Mesh(new T.TorusGeometry(OPENING_ORB_RADIUS,1.3/64,8,128),edgeMaterial);group.add(ribbon,orb,rim);
 const ink=new T.Color(0x080a08),metal=new T.Color(0x89978e),paper=new T.Color(0xe8e5e1),orbMetal=new T.Color(0xa8b4a8);
 const markPoints=[],markTangents=[],ribbonPoints=[];
 for(let i=0;i<=rows;i++){
  const t=i/rows*TAU;
  markPoints.push(identityPoint(t));
  markTangents.push(identityPoint(t+.001).sub(identityPoint(t-.001)));
  ribbonPoints.push(V());
 }
 const tangent=V(),normal=V(),binormal=V(),n=V(),b=V();
 const alpha=(mat,a)=>{mat.opacity=a;mat.transparent=a<.999;mat.depthWrite=a>.99;};
 function update(morph=0,{orbit,orbitScale=1,orbitMix=0,ribbonOpacity=1,orbScale=1,showOrb=true,orbitColor=metal}={}){
  const m=ease(morph),turn=ease((morph-.18)/.82)*(1-orbitMix);
  group.visible=showOrb||ribbonOpacity>.001;
  orb.visible=showOrb;
  ribbon.visible=ribbonOpacity>.001;
  rim.visible=morph<.65;
  group.rotation.set(-.20*turn,-.46*turn,-.025*turn);
  volumeUniform.value=m*(1-.82*orbitMix);
  if(ribbon.visible){
   const width=T.MathUtils.lerp(T.MathUtils.lerp(4.3/64,.13,m),.045,orbitMix);
   const thickness=T.MathUtils.lerp(T.MathUtils.lerp(.001,.055,m),.024,orbitMix);
   for(let i=0;i<=rows;i++){
    const point=ribbonPoints[i].copy(markPoints[i]);
    // Keep the flat front crossing clear of the flattened orb and its rim.
    point.z*=.012+.988*m;
    if(orbitMix>0)point.multiplyScalar(1-orbitMix).addScaledVector(orbit[i],orbitScale*orbitMix);
   }
   for(let i=0;i<=rows;i++){
    const point=ribbonPoints[i],t=i/rows*TAU;
    if(orbitMix>0)tangent.subVectors(ribbonPoints[i===rows?1:i+1],ribbonPoints[i===0?rows-1:i-1]);
    else{tangent.copy(markTangents[i]);tangent.z*=m;}
    tangent.normalize();
    normal.set(-tangent.y,tangent.x,0).normalize();
    binormal.crossVectors(tangent,normal).normalize();
    const twist=t*.5*m*(1-orbitMix),c=Math.cos(twist),s=Math.sin(twist);
    n.copy(normal).multiplyScalar(c).addScaledVector(binormal,s);
    b.copy(binormal).multiplyScalar(c).addScaledVector(normal,-s);
    for(let j=0;j<=cols;j++){
     const a=j/cols*TAU,x=Math.cos(a)*width/2,y=Math.sin(a)*thickness/2,k=(i*(cols+1)+j)*3;
     positions[k]=point.x+n.x*x+b.x*y;
     positions[k+1]=point.y+n.y*x+b.y*y;
     positions[k+2]=point.z+n.z*x+b.z*y;
    }
   }
   geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
   ribbonMaterial.color.copy(ink).lerp(metal,m).lerp(orbitColor,orbitMix);
   alpha(ribbonMaterial,ribbonOpacity);
  }
  orbMaterial.color.copy(paper).lerp(orbMetal,m);
  edgeMaterial.color.copy(ink).lerp(metal,m);
  orb.scale.set(orbScale,orbScale,orbScale*(.001+.999*m));
  rim.scale.z=.001+.999*m;
  alpha(edgeMaterial,1-ease(morph/.65));
 }
 update();group.visible=false;return{group,update,dispose(){[geo,orb.geometry,rim.geometry].forEach(g=>g.dispose());[ribbonMaterial,orbMaterial,edgeMaterial].forEach(m=>m.dispose());}};
}
