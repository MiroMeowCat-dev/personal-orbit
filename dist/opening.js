/** One timeline drives the line mark, personal introduction and the physical scene. */
export const OPENING_TIMING={volume:6.2,reveal:8.7,end:12.5};

export function openingReveal(seconds){
 const {reveal,end}=OPENING_TIMING;
 return Math.min(1,Math.max(0,(seconds-reveal)/(end-reveal)));
}

export function createOpening(getEngine,reduced,onUnavailable){
 const overlay=document.querySelector('#opening'),experience=document.querySelector('#experience');
 const stateLabel=document.querySelector('#opening-state');
 let request=0,started=0,running=false,hideTimer;
 const fadeOut=(value,start,duration)=>{
  const t=Math.min(1,Math.max(0,(value-start)/duration));
  return String(1-t*t*(3-2*t));
 };
 function finish(){
  if(!running)return;
  running=false;
  cancelAnimationFrame(request);
  try{getEngine().endIntro();}catch(error){onUnavailable(error);}
  document.body.classList.remove('intro-active');
  experience.style.removeProperty('--opening-paper');
  experience.inert=false;
  overlay.classList.add('finished');
  clearTimeout(hideTimer);
  hideTimer=setTimeout(()=>overlay.hidden=true,550);
 }
 function tick(now){
  if(!running)return;
  const seconds=(now-started)/1000,{volume,reveal,end}=OPENING_TIMING;
  try{getEngine().setIntroTime(seconds);}catch(error){onUnavailable(error);finish();return;}
  overlay.dataset.stage=seconds<1.3?'line':seconds<volume?'copy':seconds<reveal?'volume':'unfold';
  overlay.dataset.lines=seconds<1.6?'0':seconds<2.5?'1':seconds<3.4?'2':'3';
  const progress=openingReveal(seconds);
  experience.style.setProperty('--opening-paper',fadeOut(progress,.12,.75));
  overlay.style.setProperty('--opening-ui',fadeOut(progress,.76,.20));
  stateLabel.textContent=seconds<1.3?'DRAWING AN ORBIT':seconds<volume?'LIFE / IMAGES / IDEAS':seconds<reveal?'A NEW DIMENSION':'ENTERING THE PERSONAL UNIVERSE';
  if(seconds>=end){finish();return;}
  request=requestAnimationFrame(tick);
 }
 function play(){
  if(document.body.dataset.view!=='overview')return;
  clearTimeout(hideTimer);
  overlay.hidden=false;
  overlay.classList.remove('finished');
  overlay.dataset.stage='line';
  overlay.dataset.lines='0';
  experience.style.setProperty('--opening-paper','1');
  overlay.style.setProperty('--opening-ui','1');
  document.body.classList.add('intro-active');
  experience.inert=true;
  running=true;
  started=performance.now();
  const skipped=Boolean(overlay.dataset.skipRequested);
  delete overlay.dataset.skipRequested;
  try{getEngine().beginIntro();}catch(error){onUnavailable(error);finish();return;}
  if(skipped||reduced()){finish();return;}
  request=requestAnimationFrame(tick);
 }
 document.querySelector('#opening-skip').addEventListener('click',finish);
 document.querySelector('#intro-replay').addEventListener('click',play);
 document.addEventListener('keydown',e=>{if(running&&['Escape','Enter'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();finish();}},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)finish();});
 play();
 return{play,finish,get active(){return running;}};
}
