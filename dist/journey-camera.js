import * as T from './assets/three.module.js';
import {ease} from './journey.js?v=23';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const FORWARD=V(0,0,-1),SHIP_NOSE=V(0,1,0),SHIP_UP=V(0,0,1);
const {clamp,lerp}=T.MathUtils;
const windowProgress=(p,start,end)=>clamp((p-start)/(end-start),0,1);

function lookingAt(position,focus,up,fov){
 const quaternion=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(position,focus,up));
 return{position,quaternion,focus,fov};
}

// Constant speed through the middle, with matching velocities at both joins.
function steady(t){
 const ramp=.16;
 if(t<ramp)return t*t/(2*ramp*(1-ramp));
 if(t>1-ramp)return 1-(1-t)**2/(2*ramp*(1-ramp));
 return(t-ramp/2)/(1-ramp);
}

function sweepPosition(center,from,to,t,logRadius=false){
 const a=from.clone().sub(center),b=to.clone().sub(center),r0=a.length(),r1=b.length();
 a.normalize();b.normalize();
 const swing=new T.Quaternion().setFromUnitVectors(a,b);
 const radius=logRadius?Math.exp(lerp(Math.log(r0),Math.log(r1),t)):lerp(r0,r1,t);
 return a.applyQuaternion(new T.Quaternion().slerp(swing,t)).multiplyScalar(radius).add(center);
}

function padSide(normal,pad,reference){
 const side=reference.position.clone().sub(pad).projectOnPlane(normal);
 if(side.lengthSq()<.01)side.copy(V(1,0,0).applyQuaternion(reference.quaternion)).projectOnPlane(normal);
 return side.normalize();
}

function padLens(anchor,point,normal,side,mobile){
 const position=anchor.clone().addScaledVector(normal,.32).addScaledVector(side,mobile?.85:.65);
 const focus=point.position.clone().addScaledVector(normal,.025);
 return lookingAt(position,focus,normal,48);
}

function fromShip(point,local){
 const position=local.position.clone().applyQuaternion(point.quaternion).add(point.position);
 const quaternion=point.quaternion.clone().multiply(local.quaternion);
 const focus=local.focus.clone().applyQuaternion(point.quaternion).add(point.position);
 return{position,quaternion,focus,fov:local.fov};
}

function blendLens(a,b,position,quaternion,t){
 const range=lerp(a.position.distanceTo(a.focus),b.position.distanceTo(b.focus),t);
 const focus=FORWARD.clone().applyQuaternion(quaternion).multiplyScalar(range).add(position);
 return{position,quaternion,focus,fov:lerp(a.fov,b.fov,t)};
}

function aim(rotation,position,focus){
 const before=FORWARD.clone().applyQuaternion(rotation),after=focus.clone().sub(position).normalize();
 return new T.Quaternion().setFromUnitVectors(before,after).multiply(rotation);
}

// Transport the camera frame around the ship, then add only the roll needed to meet the next shot.
function trackingTransition(path,from,to,start,end){
 const firstPoint=path.sample(start),lastPoint=path.sample(end);
 const first=from(firstPoint,start),last=to(lastPoint,end);
 const initialRay=first.position.clone().sub(firstPoint.position).normalize();
 const finalRay=last.position.clone().sub(lastPoint.position).normalize();
 const swing=new T.Quaternion().setFromUnitVectors(initialRay,finalRay);
 const transported=aim(swing.clone().multiply(first.quaternion),last.position,last.focus);
 const delta=transported.invert().multiply(last.quaternion);
 if(delta.w<0)delta.set(-delta.x,-delta.y,-delta.z,-delta.w);
 const roll=2*Math.atan2(delta.z,delta.w);
 const firstInverse=first.quaternion.clone().invert(),lastInverse=last.quaternion.clone().invert();
 return(point,p)=>{
  const t=windowProgress(p,start,end),travel=steady(t),a=from(point,p),b=to(point,p);
  const partial=new T.Quaternion().slerp(swing,travel);
  // Attach to the velocity of the moving views near each end, while keeping the central sweep fixed.
  const motion=new T.Quaternion();
  if(t<.42)motion.slerp(a.quaternion.clone().multiply(firstInverse),1-ease(t/.42));
  if(t>.58)motion.slerp(b.quaternion.clone().multiply(lastInverse),ease((t-.58)/.42));
  const distance=lerp(a.position.distanceTo(point.position),b.position.distanceTo(point.position),travel);
  const position=initialRay.clone().applyQuaternion(partial).applyQuaternion(motion).multiplyScalar(distance).add(point.position);
  const focus=a.focus.clone().lerp(b.focus,travel);
  const rotation=motion.multiply(partial).multiply(first.quaternion);
  rotation.multiply(new T.Quaternion().setFromAxisAngle(SHIP_UP,roll*travel));
  const quaternion=aim(rotation,position,focus);
  return{position,quaternion,focus,fov:lerp(a.fov,b.fov,travel)};
 };
}

