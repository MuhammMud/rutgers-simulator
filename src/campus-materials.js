import * as THREE from 'three';

// Original painted surfaces for the College Avenue studies. These are authored
// materials, not scanned Rutgers surfaces. Scott's separate material set stays
// untouched. Physical texture scale does not depend on each model's UV layout.
export function campusMaterials(){
 let state=29187;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const texture=(size,metres,draw,color=true)=>{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;draw(canvas.getContext('2d'),size);
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/metres[0],1/metres[1]);t.anisotropy=8;return t;
 };
 const flecks=(c,s,count,alpha)=>{for(let i=0;i<count;i++){c.fillStyle=random()<.5?`rgba(235,222,194,${alpha})`:`rgba(37,35,30,${alpha})`;c.fillRect(random()*s,random()*s,.6+random()*2,.4+random()*1.5);}};
 function brick(warm=false,brown=false){return texture(2048,[7.68,4.8],(c,s)=>{
   c.fillStyle=brown?'#928b7e':warm?'#a19888':'#9e9382';c.fillRect(0,0,s,s);
  for(let r=0;r<64;r++)for(let k=-1;k<32;k++){
   const x=k*64+(r%2)*32,y=r*32,light=warm?35:31;
   c.fillStyle=`hsl(${brown?25+random()*6:warm?16+random()*5:9+random()*6} ${brown?15:warm?29:26}% ${(brown?29:light)+random()*5}%)`;c.fillRect(x+1.3,y+1.1,61.4,29.8);
   for(let n=0;n<4;n++){c.fillStyle=n%2?'#d5ac8b10':'#302c2a12';c.beginPath();c.ellipse(x+5+random()*50,y+5+random()*20,4+random()*13,1+random()*3,random()*.15,0,Math.PI*2);c.fill();}
   c.fillStyle='#e9d3b316';c.fillRect(x+2,y+2,60,.7);c.fillStyle='#302b2918';c.fillRect(x+2,y+29.8,60,.7);
   // Fine worn mortar edges remain secondary to the intact brick surface.
   for(let edge=0;edge<3;edge++){c.fillStyle='#c3b59a30';c.fillRect(x+3+random()*56,y+(edge%2?29:1),.8+random()*2.4,.5+random()*.8);}
  }flecks(c,s,100000,.045);
 });}
 const brickRelief=texture(1024,[7.68,4.8],(c,s)=>{
  c.fillStyle='#656565';c.fillRect(0,0,s,s);
  for(let r=0;r<64;r++)for(let k=-1;k<32;k++){
   const x=k*32+(r%2)*16,y=r*16;c.fillStyle='#a5a5a5';c.fillRect(x+.45,y+.45,31.1,15.1);c.fillStyle='#c8c8c8';c.fillRect(x+.85,y+.8,30.3,14.4);
  }
 },false);
 const whitewash=texture(1024,[7.68,4.8],(c,s)=>{
  c.fillStyle='#c8c6b8';c.fillRect(0,0,s,s);
  for(let row=0;row<64;row++)for(let col=-1;col<32;col++){
   const x=col*32+(row%2)*16,y=row*16;c.fillStyle=`hsl(${45+random()*5} 18% ${84+random()*4}%)`;c.fillRect(x+.55,y+.55,30.9,14.9);
   if(random()<.12){c.fillStyle='#a4866e18';c.fillRect(x+2+random()*20,y+2+random()*10,2+random()*6,.6+random()*2);}
  }flecks(c,s,24000,.025);
 });
 const brownstone=texture(2048,[6.4,3.6],(c,s)=>{
  c.fillStyle='#776958';c.fillRect(0,0,s,s);
  for(let r=0;r<12;r++)for(let x=-(r%2)*120;x<s;){
   const w=190+random()*120,h=s/12,y=r*h;
   c.fillStyle=`hsl(${28+random()*4} 19% ${39+random()*3.5}%)`;c.fillRect(x+1.4,y+1.7,w-2.8,h-3.4);
   for(let n=0;n<9;n++){c.fillStyle=n%2?'#b6a58a10':'#3a342c0d';c.beginPath();c.ellipse(x+random()*w,y+random()*h,15+random()*70,1+random()*5,random()*.08,0,Math.PI*2);c.fill();}
   x+=w;
  }flecks(c,s,125000,.045);
 });
 const limestone=texture(1024,[5,5],(c,s)=>{c.fillStyle='#c7c0ac';c.fillRect(0,0,s,s);for(let i=0;i<80;i++){const x=random()*s,y=random()*s,r=30+random()*120,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,i%2?'#e5dcc616':'#81776112');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}for(let i=0;i<70;i++){c.strokeStyle='#9b927b0c';c.lineWidth=.4+random();const y=random()*s;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(s*.3,y+4,s*.7,y-3,s,y+random()*5);c.stroke();}flecks(c,s,55000,.045);});
 const mineralRelief=texture(512,[5,5],(c,s)=>{c.fillStyle='#aaaaaa';c.fillRect(0,0,s,s);for(let i=0;i<12000;i++){c.fillStyle=i%5?'#a2a2a2':'#818181';c.fillRect(random()*s,random()*s,.5+random()*1.5,.5+random());}},false);
 const redstone=texture(1024,[6.4,6],(c,s)=>{
  c.fillStyle='#9b7b6c';c.fillRect(0,0,s,s);
  for(let row=0;row<12;row++)for(let x=-(row%2)*60;x<s;){
   const w=102+random()*48,y=row*s/12;
   c.fillStyle=`hsl(${13+random()*5} ${25+random()*3}% ${55+random()*4}%)`;c.fillRect(x+1,y+1.1,w-2,s/12-2.2);
   for(let n=0;n<6;n++){c.fillStyle=n%2?'#ead0b510':'#684f4211';c.beginPath();c.ellipse(x+random()*w,y+random()*s/12,8+random()*25,.8+random()*2,0,0,Math.PI*2);c.fill();}
   x+=w;
  }flecks(c,s,42000,.04);
 });
 // A low-contrast reflection field spans whole facades, not individual panes.
 // The sky/interior split and soft vegetation forms supply depth without
 // pretending to be a photographed or geometrically exact reflected scene.
 const glazing=texture(1024,[64,24],(c,s)=>{
  const g=c.createLinearGradient(0,0,0,s);g.addColorStop(0,'#c2d0d3');g.addColorStop(.25,'#a7bac0');g.addColorStop(.58,'#819ba1');g.addColorStop(.83,'#627d83');g.addColorStop(1,'#516a72');c.fillStyle=g;c.fillRect(0,0,s,s);
  for(let i=0;i<24;i++){
   const x=i/24*s+(random()-.5)*25,y=s*(.66+random()*.17),rx=25+random()*40,ry=25+random()*65;
   const wash=c.createRadialGradient(x,y,0,x,y,rx);wash.addColorStop(0,'#263f402a');wash.addColorStop(1,'#263f4000');c.fillStyle=wash;c.save();c.translate(x,y);c.scale(1,ry/rx);c.fillRect(-rx,-rx,rx*2,rx*2);c.restore();
  }
  for(const x of [.13,.42,.74,.91]){const shine=c.createLinearGradient(s*x-24,0,s*x+24,0);shine.addColorStop(0,'#e2e6d400');shine.addColorStop(.45,'#e2e6d423');shine.addColorStop(1,'#e2e6d400');c.fillStyle=shine;c.fillRect(s*x-24,0,48,s);}
 });
 const slate=texture(1024,[3.6,3.6],(c,s)=>{c.fillStyle='#465254';c.fillRect(0,0,s,s);for(let r=0;r<12;r++)for(let k=-1;k<12;k++){
  const w=s/12,h=s/12,x=k*w+(r%2)*w*.5,y=r*h,v=31+random()*4;
  c.fillStyle=`hsl(${191+random()*7} 9% ${v}%)`;c.fillRect(x+.8,y+1,w-1.6,h-2);
  c.fillStyle='#b9c0b610';c.fillRect(x+1,y+1,w-2,1.5);c.fillStyle='#17272d15';c.fillRect(x+1,y+h-3,w-2,2);
  c.strokeStyle='#a6b3af12';c.lineWidth=.7;c.beginPath();c.moveTo(x+8,y+3);c.lineTo(x+8+random()*14,y+h-5);c.stroke();
 }flecks(c,s,48000,.055);});
 // Original shallow slate relief: staggered laps are aligned to each roof slope.
 const slateRelief=texture(512,[3.6,3.6],(c,s)=>{c.fillStyle='#737373';c.fillRect(0,0,s,s);const cell=s/12;for(let row=0;row<12;row++)for(let col=-1;col<12;col++){const x=col*cell+(row%2)*cell*.5,y=row*cell;c.fillStyle='#929292';c.fillRect(x+.5,y+.7,cell-1,cell-1.4);c.fillStyle='#aaaaaa';c.fillRect(x+1,y+1,cell-2,1.1);c.fillStyle='#686868';c.fillRect(x+.5,y+cell-1.3,cell-1,.8);}},false);
 const mulch=texture(512,[2.1,2.1],(c,s)=>{c.fillStyle='#554d3d';c.fillRect(0,0,s,s);for(let i=0;i<3900;i++){c.save();c.translate(random()*s,random()*s);c.rotate(random()*Math.PI);c.fillStyle=['#655943','#72624a','#484434','#5c513e'][i%4];c.fillRect(0,0,1+random()*7,.7+random()*1.5);c.restore();}});
 const wood=texture(512,[2.6,.65],(c,s)=>{c.fillStyle='#927859';c.fillRect(0,0,s,s);for(let i=0;i<650;i++){c.strokeStyle=i%2?'#e1c69c1a':'#392c2019';c.lineWidth=.5+random()*2;c.beginPath();const y=random()*s;c.moveTo(0,y);c.bezierCurveTo(s*.3,y-3,s*.7,y+3,s,y+random()*3);c.stroke();}for(let i=0;i<4;i++){const x=random()*s,y=random()*s;for(let ring=1;ring<5;ring++){c.strokeStyle='#59493418';c.lineWidth=.6;c.beginPath();c.ellipse(x,y,ring*5,ring*1.7,0,0,Math.PI*2);c.stroke();}}flecks(c,s,10000,.035);});
 const copper=texture(512,[3.5,3.5],(c,s)=>{c.fillStyle='#876e59';c.fillRect(0,0,s,s);for(let i=0;i<100;i++){const x=random()*s,y=random()*s,r=15+random()*90,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,i%3?'#577d702f':'#bb8d6430');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);}flecks(c,s,14000,.035);});
 // One shared painted sky/ground reflection, an atmospheric approximation
 // rather than a claimed photographic panorama or per-window render target.
 const skyCanvas=document.createElement('canvas');skyCanvas.width=512;skyCanvas.height=256;
 const sky=skyCanvas.getContext('2d'),gradient=sky.createLinearGradient(0,0,0,256);
 for(const [stop,color]of [[0,'#a4bfc5'],[.42,'#ced7cd'],[.5,'#c8c9af'],[.57,'#718068'],[1,'#5f6a52']])gradient.addColorStop(stop,color);
 sky.fillStyle=gradient;sky.fillRect(0,0,512,256);
 const reflection=new THREE.CanvasTexture(skyCanvas);reflection.colorSpace=THREE.SRGBColorSpace;reflection.mapping=THREE.EquirectangularReflectionMapping;
 // Shared world-space projection supplies coherent metre-sized courses even on
 // short facade jogs and boxes. Slow washes avoid obvious texture tile repeats.
 function finish(material,kind){
  material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec2 vCampusMetres;\nvarying float vCampusHeight;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    vec3 campusWorld=(modelMatrix*vec4(position,1.)).xyz;
    vCampusHeight=campusWorld.y;
    vec3 campusNormal=normalize(mat3(modelMatrix)*normal);
    vec3 campusTangent=normalize(vec3(campusNormal.z,0.,-campusNormal.x)+vec3(.00001,0.,0.));
    ${kind==='slate'?`vec3 campusSlope=normalize(cross(campusNormal,campusTangent));
    vCampusMetres=vec2(dot(campusWorld,campusTangent),dot(campusWorld,campusSlope));`:`vCampusMetres=abs(campusNormal.y)>.55?campusWorld.xz:vec2(dot(campusWorld,campusTangent),campusWorld.y);`}
    #ifdef USE_MAP
     vMapUv=(mapTransform*vec3(vCampusMetres,1.)).xy;
    #endif
    #ifdef USE_BUMPMAP
     vBumpMapUv=(bumpMapTransform*vec3(vCampusMetres,1.)).xy;
    #endif`);
   shader.fragmentShader=`varying vec2 vCampusMetres;
    varying float vCampusHeight;
    float campusHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float campusNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(campusHash(i),campusHash(i+vec2(1.,0.)),f.x),mix(campusHash(i+vec2(0.,1.)),campusHash(i+vec2(1.)),f.x),f.y);}
   `+shader.fragmentShader;
   const effect=kind==='glass'?'float shade=campusNoise(vCampusMetres*vec2(.19,.11));diffuseColor.rgb*=.94+shade*.12;':
    kind==='whitewash'?'float wash=campusNoise(vCampusMetres*vec2(.11,.25));diffuseColor.rgb*=.965+wash*.055;':
    `float wash=campusNoise(vCampusMetres*vec2(.10,.16));float streak=campusNoise(vCampusMetres*vec2(1.6,.12));
     diffuseColor.rgb*=vec3(.92+wash*.14,.935+wash*.11,.95+wash*.085)+streak*.018;
     float lowerWall=(1.-smoothstep(.15,1.45,vCampusHeight))*(.025+streak*.025);diffuseColor.rgb*=1.-lowerWall;`;
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+effect);
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+${kind==='glass'?'.025':'.055'}*(campusNoise(vCampusMetres*.43)-.5),.08,1.);`);
  };material.customProgramCacheKey=()=>`college-surface-${kind}-3`;return material;
 }
 function material(map,{roughness=.91,bumpMap=null,bumpScale=.02,kind='stone'}={}){return finish(new THREE.MeshStandardMaterial({map,roughness,bumpMap,bumpScale,envMapIntensity:.27}),kind);}
 return new Map([
  ['@campusBrick',material(brick(),{bumpMap:brickRelief,bumpScale:.018,kind:'brick'})],
  ['@campusBrickWarm',material(brick(true),{bumpMap:brickRelief,bumpScale:.018,kind:'brick'})],
  ['@campusWhitewashedBrick',material(whitewash,{bumpMap:brickRelief,bumpScale:.011,kind:'whitewash'})],
  ['@campusBrownstone',material(brownstone,{bumpMap:mineralRelief,bumpScale:.013})],['@campusLimestone',material(limestone,{bumpMap:mineralRelief,bumpScale:.009})],
  ['@campusRedstone',material(redstone,{roughness:.93,kind:'redstone'})],
  ['@campusSlate',material(slate,{roughness:.83,bumpMap:slateRelief,bumpScale:.003,kind:'slate'})],
  ['@campusGlass',finish(new THREE.MeshStandardMaterial({map:glazing,color:'#edf0ec',roughness:.17,metalness:.19,envMap:reflection,envMapIntensity:.85}),'glass')],
  ['@campusCopper',finish(new THREE.MeshStandardMaterial({map:copper,roughness:.53,metalness:.48,envMapIntensity:.45}),'copper')],
  ['@campusMetal',new THREE.MeshStandardMaterial({color:'#78857c',roughness:.47,metalness:.42})],
  ['@campusMulch',material(mulch,{roughness:1,kind:'ground'})],
  ['@campusWood',material(wood,{roughness:.85,kind:'wood'})],
  ['@campusIron',new THREE.MeshStandardMaterial({color:'#364940',roughness:.73,metalness:.25})],
  // Student Center's official entrance photo shows restrained brown masonry.
  // Added last so existing seeded material textures keep their prior appearance.
  ['@studentCenterBrick',material(brick(false,true),{bumpMap:brickRelief,bumpScale:.014,kind:'brick'})],
  ['@studentCenterGlass',finish(new THREE.MeshStandardMaterial({map:glazing,color:'#7d9795',roughness:.24,metalness:.12,envMap:reflection,envMapIntensity:.42}),'glass')]
 ]);
}
