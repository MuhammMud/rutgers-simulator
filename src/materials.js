import * as THREE from 'three';
import {scottMaterials} from './scott-materials.js';
import {campusMaterials} from './campus-materials.js';
// Original metre-scaled surfaces with subtle relief. No third-party texture assets.
let seed=78;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
function surface(draw,rx=1,ry=1){const c=document.createElement('canvas');c.width=c.height=1024;draw(c.getContext('2d'),1024);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t;}
function grain(c,n=40000,amount=.06){for(let i=0;i<n;i++){c.fillStyle=random()>.5?`rgba(255,250,230,${amount})`:`rgba(25,30,24,${amount})`;c.fillRect(random()*1024,random()*1024,1+random()*3,1+random()*2);}}
function brick(base){return surface(c=>{c.fillStyle='#a99d84';c.fillRect(0,0,1024,1024);for(let r=0;r<16;r++)for(let k=-1;k<9;k++){const x=k*128+(r%2)*64,y=r*64;c.fillStyle=base[Math.floor(random()*base.length)];c.fillRect(x+2,y+2,124,60);c.fillStyle='#ffffff12';c.fillRect(x+3,y+3,122,2);c.fillStyle='#1d21172b';c.fillRect(x+2,y+60,124,2);}grain(c);},.5,1.5);}
// College Avenue turf uses world-scale color instead of a repeating bitmap/bump
// tile. This extends the reviewed Mall surface across the mapped campus lawns.
function finishPilotGrass(material){
 const tone=new THREE.Color('#899b70').toArray().map(v=>v.toFixed(6)).join(',');
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 vPilotGrassPosition;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPilotGrassPosition=(modelMatrix*vec4(position,1.)).xz;');
  shader.fragmentShader=`varying vec2 vPilotGrassPosition;
   float turfHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
   float turfNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(turfHash(i),turfHash(i+vec2(1.,0.)),f.x),mix(turfHash(i+vec2(0.,1.)),turfHash(i+vec2(1.,1.)),f.x),f.y);}
   float pilotTurfMask(vec2 p){return 1.;}
  `+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec2 turf=vPilotGrassPosition;
   float broadTurf=turfNoise(turf*.075+vec2(turfNoise(turf*.033)*2.));
   float midTurf=turfNoise(turf*.41+vec2(broadTurf*1.7));
   float turfDetailFade=1.-smoothstep(.3,1.2,length(fwidth(turf*15.)));
   float fineTurf=(turfNoise(turf*15.)-.5)*turfDetailFade;
   float turfMicroHeight=(turfNoise(turf*9.)*.009+turfNoise(turf*3.)*.009)*turfDetailFade;
   vec3 turfColor=vec3(${tone})*(.87+broadTurf*.23+(midTurf-.5)*.10+fineTurf*.12);
   diffuseColor.rgb=mix(diffuseColor.rgb,turfColor,pilotTurfMask(turf));
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nvec3 turfNormal=perturbNormalArb(-vViewPosition,nonPerturbedNormal,vec2(dFdx(turfMicroHeight),dFdy(turfMicroHeight)),faceDirection);normal=normalize(mix(normal,turfNormal,pilotTurfMask(vPilotGrassPosition)));');
 };
 material.customProgramCacheKey=()=>'college-world-turf-3';
}

