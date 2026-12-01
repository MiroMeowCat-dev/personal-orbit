import * as T from './assets/three.module.js';
import {ARCHIVE_ROWS as ROWS,ARCHIVE_LANES as LANES,ROW_SPACING as DZ,LANE_SPACING as DX,damp,archiveHeight} from './archive-motion.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=T.MathUtils.clamp,ease=x=>T.MathUtils.smootherstep(x,0,1),wrap=(x,n)=>(x%n+n)%n;
const labels={core:['个人档案','星系结构','保持连接'],life:['照片档案','影像手记','旅行足迹'],ai:['作品索引','创作过程','关联链接'],lab:['实验档案','技能图谱','项目记录'],journey:['成长轨迹','未来实习','阶段记录'],connect:['国内平台','海外平台','联系我']};
const accents={core:0xc6ab79,life:0x8db8b9,ai:0xad9ac0,lab:0x8eafa3,journey:0xa3b58a,connect:0x80abbf};
function rounded(w,h,d){const shape=new T.Shape(),r=.004;shape.moveTo(-w/2+r,-h/2);shape.lineTo(w/2-r,-h/2);shape.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);shape.lineTo(w/2,h/2-r);shape.quadraticCurveTo(w/2,h/2,w/2-r,h/2);shape.lineTo(-w/2+r,h/2);shape.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);shape.lineTo(-w/2,-h/2+r);shape.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);const g=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,bevelSegments:2,curveSegments:6});g.translate(0,0,-d/2);return g;}
export function createArchiveRack(id,onSelect,onRetract){
 const group=new T.Group();group.name='interactive-file-field';const items=[],hits=[],pale=new T.MeshStandardMaterial({color:0xe8e6df,metalness:.12,roughness:.39}),ink=new T.MeshStandardMaterial({color:0x52615c,metalness:.5,roughness:.35}),edge=new T.MeshStandardMaterial({color:0xb9c3b9,metalness:.6,roughness:.28}),accent=new T.MeshStandardMaterial({color:accents[id],metalness:.66,roughness:.29}),slotMat=new T.MeshStandardMaterial({color:0x354744,roughness:.57});
 const geos={cover:rounded(.126,.094,.005),inset:rounded(.115,.083,.0015),glass:rounded(.122,.090,.001),large:new T.TorusGeometry(.026,.0014,8,64),small:new T.TorusGeometry(.011,.0012,8,48),fine:new T.TorusGeometry(.021,.00065,6,48),spine:new T.BoxGeometry(.003,.082,.009),tab:new T.BoxGeometry(.023,.004,.009),trace:new T.BoxGeometry(.0015,.037,.001),scan:new T.PlaneGeometry(.114,.0015)};
 const inner=new T.MeshStandardMaterial({color:0xe7e6dc,metalness:.08,roughness:.48});
 const put=(root,g,m,p=V())=>{const o=new T.Mesh(g,m);o.position.copy(p);root.add(o);return o;};
 for(let lane=0;lane<LANES;lane++){put(group,new T.BoxGeometry(.133,.008,.42),pale,V((lane-1)*DX,.003,0));put(group,new T.BoxGeometry(.117,.001,.402),slotMat,V((lane-1)*DX,.008,0));}
 let atlas=null,canvas=null;if(typeof document!=='undefined'){canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1024;atlas=new T.CanvasTexture(canvas);atlas.colorSpace=T.SRGBColorSpace;}
 const total=LANES*ROWS;
 // Shared solid parts are instanced; every instance still has its own slot, wave and extraction transform.
 const parts=[[geos.cover,pale,V()],[geos.inset,inner,V(0,0,.004)],[geos.spine,ink,V(-.057,0,.004)],[geos.spine,ink,V(.057,0,.004)],[geos.tab,accent,V(-.038,.049,.003)],[geos.large,accent,V(-.019,.002,.006)],[geos.fine,pale,V(-.019,.002,.007)],[geos.small,ink,V(.034,.019,.007)],[geos.trace,ink,V(-.032,.008,.008)]];
 const batches=parts.map(([geometry,material,position])=>{const mesh=new T.InstancedMesh(geometry,material,total);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.boundingSphere=new T.Sphere(V(0,.1,0),1.5);mesh.frustumCulled=false;group.add(mesh);return{mesh,local:new T.Matrix4().makeTranslation(position.x,position.y,position.z)};});batches[0].mesh.userData.archiveBatch=true;hits.push(batches[0].mesh);const instanceMatrix=new T.Matrix4();

 function metadata(index){const i=wrap(index,total),lane=Math.floor(i/ROWS),row=i%ROWS;return{page:i,total,lane,row,category:lane,code:`${id.toUpperCase()}-${String(i+1).padStart(3,'0')}`,title:`${labels[id][lane]} / ${String(row+1).padStart(2,'0')}`,pending:!(id==='core'&&lane===0&&row===0)};}
 function drawAtlas(){if(!canvas)return;const c=canvas.getContext('2d');c.fillStyle='#e8e6df';c.fillRect(0,0,1024,1024);for(let i=0;i<total;i++){const meta=metadata(i),x=i%4*256,y=Math.floor(i/4)*64;c.fillStyle='#33463f';c.font='500 18px MiSans,sans-serif';c.fillText(meta.title,x+12,y+24);c.fillStyle='#69796e';c.font='400 12px MiSans,sans-serif';c.fillText(`${meta.code} / ${meta.pending?'待补充':'个人简介'}`,x+12,y+48);}atlas.needsUpdate=true;}
 drawAtlas();if(typeof document!=='undefined')document.fonts?.load('500 18px MiSans',labels[id].join('待补充个人简介')).then(drawAtlas);
 const labelMat=new T.MeshBasicMaterial({map:atlas,color:0xffffff});
 for(let lane=0;lane<LANES;lane++)for(let row=0;row<ROWS;row++){
  const index=lane*ROWS+row,file=new T.Group();file.userData.archivePage=index;file.name='file:'+metadata(index).code;group.add(file);const base=V((lane-1)*DX,.062,(row-(ROWS-1)/2)*DZ);file.position.copy(base);file.rotation.x=-.10;
  const glass=new T.MeshPhysicalMaterial({color:0xe1e9de,transparent:true,opacity:.29,roughness:.38,metalness:.04,clearcoat:.75,depthWrite:false});put(file,geos.glass,glass,V(0,0,.010));
  const label=new T.PlaneGeometry(.106,.025),uv=label.attributes.uv,col=index%4,r=Math.floor(index/4);for(let k=0;k<uv.count;k++)uv.setXY(k,(col+uv.getX(k))/4,1-(r+1-uv.getY(k))/16);put(file,label,labelMat,V(0,-.029,.012));
  const scanMat=new T.MeshBasicMaterial({color:accents[id],transparent:true,opacity:0,depthTest:false});const scan=put(file,geos.scan,scanMat,V(0,.042,.015));
  items.push({file,base,lane,row,glass,scan,height:0,tilt:0});
 }
 let selected=0,target=0,progress=0,spin=0,spinTarget=0,hover=-1,hoverLane=0,hoverRow=0,hoverStrength=0,time=0,reveal=0,pending=null,aligning=false,glassOverride=null;
 const focus=V(),offset=V(),velocity=V(),offsetTarget=V(),ripples=[];let panning=false;
 const emit=()=>onSelect?.(Math.floor(selected/ROWS),metadata(selected));
 function pulse(index,strength){const i=items[index];ripples.push({lane:i.lane,row:i.row,time,strength});if(ripples.length>7)ripples.shift();}
 function selectPage(index,{read=false}={}){const next=wrap(index,total);if(next===selected){if(read)openFile();return;}pulse(next,.013);if(progress>.005){pending={index:next,read:read||target===1};target=0;aligning=true;onRetract?.();return;}selected=next;spinTarget=0;emit();if(read)openFile();}
 function openFile(){pending=null;target=1;aligning=false;spinTarget=0;pulse(selected,.015);}
 function closeFile(){pending=null;target=0;aligning=true;spinTarget=0;}
 function hoverPage(index){if(progress>.01)return;const next=index===null?-1:wrap(index,total);if(next!==hover&&next>=0)pulse(next,.006);hover=next;}
 function update(dt,clock=0){time=clock;spin=damp(spin,spinTarget,11,dt);if(aligning&&Math.abs(spin)<.008)aligning=false;if(target===1||!aligning)progress+=clamp(target-progress,-dt*.78,dt*.66);
  if(progress===0&&pending){const next=pending;pending=null;selected=next.index;emit();if(next.read)target=1;}
  const extraction=ease(progress/.69),cameraMix=ease((progress-.54)/.46),si=items[selected];
  if(hover>=0){hoverLane=damp(hoverLane,items[hover].lane,12,dt);hoverRow=damp(hoverRow,items[hover].row,12,dt);}hoverStrength=damp(hoverStrength,hover>=0&&progress<.02?1:0,9,dt);
  if(!panning){velocity.multiplyScalar(Math.exp(-4.5*dt));offset.addScaledVector(velocity,dt);offsetTarget.set(Math.round(clamp(offset.x,-.14,.14)/DX)*DX,0,Math.round(clamp(offset.z,-.18,.18)/DZ)*DZ);offset.x=damp(offset.x,offsetTarget.x,7,dt);offset.z=damp(offset.z,offsetTarget.z,7,dt);}offset.x=clamp(offset.x,-.16,.16);offset.z=clamp(offset.z,-.19,.19);
  const field={hoverLane,hoverRow,hoverStrength,selectedLane:si.lane,selectedRow:si.row,time,ripples};
  items.forEach((item,i)=>{const chosen=i===selected,h=archiveHeight(item.lane,item.row,field)*(1-extraction*.9),goal=h+(chosen?extraction*.25:0),slope=archiveHeight(item.lane,item.row+.15,field)-archiveHeight(item.lane,item.row-.15,field);item.height=damp(item.height,goal,15,dt);item.tilt=damp(item.tilt,clamp(slope*3,-.065,.065),12,dt);item.file.position.copy(item.base).add(offset);item.file.position.y+=item.height;item.file.rotation.x=(-.10+item.tilt)*(1-(chosen?extraction:0));item.file.rotation.y=chosen?spin*extraction:0;const clarity=chosen?ease((progress-.77)/.2):0;item.glass.opacity=glassOverride!==null?(glassOverride?.07:.29):T.MathUtils.lerp(.29,.055,clarity);item.glass.roughness=glassOverride!==null?(glassOverride?.06:.38):T.MathUtils.lerp(.38,.06,clarity);item.scan.visible=chosen&&progress>.73&&progress<.96;item.scan.material.opacity=item.scan.visible?.85:0;item.scan.position.y=.040-.080*ease((progress-.73)/.23);});
  for(let i=0;i<items.length;i++){items[i].file.updateMatrix();for(const batch of batches){instanceMatrix.multiplyMatrices(items[i].file.matrix,batch.local);batch.mesh.setMatrixAt(i,instanceMatrix);}}for(const batch of batches)batch.mesh.instanceMatrix.needsUpdate=true;
  group.updateWorldMatrix(true,true);const point=si.file.getWorldPosition(V());if(focus.lengthSq()===0)focus.copy(point);focus.lerp(point,1-Math.exp(-dt*10));
  return{progress,cameraMix,focus:focus.clone(),selected:Math.floor(selected/ROWS),meta:metadata(selected),ready:progress>.965};
 }
 return{group,items,hits,update,metadata,get selected(){return Math.floor(selected/ROWS);},get pageIndex(){return selected;},get total(){return total;},get meta(){return metadata(selected);},get progress(){return progress;},get open(){return target===1;},
  select:index=>selectPage(wrap(index,LANES)*ROWS+selected%ROWS),selectPage,hoverAt(x,z){if(Math.abs(x-offset.x)>.22||Math.abs(z-offset.z)>.23){hoverPage(null);return;}const lane=clamp(Math.round((x-offset.x)/DX)+1,0,LANES-1),row=clamp(Math.round((z-offset.z)/DZ+(ROWS-1)/2),0,ROWS-1);hoverPage(lane*ROWS+row);},step:delta=>selectPage((pending?.index??selected)+delta),openFile,closeFile,rotate:dx=>spinTarget=clamp(spinTarget+dx,-.8,.8),hoverPage,
  panBy(dx,dz,dt=.016){panning=true;offset.x+=dx;offset.z+=dz;velocity.set(dx/Math.max(dt,.01),0,dz/Math.max(dt,.01));},endPan(){panning=false;},setReveal:p=>reveal=p,
  setGlass:clear=>glassOverride=clear,reset(){selected=target=progress=spin=spinTarget=0;pending=null;aligning=panning=false;hover=-1;hoverStrength=0;ripples.length=0;offset.set(0,0,0);velocity.set(0,0,0);focus.set(0,0,0);items.forEach(i=>i.height=i.tilt=0);},
  dispose(){const gs=new Set(),ms=new Set();group.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)ms.add(o.material);});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());atlas?.dispose();}
 };
}
