import * as T from './assets/three.module.js';

/** The detachable lower stage for the site's fictional orbiter. Its top is the stack origin. */
export function createCoreBooster(){
 const group=new T.Group();
 group.name='MM-C / CORE BOOSTER';
 const mount=.394,length=1.46;
 const material=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const shell=material(0xd3d1c4,.46,.38),graphite=material(0x273236,.50,.40);
 const steel=material(0x909c96,.77,.32),brass=material(0xb69a67,.71,.33);
 const sage=material(0x778269,.51,.44);
 function put(geometry,finish,y=0,name=''){
  const mesh=new T.Mesh(geometry,finish);mesh.name=name;mesh.position.y=y;group.add(mesh);return mesh;
 }
 function profile(points,finish,name){
  return put(new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)).reverse(),64),finish,0,name);
 }
 function band(radius,y,thickness,finish,name){
  const mesh=put(new T.TorusGeometry(radius,thickness,6,64),finish,y,name);mesh.rotation.x=Math.PI/2;
 }
 profile([[.083,0],[.084,-.042],[.098,-.061],[.119,-.117],[.125,-.151],[.125,-1.29],[.131,-1.325],[.131,-1.389],[.117,-1.403]],shell,'booster-shell');
 put(new T.CylinderGeometry(.084,.091,.048,48),graphite,-.039,'recessed-stack-coupling');
 put(new T.CylinderGeometry(.126,.126,.091,64),sage,-.219,'sage-stage-band');
 put(new T.CylinderGeometry(.131,.119,.103,64),graphite,-1.363,'engine-skirt');
 band(.125,-.270,.0021,steel,'interstage-seam');
 band(.125,-.77,.0017,steel,'tank-seam');
 band(.130,-1.322,.0028,brass,'skirt-collar');
 for(let i=0;i<6;i++){
  const azimuth=i*Math.PI/3;
  const seam=put(new T.BoxGeometry(.0022,.94,.002),steel,-.782,'longitudinal-panel-seam');
  seam.position.x=.125*Math.cos(azimuth);seam.position.z=.125*Math.sin(azimuth);seam.rotation.y=-azimuth;
  const vent=put(new T.BoxGeometry(.015,.035,.004),graphite,-.104,'interstage-vent');
  vent.position.x=.112*Math.cos(azimuth);vent.position.z=.112*Math.sin(azimuth);vent.rotation.y=Math.PI/2-azimuth;
 }
 for(let i=0;i<=6;i++){
  const azimuth=i*Math.PI/3,radial=i<6?.071:0;
  const bell=put(new T.CylinderGeometry(.012,.023,.047,24,1,true),steel,-length+.0235,'booster-nozzle');
  bell.position.x=radial*Math.cos(azimuth);bell.position.z=radial*Math.sin(azimuth);
  const throat=put(new T.CylinderGeometry(.011,.013,.005,20),graphite,-length+.039,'recessed-nozzle-throat');
  throat.position.x=bell.position.x;throat.position.z=bell.position.z;
 }
 const exhaustLength=.58;
 const exhaust=put(new T.CylinderGeometry(.079,.018,exhaustLength,32,1,true),new T.ShaderMaterial({
  uniforms:{power:{value:0},time:{value:0}},
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 plumeUv;void main(){plumeUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'varying vec2 plumeUv;uniform float power;uniform float time;void main(){float trail=pow(plumeUv.y,.85);float activity=.83+.17*sin(time*18.0+plumeUv.y*31.0);vec3 colour=mix(vec3(.83,.42,.16),vec3(1.,.90,.68),trail);gl_FragColor=vec4(colour,power*trail*activity*.45);}'
 }),-length-exhaustLength/2,'booster-exhaust');
 group.visible=false;
 return{group,mount,length,update(time,power){
  exhaust.visible=power>.01;
  exhaust.scale.y=.55+power*.55;
  exhaust.position.y=-length-exhaustLength*exhaust.scale.y/2;
  exhaust.material.uniforms.power.value=power;
  exhaust.material.uniforms.time.value=time;
 }};
}
