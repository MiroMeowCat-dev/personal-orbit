import * as T from './assets/three.module.js';
import {ease} from './journey.js?v=33';

const TAU=Math.PI*2;
const UP=new T.Vector3(0,1,0);
const modulo=angle=>T.MathUtils.euclideanModulo(angle,TAU);
const {clamp,lerp}=T.MathUtils;

export const ORBIT_POWER={seaPower:.022,vacuumPower:.108};
export const APPROACH_GATE=.82;

export function stationOrbit(center,normal,scale,shipAltitude,radialGap=Math.max(.85,.47*scale),pole=UP){
 const side=new T.Vector3().crossVectors(pole,normal);
 if(side.lengthSq()<.001)side.crossVectors(UP,normal);
 side.normalize();
 const orbitNormal=new T.Vector3().crossVectors(normal,side).normalize();
 const radius=shipAltitude+radialGap;
 const speed=.72;
 function vector(a){
  return normal.clone().multiplyScalar(Math.cos(a)).addScaledVector(side,Math.sin(a));
 }
 function frame(angle,altitude=radius){
  const radial=vector(angle),tangent=vector(angle+Math.PI/2);
  const quaternion=new T.Quaternion().setFromRotationMatrix(
   new T.Matrix4().makeBasis(orbitNormal.clone().negate(),tangent,radial),
  );
  return{position:center.clone().addScaledVector(radial,altitude),radial,tangent,quaternion};
 }
 function descent(from){
  const remaining=modulo(-from);
  const brakeAngle=remaining>=.30&&remaining<=APPROACH_GATE?remaining:APPROACH_GATE;
  const coastAngle=modulo(remaining-brakeAngle);
  const coastTime=coastAngle/(speed+Math.min(.92,coastAngle*.23));
  const brakeTime=2*brakeAngle/speed;
  const pitchTime=Math.max(1.35,brakeTime);
  const lowerAt=Math.max(brakeTime*.65,pitchTime*.83);
  const settleTime=Math.max(1.75,.97*(radius-shipAltitude));
  const approachTime=lowerAt+settleTime;
  const duration=coastTime+approachTime;
  const bodyRight=orbitNormal.clone().negate();

  return{duration,sample(seconds){
   if(seconds<coastTime){
    // Keep orbital altitude until the visible approach. The speed at both handoffs is the station speed.
    const t=seconds/coastTime,extra=coastAngle-speed*coastTime;
    const point=frame(from+speed*seconds+extra*ease(t));
    const burn=Math.sin(Math.PI*t)**2;
    return{...point,approach:0,gear:0,seaPower:ORBIT_POWER.seaPower,vacuumPower:ORBIT_POWER.vacuumPower+burn*.13};
   }
   const elapsed=clamp(seconds-coastTime,0,approachTime);
   const braking=clamp(elapsed/brakeTime,0,1);
   const angle=-brakeAngle*(1-braking-Math.sin(Math.PI*braking)/Math.PI);
   const drop=clamp((elapsed-lowerAt)/settleTime,0,1);
   const altitude=lerp(radius,shipAltitude,ease(drop));
   const point=frame(angle,altitude);
   const turn=clamp(elapsed/pitchTime,0,1);
   // Pitch slightly past upright during the braking burn, then align with the pad's normal.
   const counterTilt=.17;
   const pitch=(Math.PI/2+counterTilt)*ease(turn/.67)-counterTilt*ease((turn-.67)/.33);
   const nose=point.tangent.clone().multiplyScalar(Math.cos(pitch)).addScaledVector(point.radial,Math.sin(pitch));
   const back=new T.Vector3().crossVectors(bodyRight,nose);
   point.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(bodyRight,nose,back));
   const pitched=ease((turn-.22)/.50),cutoff=1-ease((drop-.85)/.15);
   const brakingBurn=Math.sin(Math.PI*braking);
   const settleBurn=.20+.11*ease(drop/.22)+.13*Math.sin(Math.PI*drop)**2;
   return{...point,approach:elapsed/approachTime,gear:ease((elapsed-pitchTime*.54)/(pitchTime*.36+.58)),
    seaPower:lerp(ORBIT_POWER.seaPower,Math.max(.25*brakingBurn,settleBurn),pitched)*cutoff,
    vacuumPower:ORBIT_POWER.vacuumPower*(1-pitched)};
  }};
 }
 return{frame,descent,side,radius,speed};
}
