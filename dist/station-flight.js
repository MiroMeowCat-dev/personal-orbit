import * as T from './assets/three.module.js';
import {ease} from './journey.js?v=27';

const TAU=Math.PI*2;
const UP=new T.Vector3(0,1,0);
const modulo=angle=>T.MathUtils.euclideanModulo(angle,TAU);

export function stationOrbit(center,normal,scale,shipAltitude){
 const side=new T.Vector3().crossVectors(UP,normal).normalize();
 const orbitNormal=new T.Vector3().crossVectors(normal,side).normalize();
 const radius=shipAltitude+Math.max(.85,.47*scale);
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
  const angle=modulo(from),turn=modulo(-angle);
  const duration=2.5+turn*.39;
  const final=new T.Quaternion().setFromRotationMatrix(
   new T.Matrix4().makeBasis(orbitNormal.clone().negate(),normal,side.clone().negate()),
  );
  // Match the circular velocity at departure and reach the pad meridian
  // before the powered vertical settle. A click just before the pad can
  // brake immediately instead of committing the viewer to another lap.
  const angularTime=duration*.78;
  const initialRate=Math.min(turn*2.75,speed*angularTime);
  return{duration,sample(progress){
   const t=T.MathUtils.clamp(progress/.78,0,1);
   const advance=turn*(3*t*t-2*t*t*t)+initialRate*t*(1-t)**2;
   const altitude=T.MathUtils.lerp(radius,shipAltitude,ease((progress-.08)/.92));
   const point=frame(angle+advance,altitude);
   point.quaternion.slerp(final,ease((progress-.13)/.58));
   return point;
  }};
 }
 return{frame,descent,side,radius,speed};
}
