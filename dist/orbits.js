import * as T from './assets/three.module.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),TAU=Math.PI*2;
export const orbitalElements={
 life:{a:7.8,e:0.08,i:0.34,node:0.15,arg:5.216352669455202,phase:5.3756140961425345},
 ai:{a:8.7,e:0.13,i:-0.72,node:1.1,arg:4.568021654357512,phase:2.0682151636132806},
 lab:{a:11.2,e:0.1,i:0.98,node:2.2,arg:3.5943654948360186,phase:2.5394540616517496},
 journey:{a:13.8,e:0.19,i:-0.48,node:-0.65,arg:0.8272012684131373,phase:0.890117918517108},
 connect:{a:16.6,e:0.15,i:0.73,node:-0.9,arg:1.4463488613670126,phase:6.082472443200238}
};
export function orbitalMean(id,seconds=0){const d=orbitalElements[id];return d.phase+seconds*.055*Math.pow(4/d.a,1.5);}
export function orbitalPosition(id,seconds=0,angle=null){const d=orbitalElements[id],M=angle??orbitalMean(id,seconds);let E=M;for(let j=0;j<7;j++)E-=(E-d.e*Math.sin(E)-M)/(1-d.e*Math.cos(E));return V(d.a*(Math.cos(E)-d.e),0,d.a*Math.sqrt(1-d.e*d.e)*Math.sin(E)).applyAxisAngle(V(0,1,0),d.arg).applyAxisAngle(V(1,0,0),d.i).applyAxisAngle(V(0,1,0),d.node);}
