import * as T from './assets/three.module.js';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const TAU=Math.PI*2;
const textureCache=new Map();
const imageLoader=new T.TextureLoader();
const [earthColor,moonColor,moonHeight]=await Promise.all(['earth-color.jpg','moon-color.jpg','moon-height.jpg'].map(name=>imageLoader.loadAsync(new URL(`./assets/${name}`,import.meta.url).href).catch(()=>null)));
for(const texture of [earthColor,moonColor])if(texture){texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;}
if(moonHeight)moonHeight.anisotropy=4;
const P={ceramic:0xd9d8cc,titanium:0x8b9693,graphite:0x253334,bronze:0xaa8660,teal:0x4d8f96,violet:0x8e80ac};
function physical(color,metalness=.0,roughness=.4,extra={}){return new T.MeshPhysicalMaterial({color,metalness,roughness,clearcoat:.15,clearcoatRoughness:.3,envMapIntensity:.62,...extra});}
function glass(color){return physical(color,.05,.10,{transparent:true,opacity:.17,depthWrite:false,clearcoat:.6,clearcoatRoughness:.12,envMapIntensity:.32,side:T.DoubleSide});}
function put(parent,geometry,material,p=V()){const m=new T.Mesh(geometry,material);m.position.copy(p);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function ball(parent,r,mat,p=V(),segments=48){return put(parent,new T.SphereGeometry(r,segments,32),mat,p);}
function torus(parent,r,t,mat,p=V(),start=TAU){return put(parent,new T.TorusGeometry(r,t,10,Math.max(32,Math.ceil(start/TAU*112)),start),mat,p);}
function cylinder(parent,r,depth,mat,p=V(),r2=r,n=64){const g=new T.CylinderGeometry(r,r2,depth,n);g.rotateX(Math.PI/2);return put(parent,g,mat,p);}
function lathe(parent,profile,mat,p=V(),segments=96){const g=new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),segments);g.rotateX(Math.PI/2);return put(parent,g,mat,p);}
function line(parent,points,color=0x72827c,opacity=.5){const m=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color,transparent:true,opacity}));parent.add(m);return m;}
function tube(parent,points,r,mat){return put(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(20,points.length*8),r,6,false),mat);}
function roundedPlate(parent,w,h,d,r,mat,p=V()){
 const s=new T.Shape(),x=-w/2,y=-h/2;r=Math.min(r,w/2-.001,h/2-.001);
 s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
 const bevel=Math.min(d*.24,r*.35);const g=new T.ExtrudeGeometry(s,{depth:d-2*bevel,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:8});g.translate(0,0,-d/2+bevel);g.computeVertexNormals();return put(parent,g,mat,p);
}
function polygonPlate(parent,points,depth,mat,p=V(),bevel=.012){const s=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSegments:3,bevelSize:bevel,bevelThickness:bevel,curveSegments:12});g.translate(0,0,-depth/2);g.computeVertexNormals();return put(parent,g,mat,p);}
function boltCircle(parent,r,z,count,size,mat){
 const geom=new T.CylinderGeometry(size,size,size*.55,6);geom.rotateX(Math.PI/2);const screws=new T.InstancedMesh(geom,mat,count);const o=new T.Object3D();for(let i=0;i<count;i++){const a=i/count*TAU;o.position.set(Math.cos(a)*r,Math.sin(a)*r,z);o.rotation.z=a;o.updateMatrix();screws.setMatrixAt(i,o.matrix);}parent.add(screws);
 const ticks=[];for(let i=0;i<count;i++){const a=i/count*TAU,cx=Math.cos(a)*r,cy=Math.sin(a)*r;const dx=Math.cos(a+.4)*size*.48,dy=Math.sin(a+.4)*size*.48;ticks.push(V(cx-dx,cy-dy,z+size*.33),V(cx+dx,cy+dy,z+size*.33));}const slots=new T.LineSegments(new T.BufferGeometry().setFromPoints(ticks),new T.LineBasicMaterial({color:0x253334}));parent.add(slots);return screws;
}
function scaleTicks(parent,r,z,count,mat,major=6){const geometry=new T.BoxGeometry(.003,.016,.003),inst=new T.InstancedMesh(geometry,mat,count),o=new T.Object3D();for(let i=0;i<count;i++){const a=i/count*TAU;o.position.set(Math.cos(a)*r,Math.sin(a)*r,z);o.rotation.z=a-Math.PI/2;o.scale.set(1,i%major===0?1.7:1,1);o.updateMatrix();inst.setMatrixAt(i,o.matrix);}parent.add(inst);return inst;}
function badge(parent,text,w,h,p,mat){
 const key=`badge:${text}`;let texture=textureCache.get(key);if(!texture){const c=document.createElement('canvas');c.width=640;c.height=160;const x=c.getContext('2d');x.fillStyle='#cbd0c6';x.fillRect(0,0,640,160);x.fillStyle='#27383a';x.font='35px monospace';x.fillText(text,28,61);for(let i=0;i<48;i++){x.fillRect(28+i*7,86,1+i%3,27+(i%4)*3);}x.fillStyle='#a58150';x.fillRect(520,30,76,6);x.font='16px monospace';x.fillStyle='#63736e';x.fillText('MIRO / ORBIT',470,132);texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;textureCache.set(key,texture);}
 return roundedPlate(parent,w,h,.008,.008,physical(0xffffff,.05,.6,{map:texture}),p);
}
function hash(x,y,z){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,2147483647);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295;}
function noise(x,y,z){const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);let fx=x-ix,fy=y-iy,fz=z-iz;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);fz=fz*fz*(3-2*fz);const mix=(a,b,t)=>a+(b-a)*t;return mix(mix(mix(hash(ix,iy,iz),hash(ix+1,iy,iz),fx),mix(hash(ix,iy+1,iz),hash(ix+1,iy+1,iz),fx),fy),mix(mix(hash(ix,iy,iz+1),hash(ix+1,iy,iz+1),fx),mix(hash(ix,iy+1,iz+1),hash(ix+1,iy+1,iz+1),fx),fy),fz);}
function fbm(x,y,z){let a=.55,total=0;for(let i=0;i<5;i++){total+=noise(x,y,z)*a;x=x*2.03+7.1;y=y*2.03+3.6;z=z*2.03+1.9;a*=.48;}return total;}
function textureFromPixels(w,h,data,color=true){const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').putImageData(new ImageData(data,w,h),0,0);const t=new T.CanvasTexture(c);if(color)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
function planetMaps(kind){
 if(textureCache.has(kind))return textureCache.get(kind);const w=1024,h=512,map=new Uint8ClampedArray(w*h*4),height=new Uint8ClampedArray(w*h*4);const craters=[];
 for(let i=0;i<48;i++){const z=1-2*(i+.5)/48,a=i*2.399963,r=Math.sqrt(1-z*z);craters.push({n:V(Math.cos(a)*r,z,Math.sin(a)*r),r:.035+hash(i,7,2)*.20,d:.008+hash(i,2,8)*.020});}
 for(let y=0;y<h;y++){const lat=y/(h-1)*Math.PI;for(let x=0;x<w;x++){const lon=x/(w-1)*TAU,nx=-Math.cos(lon)*Math.sin(lat),ny=Math.cos(lat),nz=Math.sin(lon)*Math.sin(lat);let r,g,b,bump;const n=fbm(nx*3.15+2,ny*3.15+3,nz*3.15-4),grain=noise(nx*180,ny*180,nz*180);
  if(kind==='terra'){
   const land=n>.505;const relief=Math.max(0,(n-.505)/.23);if(land){const forest=Math.min(1,relief*2);r=131-forest*51;g=151-forest*32;b=105-forest*37;if(relief<.055){r=179;g=174;b=136;}if(relief>.62){r=158+relief*33;g=155+relief*31;b=135+relief*40;}}else{const depth=Math.min(1,(.505-n)*8);r=47-depth*23;g=104-depth*34;b=118-depth*31;}
   const pole=Math.max(0,(Math.abs(ny)-.91)*11)*(n*.6+.7);r=r*(1-pole)+205*pole;g=g*(1-pole)+215*pole;b=b*(1-pole)+205*pole;bump=land?65+relief*150:25+grain*5;r+=(grain-.5)*5;g+=(grain-.5)*5;b+=(grain-.5)*5;
  }else{
   let relief=(n-.48)*.05;for(const c of craters){const dot=nx*c.n.x+ny*c.n.y+nz*c.n.z;if(dot<1-c.r*c.r*1.7)continue;const d=Math.sqrt(Math.max(0,2-2*dot))/c.r;if(d<1.5){relief+=Math.exp(-Math.pow((d-1)/.11,2))*c.d*.65;if(d<1)relief-=c.d*(1-d*d)*.9;}}
   const mare=Math.max(0,(.47-n)*2.3);r=155-mare*45+(grain-.5)*13+relief*400;g=148-mare*44+(grain-.5)*12+relief*380;b=132-mare*39+(grain-.5)*10+relief*330;bump=128+relief*2100+(grain-.5)*7;
  }
  const i=(y*w+x)*4;map[i]=r;map[i+1]=g;map[i+2]=b;map[i+3]=255;const bh=Math.max(0,Math.min(255,bump));height[i]=height[i+1]=height[i+2]=bh;height[i+3]=255;
 }}const result={map:textureFromPixels(w,h,map),bumpMap:textureFromPixels(w,h,height,false)};textureCache.set(kind,result);return result;
}
function fresnelShell(parent,r,color,opacity=.19){return put(parent,new T.SphereGeometry(r,48,32),new T.ShaderMaterial({uniforms:{tint:{value:new T.Color(color)},strength:{value:opacity}},vertexShader:'varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n;varying vec3 v;uniform vec3 tint;uniform float strength;void main(){float f=pow(1.-max(dot(normalize(n),normalize(v)),0.),3.);gl_FragColor=vec4(tint,f*strength);}',transparent:true,depthWrite:false,side:T.FrontSide}));}


// Closed, gently thickened parametric surfaces: visible edges stay physical at close range.
function sculptedSkin(surface,thickness=.008,rows=40,cols=12){
 const positions=[],indices=[],stride=cols+1,count=(rows+1)*stride;
 for(let layer=0;layer<2;layer++)for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
  const u=i/rows,v=j/cols*2-1,p=surface(u,v),a=surface(Math.min(1,u+.001),v).sub(surface(Math.max(0,u-.001),v)),b=surface(u,Math.min(1,v+.001)).sub(surface(u,Math.max(-1,v-.001))),n=a.cross(b).normalize();p.addScaledVector(n,(layer?-.5:.5)*thickness);positions.push(p.x,p.y,p.z);
 }
 for(let layer=0;layer<2;layer++)for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=layer*count+i*stride+j,b=a+stride,c=b+1,d=a+1;if(layer)indices.push(a,d,b,d,c,b);else indices.push(a,b,d,b,c,d);}
 const edge=[];for(let j=0;j<=cols;j++)edge.push(j);for(let i=1;i<=rows;i++)edge.push(i*stride+cols);for(let j=cols-1;j>=0;j--)edge.push(rows*stride+j);for(let i=rows-1;i>0;i--)edge.push(i*stride);for(let i=0;i<edge.length;i++){const a=edge[i],b=edge[(i+1)%edge.length];indices.push(a,b,a+count,b,b+count,a+count);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function islandGeometry(radius=.49,depth=.25){const profile=[[0,-depth],[radius*.28,-depth*.94],[radius*.66,-depth*.65],[radius*.93,-depth*.23],[radius,-.012],[radius*.98,.015],[radius*.88,.030],[radius*.45,.036],[0,.036]];return new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),80);}
