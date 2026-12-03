import {createOpening} from './opening.js?v=38';
import {createFlatUniverse} from './flat-universe.js';
import { modules, getModule, renderArchive, escapeHTML } from './modules.js?v=20';
const $=selector=>document.querySelector(selector);
const landingTarget=$('#landing-target');
const openingOverlay=$('#opening'),openingSkip=$('#opening-skip');
let engine,finishOpening=()=>{};
let current='core',tabIndex=0,view='overview',lastTrigger=null,toastTimer,fileMeta=null;
let data={name:'MiroMeowCat',contactEmail:'',socials:[]};
const reducedQuery=matchMedia('(prefers-reduced-motion: reduce)'),hoverQuery=matchMedia('(hover:hover)');
let preferences={reduced:reducedQuery.matches,paused:reducedQuery.matches,theme:'light'};
try{preferences={...preferences,...JSON.parse(localStorage.getItem('miro-orbit-v8')||'{}')};}catch{}
function savePreferences(){try{localStorage.setItem('miro-orbit-v8',JSON.stringify(preferences));}catch{}}
const toast=message=>{clearTimeout(toastTimer);$('#toast').textContent=message;$('#toast').classList.add('show');toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2600);};
function setView(next){view=next;document.body.dataset.view=next;landingTarget.hidden=next!=='station-orbit';$('#overview-ui').hidden=next!=='overview';$('#flight-ui').hidden=next!=='flight';$('#terminal').hidden=next!=='terminal';$('#experience').classList.toggle('terminal-active',next==='terminal');}
function archivePanel(open,notify=true){document.body.classList.remove('reader-switching');$('#archive-panel').hidden=!open;document.body.classList.toggle('archive-opened',open);$('#archive-open').setAttribute('aria-expanded',String(open));if(!open&&notify)engine.closeArchive();}
function closeDirectory(){$('#system-directory').hidden=true;$('#directory-toggle').setAttribute('aria-expanded','false');$('#directory-toggle').setAttribute('aria-label','展开星系目录');}
const callbacks={
 onSelect:id=>{lastTrigger=$(`.planet-label[data-destination="${id}"]`);navigate(id);},
 onJourney:({from,to,returning,simple})=>{const a=getModule(from),b=getModule(to);document.body.dataset.destination=to;document.body.dataset.flightPhase=simple?'core':'prepare';setView('flight');$('#location-label').textContent=returning?'返航核心':'航程进行中';$('#location-code').textContent=`${a.code} → ${b.code}`;$('#flight-route').textContent=simple?'IDENTITY CORE / INTERIOR ACCESS':`${a.code} → ${b.code}`;$('#flight-destination').textContent=`DESTINATION / ${b.code}`;$('#flight-percent').textContent='00%';$('#flight-progress-fill').style.width='0%';},
 onProgress:({phase,progress})=>{document.body.dataset.flightPhase=phase;$('#flight-percent').textContent=`${Math.round(progress*100).toString().padStart(2,'0')}%`;$('#flight-progress-fill').style.width=`${progress*100}%`;},
 onOrbit:id=>{setView('station-orbit');$('#location-label').textContent=getModule(id).name;$('#location-code').textContent='';$('#interaction-hint').textContent='';},
 onDockTarget:({x,y,size,diameter})=>{landingTarget.style.left=x+'px';landingTarget.style.top=y+'px';landingTarget.style.width=landingTarget.style.height=size+'px';landingTarget.style.setProperty('--dock-diameter',diameter+'px');},
 isDockHighlighted:()=>landingTarget.matches(':focus-visible,:active')||(hoverQuery.matches&&landingTarget.matches(':hover')),
 onDescent:()=>setView('descent'),
 onArrival:(id,meta)=>{setExpansionUI('intact');current=id;fileMeta=meta||null;tabIndex=meta?.category||0;setView('terminal');renderTerminal();},
 onUnfoldStart:opening=>{archivePanel(false);setExpansionUI(opening?'unfolding':'closing');},
 onMechanismStage:({stage})=>{document.body.dataset.hatchStage=stage;},
 onArchiveReady:()=>setExpansionUI('expanded'),
 onPlanetRestored:()=>setExpansionUI('intact'),
 onArchiveSelect:(index,meta)=>{tabIndex=index;fileMeta=meta||null;syncArchiveSelection();},
 onArchiveRetract:()=>{if(!$('#archive-panel').hidden)document.body.classList.add('reader-switching');},
 onArchiveOpen:(index,meta)=>{document.body.classList.remove('reader-switching');tabIndex=index;fileMeta=meta||null;syncArchiveSelection();archivePanel(true);},
 onFocus:id=>{const m=getModule(id);$('#focus-code').textContent=`${m.index} / ${m.code}`;$('#focus-name').textContent=id==='core'?'MiroMeowCat':m.name;$('#focus-tagline').textContent=m.tagline;},
 onReturn:()=>{setExpansionUI('intact');archivePanel(false);setView('overview');document.body.dataset.destination='';$('#location-label').textContent='星系总览';$('#location-code').textContent='ORBIT / HOME';$('#interaction-hint').textContent='拖动观察 · 点击星球进入 · 0–5 快捷访问';lastTrigger?.focus({preventScroll:true});},
 onUnavailable:enableFlatMode
};
function enableFlatMode(error){
 if(document.body.classList.contains('flat-mode'))return;
 if(error)console.warn('3D scene unavailable',error);
 engine=createFlatUniverse(callbacks);
 document.body.classList.add('flat-mode');
 $('#engine-fallback').hidden=false;
 $('#intro-replay').hidden=true;
 finishOpening();
 if(view!=='overview')engine.returnHome();
}
async function loadUniverse(){
 const loading=import('./universe.js?v=38').catch(error=>{
  console.warn('3D scene failed to load',error);
  return null;
 });
 let timer,skip;
 const bypass=new Promise(resolve=>{
  skip=()=>resolve(null);
  timer=setTimeout(skip,8500);
  openingSkip.addEventListener('click',skip,{once:true});
  if(openingOverlay.dataset.skipRequested)skip();
 });
 try{
  const module=await Promise.race([loading,bypass]);
  if(module)engine=module.createUniverse($('#universe-canvas'),callbacks);
 }catch(error){enableFlatMode(error);}
 finally{
  clearTimeout(timer);
  openingSkip.removeEventListener('click',skip);
 }
 if(!engine)enableFlatMode();
}
await loadUniverse();
function setExpansionUI(state){document.body.dataset.planetState=state;const expanded=state==='expanded';$('.archive-browser').hidden=!expanded;document.body.classList.toggle('planet-expanded',expanded);document.body.classList.toggle('planet-unfolding',['unfolding','closing'].includes(state));$('#archive-open').hidden=['unfolding','closing'].includes(state);$('#archive-open-label').textContent=expanded?'阅读档案':'打开档案';$('#planet-reassemble').hidden=!expanded;$('#assembly-toggle').hidden=true;$('#interaction-hint').textContent='';}
function navigate(id){
 closeDirectory();if(!modules.some(m=>m.id===id)||['flight','station-orbit','descent','return'].includes(view)||(view==='terminal'&&id===current))return;archivePanel(false);engine.travel(id,{reduced:preferences.reduced});
}
function renderTerminal(){
 const module=getModule(current);$('#location-label').textContent=module.name;$('#location-code').textContent=`ARCHIVE / ${module.code}`;$('#terminal-sector').textContent=`SECTOR ${module.index} / ${module.code}`;$('#surface-title').textContent=module.name;$('#surface-tagline').textContent=module.tagline;$('#document-id').textContent=`MM-C / ${module.index}0`;$('#document-subtitle').textContent=module.english;$('#document-title').textContent=module.name;$('#document-description').textContent=module.description;$('#document-index').textContent=`FILE ${module.index} / PERSONAL ARCHIVE`;$('#interaction-hint').textContent='';
 $('#document-tabs').innerHTML=module.tabs.map((name,index)=>`<button role="tab" id="archive-tab-${index}" aria-selected="${index===tabIndex}" aria-controls="document-content" tabindex="${index===tabIndex?0:-1}" data-tab="${index}">${name}</button>`).join('');$('#document-tabs').setAttribute('role','tablist');$('#document-content').setAttribute('role','tabpanel');$('#document-content').setAttribute('aria-labelledby',`archive-tab-${tabIndex}`);
 $('#document-content').innerHTML=renderArchive(current,tabIndex,data);$('#document-content').scrollTop=0;$('#terminal-sector-switch').innerHTML=modules.map(m=>`<button data-switch-module="${m.id}" class="${current===m.id?'active':''}" aria-label="切换到${m.name}" aria-current="${current===m.id?'true':'false'}"><small>${m.index}</small>${m.name}</button>`).join('');
 $('#assembly-toggle').setAttribute('aria-pressed','false');$('#assembly-toggle').textContent='拆解模型';$('#glass-toggle').setAttribute('aria-pressed','false');$('#glass-toggle').textContent='磨砂玻璃';engine.setAssembly(false);syncArchiveSelection();
}
function syncArchiveSelection(){
 const m=getModule(current),meta=fileMeta||{page:tabIndex*6,total:18,row:0,code:`${current.toUpperCase()}-${String(tabIndex*6+1).padStart(3,'0')}`,title:m.tabs[tabIndex]};
 $('#selected-file-code').textContent=`${String(meta.page+1).padStart(2,'0')} / ${meta.total}`;$('#selected-file-name').textContent=meta.title;$('#document-id').textContent=meta.code;$('#document-title').textContent=m.tabs[tabIndex];$('#document-index').textContent=`${String(meta.page+1).padStart(2,'0')} / ${meta.total}`;
 $('#document-content').innerHTML=meta.row>0?`<div class="archive-placeholder"><span>${String(meta.page+1).padStart(2,'0')}</span><p>待补充</p></div>`:renderArchive(current,tabIndex,data);
 $('#document-content').scrollTop=0;$('#document-content').setAttribute('aria-labelledby',`archive-tab-${tabIndex}`);document.querySelectorAll('[data-tab]').forEach(b=>{const selected=Number(b.dataset.tab)===tabIndex;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;});
}
function returnHome(){closeDirectory();archivePanel(false);if($('#detail-dialog').open)$('#detail-dialog').close();if(view==='overview')return;if(['flight','station-orbit','descent'].includes(view)){engine.cancel();return;}if(view==='return')return;engine.returnHome({reduced:preferences.reduced});}
document.addEventListener('click',event=>{
 const destination=event.target.closest('button[data-destination]');if(destination){lastTrigger=destination;navigate(destination.dataset.destination);return;}
 const switcher=event.target.closest('[data-switch-module]');if(switcher){navigate(switcher.dataset.switchModule);return;}
 const tab=event.target.closest('[data-tab]');if(tab){engine.selectArchive(Number(tab.dataset.tab));return;}
 const social=event.target.closest('[data-social]');if(social){toast(`${social.dataset.social} · 链接待添加`);return;}
 const photo=event.target.closest('[data-photo]');if(photo){const sea=photo.dataset.photo==='sea';openDialog(`<img class="dialog-image" src="assets/${sea?'sea':'landscape'}.jpg" alt="视觉示例，非本人拍摄"><div class="photo-details"><h2>${sea?'沿着海岸线':'山野之间'}</h2><p>Unsplash 视觉占位图 · 并非 MiroMeowCat 本人拍摄。提供真实旅行照片后替换。</p></div>`,'照片预览');return;}
 const file=event.target.closest('[data-file]');if(file)toast('待补充');
});
$('#document-tabs').addEventListener('keydown',event=>{
 const focusedTab=event.target.closest('[data-tab]');
 if(!focusedTab||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
 event.preventDefault();
 const count=getModule(current).tabs.length;
 const next=event.key==='Home'?0:event.key==='End'?count-1:(Number(focusedTab.dataset.tab)+(event.key==='ArrowRight'?1:-1)+count)%count;
 const tab=document.querySelector(`[data-tab="${next}"]`);
 tab?.click();tab?.focus();
});
$('#planet-reassemble').addEventListener('click',()=>{archivePanel(false);engine.collapsePlanet();});
landingTarget.addEventListener('click',()=>engine.land());
$('#archive-open').addEventListener('click',()=>engine.openArchive());$('#archive-prev').addEventListener('click',()=>engine.stepArchive(-1));$('#archive-next').addEventListener('click',()=>engine.stepArchive(1));$('#archive-close').addEventListener('click',()=>{archivePanel(false);$('#archive-open').focus({preventScroll:true});});$('#reader-prev').addEventListener('click',()=>engine.stepArchive(-1));$('#reader-next').addEventListener('click',()=>engine.stepArchive(1));
$('#directory-toggle').addEventListener('click',()=>{const open=$('#system-directory').hidden;$('#system-directory').hidden=!open;$('#directory-toggle').setAttribute('aria-expanded',String(open));$('#directory-toggle').setAttribute('aria-label',open?'收起星系目录':'展开星系目录');});
$('#brand-home').addEventListener('click',returnHome);$('#return-orbit').addEventListener('click',returnHome);$('#cancel-flight').addEventListener('click',()=>engine.cancel());$('#skip-flight').addEventListener('click',()=>engine.skip());
$('#zoom-in').addEventListener('click',()=>engine.zoom(-.7));$('#zoom-out').addEventListener('click',()=>engine.zoom(.7));$('#reset-view').addEventListener('click',()=>{engine.reset();toast('已回到初始星图。');});
function motionButton(){const button=$('#motion-toggle');button.textContent=preferences.paused?'▷':'Ⅱ';button.setAttribute('aria-label',preferences.paused?'播放轨道动画':'暂停轨道动画');button.setAttribute('aria-pressed',String(preferences.paused));engine.setPaused(preferences.paused);}
$('#motion-toggle').addEventListener('click',()=>{preferences.paused=!preferences.paused;motionButton();savePreferences();});
function setTheme(theme){preferences.theme=theme;document.documentElement.dataset.theme=theme;$('#theme-toggle').setAttribute('aria-label',theme==='dark'?'切换浅色模式':'切换深色模式');document.querySelector('meta[name="theme-color"]').content=theme==='dark'?'#080c16':'#e8e5e1';engine.setTheme(theme);savePreferences();}
$('#theme-toggle').addEventListener('click',()=>setTheme(preferences.theme==='dark'?'light':'dark'));setTheme(preferences.theme);motionButton();
$('#glass-toggle').addEventListener('click',event=>{const button=event.currentTarget;const clear=button.getAttribute('aria-pressed')!=='true';button.setAttribute('aria-pressed',String(clear));button.textContent=clear?'清晰玻璃':'磨砂玻璃';engine.setGlass(clear);});
$('#assembly-toggle').addEventListener('click',event=>{const button=event.currentTarget;const exploded=button.getAttribute('aria-pressed')!=='true';button.setAttribute('aria-pressed',String(exploded));button.textContent=exploded?'重组模型':'拆解模型';engine.setAssembly(exploded);});
const dialog=$('#detail-dialog');function openDialog(html,label){$('#dialog-content').innerHTML=html;dialog.setAttribute('aria-label',label);if(!dialog.open)dialog.showModal();dialog.scrollTop=0;}function message(code,title,paragraphs,extra=''){openDialog(`<div class="dialog-body"><p class="micro">${escapeHTML(code)}</p><h2>${escapeHTML(title)}</h2>${paragraphs.map(p=>`<p>${escapeHTML(p)}</p>`).join('')}${extra}</div>`,title);}
$('.dialog-close').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',event=>{const r=dialog.getBoundingClientRect();if(event.target===dialog&&(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom))dialog.close();});
function settings(){openDialog(`<div class="dialog-body"><p class="micro">DISPLAY / MOTION PREFERENCES</p><h2>选择你的探索方式。</h2><div class="setting-row"><span><strong>简化旅程</strong><small>跳过火箭飞行和推进镜头，直接进入档案。<br>适合偏好减少动态效果的访客。</small></span><button id="reduce-setting" aria-pressed="${preferences.reduced}">${preferences.reduced?'已开启':'已关闭'}</button></div><div class="setting-row"><span><strong>轨道动画</strong><small>控制星系的缓慢公转和自转。<br>暂停后仍可拖动、访问全部模块。</small></span><button id="motion-setting" aria-pressed="${!preferences.paused}">${preferences.paused?'已暂停':'运行中'}</button></div><p>不自动播放声音。显示偏好只保存在当前浏览器。</p></div>`,'显示与动画设置');$('#reduce-setting').addEventListener('click',()=>{preferences.reduced=!preferences.reduced;engine.setReduced(preferences.reduced);savePreferences();settings();});$('#motion-setting').addEventListener('click',()=>{preferences.paused=!preferences.paused;motionButton();savePreferences();settings();});}
$('#settings-button').addEventListener('click',settings);$('#colophon-button').addEventListener('click',()=>message('COLOPHON / PERSONAL ORBIT OS','关于这片个人星系。',['为 MiroMeowCat 的生活、AI 创作、学校实验室与技能、成长和社交而建。','照片为明确标注的视觉示例。研究与技能可在实验室档案查看。实习和部分账号资料待补充。','星系、火箭、主题模型与航行镜头使用 Three.js 独立实现。三维不可用时，仍可通过目录浏览档案。'],'<p>终端视觉研究参考：<a href="https://github.com/LBEILC/RhineLabUI" target="_blank" rel="noopener noreferrer">LBEILC / RhineLabUI</a>。标志、三维场景、开场与拆解动效为本站设计。</p><p><a href="assets/THREE-LICENSE.txt" target="_blank" rel="noopener noreferrer">Three.js · MIT License</a> · 示例照片来自 Unsplash。</p><p>字体：<a href="assets/fonts/MiSans-license.pdf" target="_blank" rel="noopener noreferrer">MiSans</a> · <a href="assets/fonts/Syncopate-LICENSE.txt" target="_blank" rel="noopener noreferrer">Syncopate / Apache 2.0</a>。</p>'));
document.addEventListener('keydown',event=>{if(dialog.open||event.defaultPrevented)return;if(view==='terminal'&&['ArrowLeft','ArrowRight'].includes(event.key)&&!event.target.closest('#document-tabs')){event.preventDefault();engine.stepArchive(event.key==='ArrowRight'?1:-1);return;}if(view==='station-orbit'&&event.key==='Enter'&&!event.target.closest('button,a,input')){event.preventDefault();engine.land();return;}if(view==='terminal'&&event.key==='Enter'&&!event.target.closest('button,a,input')){engine.openArchive();return;}if(event.key==='Escape'){if(!$('#archive-panel').hidden){archivePanel(false);return;}if(!$('#system-directory').hidden){closeDirectory();return;}returnHome();return;}if(event.target.closest('input,textarea,[contenteditable]'))return;if(/^[0-5]$/.test(event.key)){lastTrigger=document.querySelector(`button[data-destination="${modules[Number(event.key)].id}"]`);navigate(modules[Number(event.key)].id);}});
reducedQuery.addEventListener('change',()=>{preferences.reduced=reducedQuery.matches;engine.setReduced(preferences.reduced);if(reducedQuery.matches){preferences.paused=true;motionButton();if(view==='flight')engine.skip();}savePreferences();});
function clock(){const time=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(new Date());$('#archive-clock').textContent=`${time} / UTC+08:00`;}
clock();setInterval(clock,1000);
fetch('site-data.json').then(response=>{if(!response.ok)throw Error('Data unavailable');return response.json();}).then(value=>{data=value;if(view==='terminal')renderTerminal();}).catch(()=>{toast('社交资料暂未加载，可稍后刷新重试。');});
history.replaceState(null,'',location.pathname+location.search+'#overview');

engine.setReduced(preferences.reduced);
openingOverlay.dataset.startupReady='true';
const opening=createOpening(()=>engine,()=>preferences.reduced||document.body.classList.contains('flat-mode'),enableFlatMode);
finishOpening=opening.finish;
