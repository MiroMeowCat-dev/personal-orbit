import * as T from './assets/three.module.js';
import {spherePanel} from './planet-shell.js?v=11';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),TAU=Math.PI*2;
const ease=x=>T.MathUtils.smootherstep(x,0,1);
/** One sealed pressure lid: unlock, lift entirely clear, then translate on twin rails. */
export function createHatchMechanism(parent,m,{radius=.92,angle=.48,material=m.white}={}){
 const root=new T.Group();root.name='pressure-hatch-mechanism';parent.add(root);
 const rimR=Math.sin(angle)*radius,seatY=Math.cos(angle)*radius;
 const put=(g,geometry,mat,p=V(),name='')=>{const o=new T.Mesh(geometry,mat);o.position.copy(p);o.name=name;g.add(o);return o;};
 const ring=(g,r,t,mat,y,name)=>{const o=put(g,new T.TorusGeometry(r,t,12,128),mat,V(0,y,0),name);o.rotation.x=Math.PI/2;return o;};
 const collar=put(root,new T.LatheGeometry([[rimR-.016,seatY-.050],[rimR+.014,seatY-.050],[rimR+.022,seatY-.005],[rimR+.016,seatY+.008],[rimR-.012,seatY+.008],[rimR-.016,seatY-.050]].map(([r,y])=>new T.Vector2(r,y)),128),m.metal,V(),'machined-aperture-collar');
 ring(root,rimR-.009,.004,m.dark,seatY+.010,'pressure-seal');
 ring(root,rimR+.014,.0022,m.copper,seatY+.010,'collar-edge-inlay');
 const lid=new T.Group();lid.name='single-pressure-lid';root.add(lid);
 put(lid,spherePanel(radius,0,angle-.002,0,TAU,40,128,.025),material,V(),'one-piece-cambered-cover');
 ring(lid,rimR-.005,.0045,m.metal,seatY+.002,'lid-machined-edge');
 ring(lid,rimR-.030,.006,m.dark,seatY-.014,'lid-inner-gasket');
 const backing=put(lid,new T.CylinderGeometry(rimR-.025,rimR-.025,.013,96),m.metal,V(0,seatY-.023,0),'lid-backing-plate');
 for(let i=0;i<12;i++){const a=(i+.5)/12*TAU,bolt=put(lid,new T.CylinderGeometry(.0048,.0048,.003,6),m.dark,V(Math.cos(a)*(rimR-.027),seatY+.014,Math.sin(a)*(rimR-.027)),'captive-fastener');}
 for(const side of [-1,1]){
  const rib=put(lid,new T.BoxGeometry(.65,.012,.014),m.metal,V(0,seatY-.033,side*.15),'underside-stiffener');rib.rotation.y=side*.15;
 }
 const badgeSite=new T.Group();badgeSite.position.y=radius;badgeSite.name='lid-badge-mount';lid.add(badgeSite);
 const bridge=new T.Group();bridge.name='telescopic-twin-rail-bridge';root.add(bridge);
 const rails=[],posts=[];
 for(const z of [-.35,.35]){
  const outer=put(bridge,new T.BoxGeometry(1,.026,.030),m.metal,V(0,0,z),'telescopic-guide-housing');
  const inner=put(bridge,new T.BoxGeometry(1,.012,.015),m.dark,V(0,.018,z),'recessed-linear-track');
  const carriage=put(lid,new T.BoxGeometry(.065,.022,.055),m.white,V(0,seatY-.049,z),'lid-carriage');
  for(const side of [-1,1])put(carriage,new T.CylinderGeometry(.008,.008,.006,16),m.copper,V(side*.023,.013,0),'carriage-bearing');
  rails.push({outer,inner});
  const sleeve=put(root,new T.CylinderGeometry(.016,.020,.12,24),m.dark,V(0,seatY-.095,z),'lift-actuator-sleeve');
  const rod=put(root,new T.CylinderGeometry(.007,.007,1,20),m.metal,V(0,0,z),'lift-actuator-rod');posts.push(rod);
 }
 function apply(progress=0){
  const p=T.MathUtils.clamp(progress,0,1),lift=.27*ease((p-.06)/.32),slide=.98*ease((p-.40)/.60);
  lid.position.set(-slide,lift,0);
  bridge.visible=p>.39;bridge.position.y=seatY+lift-.052;
  for(const {outer,inner} of rails){const len=.11+slide;outer.scale.x=len;outer.position.x=-slide/2;inner.scale.x=len-.025;inner.position.x=-slide/2;}
  posts.forEach(rod=>{const bottom=seatY-.04,top=seatY+lift-.052;rod.position.y=(bottom+top)/2;rod.scale.y=Math.max(.001,top-bottom);rod.visible=lift>.02;});
  return{lift,slide,clear:slide>.90};
 }
 let exteriorMaterials=null;
 function setExteriorAlpha(alpha){
  const assemblies=[lid,bridge,...root.children.filter(o=>o.name.startsWith('lift-actuator'))];
  if(!exteriorMaterials){exteriorMaterials=[];const copies=new Map();for(const assembly of assemblies)assembly.traverse(o=>{if(!o.material)return;const clone=material=>{if(!copies.has(material)){const copy=material.clone();copy.transparent=true;copies.set(material,copy);exteriorMaterials.push({material:copy,opacity:material.opacity,depthWrite:material.depthWrite});}return copies.get(material);};o.material=Array.isArray(o.material)?o.material.map(clone):clone(o.material);});}
  for(const entry of exteriorMaterials){entry.material.opacity=entry.opacity*alpha;entry.material.depthWrite=entry.depthWrite&&alpha>.98;}lid.visible=alpha>.001;if(alpha<.001)bridge.visible=false;
 }
 apply(0);return{root,lid,badgeSite,bridge,apply,setExteriorAlpha};
}
