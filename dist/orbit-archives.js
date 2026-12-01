import * as T from './assets/three.module.js';
import {identityPoint} from './identity.js';
import {getModule} from './modules.js?v=20';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),TAU=Math.PI*2,clamp=T.MathUtils.clamp,ease=x=>T.MathUtils.smootherstep(x,0,1),damp=(a,b,k,dt)=>T.MathUtils.lerp(a,b,1-Math.exp(-k*dt)),ROWS=6,TOTAL=18;
const accents={core:0xc6ab79,life:0x8db8b9,ai:0xad9ac0,lab:0x8ebfb2,journey:0xa3b58a,connect:0x80abbf};
export function archiveMetadata(id,index){
 const page=(index%TOTAL+TOTAL)%TOTAL,category=Math.floor(page/ROWS),row=page%ROWS;
 const title=getModule(id).tabs[category]+' / '+String(row+1).padStart(2,'0');
 return{page,total:TOTAL,lane:category,row,category,code:id.toUpperCase()+'-'+String(page+1).padStart(3,'0'),title,pending:!(id==='core'&&page===0)};
}
export const firstArchivePage=category=>clamp(category,0,TOTAL/ROWS-1)*ROWS;
export function archiveOrbitPoint(angle,reveal=1){
 const t=clamp(reveal,0,1),u=1-t,radius=T.MathUtils.lerp(.20,1.32,ease(t)),wave=.15*Math.sin(2*angle+.3)+.04*Math.sin(3*angle-.5);
 // One continuous lofted arc: upward and outward motion overlap, without three separate stops.
 const height=-.20*u*u*u+3*1.40*u*u*t+3*1.10*u*t*t+(wave-.035)*t*t*t;
 return V(Math.sin(angle)*radius,height,Math.cos(angle)*radius);
}
export function createOrbitArchiveRack(id,onSelect,onRetract){
 const labels=getModule(id).tabs,code=id.toUpperCase();
 const group=new T.Group();group.name='standing-orbit-archives';const items=[],hits=[],geometries=[],materials=[];
 const mat=(color,metalness=.1,roughness=.45)=>{const m=new T.MeshStandardMaterial({color,metalness,roughness});materials.push(m);return m;};
 const frame=mat(0x9ea99f,.55,.42),paper=mat(0xe5e5dc,.08,.56),ink=mat(0x40574f,.20,.47),accent=mat(accents[id],.5,.33),dark=mat(0x293c36,.2,.5);
 const geom=(w,h,d)=>{const g=new T.BoxGeometry(w,h,d);geometries.push(g);return g;},cover=geom(.26,.32,.010),inset=geom(.252,.312,.002),tab=geom(.040,.008,.014),spine=geom(.002,.278,.010),line=geom(.103,.005,.001),codePlate=geom(.19,.035,.001);
 const put=(g,geometry,m,p=V())=>{const mesh=new T.Mesh(geometry,m);mesh.position.copy(p);g.add(mesh);return mesh;};
 let atlas=null;if(typeof document!=='undefined'){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=768;const c=canvas.getContext('2d');
  function draw(){c.fillStyle='#e5e5dc';c.fillRect(0,0,768,768);for(let i=0;i<TOTAL;i++){const x=i%3*256,y=Math.floor(i/3)*128;c.fillStyle='#40574f';c.font='500 24px MiSans,sans-serif';c.fillText(labels[Math.floor(i/ROWS)],x+8,y+40);c.font='400 18px MiSans,sans-serif';c.fillText(code+' / '+String(i+1).padStart(2,'0'),x+8,y+80);}if(atlas)atlas.needsUpdate=true;}
  draw();atlas=new T.CanvasTexture(canvas);atlas.colorSpace=T.SRGBColorSpace;document.fonts?.load('500 24px MiSans',labels.join('')).then(draw);
 }
 const glyphPoints=[];for(let j=0;j<=96;j++){const p=identityPoint(j/96*TAU);glyphPoints.push(V(p.x*.047,p.y*.047,0));}const glyph=new T.TubeGeometry(new T.CatmullRomCurve3(glyphPoints),96,.0009,5,false),orb=new T.TorusGeometry(.017,.0008,6,40);geometries.push(glyph,orb);
 for(let i=0;i<TOTAL;i++){
  const file=new T.Group();file.name='orbital-file-'+String(i+1).padStart(2,'0');file.userData.archivePage=i;group.add(file);const body=put(file,cover,frame);hits.push(body);
  for(const side of [-1,1]){put(file,inset,paper,V(0,0,side*.006));put(file,spine,frame,V(-.125,0,side*.005));const emblem=put(file,glyph,ink,V(0,.045,side*.008)),core=put(file,orb,ink,V(0,.045,side*.0085));if(side<0){emblem.rotation.y=Math.PI;core.rotation.y=Math.PI;}
   if(atlas){const labelGeo=new T.PlaneGeometry(.195,.061),uv=labelGeo.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,(i%3+uv.getX(k))/3,1-(Math.floor(i/3)+1-uv.getY(k))/6);geometries.push(labelGeo);const labelMat=new T.MeshBasicMaterial({map:atlas,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});materials.push(labelMat);const label=put(file,labelGeo,labelMat,V(.008,-.092,side*.009));if(side<0)label.rotation.y=Math.PI;}
   else put(file,codePlate,ink,V(.008,-.094,side*.009));
  }
  put(file,tab,accent,V(-.075,.168,0));const scanMat=new T.MeshBasicMaterial({color:0x8ebfb2,transparent:true,opacity:0});materials.push(scanMat);const scan=put(file,geom(.232,.004,.002),scanMat,V(0,.12,.013));
  items.push({file,body,scan,angle:0,velocity:0,lift:0,liftVelocity:0,baseQuaternion:new T.Quaternion()});
 }
 let selected=0,target=0,progress=0,reveal=0,phase=.08,hover=-1,pending=null,simulationTime=0,auto=true,phaseTarget=null,readAngle=0,manualPause=0,glass=null;
 const focus=V(),readPosition=V(.64,.25,1.79),readNormal=V(.28,.43,1).normalize(),readUp=V(0,1,0),readQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(readNormal,V(),readUp));
 const metadata=index=>archiveMetadata(id,index);
 const emit=()=>{const meta=metadata(selected);onSelect?.(meta.category,meta);};
 function pulse(index,strength=1){for(let i=0;i<TOTAL;i++){const d=Math.min(Math.abs(i-index),TOTAL-Math.abs(i-index)),weight=Math.exp(-d*d*.36);items[i].velocity+=.8*weight*strength;items[i].liftVelocity+=.23*weight*strength;}}
 function selectPage(index,{read=false}={}){
  const next=(index%TOTAL+TOTAL)%TOTAL,changed=next!==selected;
  const keepReading=read||target===1||pending?.read===true;
  if(progress>.001&&changed){
   pending={index:next,read:keepReading};target=0;onRetract?.();return;
  }
  const hadPending=pending!==null;
  pending=null;
  if(changed){selected=next;emit();}
  if(keepReading){if(changed||read||hadPending)openFile();}
  else{phaseTarget=.34-next/TOTAL*TAU;manualPause=1.5;}
  pulse(next,.5);
 }
 function openFile(){
  if(pending){pending.read=true;return;}
  target=1;readAngle=selected/TOTAL*TAU+phase;phaseTarget=null;pulse(selected,.4);
 }
 function closeFile(){pending=null;target=0;}
 function hoverPage(index){const next=index===null?-1:(index%TOTAL+TOTAL)%TOTAL;if(next!==hover&&next>=0&&progress<.01)pulse(next);hover=next;}
 function update(dt,clock=0){
  dt=Math.min(Math.max(dt,0),3);simulationTime=clock;manualPause=Math.max(0,manualPause-dt);
  progress+=clamp(target-progress,-dt*.86,dt*.70);if(progress===0&&pending){const p=pending;pending=null;selected=p.index;emit();if(p.read)openFile();}
  if(reveal>.99&&progress===0&&target===0){if(phaseTarget!==null){const delta=Math.atan2(Math.sin(phaseTarget-phase),Math.cos(phaseTarget-phase));phase+=delta*(1-Math.exp(-dt*5));if(Math.abs(delta)<.003)phaseTarget=null;}else if(auto&&manualPause===0)phase=(phase+.09*dt*(hover>=0?.20:1))%TAU;}
  const take=ease(progress/.70),cameraMix=ease((progress-.56)/.44),scale=T.MathUtils.lerp(.38,1,ease(reveal));
  for(let i=0;i<TOTAL;i++){
   const item=items[i],distance=hover<0?99:Math.min(Math.abs(i-hover),TOTAL-Math.abs(i-hover)),weight=Math.exp(-distance*distance*.43),targetAngle=weight*.13,targetLift=weight*.08;
   // Stable spring integration also handles reduced-motion jumps without numerical explosions.
   const steps=Math.max(1,Math.ceil(dt/.022)),h=dt/steps;for(let k=0;k<steps;k++){item.velocity+=((targetAngle-item.angle)*52-item.velocity*8)*h;item.angle+=item.velocity*h;item.liftVelocity+=((targetLift-item.lift)*58-item.liftVelocity*8.4)*h;item.lift+=item.liftVelocity*h;}
   const angle=(i===selected&&progress>0?readAngle:i/TOTAL*TAU+phase),pos=archiveOrbitPoint(angle,reveal),yaw=angle+item.angle+(auto?.028*Math.sin(clock*1.2+i*.71):0),bank=auto?.025*Math.sin(clock*.9+i*.87):0;
   pos.y+=reveal*(item.lift+(auto?.014*Math.sin(clock*1.1+i*.64):0));item.baseQuaternion.setFromEuler(new T.Euler(0,yaw-Math.PI/2,bank,'YXZ'));
   // Page local X points radially, Y stays vertical; local Z is tangential to the orbit.
   item.file.position.copy(pos);item.file.quaternion.copy(item.baseQuaternion);item.file.scale.setScalar(scale);
   if(i===selected&&progress>0){const swing=ease((take-.28)/.72),direction=pos.clone().normalize(),turn=new T.Quaternion().setFromUnitVectors(direction,readPosition.clone().normalize()),radius=T.MathUtils.lerp(pos.length(),readPosition.length(),ease(take/.28));direction.applyQuaternion(new T.Quaternion().slerp(turn,swing));item.file.position.copy(direction).multiplyScalar(radius);item.file.quaternion.slerp(readQ,take);item.file.rotateY(.12*Math.sin(readAngle)*take*(1-take));item.file.scale.multiplyScalar(1+.22*take);}
   item.scan.visible=i===selected&&progress>.72&&progress<.96;item.scan.material.opacity=item.scan.visible?.55:0;item.scan.position.y=T.MathUtils.lerp(.13,-.13,ease((progress-.72)/.24));
  }
  group.updateWorldMatrix(true,true);const file=items[selected].file;focus.copy(file.getWorldPosition(V()));const quaternion=file.getWorldQuaternion(new T.Quaternion());return{progress,cameraMix,focus:focus.clone(),normal:V(0,0,1).applyQuaternion(quaternion),up:V(0,1,0).applyQuaternion(quaternion),right:V(1,0,0).applyQuaternion(quaternion),selected:metadata(selected).category,meta:metadata(selected),ready:progress>.965};
 }
 function reset(){selected=target=progress=reveal=0;phase=.08;hover=-1;pending=null;phaseTarget=null;manualPause=0;items.forEach(i=>i.angle=i.velocity=i.lift=i.liftVelocity=0);update(0,0);}
 reset();return{group,items,hits,metadata,update,get orbit(){return true;},get total(){return TOTAL;},get selected(){return metadata(selected).category;},get pageIndex(){return selected;},get meta(){return metadata(selected);},get progress(){return progress;},get open(){return target===1;},get phase(){return phase;},get reveal(){return reveal;},
  select:category=>selectPage(firstArchivePage(category)),selectPage,step:delta=>selectPage((pending?.index??selected)+delta),openFile,closeFile,hoverPage,hoverAt(){hoverPage(null);},rotate:dx=>{if(progress<.01){phase+=dx;phaseTarget=null;manualPause=1.5;}},panBy:dx=>{phase+=dx*2;phaseTarget=null;manualPause=1.5;},endPan(){},setReveal:p=>reveal=clamp(p,0,1),setMotion:enabled=>auto=enabled,setGlass:clear=>{glass=clear;paper.roughness=clear?.22:.56;},reset,
  dispose(){geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());atlas?.dispose();}
 };
}