const LANDING_RELEASE=.66,LANDING_OUTSIDE=.82;
function createLandingLens(path,mounted,final,normal,up,mobile){
 const pointAtRelease=path.sample(LANDING_RELEASE),attached=mounted(pointAtRelease);
 const startOffset=attached.position.clone().sub(pointAtRelease.position);
 const finalForward=FORWARD.clone().applyQuaternion(final.quaternion);
 const right=finalForward.clone().cross(up);
 const distance=mobile?1.16:.98;
 const outsideOffset=finalForward.clone().multiplyScalar(-distance);

 const startForward=FORWARD.clone().applyQuaternion(attached.quaternion);
 const startYaw=Math.atan2(startForward.dot(right),startForward.dot(finalForward));
 const startPitch=Math.asin(clamp(startForward.dot(up),-1,1));

 const mountSide=startOffset.clone().projectOnPlane(startForward).normalize();
 const exitSide=mountSide.clone().projectOnPlane(finalForward);
 if(exitSide.lengthSq()<.01)exitSide.copy(up);
 exitSide.normalize();
 const depart=startOffset.clone().addScaledVector(mountSide,.28);
 const settle=outsideOffset.clone().multiplyScalar(.66).addScaledVector(exitSide,.27);

 return(point,p)=>{
  if(p<LANDING_OUTSIDE){
   const t=windowProgress(p,LANDING_RELEASE,LANDING_OUTSIDE),s=steady(t),remain=1-s;
   const start=startOffset.clone();
   // Keep the original mount velocity at the handoff, then leave the ship's rotation behind.
   if(t<.32)start.lerp(mounted(point).position.sub(point.position),1-ease(t/.32));
   const position=start.multiplyScalar(remain**3)
    .addScaledVector(depart,3*remain**2*s).addScaledVector(settle,3*remain*s**2)
    .addScaledVector(outsideOffset,s**3).add(point.position).addScaledVector(normal,.025*s);

   // Turn by the shortest yaw and pitch with the same screen up as the exterior shot.
   const yaw=startYaw*remain,pitch=startPitch*remain;
   const direction=finalForward.clone().multiplyScalar(Math.cos(yaw)*Math.cos(pitch))
    .addScaledVector(right,Math.sin(yaw)*Math.cos(pitch)).addScaledVector(up,Math.sin(pitch));
   const range=lerp(attached.position.distanceTo(attached.focus),distance,s);
   const focus=position.clone().addScaledVector(direction,range);
   return{...lookingAt(position,focus,up,lerp(attached.fov,48,s)),lockUp:up,phase:'arrival'};
  }

  // The exterior shot shares the exact axes of the settled view. Track the ship and widen along that axis.
  const t=ease(windowProgress(p,LANDING_OUTSIDE,1));
  const focus=point.position.clone().addScaledVector(normal,.025).lerp(final.focus,t);
  const range=lerp(distance,final.position.distanceTo(final.focus),t);
  const position=focus.clone().addScaledVector(finalForward,-range);
  return{position,focus,quaternion:final.quaternion.clone(),fov:lerp(48,final.fov,t),lockUp:up,phase:'landing'};
 };
}

