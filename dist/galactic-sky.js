import * as T from './assets/three.module.js';

export function createGalacticSky(scene,camera,renderer){
 const geometry=new T.SphereGeometry(125,96,48);
 geometry.scale(-1,1,1);
 const material=new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,toneMapped:false,fog:false});
 // Attenuate the photograph in linear light so its dense highlights leave room for the planets.
 material.color.setRGB(.39,.42,.48);
 const sphere=new T.Mesh(geometry,material);
 sphere.name='milky-way-panorama';
 sphere.renderOrder=-1000;
 sphere.visible=false;
 scene.add(sphere);

 // The photograph is centered on the galactic bulge. Frame it to one side of the core planet.
 const bulge=new T.Vector3(-.31,-.45,-.837).normalize();
 const north=new T.Vector3(0,1,0).projectOnPlane(bulge).normalize().applyAxisAngle(bulge,.29);
 const x=bulge.clone().negate();
 sphere.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,north,x.clone().cross(north)));

 const textures=new T.TextureLoader();
 const preview={width:2048,attempts:0,pending:false,retryAt:0};
 const maxSize=renderer.capabilities.maxTextureSize;
 const full={width:innerWidth>760&&maxSize>=6000?6000:maxSize>=4096?4096:2048,attempts:0,pending:false,retryAt:0};
 let fade=0,loadedWidth=0,startedAt;
 function request(tier,now){
  const {width,attempts}=tier;
  if(tier.pending||width<=loadedWidth||attempts>=3||now<tier.retryAt)return;
  tier.pending=true;
  const url=new URL(`./assets/milky-way-${width}.webp`,import.meta.url);
  if(attempts)url.searchParams.set('retry',attempts);
  textures.load(url.href,texture=>{
    tier.pending=false;
    if(width<=loadedWidth){texture.dispose();return;}
    texture.colorSpace=T.SRGBColorSpace;
    texture.wrapS=T.RepeatWrapping;
    texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    const previous=material.map;
    material.map=texture;
    material.needsUpdate=true;
    loadedWidth=width;
    previous?.dispose();
  },undefined,()=>{
   tier.pending=false;
   tier.attempts++;
   if(width===6000){
    tier.width=4096;
    tier.attempts=0;
    tier.retryAt=0;
   }else tier.retryAt=performance.now()+1000*2**tier.attempts;
  });
 }
 function update(enabled,amount,dt,reducedMotion){
  if(!enabled){
   if(startedAt!==undefined){
    startedAt=undefined;
    for(const tier of [preview,full])if(!tier.pending)tier.attempts=tier.retryAt=0;
   }
   fade=0;
   sphere.visible=false;
   return;
  }
  const now=performance.now();
  startedAt??=now;
  request(preview,now);
  // Prefer the small image, with a head start for the full image if the preview stalls.
  if(full.width>2048&&(loadedWidth||now-startedAt>=2500))request(full,now);
  if(material.map)fade=reducedMotion?1:Math.min(1,fade+dt*2.4);
  material.opacity=fade*amount;
  sphere.visible=material.opacity>.001;
  // Follow translation only so the panorama stays at infinity as the camera turns.
  if(sphere.visible)sphere.position.copy(camera.position);
 }
 return{update};
}
