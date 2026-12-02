import * as T from './assets/three.module.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0),clamp=T.MathUtils.clamp;
export const ease=x=>{const t=clamp(x,0,1);return t*t*t*(t*(t*6-15)+10);};
/** One continuous, arc-length sampled flight. The endpoint normals also define takeoff and touchdown. */
export function createJourneyPath({start,source,sourceNormal,sourceRadius,target,landing,normal,targetRadius,initialQuaternion=null,arrivalFrame=null,obstacles=[]}){
 const bodies=[{center:source,radius:sourceRadius},{center:target,radius:targetRadius},...obstacles];
 let curve,selected=0,minClearance=Infinity;
 for(let attempt=0;attempt<12;attempt++){
  const lift=1.6+attempt*.45,exit=start.clone().addScaledVector(sourceNormal,lift);
  const approach=arrivalFrame?arrivalFrame.tangent.clone().negate():normal;
  const entry=landing.clone().addScaledVector(approach,1.8+attempt*.20);
  const points=[start,start.clone().addScaledVector(sourceNormal,.25),start.clone().addScaledVector(sourceNormal,.70),exit];
  // Cross the actual gap between worlds instead of circling the destination on a distant arc.
  const bow=sourceNormal.clone().add(normal);if(bow.lengthSq()<.01)bow.set(0,1,0);bow.normalize();
  for(const t of [.20,.45,.70])points.push(exit.clone().lerp(entry,t).addScaledVector(bow,Math.sin(t*Math.PI)*(.25+attempt*.12)));
  points.push(entry,landing.clone().addScaledVector(approach,.68),landing.clone().addScaledVector(approach,.20),landing);
  curve=new T.CatmullRomCurve3(points,false,'centripetal');curve.arcLengthDivisions=1600;
  let valid=true,clear=Infinity;
  for(let j=0;j<=800;j++){const p=curve.getPointAt(j/800),gap=Math.min(...bodies.map(b=>p.distanceTo(b.center)-b.radius));clear=Math.min(clear,gap);if(gap<-.005){valid=false;break;}}
  selected=attempt;minClearance=clear;if(valid)break;
 }
 // For opposing surface normals, repair the entire dense route before deriving transport frames.
 // The radial margin grows away from touchdown; endpoints retain their exact pad contact.
 if(minClearance<.04){for(let pass=0;pass<3;pass++){const points=[];for(let i=0;i<=1800;i++){const p=curve.getPoint(i/1800),edge=Math.min(p.distanceTo(start),p.distanceTo(landing)),margin=.09+.30*ease(edge/1.25);for(const {center,radius:r} of bodies){const d=p.clone().sub(center),length=d.length();if(length<r+margin)p.copy(center).addScaledVector(length>1e-8?d.divideScalar(length):sourceNormal,r+margin);}points.push(p);}points[0].copy(start);points[points.length-1].copy(landing);curve=new T.CatmullRomCurve3(points,false,'centripetal');curve.arcLengthDivisions=3600;}
  minClearance=Infinity;for(let i=0;i<=2400;i++){const p=curve.getPoint(i/2400);minClearance=Math.min(minClearance,...bodies.map(b=>p.distanceTo(b.center)-b.radius));}}
 const total=curve.getLength(),duration=clamp(9.1+total*.09,9.8,12)+2.6;
 const startN=sourceNormal.clone(),endN=normal.clone(),firstLength=Math.min(.28,Math.max(.10,(2.3+selected*.45)/total)),lastLength=Math.max(firstLength+.15,1-(2.7+selected*.2)/total);
 // Monotone cubic time-to-distance interpolation: smooth speed at the handoffs.
 const insertionRate=arrivalFrame?arrivalFrame.speed*duration/total:0;
 const tailWindow=Math.min(.22,.25/Math.max(insertionRate,.01));
 const tailDistance=clamp(insertionRate*tailWindow*.82,.04,.22);
 const keys=arrivalFrame?[0,.014,.26,.62,1-tailWindow,1]:[0,.014,.28,.72,.99,1];
 const values=arrivalFrame?[0,0,firstLength,1-tailDistance-.24,1-tailDistance,1]:[0,0,firstLength,lastLength,1,1];
 const slopes=values.slice(0,-1).map((v,i)=>(values[i+1]-v)/(keys[i+1]-keys[i]));
 const m=values.map((v,i)=>i===values.length-1?insertionRate:i===0||slopes[i-1]*slopes[i]<=0?0:2*slopes[i-1]*slopes[i]/(slopes[i-1]+slopes[i]));
 function distanceAt(p){let i=0;while(i<keys.length-2&&p>keys[i+1])i++;const h=keys[i+1]-keys[i],t=clamp((p-keys[i])/h,0,1),t2=t*t,t3=t2*t;return clamp((2*t3-3*t2+1)*values[i]+(t3-2*t2+t)*h*m[i]+(-2*t3+3*t2)*values[i+1]+(t3-t2)*h*m[i+1],0,1);}
 const frameReference=initialQuaternion?V(0,0,1).applyQuaternion(initialQuaternion):V(1,0,0);if(Math.abs(frameReference.dot(startN))>.9)frameReference.set(0,0,1);
 // Parallel transport avoids the roll reversal of a world-axis cross-product rig.
 const frames=[],frameCount=1600;let previousDirection=curve.getTangentAt(0).normalize(),z=frameReference.clone().addScaledVector(previousDirection,-frameReference.dot(previousDirection)).normalize();
 for(let i=0;i<=frameCount;i++){const direction=curve.getTangentAt(i/frameCount).normalize(),transport=new T.Quaternion().setFromUnitVectors(previousDirection,direction);z.applyQuaternion(transport);z.addScaledVector(direction,-z.dot(direction)).normalize();const x=direction.clone().cross(z).normalize();z=x.clone().cross(direction).normalize();frames.push(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,direction,z)));previousDirection=direction;}
 const endZ=V(0,0,1).applyQuaternion(frames.at(-1)).addScaledVector(endN,-V(0,0,1).applyQuaternion(frames.at(-1)).dot(endN)).normalize(),endX=endN.clone().cross(endZ).normalize(),upright=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(endX,endN,endX.clone().cross(endN).normalize()));
 const orientationFrames=[],timeSteps=1800;let previousQ=initialQuaternion?initialQuaternion.clone():frames[0].clone();const launchQuaternion=previousQ.clone();
 for(let i=0;i<=timeSteps;i++){
  const p=i/timeSteps,u=distanceAt(p),f=u*frameCount,index=Math.min(frameCount-1,Math.floor(f)),transport=frames[index].clone().slerp(frames[index+1],f-index);
  // Cruise follows the actual route; rotate back upright only for powered touchdown.
  const desired=launchQuaternion.clone().slerp(transport,ease((p-.16)/.20));
  if(p>.76)desired.slerp(arrivalFrame?.quaternion??upright,ease((p-.76)/.18));
  previousQ.rotateTowards(desired,32/timeSteps);orientationFrames.push(previousQ.clone());
 }
 function sample(p){const u=distanceAt(p),position=curve.getPointAt(u),f=clamp(p,0,1)*timeSteps,index=Math.min(timeSteps-1,Math.floor(f)),quaternion=orientationFrames[index].clone().slerp(orientationFrames[index+1],f-index),direction=Y.clone().applyQuaternion(quaternion);return{position,direction,quaternion,u,followUp:startN,followFront:V(0,0,1).applyQuaternion(launchQuaternion),followRight:V(1,0,0).applyQuaternion(launchQuaternion),clearance:Math.min(position.distanceTo(source)-sourceRadius,position.distanceTo(target)-targetRadius)};}
 return{sample,curve,total,duration,minClearance,attempt:selected};
}
