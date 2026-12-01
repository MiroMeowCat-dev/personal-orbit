export const ARCHIVE_ROWS=20,ARCHIVE_LANES=3,ROW_SPACING=.0195,LANE_SPACING=.138;
export const damp=(value,target,rate,dt)=>value+(target-value)*(1-Math.exp(-rate*dt));
/** One continuous field drives every physical file, including the rear rows. */
export function archiveHeight(lane,row,{hoverLane,hoverRow,hoverStrength,selectedLane,selectedRow,time,ripples=[]}){
 const d=Math.hypot((lane-hoverLane)*2.1,(row-hoverRow)*.52),s=Math.hypot((lane-selectedLane)*2.5,(row-selectedRow)*.70);
 let h=.020*Math.exp(-d*d*.45)*hoverStrength+.009*Math.exp(-s*s*.7);
 for(const r of ripples){const age=time-r.time,dist=Math.hypot((lane-r.lane)*2.2,row-r.row);if(age<0||age>3)continue;const front=dist-age*8;h+=Math.sin(front*1.0)*Math.exp(-front*front*.12)*Math.exp(-age*1.4)*r.strength;}
 return Math.max(-.012,Math.min(.041,h+Math.sin(time*.7+row*.22+lane)*.0007));
}
