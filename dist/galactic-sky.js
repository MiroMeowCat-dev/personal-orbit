import * as T from './assets/three.module.js';

export function createGalacticSky(scene,camera,renderer){
 const geometry=new T.SphereGeometry(125,96,48);
 geometry.scale(-1,1,1);
 const uniforms={
  panorama:{value:null},
  opacity:{value:0},
  daylight:{value:true}
 };
 const material=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,toneMapped:false,fog:false,
  vertexShader:`
   varying vec2 panoramaUv;
   varying vec3 panoramaDirection;
   void main(){
    panoramaUv=uv;
    panoramaDirection=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
   }`,
  fragmentShader:`
   uniform sampler2D panorama;
   uniform float opacity;
   uniform bool daylight;
   varying vec2 panoramaUv;
   varying vec3 panoramaDirection;
   void main(){
    vec3 photograph=texture2D(panorama,panoramaUv).rgb;
    vec3 colour=vec3(0.003,0.004,0.006)+photograph*vec3(0.32,0.35,0.40);
    if(daylight){
     const vec3 luma=vec3(0.2126,0.7152,0.0722);
     float detail=dot(photograph,luma);
     float haze=dot(texture2D(panorama,panoramaUv,0.85).rgb,luma);
     // Grade the wider dust band separately so individual stars retain their shape.
     float dust=pow(clamp(haze*2.35,0.0,1.0),0.73);
     float stars=clamp((detail-haze)*0.55,0.0,0.145)+smoothstep(0.26,0.78,detail)*0.105;
     float cool=smoothstep(-0.40,0.80,normalize(panoramaDirection).z);
     vec3 base=mix(vec3(0.891,0.852,0.793),vec3(0.790,0.817,0.777),cool*0.65);
     colour=mix(base,vec3(0.596,0.574,0.527),dust*0.76)+stars;
    }
    gl_FragColor=vec4(colour,opacity);
    #include <colorspace_fragment>
   }`
 });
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
 const tier=width=>({width,attempts:0,pending:false,retryAt:0});
 const preview=tier(2048),standard=tier(4096),high=tier(6000);
 const maxSize=renderer.capabilities.maxTextureSize;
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
    const previous=uniforms.panorama.value;
    uniforms.panorama.value=texture;
    loadedWidth=width;
    previous?.dispose();
  },undefined,()=>{
   tier.pending=false;
   tier.attempts++;
   tier.retryAt=performance.now()+1000*2**tier.attempts;
  });
 }
 function update(dark,amount,dt,reducedMotion){
  const now=performance.now();
  startedAt??=now;
  request(preview,now);
  if(maxSize>=4096&&(loadedWidth||now-startedAt>=2500)){
   const denseDaylight=renderer.domElement.width>=1900&&loadedWidth>=standard.width;
   const detail=innerWidth>760&&maxSize>=6000&&!high.attempts&&(dark||denseDaylight)?high:standard;
   if(!high.pending)request(detail,now);
  }
  if(loadedWidth)fade=reducedMotion?1:Math.min(1,fade+dt*2.4);
  uniforms.daylight.value=!dark;
  uniforms.opacity.value=fade*amount;
  sphere.visible=uniforms.opacity.value>.001;
  // Follow translation only so the panorama stays at infinity as the camera turns.
  if(sphere.visible)sphere.position.copy(camera.position);
 }
 return{update};
}
