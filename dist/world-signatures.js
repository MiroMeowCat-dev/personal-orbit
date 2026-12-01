import * as T from './assets/three.module.js';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),TAU=Math.PI*2;
function finish(color,metalness=.04,roughness=.34,extra={}){return new T.MeshPhysicalMaterial({color,metalness,roughness,clearcoat:.26,clearcoatRoughness:.24,envMapIntensity:.68,...extra});}
function put(parent,geometry,material,p=V()){const o=new T.Mesh(geometry,material);o.position.copy(p);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function sub(parent,p=V()){const g=new T.Group();g.position.copy(p);parent.add(g);return g;}
function ball(parent,r,mat,p=V(),segments=40){return put(parent,new T.SphereGeometry(r,segments,28),mat,p);}
function tube(parent,points,r,mat,closed=false){const curve=new T.CatmullRomCurve3(points,closed);return put(parent,new T.TubeGeometry(curve,Math.max(40,points.length*9),r,10,closed),mat);}
function cylinder(parent,r,h,mat,p=V(),r2=r){return put(parent,new T.CylinderGeometry(r,r2,h,64),mat,p);}
function plate(parent,w,h,d,r,mat,p=V()){
 const s=new T.Shape(),x=-w/2,y=-h/2;r=Math.min(r,w*.49,h*.49);s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
 const bevel=Math.min(d*.20,r*.30),g=new T.ExtrudeGeometry(s,{depth:d-bevel*2,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:4,curveSegments:10});g.translate(0,0,-d/2+bevel);g.computeVertexNormals();return put(parent,g,mat,p);
}
function solidShape(parent,shape,depth,mat,p=V(),bevel=.012){const g=new T.ExtrudeGeometry(shape,{depth:depth-2*bevel,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:5,curveSegments:24});g.translate(0,0,-depth/2+bevel);g.computeVertexNormals();return put(parent,g,mat,p);}
function lathe(parent,profile,mat,p=V()){return put(parent,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),96),mat,p);}
function surfaceLeaf(length,width){const positions=[],indices=[],rows=32,cols=12;for(let i=0;i<=rows;i++){const u=i/rows;for(let j=0;j<=cols;j++){const v=j/cols*2-1;positions.push(Math.sin(Math.PI*u)*width*v,length*u,length*Math.sin(Math.PI*u)*(.12+.13*v*v));}}for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=i*(cols+1)+j,b=a+cols+1;indices.push(a,b,a+1,b,b+1,a+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;}
function ribbonGeometry(curve,width,thickness,roll=0){
 const steps=200,segments=12,frame=curve.computeFrenetFrames(steps,true),positions=[],indices=[];
 // A flattened, rounded capsule section gives the ribbon physical ceramic edges.
 for(let i=0;i<=steps;i++){const u=i/steps,p=curve.getPointAt(u),twist=roll+u*TAU*.5,n=frame.normals[i].clone().multiplyScalar(Math.cos(twist)).addScaledVector(frame.binormals[i],Math.sin(twist)),b=frame.binormals[i].clone().multiplyScalar(Math.cos(twist)).addScaledVector(frame.normals[i],-Math.sin(twist)),w=width*(.92+.08*Math.cos(u*TAU*2));for(let j=0;j<=segments;j++){const a=j/segments*TAU,v=p.clone().addScaledVector(n,Math.cos(a)*w/2).addScaledVector(b,Math.sin(a)*thickness/2);positions.push(v.x,v.y,v.z);}}
 for(let i=0;i<steps;i++)for(let j=0;j<segments;j++){const a=i*(segments+1)+j,b=a+segments+1;indices.push(a,b,a+1,b,b+1,a+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function organicIsland(parent,w,d,h,mat,p=V()){
 const s=new T.Shape();s.moveTo(-w*.49,-d*.20);s.bezierCurveTo(-w*.55,d*.16,-w*.29,d*.51,w*.02,d*.45);s.bezierCurveTo(w*.28,d*.50,w*.53,d*.20,w*.46,-d*.12);s.bezierCurveTo(w*.44,-d*.43,w*.10,-d*.52,-w*.17,-d*.43);s.bezierCurveTo(-w*.35,-d*.43,-w*.47,-d*.36,-w*.49,-d*.20);
 const object=solidShape(parent,s,h,mat,p,Math.min(.018,h*.22));object.rotation.x=-Math.PI/2;return object;
}
function branch(parent,points,r,mat){return tube(parent,points,r,mat);}
function treeBranch(parent,points,r,mat){const curve=new T.CatmullRomCurve3(points),steps=72,sides=12,g=new T.TubeGeometry(curve,steps,r,sides,false),a=g.attributes.position;for(let i=0;i<=steps;i++){const c=curve.getPointAt(i/steps),scale=1-.68*i/steps;for(let j=0;j<=sides;j++){const k=i*(sides+1)+j,p=V(a.getX(k),a.getY(k),a.getZ(k)).sub(c).multiplyScalar(scale).add(c);a.setXYZ(k,p.x,p.y,p.z);}}g.computeVertexNormals();const result=put(parent,g,mat);ball(parent,r*.32,mat,points[points.length-1],20);return result;}

function boundsRadius(root,group){group.updateMatrixWorld(true);const inverse=new T.Matrix4().copy(group.matrixWorld).invert();let radius=0;root.traverse(o=>{const a=o.geometry?.attributes?.position;if(!a)return;const matrix=new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld);for(let i=0;i<a.count;i++){const p=V(a.getX(i),a.getY(i),a.getZ(i)).applyMatrix4(matrix);radius=Math.max(radius,p.length());}});return radius;}

/**
 * Add an intentionally non-spherical silhouette behind the real landing/archive patch.
 * Neither the planet group nor its site is animated or reparented.
 */
export function addWorldSignature(id,group,site){
 const root=new T.Group();root.name=`signature:${id}`;root.userData.worldSignature=true;root.quaternion.copy(site.quaternion);root.position.copy(V(-.43,-.32,-.43).applyQuaternion(site.quaternion).add(site.position));group.add(root);
 const animation=[],m={ceramic:finish(0xe0e2d9,.035,.38,{side:T.DoubleSide}),white:finish(0xf0eee4,.025,.34,{side:T.DoubleSide}),metal:finish(0x8c9997,.77,.28),dark:finish(0x21353b,.32,.30),copper:finish(0xb19572,.72,.32),violet:finish(0x9c8aad,.16,.32,{side:T.DoubleSide}),leaf:finish(0x849d81,.05,.45,{side:T.DoubleSide}),moss:finish(0x627c62,.025,.65),stone:finish(0xafb5a4,.04,.58),glow:finish(0x88b5b8,.16,.29,{emissive:0x568c9a,emissiveIntensity:.20})};
 if(id==='ai'){
  root.scale.setScalar(.95);
  // A continuous, softly edged figure-eight silk knot replaces any faceted crystal.
  const sculpture=sub(root,V(0,.04,0)),points=[];for(let i=0;i<112;i++){const t=i/112*TAU;points.push(V(Math.sin(t)*.29,.30+Math.sin(2*t)*.29,Math.cos(t)*.13));}
  const curve=new T.CatmullRomCurve3(points,true,'centripetal');const ribbon=put(sculpture,ribbonGeometry(curve,.105,.018,.22),m.white);ribbon.rotation.z=.16;
  const companionPoints=points.map((p,i)=>{const a=i/112*TAU;return V(p.x*.78+.025,p.y*.93+.018,p.z-.033+Math.sin(a*2)*.032);}),companionCurve=new T.CatmullRomCurve3(companionPoints,true,'centripetal');const second=put(sculpture,ribbonGeometry(companionCurve,.044,.010,-.35),m.violet);second.rotation.z=.16;
  // A fine optical trace follows a single flowing strand rather than a surrounding ring.
  const trace=points.map(p=>V(p.x*1.025,p.y,p.z+.014));const copper=tube(sculpture,trace,.0023,m.copper,true);copper.rotation.z=.16;
  const seed=ball(sculpture,.054,m.dark,V(.005,.30,.015));seed.scale.set(.82,1.16,.82);const optic=ball(sculpture,.029,m.glow,V(.008,.30,.055));optic.scale.z=.46;
  organicIsland(root,.32,.22,.045,m.ceramic,V(0,.012,0));const anchor=plate(root,.165,.065,.014,.018,m.dark,V(0,.057,.01));anchor.rotation.x=-Math.PI/2;
  for(let i=0;i<3;i++){const node=ball(sculpture,.011,i===1?m.copper:m.violet,V((i-1)*.105,.62+i%2*.035,.018));animation.push(t=>node.position.y=.62+i%2*.035+Math.sin(t*.55+i)*.012);}
  animation.push(t=>{sculpture.rotation.y=Math.sin(t*.12)*.09;optic.material.emissiveIntensity=.16+(.5+.5*Math.sin(t*.6))*.10;});
 }else if(id==='lab'){
  // Full binocular microscope: curved cast arm, stage, objective turret, focusing wheels.
  const instrument=sub(root,V(0,.04,-.01));instrument.rotation.y=.18;
  organicIsland(instrument,.55,.40,.065,m.ceramic,V(0,0,0));organicIsland(instrument,.42,.30,.025,m.dark,V(0,-.03,0));
  const armShape=new T.Shape();armShape.moveTo(-.22,.03);armShape.bezierCurveTo(-.28,.18,-.28,.35,-.20,.49);armShape.bezierCurveTo(-.15,.58,-.05,.60,.06,.57);armShape.lineTo(.115,.49);armShape.bezierCurveTo(.02,.49,-.08,.50,-.115,.40);armShape.bezierCurveTo(-.15,.30,-.12,.16,-.055,.07);armShape.quadraticCurveTo(-.10,.015,-.22,.03);
  solidShape(instrument,armShape,.105,m.white,V(0,0,-.07),.016);
  const head=sub(instrument,V(.055,.50,-.045));const casing=plate(head,.20,.105,.13,.035,m.ceramic);casing.rotation.z=-.10;
  const turret=cylinder(instrument,.074,.024,m.metal,V(.075,.414,.018));
  for(const [x,z,h]of[[.075,.064,.105],[.032,-.020,.075],[.116,-.021,.073]]){const optic=cylinder(instrument,.023,h,m.dark,V(x,.403-h/2,z));cylinder(instrument,.024,.018,m.metal,V(x,.403-h+.009,z));cylinder(instrument,.015,.004,m.glow,V(x,.403-h-.002,z));}
  for(const side of [-1,1]){
   const eyepiece=sub(instrument,V(.044+side*.047,.55,-.025));eyepiece.rotation.x=.62;const barrel=cylinder(eyepiece,.027,.115,m.dark,V(0,.035,0));cylinder(eyepiece,.032,.035,m.metal,V(0,.073,0));cylinder(eyepiece,.028,.019,m.dark,V(0,.094,0));cylinder(eyepiece,.020,.003,m.glow,V(0,.105,0));
   const knob=cylinder(instrument,.052,.038,m.dark,V(side*.18,.28,-.075));knob.rotation.z=Math.PI/2;const dial=cylinder(instrument,.044,.040,m.metal,V(side*.19,.28,-.075));dial.rotation.z=Math.PI/2;for(let i=0;i<16;i++){const a=i/16*TAU;const tick=plate(instrument,.004,.010,.003,.001,m.copper,V(side*.213,.28+Math.cos(a)*.035,-.075+Math.sin(a)*.035));tick.rotation.y=Math.PI/2;tick.rotation.z=-a;}
  }
  const stage=plate(instrument,.29,.21,.025,.025,m.dark,V(.07,.231,.027));stage.rotation.x=-Math.PI/2;const slide=plate(instrument,.14,.068,.006,.009,finish(0x9db9b4,.05,.17,{transparent:true,opacity:.60,depthWrite:false}),V(.072,.25,.044));slide.rotation.x=-Math.PI/2;
  const sample=ball(instrument,.018,m.glow,V(.072,.259,.048));sample.scale.set(1,.24,.8);for(const side of [-1,1]){const clip=plate(instrument,.015,.078,.005,.004,m.metal,V(.072+side*.055,.256,.043));clip.rotation.x=-Math.PI/2;}
  const illuminator=cylinder(instrument,.047,.025,m.metal,V(.075,.062,.045));cylinder(instrument,.034,.004,m.glow,V(.075,.077,.045));
  animation.push(t=>sample.material.emissiveIntensity=.16+(.5+.5*Math.sin(t*.45))*.08);
 }else if(id==='journey'){
  root.scale.setScalar(.90);root.position.copy(V(-.43,-.42,-.43).applyQuaternion(site.quaternion).add(site.position));
  // A terraced landform and a living branching silhouette, not another spherical moon.
  const land=sub(root,V(0,.015,0));organicIsland(land,.80,.48,.11,m.stone,V(-.025,0,-.02));organicIsland(land,.69,.40,.065,m.ceramic,V(-.052,.075,-.025));organicIsland(land,.56,.32,.058,m.moss,V(-.095,.125,-.047));organicIsland(land,.38,.24,.052,m.leaf,V(-.15,.17,-.068));
  for(let i=0;i<8;i++){const u=i/7,x=.29-u*.44,z=.075-Math.sin(u*2.1)*.09,y=.067+u*.15;const stair=plate(land,.084,.063,.018,.019,m.white,V(x,y,z));stair.rotation.x=-Math.PI/2;stair.rotation.z=-.12+u*.40;}
  const tree=sub(land,V(-.16,.19,-.075));const wood=finish(0x8d8169,.44,.44);treeBranch(tree,[V(),V(-.025,.13,0),V(.005,.27,.004),V(.05,.40,-.01)],.021,wood);
  const limbs=[{start:V(-.018,.13,0),mid:V(-.13,.21,.015),end:V(-.21,.25,.023),angle:.98,length:.15,width:.065},{start:V(0,.25,.004),mid:V(.12,.31,.005),end:V(.20,.37,.01),angle:-.95,length:.17,width:.067},{start:V(.022,.32,-.002),mid:V(-.057,.39,-.03),end:V(-.11,.43,-.04),angle:.64,length:.13,width:.051},{start:V(.05,.40,-.01),mid:V(.07,.45,-.007),end:V(.08,.47,-.004),angle:-.18,length:.14,width:.051}];
  limbs.forEach((l,i)=>{treeBranch(tree,[l.start,l.mid,l.end],.0085,wood);const leaf=put(tree,surfaceLeaf(l.length,l.width),i>1?m.ceramic:m.leaf,l.end);leaf.rotation.z=l.angle;leaf.rotation.y=.23;const vein=sub(tree,l.end);vein.rotation.copy(leaf.rotation);const pts=[];for(let j=0;j<=20;j++){const u=j/20;pts.push(V(0,u*l.length,Math.sin(u*Math.PI)*l.length*.12));}tube(vein,pts,.0018,m.copper);animation.push(t=>leaf.rotation.y=.23+Math.sin(t*.4+i)*.045);});
  branch(tree,[V(.013,.04,0),V(.063,.016,.025),V(.10,-.01,.03)],.010,wood);branch(tree,[V(-.005,.04,0),V(-.066,.014,.018),V(-.09,-.01,.025)],.009,wood);
  const beacon=sub(land,V(.28,.076,-.10));cylinder(beacon,.024,.010,m.metal);branch(beacon,[V(0,.005,0),V(0,.15,0)],.004,m.copper);ball(beacon,.012,m.glow,V(0,.156,0));
 }else if(id==='connect'){
  // An identifiable high-gain receiver with broad solar wings and a profiled ceramic dish.
  root.scale.setScalar(.86);const bus=sub(root,V(0,.10,-.22));const chassis=ball(bus,.17,m.dark);chassis.scale.set(1,1.05,.75);for(const side of [-1,1]){const cheek=plate(bus,.07,.16,.025,.017,m.ceramic,V(side*.13,.015,.069));cheek.rotation.y=side*.38;}
  const stand=sub(root,V(0,.245,-.18));branch(stand,[V(0,-.13,0),V(-.032,-.018,0),V(0,.10,.12)],.029,m.metal);
  const dish=sub(root,V(0,.43,.015));dish.rotation.x=-.15;const profile=[];for(let i=0;i<=48;i++){const r=i/48*.365;profile.push([r,-.062+r*r*.90]);}for(let i=48;i>=0;i--){const r=i/48*.365;profile.push([r,-.074+r*r*.90]);}
  const shell=lathe(dish,profile,m.white);shell.rotation.x=Math.PI/2;
  const rim=put(dish,new T.TorusGeometry(.365,.007,12,128),m.metal,V(0,0,.057));const innerRim=put(dish,new T.TorusGeometry(.352,.0018,8,128),m.copper,V(0,0,.052));
  for(let i=0;i<3;i++){const a=i*TAU/3+.25;branch(dish,[V(Math.cos(a)*.33,Math.sin(a)*.33,.040),V(Math.cos(a)*.18,Math.sin(a)*.18,.19),V(0,0,.263)],.0045,m.metal);}
  const horn=cylinder(dish,.025,.075,m.copper,V(0,0,.261));horn.rotation.x=Math.PI/2;const aperture=cylinder(dish,.018,.006,m.dark,V(0,0,.304));aperture.rotation.x=Math.PI/2;
  for(const side of [-1,1]){
   const hinge=plate(root,.18,.046,.045,.012,m.copper,V(side*.235,.105,-.08));const wing=sub(root,V(side*.475,.105,-.08));wing.rotation.y=side*.15;plate(wing,.35,.32,.025,.013,m.metal);plate(wing,.328,.297,.009,.009,m.dark,V(0,0,.017));const cellMaterial=finish(0x28576a,.52,.23);for(let r=0;r<4;r++)for(let c=0;c<5;c++)plate(wing,.052,.059,.004,.003,cellMaterial,V((c-2)*.061,(r-1.5)*.068,.024));for(let i=0;i<3;i++)branch(wing,[V(-.145,-.105+i*.104,.028),V(.145,-.105+i*.104,.028)],.0015,m.copper);
  }
  branch(root,[V(-.10,.18,-.11),V(-.13,.40,-.14)],.006,m.metal);ball(root,.014,m.copper,V(-.13,.405,-.14));
  const thrusters=sub(root,V(0,.055,-.35));for(const side of [-1,1]){const nozzle=lathe(thrusters,[[.017,0],[.027,0],[.038,.056],[.024,.057],[.014,.019]],m.dark,V(side*.075,0,0));nozzle.rotation.x=-Math.PI/2;}
 }else{
  group.remove(root);return{update(){},radius:1};
 }
 const radius=Math.max(1.1,boundsRadius(root,group));
 return{update(t){animation.forEach(fn=>fn(t));},radius,root};
}
