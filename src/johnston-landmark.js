// Exact OSM main-hall outline; original photo-informed architecture. May2026
// front +2013 Rutgers roof/rear references; dimensions are authored estimates.
import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';
import {roofFacetGeometry} from './college-landmarks.js';
import {clipZimmerliSourcePath} from './zimmerli-terrace.js';
const clean=p=>Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1):p.slice();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
function clip(p,fn){const out=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],va=fn(a),vb=fn(b);if(va>=-1e-8)out.push(a);if((va>=0)!==(vb>=0)){const t=va/(va-vb);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}}return out;}
const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0];},0))/2;
function localFrame(e){const o=e.point(0),a=e.point(1),b=e.point(0,1);return{at:e.point,angle:e.normal,local:(x,z)=>[(x-o[0])*(a[0]-o[0])+(z-o[1])*(a[1]-o[1]),(x-o[0])*(b[0]-o[0])+(z-o[1])*(b[1]-o[1])]};}
export function planJohnston(b){
 if(b.id!==251381214)return null;const points=clean(b.points),edge=createLandmarks({}).edge,front=edge(points,6),somerset=edge(points,12),f=localFrame(front),floor=.9,eave=8.0;
 const roofParts=[clip(points,q=>-f.local(...q)[0]),clip(points,q=>f.local(...q)[0])],facets=[],parts=[];
 // Independent straight mansard pitches enclose a flat center. Clipped plane
 // cells cover the source outline exactly, including its stepped returns.
 for(const poly of roofParts){const coords=poly.map(q=>f.local(...q)),us=coords.map(q=>q[0]),ds=coords.map(q=>q[1]),u0=Math.min(...us),u1=Math.max(...us),d0=Math.min(...ds),d1=Math.max(...ds),rise=3.25,planes=[()=>rise,q=>(f.local(...q)[0]-u0)*1.35,q=>(u1-f.local(...q)[0])*1.35,q=>(f.local(...q)[1]-d0)*1.35,q=>(d1-f.local(...q)[1])*1.35],height=q=>eave+Math.min(...planes.map(fn=>fn(q)));
  for(let i=0;i<planes.length;i++){let cell=poly;for(let j=0;j<planes.length;j++)if(i!==j)cell=clip(cell,q=>planes[j](q)-planes[i](q));if(cell.length>2&&area(cell)>.0001)facets.push({kind:'slope',points:cell.map(q=>[q[0],eave+planes[i](q),q[1]])});}parts.push({points:poly,height});
 }
 const tower=[front.point(0,-5.7),front.point(0),front.point(front.length),front.point(front.length,-5.7)],southTower=points.slice(11,15);
 const entries=[{key:'college',edge:front,u:front.length/2,width:2.75,threshold:floor,count:6},{key:'somerset',edge:somerset,u:somerset.length/2,width:2.5,threshold:floor,count:6}];
 return{points,front,somerset,floor,eave,facets,parts,tower,southTower,entries,entryAnchor:front.point(front.length/2,3.3),groundFootprints:[points],heights:{eave,roof:11.25,tower:13.1,towerRoof:17.0,somersetTower:9.7,somersetRoof:13.0},accuracy:'Preserved source251381214 only; facade/roof/threshold estimates from dated references. Separate626767981 unresolved, not remodeled.'};
}
export function buildJohnston(b,api){
 const p=planJohnston(b);if(!p)return false;const{add,polygon,box,sign}=api,{edge}=createLandmarks(api),cream='#e6dfc8',wood='#725746',glass='@campusGlass',stone='@campusBrownstone',slate='@campusSlate',dark='#343b34';b.groundFootprints=p.groundFootprints;
 const face=(e,u,y,coords,key,out=.1)=>{const s=new THREE.Shape(coords.map(q=>new THREE.Vector2(...q))),g=new THREE.ShapeGeometry(s),q=e.point(u,out);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,key);};
 const wall=points=>{const values=[],uv=[];for(const ids of [[0,1,2],[0,2,3],[2,1,0],[3,2,0]])for(const i of ids){values.push(...points[i]);uv.push(points[i][0],points[i][1]);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(values,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;};
 const beam=(e,u,y,a,c,w=.12,out=.2)=>{const g=new THREE.BoxGeometry(Math.hypot(c[0]-a[0],c[1]-a[1]),w,.15),q=e.point(u,out);g.rotateZ(Math.atan2(c[1]-a[1],c[0]-a[0]));g.translate((a[0]+c[0])/2,(a[1]+c[1])/2,0);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,wood);};
 function sash(e,u,y,w=1.0,h=1.95){e.block(u,y,w+.15,h+.15,.11,wood,.12);e.block(u,y,w,h,.07,glass,.2);for(const du of[-.25,0,.25])e.block(u+du*w,y,.026,h,.06,wood,.25);for(const dy of[-.25,0,.25])e.block(u,y+dy*h,w,.035,.06,wood,.26);e.block(u,y-h/2-.12,w+.28,.16,.3,wood,.16);e.block(u,y+h/2+.1,w+.29,.16,.18,wood,.13);}
 function hip(poly,base,rise,inset){const cx=poly.reduce((s,q)=>s+q[0],0)/poly.length,cz=poly.reduce((s,q)=>s+q[1],0)/poly.length,inner=poly.map(q=>[q[0]+(cx-q[0])*inset,q[1]+(cz-q[1])*inset]);for(let i=0;i<poly.length;i++){const j=(i+1)%poly.length;add(roofFacetGeometry({kind:'slope',points:[[poly[i][0],base,poly[i][1]],[poly[j][0],base,poly[j][1]],[inner[j][0],base+rise,inner[j][1]],[inner[i][0],base+rise,inner[i][1]]]}),slate);}polygon(inner,base+rise,.07,'#777b70');}
 function dormer(e,u,base,w=1.5,h=2.9,out=.2){const roofBase=base+1.65,peak=base+h,depth=2.0;face(e,u,base,[[-w/2,0],[w/2,0],[w/2,1.65],[0,h],[-w/2,1.65]],cream,out);e.block(u,base+.83,w,1.66,depth,cream,out-depth/2);for(const side of[-1,1]){const a=e.point(u+side*(w/2+.18),out+.15),c=e.point(u,out+.15),d=e.point(u,out-depth);add(roofFacetGeometry({kind:'slope',points:[[a[0],roofBase,a[1]],[c[0],peak,c[1]],[d[0],peak,d[1]],[e.point(u+side*(w/2+.18),out-depth)[0],roofBase,e.point(u+side*(w/2+.18),out-depth)[1]]]}),slate);beam(e,u,base,[side*(w/2+.15),1.55],[0,h+.1],.17,out+.24);beam(e,u,base,[side*w*.36,1.84],[0,2.35],.10,out+.27);}sash({...e,point:(v,d=0)=>e.point(v,d+out-.12),block(v,y,ww,hh,dd,col,off=.08){e.block(v,y,ww,hh,dd,col,off+out-.12);}},u,base+.83,w*.60,1.45);}
 polygon(p.points,-3,3.15,stone);polygon(p.points,.12,p.eave-.12,cream);for(const f of p.facets)add(roofFacetGeometry(f),slate);
 // Close every boundary under the exact same mansard field.
 for(const part of p.parts)for(let i=0;i<part.points.length;i++){const a=part.points[i],c=part.points[(i+1)%part.points.length],n=Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/.8);for(let k=0;k<n;k++){const x=[a[0]+(c[0]-a[0])*k/n,a[1]+(c[1]-a[1])*k/n],z=[a[0]+(c[0]-a[0])*(k+1)/n,a[1]+(c[1]-a[1])*(k+1)/n],h0=part.height(x),h1=part.height(z);const [mu,md]=localFrame(p.front).local((x[0]+z[0])/2,(x[1]+z[1])/2),onTower=(mu>=-.05&&mu<=p.front.length+.05&&md>=-5.75)||(mu>=14.45&&md>=-11.5&&md<=-6.45);if(!onTower&&Math.max(h0,h1)>p.eave+.01)add(wall([[x[0],p.eave,x[1]],[z[0],p.eave,z[1]],[z[0],h1,z[1]],[x[0],h0,x[1]]]),slate);}}
 polygon(p.tower,p.eave,p.heights.tower-p.eave,cream);polygon(p.southTower,p.eave,p.heights.somersetTower-p.eave,cream);hip(p.tower,13.1,3.9,.64);hip(p.southTower,9.7,3.3,.65);
 for(let i=0;i<p.points.length;i++){const e=edge(p.points,i);if(e.length<2)continue;const towerFace=[5,6].includes(i),southFace=[11,12,13].includes(i),top=towerFace?13.1:southFace?9.7:p.eave;e.block(e.length/2,top-.15,e.length+.12,.22,.45,wood,.17);e.block(e.length/2,top+.02,e.length+.34,.12,.65,wood,.22);if([6,12].includes(i))continue;const count=Math.max(1,Math.round(e.length/3.4));for(let k=0;k<count;k++)for(const y of[2.35,5.9])sash(e,(k+.5)*e.length/count,y,1.02,2.05);if(towerFace)for(let k=0;k<count;k++)sash(e,(k+.5)*e.length/count,10.5,1.0,2.15);}
 const f=edge(p.points,6),m=f.length/2;for(const y of[6.0,10.4])for(const du of[-.9,.9])sash(f,m+du,y,1.17,2.25);dormer(f,m,13.0,2.05,3.6,.25);
 // Four College Avenue dormers: two per wing, matched to mapped setbacks.
 for(const [idx,width]of[[4,1.25],[9,1.6]]){const e=edge(p.points,idx);for(const u of[e.length*.26,e.length*.74])dormer(e,u,8.25,width,2.95,.22);}
 const se=edge(p.points,12);sash(se,se.length/2,6.25,1.2,2.15);dormer(se,se.length/2,9.65,1.8,3.05,.2);
 // Restrained rear details from2013; omit unverified modern equipment.
 for(const idx of[0,15]){const e=edge(p.points,idx);for(const u of[e.length*.25,e.length*.74])dormer(e,u,8.25,1.3,2.6,.1);}
 for(const entry of p.entries){const e=edge(p.points,entry.key==='college'?6:12),u=entry.u;e.block(u,p.floor+1.35,1.65,2.7,.13,dark,.18);for(const side of[-1,1]){e.block(u+side*.4,p.floor+1.74,.57,1.43,.06,glass,.27);e.block(u+side*.4,p.floor+.46,.6,.68,.07,wood,.27);e.block(u+side*.1,p.floor+1.1,.04,.25,.09,'#b3aa84',.32);}e.block(u,p.floor+1.35,.055,2.7,.1,wood,.31);const y=p.floor+2.85,w=2.8,h=1.25,depth=1.12;face(e,u,y,[[-w/2,0],[w/2,0],[0,h]],cream,.16);for(const side of[-1,1]){const a=e.point(u+side*w/2,depth),c=e.point(u,depth),d=e.point(u,-.12),back=e.point(u+side*w/2,-.12);add(roofFacetGeometry({kind:'slope',points:[[a[0],y,a[1]],[c[0],y+h,c[1]],[d[0],y+h,d[1]],[back[0],y,back[1]]]}),slate);beam(e,u,y,[side*w/2,0],[0,h],.17,depth+.06);beam(e,u,y,[side*1.12,-.65],[side*.75,.02],.13,.34);}const q=e.point(u+1.16,.2);sign?.('Alexander\nJohnston Hall',q[0],p.floor+2.22,q[1],.65,e.normal,null,'Georgia','#534d40');}
 for(const u of[3,11]){const q=f.point(u,-13.2);box(q[0],11.5,q[1],.65,2.3,.85,'@campusBrickWarm',f.normal);box(q[0],12.7,q[1],.85,.18,1.05,stone,f.normal);}
 return p;
}
export function planJohnstonApproach({ways,terrain}){
 const b=ways.find(x=>x.id===251381214),raw=terrain.heightAt,surfaces=[],paths=[],entries=[],pathRenderOverrides=new Map();if(!b)return{heightAt:raw,surfaces,paths,entries,pathRenderOverrides,exclude:()=>false,modeledPathIds:new Set(),stats:{entrances:0}};
 const model=planJohnston(b),floor=terrain.baseHeightForBuilding(b)+model.floor;
 for(const entry of model.entries){const e=entry.edge,f=localFrame(e),u=entry.u,w=entry.width,landing=.7,run=.34,end=landing+entry.count*run,bottom=floor-.9;
  const surface=(id,d0,d1,h,kind)=>{const height=typeof h==='function'?h:()=>h,s={...f,id:'johnston-'+entry.key+'-'+id,kind,u0:u-w/2,u1:u+w/2,d0,d1,height};s.vertices=[[s.u0,d0],[s.u1,d0],[s.u1,d1],[s.u0,d1]].map(([a,d])=>{const q=f.at(a,d);return[q[0],height(a,d),q[1]];});surfaces.push(s);};
  surface('landing',.04,landing,floor,'johnston-landing');for(let i=0;i<entry.count;i++)surface('step-'+i,landing+i*run,landing+(i+1)*run,floor-i*.15,'johnston-step');
  const apron=2.4;for(let i=0;i<6;i++)surface('apron-'+i,end+i*apron/6,end+(i+1)*apron/6,(a,d)=>bottom+(raw(...f.at(a,end+apron))+.055-bottom)*ease((d-end)/apron),'johnston-apron');
  entries.push({...entry,...f,floor,bottom,landing,run,end,apron});paths.push({id:'johnston-'+entry.key,tags:{highway:'footway',source:'Photo-informed local six-tread approach; dimensions estimated'},points:[f.at(u,end+apron),f.at(u,end),f.at(u,.48)]});
 }
 const heightAt=(x,z)=>{let h=raw(x,z);for(const s of surfaces){const[u,d]=s.local(x,z),gap=Math.hypot(Math.max(s.u0-u,0,u-s.u1),Math.max(s.d0-d,0,d-s.d1));if(gap>1)continue;const target=s.height(clamp(u,s.u0,s.u1),clamp(d,s.d0,s.d1))-(s.kind==='johnston-apron'?.19:.42);h=Math.min(h,h+(target-h)*(1-ease(gap)));}return h;};
 const exclude=(x,z,r=0)=>surfaces.some(s=>{const[u,d]=s.local(x,z);return u>=s.u0-r&&u<=s.u1+r&&d>=s.d0-r&&d<=s.d1+r;});
 for(const way of ways){if(!['footway','path','steps'].includes(way.tags?.highway)||!way.points)continue;let parts=[way.points],changed=false;for(const entry of entries){const ss=surfaces.filter(s=>s.id.startsWith('johnston-'+entry.key));const next=[];for(const p of parts){const c=clipZimmerliSourcePath(p,ss,entry.local,2.4);next.push(...c.segments);changed||=c.changed;}parts=next;}if(changed)pathRenderOverrides.set(way.id,parts);}
 return{heightAt,surfaces,paths,entries,pathRenderOverrides,exclude,modeledPathIds:new Set(),stats:{entrances:2,surfaces:surfaces.length,accuracy:'Source unchanged, local photo-supported six-tread steps and authored gentle aprons; not a measured elevation survey.'}};
}
export function addJohnstonApproach(plan,{add,box,circles=[]}){
 for(const s of plan.surfaces){add(roofFacetGeometry({kind:'slope',points:s.vertices}),'@campusBrownstone');if(s.kind!=='johnston-apron'){const u=(s.u0+s.u1)/2,d=(s.d0+s.d1)/2,q=s.at(u,d),top=s.height(u,d),entry=plan.entries.find(e=>s.id.startsWith('johnston-'+e.key)),base=Math.min(entry.bottom-.2,plan.heightAt(...q)-.1),h=top-base;box(q[0],top-h/2-.013,q[1],s.u1-s.u0,h-.026,s.d1-s.d0+.008,'@campusBrownstone',s.angle);}}
 for(const e of plan.entries)for(const side of[-1,1]){const u=e.u+side*(e.width/2+.08),pts=[.08,e.landing,e.end];for(let k=1;k<pts.length;k++){const da=pts[k-1],db=pts[k],h=d=>d<=e.landing?e.floor:e.floor-.9*(d-e.landing)/(e.end-e.landing),a=e.at(u,da),b=e.at(u,db),v=new THREE.Vector3(b[0]-a[0],h(db)-h(da),b[1]-a[1]),g=new THREE.CylinderGeometry(.024,.024,v.length(),6);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.clone().normalize()));g.translate((a[0]+b[0])/2,(h(da)+h(db))/2+.9,(a[1]+b[1])/2);add(g,'@campusMetal');const samples=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.2);for(let j=0;j<=samples;j++){const q=e.at(u,da+(db-da)*j/samples);circles.push({x:q[0],z:q[1],r:.04,kind:'johnston-continuous-rail'});}for(let i=0;i<=2;i++){const d=da+(db-da)*i/2,q=e.at(u,d);box(q[0],h(d)+.45,q[1],.04,.9,.04,'@campusMetal');circles.push({x:q[0],z:q[1],r:.05,kind:'johnston-rail'});}}
  const q=e.at(u,.38);box(q[0],e.floor-.14,q[1],.28,1.1,.7,'@campusBrickWarm',e.angle);box(q[0],e.floor+.43,q[1],.36,.12,.8,'@campusBrownstone',e.angle);
 }
 return plan.stats;
}
