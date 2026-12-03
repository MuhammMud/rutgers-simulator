// Source routes are unchanged. Thresholds, ramp and gate dimensions are original
// photo-informed interpretations (2020–2026), not an elevation/access survey.
import * as THREE from 'three';
import {planWinants} from './winants-landmark.js';
import {clipZimmerliSourcePath as clipSourceStrip} from './zimmerli-terrace.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
function centered(e,u){const o=e.point(u),a=e.point(u+1),b=e.point(u,1),tx=a[0]-o[0],tz=a[1]-o[1],nx=b[0]-o[0],nz=b[1]-o[1];return{at:(u,d)=>[o[0]+tx*u+nx*d,o[1]+tz*u+nz*d],local:(x,z)=>[(x-o[0])*tx+(z-o[1])*tz,(x-o[0])*nx+(z-o[1])*nz],angle:Math.atan2(nx,nz)};}
export function planWinantsApproach({ways,terrain}){
 const raw=terrain.heightAt,b=ways.find(w=>w.id===251382394),surfaces=[],paths=[],entries=[],rails=[],zones=[],plantings=[],benches=[],clipFrames=[];
 if(!b)return{heightAt:raw,surfaces,paths,entries,rails,zones,plantings,benches,exclude:()=>false,landscapeExclude:()=>false,pathRenderOverrides:new Map(),modeledPathIds:new Set(),stats:{surfaces:0}};
 const model=planWinants(b),floor=terrain.baseHeightForBuilding(b)+model.floor;
 function rect(f,id,u0,u1,d0,d1,height,material='@campusLimestone',cut=.13){const h=typeof height==='function'?height:()=>height,s={...f,id,kind:'winants-'+id,u0,u1,d0,d1,height:h,material,cut};s.vertices=[[u0,d0],[u1,d0],[u1,d1],[u0,d1]].map(([u,d])=>{const q=f.at(u,d);return[q[0],h(u,d),q[1]];});surfaces.push(s);return s;}
 function tiled(f,id,u0,u1,d0,d1,h,material='@paving'){const nx=Math.ceil((u1-u0)/.6),ny=Math.ceil((d1-d0)/.4),ss=[];for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)ss.push(rect(f,id+'-'+i+'-'+j,u0+(u1-u0)*i/nx,u0+(u1-u0)*(i+1)/nx,d0+(d1-d0)*j/ny,d0+(d1-d0)*(j+1)/ny,h,material));return ss;}
 function entry(id,f,{width,door=.08,landing=.3,count=0,rise=.156,run=.36,apron=4}){
  const bottom=floor-count*rise,end=landing+count*run,ss=[];
  ss.push(rect(f,id+'-landing',-width/2,width/2,door,landing,floor,'@campusLimestone',count?.42:.13));
  for(let i=0;i<count;i++)ss.push(rect(f,id+'-tread-'+i,-width/2,width/2,landing+i*run,landing+(i+1)*run,floor-i*rise,'@campusLimestone',.42));
  const grade=(u,d)=>bottom+(raw(...f.at(u,end+apron))+.065-bottom)*ease((d-end)/apron);
  tiled(f,id+'-apron',-width/2,width/2,end,end+apron,grade);
  zones.push({...f,id,width,d0:door,d1:end+apron,shoulder:id==='west'?6:4,height:(u,d)=>d<=end?floor-.065-count*rise*ease((d-door)/(end-door)):grade(u,d)-.065});
  entries.push({...f,id,top:floor,bottom,width,door,landing,count,rise,run,end,apron});
  paths.push({id:'winants-'+id,tags:{highway:'footway',source:'Photo-informed local approach, dimensions interpreted'},points:[f.at(0,end+apron),f.at(0,end),f.at(0,landing),f.at(0,door+.5)]});
  clipFrames.push({local:f.local,surfaces:ss});return entries.at(-1);
 }
 const front=centered(model.front,model.front.length/2),depth=Math.hypot(...model.entries.front.point.map((v,i)=>v-model.entries.front.porchFront[i]));
 const main=entry('main',front,{width:model.front.length-.35,door:-depth+.08,landing:.22,count:5,apron:3.2});
 // Two modest handrails visible in2024 closeup. Centre entrance remains clear.
 for(const u of[-1.65,1.65])rails.push({id:'main-stair',a:front.at(u,.12),b:front.at(u,main.end+.2),ha:floor,hb:main.bottom});
 for(const side of model.sidePorches){const e=model.entries[side.name],f=centered(e.edge,e.u),count=side.name==='north'?4:5,rise=side.name==='north'?.16:.18,ep=entry(side.name,f,{width:side.width,landing:side.depth,count,rise,apron:side.name==='south'?4.5:3.5});for(const u of[-side.width/2+.05,side.width/2-.05])rails.push({id:side.name+'-rail',a:f.at(u,.1),b:f.at(u,ep.end+.1),ha:floor,hb:ep.bottom});}
 const west=model.entries.west;entry('west',centered(west.edge,west.u),{width:2.3,landing:.55,apron:7.8});
 // The return ramp hugs the main wall on the NORTH side of the projection.
 // It joins the open portico at its existing common floor, not a separate pad.
 const ramp=centered(model.front,0),run=10.2,rampBottom=raw(...ramp.at(-run,0))+.07,rampHeight=u=>floor+(rampBottom-floor)*ease(-u/run);
 const rampSurfaces=tiled(ramp,'north-return-ramp',-run,.24,-1.7,-.4,(u)=>rampHeight(Math.min(0,u)));
 const rampApron=(u,d)=>rampBottom+(raw(...ramp.at(-run-3.5,d))+.07-rampBottom)*ease((-run-u)/3.5);
 tiled(ramp,'ramp-mouth',-run-3.5,-run,-1.7,-.4,rampApron);
 for(const d of[-1.75,-.35])for(let i=0;i<11;i++){const a=-run+(run+.24)*i/11,b=-run+(run+.24)*(i+1)/11;rails.push({id:'return-ramp-rail',a:ramp.at(a,d),b:ramp.at(b,d),ha:rampHeight(Math.min(0,a)),hb:rampHeight(Math.min(0,b))});}
 paths.push({id:'winants-return-ramp',tags:{highway:'footway',source:'Rutgers2013 ramp and2024/2026 endpoints; interpreted run'},points:[ramp.at(-run-3.5,-1.05),ramp.at(-run,-1.05),...Array.from({length:11},(_,i)=>ramp.at(-run+run*i/10,-1.05)),ramp.at(.24,-1.05),front.at(0,-1.05)]});
 clipFrames.push({local:ramp.local,surfaces:rampSurfaces});
 // Keep the entrance axis open, with sparse shrubs close to walls. Coordinates
 // are photo-informed placements, not an inventory. Mature canopy framing is
 // delegated to the world's existing tree renderer through these anchors.
 for(const [u,d]of[[-10,3.8],[12,4.1],[-11,13],[13,16]])plantings.push({kind:'tree',point:front.at(u,d),scale:u<0?1.35:1.2,source:'May2026 mature open lawn canopy; placement interpreted'});
 for(const [u,d]of[[-9,.8],[-8,.8],[8,.9],[9,.9]])plantings.push({kind:'shrub',point:front.at(u,d),scale:.7,source:'Low foundation shrubs visible2024/2026'});
 for(const u of[-10.1,10.7])benches.push({point:front.at(u,7.1),angle:front.angle,source:'May2026 lawn-side benches; exact placement interpreted'});
 const gatePath=ways.find(w=>w.id===320418403),a=gatePath?.points[0],c=gatePath?.points[1];let gate=null;
 if(a&&c){const len=Math.hypot(c[0]-a[0],c[1]-a[1]),nx=(c[0]-a[0])/len,nz=(c[1]-a[1])/len,center=[a[0]+nx*3.3,a[1]+nz*3.3],tx=nz,tz=-nx;
  gate={center,at:(u,d)=>[center[0]+tx*u+nx*d,center[1]+tz*u+nz*d],local:(x,z)=>[(x-center[0])*tx+(z-center[1])*tz,(x-center[0])*nx+(z-center[1])*nz],angle:Math.atan2(nx,nz),base:raw(...center),opening:3.8,sourcePath:320418403,estimated:true};
  for(const u of[-6.2,-4.8,-3.3,3.3,4.8,6.2])plantings.push({kind:'shrub',point:gate.at(u,-1.1),scale:.65,source:'Rutgers2020/2022 gateway low hedges; interpreted spacing'});
 }
 const cells=new Map(),cellSize=8,key=(x,z)=>`${x},${z}`;for(const s of surfaces){const xs=s.vertices.map(v=>v[0]),zs=s.vertices.map(v=>v[2]);for(let x=Math.floor((Math.min(...xs)-1)/cellSize);x<=Math.floor((Math.max(...xs)+1)/cellSize);x++)for(let z=Math.floor((Math.min(...zs)-1)/cellSize);z<=Math.floor((Math.max(...zs)+1)/cellSize);z++){const k=key(x,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(s);}}const nearby=(x,z)=>cells.get(key(Math.floor(x/cellSize),Math.floor(z/cellSize)))||[];
 const heightAt=(x,z)=>{let h=raw(x,z),weight=0,delta=0;for(const f of zones){const[u,d]=f.local(x,z);if(d<f.d0||d>f.d1)continue;const w=(1-ease((Math.abs(u)-f.width/2)/f.shoulder))*ease((d-f.d0)/1.2);if(w>weight){weight=w;delta=(f.height(u,d)-h)*w;}}h+=delta;for(const s of nearby(x,z)){const[u,d]=s.local(x,z),gap=Math.hypot(Math.max(s.u0-u,0,u-s.u1),Math.max(s.d0-d,0,d-s.d1)),target=s.height(clamp(u,s.u0,s.u1),clamp(d,s.d0,s.d1))-s.cut;h=Math.min(h,h+(target-h)*(1-ease(gap/.85)));}return h;};
 const exclude=(x,z,r=0)=>surfaces.some(s=>{const[u,d]=s.local(x,z);return u>=s.u0-r&&u<=s.u1+r&&d>=s.d0-r&&d<=s.d1+r;})||(gate&&Math.abs(gate.local(x,z)[0])<8+r&&Math.abs(gate.local(x,z)[1])<2.8+r);
 const landscapeExclude=(x,z,r=0)=>{const[u,d]=front.local(x,z);return exclude(x,z,r)||(Math.abs(u)<8+r&&d>0&&d<19+r);};
 const pathRenderOverrides=new Map();for(const way of ways){if(!['footway','path','steps'].includes(way.tags?.highway)||!way.points)continue;let parts=[way.points],changed=false;for(const f of clipFrames){const next=[];for(const p of parts){const clipped=clipSourceStrip(p,f.surfaces,f.local,2.4);next.push(...clipped.segments);changed||=clipped.changed;}parts=next;}if(changed)pathRenderOverrides.set(way.id,parts);}
 return{heightAt,surfaces,paths,entries,rails,zones,plantings,benches,gate,floor,entryAnchor:model.entryAnchor,exclude,landscapeExclude,pathRenderOverrides,modeledPathIds:new Set(),stats:{surfaces:surfaces.length,entrances:entries.length,gate:!!gate,accuracy:'Exact mapped building/routes; local steps/ramp and Class1882 gate geometry photo-interpreted, not surveyed. Gate placement on mapped path320418403 is estimated.'}};
}
export function addWinantsApproach(plan,{add,box,sign,circles=[]}){
 function beam(a,b,radius,key='@campusMetal'){const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),dir=bv.clone().sub(av),g=new THREE.CylinderGeometry(radius,radius,dir.length(),6);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize()));g.translate(...av.add(bv).multiplyScalar(.5).toArray());add(g,key);}
 function collision(a,b,r=.04,kind='winants-guard'){const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.2);for(let i=0;i<=n;i++)circles.push({x:a[0]+(b[0]-a[0])*i/n,z:a[1]+(b[1]-a[1])*i/n,r,kind});}
 for(const s of plan.surfaces){const data=[],uv=[];for(const ids of[[0,1,2],[0,2,3]]){let[a,b,c]=ids.map(i=>s.vertices[i]);if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];for(const p of[a,b,c]){data.push(...p);uv.push(p[0],p[2]);}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(data,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,s.material);}
 for(const e of plan.entries.filter(e=>e.count)){for(let i=0;i<e.count;i++){const q=e.at(0,e.landing+(i+.5)*e.run),top=e.top-i*e.rise,h=top-e.bottom+.12;box(q[0],top-h/2-.013,q[1],e.width,h-.026,e.run+.008,'@campusBrownstone',e.angle);}const q=e.at(0,(e.door+e.landing)/2),h=e.top-e.bottom+.12;box(q[0],e.top-h/2-.013,q[1],e.width,h-.026,e.landing-e.door,'@campusBrownstone',e.angle);}
 for(const r of plan.rails){collision(r.a,r.b);const len=Math.hypot(r.b[0]-r.a[0],r.b[1]-r.a[1]),n=Math.ceil(len/1.2);for(let i=0;i<=n;i++){const t=i/n,x=r.a[0]+(r.b[0]-r.a[0])*t,z=r.a[1]+(r.b[1]-r.a[1])*t,h=r.ha+(r.hb-r.ha)*t;box(x,h+.45,z,.048,.9,.048,'#aaa59a');}beam([r.a[0],r.ha+.9,r.a[1]],[r.b[0],r.hb+.9,r.b[1]],.027,'#aaa59a');}
 for(const b of plan.benches){const y=plan.heightAt(...b.point),nx=Math.sin(b.angle),nz=Math.cos(b.angle),tx=nz,tz=-nx,at=(u,d)=>[b.point[0]+u*tx+d*nx,b.point[1]+u*tz+d*nz];for(let i=0;i<5;i++){const q=at(0,-.24+i*.12);box(q[0],y+.48,q[1],1.9,.055,.08,'@campusMetal',b.angle);}for(let i=0;i<4;i++){const q=at(0,.27);box(q[0],y+.7+i*.1,q[1],1.9,.05,.04,'@campusMetal',b.angle);}for(const u of[-.65,.65]){const q=at(u,0);box(q[0],y+.25,q[1],.06,.5,.52,'@campusMetal',b.angle);}circles.push({x:b.point[0],z:b.point[1],r:1,kind:'winants-bench'});}
 const gate=plan.gate;if(gate){const at=gate.at,y=gate.base,iron='@campusMetal',brick='@campusBrickWarm',stone='@campusBrownstone';
  const gb=(u,d,cy,w,h,depth,key)=>{const q=at(u,d);box(q[0],y+cy,q[1],w,h,depth,key,gate.angle);};
  const line=(a,b,r=.026,key=iron)=>{const p=at(a[0],a[2]),q=at(b[0],b[2]);beam([p[0],y+a[1],p[1]],[q[0],y+b[1],q[1]],r,key);};
  // Main brownstone quoins frame a generous permanently open pedestrian gate.
  for(const u of[-2.35,2.35]){gb(u,0,1.65,.9,3.3,.85,brick);for(let k=0;k<7;k++)for(const du of[-.36,.36])gb(u+du,0,.23+k*.45,.20,.42,.93,stone);gb(u,0,3.36,1.13,.18,1.1,stone);gb(u,0,3.52,.95,.14,.95,stone);collision(at(u,-.42),at(u,.42),.46,'1882-pier');}
  // The left curved screen contains an actual iron-filled Roman arch. The
  // opposite wing is deliberately solid with a roundel/plaque, as photographed.
  for(const side of[-1,1]){const ua=side*2.8,ub=side*6.8,steps=20;for(let i=0;i<steps;i++){const t=(i+.5)/steps,u=ua+(ub-ua)*t,d=.8*Math.sin(t*Math.PI/2),w=Math.abs(ub-ua)/steps+.025,opening=side>0&&Math.abs(u-4.65)<.85;if(!opening){gb(u,d,1.15,w,2.3,.42,brick);collision(at(u,d-.2),at(u,d+.2),w*.52,'1882-screen');}else{const dx=Math.abs(u-4.65),archBottom=1.35+Math.sqrt(Math.max(0,.85*.85-dx*dx)),h=2.3-archBottom;if(h>0)gb(u,d,archBottom+h/2,w,h,.42,brick);for(let k=0;k<2;k++)gb(u+(k-.5)*.23,d,1.0,.023,2,.04,iron);collision(at(u,d),at(u,d+.02),.11,'1882-grille');}gb(u,d,2.38,w+.05,.16,.52,stone);}
   gb(side*7,.82,1.32,.66,2.64,.66,stone);gb(side*7,.82,2.73,.82,.16,.82,stone);
  }
  // Flat rectangular 1882 scroll arch; no Rutgers University curved crest.
  for(const h of[3.7,4.25])line([-2.35,h,0],[2.35,h,0],.035);for(const u of[-2.35,2.35])line([u,3.5,0],[u,4.25,0],.035);
  for(const u of[-1.7,-1.15,1.15,1.7]){const q=at(u,0),g=new THREE.TorusGeometry(.23,.025,5,18);g.rotateY(gate.angle);g.translate(q[0],y+3.97,q[1]);add(g,iron);}
  const name=at(0,-.04);sign?.('1882',name[0],y+3.95,name[1],1.45,gate.angle+Math.PI,null,'Georgia','#a9a17b');
  for(let i=0;i<9;i++){const a=Math.PI*i/8;line([Math.cos(a)*.28,4.33+Math.sin(a)*.1,0],[Math.cos(a)*.67,4.33+Math.sin(a)*.5,0],.018);}
  // Open leaves project toward the street along the edges; continuous collision follows
  // their visible bars without making an invisible wall across the opening.
  for(const u of[-1.86,1.86]){for(const h of[.2,1.55,2.0])line([u,h,-.2],[u,h,-1.7],.025);for(let d=-1.7;d<=-.2;d+=.19)line([u,.2,d],[u,2,d],.018);collision(at(u,-.2),at(u,-1.7),.04,'1882-open-leaf');}
  for(let i=0;i<18;i++){const a=Math.PI*i/18,b=Math.PI*(i+1)/18;line([-4.7+Math.cos(a)*.88,1.35+Math.sin(a)*.88,.43],[-4.7+Math.cos(b)*.88,1.35+Math.sin(b)*.88,.43],.10,brick);}
  for(const u of[-5.58,-3.82])gb(u,.43,.72,.18,1.35,.12,brick);
  const marker=at(4.9,-1.65);box(marker[0],y+1.0,marker[1],.08,2.0,.08,iron);box(marker[0],y+2.1,marker[1],1.0,1.1,.07,iron,gate.angle);sign?.('WINANTS HALL',marker[0],y+2.24,marker[1],.92,gate.angle+Math.PI,null,'Georgia','#d4cfbc');
  const med=at(-4.7,.67),g=new THREE.CylinderGeometry(.47,.47,.06,24);g.rotateX(Math.PI/2);g.rotateY(gate.angle);g.translate(med[0],y+1.63,med[1]);add(g,stone);gb(-4.7,.42,.72,1.1,.65,.08,'#70675a');
 }
 return plan.stats;
}
