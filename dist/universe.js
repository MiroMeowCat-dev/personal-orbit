import * as T from './assets/three.module.js';
import {createGalacticSky} from './galactic-sky.js?v=45';
import {createStarship} from './starship.js?v=48';
import {createCoreBooster} from './ship-booster.js?v=49';
import {journeyActuation} from './ship-actuation.js?v=48';
import {createWorld,DOCK_PRESS} from './worlds.js?v=50';
import {createOrbitArchiveRack} from './orbit-archives.js?v=51';
import {createOrbitVault} from './orbit-vault.js?v=32';
import {createIdentityEmblem,OPENING_ORB_RADIUS} from './identity.js?v=22';
import {OPENING_TIMING,openingReveal} from './opening.js?v=39';
import {orbitalElements,orbitalPosition,orbitalMean} from './orbits.js?v=19';
import {setupStudio} from './studio.js';
import {createJourneyPath,ease} from './journey.js?v=33';
import {createJourneyCamera,createStationApproach,takeoffLead} from './journey-camera.js?v=50';
import {APPROACH_GATE,ORBIT_POWER,stationOrbit} from './station-flight.js?v=42';
import {sightlineClearance,stationSightline} from './camera-safety.js?v=50';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1,0),TAU=Math.PI*2;
const clamp=T.MathUtils.clamp,smooth=x=>{const t=clamp(x,0,1);return t*t*(3-2*t);};
const LANDING_GUIDE_OPACITY=.24;
const descentPush=progress=>ease((progress-.14)/.86);
const ids=['core','life','ai','lab','journey','connect'];
const cameraBounds={core:1.12,life:1.33,ai:1.36,lab:1.58,journey:1.48,connect:1.42};
export function createUniverse(canvas,callbacks){
 const attributes={alpha:true,antialias:true,powerPreference:'default'};
 const context=canvas.getContext('webgl2',attributes)||
  canvas.getContext('webgl2',{...attributes,antialias:false,powerPreference:'low-power'});
 if(!context){
  const error=new Error('WebGL 2.0 is unavailable');
  error.name='WebGLUnavailableError';
  throw error;
 }
 const renderer=new T.WebGLRenderer({canvas,context});

 renderer.setClearColor(0,0);renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,1,.003,180),studio=setupStudio(renderer,scene);
 const sun=new T.PointLight(0xe9cf9e,4.5,26,1.3);sun.position.set(0,1.3,1.4);scene.add(sun);
 const archiveFog=new T.Fog(0xe8e5e1,1000,2000);scene.fog=archiveFog;
 const home=new T.Group();scene.add(home);const worlds=new Map(),racks=new Map(),portals=new Map(),orbits=new Map(),opacityBases=new WeakMap(),foregroundFades=[];
 let state='overview',theme='light',mobile=innerWidth<=760,paused=false,clock=0,interactionClock=0,orbitClock=0,last=0,request,flight=null,active=null,returnTrip=null,zoom=1,focusId='core',dragging=false,moved=false,px=0,py=0,sx=0,sy=0,orbitYaw=0,orbitPitch=0,readReady=false,introTime=0,pendingDeparture=null,reducedMotion=false;
 const planetLabels=new Map([...document.querySelectorAll('.planet-label')].map(label=>[label.dataset.destination,label]));
 const hoverRing=document.querySelector('#planet-hover-ring');
 let hoverPointer=null,hoveredPlanet=null,labelPlanet=null,focusedPlanet=null,pressedPlanet=null,pointerId=null,dockFeedback=0;
 const emblem=createIdentityEmblem();scene.add(emblem.group);
 const wideAxes={up:Y,forward:V(0,0,1),elevation:.68};
 const portraitAxes={up:V(1,0,0),forward:V(0,Math.sin(.38),Math.cos(.38)),elevation:0};
 const portraitCoreTilt=new T.Quaternion().setFromAxisAngle(V(1,0,0),-.10);
 const portraitCoreOrientation=new T.Quaternion().setFromRotationMatrix(
  new T.Matrix4().lookAt(portraitAxes.forward,V(),portraitAxes.up)).multiply(portraitCoreTilt);
 const wideCoreOrientation=new T.Quaternion().setFromAxisAngle(V(1,0,0),-.27);
 function fade(root,alpha){root.visible=alpha>.001;root.traverse(o=>{if(!o.material)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){if(!opacityBases.has(m))opacityBases.set(m,{opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite});const b=opacityBases.get(m);m.opacity=b.opacity*alpha;m.transparent=alpha<.999||b.transparent;m.depthWrite=b.depthWrite&&alpha>.98;}});}
 function mesh(root,geo,mat,p=V()){const o=new T.Mesh(geo,mat);o.position.copy(p);root.add(o);return o;}
 function line(root,points,color,opacity){const o=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color,transparent:true,opacity}));root.add(o);return o;}
 // Actual distant stars and dust provide depth at every camera position.
 const starPoints=[],starColors=[];let seed=2497;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<2300;i++){const az=rand()*TAU,z=rand()*2-1,r=28+rand()*55,k=Math.sqrt(1-z*z);starPoints.push(Math.cos(az)*k*r,z*r,Math.sin(az)*k*r);const c=new T.Color().setHSL(.54+rand()*.12,.10+rand()*.30,.60+rand()*.35);starColors.push(c.r,c.g,c.b);}
 const starGeo=new T.BufferGeometry();starGeo.setAttribute('position',new T.Float32BufferAttribute(starPoints,3));starGeo.setAttribute('color',new T.Float32BufferAttribute(starColors,3));
 const sky=new T.Points(starGeo,new T.PointsMaterial({size:.055,sizeAttenuation:true,transparent:true,opacity:.78,vertexColors:true,depthWrite:false}));scene.add(sky);
 const galacticSky=createGalacticSky(scene,camera,renderer);
 let backdropOpacity=1;
 const coreWorld=createWorld('core'),core={group:coreWorld.group};core.group.scale.setScalar(4.80);core.group.rotation.x=-.27;worlds.set('core',coreWorld);home.add(core.group);
 for(const id of ids.slice(1)){const world=createWorld(id);
  world.group.scale.setScalar(id==='life'?1.08:1.16);home.add(world.group);worlds.set(id,world);const g=new T.Group();home.add(g);const pts=[];for(let i=0;i<=256;i++)pts.push(orbitalPosition(id,0,i/256*TAU));const orbit=line(g,pts,({life:0x8ab8c7,ai:0xb5a5df,lab:0x8db7bb,journey:0x98b68b,connect:0xb3b6cb})[id],.30),trail=line(g,Array.from({length:49},()=>V()),id==='ai'?0xb6a3dc:0x8bbbc0,.65);orbits.set(id,{group:g,orbit,trail});}
 const satelliteFrames=new Map(ids.slice(1).map(id=>{
  const q=worlds.get(id).archiveFrame.getWorldQuaternion(new T.Quaternion());
  return[id,{up:Y.clone().applyQuaternion(q),front:V(0,0,1).applyQuaternion(q)}];
 }));
 for(const id of ids){
  const world=worlds.get(id),orbitHeight=world.hatch.rimHeight-.17;
  const rack=createOrbitArchiveRack(id,orbitHeight,(index,meta)=>callbacks.onArchiveSelect?.(index,meta),()=>{readReady=false;callbacks.onArchiveRetract?.();});
  racks.set(id,rack);world.archiveFrame.add(rack.group);rack.group.visible=false;
  const portal=createOrbitVault(world,rack);portals.set(id,portal);portal.hide();
 }
 const corona=mesh(home,new T.TorusGeometry(1.92,.006,6,160),new T.MeshBasicMaterial({color:0xd6ba88,transparent:true,opacity:.35}));corona.rotation.x=Math.PI/2;const corona2=mesh(home,new T.TorusGeometry(2.10,.002,4,160),new T.MeshBasicMaterial({color:0x6c97a1,transparent:true,opacity:.25}));corona2.rotation.x=Math.PI/2;
 function fadeOrbitGuides(alpha){for(const {group} of orbits.values())fade(group,alpha);fade(corona,alpha);fade(corona2,alpha);}
 const openingOrbitPhase=orbitalElements.life.arg+orbitalElements.life.node+Math.PI/2;
 const openingOrbit=Array.from({length:257},(_,i)=>orbitalPosition('life',0,openingOrbitPhase-i/256*TAU));
 const openingScale=OPENING_ORB_RADIUS/(coreWorld.groundRadius*core.group.scale.x);
 const satelliteReveal={life:.36,ai:.55,lab:.62,journey:.67,connect:.72};
 function placeSatellite(id,position){
  const group=worlds.get(id).group,{up,front}=satelliteFrames.get(id);
  const outward=position.clone().projectOnPlane(up).normalize();
  const heading=Math.atan2(front.clone().cross(outward).dot(up),front.dot(outward));
  group.position.copy(position);group.quaternion.setFromAxisAngle(up,heading);
 }
 function layout(){for(const id of ids.slice(1)){placeSatellite(id,orbitalPosition(id,orbitClock));const mean=orbitalMean(id,orbitClock),pts=[];for(let i=0;i<=48;i++)pts.push(orbitalPosition(id,0,mean-.48+i/48*.48));orbits.get(id).trail.geometry.setFromPoints(pts);}}
 let fitKey='',fitDistance=24,viewYaw=0,viewPitch=0,viewDistance=0;
 function overviewDirection(axes,yaw,pitch){
  const elevation=axes.elevation+pitch;
  return axes.forward.clone().applyAxisAngle(axes.up,yaw).multiplyScalar(Math.cos(elevation))
   .addScaledVector(axes.up,Math.sin(elevation));
 }
 function overviewDistance(){
  const aspect=camera.aspect,axes=mobile?portraitAxes:wideAxes,key=`${aspect}:${mobile}`;
  if(key!==fitKey){
   // Fit the initial framing once. Dragging changes the heading at a fixed distance.
   const direction=overviewDirection(axes,0,0),right=V().crossVectors(axes.up,direction).normalize();
   const up=V().crossVectors(direction,right),tan=Math.tan(T.MathUtils.degToRad(22));
   fitDistance=mobile?34:21;
   for(const id of ids.slice(1)){
    const world=worlds.get(id),point=orbitalPosition(id,orbitClock).sub(core.group.position);
    const radius=world.radius*world.group.scale.x,depth=point.dot(direction);
    fitDistance=Math.max(fitDistance,depth+(Math.abs(point.dot(right))+radius+.3)/(tan*aspect*.88),
     depth+(Math.abs(point.dot(up))+radius+.8)/(tan*.76));
   }
   fitKey=key;
  }
  return fitDistance*zoom;
 }
 function overviewPose(yaw=orbitYaw,pitch=orbitPitch,distance=overviewDistance()){
  const axes=mobile?portraitAxes:wideAxes,pivot=core.group.position;
  return{position:overviewDirection(axes,yaw,pitch).multiplyScalar(distance).add(pivot),look:pivot,up:axes.up};
 }
 function updateOverviewPose(dt){
  const mix=reducedMotion?1:1-Math.exp(-dt*9);
  const turn=orbitYaw-viewYaw;
  viewYaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*mix;
  viewPitch=T.MathUtils.lerp(viewPitch,orbitPitch,mix);
  viewDistance=T.MathUtils.lerp(viewDistance,overviewDistance(),mix);
  applyPose(makePose(overviewPose(viewYaw,viewPitch,viewDistance)));
 }
 function snapOverviewPose(){
  viewYaw=orbitYaw;viewPitch=orbitPitch;viewDistance=overviewDistance();
  core.group.quaternion.copy(mobile?portraitCoreOrientation:wideCoreOrientation);
  applyPose(makePose(overviewPose(viewYaw,viewPitch,viewDistance)));
 }
 function showPlanetFeedback(id,pointsToPlanet=false){
  if(hoveredPlanet!==id){
   planetLabels.get(hoveredPlanet)?.classList.remove('planet-highlighted');
   hoveredPlanet=id;
   planetLabels.get(id)?.classList.add('planet-highlighted');
  }
  canvas.classList.toggle('planet-target',pointsToPlanet);
  if(id)setFocus(id);
 }
 function clearPlanetFeedback(){
  hoverPointer=labelPlanet=focusedPlanet=pressedPlanet=null;
  showPlanetFeedback(null);
  hoverRing.classList.remove('visible','pressed');
 }
 function labels(){
  const width=canvas.clientWidth,height=canvas.clientHeight,placed=[];
  const pixelsPerUnit=height/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2)));
  camera.updateMatrixWorld();
  const planets=ids.map(id=>{
   const world=worlds.get(id),center=world.group.getWorldPosition(V()),p=center.clone().project(camera);
   const depth=camera.position.distanceTo(center),r=world.groundRadius*world.group.getWorldScale(V()).x;
   return{id,center,r,x:(p.x+1)*width/2,y:(1-p.y)*height/2,radius:r*pixelsPerUnit/Math.sqrt(Math.max(1,depth*depth-r*r)),visible:p.z<1&&world.group.visible};
  });
  const main=planets[0];
  for(const planet of planets.slice(1)){
   if(sightlineClearance(camera.position,planet.center,{center:main.center,radius:main.r})<0)planet.visible=false;
  }
  const pointerPlanet=hoverPointer?planetAtPointer(hoverPointer):null;
  const selected=pressedPlanet??labelPlanet??pointerPlanet??focusedPlanet;
  showPlanetFeedback(selected,Boolean(pointerPlanet&&(!dragging||!moved)));
  const highlighted=planets.find(planet=>planet.id===selected&&planet.visible);
  hoverRing.classList.toggle('visible',Boolean(highlighted));
  hoverRing.classList.toggle('pressed',Boolean(highlighted&&pressedPlanet));
  if(highlighted){
   hoverRing.style.left=`${highlighted.x}px`;
   hoverRing.style.top=`${highlighted.y}px`;
   const clearance=clamp(highlighted.radius*.16,11,24);
   hoverRing.style.setProperty('--planet-halo-size',`${highlighted.radius*2+clearance}px`);
  }
  for(const {id,x,y,radius,visible} of planets){
   const label=planetLabels.get(id),w=label.offsetWidth||110,h=label.offsetHeight||32;
   const xMin=w/2+12,xMax=width-w/2-12,yMin=112,yMax=height-100-h,gap=id==='core'?16:11;
   const below=y+radius+gap,above=y-radius-gap-h,side=radius+w/2+gap;
   const candidates=[[x,below],[x,above],[x+side,y-h/2],[x-side,y-h/2]];
   for(const shift of [w*.58,-w*.58,w,-w,0])candidates.push([x+shift,below+h+8],[x+shift,above-h-8]);
   const position=candidates.map(([px,py])=>({x:clamp(px,xMin,xMax),y:clamp(py,yMin,yMax),w,h})).find(box=>{
    const coversPlanet=planets.some(p=>p.visible&&Math.hypot(Math.max(0,Math.abs(box.x-p.x)-w/2),Math.max(0,Math.abs(box.y+h/2-p.y)-h/2))<p.radius+5);
    return !coversPlanet&&!placed.some(p=>Math.abs(box.x-p.x)<(w+p.w)/2+7&&box.y<p.y+p.h+6&&box.y+h+6>p.y);
   });
   const show=visible&&Boolean(position);
   label.style.visibility=show?'visible':'hidden';
   if(!show)continue;
   label.style.left=`${position.x}px`;
   label.style.top=`${position.y}px`;
   label.classList.toggle('focused',id===focusId);
   placed.push(position);
  }
 }
 function setFocus(id){if(id===focusId)return;focusId=id;callbacks.onFocus?.(id);for(const [key,o] of orbits){o.orbit.material.opacity=key===id?.52:.18;o.trail.material.opacity=key===id?.95:.52;}}
 const ship=createStarship(),rocket=ship.group,booster=createCoreBooster();
 const SHIP_SCALE=.30,ROCKET_FOOT=ship.bottom*SHIP_SCALE,stackHeight=(booster.mount+booster.length-ship.bottom)*SHIP_SCALE;
 const SIDE_BOOSTER_RELEASE=.105,BOOSTER_RELEASE=.23,BOOSTER_CLEAR=.39;
 scene.add(rocket,booster.group);rocket.visible=false;
 rocket.scale.setScalar(SHIP_SCALE);booster.group.scale.setScalar(SHIP_SCALE);
 function positionBooster(position,quaternion){
  if(!booster.group.visible)fade(booster.group,1);
  booster.group.position.copy(position).add(V(0,-booster.mount*SHIP_SCALE,0).applyQuaternion(quaternion));
  booster.group.quaternion.copy(quaternion);
 }
 function updateBooster(release,p,throttle){
  if(!release||p>=BOOSTER_CLEAR){booster.group.visible=false;return;}
  const sideProgress=clamp((p-SIDE_BOOSTER_RELEASE)/(BOOSTER_CLEAR-SIDE_BOOSTER_RELEASE),0,1);
  const sidePower=throttle*(1-ease(sideProgress/.23));
  if(p<BOOSTER_RELEASE){
   positionBooster(rocket.position,rocket.quaternion);
   booster.update(clock,throttle,sideProgress,sidePower);
   return;
  }
  const t=(p-BOOSTER_RELEASE)/(BOOSTER_CLEAR-BOOSTER_RELEASE);
  positionBooster(release.position,release.quaternion);
  booster.group.position.addScaledVector(release.direction,.72*ease(t/.36)-1.12*t*t)
   .addScaledVector(release.followRight,.55*t*t);
  booster.group.rotateZ(-.32*ease(t));
  booster.update(clock,.46*(1-ease(t/.35)),sideProgress,sidePower);
  fade(booster.group,1-ease((t-.65)/.35));
 }
 const vapor=new T.Group();scene.add(vapor);const puffs=[];for(let i=0;i<24;i++){const p=mesh(vapor,new T.SphereGeometry(1,12,9),new T.MeshBasicMaterial({color:0xb7c8d0,transparent:true,opacity:.0,depthWrite:false}));puffs.push(p);}vapor.visible=false;
 function exhaustGround(anchor,normal,progress,landing=false){vapor.visible=progress>0&&progress<1;if(!vapor.visible)return;vapor.position.copy(anchor);vapor.quaternion.setFromUnitVectors(Y,normal);for(let i=0;i<puffs.length;i++){const a=i*2.39996,r=.015+(progress*((i%5)*.013+.06)),o=puffs[i];o.position.set(Math.cos(a)*r,.003+Math.sin(progress*Math.PI)*.012,Math.sin(a)*r);o.scale.setScalar(.009+Math.sin(progress*Math.PI)*(.025+(i%4)*.005));o.material.opacity=(landing?.10:.13)*Math.sin(progress*Math.PI);}}
 function basis(world){world.group.updateWorldMatrix(true,true);const site=world.site.getWorldPosition(V()),q=world.site.getWorldQuaternion(new T.Quaternion()),normal=Y.clone().applyQuaternion(q),right=V(1,0,0).applyQuaternion(q),front=V(0,0,1).applyQuaternion(q),scale=world.group.getWorldScale(V()).x;return{normal,site,right,front,scale};}
 function cameraSpheres(){return Array.from(worlds.values(),world=>{
  const scale=world.group.getWorldScale(V()).x;
  return{center:world.group.getWorldPosition(V()),radius:cameraBounds[world.id]*scale,surfaceRadius:world.groundRadius*scale};
 });}
 function landingPose(inOrbit=false,subject=active,orbit=flight?.orbit,spheres=flight?.spheres){
  const key=inOrbit?'orbit':'ground',previous=subject.views[key];
  if(previous?.aspect===camera.aspect)return previous.pose;
  const group=subject.world.group,center=group.getWorldPosition(V()),scale=group.getWorldScale(V()).x;
  const up=subject.frame.up;
  const right=V().crossVectors(up,subject.frame.front).normalize();
  const direction=subject.frame.front.clone().addScaledVector(up,.28).addScaledVector(right,.04).normalize();
  const fitDistance=(extent,width)=>Math.max(extent*2.76,extent/(Math.tan(T.MathUtils.degToRad(22))*camera.aspect*width));
  const distanceScale=subject.distanceScale??1;
  const groundDistance=fitDistance(scale*1.27,.88)*distanceScale;
  const extent=inOrbit?orbit.radius+(mobile?.20:.35):scale*1.27;
  const distance=inOrbit?fitDistance(extent,mobile?.92:.88)*distanceScale:groundDistance;
  let track=null;
  if(inOrbit){
   const approach=orbit.descent(-APPROACH_GATE);
   const points=Array.from({length:21},(_,i)=>{
    const sample=approach.sample(approach.duration*i/20);
    return[sample.position,descentPush(sample.approach)];
   });
   track={near:groundDistance*.89,points};
  }
  const clear=stationSightline(center,direction,subject.normal,up,distance,spheres??cameraSpheres(),{track,landingPad:true});
  const pose={position:center.clone().addScaledVector(clear,distance),look:center,up,
   touchdown:inOrbit?center.clone().addScaledVector(clear,track.near):null,track};
  subject.views[key]={aspect:camera.aspect,pose};
  return pose;
 }
 function descentPose(progress){
  const orbit=landingPose(true);
  const push=descentPush(progress);
  const position=orbit.position.clone().lerp(orbit.touchdown,push);
  const aim=orbit.look.clone().lerp(active.landing,.09*push);
  return makePose({position,look:aim,up:orbit.up},T.MathUtils.lerp(44,39,push));
 }
 function terminalLandingPose(){
  return active.touchdownView?.aspect===camera.aspect?active.touchdownView.pose:makePose(landingPose());
 }
 function closePose(fileState){if(active.rack.orbit){const s=active.world.group.getWorldScale(V()).x,offset=fileState.right.clone().multiplyScalar(mobile?0:.34*s).addScaledVector(fileState.up,mobile?-.44*s:0),target=fileState.focus.clone().add(offset);return{position:target.clone().addScaledVector(fileState.normal,(mobile?2.1:1.25)*s).addScaledVector(fileState.up,.035*s),look:target,up:fileState.up};}const b=basis(active.world),s=b.scale,focus=fileState.focus,side=mobile?0:.075*camera.aspect;return{position:focus.clone().addScaledVector(b.front,(mobile?.56:.46)*s).addScaledVector(b.normal,.12*s).addScaledVector(b.right,side*s),look:focus.clone().addScaledVector(b.right,side*s).addScaledVector(b.normal,(mobile?-.10:0)*s),up:b.normal};}
 function makePose(p,fov=44){return{position:p.position,focus:p.look?.clone(),quaternion:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(p.position,p.look,p.up||Y)),fov};}
 function applyPose(p){camera.near=state==='intro'?.08:state==='flight'?.003:.04;camera.position.copy(p.position);camera.quaternion.copy(p.quaternion);camera.fov=p.fov;camera.updateProjectionMatrix();}
 function visit(id,showRack=true){
  const world=worlds.get(id);scene.attach(world.group);world.group.updateWorldMatrix(true,true);
  const normal=world.landingNormal.clone().transformDirection(world.group.matrixWorld);
  const landing=world.landing.clone().applyMatrix4(world.group.matrixWorld).addScaledVector(normal,ROCKET_FOOT);
  const facing=world.archiveFrame.getWorldQuaternion(new T.Quaternion());
  const frame={up:Y.clone().applyQuaternion(facing),front:V(0,0,1).applyQuaternion(facing)};
  const a={id,world,rack:racks.get(id),portal:portals.get(id),expansion:0,expandTarget:0,landing,normal,frame,views:{}};
  a.portal.reset();
  if(showRack)a.rack.select(0);else a.portal.hide();
  return a;
 }
 function stash(a){if(!a)return;a.rack.closeFile();a.portal.reset();a.portal.hide();a.world.dock.set();fade(a.world.group,1);home.attach(a.world.group);if(a.heading)a.world.group.quaternion.copy(a.heading.start);}
 function planStation(destination,center,scale,spheres){
  const nearby=spheres.filter(body=>body.center.distanceToSquared(center)>.001);
  const orbitGap=destination.id==='core'?.25*scale:Math.max(.85,.47*scale);
  let best=null,bestGap=-Infinity;
  // Search alternate headings and a tighter parking orbit while keeping the pad on the meridian.
  const closest=nearby.reduce((nearest,body)=>body.center.distanceTo(center)-body.radius<
   nearest.center.distanceTo(center)-nearest.radius?body:nearest);
  const awayFromNeighbor=closest.center.clone().sub(center).normalize();
  const headings=[0,.24,-.24,.47,-.47,.73,-.73,1.04,-1.04,1.40,-1.40,1.88,-1.88,2.50,-2.50,Math.PI];
  search:for(const pole of [undefined,awayFromNeighbor])for(const distanceScale of [1,.85,1.18])for(const gapScale of [1,.82,.66])for(const yaw of headings){
   const rotation=new T.Quaternion().setFromAxisAngle(destination.frame.up,yaw);
   const normal=destination.normal.clone().applyQuaternion(rotation);
   const landing=destination.landing.clone().sub(center).applyQuaternion(rotation).add(center);
   const frame={up:destination.frame.up,front:destination.frame.front.clone().applyQuaternion(rotation)};
   const subject={...destination,normal,landing,frame,distanceScale,views:{}};
   const orbit=stationOrbit(center,normal,scale,center.distanceTo(landing),orbitGap*gapScale,pole);
   const pose=landingPose(true,subject,orbit,spheres);
   const rail=pose.touchdown.clone().sub(pose.position);
   let gap=Infinity;
   for(const body of nearby){
    const offset=body.center.clone().sub(pose.position);
    const t=clamp(offset.dot(rail)/rail.lengthSq(),0,1);
    gap=Math.min(gap,offset.addScaledVector(rail,-t).length()-body.radius);
    const relative=body.center.clone().sub(center);
    const inPlane=Math.hypot(relative.dot(normal),relative.dot(orbit.side));
    const offPlane=Math.sqrt(Math.max(0,relative.lengthSq()-inPlane*inPlane));
    gap=Math.min(gap,Math.hypot(inPlane-orbit.radius,offPlane)-body.radius);
    for(const [point] of pose.track.points)gap=Math.min(gap,point.distanceTo(body.center)-body.radius);
   }
   if(gap>bestGap){bestGap=gap;best={yaw,rotation,subject,orbit};}
   if(gap>.24)break search;
  }
  if(best.yaw){
   const start=destination.world.group.quaternion.clone();
   destination.heading={start,end:start.clone().premultiply(best.rotation)};
  }
  const {normal,landing,frame,distanceScale,views}=best.subject;
  Object.assign(destination,{normal,landing,frame,distanceScale,views});
  return best.orbit;
 }
 function begin(id,{reduced=false,intent='visit'}={}){
  if(!['overview','terminal'].includes(state))return;const originState=state,origin=state==='terminal'?active:visit('core',false);if(origin.id===id&&originState==='terminal')return;
  clearPlanetFeedback();
  if(originState==='overview')layout();const initial={position:camera.position.clone(),quaternion:camera.quaternion.clone(),fov:camera.fov},simple=originState==='overview'&&id==='core';
  active=simple?origin:visit(id,true);if(simple){active.portal.reset();}const destination=active,target=destination.world.group.getWorldPosition(V()),source=origin.world.group.getWorldPosition(V());
  const originQuaternion=originState==='terminal'?rocket.quaternion.clone():new T.Quaternion().setFromUnitVectors(Y,origin.normal);
  const scale=destination.world.group.getWorldScale(V()).x,spheres=cameraSpheres();
  const orbit=intent==='overview'?null:planStation(destination,target,scale,spheres);
  const arrivalAngle=TAU-.96,arrivalFrame=orbit?.frame(arrivalAngle),endpoint=arrivalFrame?.position??destination.landing;
  if(arrivalFrame)arrivalFrame.speed=orbit.radius*orbit.speed;
  const boosted=origin.id==='core'&&!simple&&id!=='core';
  const start=origin.landing.clone().addScaledVector(origin.normal,boosted?stackHeight:0);
  const obstacles=ids.filter(key=>key!==origin.id&&key!==id).map(key=>{const w=worlds.get(key),center=w.group.getWorldPosition(V()),scale=w.group.getWorldScale(V()).x,allowed=Math.min(center.distanceTo(origin.landing),center.distanceTo(endpoint))-.12;return{center,radius:Math.max(w.groundRadius*scale,Math.min((w.cameraRadius||w.groundRadius)*scale+1.05,allowed))};});
  const path=simple?null:createJourneyPath({obstacles,initialQuaternion:originQuaternion,start,source,sourceNormal:origin.normal,sourceRadius:origin.world.groundRadius*origin.world.group.getWorldScale(V()).x,target,landing:endpoint,normal:arrivalFrame?.radial??destination.normal,targetRadius:destination.world.groundRadius*destination.world.group.getWorldScale(V()).x,arrivalFrame});
  const lead=simple?0:takeoffLead(source,origin.normal,initial,boosted),duration=simple?2.8:path.duration;
  const sourceRadius=origin.world.groundRadius*origin.world.group.getWorldScale(V()).x;
  flight={id,intent,origin,destination,originState,simple,originQuaternion,initial,path,source,sourceRadius,target,spheres,orbit,arrivalAngle,
   boosterRelease:boosted?path.sample(BOOSTER_RELEASE):null,stackHeight:boosted?stackHeight:0,
   camera:null,aspect:camera.aspect,started:0,lead,duration};
  if(!reduced)prepareFlightCamera();
  flight.started=performance.now();
  state='flight';readReady=false;rocket.visible=!simple;rocket.position.copy(start);rocket.quaternion.copy(originQuaternion);
  updateBooster(flight.boosterRelease,0,0);
  fade(home,1);fade(origin.world.group,1);fade(destination.world.group,1);
  callbacks.onJourney?.({from:origin.id,to:id,returning:intent==='overview',simple});if(reduced)arrive();
 }
 function travel(id,options={}){if(state==='terminal'&&(active.expansion>0||active.rack.progress>0)){pendingDeparture=()=>begin(id,options);collapsePlanet();return;}begin(id,options);}
 function prepareFlightCamera(){
  const f=flight,final=makePose(landingPose(!!f.orbit));
  f.aspect=camera.aspect;
  if(f.simple){f.camera=createStationApproach(f.initial,final,f.source,f.spheres);f.duration=f.camera.duration;}
  else f.camera=createJourneyCamera({...f,final,sourceNormal:f.origin.normal});
 }
 function startReturn(){
  state='return';
  const initial={position:camera.position.clone(),quaternion:camera.quaternion.clone(),fov:camera.fov};
  const final=makePose(overviewPose());
  const rail=createStationApproach(initial,final,core.group.getWorldPosition(V()),cameraSpheres());
  returnTrip={started:performance.now(),rail};
 }
 function finishArrival(){
  const f=flight,id=active.id;
  if(f.origin!==active)stash(f.origin);
  fade(active.world.group,1);active.rack.group.scale.setScalar(1);active.portal.reset();
  active.world.dock.set();applyPose(terminalLandingPose());fade(home,1);
  if(active.touchdownView)fadeOrbitGuides(LANDING_GUIDE_OPACITY);
  rocket.position.copy(active.landing);rocket.visible=true;vapor.visible=false;flight=null;
  ship.update(clock,0,true,{gear:1,phase:'parked'});
  if(f.intent==='overview'){
   rocket.quaternion.copy(f.path.sample(1).quaternion);active.rack.group.visible=false;startReturn();
  }else{
   state='terminal';callbacks.onArrival(id,active.rack.meta);expandPlanet();
  }
 }
 function arrive(){
  if(state!=='flight'||!flight)return;
  booster.group.visible=false;
  if(!flight.orbit){finishArrival();return;}
  if(active.heading)active.world.group.quaternion.copy(active.heading.end);
  state='station-orbit';flight.angle=flight.arrivalAngle;flight.dockedAt=interactionClock;dockFeedback=0;
  rocket.visible=true;vapor.visible=false;callbacks.onOrbit?.(active.id);updateStation(0);
 }
 function dockHotspot(){
  const rect=canvas.getBoundingClientRect(),dock=active.world.dock;
  const position=dock.pad.localToWorld(dock.point.clone());
  camera.updateMatrixWorld();
  const screen=point=>{
   point.project(camera);
   return new T.Vector2((point.x+1)*rect.width/2,(1-point.y)*rect.height/2);
  };
  const center=screen(position);
  // Project the two surface axes to match the signal to the pad's angle and foreshortening.
  const across=screen(dock.pad.localToWorld(V(dock.width,.039,0))).sub(center);
  const along=screen(dock.pad.localToWorld(V(0,.039,dock.width))).sub(center);
  const xx=across.x**2+along.x**2, yy=across.y**2+along.y**2;
  const xy=across.x*across.y+along.x*along.y,spread=Math.hypot(xx-yy,2*xy);
  const width=2*Math.sqrt((xx+yy+spread)/2);
  const height=2*Math.sqrt(Math.max(0,(xx+yy-spread)/2));
  callbacks.onDockTarget?.({x:center.x,y:center.y,size:Math.max(46,width+8),width,height,angle:.5*Math.atan2(2*xy,xx-yy)});
 }
 function land(){
  if(state!=='station-orbit')return;
  state='descent';flight.descent=flight.orbit.descent(flight.angle);
  flight.descentTime=0;callbacks.onDescent?.();updateStation(0);
 }
 function updateStation(dt){
  const f=flight,dock=active.world.dock;
  if(state==='station-orbit'){
   if(!reducedMotion)f.angle=(f.angle+dt*f.orbit.speed)%TAU;
   const point=f.orbit.frame(f.angle);
   rocket.position.copy(point.position);rocket.quaternion.copy(point.quaternion);
   ship.update(clock,0,false,{...ORBIT_POWER,phase:'orbit',gear:0,dt,
    yaw:.24*Math.cos(f.angle),roll:.21*Math.sin(f.angle)});
   const phase=(interactionClock-f.dockedAt)*TAU/1.95;
   const pulse=reducedMotion?.97:.59+.58*(.5+.5*Math.cos(phase))**2;
   const highlighted=Number(callbacks.isDockHighlighted?.()??false);
   dockFeedback=reducedMotion?highlighted:T.MathUtils.lerp(dockFeedback,highlighted,1-Math.exp(-dt*18));
   f.dockSignal=pulse+dockFeedback*.48;
   dock.set(f.dockSignal);applyPose(makePose(landingPose(true)));dockHotspot();return;
  }
  f.descentTime+=dt;
  const elapsed=reducedMotion?f.descent.duration:f.descentTime;
  const point=f.descent.sample(elapsed),contact=Math.max(0,elapsed-f.descent.duration);
  const compression=reducedMotion?0:smooth(contact/.075)*(1-smooth((contact-.075)/.25));
  rocket.position.copy(point.position).addScaledVector(active.normal,-DOCK_PRESS*active.world.group.getWorldScale(V()).x*compression);
  rocket.quaternion.copy(point.quaternion);
  const signal=T.MathUtils.lerp(f.dockSignal,.62-.42*ease((point.approach-.82)/.18),ease(elapsed/.23));
  dock.set(signal+.9*compression,compression);
  const pose=descentPose(point.approach);
  applyPose(pose);
  fadeOrbitGuides(T.MathUtils.lerp(1,LANDING_GUIDE_OPACITY,ease(point.approach/.44)));
  const correction=Math.sin(Math.PI*point.approach);
  ship.update(clock,0,point.gear>.5,{phase:point.approach>0?'landing':'orbit',gear:point.gear,
   pitch:.72*correction,roll:.19*correction*Math.cos(f.angle),seaPower:point.seaPower,vacuumPower:point.vacuumPower,dt});
  if(reducedMotion||contact>=.55){
   active.touchdownView={aspect:camera.aspect,pose};
   finishArrival();
  }
 }
 function updateFlight(dt){
  const f=flight,elapsed=(performance.now()-f.started)/1000;
  if(!f.camera||f.aspect!==camera.aspect)prepareFlightCamera();
  const p=clamp((elapsed-f.lead)/f.duration,0,1);
  if(active.heading){
   const heading=active.heading,turn=ease(f.simple?elapsed/f.duration:p/.61);
   active.world.group.quaternion.slerpQuaternions(heading.start,heading.end,turn);
  }
  let phase='core';
  if(f.simple)applyPose(f.camera.sample(elapsed));
  else{
   const point=f.path.sample(p);
   rocket.position.copy(point.position);rocket.quaternion.copy(point.quaternion);
   const rig=f.camera.sample(elapsed);
   applyPose(rig);phase=rig.phase;
   const ignite=ease((elapsed-f.lead+.18)/.18);
   const throttle=p<.075?(ignite*.17+.65*ease(p/.075)):p>.82?T.MathUtils.lerp(.82,f.orbit?.18:.08,ease((p-.82)/.18)):.82;
   const actuation=journeyActuation(f.path,p,f.duration,throttle);
   if(f.boosterRelease){
    if(p<BOOSTER_RELEASE){actuation.gear=0;actuation.phase='boost';}
    const upperPower=ease((p-BOOSTER_RELEASE)/.065);
    actuation.seaPower*=upperPower;
    actuation.vacuumPower*=upperPower;
   }
   if(f.orbit&&p>.76){actuation.gear=0;actuation.phase='cruise';actuation.seaPower=ORBIT_POWER.seaPower*throttle/.18;actuation.vacuumPower=ORBIT_POWER.vacuumPower*throttle/.18;}
   ship.update(clock,throttle,!f.orbit&&p>.80,{...actuation,dt});
   updateBooster(f.boosterRelease,p,throttle);
   if(p<.25)exhaustGround(f.origin.landing.clone().addScaledVector(f.origin.normal,-ROCKET_FOOT),f.origin.normal,clamp(p/.25,0,1));
   else if(!f.orbit&&p>.88)exhaustGround(active.landing.clone().addScaledVector(active.normal,-ROCKET_FOOT),active.normal,clamp((p-.88)/.12,0,1),true);
   else vapor.visible=false;
  }
  callbacks.onProgress({id:f.id,phase,progress:clamp(elapsed/(f.lead+f.duration),0,1)});
  if(p>=1)arrive();
 }
 function restore(){pendingDeparture=null;booster.group.visible=false;if(flight){const f=flight;if(f.origin!==f.destination)stash(f.destination);if(f.originState==='terminal'){active=f.origin;fade(active.world.group,1);active.expansion=active.expandTarget=0;active.portal.reset();flight=null;state='terminal';vapor.visible=false;rocket.visible=true;rocket.position.copy(active.landing);rocket.quaternion.copy(f.originQuaternion);ship.update(clock,0,true,{gear:1,phase:'parked'});fade(home,1);applyPose(terminalLandingPose());callbacks.onArrival(active.id,active.rack.meta);return;}stash(f.origin);}else if(active)stash(active);active=null;state='overview';flight=null;returnTrip=null;rocket.visible=false;vapor.visible=false;fade(home,1);layout();snapOverviewPose();callbacks.onReturn();}
 function finishHome(){pendingDeparture=null;if(active)stash(active);active=null;state='overview';flight=null;returnTrip=null;rocket.visible=false;vapor.visible=false;fade(home,1);layout();snapOverviewPose();callbacks.onReturn();}
 function returnHome({reduced=false}={}){if(state!=='terminal')return;if(active.expansion>0||active.rack.progress>0){pendingDeparture=()=>returnHome({reduced});collapsePlanet();return;}if(active.id==='core'){if(reduced){finishHome();return;}active.rack.closeFile();startReturn();return;}begin('core',{reduced,intent:'overview'});}
 function archivePose(){const b=basis(active.world),s=b.scale;if(active.rack.orbit){
  const center=active.world.group.getWorldPosition(V()),up=active.frame.up;
  const outward=terminalLandingPose().position.clone().sub(center).normalize();
  const lift=active.world.hatch.lid.position.y;
  const distance=((mobile?Math.max(6.4,1.72/(Math.tan(T.MathUtils.degToRad(20))*camera.aspect)):4.65)+lift*1.14)*s;
  return{position:center.clone().addScaledVector(outward,distance),look:center.clone().addScaledVector(up,(.11+lift*.67)*s),up};
 }const center=b.site.clone().addScaledVector(b.normal,.13*s);return{position:center.clone().addScaledVector(b.front,(mobile?1.05:.39)*s).addScaledVector(b.normal,(mobile?.48:.28)*s).addScaledVector(b.right,(mobile?.09:.40)*s),look:center,up:b.normal};}
 function expandPlanet(){if(state!=='terminal'||active.expandTarget===1)return;active.expandTarget=1;callbacks.onUnfoldStart?.(true);}
 function collapsePlanet(){if(state!=='terminal')return;active.rack.closeFile();readReady=false;active.expandTarget=0;callbacks.onUnfoldStart?.(false);}
 function clearForeground(opacity,{strength=1,arrival=1,origin=null,originStrength=0}={}){
  const points=arrival>0?[active.world.group.getWorldPosition(V()),active.landing]:[];
  for(const world of worlds.values()){
   const mix=world===origin?strength*originStrength:strength;
   if(world===active.world||!world.group.visible||mix===0)continue;
   const radius=(world.groundRadius+.07)*world.group.getWorldScale(V()).x;
   const body={center:world.group.getWorldPosition(V()),radius};
   const clearance=point=>T.MathUtils.smoothstep(sightlineClearance(camera.position,point,body),.03,.37);
   const visibility=Math.min(clearance(rocket.position),T.MathUtils.lerp(1,Math.min(1,...points.map(clearance)),arrival));
   if(visibility<1){
    const base=world.group.parent===home?opacity:1;
    fade(world.group,base*T.MathUtils.lerp(1,visibility,mix));
    foregroundFades.push([world.group,base]);
   }
  }
 }
 function updateTerminal(dt){const a=active,r=a.rack,previous=a.expansion;if(a.expandTarget===1||r.progress<.02)a.expansion+=reducedMotion?a.expandTarget-a.expansion:clamp(a.expandTarget-a.expansion,-dt/1.6,dt/3.2);a.portal.apply(a.expansion,clock);const dock=a.world.dock;rocket.position.copy(dock.pad.localToWorld(dock.point.clone())).addScaledVector(a.normal,ROCKET_FOOT);r.setMotion?.(!paused&&!reducedMotion);const s=r.update(reducedMotion?3:dt,interactionClock),landing=terminalLandingPose(),inside=makePose(archivePose(),40),u=a.rack.orbit?ease(a.expansion/.32):ease((a.expansion-.50)/.50),base={position:landing.position.clone().lerp(inside.position,u),quaternion:landing.quaternion.clone().slerp(inside.quaternion,u),fov:T.MathUtils.lerp(landing.fov,inside.fov,u)},close=makePose(closePose(s),mobile?44:36),mix=s.cameraMix;applyPose({position:base.position.clone().lerp(close.position,mix),quaternion:base.quaternion.clone().slerp(close.quaternion,mix),fov:T.MathUtils.lerp(base.fov,close.fov,mix)});backdropOpacity=1-.93*mix;rocket.visible=true;const homeOpacity=1-ease(a.expansion/.65);fade(home,homeOpacity);if(a.touchdownView)fadeOrbitGuides(LANDING_GUIDE_OPACITY*homeOpacity);
  if(previous<1&&a.expansion===1)callbacks.onArchiveReady?.();if(previous>0&&a.expansion===0){callbacks.onPlanetRestored?.();if(pendingDeparture){const next=pendingDeparture;pendingDeparture=null;next();return;}}
  if(s.ready&&r.open&&!readReady){readReady=true;callbacks.onArchiveOpen?.(r.selected,r.meta);}if(!r.open)readReady=false;
 }
 function introPose(){const rect=document.querySelector('#opening-mark').getBoundingClientRect(),h=canvas.clientHeight,w=canvas.clientWidth,width=rect.width||205,dist=h*260/(2*Math.tan(T.MathUtils.degToRad(22))*64*width),cx=(rect.left+rect.width*.5)/w,cy=(rect.top+rect.height*74/174)/h;return{position:V((cx-.5)*w/h*2*dist*Math.tan(T.MathUtils.degToRad(22)),(.5-cy)*2*dist*Math.tan(T.MathUtils.degToRad(22)),0),distance:dist};}
 function beginIntro(){if(state!=='overview')return;clearPlanetFeedback();state='intro';introTime=0;layout();rocket.visible=booster.group.visible=false;}
 function revealSatellites(progress,orbitHandover){
  for(const [id,start] of Object.entries(satelliteReveal)){
   const reveal=ease((progress-start)/.22),{orbit,trail}=orbits.get(id);
   fade(worlds.get(id).group,reveal);
   fade(orbit,id==='life'?orbitHandover:reveal);
   fade(trail,id==='life'?ease((progress-.73)/.22):reveal);
  }
  const coronaReveal=ease((progress-.56)/.31);
  fade(corona,coronaReveal);fade(corona2,coronaReveal);
 }
 function parkAtCore(){
  core.group.updateWorldMatrix(true,true);
  const normal=coreWorld.landingNormal.clone().transformDirection(core.group.matrixWorld);
  rocket.position.copy(coreWorld.landing).applyMatrix4(core.group.matrixWorld).addScaledVector(normal,ROCKET_FOOT+stackHeight);
  rocket.quaternion.setFromUnitVectors(Y,normal);
  rocket.visible=true;
  ship.update(clock,0,false,{gear:0,phase:'boost'});
  positionBooster(rocket.position,rocket.quaternion);
  booster.update(clock,0);
 }
 function updateIntro(){
  const p=introPose(),{volume,reveal}=OPENING_TIMING,morph=clamp((introTime-volume)/(reveal-volume),0,1);
  const progress=openingReveal(introTime),pull=ease((progress-.17)/.83);
  const orbitMix=ease((progress-.19)/.48),orbitHandover=ease((progress-.67)/.19);
  const initial=makePose({position:V(0,0,p.distance),look:V()});
  const final=makePose(overviewPose());
  const position=initial.position.clone().lerp(final.position,pull);
  const quaternion=initial.quaternion.clone().slerp(final.quaternion,pull);
  if(mobile)core.group.quaternion.copy(quaternion).multiply(portraitCoreTilt).slerp(portraitCoreOrientation,ease((progress-.72)/.28));
  else core.group.quaternion.copy(wideCoreOrientation);
  const firstCenter=p.position.clone().sub(initial.position).applyQuaternion(initial.quaternion.clone().invert());
  const lastCenter=final.position.clone().negate().applyQuaternion(final.quaternion.clone().invert());
  const firstDepth=-firstCenter.z,lastDepth=-lastCenter.z,lerp=T.MathUtils.lerp;
  const depth=lerp(firstDepth,lastDepth,pull);
  // Match both screen position and apparent radius through the camera handover.
  const center=V(lerp(firstCenter.x/firstDepth,lastCenter.x/lastDepth,pull)*depth,
   lerp(firstCenter.y/firstDepth,lastCenter.y/lastDepth,pull)*depth,-depth);
  home.position.copy(center.applyQuaternion(quaternion).add(position));
  const scale=depth*lerp(openingScale/firstDepth,1/lastDepth,pull);
  home.scale.setScalar(scale);
  applyPose({position,quaternion,fov:44});

  const surface=ease((progress-.04)/.36);
  fade(core.group,surface);
  emblem.group.position.copy(home.position);
  // Keep an opaque sphere inside the emerging shell to preserve its silhouette and occlusion.
  emblem.update(morph,{
   orbit:openingOrbit,orbitScale:scale,orbitMix,ribbonOpacity:1-orbitHandover,
   orbitColor:orbits.get('life').orbit.material.color,
   orbScale:scale/openingScale*(1-.008*surface),showOrb:progress<.40
  });

  const lifeArrival=ease((progress-.18)/.70);
  placeSatellite('life',orbitalPosition('life',orbitClock,orbitalMean('life',orbitClock)-(1-lifeArrival)));
  revealSatellites(progress,orbitHandover);
  if(progress>=.95)parkAtCore();
  backdropOpacity=pull;
 }
 function endIntro(){
  state='overview';
  home.scale.setScalar(1);home.position.set(0,0,0);emblem.group.visible=false;
  fade(core.group,1);revealSatellites(1,1);layout();snapOverviewPose();
  parkAtCore();labels();
 }
 function renderFrame(t){const dt=Math.min((t-last)/1000,.12);last=t;backdropOpacity=1;interactionClock+=dt;if(!paused)clock+=dt;if(state==='overview'){if(!paused){orbitClock+=dt;layout();}updateOverviewPose(dt);labels();parkAtCore();}else if(state==='intro')updateIntro();else if(state==='flight')updateFlight(dt);else if(state==='station-orbit'||state==='descent')updateStation(dt);else if(state==='terminal')updateTerminal(dt);else if(state==='return'){const elapsed=(performance.now()-returnTrip.started)/1000,p=clamp(elapsed/returnTrip.rail.duration,0,1);applyPose(returnTrip.rail.sample(elapsed));rocket.visible=p<.65;ship.update(clock,0,true,{gear:1,phase:'parked'});if(p>=1)finishHome();}
  for(const world of worlds.values())world.update?.(clock);if(state==='terminal'){active.portal.apply(active.expansion,clock);if(active.expansion>.05&&!active.rack.orbit){const sc=active.world.group.getWorldScale(V()).x,u=ease((active.expansion-.50)/.50);archiveFog.color.setHex(theme==='dark'?0x1a2420:0xe8e5e1);archiveFog.near=T.MathUtils.lerp(15,.82,u)*sc;archiveFog.far=T.MathUtils.lerp(30,1.13,u)*sc;}else{archiveFog.near=1000;archiveFog.far=2000;}}else{archiveFog.near=1000;archiveFog.far=2000;}
  if(state==='station-orbit'||state==='descent')clearForeground(1);
  else if(state==='terminal'&&active.expansion<.65)clearForeground(1-ease(active.expansion/.65));
  else if(state==='flight'){
   const time=(performance.now()-flight.started)/1000;
   const progress=(time-flight.lead)/flight.duration;
   if(flight.simple){if(progress>.82)clearForeground(1,{strength:ease((progress-.82)/.18)});}
   else if(progress>.07)clearForeground(1,{strength:ease((progress-.07)/.13),
    arrival:flight.orbit?ease((progress-.84)/.16):0,
    origin:flight.origin.world,originStrength:ease((progress-.26)/.14)});
  }
  const dark=theme==='dark';
  galacticSky.update(dark,backdropOpacity,dt,reducedMotion);
  sky.material.opacity=(dark?.14:.07)*backdropOpacity;
  renderer.render(scene,camera);
  for(const [group,opacity] of foregroundFades)fade(group,opacity);
  foregroundFades.length=0;
  request=requestAnimationFrame(frame);}
 function resize(){mobile=innerWidth<=760;renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);camera.aspect=canvas.clientWidth/canvas.clientHeight;camera.updateProjectionMatrix();if(state==='overview'){snapOverviewPose();labels();}else if(state==='terminal')updateTerminal(0);}
 const ray=new T.Raycaster(),pickSphere=new T.Sphere(),pickPoint=V(),pickScale=V();
 let dragPoint=null,dragTime=0;
 function setRay(e){const r=canvas.getBoundingClientRect();camera.updateMatrixWorld();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);}
 function planetAtPointer(e){
  setRay(e);
  let nearest=null,distance=Infinity;
  for(const world of worlds.values()){
   if(!world.group.visible)continue;
   world.group.getWorldPosition(pickSphere.center);
   pickSphere.radius=world.groundRadius*world.group.getWorldScale(pickScale).x;
   const point=ray.ray.intersectSphere(pickSphere,pickPoint);
   if(!point)continue;
   const depth=point.distanceToSquared(ray.ray.origin);
   if(depth<distance){distance=depth;nearest=world.id;}
  }
  return nearest;
 }
 function hit(e,objects){setRay(e);return ray.intersectObjects(objects,true);}
 function pageHit(e){const h=hit(e,active.rack.hits);if(!h.length)return null;if(active.rack.orbit){const shell=hit(e,[active.world.body,active.world.hatch.lid]);if(shell[0]&&shell[0].distance<h[0].distance-.001)return null;}if(h[0].object.userData.archiveBatch)return h[0].instanceId;let o=h[0].object;while(o&&o.userData.archivePage===undefined)o=o.parent;return o?.userData.archivePage??null;}
 function fieldPoint(e){
  setRay(e);
  if(active.rack.orbit){
   const frame=active.world.archiveFrame,center=frame.localToWorld(V(0,active.rack.orbitHeight,0));
   const plane=new T.Plane().setFromNormalAndCoplanarPoint(active.frame.up,center);
   const point=ray.ray.intersectPlane(plane,V());
   return point?frame.worldToLocal(point):null;
  }
  const b=basis(active.world),plane=new T.Plane().setFromNormalAndCoplanarPoint(b.normal,b.site.clone().addScaledVector(b.normal,.13*b.scale));
  const point=ray.ray.intersectPlane(plane,V());
  return point?active.world.site.worldToLocal(point):null;
 }
 const passedDragThreshold=e=>Math.hypot(e.clientX-sx,e.clientY-sy)>(e.pointerType==='touch'?10:7);
 canvas.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||pointerId!==null||!['overview','terminal'].includes(state))return;
  pointerId=e.pointerId;dragging=true;moved=false;px=sx=e.clientX;py=sy=e.clientY;
  canvas.setPointerCapture(e.pointerId);
  if(state==='overview'){
   hoverPointer=e.pointerType==='touch'?null:e;
   pressedPlanet=planetAtPointer(e);
  }else dragPoint=fieldPoint(e);
  dragTime=performance.now();
 });
 canvas.addEventListener('pointermove',e=>{
  if(dragging){
   if(e.pointerId!==pointerId||!['overview','terminal'].includes(state))return;
   const dx=e.clientX-px,dy=e.clientY-py;
   if(!moved){
    if(!passedDragThreshold(e))return;
    moved=true;pressedPlanet=hoverPointer=null;
   }
   if(state==='overview'){
    orbitYaw+=dx*.003;orbitPitch=clamp(orbitPitch+dy*.002,-.38,.32);
   }else if(active.rack.open)active.rack.rotate(dx*.010);
   else if(active.expansion===1){
    const next=fieldPoint(e),now=performance.now();
    if(next&&dragPoint)active.rack.panBy(next.x-dragPoint.x,next.z-dragPoint.z,(now-dragTime)/1000);
    dragPoint=next;dragTime=now;
   }
   px=e.clientX;py=e.clientY;return;
  }
  if(state==='overview')hoverPointer=e.pointerType==='touch'?null:e;
  else if(state==='terminal'&&active.expansion===1){
   const page=pageHit(e);
   if(page!==null)active.rack.hoverPage(page);
   else{const p=fieldPoint(e);if(p)active.rack.hoverAt(p.x,p.z);else active.rack.hoverPage(null);}
  }
 });
 canvas.addEventListener('pointerup',e=>{
  if(e.pointerId!==pointerId)return;
  const planet=pressedPlanet,dragged=moved||passedDragThreshold(e);
  pointerId=pressedPlanet=null;dragging=false;
  if(state==='overview'){
   hoverPointer=e.pointerType==='touch'||!canvas.matches(':hover')?null:e;
   if(!dragged&&planet)callbacks.onSelect?.(planet);
  }else if(state==='terminal'){
   active.rack.endPan();
   if(dragged||active.expansion<.995)return;
   const page=pageHit(e);
   if(page!==null){readReady=false;active.rack.selectPage(page,{read:true});}
  }
 });
 canvas.addEventListener('pointerleave',()=>{hoverPointer=null;active?.rack.hoverPage(null);});
 function cancelPointer(e){
  if(e.pointerId!==pointerId)return;
  pointerId=pressedPlanet=hoverPointer=null;dragging=false;active?.rack.endPan();
 }
 canvas.addEventListener('pointercancel',cancelPointer);
 canvas.addEventListener('lostpointercapture',cancelPointer);
 let wheelAt=0;canvas.addEventListener('wheel',e=>{if(state!=='terminal'||active.expansion<.995||active.rack.open)return;e.preventDefault();if(performance.now()-wheelAt<90)return;wheelAt=performance.now();active.rack.step(e.deltaY>0?1:-1);},{passive:false});
 for(const [id,label] of planetLabels){
  label.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')labelPlanet=id;});
  label.addEventListener('pointerleave',()=>{if(labelPlanet===id)labelPlanet=null;});
  label.addEventListener('focus',()=>{if(label.matches(':focus-visible'))focusedPlanet=id;});
  label.addEventListener('blur',()=>{if(focusedPlanet===id)focusedPlanet=null;});
 }
 let sceneAvailable=true,resolveFirstFrame,rejectFirstFrame;
 const firstFrame=new Promise((resolve,reject)=>{resolveFirstFrame=resolve;rejectFirstFrame=reject;});
 const resizeObserver=new ResizeObserver(()=>{
  if(!sceneAvailable)return;
  try{resize();}catch(error){stopScene(error);}
 });
 function stopScene(error){
  if(!sceneAvailable)return;
  sceneAvailable=false;
  cancelAnimationFrame(request);
  resizeObserver.disconnect();
  if(rejectFirstFrame)rejectFirstFrame(error);
  else callbacks.onUnavailable?.(error);
 }
 function frame(t){
  if(!sceneAvailable)return;
  try{
   renderFrame(t);
   if(resolveFirstFrame){
    resolveFirstFrame();
    resolveFirstFrame=rejectFirstFrame=null;
   }
  }catch(error){stopScene(error);}
 }
 document.addEventListener('visibilitychange',()=>{
  cancelAnimationFrame(request);
  if(sceneAvailable&&!document.hidden){last=performance.now();request=requestAnimationFrame(frame);}
 });
 canvas.addEventListener('webglcontextlost',()=>stopScene());
 function setTheme(value){
  theme=value;
  const dark=theme==='dark';
  scene.environmentIntensity=dark?.46:.98;
  renderer.toneMappingExposure=dark?1.01:1.03;
  studio.key.color.setHex(dark?0xfff3e4:0xfff2e1);
  studio.key.position.set(dark?-10:-6.6,dark?6:7,dark?1.5:4.5);
  studio.key.intensity=dark?3.30:2.72;
  studio.ambient.intensity=dark?.28:.90;
  studio.fill.color.setHex(dark?0xb4cbe8:0xd9e8ec);
  studio.fill.intensity=dark?.24:.76;
  studio.rim.color.setHex(dark?0xc0cfe1:0xe7ebdf);
  studio.rim.intensity=dark?1.16:1.80;
  sun.intensity=dark?3.1:4.5;
  coreWorld.setFinish(dark);
  sky.material.color.setHex(dark?0xffffff:0x737568);
  for(const {orbit,trail} of orbits.values()){
   orbit.material.color.setHex(dark?0x8cb9b8:0x9d9e92);
   trail.material.color.setHex(dark?0xb9ccb7:0x9b7247);
  }
 }
 layout();resize();resizeObserver.observe(canvas.parentElement);request=requestAnimationFrame(frame);
 return{firstFrame,travel,beginIntro,setIntroTime:seconds=>introTime=seconds,endIntro,collapsePlanet,skip:arrive,land,cancel:restore,returnHome,setTheme,setReduced:v=>reducedMotion=v,setPaused:v=>paused=v,zoom:amount=>{zoom=clamp(zoom+amount*.035,.82,1.35);},reset:()=>{orbitYaw=0;orbitPitch=0;zoom=1;fitKey="";},setGlass:clear=>active?.rack.setGlass(clear),stepArchive:delta=>{if(active?.expansion===1)active.rack.step(delta);},selectArchive:index=>{if(active?.expansion===1)active.rack.select(index);},openArchive:()=>{if(active){if(active.expansion<1){expandPlanet();return;}readReady=false;active.rack.openFile();}},closeArchive:()=>{active?.rack.closeFile();readReady=false;}};
}
