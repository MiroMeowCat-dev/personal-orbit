import * as T from './assets/three.module.js';
import {createFlightHardware} from './ship-hardware.js?v=14';
import {createHullSkin,hullRadiusAt as radiusAt,inGearAperture,GEAR_BAY} from './ship-shell.js?v=14';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),TAU=Math.PI*2;
/** Original MM-C orbital shuttle. Coordinates retain the journey's .443 foot contact. */
export function createStarship(){
 const group=new T.Group();group.name='MM-C / ORBITER 02';group.userData.spacecraft='MM-C orbital vehicle / 3 vacuum + 3 sea-level';
 const ceramic=new T.MeshPhysicalMaterial({color:0xe7e5dc,metalness:.24,roughness:.30,clearcoat:.42});
 const graphite=new T.MeshPhysicalMaterial({color:0x182a2e,metalness:.35,roughness:.46,clearcoat:.15});
 const alloy=new T.MeshPhysicalMaterial({color:0x8b9b99,metalness:.84,roughness:.30});
 const brass=new T.MeshStandardMaterial({color:0xb89a66,metalness:.78,roughness:.34});
 const glass=new T.MeshPhysicalMaterial({color:0x10272d,metalness:.53,roughness:.15,clearcoat:1});
 const glow=new T.MeshStandardMaterial({color:0xade1da,emissive:0x70c5bc,emissiveIntensity:.65,roughness:.25});
 const put=(root,g,m,p=V(),name='')=>{const mesh=new T.Mesh(g,m);mesh.position.copy(p);mesh.name=name;root.add(mesh);return mesh;};
 put(group,createHullSkin(),ceramic,V(),'continuous-ceramic-hull');
 // A flush graphite belly follows the same ogive, rather than floating tile studs.
 put(group,createHullSkin(.00045,Math.PI*.55,Math.PI*.90,64),graphite,V(),'integrated-thermal-belly');
 for(const y of [-.339,-.155,.11,.20]){
  const r=radiusAt(y)+.0007,material=y===-.339?brass:alloy;
  if(y>GEAR_BAY.bottom&&y<GEAR_BAY.top){const edges=[0,TAU];for(let i=0;i<4;i++)for(const side of [-1,1])edges.push(Math.PI/4+i*Math.PI/2+side*GEAR_BAY.halfAngle);edges.sort((a,b)=>a-b);for(let i=0;i<edges.length-1;i++){const a=edges[i],b=edges[i+1];if(inGearAperture(y,(a+b)/2))continue;const points=Array.from({length:33},(_,j)=>{const angle=T.MathUtils.lerp(a,b,j/32);return V(Math.sin(angle)*r,y,Math.cos(angle)*r);});put(group,new T.TubeGeometry(new T.CatmullRomCurve3(points),32,.00065,6,false),material,V(),'aperture-trimmed-hull-joint');}}
  else{const ring=put(group,new T.TorusGeometry(r,.00065,6,96),material,V(0,y,0),'flush-hull-joint');ring.rotation.x=Math.PI/2;}
 }
 // Four long panel lines follow the curved skin without changing its silhouette.
 for(const a of [.38,1.05,4.90,5.65]){
  const intervals=inGearAperture(-.20,a)?[[-.33,GEAR_BAY.bottom],[GEAR_BAY.top,.35]]:[[-.33,.35]];
  for(const [lo,hi]of intervals){const path=new T.CatmullRomCurve3(Array.from({length:65},(_,i)=>{const y=T.MathUtils.lerp(lo,hi,i/64),r=radiusAt(y)+.00075;return V(Math.sin(a)*r,y,Math.cos(a)*r);}));put(group,new T.TubeGeometry(path,64,.00042,4,false),alloy,V(),'longitudinal-panel-joint');}
 }
 const curvedPatch=(y0,y1,a0,a1,material,name,offset=.001)=>put(group,new T.LatheGeometry(Array.from({length:24},(_,i)=>{const y=T.MathUtils.lerp(y0,y1,i/23);return new T.Vector2(radiusAt(y)+offset,y);}),24,a0,a1-a0),material,V(),name);
 // Twin recessed optical apertures give the craft a restrained feline identity.
 for(const side of [-1,1]){
  const a=side<0?TAU-.25:.07;
  curvedPatch(.205,.257,a,a+.18,alloy,'optics-frame',.0010);
  curvedPatch(.211,.251,a+.018,a+.162,glass,'navigation-optics',.0015);
 }
 curvedPatch(-.095,-.052,-.16,.16,alloy,'service-hatch-frame',.0009);
 curvedPatch(-.091,-.056,-.14,.14,graphite,'flush-service-hatch',.0014);
 for(const a of [-.115,.115]){const r=radiusAt(-.073)+.002;put(group,new T.SphereGeometry(.0014,8,6),brass,V(Math.sin(a)*r,-.073,Math.cos(a)*r),'hatch-latch');}
 graphite.side=T.DoubleSide;
 const hardware=createFlightHardware(group,{ceramic,graphite,alloy,brass,glass,glow});
 let badgeTexture;
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=1024;c.height=256;const x=c.getContext('2d');x.fillStyle='#213438';x.font='600 90px sans-serif';x.textAlign='center';x.fillText('MM-C',512,116);x.font='500 25px sans-serif';x.fillText('O R B I T E R   0 2',512,170);
  badgeTexture=new T.CanvasTexture(c);badgeTexture.colorSpace=T.SRGBColorSpace;put(group,new T.PlaneGeometry(.061,.01525),new T.MeshBasicMaterial({map:badgeTexture,transparent:true,depthWrite:false}),V(0,.012,.082),'MM-C-hull-inscription');
 }
 const navigation=[];for(const side of [-1,1])navigation.push(put(group,new T.SphereGeometry(.0023,12,8),glow,V(side*.075,.12,.017),'navigation-light'));
 return{group,bottom:.443,hardware,update(t,throttle=0,landing=false,control={}){navigation.forEach(o=>o.scale.setScalar(1));return hardware.update(t,throttle,landing,control);},
  dispose(){const gs=new Set(),ms=new Set();group.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[])ms.add(m);});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());badgeTexture?.dispose();}};
}
