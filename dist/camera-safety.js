import * as T from './assets/three.module.js';
const V=()=>new T.Vector3();
/** C1 radial clearance prevents the camera and its near plane entering either globe. */
export function constrainFlightCamera(pose,focus,spheres){const position=pose.position.clone();let moved=false;
 for(let pass=0;pass<2;pass++)for(const {center,radius} of spheres){const delta=position.clone().sub(center),d=delta.length(),safe=radius+.075,band=.15;if(d>=safe+band)continue;const x=Math.max(0,d-safe),required=safe+band*.5+x*x/(2*band);if(d<1e-8)delta.set(0,1,0);else delta.divideScalar(d);position.copy(center).addScaledVector(delta,required);moved=true;}
 if(!moved)return pose;const target=focus||V().set(0,0,-1).applyQuaternion(pose.quaternion).add(pose.position),before=target.clone().sub(pose.position),after=target.clone().sub(position);
 if(pose.lockUp&&after.lengthSq()>1e-10){
  const quaternion=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(position,target,pose.lockUp));
  return{...pose,position,quaternion};
 }
 // Preserve the cinematic blend's roll and framing; clearance adds only a minimal angular correction.
 const correction=before.lengthSq()>1e-10&&after.lengthSq()>1e-10?new T.Quaternion().setFromUnitVectors(before.normalize(),after.normalize()):new T.Quaternion();
 return{...pose,position,quaternion:correction.multiply(pose.quaternion.clone())};
}
