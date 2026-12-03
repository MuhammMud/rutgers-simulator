import * as THREE from 'three';

// Original surfaces for the Scott pilot only. Independent RNG keeps changes here
// from reshuffling the materials used by the other campus buildings.
export function scottMaterials(){
 let seed=6301;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const texture=(size,draw,repeat)=>{const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat);t.anisotropy=8;return t;};
 function flecks(c,size,count,alpha){for(let i=0;i<count;i++){c.fillStyle=random()<.5?`rgba(241,224,199,${alpha})`:`rgba(44,35,30,${alpha})`;c.fillRect(random()*size,random()*size,1+random()*2,1+random()*1.4);}}
 // A 7.68 x 4.8 m tile: 2,048 individual bricks, versus the old 128-brick tile.
 // No contrasting checkerboard palette; variation lives within the clay as well.
 const masonry=texture(2048,(c,size)=>{
  c.fillStyle='#948679';c.fillRect(0,0,size,size);
  for(let row=0;row<64;row++)for(let col=-1;col<32;col++){
   const x=col*64+(row%2)*32,y=row*32,t=random(),hue=8+random()*5;
   c.fillStyle=`hsl(${hue} 29% ${32+t*6}%)`;c.fillRect(x+1.2,y+1.3,61.6,29.4);
   for(let wash=0;wash<5;wash++){
    const bx=x+3+random()*38,by=y+3+random()*20;
    c.fillStyle=wash%2?'rgba(211,171,143,.10)':'rgba(51,40,39,.10)';
    c.beginPath();c.ellipse(bx,by,5+random()*14,1+random()*3,random()*.2,0,Math.PI*2);c.fill();
   }
   c.fillStyle='#dac4a213';c.fillRect(x+2,y+2,60,.7);
   if(random()<.22){c.fillStyle='#c8af8c70';c.fillRect(x+random()*60,y+1,1+random()*2,1);}
  }
  flecks(c,size,110000,.06);
 },[1/7.68,1/4.8]);
 const size=1024,data=new Uint8Array(size*size*4);
 const height=(x,y)=>{x=(x+size)%size;y=(y+size)%size;const row=Math.floor(y/16),xx=(x-(row%2)*16+size)%32,yy=y%16;return Math.min(1,Math.max(0,(Math.min(xx,32-xx,yy,16-yy)-.55)/1.1));};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const nx=(height(x-1,y)-height(x+1,y))*.6,ny=(height(x,y+1)-height(x,y-1))*.6,l=Math.hypot(nx,ny,1),i=(y*size+x)*4;
  data[i]=128+127*nx/l;data[i+1]=128+127*ny/l;data[i+2]=128+127/l;data[i+3]=255;
 }
 const normal=new THREE.DataTexture(data,size,size);normal.flipY=true;normal.wrapS=normal.wrapT=THREE.RepeatWrapping;normal.repeat.copy(masonry.repeat);normal.minFilter=THREE.LinearMipmapLinearFilter;normal.magFilter=THREE.LinearFilter;normal.generateMipmaps=true;normal.needsUpdate=true;
 const stone=texture(512,(c,s)=>{c.fillStyle='#c5c0ad';c.fillRect(0,0,s,s);flecks(c,s,24000,.04);},[.28,.28]);
 const concrete=texture(1024,(c,s)=>{
  c.fillStyle='#b8b6a8';c.fillRect(0,0,s,s);
  for(let i=0;i<100;i++){const x=random()*s,y=random()*s,r=15+random()*100,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,i%2?'#766d5a0c':'#e8e1c310');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
  flecks(c,s,65000,.07);
 },[.18,.18]);
 const mulch=texture(512,(c,s)=>{c.fillStyle='#554c3b';c.fillRect(0,0,s,s);for(let i=0;i<4200;i++){c.save();c.translate(random()*s,random()*s);c.rotate(random()*6.28);c.fillStyle=['#655944','#756047','#494434','#60513e'][i%4];c.fillRect(0,0,1+random()*8,1+random()*2);c.restore();}},[.7,.7]);
 // Broad nonperiodic washes are evaluated in unwrapped metre coordinates.
 // They do not shift mortar joints or require extra geometry/draw calls.
 function patina(material,kind){
  material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec2 vSurfaceMetres;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvSurfaceMetres = uv;');
   shader.fragmentShader=`varying vec2 vSurfaceMetres;
    float surfaceHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float surfaceNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(surfaceHash(i),surfaceHash(i+vec2(1,0)),f.x),mix(surfaceHash(i+vec2(0,1)),surfaceHash(i+vec2(1)),f.x),f.y);}
   `+shader.fragmentShader;
   const effect=kind==='brick'?`float wash=surfaceNoise(vSurfaceMetres*vec2(.21,.27));float streak=surfaceNoise(vSurfaceMetres*vec2(2.2,.22));diffuseColor.rgb *= .91 + wash*.13 + streak*.035;`
    :kind==='stone'?`float rain=surfaceNoise(vSurfaceMetres*vec2(3.,.28));diffuseColor.rgb *= .94+rain*.08;`
    :`float wear=surfaceNoise(vSurfaceMetres*.38);diffuseColor.rgb *= .94+wear*.09;`;
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+effect);
  };
  material.customProgramCacheKey=()=>`scott-patina-${kind}-1`;return material;
 }
 return new Map([
  ['@scottMasonry',patina(new THREE.MeshStandardMaterial({map:masonry,normalMap:normal,normalScale:new THREE.Vector2(.32,.32),roughness:.93,vertexColors:true,envMapIntensity:.2}),'brick')],
  ['@scottStone',patina(new THREE.MeshStandardMaterial({map:stone,roughness:.92}),'stone')],
  ['@scottConcrete',patina(new THREE.MeshStandardMaterial({map:concrete,roughness:.98}),'ground')],
  ['@scottConcreteWarm',patina(new THREE.MeshStandardMaterial({map:concrete,color:'#f8f7f2',roughness:.98}),'ground')],
  ['@scottMulch',new THREE.MeshStandardMaterial({map:mulch,roughness:1})]
 ]);
}
