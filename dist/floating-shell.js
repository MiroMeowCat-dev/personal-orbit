import * as T from './assets/three.module.js';
import {spherePanel} from './planet-shell.js?v=26';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),TAU=Math.PI*2;
/** The upper hemisphere translates along its own polar axis; no inward hinges or side rails. */
export function createFloatingShell(parent,m,{radius=.92,angle=1.425,material=m.white,smoothSkin=false}={}){
 const root=new T.Group(),lid=new T.Group(),badgeSite=new T.Group();root.name='floating-hemisphere';lid.name='floating-upper-shell';parent.add(root);root.add(lid);
 const put=(g,geometry,mat,p=V(),name='')=>{const o=new T.Mesh(geometry,mat);o.position.copy(p);o.name=name;g.add(o);return o;},rim=Math.sin(angle)*radius,seat=Math.cos(angle)*radius;
 const ring=(g,r,t,mat,y)=>{const o=put(g,new T.TorusGeometry(r,t,10,128),mat,V(0,y,0));o.rotation.x=Math.PI/2;return o;};
 put(lid,spherePanel(radius,0,angle-(smoothSkin?0:.001),0,TAU,48,128,.035,{smoothSkin}),material,V(),'continuous-upper-hemisphere');
 ring(lid,rim-.012,.006,m.metal,seat-.004);ring(lid,rim-.033,.004,m.dark,seat-.015);
 put(lid,new T.CylinderGeometry(rim-.037,rim-.037,.015,96),m.dark,V(0,seat-.024,0),'recessed-cap-backing');
 for(const r of [.22,.46,.68])ring(lid,r,.005,m.metal,seat-.034);
 for(let i=0;i<12;i++){const a=i/12*TAU,beam=put(lid,new T.BoxGeometry(rim-.11,.012,.018),m.metal,V(Math.cos(a)*(rim-.11)/2,seat-.040,Math.sin(a)*(rim-.11)/2));beam.rotation.y=-a;put(lid,new T.CylinderGeometry(.005,.005,.006,6),m.copper,V(Math.cos(a)*(rim-.05),seat-.034,Math.sin(a)*(rim-.05)));}
 ring(root,rim-.013,.005,m.metal,seat-.012);ring(root,rim-.035,.003,m.glow,seat-.024);
 badgeSite.name='lid-badge-mount';badgeSite.position.y=radius;lid.add(badgeSite);
 let progress=0;function apply(p=0){progress=T.MathUtils.clamp(p,0,1);lid.position.y=1.12*progress;return{lift:lid.position.y,slide:0,clear:progress>.99};}
 // Materials stay opaque: the cap physically returns after the files have cleared the globe.
 return{root,lid,badgeSite,rimHeight:seat,bridge:new T.Group(),apply,setExteriorAlpha(){},get progress(){return progress;}};
}