function leafGeometry(length,width){return sculptedSkin((u,v)=>V(Math.sin(u*Math.PI)*width*v,u*length,Math.sin(u*Math.PI)*(.024+.018*v*v)),.004,32,10);}

export function createModel(id){
 const group=new T.Group(),parts=[],rotators=[],glassMaterials=[],animations=[];
 const ceramic=physical(P.ceramic,.03,.46),titanium=physical(P.titanium,.82,.29),dark=physical(P.graphite,.36,.36),bronze=physical(P.bronze,.74,.34),black=physical(0x14272b,.12,.24),pale=physical(0xe8e7dc,.1,.40);
 const glow=physical(0x87aab0,.2,.27,{emissive:0x4a8a91,emissiveIntensity:.15});
 const part=(object,direction)=>{parts.push({object,base:object.position.clone(),direction:direction.clone()});return object;};
 const sub=(p=V())=>{const g=new T.Group();g.position.copy(p);group.add(g);return g;};
 let radius;
 if(id==='core'){
  const chassis=sub();const cg=new T.SphereGeometry(.933,64,40,0,TAU,.68,Math.PI-.68);cg.rotateX(Math.PI/2);put(chassis,cg,dark);part(chassis,V(0,0,-.35));
  for(let i=0;i<8;i++){const g=sub();const phi=i*TAU/8+.025;const outerGeometry=new T.SphereGeometry(.99,24,32,phi,TAU/8-.05,.64,Math.PI-.86);outerGeometry.rotateX(Math.PI/2);put(g,outerGeometry,ceramic);const innerGeometry=new T.SphereGeometry(.966,24,32,phi,TAU/8-.05,.64,Math.PI-.86);innerGeometry.rotateX(Math.PI/2);put(g,innerGeometry,titanium);const direction=V(Math.cos(phi+.35),-Math.sin(phi+.35),.1).multiplyScalar(.25);part(g,direction);}
  const eye=sub(V(0,0,.73));eye.name='identity-optics';part(eye,V(0,0,.55));
  lathe(eye,[[.43,-.04],[.58,-.04],[.615,-.01],[.621,.04],[.603,.082],[.55,.11],[.47,.105],[.43,.07]],titanium);
  torus(eye,.575,.014,bronze,V(0,0,.075));cylinder(eye,.50,.07,black,V(0,0,.075));
  const irisMaterial=physical(0x4c5c5d,.65,.33);for(let i=0;i<8;i++){const a=i*TAU/8;const s=new T.Shape();s.moveTo(.23,-.025);s.lineTo(.445,.035);s.quadraticCurveTo(.49,.20,.31,.325);s.lineTo(.171,.165);s.quadraticCurveTo(.26,.07,.23,-.025);const geometry=new T.ExtrudeGeometry(s,{depth:.003,bevelEnabled:true,bevelSegments:2,bevelSize:.002,bevelThickness:.002,curveSegments:12});const blade=put(eye,geometry,irisMaterial,V(0,0,.120+i*.0005));blade.rotation.z=a;}
  torus(eye,.258,.014,bronze,V(0,0,.145));cylinder(eye,.235,.018,physical(0x1d4b54,.5,.13),V(0,0,.15));
  const lensMat=glass(0x90c7cb);lensMat.opacity=.22;glassMaterials.push(lensMat);const cap=put(eye,new T.SphereGeometry(.50,64,32,0,TAU,0,.84),lensMat,V(0,0,-.14));cap.rotation.x=Math.PI/2;
  roundedPlate(eye,.026,.19,.006,.012,black,V(0,0,.181));torus(eye,.17,.002,bronze,V(0,0,.178));boltCircle(eye,.56,.104,12,.017,dark);scaleTicks(eye,.525,.116,72,bronze);
  const equator=sub();equator.rotation.x=.46;equator.rotation.y=-.4;
  lathe(equator,[[1.10,-.025],[1.19,-.025],[1.205,-.013],[1.205,.019],[1.19,.035],[1.10,.035]],titanium);torus(equator,1.152,.007,bronze,V(0,0,.045));scaleTicks(equator,1.185,.04,96,dark);part(equator,V(0,.2,-.1));
  for(let i=0;i<3;i++){const a=i*TAU/3+.8;const carriage=roundedPlate(equator,.14,.22,.07,.03,ceramic,V(Math.cos(a)*1.18,Math.sin(a)*1.18,0));carriage.rotation.z=a;}
  for(const s of [-1,1]){const fin=polygonPlate(group,[[-.13,-.12],[.12,-.12],[.01,.18]],.07,ceramic,V(s*.54,.91,-.03),.025);fin.rotation.z=-s*.2;part(fin,V(s*.12,.24,0));}
  const rear=sub(V(0,0,-.83));lathe(rear,[[.28,-.10],[.39,-.10],[.45,-.06],[.45,.03],[.34,.08],[.28,.06]],titanium);boltCircle(rear,.37,.06,8,.025,bronze);part(rear,V(0,0,-.25));
  badge(group,'MM-C / IDENTITY',.38,.09,V(0,-.64,.72));for(const s of [-1,1])roundedPlate(group,.05,.20,.02,.02,dark,V(s*.76,-.18,.60));radius=1.27;
 }else if(id==='life'){
  const globe=sub();const maps=planetMaps('terra');ball(globe,.418,physical(0xffffff,.035,.68,{...maps,map:earthColor||maps.map,bumpScale:earthColor?.001:.014,clearcoat:.08}),V(),80);part(globe,V(0,0,-.18));rotators.push({mesh:globe,axis:'y',speed:.035});fresnelShell(group,.433,0x7cbcc6,.22);
  // The camera is a free traveller. Its orbit is a motion, never a visible hoop.
  const traveller=sub();traveller.rotation.y=.83;part(traveller,V(.22,.12,.15));
  const camera=new T.Group();traveller.add(camera);camera.position.set(.625,.055,0);camera.rotation.set(-.18,-.40,-.23);
  roundedPlate(camera,.225,.167,.132,.035,dark);roundedPlate(camera,.218,.159,.029,.026,ceramic,V(0,0,-.069));roundedPlate(camera,.054,.13,.022,.017,black,V(.085,-.005,.074));
  lathe(camera,[[.051,-.005],[.075,-.005],[.08,.024],[.074,.063],[.057,.070]],titanium,V(-.018,0,.063));cylinder(camera,.055,.012,physical(0x16444c,.55,.15),V(-.018,0,.14));torus(camera,.059,.0035,bronze,V(-.018,0,.145));torus(camera,.035,.0015,titanium,V(-.018,0,.148));
  roundedPlate(camera,.07,.032,.05,.009,dark,V(.025,.094,-.009));ball(camera,.014,bronze,V(.074,.091,.025));roundedPlate(camera,.059,.032,.008,.007,pale,V(-.066,.054,.073));
  const cat=new T.Group();cat.position.set(-.036,.145,-.017);camera.add(cat);
  const catFur=physical(0x202b32,.09,.54);const body=ball(cat,.044,catFur,V(0,0,0),24);body.scale.set(.83,1.1,.75);ball(cat,.044,catFur,V(0,.044,.005),28);
  for(const side of [-1,1]){const ear=polygonPlate(cat,[[-.015,-.012],[.015,-.012],[0,.025]],.021,catFur,V(side*.029,.08,.004),.004);ear.rotation.z=-side*.15;const eye=ball(cat,.009,pale,V(side*.018,.048,.041),16);eye.scale.set(.78,1, .4);const pupil=ball(cat,.004,black,V(side*.018,.048,.045),12);pupil.scale.set(.45,1,.4);}
  tube(cat,[V(.031,-.024,-.013),V(.067,-.022,-.01),V(.074,.012,-.005),V(.058,.024,0)],.008,catFur);tube(camera,[V(-.11,.045,-.022),V(-.17,.10,-.07),V(-.176,-.02,-.08),V(-.10,-.06,-.03)],.005,bronze);
  animations.push(t=>{traveller.rotation.set(.24+Math.sin(t*.16)*.19,.83+t*.24,Math.sin(t*.19)*.14);camera.rotation.set(-.18+Math.sin(t*.41)*.4,-.40+t*.21,-.23+t*.42);});radius=.82;
 }else if(id==='ai'){
  // A generative bloom: continuous ceramic ribbons unfold around a luminous seed.
  const lilac=physical(0xa79ab5,.13,.33,{side:T.DoubleSide}),ivory=physical(0xe4dfd5,.06,.37,{side:T.DoubleSide}),plum=physical(0x584761,.30,.28);
  const plinth=sub(V(0,-.38,0));const base=ball(plinth,.33,ceramic);base.scale.set(1,.21,.78);const inset=ball(plinth,.269,dark,V(0,.044,0));inset.scale.set(1,.052,.77);part(plinth,V(0,-.18,0));
  for(let i=0;i<5;i++){
   const a=i*TAU/5+.18,petal=sub();petal.rotation.y=a;const tilt=(i%2?-.05:.025);const surface=(u,v)=>{const r=.073+.25*Math.sin(u*Math.PI*.78),twist=u*.68,width=.16*Math.pow(Math.sin(Math.PI*u),.72),side=v*width;return V(Math.sin(twist)*r+Math.cos(twist)*side,-.35+u*.84+tilt,Math.cos(twist)*r-Math.sin(twist)*side+.055*v*v);};
   put(petal,sculptedSkin(surface,.009,48,12),i%2?lilac:ivory);const rim=[];for(let j=0;j<=48;j++)rim.push(surface(j/48,i%2?1:-1));tube(petal,rim,.0023,bronze);part(petal,V(Math.sin(a)*.15,.08,Math.cos(a)*.15));
   animations.push(t=>{petal.rotation.y=a+Math.sin(t*.40+i*.78)*.035;petal.rotation.z=Math.sin(t*.34+i)*.022;});
  }
  const seed=sub(V(0,.015,0));const kernel=ball(seed,.13,plum);kernel.scale.set(1,1.34,1);const light=ball(seed,.072,physical(0xb7abc7,.05,.25,{emissive:0x8f74b6,emissiveIntensity:.22}));light.scale.set(.75,1.6,.75);part(seed,V(0,.20,0));
  for(let i=0;i<6;i++){const a=i*TAU/6;const pts=[];for(let j=0;j<=22;j++){const u=j/22;pts.push(V(Math.sin(a+u*1.05)*(.10+.015*Math.sin(u*Math.PI)),-.105+u*.24,Math.cos(a+u*1.05)*(.10+.015*Math.sin(u*Math.PI))));}tube(seed,pts,.0021,bronze);ball(seed,.009,glow,pts[pts.length-1],16);}
  const glints=[];for(let i=0;i<4;i++){const a=i*TAU/4+.8;const g=put(group,new T.IcosahedronGeometry(.018,1),i%2?bronze:lilac,V(Math.sin(a)*.19,.38+i%2*.10,Math.cos(a)*.19));glints.push(g);}
  animations.push(t=>{seed.rotation.y=t*.16;glints.forEach((g,i)=>{g.position.y=.38+i%2*.10+Math.sin(t*.7+i)*.018;g.rotation.y=t*.3+i;});});radius=.59;
 }else if(id==='lab'){
  // An open research station on a ceramic island, with a canopy and floating workbench.
  const foundation=sub();const land=put(foundation,islandGeometry(.50,.26),ceramic,V(0,-.19,0));land.scale.z=.76;const under=ball(foundation,.31,dark,V(0,-.34,-.015));under.scale.set(1,.23,.75);part(foundation,V(0,-.18,0));
  const station=sub(V(-.145,-.144,-.055));const smoked=physical(0x273e43,.29,.21,{clearcoat:.55});
  const window=put(station,new T.SphereGeometry(.302,64,36,0,TAU,0,Math.PI/2),smoked);window.scale.set(1,.82,.94);
  const shell=put(station,new T.SphereGeometry(.311,64,24,0,TAU,0,.88),pale);shell.scale.set(1,.82,.94);
  const rearShell=put(station,new T.SphereGeometry(.312,48,24,Math.PI*.98,Math.PI*1.04,.88,Math.PI/2-.88),ceramic);rearShell.scale.set(1,.82,.94);
  const eave=[];for(let i=0;i<=72;i++){const a=i/72*TAU;eave.push(V(Math.cos(a)*.302*Math.sin(.88),Math.cos(.88)*.302*.82,Math.sin(a)*.302*.94*Math.sin(.88)));}tube(station,eave,.006,bronze);
  for(const side of [-1,1]){const rib=[];for(let j=0;j<=24;j++){const a=j/24*Math.PI/2;rib.push(V(side*.205*Math.sin(a),Math.cos(a)*.245,Math.sin(a)*.185));}tube(station,rib,.009,titanium);}
  const door=roundedPlate(station,.095,.135,.017,.044,dark,V(0,.062,.292));roundedPlate(station,.013,.046,.006,.005,glow,V(.029,.063,.304));part(station,V(-.14,.14,-.08));
  // Cantilevered deck keeps the platform open, with small individually suspended instruments.
  const deck=sub(V(.235,-.03,.12));const desk=roundedPlate(deck,.28,.22,.035,.085,pale);desk.rotation.x=-Math.PI/2;const pad=roundedPlate(deck,.184,.14,.012,.04,dark,V(0,.025,0));pad.rotation.x=-Math.PI/2;part(deck,V(.16,.06,.08));
  const experiment=sub(V(.235,.16,.12));const wafer=roundedPlate(experiment,.115,.115,.014,.015,bronze);wafer.rotation.set(Math.PI/2,.18,.25);const die=roundedPlate(experiment,.072,.072,.018,.008,dark,V(0,.012,0));die.rotation.copy(wafer.rotation);
  const probes=[];for(let i=0;i<4;i++){const a=i*Math.PI/2+.3;const bead=ball(experiment,.013,glow,V(Math.cos(a)*.09,.055,Math.sin(a)*.09),20);probes.push(bead);tube(experiment,[V(Math.cos(a)*.075,-.025,Math.sin(a)*.075),V(Math.cos(a)*.086,.012,Math.sin(a)*.086)],.0025,titanium);}part(experiment,V(.14,.17,.1));
  const optic=sub(V(.37,.015,-.15));const foot=ball(optic,.063,titanium);foot.scale.set(1,.32,1);tube(optic,[V(0,.02,0),V(-.017,.10,0),V(-.042,.13,0)],.008,bronze);const sensor=cylinder(optic,.031,.067,dark,V(-.044,.135,.012));sensor.rotation.x=-.2;cylinder(optic,.026,.006,glow,V(-.044,.14,.048));part(optic,V(.15,.12,-.10));
  const rail=[];for(let i=0;i<=26;i++){const a=-.3+i/26*2.1;rail.push(V(Math.cos(a)*.445,-.125,Math.sin(a)*.33));}tube(foundation,rail,.003,bronze);
  animations.push(t=>{wafer.position.y=Math.sin(t*.75)*.014;die.position.y=.012+Math.sin(t*.75)*.014;experiment.rotation.y=Math.sin(t*.3)*.12;probes.forEach((g,i)=>g.position.y=.055+Math.sin(t*.8+i*1.57)*.014);});radius=.65;
 }else if(id==='journey'){
  // Growth is a path that gains height, alongside a living branching form.
  const island=sub();const land=put(island,islandGeometry(.49,.27),ceramic,V(0,-.22,0));land.scale.z=.76;const keel=ball(island,.29,dark,V(.01,-.355,0));keel.scale.set(.95,.19,.8);part(island,V(0,-.18,0));
  const path=sub();for(let i=0;i<6;i++){const x=-.32+i*.108,y=-.155+i*.061,z=.12-Math.sin(i/5*Math.PI)*.13;const h=Math.max(.024,y+.191);const support=put(path,new T.LatheGeometry([[0,0],[.046,0],[.062,Math.min(.012,h*.3)],[.064,h*.65],[.059,h],[0,h]].map(([r,y])=>new T.Vector2(r,y)),48),ceramic,V(x,-.191,z));support.scale.z=1.32;const step=roundedPlate(path,.133,.19,.045,.048,i%2?ceramic:pale,V(x,y,z));step.rotation.x=-Math.PI/2;step.rotation.z=-.14+i*.035;const edge=roundedPlate(step,.092,.003,.003,.001,bronze,V(0,-.073,.026));}part(path,V(.10,.08,.10));
  const tree=sub(V(-.14,-.175,-.13));const stem=physical(0x7d7160,.6,.42),leafMat=physical(0x7f9c83,.10,.46,{side:T.DoubleSide}),newLeaf=physical(0xb4bf9b,.04,.5,{side:T.DoubleSide});
  tube(tree,[V(0,0,0),V(-.035,.15,.0),V(-.005,.29,.006),V(.038,.45,-.008)],.013,stem);
  const branches=[{p:[V(-.027,.16,.0),V(-.105,.23,.016),V(-.178,.27,.018)],l:.17,w:.066,a:-1.04,c:leafMat},{p:[V(-.016,.27,.005),V(.066,.32,.025),V(.137,.37,.015)],l:.18,w:.067,a:.83,c:leafMat},{p:[V(.012,.36,0),V(-.048,.405,-.025),V(-.072,.45,-.029)],l:.13,w:.05,a:-.58,c:newLeaf},{p:[V(.038,.45,-.008),V(.063,.49,-.005)],l:.13,w:.05,a:.25,c:newLeaf}];
  for(const b of branches){tube(tree,b.p,.006,stem);const tip=b.p[b.p.length-1],leaf=put(tree,leafGeometry(b.l,b.w),b.c,tip);leaf.rotation.z=-b.a;leaf.rotation.y=.35;const vein=[];for(let j=0;j<=20;j++){const u=j/20;vein.push(V(0,u*b.l,Math.sin(u*Math.PI)*.024));}const veinGroup=new T.Group();veinGroup.position.copy(tip);veinGroup.rotation.copy(leaf.rotation);tree.add(veinGroup);tube(veinGroup,vein,.0015,bronze);}
  const collar=ball(tree,.04,bronze,V(0,.003,0));collar.scale.set(1,.3,1);part(tree,V(-.12,.12,-.08));
  const beacon=sub(V(.29,.15,-.17));const foot=roundedPlate(beacon,.09,.09,.023,.03,titanium);foot.rotation.x=-Math.PI/2;tube(beacon,[V(0,.013,0),V(0,.16,0)],.008,bronze);const head=ball(beacon,.023,glow,V(0,.177,0),24);const fin=polygonPlate(beacon,[[0,0],[.07,.025],[0,.055]],.005,ceramic,V(.012,.14,0),.003);part(beacon,V(.15,.15,-.10));
  animations.push(t=>{tree.rotation.z=Math.sin(t*.45)*.018;head.material.emissiveIntensity=.15+(.5+.5*Math.sin(t*.7))*.10;});radius=.66;
 }else{
  const bus=sub();ball(bus,.22,dark);for(let i=0;i<6;i++){const a=i/6*TAU;const tile=roundedPlate(bus,.18,.27,.025,.018,ceramic,V(Math.cos(a)*.205,0,Math.sin(a)*.205));tile.rotation.y=Math.PI/2-a;}
  part(bus,V(0,0,-.22));
  cylinder(group,.085,.16,titanium,V(0,.13,.25));const antenna=sub(V(0,.13,.36));antenna.rotation.x=-.28;antenna.rotation.y=-.30;
  const profile=[];for(let i=0;i<=32;i++){const r=i/32*.32;profile.push([r,-.07+r*r*1.3]);}profile.push([.325,.062],[.33,.055]);for(let i=32;i>=0;i--){const r=i/32*.32;profile.push([r,-.085+r*r*1.3]);}
  lathe(antenna,profile,physical(P.ceramic,.01,.46,{side:T.DoubleSide}));torus(antenna,.328,.009,titanium,V(0,0,.058));
  cylinder(antenna,.048,.105,titanium,V(0,0,.105));cylinder(antenna,.026,.06,bronze,V(0,0,.18));
  for(let i=0;i<3;i++){const a=i*TAU/3+.25;tube(antenna,[V(Math.cos(a)*.29,Math.sin(a)*.29,.044),V(Math.cos(a)*.15,Math.sin(a)*.15,.14),V(0,0,.16)],.005,titanium);}
  part(antenna,V(0,.18,.25));
  for(const side of [-1,1]){
   const wing=sub(V(side*.49,-.035,-.10));wing.rotation.y=side*.14;roundedPlate(wing,.42,.27,.025,.012,titanium);roundedPlate(wing,.39,.24,.012,.009,dark,V(0,0,.019));
   const cellMaterial=physical(0x23454f,.62,.24);const cells=new T.InstancedMesh(new T.BoxGeometry(.056,.065,.005),cellMaterial,18),o=new T.Object3D();let k=0;for(let row=0;row<3;row++)for(let col=0;col<6;col++){o.position.set((col-2.5)*.061,(row-1)*.071,.029);o.updateMatrix();cells.setMatrixAt(k++,o.matrix);}wing.add(cells);
   for(let j=0;j<5;j++)line(wing,[V(-.17+j*.074,-.105,.033),V(-.17+j*.074,.105,.033)],0xa0af9d,.55);
   const arm=roundedPlate(group,.13,.047,.04,.012,bronze,V(side*.265,-.035,-.10));part(wing,V(side*.25,0,-.05));
  }
  const top=put(group,new T.CylinderGeometry(.007,.007,.23,8),titanium,V(-.12,.32,-.05));ball(group,.018,bronze,V(-.12,.45,-.05));badge(group,'RELAY',.12,.04,V(0,-.12,.21));
  const rear=sub(V(0,0,-.20));for(let i=0;i<3;i++){const a=i*TAU/3;lathe(rear,[[.018,-.01],[.035,-.01],[.047,.055],[.03,.058]],dark,V(Math.cos(a)*.13,Math.sin(a)*.13,-.02),24);}part(rear,V(0,0,-.2));radius=.74;
 }
 group.userData.id=id;group.userData.radius=radius;
 return{id,group,parts,glassMaterials,rotators,radius,update(time){for(const animate of animations)animate(time);}};
}

