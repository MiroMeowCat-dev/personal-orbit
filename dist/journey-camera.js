import * as T from './assets/three.module.js';
import {ease} from './journey.js?v=33';
import {clearCameraRail,sightlineClearance,stationSightline} from './camera-safety.js?v=50';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const UP=V(0,1,0),FORWARD=V(0,0,-1),ZERO=V();
const {clamp,lerp}=T.MathUtils;
function steadyTurn(progress){
 const t=clamp(progress,0,1),ramp=.18;
 if(t<ramp)return t*t/(2*ramp*(1-ramp));
 if(t>1-ramp)return 1-(1-t)**2/(2*ramp*(1-ramp));
 return(t-ramp/2)/(1-ramp);
}

function radialBlend(center,from,to,t,{scaleByRatio=false}={}){
 const a=from.clone().sub(center),b=to.clone().sub(center);
 const start=a.length(),end=b.length();
 const radius=scaleByRatio?start*(end/start)**t:lerp(start,end,t);
 a.normalize();b.normalize();
 const swing=new T.Quaternion().setFromUnitVectors(a,b);
 return a.applyQuaternion(new T.Quaternion().slerp(swing,t)).multiplyScalar(radius).add(center);
}

function takeoffDirection(source,normal,initial,boosted){
 const from=initial.position.clone().sub(source).normalize();
 const tangent=from.clone().projectOnPlane(normal);
 if(tangent.lengthSq()<.002)tangent.copy(UP).projectOnPlane(normal);
 if(tangent.lengthSq()<.002)tangent.copy(V(1,0,0)).projectOnPlane(normal);
 return normal.clone().multiplyScalar(boosted?.68:.84).addScaledVector(tangent.normalize(),boosted?.73:.54).normalize();
}

export function takeoffLead(source,normal,initial,boosted=false){
 const direction=takeoffDirection(source,normal,initial,boosted);
 return .82+1.12*direction.angleTo(initial.position.clone().sub(source));
}

function turnToward(from,to,limit){
 const angle=from.angleTo(to);
 if(angle<=limit)return to.clone();
 const swing=new T.Quaternion().setFromUnitVectors(from,to);
 return from.clone().applyQuaternion(new T.Quaternion().slerp(swing,limit/angle));
}

function aimRail(poses,initial,final,step){
 const start=FORWARD.clone().applyQuaternion(initial.quaternion),finish=FORWARD.clone().applyQuaternion(final.quaternion);
 const end=poses.length-1,raw=poses.map(p=>p.focus.clone().sub(p.position).normalize());
 const window=Math.round(.15/step),limit=step*1.04;
 let previous=start,rotation=initial.quaternion.clone();
 for(let i=0;i<=end;i++){
  const forward=V();
  for(let offset=-window;offset<=window;offset++){
   const j=clamp(i+offset,0,end);
   forward.addScaledVector(raw[j],window+1-Math.abs(offset));
  }
  if(forward.lengthSq()<.01)forward.copy(previous);
  forward.normalize();
  const desired=i===0?start:i===end?finish:forward;
  let next=turnToward(previous,desired,limit);
  const remaining=(end-i)*limit,needed=next.angleTo(finish);
  if(needed>remaining)next=turnToward(next,finish,needed-remaining);
  if(previous.angleTo(next)>limit+1e-5)next=turnToward(previous,finish,limit);
  rotation=new T.Quaternion().setFromUnitVectors(previous,next).multiply(rotation).normalize();
  poses[i].quaternion=rotation;
  previous=next;
 }
 const residual=poses[end].quaternion.clone().invert().multiply(final.quaternion);
 if(residual.w<0)residual.set(-residual.x,-residual.y,-residual.z,-residual.w);
 const roll=2*Math.atan2(residual.z,residual.w);
 for(let i=0;i<=end;i++)poses[i].quaternion.multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),roll*ease(i/end)));
 poses[0].quaternion.copy(initial.quaternion);
 poses[end].quaternion.copy(final.quaternion);
}

function railSampler(poses,duration){
 return time=>{
  const samples=poses.length-1,frame=clamp(time/duration,0,1)*samples,index=Math.min(samples-1,Math.floor(frame)),t=frame-index;
  const a=poses[index],b=poses[index+1];
  return{position:a.position.clone().lerp(b.position,t),quaternion:a.quaternion.clone().slerp(b.quaternion,t),fov:lerp(a.fov,b.fov,t)};
 };
}

