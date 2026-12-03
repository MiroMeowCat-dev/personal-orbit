import {archiveMetadata,firstArchivePage} from './archive-metadata.js';

export function createFlatUniverse(callbacks){
 const noop=()=>{};
 let activeId=null,page=0,expanded=false;
 function selectPage(next){
  if(!expanded)return;
  const meta=archiveMetadata(activeId,next);
  if(meta.page===page)return;
  page=meta.page;
  callbacks.onArchiveSelect?.(meta.category,meta);
 }
 function returnHome(){activeId=null;expanded=false;callbacks.onReturn();}
 return{
  travel(id){activeId=id;page=0;expanded=false;callbacks.onArrival(id,archiveMetadata(id,page));},
  returnHome,cancel:returnHome,
  openArchive(){
   if(!activeId)return;
   if(!expanded){expanded=true;callbacks.onArchiveReady?.();}
   const meta=archiveMetadata(activeId,page);
   callbacks.onArchiveOpen?.(meta.category,meta);
  },
  collapsePlanet(){expanded=false;callbacks.onPlanetRestored?.();},
  selectArchive:category=>selectPage(firstArchivePage(category)),
  stepArchive:delta=>selectPage(page+delta),
  closeArchive:noop,skip:noop,land:noop,setTheme:noop,setReduced:noop,setPaused:noop,zoom:noop,reset:noop,
  setGlass:noop,setAssembly:noop,beginIntro:noop,setIntroTime:noop,endIntro:noop
 };
}
