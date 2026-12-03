import * as T from './assets/three.module.js';
const clamp=T.MathUtils.clamp,smooth=x=>T.MathUtils.smootherstep(x,0,1),rad=T.MathUtils.degToRad;
export const LEG_HIP=new T.Vector3(.054,-.250,0),UPPER_LINK=.100,FOOT_TARGET=new T.Vector3(.164,-.439,0);
const hipEnd=2.40,kneeEnd=LEG_HIP.clone().add(new T.Vector3(Math.sin(hipEnd),Math.cos(hipEnd),0).multiplyScalar(UPPER_LINK));
export const LOWER_LINK=kneeEnd.distanceTo(FOOT_TARGET);
const lowerEnd=Math.atan2(FOOT_TARGET.x-kneeEnd.x,FOOT_TARGET.y-kneeEnd.y);
/** Rigid upper/lower links fold upward into the bay; the pad rotates flat for touchdown. */
export function landingLegPose(deployment){
 const p=clamp(deployment,0,1),gear=smooth((p-.26)/.74),hipAngle=T.MathUtils.lerp(.020,hipEnd,gear),lowerAngle=T.MathUtils.lerp(Math.PI-.025,lowerEnd,gear);
 const knee=LEG_HIP.clone().add(new T.Vector3(Math.sin(hipAngle),Math.cos(hipAngle),0).multiplyScalar(UPPER_LINK)),foot=knee.clone().add(new T.Vector3(Math.sin(lowerAngle),Math.cos(lowerAngle),0).multiplyScalar(LOWER_LINK));
 const upperPin=knee.clone().lerp(LEG_HIP,.035/UPPER_LINK),lowerPin=knee.clone().lerp(foot,.035/LOWER_LINK),d=lowerPin.clone().sub(upperPin),length=Math.max(d.length(),1e-8),axis=d.clone().divideScalar(length),perp=new T.Vector3(-axis.y,axis.x,0);if(perp.x<0)perp.negate();
 const toggleLength=.035,mid=upperPin.clone().add(lowerPin).multiplyScalar(.5).addScaledVector(perp,Math.sqrt(Math.max(0,toggleLength**2-length**2/4)));
 for(const v of [upperPin,mid,lowerPin])v.z=.020;
 return{hip:LEG_HIP.clone(),knee,foot,upperPin,toggle:mid,lowerPin,gear,doorInset:.008*smooth(p/.07),doorSlide:.183*smooth((p-.06)/.18),footAngle:(1-gear)*Math.PI/2,locked:length/(2*toggleLength)>.93};
}
/** Body axes: X=pitch, Z=yaw, Y=roll. Mix fore/aft and port/starboard independently. */
export function flapTargets(control={},gear=0){
 const pitch=clamp(control.pitch||0,-1,1),yaw=clamp(control.yaw||0,-1,1),roll=clamp(control.roll||0,-1,1);
 const neutralOffset={boost:23,launch:9,orbit:5,landing:-7}[control.phase]??0;
 return [true,false].flatMap(forward=>[-1,1].map(side=>{
  const neutral=(forward?17:25)+(1-gear)*5+neutralOffset;
  const differential=(forward?23:-27)*pitch+side*(forward?16:-13)*yaw+side*15*roll;
  return{forward,side,angle:rad(clamp(neutral+differential,3,68))};
 }));
}
/** Kinematic feed-forward from the actual journey attitude, not a periodic flap animation. */
export function journeyActuation(path,p,duration,throttle){
 const a=path.sample(Math.max(0,p-.012)).quaternion,b=path.sample(Math.min(1,p+.020)).quaternion,delta=a.clone().invert().multiply(b);if(delta.w<0)delta.set(-delta.x,-delta.y,-delta.z,-delta.w);
 const magnitude=Math.hypot(delta.x,delta.y,delta.z),angle=2*Math.atan2(magnitude,Math.max(0,delta.w)),seconds=Math.max(.02,(Math.min(1,p+.020)-Math.max(0,p-.012))*duration),gain=magnitude>1e-8?angle/(magnitude*seconds*.90):0;
 const pitch=clamp(delta.x*gain,-1,1),yaw=clamp(delta.z*gain,-1,1),roll=clamp(delta.y*gain,-1,1),vacuum=smooth((p-.25)/.11)*(1-smooth((p-.73)/.08)),sea=p<.33?1:p>.79?1:.16;
 const gear=p<.5?1-smooth((p-.12)/.13):smooth((p-.82)/.13);
 return{pitch,yaw,roll,gear,seaPower:throttle*sea,vacuumPower:throttle*vacuum,phase:p<.33?'launch':p<.79?'cruise':'landing'};
}

