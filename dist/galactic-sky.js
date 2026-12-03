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

 let requested=false,fade=0;
 function update(enabled,amount,dt,reducedMotion){
  if(enabled&&!requested){
   requested=true;
   const width=innerWidth>760&&renderer.capabilities.maxTextureSize>=6000?6000:4096;
   new T.TextureLoader().load(new URL(`./assets/milky-way-${width}.webp`,import.meta.url).href,texture=>{
    texture.colorSpace=T.SRGBColorSpace;
    texture.wrapS=T.RepeatWrapping;
    texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    material.map=texture;
    material.needsUpdate=true;
   },undefined,()=>{ /* Keep the dark backdrop and foreground stars if the panorama is unavailable. */ });
  }
  if(!enabled){
   fade=0;
   sphere.visible=false;
   return;
  }
  if(material.map)fade=reducedMotion?1:Math.min(1,fade+dt*2.4);
  material.opacity=fade*amount;
  sphere.visible=material.opacity>.001;
  // Follow translation only so the panorama stays at infinity as the camera turns.
  if(sphere.visible)sphere.position.copy(camera.position);
 }
 return{update};
}
