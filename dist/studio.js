import * as T from './assets/three.module.js';
export function setupStudio(renderer,scene){
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.94;
 const ambient=new T.HemisphereLight(0xf5f3e8,0x526265,1.45);scene.add(ambient);
 const key=new T.DirectionalLight(0xfff0d7,3.0);key.position.set(-4,6,5);scene.add(key);
 const fill=new T.DirectionalLight(0xd9e8ec,.85);fill.position.set(5,1,4);scene.add(fill);
 const rim=new T.DirectionalLight(0xe7ebdf,1.8);rim.position.set(2,3,-5);scene.add(rim);
 const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');const grad=x.createLinearGradient(0,0,0,512);grad.addColorStop(0,'#afb7b1');grad.addColorStop(.4,'#939e98');grad.addColorStop(.55,'#505e5e');grad.addColorStop(1,'#85918a');x.fillStyle=grad;x.fillRect(0,0,1024,512);
 function softbox(px,py,w,h){const gradient=x.createRadialGradient(px,py,0,px,py,w);gradient.addColorStop(0,'rgba(245,246,235,.86)');gradient.addColorStop(.38,'rgba(235,238,225,.62)');gradient.addColorStop(1,'rgba(220,225,215,0)');x.save();x.translate(0,py);x.scale(1,h/w);x.translate(0,-py);x.fillStyle=gradient;x.fillRect(px-w,py-w,w*2,w*2);x.restore();}
 softbox(180,130,180,100);softbox(710,165,100,190);x.fillStyle='rgba(17,31,34,.55)';x.fillRect(400,180,75,170);
 const texture=new T.CanvasTexture(c);texture.mapping=T.EquirectangularReflectionMapping;const pmrem=new T.PMREMGenerator(renderer);const target=pmrem.fromEquirectangular(texture);scene.environment=target.texture;texture.dispose();pmrem.dispose();
 return{ambient,key,fill,rim,environment:target};
}
