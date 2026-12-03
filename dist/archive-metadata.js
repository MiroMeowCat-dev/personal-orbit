import {getModule} from './modules.js?v=20';

export const ROWS=6;
export const TOTAL=18;

export function archiveMetadata(id,index){
 const page=(index%TOTAL+TOTAL)%TOTAL,category=Math.floor(page/ROWS),row=page%ROWS;
 const title=getModule(id).tabs[category]+' / '+String(row+1).padStart(2,'0');
 return{page,total:TOTAL,lane:category,row,category,code:id.toUpperCase()+'-'+String(page+1).padStart(3,'0'),title,pending:!(id==='core'&&page===0)};
}

export const firstArchivePage=category=>Math.min(TOTAL/ROWS-1,Math.max(0,category))*ROWS;