export function createJourneyCamera({path,initial,final,source,sourceNormal,targetNormal,mobile=false,rocketScale=.22}){
 const first=path.sample(0);
 const launchSide=padSide(sourceNormal,first.position,initial);
 const launchLens=(point,p)=>{
  const anchor=first.position.clone().lerp(point.position,ease(windowProgress(p,.04,.13)));
  return padLens(anchor,point,sourceNormal,launchSide,mobile);
 };
 const startLens=launchLens(first,0);
 const sourceLook=FORWARD.clone().applyQuaternion(initial.quaternion)
  .multiplyScalar(initial.position.distanceTo(first.position)).add(initial.position);
 const facingAtPad=startLens.focus.clone().sub(startLens.position).normalize();
 const startForward=FORWARD.clone().applyQuaternion(initial.quaternion);
 const aimedAtPad=new T.Quaternion().setFromUnitVectors(startForward,facingAtPad).multiply(initial.quaternion);
 const padRoll=aimedAtPad.invert().multiply(startLens.quaternion);
 if(padRoll.w<0)padRoll.set(-padRoll.x,-padRoll.y,-padRoll.z,-padRoll.w);

 const rear=lookingAt(V(mobile?.22:.25,-.71,.32),V(0,.027,0),SHIP_UP,49);
 const mount=V(.045,.12,.13).multiplyScalar(rocketScale);
 const onboard=lookingAt(mount,mount.clone().addScaledVector(SHIP_NOSE,1.8),SHIP_UP,63);
 const arrivalUp=V(0,1,0).applyQuaternion(final.quaternion);
 const rawRelease=fromShip(path.sample(LANDING_RELEASE),onboard);
 const level=lookingAt(rawRelease.position,rawRelease.focus,arrivalUp,rawRelease.fov).quaternion;
 const bank=level.invert().multiply(rawRelease.quaternion);
 if(bank.w<0)bank.set(-bank.x,-bank.y,-bank.z,-bank.w);
 const levelRoll=-2*Math.atan2(bank.z,bank.w);
 // Settle the horizon as part of the existing mount turn, so departure starts level.
 const leveled={...onboard,quaternion:onboard.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(SHIP_UP,levelRoll))};
 const follow=point=>fromShip(point,rear),mounted=point=>fromShip(point,leveled);
 const switchToFollow=trackingTransition(path,launchLens,follow,.16,.33);
 const landing=createLandingLens(path,mounted,final,targetNormal,arrivalUp,mobile);

 function moveAlongShip(point,t){
  const rotation=rear.quaternion.clone().slerp(onboard.quaternion,t).multiply(new T.Quaternion().setFromAxisAngle(SHIP_UP,levelRoll*t));
  const local=blendLens(rear,onboard,rear.position.clone().lerp(onboard.position,t),
   rotation,t);
  return fromShip(point,local);
 }

 function approach(p){
  const t=ease(p),position=sweepPosition(source,initial.position,startLens.position,t,true);
  const focus=sourceLook.clone().lerp(startLens.focus,t),direction=focus.clone().sub(position).normalize();
  const rotation=new T.Quaternion().setFromUnitVectors(startForward,direction).multiply(initial.quaternion);
  rotation.multiply(new T.Quaternion().slerp(padRoll,t));
  return{position,quaternion:rotation,focus,fov:lerp(initial.fov,startLens.fov,t),phase:'prepare'};
 }

 function sample(point,p){
  let lens,phase;
  if(p<.16){lens=launchLens(point,p);phase='launch';}
  else if(p<.33){lens=switchToFollow(point,p);phase='follow';}
  else if(p<.55){lens=moveAlongShip(point,steady(windowProgress(p,.33,.55)));phase='follow';}
  else if(p<LANDING_RELEASE){lens=mounted(point);phase='onboard';}
  else return landing(point,p);
  return{...lens,phase};
 }

 return{approach,sample};
}
