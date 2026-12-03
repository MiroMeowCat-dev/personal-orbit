import * as T from './assets/three.module.js';
import {landingLegPose,flapTargets,LEG_HIP} from './ship-actuation.js?v=48';
import {createBayCover,bayEdgePoints,hullRadiusAt} from './ship-shell.js?v=14';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0),TAU=Math.PI*2,rad=T.MathUtils.degToRad;
export function createFlightHardware(group,m){
 const put=(root,geometry,material,p=V(),name='')=>{const o=new T.Mesh(geometry,material);o.position.copy(p);o.name=name;root.add(o);return o;};
 const ring=(root,r,t,material,p)=>{const o=put(root,new T.TorusGeometry(r,t,8,64),material,p);o.rotation.x=Math.PI/2;return o;};
 function panel(w,h,d,r){const b=Math.min(.0012,d*.15),x=-(w-2*b)/2,y=-(h-2*b)/2,s=new T.Shape(),ww=w-2*b,hh=h-2*b;s.moveTo(x+r,y);s.lineTo(x+ww-r,y);s.quadraticCurveTo(x+ww,y,x+ww,y+r);s.lineTo(x+ww,y+hh-r);s.quadraticCurveTo(x+ww,y+hh,x+ww-r,y+hh);s.lineTo(x+r,y+hh);s.quadraticCurveTo(x,y+hh,x,y+hh-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);const g=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:10});g.translate(0,0,-d/2+b);return g;}
 function segment(o,a,b){const d=b.clone().sub(a);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(Y,d.clone().normalize());o.scale.y=d.length();}
 function pin(root,p,r=.008){const o=put(root,new T.CylinderGeometry(r,r,.040,24),m.alloy,p,'hinge-pin');o.rotation.x=Math.PI/2;for(const z of [-.021,.021]){const cap=put(root,new T.CylinderGeometry(r*.76,r*.76,.002,6),m.brass,p.clone().add(V(0,0,z)),'hinge-fastener');cap.rotation.x=Math.PI/2;}return o;}
 function flapFairing(y0,length,hingeRadius){
  const positions=[],indices=[],rows=40,stride=7,low=-length-.009,high=.009;
  for(let i=0;i<=rows;i++){const y=T.MathUtils.lerp(low,high,i/rows),r=hullRadiusAt(y0+y)-hingeRadius,cap=T.MathUtils.smootherstep((y-low)/.009,0,1)*T.MathUtils.smootherstep((high-y)/.009,0,1),outer=T.MathUtils.lerp(r-.002,.005,cap),shoulder=Math.min(r+.0006,outer-.002),width=T.MathUtils.lerp(.0025,.009,cap),section=[[r-.006,-width],[shoulder,-width],[outer-.0018,-width*.64],[outer,0],[outer-.0018,width*.64],[shoulder,width],[r-.006,width]];for(const [x,z]of section)positions.push(x,y,z);}
  for(let i=0;i<rows;i++)for(let j=0;j<stride;j++){const a=i*stride+j,b=i*stride+(j+1)%stride,d=(i+1)*stride+j,c=(i+1)*stride+(j+1)%stride;indices.push(a,d,b,b,d,c);}
  for(let j=1;j<stride-1;j++){indices.push(0,j,j+1);const a=rows*stride;indices.push(a,a+j+1,a+j);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
 }
 const fins=[];
 for(const forward of [true,false])for(const side of [-1,1]){
  const top=forward?.249:-.157,length=forward?.078:.142,span=forward?.064:.116;
  const hingeRadius=hullRadiusAt(top-length*.45)+.0018;
  const pivot=new T.Group();
  pivot.name=(forward?'fore':'aft')+'-flap-'+(side<0?'port':'starboard');
  pivot.position.set(side*hingeRadius,top,0);pivot.scale.x=side;group.add(pivot);
  const shape=new T.Shape();
  shape.moveTo(-.001,.004);
  shape.lineTo(span*.29,-length*.12);
  shape.quadraticCurveTo(span*.75,-length*.31,span*.96,-length*.59);
  shape.quadraticCurveTo(span*1.04,-length*.70,span*.90,-length*.78);
  shape.lineTo(span*.36,-length);
  shape.quadraticCurveTo(span*.22,-length*1.04,-.001,-length*.96);
  shape.closePath();
  const profile=(geometry,underside=false)=>{
   const positions=geometry.attributes.position;
   for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),y=positions.getY(i),taper=1-.58*T.MathUtils.clamp(x/span,0,1);
    const root=Math.max(0,hullRadiusAt(top+y)-hingeRadius-.001);
    positions.setX(i,x+root);
    positions.setZ(i,(underside?-.0042:positions.getZ(i))*taper);
   }
   geometry.computeVertexNormals();
   return geometry;
  };
  const skin=new T.ExtrudeGeometry(shape,{depth:.0056,bevelEnabled:true,bevelSize:.0012,bevelThickness:.0012,bevelSegments:3,curveSegments:14});
  skin.translate(0,0,-.0028);
  put(pivot,profile(skin),m.ceramic,V(),'tapered-control-surface');
  put(pivot,profile(new T.ShapeGeometry(shape,18),true),m.graphite,V(),'thermal-underside');
  const seat=new T.Group();seat.name='integrated-flap-root';seat.position.copy(pivot.position);seat.scale.x=side;group.add(seat);
  put(seat,flapFairing(pivot.position.y,length,Math.abs(pivot.position.x)),m.ceramic,V(),'conformal-flap-drive-fairing');
  put(seat,new T.CylinderGeometry(.0054,.0054,.032,24),m.graphite,V(-.002,-length*.55,0),'internal-flap-drive');
  put(pivot,new T.CylinderGeometry(.0035,.0035,length,24),m.alloy,V(0,-length/2,0),'longitudinal-hinge');
  for(const offset of [-.004,-length+.004])put(pivot,new T.CylinderGeometry(.0046,.0046,.005,24),m.alloy,V(0,offset,0),'coaxial-flap-bearing');
  fins.push({pivot,side,forward,angle:rad(forward?17:25),seat});
 }
 // Three fixed outer vacuum engines and three staggered inner sea-level engines.
 put(group,new T.CylinderGeometry(.080,.080,.008,80),m.graphite,V(0,-.370,0),'engine-mount-deck');ring(group,.080,.0018,m.alloy,V(0,-.389,0));
 const engines=[];
 for(const vacuum of [true,false])for(let i=0;i<3;i++){
  const angle=i*TAU/3+(vacuum?0:Math.PI/3),radius=vacuum?.052:.021,length=vacuum?.060:.047,mouth=vacuum?.026:.013,root=new T.Group();root.position.set(Math.cos(angle)*radius,vacuum?-.375:-.379,Math.sin(angle)*radius);root.name=(vacuum?'vacuum':'sea-level')+'-engine-'+i;root.userData.engineType=vacuum?'vacuum':'sea-level';group.add(root);
  const throat=vacuum?.0075:.0055,profile=[[throat,0],[throat*.82,-.008],[throat*1.12,-length*.30],[mouth*.63,-length*.64],[mouth*.92,-length*.91],[mouth,-length],[mouth-.0011,-length],[mouth*.92-.0011,-length*.91],[mouth*.63-.0011,-length*.64],[throat*.82-.0008,-.008],[throat-.0008,0]].map(([r,y])=>new T.Vector2(r,y));
  put(root,new T.LatheGeometry(profile,64),m.alloy,V(),'double-wall-nozzle');ring(root,mouth-.0005,.0009,m.brass,V(0,-length,0));
  for(let j=0;j<9;j++){const t=.33+j*.068,y=-length*t,k=profile.slice(0,6).findIndex(p=>p.y<=y),a=profile[k-1],b=profile[k],r=T.MathUtils.lerp(a.x,b.x,(y-a.y)/(b.y-a.y))+.0002;ring(root,r,.00035,m.graphite,V(0,y,0));}
  put(root,new T.CylinderGeometry(throat*1.55,throat*1.2,.010,24),m.graphite,V(0,-.001,0),'combustion-chamber');
  const throatDisk=put(root,new T.CircleGeometry(throat*.70,32),m.glow,V(0,-.010,0),'nozzle-throat');throatDisk.rotation.x=Math.PI/2;
  if(!vacuum){const cradle=put(group,new T.TorusGeometry(.011,.0018,8,40),m.alloy,root.position.clone().add(V(0,.004,0)));cradle.rotation.x=Math.PI/2;}
  const h=vacuum?.23:.29,material=new T.ShaderMaterial({uniforms:{time:{value:0},power:{value:0},color:{value:new T.Color(vacuum?0xa4bce8:0xb6dcf6)}},vertexShader:'varying vec2 tex;varying vec3 n;varying vec3 v;void main(){tex=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec2 tex;varying vec3 n;varying vec3 v;uniform float time;uniform float power;uniform vec3 color;void main(){float axial=pow(max(0.,sin(tex.y*3.14159265)),.6);float radial=pow(abs(dot(normalize(n),normalize(v))),.85);float cell=.84+.16*sin(tex.y*52.-time*22.);vec3 c=mix(color,vec3(.96,.98,1.),pow(tex.y,4.));gl_FragColor=vec4(c,power*axial*radial*cell*.43);}',transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});
  const plume=put(root,new T.CylinderGeometry(mouth*.63,mouth*1.05,h,32,18,true),material,V(0,-length-h/2,0),'engine-plume');
  const support=new T.Mesh(new T.CylinderGeometry(.002,.002,1,10),m.alloy);group.add(support);segment(support,V(0,-.364,0),root.position.clone().add(V(0,.005,0)));
  engines.push({root,vacuum,mouth,length,h,plume,material,power:0,position:root.position.clone()});
 }
 // Rigid folding main arms, knee toggles and an ankle pad, each inside a separate bay.
 const legs=[];
 for(let i=0;i<4;i++){
  const root=new T.Group();root.name='folding-landing-gear-'+i;root.rotation.y=-(Math.PI/4+i*TAU/4);group.add(root);
  put(root,new T.BoxGeometry(.003,.174,.037),m.graphite,V(.043,-.219,0),'internal-gear-bay');
  for(const z of [-.0215,.0215]){put(root,new T.BoxGeometry(.026,.174,.002),m.alloy,V(.059,-.219,z),'bay-sidewall');put(root,new T.BoxGeometry(.003,.349,.002),m.graphite,V(.063,-.130,z),'internal-door-track');}
  for(const y of [-.305,-.133])put(root,new T.BoxGeometry(.026,.002,.041),m.alloy,V(.059,y,0),'bay-endwall');
  put(root,new T.TubeGeometry(new T.CatmullRomCurve3(bayEdgePoints(),true),160,.00038,5,true),m.graphite,V(),'flush-bay-seal');
  const door=new T.Group();door.name='gear-bay-door';root.add(door);put(door,createBayCover(i>=2?.00055:.00035),i>=2?m.graphite:m.ceramic,V(),'conformal-fairing-cover');
  const upper=new T.Group();upper.name='rigid-upper-arm';root.add(upper);put(upper,new T.BoxGeometry(.013,1,.012),m.graphite);for(const z of [-.007,.007])put(upper,new T.BoxGeometry(.016,1,.003),m.alloy,V(0,0,z),'upper-arm-flange');
  const lower=new T.Group();lower.name='lower-shock-strut';root.add(lower);put(lower,new T.CylinderGeometry(.006,.006,.61,16),m.graphite,V(0,-.195,0));put(lower,new T.CylinderGeometry(.0036,.0036,.48,16),m.alloy,V(0,.26,0));
  const toggleA=put(root,new T.CylinderGeometry(.0025,.0025,1,12),m.alloy,V(),'locking-toggle-upper'),toggleB=put(root,new T.CylinderGeometry(.0025,.0025,1,12),m.brass,V(),'locking-toggle-lower');
  const hip=pin(root,LEG_HIP),knee=pin(root,V(),.0085),togglePin=put(root,new T.SphereGeometry(.004,12,8),m.graphite,V(),'overcenter-knuckle');
  const pad=new T.Group();pad.name='hinged-landing-pad';root.add(pad);const shoe=put(pad,panel(.036,.026,.007,.005),m.alloy,V());shoe.rotation.x=-Math.PI/2;put(pad,new T.BoxGeometry(.029,.001,.019),m.graphite,V(0,-.0035,0),'contact-sole');put(pad,new T.BoxGeometry(.014,.004,.017),m.ceramic,V(0,.004,0),'load-spreader');
  const ankle=put(pad,new T.CylinderGeometry(.004,.004,.028,20),m.graphite,V(0,.007,0),'ankle-hinge');ankle.rotation.x=Math.PI/2;
  legs.push({root,door,upper,lower,toggleA,toggleB,knee,togglePin,pad});
 }
 let gear=1,last=null;const light=new T.PointLight(0xb4d9ee,0,.5,2);light.position.y=-.44;group.add(light);
 function update(time,throttle,landing,control={}){
  const dt=Math.max(.001,Math.min(.12,control.dt??(last===null?1:Math.max(0,time-last))));last=time;
  if(Number.isFinite(control.gear))gear=T.MathUtils.clamp(control.gear,0,1);else gear+=(Number(landing)-gear)*(1-Math.exp(-dt*6));
  const targets=flapTargets(control,gear);group.updateMatrix();
  for(let i=0;i<fins.length;i++){const f=fins[i],target=targets[i].angle;f.angle+=(target-f.angle)*(1-Math.exp(-dt*12));f.pivot.rotation.y=f.side*f.angle;f.pivot.updateMatrix();}
  const pitch=T.MathUtils.clamp(control.pitch||0,-1,1),yaw=T.MathUtils.clamp(control.yaw||0,-1,1),magnitude=Math.max(1,Math.hypot(pitch,yaw));
  for(const e of engines){const target=e.vacuum?(control.vacuumPower??0):(control.seaPower??throttle);e.power+=(target-e.power)*(1-Math.exp(-dt*15));if(!e.vacuum){e.root.rotation.x=-pitch/magnitude*rad(6);e.root.rotation.z=-yaw/magnitude*rad(6);}e.plume.visible=e.power>.005;const scale=.52+e.power*.65;e.plume.scale.y=scale;e.plume.position.y=-e.length-e.h*scale/2;e.material.uniforms.time.value=time;e.material.uniforms.power.value=e.power;}
  const pose=landingLegPose(gear);for(const leg of legs){
   leg.door.position.set(-pose.doorInset,pose.doorSlide,0);segment(leg.upper,pose.hip.clone().add(V(0,0,-.010)),pose.knee.clone().add(V(0,0,-.010)));segment(leg.lower,pose.knee.clone().add(V(0,0,.010)),pose.foot.clone().add(V(0,0,.010)));
   leg.knee.position.copy(pose.knee);segment(leg.toggleA,pose.upperPin,pose.toggle);segment(leg.toggleB,pose.toggle,pose.lowerPin);leg.togglePin.position.copy(pose.toggle);leg.toggleA.visible=leg.toggleB.visible=leg.togglePin.visible=pose.gear>.025;
   leg.pad.position.copy(pose.foot);leg.pad.rotation.z=pose.footAngle;
   const kneeCaps=leg.root.children.filter(o=>o.name==='hinge-fastener').slice(2);for(let j=0;j<kneeCaps.length;j++)kneeCaps[j].position.copy(pose.knee).add(V(0,0,j%2?.021:-.021));
  }
  light.intensity=engines.reduce((s,e)=>s+e.power,0)*.055;
  return{gear,pose,flaps:fins.map(f=>f.angle),sea:engines.filter(e=>!e.vacuum).map(e=>e.power),vacuum:engines.filter(e=>e.vacuum).map(e=>e.power)};
 }
 update(0,0,true,{gear:1});return{fins,engines,legs,update};
}