export function createRocket(){
 const g=new T.Group(),white=physical(0xe5e5da,.05,.39),dark=physical(0x253437,.3,.28),metal=physical(0x89958f,.8,.28),bronze=physical(0xb39974,.65,.32);
 lathe(g,[[0,-.32],[.068,-.32],[.075,-.27],[.075,.09],[.065,.18],[.045,.27],[.015,.34],[0,.35]],white,V(),64).rotation.x=-Math.PI/2;
 const nozzle=lathe(g,[[.027,-.03],[.046,-.03],[.055,.06],[.042,.075],[.026,.015]],dark,V(0,-.31,0),40);nozzle.rotation.x=Math.PI/2;
 for(const y of [-.23,.02,.17]){const band=torus(g,y===.17?.062:.076,.0025,bronze,V(0,y,0));band.rotation.x=Math.PI/2;}
 roundedPlate(g,.049,.088,.006,.022,dark,V(0,.09,.067));roundedPlate(g,.035,.064,.004,.016,physical(0x376b75,.5,.18),V(0,.09,.072));
 for(let i=0;i<3;i++){const a=i*TAU/3,fin=polygonPlate(g,[[0,.05],[.085,-.12],[.085,-.21],[0,-.17]],.009,metal,V(Math.cos(a)*.065,-.12,Math.sin(a)*.065),.006);fin.rotation.y=-a;}
 return g;
}
