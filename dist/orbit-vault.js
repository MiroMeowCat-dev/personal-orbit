import * as T from './assets/three.module.js';
import {identityPoint} from './identity.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),TAU=Math.PI*2,ease=x=>T.MathUtils.smootherstep(x,0,1);
export function orbitVaultStage(progress){const p=T.MathUtils.clamp(progress,0,1);return{shell:ease(p/.40)*(1-ease((p-.64)/.36)),reveal:p*p*(3-2*p),inside:p>.001&&p<.999,ready:p===1,stage:p<.4?'lifting':p<.64?'elevator':'sealing'};}
export function createOrbitVault(world,rack){
 const m=world.materials,interior=new T.Group();interior.name='layered-orbital-vault';world.shell.add(interior);const put=(g,geo,mat,p=V())=>{const o=new T.Mesh(geo,mat);o.position.copy(p);g.add(o);return o;},ring=(g,r,t,mat,y)=>{const o=put(g,new T.TorusGeometry(r,t,10,96),mat,V(0,y,0));o.rotation.x=Math.PI/2;return o;};
 for(const [r,y,h] of [[.76,-.015,.13],[.62,-.21,.19],[.43,-.43,.17]]){
  put(interior,new T.CylinderGeometry(r,r,h,80,1,true),m.dark,V(0,y,0));ring(interior,r,.008,m.metal,y+h/2);ring(interior,r,.004,m.copper,y-h/2);
  for(let i=0;i<18;i++){const a=i/18*TAU,o=put(interior,new T.BoxGeometry(.015,h-.012,.027),i%3?m.metal:m.glow,V(Math.cos(a)*r,y,Math.sin(a)*r));o.rotation.y=-a;}
 }
 put(interior,new T.CylinderGeometry(.41,.38,.028,64),m.metal,V(0,-.53,0));put(interior,new T.CylinderGeometry(.17,.22,.34,64),m.dark,V(0,-.25,0));ring(interior,.21,.018,m.glow,-.10);
 const elevator=new T.Group();interior.add(elevator);put(elevator,new T.CylinderGeometry(.32,.32,.020,72),m.metal);ring(elevator,.30,.006,m.copper,.014);
 for(let i=0;i<12;i++){const a=i/12*TAU,bank=new T.Group();bank.position.set(Math.cos(a)*.51,-.22,Math.sin(a)*.51);bank.rotation.y=-a;interior.add(bank);put(bank,new T.BoxGeometry(.06,.14,.085),m.dark);for(let j=0;j<4;j++)put(bank,new T.BoxGeometry(.063,.006,.073),j===1?m.glow:m.metal,V(0,-.046+j*.030,0));}
 const shellInsignia=world.archiveInsignia,port=shellInsignia??new T.Group();
 if(!shellInsignia){
  port.name=world.id+'-vault-entrance';port.userData.archivePort=world.id;world.hatch.badgeSite.add(port);put(port,new T.CylinderGeometry(.075,.078,.012,64),m.white,V(0,.009,0));ring(port,.065,.002,m.copper,.017);
  const ink=new T.MeshBasicMaterial({color:0x263b37}),markPoints=[];for(let i=0;i<=128;i++){const p=identityPoint(i/128*TAU);markPoints.push(V(p.x*.026,.018,-p.y*.026));}put(port,new T.TubeGeometry(new T.CatmullRomCurve3(markPoints),128,.0009,6,false),ink);
  put(port,new T.CylinderGeometry(.0082,.0082,.0015,40),m.white,V(0,.019,0));ring(port,.0082,.00065,ink,.020);const crossing=[];for(let i=0;i<=24;i++){const p=identityPoint(-.24+i/24*.48);crossing.push(V(p.x*.026,.021,-p.y*.026));}put(port,new T.TubeGeometry(new T.CatmullRomCurve3(crossing),32,.0009,6,false),ink);
 }
 const light=new T.PointLight(0xabcfc4,.45,2.6,1.5);light.position.y=.2;interior.add(light);
 function apply(progress,time=0){const s=orbitVaultStage(progress);world.setOpen(s.shell);world.setArchiveProgress?.(progress);interior.visible=s.inside;rack.group.visible=progress>.001;rack.setReveal(s.reveal);elevator.position.y=T.MathUtils.lerp(-.26,.53,Math.sin(Math.PI*s.reveal/2));port.visible=true;return s;}
 apply(0);return{port,interior,apply,hide(){interior.visible=false;rack.group.visible=false;if(!shellInsignia)port.visible=false;},reset(){rack.reset();apply(0);},dispose(){}};
}
