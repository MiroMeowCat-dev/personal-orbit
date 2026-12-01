import * as T from './assets/three.module.js';
import {identityPoint} from './identity.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),TAU=Math.PI*2;
const ease=x=>{const t=T.MathUtils.clamp(x,0,1);return t*t*t*(t*(t*6-15)+10);};
export function createPlanetArchive(world,rack){
 const m=world.materials,put=(root,g,mat,p=V())=>{const o=new T.Mesh(g,mat);o.position.copy(p);root.add(o);return o;},port=new T.Group();world.hatch.badgeSite.add(port);port.name='archive-port';port.userData.archivePort=world.id;
 put(port,new T.CylinderGeometry(.075,.078,.012,64),m.white,V(0,.009,0));const ring=put(port,new T.TorusGeometry(.065,.002,8,96),m.copper,V(0,.017,0));ring.rotation.x=Math.PI/2;
 const ink=new T.MeshBasicMaterial({color:0x263b37});const markPoints=[];for(let i=0;i<=128;i++){const p=identityPoint(i/128*TAU);markPoints.push(V(p.x*.026,.018,-p.y*.026));}put(port,new T.TubeGeometry(new T.CatmullRomCurve3(markPoints),128,.0009,6,false),ink);put(port,new T.CylinderGeometry(.0082,.0082,.0015,40),m.white,V(0,.019,0));const orb=put(port,new T.TorusGeometry(.0082,.00065,6,48),ink,V(0,.020,0));orb.rotation.x=Math.PI/2;const crossing=[];for(let i=0;i<=24;i++){const p=identityPoint(-.24+i/24*.48);crossing.push(V(p.x*.026,.021,-p.y*.026));}put(port,new T.TubeGeometry(new T.CatmullRomCurve3(crossing),32,.0009,6,false),ink);
 const interior=new T.Group();interior.name='layered-archive-vault';world.site.add(interior);interior.visible=false;
 // Stacked, closed structural levels: an aperture collar, recessed service deck and engine room.
 for(const [r,y,h] of [[.50,-.19,.07],[.44,-.28,.09],[.36,-.39,.11]]){
  put(interior,new T.CylinderGeometry(r,r,h,80,1,true),m.dark,V(0,y,0));
  for(const edge of [-1,1]){const o=put(interior,new T.TorusGeometry(r,.005,8,96),m.metal,V(0,y+edge*h/2,0));o.rotation.x=Math.PI/2;}
  for(let i=0;i<16;i++){const a=i/16*TAU;const strut=put(interior,new T.BoxGeometry(.008,h,.012),i%4===0?m.copper:m.metal,V(Math.cos(a)*(r-.006),y,Math.sin(a)*(r-.006)));strut.rotation.y=-a;}
 }
 put(interior,new T.CylinderGeometry(.35,.35,.020,72),m.white,V(0,-.45,0));put(interior,new T.CylinderGeometry(.12,.16,.13,48),m.metal,V(0,-.375,0));
 for(let i=0;i<10;i++){const a=i/10*TAU,bank=new T.Group();bank.position.set(Math.cos(a)*.30,-.38,Math.sin(a)*.30);bank.rotation.y=-a;interior.add(bank);put(bank,new T.BoxGeometry(.035,.13,.08),m.dark);for(let j=0;j<5;j++)put(bank,new T.BoxGeometry(.037,.005,.063),j===2?m.glow:m.metal,V(0,-.05+j*.022,0));}
 for(const x of [-.19,.19])for(const z of [-.14,.14]){put(interior,new T.CylinderGeometry(.009,.012,.36,12),m.metal,V(x,-.18,z));put(interior,new T.BoxGeometry(.024,.012,.028),m.copper,V(x,-.015,z));}
 const elevator=put(interior,new T.BoxGeometry(.46,.014,.40),m.white,V(0,-.24,0));for(const x of [-.218,.218])put(elevator,new T.BoxGeometry(.004,.005,.37),m.copper,V(x,.008,0));
 const light=new T.PointLight(0xc8ede0,.35,1.8,1.4);light.position.set(0,-.14,0);interior.add(light);
 function apply(progress,time=0){const p=T.MathUtils.clamp(progress,0,1),doors=ease(p/.66),lift=ease((p-.68)/.32);world.setOpen(doors);world.hatch.setExteriorAlpha(1-ease((p-.72)/.26));port.visible=true;port.position.y=0;interior.visible=p>.08;rack.group.visible=p>.68;rack.group.position.set(0,-.26+.31*lift,0);elevator.position.y=-.27+.31*lift;rack.setReveal?.(lift);return{ready:p===1,doors,lift};}
 // Capture the original material opacities before overview/flight fades touch this world.
 world.hatch.setExteriorAlpha(1);
 return{port,interior,apply,hide(){port.visible=false;interior.visible=false;rack.group.visible=false;},reset(){apply(0);rack.reset();},dispose(){}};
}