export function createStationApproach(initial,final,center,spheres){
 const toward=final.position.clone().sub(center);
 const turn=toward.angleTo(initial.position.clone().sub(center));
 const duration=2.6+turn*.55,samples=Math.ceil(duration*40);
 const focus=initial.position.clone().addScaledVector(FORWARD.clone().applyQuaternion(initial.quaternion),initial.position.distanceTo(center));
 const poses=Array.from({length:samples+1},(_,i)=>{
  const t=ease(i/samples);
  return{position:radialBlend(center,initial.position,final.position,t),focus:focus.clone().lerp(final.focus,t),fov:lerp(initial.fov,final.fov,t)};
 });
 clearCameraRail(poses,spheres,UP,duration/samples);
 aimRail(poses,initial,final,duration/samples);
 return{duration,sample:railSampler(poses,duration)};
}

export function createJourneyCamera({path,initial,final,source,sourceNormal,sourceRadius,target,spheres,aspect,lead,duration,stackHeight=0}){
 const total=lead+duration;
 const wideDistance=sourceRadius*(aspect<.8?1.13:1.24)/(Math.tan(T.MathUtils.degToRad(22))*Math.min(1,aspect));
 const launchDirection=stationSightline(source,takeoffDirection(source,sourceNormal,initial,stackHeight>0),sourceNormal,UP,wideDistance,spheres);
 const wide=source.clone().addScaledVector(launchDirection,wideDistance);
 const start=path.sample(0).position;
 const wideFocus=source.clone().lerp(start.clone().addScaledVector(sourceNormal,-stackHeight*.38),.24);
 const initialForward=FORWARD.clone().applyQuaternion(initial.quaternion);
 const initialFocus=initial.position.clone().addScaledVector(initialForward,initial.position.distanceTo(source));
 const line=target.clone().sub(source).normalize();
 const outside=UP.clone().projectOnPlane(line).normalize();
 if(outside.lengthSq()<.01)outside.copy(V(0,0,1)).projectOnPlane(line).normalize();
 const side=V().crossVectors(line,outside).normalize();
 const viewSide=Math.sign(initial.position.clone().sub(source).dot(side))||1;
 const launchOffset=launchDirection.clone().multiplyScalar(Math.max(2.1,sourceRadius*.72));
 const wideOffset=wide.clone().sub(wideFocus),arrivalOffset=final.position.clone().sub(final.focus);

 function layout({time,p,ship},flightOffset){
  if(time<=lead){
   const t=ease(time/lead);
   return{position:radialBlend(source,initial.position,wide,t),focus:initialFocus.clone().lerp(wideFocus,t),fov:lerp(initial.fov,44,t)};
  }
  const follow=ease(p/.31),tracking=ease((p-.012)/(sourceRadius>2?.175:.133));
  const chase=steadyTurn((p-.18)/.30),arrive=steadyTurn((p-.70)/.30);
  const followFocus=source.clone().lerp(ship.position,lerp(.24,1,tracking)).addScaledVector(line,.035*chase);
  followFocus.addScaledVector(ship.direction,-stackHeight*.42*(1-ease((p-.17)/.13))*tracking);
  const focus=followFocus.lerp(final.focus,ease((p-.81)/.19));
  const launch=wideOffset.clone().lerp(launchOffset,follow);
  const offset=radialBlend(ZERO,launch,flightOffset,chase,{scaleByRatio:true});
  const pullback=radialBlend(ZERO,offset,arrivalOffset,arrive,{scaleByRatio:true});
  return{position:focus.clone().add(pullback),focus,fov:44-6*chase*(1-arrive)};
 }

 const samples=Math.ceil(total*40),step=total/samples;
 const frames=Array.from({length:samples+1},(_,i)=>{
  const time=step*i,p=clamp((time-lead)/duration,0,1);
  return{time,p,ship:path.sample(p)};
 });
 const scale=aspect<.8?1.13:1;
 const directions=[
  [-.67,.29,.65*viewSide],
  [-.67,.29,-.65*viewSide],
  [-.46,.56,.71*viewSide],
  [-.46,.56,-.71*viewSide],
  [-.30,.78,.58*viewSide],
  [-.30,.78,-.58*viewSide],
  [-.68,-.26,.73*viewSide],
  [-.68,-.26,-.73*viewSide],
 ];
 const options=directions.map(([back,high,lateral])=>line.clone().multiplyScalar(back).addScaledVector(outside,high).addScaledVector(side,lateral));
 const stationDirection=arrivalOffset.clone().normalize();
 const mid=radialBlend(ZERO,launchDirection,stationDirection,.5);
 options.push(launchDirection.clone().multiplyScalar(1.15),stationDirection.multiplyScalar(1.16),mid.multiplyScalar(1.23));
 // Give narrow or obstructed views room to widen the escort without losing the ship.
 for(const index of [0,1,4,5])options.push(options[index].clone().multiplyScalar(1.58));
 let poses,best=Infinity;
 for(const option of options){
  const offset=option.clone().multiplyScalar(scale),sideSign=Math.sign(offset.dot(side))||viewSide;
  const candidate=frames.map(frame=>layout(frame,offset));
  clearCameraRail(candidate,spheres,outside.clone().addScaledVector(side,sideSign*.65),step);
  aimRail(candidate,initial,final,step);
  const needed=frames.map(({p,ship},i)=>{
   if(p<.012||p>.93)return 0;
   const lens=candidate[i],relative=ship.position.clone().sub(lens.position).applyQuaternion(lens.quaternion.clone().invert());
   const margin=.065*ease((p-.13)/.18)*(1-ease((p-.83)/.10));
   const edge=Math.max(Math.abs(relative.y)+margin,(Math.abs(relative.x)+margin)/aspect);
   const width=Math.atan(edge/(Math.max(.09,-relative.z)*.83))*360/Math.PI;
   return clamp(width-lens.fov,0,aspect<.8?29:18)*ease((.93-p)/.07);
  });
  const window=Math.ceil((aspect<.8?.58:.38)/step);
  let score=0;
  for(let i=1;i<samples;i++){
   const lens=candidate[i];
   let widening=0;
   for(let j=Math.max(1,i-window);j<=Math.min(samples-1,i+window);j++){
    widening=Math.max(widening,needed[j]*(1-ease(Math.abs(i-j)/window)));
   }
   lens.fov+=widening;
   if(i%3!==1)continue;
   const {p,ship}=frames[i];
   const clearance=Math.min(...spheres.map(body=>lens.position.distanceTo(body.center)-body.radius));
   score+=Math.max(0,.12-clearance)*36;
   if(p<.021||p>.94)continue;
   const sightline=ship.position.clone().sub(lens.position);
   const visibility=Math.min(...spheres.map(body=>sightlineClearance(lens.position,ship.position,body)));
   const escort=ease((p-.11)/.16)*(1-ease((p-.86)/.08));
   score+=Math.max(0,.19-visibility)*30*escort+Math.max(0,-visibility)*85;
   const broadside=1-Math.abs(sightline.clone().normalize().dot(ship.direction));
   score+=escort*(Math.max(0,.32-broadside)*2+Math.max(0,offset.length()-1.22)*.85);
   const relative=sightline.applyQuaternion(lens.quaternion.clone().invert());
   const height=Math.tan(lens.fov*Math.PI/360)*Math.max(.09,-relative.z);
   const offCenter=Math.max(Math.abs(relative.y)/height,Math.abs(relative.x)/(height*aspect));
   score+=Math.min(5,Math.max(0,offCenter-.78))*2+widening*.04;
   if(offCenter>.94||relative.z>=0)score+=18+Math.min(8,offCenter);
  }
  if(score<best){best=score;poses=candidate;}
  if(score<.25)break;
 }

 const read=railSampler(poses,total);
 return{sample(time){
  const p=clamp((time-lead)/duration,0,1);
  const phase=time<lead?'prepare':p<.22?'launch':p<.48?'follow':p<.75?'cruise':'arrival';
  const pose=read(time);
  const i=Math.round(clamp(time/total,0,1)*samples);
  return{...pose,focus:poses[i].focus,phase};
 }};
}