export function createMaterials(){
 const cache=new Map();
 // Preserve the original first-load PRNG sequence without painting preceding
 // textures. Affine LCG exponentiation skips N draws in O(log N) operations.
 function advance(state,count){
  let mul=1664525,plus=1013904223,accMul=1,accPlus=0;
  while(count>0){if(count%2){accMul=Math.imul(accMul,mul)>>>0;accPlus=(Math.imul(accPlus,mul)+plus)>>>0;}plus=Math.imul(mul+1,plus)>>>0;mul=Math.imul(mul,mul)>>>0;count=Math.floor(count/2);}
  return (Math.imul(accMul,state)+accPlus)>>>0;
 }
 let textureSeed=78;
 function lazy(drawCount,factory){
  const start=textureSeed;textureSeed=advance(textureSeed,drawCount);let result;
  return ()=>{if(result)return result;const prior=seed;seed=start;try{return result=factory();}finally{seed=prior;}};
 }
 const brickScott=lazy(200160,()=>brick(['#8b604b','#885c47','#986d55','#825845','#92634c']));
 const brickHistoric=lazy(200160,()=>brick(['#83554b','#8b5e50','#996b59','#865b4d']));
 const terra=lazy(90064,()=>surface(c=>{c.fillStyle='#a27560';c.fillRect(0,0,1024,1024);for(let r=0;r<16;r++)for(let k=0;k<4;k++){c.fillStyle=['#b88369','#b57d63','#a87360','#c48b6a'][Math.floor(random()*4)];c.fillRect(k*256+1,r*64+1,254,62);}grain(c,18000,.035);},.5,.7));
 const panel=lazy(125024,()=>surface(c=>{c.fillStyle='#aaa493';c.fillRect(0,0,1024,1024);for(let r=0;r<12;r++)for(let k=0;k<2;k++){c.fillStyle=['#cac3b0','#c5bda9','#c7bfac'][Math.floor(random()*3)];c.fillRect(k*512+1,r*85.33+1,510,83.33);}grain(c,25000,.03);},.35,.65));
 const glass=lazy(0,()=>surface(c=>{const g=c.createLinearGradient(0,0,0,1024);g.addColorStop(0,'#879fa6');g.addColorStop(.48,'#536f79');g.addColorStop(1,'#405c65');c.fillStyle=g;c.fillRect(0,0,1024,1024);c.fillStyle='#ddd6bf18';c.fillRect(20,0,140,1024);c.fillRect(890,0,100,1024);}));
 const grass=lazy(200840,()=>surface(c=>{c.fillStyle='#82936a';c.fillRect(0,0,1024,1024);for(let i=0;i<280;i++){const x=random()*1024,y=random()*1024,r=20+random()*150,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,i%2?'#b1b67b24':'#4f704f20');g.addColorStop(1,'#82936a00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}grain(c,40000,.045);},.045,.045));
 const paving=lazy(300000,()=>surface(c=>{c.fillStyle='#a29e8f';c.fillRect(0,0,1024,1024);for(let y=0;y<1024;y+=256)for(let x=0;x<1024;x+=512){c.fillStyle=['#c9c4b5','#c0bcac','#c8c3b3'][(x/512+y/256)%3];c.fillRect(x+2,y+2,508,252);}grain(c,60000,.06);},.3,.3));
 // Yard-specific narrow plank paving, interpreted from the Unilock reference.
 // World UVs keep a roughly .75m x .18m module without per-paver geometry.
 const yardPaving=lazy(120120,()=>surface(c=>{c.fillStyle='#858a84';c.fillRect(0,0,1024,1024);const colors=['#c1c2b5','#d1cfc0','#a8afa6','#bbc0b5','#939d96'];for(let r=0;r<20;r++)for(let k=-1;k<5;k++){const x=k*256+(r%4)*64,y=r*51.2;c.fillStyle=colors[Math.floor(random()*colors.length)];c.fillRect(x+1.1,y+1.1,253.8,49);c.fillStyle='#ffffff18';c.fillRect(x+2,y+2,252,1);}grain(c,24000,.025);},1/3,1/3.6));
 const yardBoardwalk=lazy(70000,()=>surface(c=>{c.fillStyle='#6a6253';c.fillRect(0,0,1024,1024);for(let r=0;r<16;r++){const y=r*64;c.fillStyle=['#a49174','#aa987d','#9d8b70','#b09d80'][r%4];c.fillRect(0,y+1,1024,62);for(let j=0;j<7;j++){c.strokeStyle='#514b3b10';c.beginPath();c.moveTo(0,y+5+j*8);c.lineTo(1024,y+7+j*8);c.stroke();}}grain(c,14000,.025);},1/3,1/2.4));
 const asphalt=lazy(400000,()=>surface(c=>{c.fillStyle='#646a64';c.fillRect(0,0,1024,1024);grain(c,80000,.15);},.4,.4));
 const bark=lazy(1300,()=>surface(c=>{c.fillStyle='#6a6354';c.fillRect(0,0,1024,1024);for(let i=0;i<260;i++){const x=random()*1024,y=random()*1024;c.strokeStyle=i%2?'#403e3430':'#a6997338';c.lineWidth=1+random()*7;c.beginPath();c.moveTo(x,y);c.lineTo(x+random()*15,y+40+random()*180);c.stroke();}},2,1));
 // Original small slate courses: restrained colour variation and softened edges.
 const slate=lazy(250160,()=>surface(c=>{c.fillStyle='#4b5354';c.fillRect(0,0,1024,1024);for(let r=0;r<16;r++)for(let k=-1;k<9;k++){const x=k*128+(r%2)*64,y=r*64;const shade=Math.floor(78+random()*9);c.fillStyle=`rgb(${shade},${shade+7},${shade+9})`;c.fillRect(x+1,y+1,126,62);c.fillStyle='#c1cbc51c';c.fillRect(x+2,y+2,124,1);c.fillStyle='#202e3020';c.fillRect(x+1,y+61,126,2);}grain(c,50000,.04);},.35,.35));
 let pilot,campus;
 const pilotKeys=new Set(['@scottMasonry','@scottStone','@scottConcrete','@scottConcreteWarm','@scottMulch']);
 const campusKeys=new Set(['@campusBrick','@campusBrickWarm','@campusWhitewashedBrick','@campusBrownstone','@campusLimestone','@campusRedstone','@campusSlate','@campusGlass','@campusCopper','@campusMetal','@campusMulch','@campusWood','@campusIron','@studentCenterBrick','@studentCenterGlass']);
 const walkMaterials=new Map();
 const walkColors=['#c3bdab','#c7c1ae','#bcb8a6','#cbc4b1'];
 for(let i=0;i<4;i++)walkMaterials.set('@mallWalk'+i,new THREE.MeshStandardMaterial({color:walkColors[i],roughness:.93}));
 for(const [key,color]of [['Edge','#aba38e'],['Pad','#a4a894'],['Blue0','#aeb4a6'],['Blue1','#b8baaa']])walkMaterials.set('@mallWalk'+key,new THREE.MeshStandardMaterial({color,roughness:.94}));
 const textures={'@brickScott':brickScott,'@brickHistoric':brickHistoric,'@terra':terra,'@panel':panel,'@glass':glass,'@grass':grass,'@paving':paving,'@yardPaving':yardPaving,'@yardBoardwalk':yardBoardwalk,'@asphalt':asphalt,'@bark':bark,'@slate':slate};
 return function mat(key){if(pilotKeys.has(key))return (pilot??=scottMaterials()).get(key);if(campusKeys.has(key))return (campus??=campusMaterials()).get(key);if(walkMaterials.has(key))return walkMaterials.get(key);if(!cache.has(key)){
  if(key==='@scottGlass'){cache.set(key,new THREE.MeshStandardMaterial({color:'#899b99',roughness:.13,metalness:.58,envMapIntensity:1.15}));return cache.get(key);}
  if(key==='@scottMetal'){cache.set(key,new THREE.MeshStandardMaterial({color:'#c6c6b4',roughness:.37,metalness:.55}));return cache.get(key);}

  const texture=textures[key]?.(),isGlass=key==='@glass',relief=texture&&!isGlass?texture.clone():null;if(relief){relief.colorSpace=THREE.NoColorSpace;relief.needsUpdate=true;}
  const material=new THREE.MeshStandardMaterial({color:texture?'#ffffff':key,map:texture||null,bumpMap:relief,bumpScale:key==='@scottMasonry'?.025:key.startsWith('@brick')?.035:key==='@bark'?.06:.012,roughness:isGlass?.2:.87,metalness:isGlass?.12:0,envMapIntensity:isGlass?.55:.25});if(key==='@grass')finishPilotGrass(material);cache.set(key,material);
 }return cache.get(key);};
}
