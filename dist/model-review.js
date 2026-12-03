import * as T from './assets/three.module.js';
import {createModel} from './models.js?v=42';
import {setupStudio} from './studio.js';
const $=s=>document.querySelector(s);
$('.finish').insertAdjacentHTML('beforeend','<a href="assets/model-sources.html" target="_blank" rel="noopener noreferrer" style="display:block;margin-top:12px;color:#967448;font:9px monospace">地表资料与模型说明 ↗</a>');
const details={
 core:['00 / IDENTITY','IDENTITY<br>OBSERVATORY','身份核心','分瓣陶瓷装甲、机械光圈和半透明镜片，装入一枚带猫耳传感器的个人观测核心。','Ceramic / Titanium / Optical glass'],
 life:['01 / TERRA','TERRA<br>EXPLORER','旅行星','地球缓缓自转，相机带着一只小黑猫自由绕行、翻滚，收集每一段旅途影像。','Earth imagery / Tumbling camera / Cat traveller'],
 ai:['02 / PRISM','PRISM<br>BLOOM','生成之花','陶瓷花瓣围绕计算种子缓缓展开，烟紫曲面与暖铜光路，把一个想法生长成形。','Ceramic petals / Optical seed / Generative pathways'],
 lab:['03 / REACTOR','RESEARCH<br>ISLAND','研究浮岛','曲面观测穹顶、深色玻璃、悬浮实验台与光学臂，构成一座小型研究站。','Ceramic observatory / Floating workbench / Optical arm'],
 journey:['04 / VOYAGER','GROWTH<br>TERRACES','生长台地','沿着圆润的阶梯向上，一株分叉的嫩芽伸向远处的信标。学习与实践，继续生长。','Sculpted terraces / Branching leaves / Future beacon'],
 connect:['05 / RELAY','RELAY<br>EXPLORER','通信探测器','抛物面高增益天线、馈源支架、折叠太阳能翼和姿态喷口，把分散的社交坐标接入同一条轨道。','Ceramic dish / Photovoltaic cells / Telemetry bus'],
};
const canvas=$('#model-canvas'),renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setClearColor(0,0);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,50);setupStudio(renderer,scene);
let model,root,rx=.12,ry=-.22,spin=false,exploded=0,explodeTarget=0,distance=7.6,last=0;
function select(id){
 if(root){scene.remove(root);model.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});}
 model=createModel(id);root=new T.Group();root.add(model.group);scene.add(root);model.group.scale.setScalar(1.39/model.radius);model.group.rotation.set(.12,-.22,0);rx=.12;ry=-.22;exploded=explodeTarget=0;
 const d=details[id];$('#model-code').textContent=d[0];$('#model-title').innerHTML=d[1];$('#model-name').textContent=d[2];$('#model-description').textContent=d[3];$('#model-material').textContent=d[4];$('#stage-number').textContent=`OBJECT ${d[0].slice(0,2)} / 06`;$('#review-assembly').setAttribute('aria-pressed','false');$('#review-assembly').textContent='拆解结构';document.querySelectorAll('[data-model]').forEach(b=>{b.classList.toggle('active',b.dataset.model===id);b.setAttribute('aria-pressed',String(b.dataset.model===id));});resize();
}
function resize(){const mobile=innerWidth<=760;renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();root.position.set(mobile?0:.80,mobile?-.24:.04,0);camera.position.set(1.8,mobile?1.1:1.45,distance+(mobile?1:0));camera.lookAt(mobile?0:-.05,mobile?.30:0,0);}
document.querySelectorAll('[data-model]').forEach(b=>b.addEventListener('click',()=>select(b.dataset.model)));
$('#review-assembly').addEventListener('click',()=>{explodeTarget=explodeTarget?0:1;$('#review-assembly').setAttribute('aria-pressed',String(Boolean(explodeTarget)));$('#review-assembly').textContent=explodeTarget?'重组结构':'拆解结构';});
$('#review-spin').addEventListener('click',()=>{spin=!spin;$('#review-spin').setAttribute('aria-pressed',String(spin));$('#review-spin').textContent=spin?'暂停旋转':'自动旋转';});
$('#review-reset').addEventListener('click',()=>{rx=.12;ry=-.22;distance=7.6;resize();});
let drag=false,px,py;canvas.addEventListener('pointerdown',e=>{drag=true;px=e.clientX;py=e.clientY;canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(!drag)return;ry+=(e.clientX-px)*.008;rx=T.MathUtils.clamp(rx+(e.clientY-py)*.006,-1,1);px=e.clientX;py=e.clientY;});canvas.addEventListener('pointerup',()=>drag=false);canvas.addEventListener('pointercancel',()=>drag=false);canvas.addEventListener('wheel',e=>{e.preventDefault();distance=T.MathUtils.clamp(distance+e.deltaY*.004,5.5,10.3);resize();},{passive:false});window.addEventListener('resize',resize);
function frame(time){const dt=Math.min((time-last)/1000,.06);last=time;exploded+=(explodeTarget-exploded)*Math.min(dt*6,1);model.parts.forEach(p=>p.object.position.copy(p.base).addScaledVector(p.direction,exploded));if(spin&&!matchMedia('(prefers-reduced-motion: reduce)').matches)ry+=dt*.2;model.update?.(time/1000);model.group.rotation.x+=(rx-model.group.rotation.x)*.12;model.group.rotation.y+=(ry-model.group.rotation.y)*.12;renderer.render(scene,camera);requestAnimationFrame(frame);}
select('core');requestAnimationFrame(frame);
