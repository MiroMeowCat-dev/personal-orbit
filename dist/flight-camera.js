import * as T from './assets/three.module.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const smooth=x=>{const t=T.MathUtils.clamp(x,0,1);return t*t*(3-2*t);};
function pose(position,target,up,fov){return{position,quaternion:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(position,target,up)),fov};}
function blend(a,b,t){const s=smooth(t);return{position:a.position.clone().lerp(b.position,s),quaternion:a.quaternion.clone().slerp(b.quaternion,s),fov:T.MathUtils.lerp(a.fov,b.fov,s)};}
/** Camera poses share one world and route. The onboard pose is rigid in rocket coordinates. */
export function flightCamera({progress:p,position:pos,direction:dir,rocketQuaternion:q,rocketScale=1,start,target,landing,initialPosition,initialLook,initialQuaternion=null,finalPosition,finalLook,mobile=false,sceneScale=1,finalUp=V(0,1,0)}){
 const side=V().crossVectors(dir,V(0,0,1));if(side.lengthSq()<.01)side.set(1,0,0);side.normalize();
 const initial=pose(initialPosition,initialLook,V(0,1,0),44);if(initialQuaternion)initial.quaternion.copy(initialQuaternion);
 const launch=pose(start.clone().addScaledVector(side,1.65*sceneScale).add(V(0,.8,5.1).multiplyScalar(sceneScale)),start.clone().lerp(pos,.72),V(0,1,0),46);
 const follow=pose(pos.clone().addScaledVector(dir,-1.15*sceneScale).addScaledVector(side,1.05*sceneScale).addScaledVector(V(0,0,1).applyQuaternion(q),.65*sceneScale),pos.clone().addScaledVector(dir,.16*sceneScale),V(0,0,1).applyQuaternion(q),48);
 const mountOffset=V(0,-.045,.114).multiplyScalar(rocketScale).applyQuaternion(q),mountUp=V(0,0,1).applyQuaternion(q);
 const mountPosition=pos.clone().add(mountOffset),forward=V(0,1,.025).applyQuaternion(q).normalize();
 const onboard=pose(mountPosition,mountPosition.clone().addScaledVector(forward,4),mountUp,66);
 const third=pose(pos.clone().addScaledVector(finalUp,1.55*sceneScale).addScaledVector(side,1.0*sceneScale).addScaledVector(V(0,0,1).applyQuaternion(q),1.0*sceneScale),pos.clone(),finalUp,48);
 const final=pose(finalPosition,finalLook,finalUp,44);
 let result;
 if(p<.08)result=blend(initial,launch,p/.08);
 else if(p<.20)result=launch;
 else if(p<.30)result=blend(launch,follow,(p-.20)/.10);
 else if(p<.43)result=follow;
 else if(p<.49)result=blend(follow,onboard,(p-.43)/.06);
 else if(p<.69)result=onboard;
 else if(p<.77)result=blend(onboard,third,(p-.69)/.08);
 else if(p<.85)result=third;
 else result=blend(third,final,(p-.85)/.15);
 result.phase=p<.20?'launch':p<.49?'follow':p<.69?'onboard':p<.91?'arrival':'landing';
 return result;
}

/** A straight cruise corridor keeps the destination ahead of the body-mounted lens. */
export function createFlightPath(start,target,landing){
 const outward=target.clone().normalize();if(outward.lengthSq()<.01)outward.set(0,1,0);
 const cruiseStart=start.clone().addScaledVector(outward,.58).add(V(0,.18,3.5));
 const forward=target.clone().sub(cruiseStart).normalize(),cruiseEnd=target.clone().addScaledVector(forward,-1.12);
 const launch=new T.CubicBezierCurve3(start,start.clone().add(V(0,.35,.95)),cruiseStart.clone().addScaledVector(forward,-.16),cruiseStart);
 const descent=new T.CubicBezierCurve3(cruiseEnd,cruiseEnd.clone().addScaledVector(forward,.30),landing.clone().add(V(0,.8,0)),landing);
 return{sample(p){if(p<.20){const t=(p/.20)**2;return{position:launch.getPoint(t),direction:launch.getTangent(t).normalize()};}if(p<.69){return{position:cruiseStart.clone().lerp(cruiseEnd,(p-.20)/.49),direction:forward.clone()};}const t=smooth((p-.69)/.31);return{position:descent.getPoint(t),direction:descent.getTangent(t).normalize()};}};
}
