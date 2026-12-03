import * as T from './assets/three.module.js';
import {hullRadiusAt} from './ship-shell.js?v=14';

/** The fictional launch stack is centered on the top of the main stage. */
export function createCoreBooster(){
 const group=new T.Group();
 group.name='MM-C / CORE BOOSTER';
 const mount=.394,length=1.46,coreRadius=hullRadiusAt(-.371),podRadius=coreRadius*.66;
 const podOffset=coreRadius+podRadius+.010;
 const material=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const shell=material(0xdad9cd,.38,.38),podShell=material(0xebe8dd,.23,.40);
 const graphite=material(0x253034,.49,.42),steel=material(0x939b95,.75,.32);
 const sage=material(0x78836d,.43,.44);
 function put(root,geometry,finish,name,x=0,y=0,z=0){
  const mesh=new T.Mesh(geometry,finish);
  mesh.name=name;mesh.position.set(x,y,z);root.add(mesh);return mesh;
 }
 function profile(root,points,finish,name){
  return put(root,new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),64),finish,name);
 }
 function band(root,radius,y,thickness,finish,name){
  const ring=put(root,new T.TorusGeometry(radius,thickness,6,64),finish,name,0,y);
  ring.rotation.x=Math.PI/2;
 }
 function plume(root,radius,height,colour,name){
  const mesh=put(root,new T.CylinderGeometry(radius,radius*.24,height,24,1,true),new T.ShaderMaterial({
   uniforms:{power:{value:0},time:{value:0},colour:{value:new T.Color(colour)}},
   transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   vertexShader:'varying vec2 plumeUv;void main(){plumeUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
   fragmentShader:'varying vec2 plumeUv;uniform float power;uniform float time;uniform vec3 colour;void main(){float trail=pow(plumeUv.y,.92);float activity=.86+.14*sin(time*21.0+plumeUv.y*29.0);gl_FragColor=vec4(mix(colour,vec3(1.,.91,.72),trail),power*trail*activity*.44);}'
  }),name);
  return(time,power)=>{
   mesh.visible=power>.01;
   mesh.scale.y=.54+power*.55;
   mesh.position.y=-length-height*mesh.scale.y/2;
   mesh.material.uniforms.power.value=power;
   mesh.material.uniforms.time.value=time;
  };
 }

 profile(group,[[coreRadius-.004,-length+.028],[coreRadius,-length+.058],[coreRadius,-.025],[coreRadius-.001,0]],shell,'straight-core-shell');
 put(group,new T.CylinderGeometry(coreRadius*.93,coreRadius*.94,.027,48),graphite,'central-engine-deck',0,-length+.032);
 band(group,coreRadius-.0005,-.025,.0013,graphite,'flush-stage-joint');
 band(group,coreRadius,-.115,.0011,steel,'interstage-seam');
 band(group,coreRadius,-length+.09,.0020,steel,'engine-skirt-edge');
 put(group,new T.CylinderGeometry(coreRadius+.0004,coreRadius+.0004,.030,64),sage,'sage-stage-band',0,-.176);

 const bells=new T.InstancedMesh(new T.CylinderGeometry(.0042,.0101,.023,16,1,true),steel,19);
 const throats=new T.InstancedMesh(new T.CylinderGeometry(.004,.004,.003,12),graphite,19);
 bells.name='central-engine-cluster';throats.name='recessed-central-engine-throats';
 group.add(bells,throats);
 const engineMatrix=new T.Matrix4();
 let engineIndex=0;
 for(const [count,radius] of [[1,0],[6,.027],[12,.054]])for(let i=0;i<count;i++){
  const angle=(i+.5)*Math.PI*2/count,x=radius*Math.cos(angle),z=radius*Math.sin(angle);
  bells.setMatrixAt(engineIndex,engineMatrix.makeTranslation(x,-length+.0115,z));
  throats.setMatrixAt(engineIndex++,engineMatrix.makeTranslation(x,-length+.021,z));
 }
 const updateCorePlume=plume(group,coreRadius*.80,.47,0xe0a76a,'central-cluster-exhaust');

 const pods=[-1,1].map(side=>{
  const pod=new T.Group();
  pod.name=side<0?'port-booster':'starboard-booster';
  group.add(pod);
  const nose=-.165,shoulder=nose-.16,skirt=-length+.076;
  profile(pod,[[podRadius*.90,skirt],[podRadius,skirt+.026],[podRadius,shoulder],
   [podRadius*.96,shoulder+.036],[podRadius*.77,nose-.055],[podRadius*.43,nose-.019],[.001,nose]],podShell,'swept-pod-shell');
  put(pod,new T.CylinderGeometry(podRadius,podRadius*.86,.068,48),graphite,'pod-engine-skirt',0,skirt-.010);
  put(pod,new T.CylinderGeometry(podRadius*.32,podRadius*.64,.047,32,1,true),steel,'pod-engine-nozzle',0,-length+.0235);
  put(pod,new T.CylinderGeometry(podRadius*.31,podRadius*.31,.005,24),graphite,'pod-engine-throat',0,-length+.045);
  band(pod,podRadius,-.365,.0014,steel,'pod-segment-seam');
  band(pod,podRadius,-.812,.0012,steel,'pod-segment-seam');
  band(pod,podRadius,-1.22,.0012,steel,'pod-segment-seam');
  put(pod,new T.CylinderGeometry(podRadius+.0005,podRadius+.0005,.032,64),sage,'pod-marking',0,-1.265);
  for(const y of [-.438,-1.172]){
   put(pod,new T.BoxGeometry(.024,.040,.030),graphite,'pod-mount-shoe',-side*(podRadius-.005),y,0);
   put(group,new T.BoxGeometry(.016,.026,.020),steel,'core-mount-lug',side*coreRadius,y,0);
  }
  return{side,pod,updatePlume:plume(pod,podRadius*.67,.65,0xe6a15a,'pod-exhaust')};
 });
 group.visible=false;
 return{group,mount,length,update(time,power,sideRelease=0,sidePower=power){
  updateCorePlume(time,power);
  for(const {side,pod,updatePlume} of pods){
   pod.visible=sideRelease<1;
   const drift=sideRelease**1.25;
   pod.position.set(side*(podOffset+3.0*drift),-.88*drift,.32*drift);
   pod.rotation.set(.12*drift,0,side*.39*sideRelease);
   updatePlume(time,sidePower);
  }
 }};
}
