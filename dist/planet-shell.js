import * as T from './assets/three.module.js';
const TAU=Math.PI*2;
/** Thick spherical panels include the inner skin and all boundary walls. */
export function spherePanel(radius,theta0,theta1,phi0=0,phi1=TAU,rows=36,cols=72,thickness=.025,{smoothSkin=false}={}){
 const pos=[],uv=[],indices=[],stride=cols+1,count=(rows+1)*stride;
 for(let skin=0;skin<2;skin++)for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){const t=T.MathUtils.lerp(theta0,theta1,i/rows),p=T.MathUtils.lerp(phi0,phi1,j/cols),r=radius-skin*thickness;pos.push(r*Math.sin(t)*Math.cos(p),r*Math.cos(t),r*Math.sin(t)*Math.sin(p));uv.push(p/TAU,1-t/Math.PI);}
 for(let skin=0;skin<2;skin++)for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=skin*count+i*stride+j,b=a+stride;if(skin)indices.push(a,b,a+1,b,b+1,a+1);else indices.push(a,a+1,b,b,a+1,b+1);}
 const full=Math.abs(phi1-phi0-TAU)<1e-6,wall=(a,b)=>indices.push(a,b,a+count,b,b+count,a+count);for(let j=0;j<cols;j++){if(theta0>1e-6)wall(j+1,j);if(theta1<Math.PI-1e-6)wall(rows*stride+j,rows*stride+j+1);}if(!full)for(let i=0;i<rows;i++){wall(i*stride,(i+1)*stride);wall((i+1)*stride+cols,i*stride+cols);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
 if(full){const normals=g.attributes.normal;for(let skin=0;skin<2;skin++)for(let i=0;i<=rows;i++){const a=skin*count+i*stride,b=a+cols,n=new T.Vector3().fromBufferAttribute(normals,a).add(new T.Vector3().fromBufferAttribute(normals,b)).normalize();normals.setXYZ(a,n.x,n.y,n.z);normals.setXYZ(b,n.x,n.y,n.z);}for(let skin=0;skin<2;skin++)for(let j=0;j<=cols;j++){if(theta0<1e-6)normals.setXYZ(skin*count+j,0,skin?-1:1,0);if(theta1>Math.PI-1e-6)normals.setXYZ(skin*count+rows*stride+j,0,skin?1:-1,0);}}
 if(smoothSkin){const normals=g.attributes.normal,n=new T.Vector3();for(let i=0;i<normals.count;i++){n.fromArray(pos,i*3).normalize().multiplyScalar(i<count?1:-1);normals.setXYZ(i,n.x,n.y,n.z);}}
 g.computeBoundingSphere();return g;
}
