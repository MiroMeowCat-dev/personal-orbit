import * as T from './assets/three.module.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),smooth=x=>{const t=T.MathUtils.clamp(x,0,1);return t*t*(3-2*t);};
/** Transfer stays outside the destination sphere; final descent follows its landing normal. */
export function createWorldFlightPath({start,target,landing,normal,groundRadius=.8}){
 let launch;
 const candidates=[V(.35,.55,2.8),V(-1.5,1.2,2.8),V(1.5,1.2,2.8),V(0,2.2,1.8)];
 for(const offset of candidates){const end=start.clone().add(offset),curve=new T.CubicBezierCurve3(start,start.clone().add(V(0,.3,.75)),end.clone().add(V(0,-.2,-.3)),end);launch=curve;let clear=true;for(let k=0;k<=100;k++)if(curve.getPoint(k/100).distanceTo(target)<groundRadius+.10){clear=false;break;}if(clear)break;}
 const launchEnd=launch.getPoint(1),entry=landing.clone().addScaledVector(normal,2.7),cruiseEnd=landing.clone().addScaledVector(normal,.86),forward=normal.clone().negate(),descent=new T.CubicBezierCurve3(cruiseEnd,cruiseEnd.clone().addScaledVector(normal,-.16),landing.clone().addScaledVector(normal,.22),landing);
 const radialStart=launchEnd.clone().sub(target),radialEnd=entry.clone().sub(target),turn=new T.Quaternion().setFromUnitVectors(radialStart.clone().normalize(),radialEnd.clone().normalize());
 const transfer=t=>{const k=smooth(t),q=new T.Quaternion().slerp(turn,k);return radialStart.clone().normalize().applyQuaternion(q).multiplyScalar(T.MathUtils.lerp(radialStart.length(),radialEnd.length(),k)).add(target);};
 return{sample(p){if(p<.2){const t=(p/.2)**2;return{position:launch.getPoint(t),direction:launch.getTangent(t).normalize()};}if(p<.39){const t=(p-.2)/.19,direction=transfer(Math.min(1,t+.001)).sub(transfer(Math.max(0,t-.001))).normalize().lerp(forward,smooth((t-.8)/.2)).normalize();return{position:transfer(t),direction};}if(p<.69)return{position:entry.clone().lerp(cruiseEnd,(p-.39)/.30),direction:forward.clone()};const t=smooth((p-.69)/.31);return{position:descent.getPoint(t),direction:descent.getTangent(t).normalize()};}};
}
