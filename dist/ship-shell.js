import * as T from './assets/three.module.js';
const TAU=Math.PI*2,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const points=[[-.388,.079],[-.371,.081],[-.34,.075],[-.27,.079],[-.15,.081],[0,.081],[.12,.079],[.20,.074],[.27,.063],[.33,.048],[.38,.032],[.425,.014],[.45,.003],[.453,0]];
export const HULL_PROFILE=new T.SplineCurve(points.map(([y,r])=>new T.Vector2(r,y))).getPoints(150).map(p=>new T.Vector2(Math.max(0,p.x),p.y));
export const GEAR_BAY={bottom:-.306,top:-.132,halfAngle:Math.PI/12};
export function hullRadiusAt(y){const i=HULL_PROFILE.findIndex(p=>p.y>=y);if(i<0)return HULL_PROFILE.at(-1).x;if(i===0)return HULL_PROFILE[0].x;const a=HULL_PROFILE[i-1],b=HULL_PROFILE[i];return T.MathUtils.lerp(a.x,b.x,(y-a.y)/(b.y-a.y));}
export function inGearAperture(y,phi){const delta=Math.atan2(Math.sin((phi-Math.PI/4)*4),Math.cos((phi-Math.PI/4)*4))/4;return y>GEAR_BAY.bottom&&y<GEAR_BAY.top&&Math.abs(delta)<GEAR_BAY.halfAngle;}
function rows(){return [...new Set([...HULL_PROFILE.map(p=>p.y),GEAR_BAY.bottom,GEAR_BAY.top])].sort((a,b)=>a-b);}
/** Continuous hull with real apertures: no landing hardware is buried under an uncut skin. */
export function createHullSkin(offset=0,phiStart=0,phiLength=TAU,segments=96){
 const ys=rows(),angles=Array.from({length:segments+1},(_,i)=>phiStart+phiLength*i/segments);
 for(let k=-4;k<=8;k++)for(const edge of [-1,1]){const a=Math.PI/4+k*Math.PI/2+edge*GEAR_BAY.halfAngle;if(a>phiStart+1e-8&&a<phiStart+phiLength-1e-8)angles.push(a);}
 angles.sort((a,b)=>a-b);const as=angles.filter((a,i)=>!i||a-angles[i-1]>1e-8),positions=[],normals=[],uv=[],indices=[],stride=as.length;
 for(let i=0;i<ys.length;i++)for(const phi of as){const y=ys[i],r=hullRadiusAt(y)+offset,dy=.0001,dr=(hullRadiusAt(Math.min(.453,y+dy))-hullRadiusAt(Math.max(-.388,y-dy)))/(Math.min(.453,y+dy)-Math.max(-.388,y-dy)||dy),n=V(Math.sin(phi),-dr,Math.cos(phi)).normalize();positions.push(r*Math.sin(phi),y,r*Math.cos(phi));normals.push(...n.toArray());uv.push(phi/TAU,(y+.388)/.841);}
 for(let i=0;i<ys.length-1;i++)for(let j=0;j<as.length-1;j++){if(inGearAperture((ys[i]+ys[i+1])/2,(as[j]+as[j+1])/2))continue;const a=i*stride+j,b=a+1,d=a+stride,c=d+1;indices.push(a,b,d,b,c,d);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeBoundingSphere();return g;
}
/** Thin closed fairing follows the hull's actual radius and longitudinal taper. */
export function createBayCover(offset=.00035){
 const {bottom,top,halfAngle}=GEAR_BAY,ys=[bottom,...HULL_PROFILE.map(p=>p.y).filter(y=>y>bottom&&y<top),top],cols=24,pos=[],indices=[],stride=cols+1,count=ys.length*stride;
 for(let skin=0;skin<2;skin++)for(const y of ys)for(let j=0;j<=cols;j++){const a=-halfAngle+j/cols*2*halfAngle,r=hullRadiusAt(y)+offset-skin*.0015;pos.push(r*Math.cos(a),y,r*Math.sin(a));}
 for(let skin=0;skin<2;skin++)for(let i=0;i<ys.length-1;i++)for(let j=0;j<cols;j++){const a=skin*count+i*stride+j,b=a+1,d=a+stride,c=d+1;indices.push(...(skin?[a,b,d,b,c,d]:[a,d,b,b,d,c]));}
 const wall=(a,b)=>indices.push(a,b,a+count,b,b+count,a+count);
 for(let j=0;j<cols;j++){wall(j,j+1);wall((ys.length-1)*stride+j+1,(ys.length-1)*stride+j);}
 for(let i=0;i<ys.length-1;i++){wall((i+1)*stride,i*stride);wall(i*stride+cols,(i+1)*stride+cols);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
export function bayEdgePoints(offset=.0006){const {bottom,top,halfAngle}=GEAR_BAY,p=[];for(let edge=0;edge<4;edge++)for(let i=0;i<24;i++){const u=i/24,y=edge===0?T.MathUtils.lerp(bottom,top,u):edge===1?top:edge===2?T.MathUtils.lerp(top,bottom,u):bottom,a=edge===0?-halfAngle:edge===1?T.MathUtils.lerp(-halfAngle,halfAngle,u):edge===2?halfAngle:T.MathUtils.lerp(halfAngle,-halfAngle,u),r=hullRadiusAt(y)+offset;p.push(V(r*Math.cos(a),y,r*Math.sin(a)));}return p;}
