import * as T from './assets/three.module.js';

const UP=new T.Vector3(0,1,0);
const rotation=new T.Quaternion();

export function sightlineClearance(position,point,{center,radius,surfaceRadius=radius}){
 const ray=point.clone().sub(position),offset=center.clone().sub(position);
 const depth=offset.dot(ray)/ray.lengthSq();
 if(depth<=0||depth>=1)return Infinity;
 return offset.addScaledVector(ray,-depth).length()-surfaceRadius;
}

function approachClearance(center,ray,distance,track,spheres){
 const {near,points}=track;
 let pathGap=Infinity,visibility=Infinity;
 for(const body of spheres){
  const relative=body.center.clone().sub(center);
  if(relative.lengthSq()<1e-8)continue;
  const nearest=T.MathUtils.clamp(relative.dot(ray),near,distance);
  pathGap=Math.min(pathGap,relative.clone().addScaledVector(ray,-nearest).length()-body.radius);
  for(const [point,push] of points){
   const lens=center.clone().addScaledVector(ray,T.MathUtils.lerp(distance,near,push));
   const line=point.clone().sub(lens),toBody=body.center.clone().sub(lens);
   const depth=T.MathUtils.clamp(toBody.dot(line)/line.lengthSq(),0,1);
   visibility=Math.min(visibility,toBody.addScaledVector(line,-depth).length()-body.radius);
  }
 }
 return Math.min(0,pathGap-.30)*100+Math.min(0,visibility-.16)*76;
}

export function stationSightline(center,direction,normal,up,distance,spheres,{track=null,landingPad=false}={}){
 const across=new T.Vector3().crossVectors(up,direction).normalize();
 const targetRadius=spheres.find(body=>body.center.distanceToSquared(center)<1e-8)?.radius??0;
 const framing=Math.asin(Math.min(.95,targetRadius/distance));
 let best=direction,bestScore=-Infinity;
 const tilts=landingPad?[0,.09,-.09,.15,-.15]:
  track?[0,.18,-.18,.37,-.37,.60,-.60,.78,-.78]:[0,.18,-.18,.37,-.37,.60,-.60];
 const swings=landingPad?[0,.16,-.16,.31,-.31]:track?[0,.21,-.21,.43,-.43,.68,-.68,.91,-.91,1.10,-1.10]:[0,.21,-.21,.43,-.43,.68,-.68,.91,-.91];
 for(const tilt of tilts)for(const swing of swings){
  const ray=direction.clone().applyQuaternion(rotation.setFromAxisAngle(across,tilt))
   .applyQuaternion(rotation.setFromAxisAngle(up,swing));
  const position=center.clone().addScaledVector(ray,distance);
  const gap=Math.min(...spheres.map(body=>position.distanceTo(body.center)-body.radius));
  let sight=Infinity,overlap=0;
  for(const body of spheres){
   const relative=body.center.clone().sub(center);
   if(relative.lengthSq()<1e-8)continue;
   const depth=relative.dot(ray),acrossDistance=relative.addScaledVector(ray,-depth).length();
   if(depth>0&&depth<distance)sight=Math.min(sight,acrossDistance-body.radius);
   const range=distance-depth;
   if(range<=0)continue;
   const apparent=Math.asin(Math.min(.98,body.radius/Math.hypot(acrossDistance,range)));
   overlap+=Math.max(0,framing*.85+apparent-Math.atan2(acrossDistance,range));
  }
  const facing=ray.dot(normal),margin=Math.min(gap,.29);
  let composition=0;
  if(landingPad){
   const screenUp=up.clone().projectOnPlane(ray).normalize();
   const padHeight=normal.dot(screenUp),padAcross=normal.dot(screenUp.cross(ray));
   composition=-29*Math.abs(padHeight-.52)-21*Math.abs(padAcross+.04)-32*Math.abs(ray.dot(up)-.27)
    -28*Math.max(0,facing-.83);
  }
  const score=margin*28+Math.min(0,sight-.13)*14+Math.min(0,facing-.52)*20
   +composition-ray.angleTo(direction)-overlap*2.1
   +(track?approachClearance(center,ray,distance,track,spheres):0);
  if(score>bestScore){best=ray;bestScore=score;}
 }
 return best;
}

/** Plan each bypass on a single side, including the lead-in and release. */
export function clearCameraRail(poses,spheres,preferred,step){
 const last=poses.length-1;
 for(let pass=0;pass<4;pass++)for(const {center,radius} of spheres){
  const near=radius+.29,extra=Math.ceil(Math.max(.43,radius*.12)/step);
  let i=1;
  while(i<last){
   if(poses[i].position.distanceTo(center)>=near){i++;continue;}
   const start=i;
   let closest=i;
   while(i<last&&poses[i].position.distanceTo(center)<near){
    if(poses[i].position.distanceTo(center)<poses[closest].position.distanceTo(center))closest=i;
    i++;
   }
   const begin=Math.max(0,start-extra),end=Math.min(last,i+extra);
   const direction=poses[end].position.clone().sub(poses[begin].position).normalize();
   const side=poses[closest].position.clone().sub(center).projectOnPlane(direction);
   if(side.lengthSq()<.08)side.copy(preferred).projectOnPlane(direction);
   if(side.lengthSq()<.01)side.copy(UP).projectOnPlane(direction);
   if(side.lengthSq()<.01)side.set(1,0,0).projectOnPlane(direction);
   side.normalize();
   let lift=0;
   for(let j=start;j<i;j++){
    const delta=poses[j].position.clone().sub(center),along=delta.dot(side);
    const across=delta.lengthSq()-along*along;
    if(across<near*near)lift=Math.max(lift,Math.sqrt(near*near-across)-along);
   }
   for(let j=begin+1;j<end;j++){
    const fadeIn=T.MathUtils.smootherstep(j,begin,start);
    const fadeOut=1-T.MathUtils.smootherstep(j,i-1,end);
    poses[j].position.addScaledVector(side,lift*fadeIn*fadeOut);
   }
  }
 }
}
