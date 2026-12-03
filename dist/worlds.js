import * as T from './assets/three.module.js';
import {createModel} from './models.js?v=42';
import {addCoreSignature,createCoreShellMaterial,CORE_DOCK_NORMAL,CORE_HULL_AXIS,CORE_HULL_CUT} from './core-signature.js?v=43';
import {identityPoint} from './identity.js?v=22';
import {addWorldSignature} from './world-signatures.js';
import {spherePanel} from './planet-shell.js?v=26';
import {createFloatingShell} from './floating-shell.js?v=26';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0),TAU=Math.PI*2;
export const WORLD_RADIUS=.92,HATCH_ANGLE=1.30;
export const SURFACE_NORMAL=V(.05,.79,.61).normalize();
const colours={core:0x26393c,life:0xc0d5cf,ai:0x625478,lab:0xd5ded8,journey:0x638267,connect:0x416475};
const mat=(color,metalness=.15,roughness=.43,extra={})=>new T.MeshPhysicalMaterial({color,metalness,roughness,clearcoat:.25,side:T.DoubleSide,...extra});
function put(root,g,m,p=V()){const o=new T.Mesh(g,m);o.position.copy(p);root.add(o);return o;}
function ring(root,r,t,m,p=V()){const o=put(root,new T.TorusGeometry(r,t,8,96),m,p);o.rotation.x=Math.PI/2;return o;}
function cylinder(root,r,h,m,p=V()){return put(root,new T.CylinderGeometry(r,r,h,48),m,p);}
function metalGrain(){const size=128,data=new Uint8Array(size*size*4);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*4,v=Math.round(202+14*Math.sin(y*2.17)+5*Math.sin(x*13.7+y*4.3));data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;}const texture=new T.DataTexture(data,size,size);texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(3,5);texture.needsUpdate=true;return texture;}
function surfaceFrame(root,n,r){const g=new T.Group();g.position.copy(n).multiplyScalar(r);g.quaternion.setFromUnitVectors(Y,n);root.add(g);return g;}
function saddle(root,n,r,foot,m){
 const mount=new T.Group();mount.name='conformal-equipment-saddle';mount.quaternion.setFromUnitVectors(Y,n);root.add(mount);const top=r+.040,profile=[];
 for(let i=0;i<=32;i++){const x=foot*i/32;profile.push(new T.Vector2(x,Math.sqrt(r*r-x*x)+.006));}
 profile.push(new T.Vector2(foot+.006,top-.012),new T.Vector2(foot,top),new T.Vector2(0,top));put(mount,new T.LatheGeometry(profile,80),m.metal);
 ring(mount,foot-.007,.0025,m.copper,V(0,top-.003,0));cylinder(mount,foot-.014,.008,m.dark,V(0,top+.002,0));
 for(let i=0;i<8;i++){const a=(i+.5)/8*TAU;cylinder(mount,.004,.003,m.white,V(Math.cos(a)*(foot-.024),top+.007,Math.sin(a)*(foot-.024)));}return top+.007;
}
function localMinimumY(root){root.updateWorldMatrix(true,true);const inverse=root.matrixWorld.clone().invert();let min=Infinity;root.traverse(o=>{const a=o.geometry?.attributes.position;if(!a)return;const matrix=new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld);for(let i=0;i<a.count;i++)min=Math.min(min,V().fromBufferAttribute(a,i).applyMatrix4(matrix).y);});return min;}
function paint(id){if(typeof document==='undefined')return null;const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d'),base={ai:'#655978',lab:'#c8d2cc',journey:'#65866b',connect:'#426776',core:'#26393c'}[id]||'#c0d5cf';x.fillStyle=base;x.fillRect(0,0,1024,512);
 for(let i=0;i<28;i++){const y=i*18;x.strokeStyle=id==='journey'?'#afbd8b20':'#d9dfd01c';x.lineWidth=i%4===0?2:1;x.beginPath();for(let j=0;j<=100;j++){const px=j*10.24,py=y+(id==='journey'?Math.sin(j*.18+i*.42)*12:Math.sin(j*.10+i*.35)*3);j?x.lineTo(px,py):x.moveTo(px,py);}x.stroke();}
 if(['ai','lab','connect'].includes(id))for(let i=0;i<24;i++){const px=i*43;x.strokeStyle='#d7ddd020';x.lineWidth=1;x.strokeRect(px,120+(i%3)*36,36,210-(i%4)*24);for(let j=0;j<3;j++){x.fillStyle='#e8e5df3a';x.fillRect(px+8,138+(i%3)*36+j*11,13,2);}}
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;return texture;}
export const DOCK_PRESS=.021;
function launchPad(root,n,up,r,m,isCore){
 const pad=surfaceFrame(root,n,r),surface=new T.Group();
 pad.name='surface-launchpad';surface.name='landing-button';pad.add(surface);
 const facing=up.clone().projectOnPlane(n).normalize().negate();
 pad.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(n.clone().cross(facing),n,facing));
 const width=isCore?.187:.153;
 cylinder(pad,width,.052,m.metal,V(0,-.006,0));
 cylinder(surface,width-.012,.021,m.white,V(0,.0285,0));
 const edge=mat(0xb09267,.62,.31,{emissive:0xe5ae62,emissiveIntensity:0});
 const ink=mat(0x6a5030,.50,.32,{emissive:0xc99655,emissiveIntensity:0});
 ring(surface,width-.014,.0052,edge,V(0,.039,0));
 const points=Array.from({length:128},(_,i)=>{
  const p=identityPoint(i/128*TAU);
  return V(p.x*width*.47,.043+p.z*.005,-p.y*width*.47);
 });
 put(surface,new T.TubeGeometry(new T.CatmullRomCurve3(points,true),128,.0030,8,true),ink);
 return{pad,surface,width,point:n.clone().multiplyScalar(r+.039),normal:n.clone(),set(signal=0,press=0){
  edge.emissiveIntensity=signal*1.65;ink.emissiveIntensity=signal*.35;surface.position.y=-DOCK_PRESS*press;
 }};
}
export function createWorld(id,{ornaments=true}={}){
 const group=new T.Group();group.name='world:'+id;group.userData.id=id;const radius=WORLD_RADIUS,q=new T.Quaternion().setFromUnitVectors(Y,SURFACE_NORMAL),shell=new T.Group();shell.quaternion.copy(q);group.add(shell);
 const m={white:mat(0xe9e6de,.08,.37),metal:mat(0x899996,.72,.29),dark:mat(0x24383c,.35,.34),copper:mat(0xb99c70,.7,.32),glow:mat(0x9ec9c1,.2,.22,{emissive:0x608f89,emissiveIntensity:.28})};
 m.metal.roughness=.40;m.metal.roughnessMap=metalGrain();m.metal.envMapIntensity=1.05;m.metal.clearcoat=.12;m.copper.roughness=.38;
 const isCore=id==='core';
 if(isCore){m.metal.color.setHex(0xb2a38c);m.copper.color.setHex(0xbe9d69);}
 const skinRotation=isCore?new T.Quaternion().setFromUnitVectors(Y,CORE_HULL_AXIS):q,skin=isCore?new T.Group():shell;
 if(isCore){skin.name='core-hull-axis';skin.quaternion.copy(q).invert().multiply(skinRotation);shell.add(skin);}
 const bodyMaterial=isCore?createCoreShellMaterial(skinRotation):mat(colours[id],id==='ai'?.42:.12,id==='journey'?.74:.45,{map:paint(id)});
 let disposed=false;
 if(id==='life'&&typeof document!=='undefined'){
  new T.TextureLoader().load(new URL('./assets/earth-color.jpg',import.meta.url).href,texture=>{
   if(disposed){texture.dispose();return;}
   texture.colorSpace=T.SRGBColorSpace;
   texture.anisotropy=4;
   bodyMaterial.map?.dispose();
   bodyMaterial.map=texture;
   bodyMaterial.color.set(0xffffff);
   bodyMaterial.needsUpdate=true;
  },undefined,()=>{});
 }
 const hatchAngle=isCore?CORE_HULL_CUT:HATCH_ANGLE;
 const body=put(skin,spherePanel(radius,hatchAngle,Math.PI,0,TAU,64,128,.035,{smoothSkin:isCore}),bodyMaterial);body.name='continuous-world-shell';
 const hatch=createFloatingShell(skin,m,{radius,angle:hatchAngle,material:id==='lab'?m.white:bodyMaterial,smoothSkin:isCore});
 const site=new T.Group();site.name='surface-site';site.quaternion.copy(q);site.position.copy(SURFACE_NORMAL).multiplyScalar(radius);group.add(site);
 // The switch sits on the fixed shell, below the rim and on the front meridian.
 const latitude=hatchAngle+.22,azimuth=-.46;
 const normal=isCore?CORE_DOCK_NORMAL.clone():V(Math.cos(azimuth)*Math.sin(latitude),Math.cos(latitude),Math.sin(azimuth)*Math.sin(latitude)).applyQuaternion(skinRotation);
 const dock=launchPad(group,normal,Y.clone().applyQuaternion(skinRotation),radius,m,isCore);
 const localDock=normal.clone().applyQuaternion(skinRotation.clone().invert());
 const archiveFrame=new T.Group();archiveFrame.name='archive-frame';archiveFrame.rotation.y=Math.atan2(localDock.x,localDock.z);skin.add(archiveFrame);
 const accents=new T.Group();accents.name='world-landmarks';group.add(accents);let signature=null,coreFinish,animate=()=>{};const transientDecorations=[];
 if(ornaments){if(isCore){
  coreFinish=addCoreSignature(accents,{radius,fixedShell:group,metal:m.metal,copper:m.copper});
 }else if(id==='life'){
  const source=createModel('life'),traveller=source.parts[1].object;traveller.removeFromParent();traveller.children[0].position.x=1.36;traveller.scale.setScalar(.91);accents.add(traveller);transientDecorations.push(traveller);animate=t=>source.update(t);
 }else{
  signature=addWorldSignature(id,group,site);const root=signature.root;accents.attach(root);root.scale.multiplyScalar(id==='connect'?.80:.90);
  const n=V(.54,.70,-.63).normalize().applyQuaternion(q),foot={ai:.17,lab:.24,journey:.30,connect:.21}[id],seat=saddle(accents,n,radius,foot,m),minY=localMinimumY(root);
  root.quaternion.setFromUnitVectors(Y,n);root.position.copy(n).multiplyScalar(seat-minY*root.scale.y+.003);root.userData.mountNormal=n.clone();root.userData.seatRadius=seat;animate=t=>signature.update(t);
 }
 }
 if(id!=='core')for(let i=0;i<7;i++){const a=i*.75+1.8,n=V(Math.cos(a)*.68,-.1+Math.sin(i)*.15,Math.sin(a)*.68).normalize().applyQuaternion(q);if(n.dot(normal)>.93)continue;const node=surfaceFrame(group,n,radius+.002);put(node,new T.BoxGeometry(.08,.009,.05),i%3===0?m.glow:m.metal);ring(node,.011,.001,m.copper,V(.02,.006,0));}
 // Surface hardware is embedded in the sphere, with a different vocabulary for each module.
 if(ornaments&&!['core','life'].includes(id))for(let i=0;i<9;i++){const theta=1.05+(i%3)*.45,phi=i*2.39996,n=V(Math.sin(theta)*Math.cos(phi),Math.cos(theta),Math.sin(theta)*Math.sin(phi)).applyQuaternion(q);if(n.dot(normal)>.90)continue;const mount=surfaceFrame(accents,n,radius+.008);
  if(id==='lab'){cylinder(mount,.067,.011,m.metal);cylinder(mount,.053,.014,m.dark,V(0,.007,0));ring(mount,.052,.002,m.copper,V(0,.016,0));for(let j=0;j<3;j++)put(mount,new T.SphereGeometry(.012,16,12),m.glow,V((j-1)*.025,.018,0));}
  else if(id==='ai'){const node=cylinder(mount,.037,.015,m.metal);cylinder(mount,.021,.019,m.glow,V(0,.006,0));for(const side of [-1,1])put(mount,new T.BoxGeometry(.048,.003,.004),m.copper,V(side*.055,.008,0));}
  else if(id==='journey'){const base=cylinder(mount,.075,.012,mat(0x718665,.04,.78));for(let j=0;j<3;j++){const peak=put(mount,new T.ConeGeometry(.030+j*.005,.07+j*.024,5),j===1?m.white:mat(0x819574,.03,.8),V((j-1)*.034,.035+j*.01,0));peak.rotation.y=j*.7;}}
  else if(id==='connect'){put(mount,new T.BoxGeometry(.115,.014,.085),m.metal);for(let x=0;x<4;x++)for(let z=0;z<3;z++)put(mount,new T.BoxGeometry(.021,.004,.021),m.dark,V((x-1.5)*.025,.010,(z-1)*.025));}
 }
 // The landing switch shares the stationary hull. Other fixtures follow the cap beneath them.
 {
  group.updateWorldMatrix(true,true);const candidates=[...accents.children,...group.children.filter(o=>o!==shell&&o!==site&&o!==accents&&o!==dock.pad)];
  for(const object of candidates){if(transientDecorations.includes(object))continue;const bounds=new T.Box3().setFromObject(object),center=skin.worldToLocal(bounds.getCenter(V()));if(center.y>Math.cos(hatchAngle)*radius+.018)hatch.lid.attach(object);}
 }
 const transientMaterials=[];for(const root of transientDecorations){const copies=new Map();root.traverse(o=>{if(!o.material)return;const copy=m=>{if(!copies.has(m)){const c=m.clone();copies.set(m,c);transientMaterials.push({material:c,opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite});}return copies.get(m);};o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material);});}
 function setArchiveProgress(progress){const hidden=T.MathUtils.smootherstep(progress/.10,0,1),alpha=1-hidden;for(const root of transientDecorations)root.visible=alpha>.001;for(const e of transientMaterials){e.material.opacity=e.opacity*alpha;e.material.transparent=e.transparent||alpha<.999;e.material.depthWrite=e.depthWrite&&alpha>.98;}}
 return{id,group,site,shell,body,hatch,archiveFrame,accents,signature,setArchiveProgress,radius:1.30,groundRadius:radius,cameraRadius:isCore?1.06:radius,landing:dock.point,landingNormal:dock.normal,dock,materials:m,surfaceRadiusAt:()=>radius,
  setFinish(dark){
   if(!coreFinish)return;
   bodyMaterial.roughness=dark?.59:.49;
   bodyMaterial.clearcoat=dark?.14:.23;
   bodyMaterial.bumpScale=dark?.017:.008;
   m.metal.roughness=dark?.33:.40;
   coreFinish.earFinish.roughness=dark?.48:.41;
   coreFinish.beltMetal.roughness=dark?.27:.30;
  },
  update(t){animate(t);},setOpen(p){hatch.apply(p);},
  dispose(){disposed=true;const gs=new Set(),ms=new Set();group.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[])ms.add(m);});gs.forEach(g=>g.dispose());ms.forEach(m=>{for(const key of ['map','roughnessMap','normalMap','bumpMap'])m[key]?.dispose();m.dispose();});}
 };
}
