// Somerset companion landmarks: exact preserved OSM footprints; original,
// photo-informed exterior geometry. Heights and thresholds are estimates.
import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';
import {roofFacetGeometry} from './college-landmarks.js';
export const SOMERSET_CONTEXT_IDS=[412246183,412246182,442698063];
const clean=p=>Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1):p.slice();
const edgePlan=createLandmarks({}).edge;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=v=>{const t=clamp(v,0,1);return t*t*(3-2*t);};
function cut(p,fn,positive=true){const out=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],va=fn(a),vb=fn(b),ia=positive?va>=-1e-8:va<=1e-8,ib=positive?vb>=-1e-8:vb<=1e-8;if(ia)out.push(a);if(ia!==ib){const t=va/(va-vb);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}}return out;}
const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0];},0))/2;
export function planSomersetBuilding(b){
 if(!SOMERSET_CONTEXT_IDS.includes(b.id))return null;
 const kind=b.id===412246183?'church':b.id===412246182?'rectory':'catholic-center',points=clean(b.points);
 // Church front source0–1–2 is collinear; combine the two edges only for
 // facade coordinates, retaining the complete source outline underneath.
 const facade=kind==='church'?[points[0],...points.slice(2)]:points,front=edgePlan(facade,0),o=front.point(0),t=front.point(1),n=front.point(0,1);
 const local=q=>[(q[0]-o[0])*(t[0]-o[0])+(q[1]-o[1])*(t[1]-o[1]),(q[0]-o[0])*(n[0]-o[0])+(q[1]-o[1])*(n[1]-o[1])];
 const width=front.length,depth=-Math.min(...points.map(q=>local(q)[1])),eave=kind==='church'?13.3:kind==='rectory'?9.1:7.15,rise=kind==='church'?7.1:kind==='rectory'?3:4.3,rearStart=kind==='church'?38:kind==='rectory'?16:15;
 const main=cut(points,q=>local(q)[1]+rearStart),rear=cut(points,q=>local(q)[1]+rearStart,false),facets=[];
 const roofBreaks=kind==='catholic-center'?[width*.25,width*.5,width*.75]:[width/2];
 const roofHeight=q=>{const[u]=local(q);if(kind==='catholic-center'){const center=u<width*.5?width*.25:width*.75,r=u<width*.5?3.2:4.6;return eave+r*Math.max(0,1-Math.abs(u-center)/(width*.25));}return eave+rise*Math.max(0,1-Math.abs(u-width/2)/(width/2));};
 for(let i=0;i<=roofBreaks.length;i++){let pp=main;if(i)pp=cut(pp,q=>local(q)[0]-roofBreaks[i-1]);if(i<roofBreaks.length)pp=cut(pp,q=>local(q)[0]-roofBreaks[i],false);if(pp.length>=3&&area(pp)>.001)facets.push({name:'main-'+i,kind:'slope',points:pp.map(q=>[q[0],roofHeight(q),q[1]])});}
 const rearEave=kind==='church'?8.1:kind==='rectory'?5.1:4.8,rearTop=kind==='church'?11.2:rearEave+.3;
 if(rear.length>=3){const rs=rear.map(local),u0=Math.min(...rs.map(q=>q[0])),u1=Math.max(...rs.map(q=>q[0])),d0=Math.min(...rs.map(q=>q[1])),d1=-rearStart,center=front.point((u0+u1)/2,(d0+d1)/2);
  // Low rear roofs on the mapped returns. The church uses a fully covered
  // hipped rear mass; house rear additions remain low and nearly flat.
  if(kind==='church'){const rr=rearTop-rearEave,planes=[q=>(local(q)[0]-u0)*rr/((u1-u0)/2),q=>(u1-local(q)[0])*rr/((u1-u0)/2),q=>(local(q)[1]-d0)*rr/((d1-d0)/2),q=>(d1-local(q)[1])*rr/((d1-d0)/2)];for(let i=0;i<4;i++){let pp=rear;for(let j=0;j<4;j++)if(j!==i)pp=cut(pp,q=>planes[j](q)-planes[i](q));if(pp.length>=3&&area(pp)>.001)facets.push({name:'rear-hip-'+i,kind:'slope',points:pp.map(q=>[q[0],rearEave+planes[i](q),q[1]])});}}
  else facets.push({name:'rear-low-roof',kind:'slope',points:rear.map(q=>[q[0],rearTop,q[1]])});
 }
 const entries=kind==='church'?[{key:'left',u:width*.16,width:2.45,threshold:1.08},{key:'main',u:width*.5,width:4.45,threshold:1.08},{key:'right',u:width*.84,width:2.45,threshold:1.08}]:kind==='rectory'?[{key:'rectory',u:width*.40,width:2.9,threshold:.9}]:[];
 return{kind,points,front,local,width,depth,eave,rise,main,rear,rearStart,rearEave,rearTop,facets,roofHeight,roofBreaks,entries,anchor:front.point(width/2,3.4),top:kind==='church'?30:kind==='rectory'?13.1:13.1,accuracy:'OSM XY unchanged; facade, roofs and metre heights are photo-informed authored estimates. Church2026; rectory/convent detail2014.'};
}
export function buildSomersetContext(b,api){
 const p=planSomersetBuilding(b);if(!p)return false;const{box,polygon,add,circles=[]}=api,{edge}=createLandmarks(api),f=edge(p.kind==='church'?[p.points[0],...p.points.slice(2)]:p.points,0),stone='@campusBrownstone',slate='@campusSlate',cream='#dfd9c0',dark='#33403e',wood='#78604c',glass='@campusGlass';
 function face(e,u,y,coords,mat,offset=.14){const s=new THREE.Shape(coords.map(q=>new THREE.Vector2(...q))),g=new THREE.ShapeGeometry(s),q=e.point(u,offset);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,mat);}
 // Vertical walls need explicit triangles; the shared roof helper projects XZ.
 function wall(points,material){for(let i=1;i<points.length-1;i++){const a=new THREE.Vector3(...points[0]),b=new THREE.Vector3(...points[i]),c=new THREE.Vector3(...points[i+1]);if(new THREE.Vector3().crossVectors(b.clone().sub(a),c.clone().sub(a)).lengthSq()<1e-12)continue;const g=roofFacetGeometry({kind:'gable',points:[points[0],points[i],points[i+1]]});g.userData.somersetRoofClosure=true;add(g,material);}}
 function pointed(e,u,base,w,h,mat=glass,offset=.16){face(e,u,base,[[-w/2,0],[w/2,0],[w/2,h-w*.57],[w*.30,h-w*.18],[0,h],[-w*.30,h-w*.18],[-w/2,h-w*.57]],mat,offset);}
 function beam(e,u,y,a,c,w,mat,offset=.23){const g=new THREE.BoxGeometry(Math.hypot(c[0]-a[0],c[1]-a[1]),w,.11),q=e.point(u,offset);g.rotateZ(Math.atan2(c[1]-a[1],c[0]-a[0]));g.translate((a[0]+c[0])/2,(a[1]+c[1])/2,0);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,mat);}
 function lancet(e,u,base,w,h,offset=0){pointed(e,u,base-.12,w+.36,h+.3,stone,.16+offset);pointed(e,u,base,w,h,dark,.25+offset);pointed(e,u,base+.12,w-.2,h-.2,glass,.28+offset);e.block(u,base+(h-w*.6)/2,.075,h-w*.6,.08,wood,.32+offset);for(let j=1;j<4;j++)e.block(u,base+j*(h-w*.6)/4,w-.12,.06,.08,wood,.32+offset);for(const side of[-1,1])beam(e,u,base+h-w*.62,[side*w*.4,0],[0,w*.5],.06,wood,.32+offset);e.block(u,base-.15,w+.52,.2,.43,stone,.16+offset);}
 function sash(e,u,y,w=1.15,h=1.9){e.block(u,y,w+.2,h+.2,.10,cream,.12);e.block(u,y,w,h,.08,glass,.2);for(const xx of[-.25,0,.25])e.block(u+xx*w,y,.035,h,.05,cream,.26);for(const yy of[-.25,0,.25])e.block(u,y+yy*h,w,.04,.05,cream,.26);e.block(u,y-h/2-.1,w+.3,.14,.25,cream,.17);}
 polygon(p.points,-5,5.14,stone);polygon(p.main,.05,p.eave-.05,p.kind==='rectory'?'#dbd9c6':stone);if(p.rear.length>2)polygon(p.rear,.05,(p.kind==='church'?p.rearEave:p.rearTop)-.05,p.kind==='rectory'?'#9c8174':stone);
 for(const facet of p.facets)add(roofFacetGeometry(facet),slate);
 // Concave rear returns intersect the hip above its lowest eave; close those
 // exposed edges to the same roof plane instead of leaving a floating cap.
 if(p.kind==='church')for(const facet of p.facets.filter(f=>f.name.startsWith('rear-')))for(let i=0;i<facet.points.length;i++){
  const a=facet.points[i],c=facet.points[(i+1)%facet.points.length];if(Math.max(a[1],c[1])<p.rearEave+.005)continue;
  const onBoundary=p.rear.some((v,j)=>{const w=p.rear[(j+1)%p.rear.length],dx=w[0]-v[0],dz=w[1]-v[1],len=Math.hypot(dx,dz),on=q=>Math.abs((q[0]-v[0])*dz-(q[2]-v[1])*dx)<len*1e-5&&(q[0]-v[0])*dx+(q[2]-v[1])*dz>=-1e-5&&(q[0]-w[0])*dx+(q[2]-w[1])*dz<=1e-5;return on(a)&&on(c);});
  if(onBoundary)wall([[a[0],p.rearEave,a[2]],[c[0],p.rearEave,c[2]],c,a],stone);
 }

 // Close gable and roof-change risers using the same piecewise roof planes.
 for(const ring of[p.main,p.rear])for(let i=0;i<ring.length;i++){const e=edge(ring,i),isMain=ring===p.main,base=isMain?p.eave:p.rearEave;if(!isMain)continue;const a=p.local(e.point(0)),c=p.local(e.point(e.length)),cuts=[0,e.length];for(const ridge of p.roofBreaks)if((a[0]-ridge)*(c[0]-ridge)<0)cuts.push(e.length*(ridge-a[0])/(c[0]-a[0]));cuts.sort((a,b)=>a-b);for(let j=1;j<cuts.length;j++){const l=cuts[j-1],r=cuts[j],h0=p.roofHeight(e.point(l)),h1=p.roofHeight(e.point(r));if(Math.max(h0,h1)<base+.005)continue;const q0=e.point(l),q1=e.point(r);wall([[q0[0],base,q0[1]],[q1[0],base,q1[1]],[q1[0],h1,q1[1]],[q0[0],h0,q0[1]]],p.kind==='rectory'?'#dedcca':stone);}}
 for(let i=0;i<p.points.length;i++){const e=edge(p.points,i),d=p.local(e.point(e.length/2))[1],top=d<-p.rearStart-.05?(p.kind==='church'?p.rearEave:p.rearTop):p.eave;if(e.length<2)continue;e.block(e.length/2,top-.12,e.length,.25,.33,p.kind==='rectory'?cream:stone,.1);}
 if(p.kind==='church'){
  // Long nave flanks have tall lancets and stepped buttresses, not office rows.
  for(const index of[2,10]){const e=edge(p.points,index),n=Math.max(1,Math.round(e.length/6));for(let k=0;k<n;k++){const u=e.length*(k+.5)/n;lancet(e,u,4.25,1.7,6.1);if(k<n-1){const v=e.length*(k+1)/n;e.block(v,5.9,.6,11.8,.5,stone,.25);e.block(v,1.3,.9,2.6,.85,stone,.4);e.block(v,11.8,.75,.22,.65,stone,.28);}}}
  const towerWidth=5.7,mid=p.width/2;f.block(mid,19.3,towerWidth,13.2,4.8,stone,-2.1);
  // Central tower crown is open-looking battlement relief with corner pinnacles.
  for(const y of[17.2,20.3,25.8])f.block(mid,y,towerWidth+.48,.3,5.15,stone,-2.1);
  const towerCenter=f.point(mid,-2.1),towerRing=[f.point(mid-towerWidth/2,.3),f.point(mid+towerWidth/2,.3),f.point(mid+towerWidth/2,-4.5),f.point(mid-towerWidth/2,-4.5)];
  for(let side=0;side<4;side++){const e=edge(towerRing,side);for(const u of[e.length*.31,e.length*.69]){pointed(e,u,21,1.75,4.1,dark,.15);for(let j=0;j<13;j++)e.block(u,21.12+j*.21,1.45,.055,.16,wood,.22);}for(let k=0;k<4;k++)e.block((k+.5)*e.length/4,26.5,e.length/6,.95,.46,stone,.04);}
  for(const q of towerRing){box(q[0],27,q[1],.48,2.8,.48,stone);const g=new THREE.ConeGeometry(.48,1.7,4);g.rotateY(f.normal+Math.PI/4);g.translate(q[0],29,q[1]);add(g,stone);}
  const rose=f.point(mid,.4);const disc=new THREE.CircleGeometry(.92,24);disc.rotateY(f.normal);disc.translate(rose[0],18.7,rose[1]);add(disc,glass);for(const rr of[.5,1.02]){const g=new THREE.TorusGeometry(rr,.07,6,24);g.rotateY(f.normal);g.translate(rose[0],18.7,rose[1]);add(g,stone);}for(let j=0;j<10;j++){const a=j*Math.PI/5;beam(f,mid,18.7,[0,0],[Math.cos(a)*.9,Math.sin(a)*.9],.055,wood,.5);}
  for(const entry of p.entries){const center=entry.key==='main',w=center?2.6:1.85,h=center?4:3.45;pointed(f,entry.u,entry.threshold-.12,w+.64,h+.5,stone,.22);pointed(f,entry.u,entry.threshold,w,h,dark,.39);pointed(f,entry.u,entry.threshold+.05,w-.18,h-.16,'#745443',.44);f.block(entry.u,entry.threshold+1.5,.07,3,.08,stone,.49);for(const side of[-1,1]){f.block(entry.u+side*w*.23,entry.threshold+1.3,w*.34,1.95,.035,'#805e49',.5);f.block(entry.u+side*.12,entry.threshold+1.45,.04,.25,.07,'#b2a185',.55);}lancet(f,entry.u,center?6.2:6.0,center?2.7:1.75,center?9.6:5.2,center?.24:0);}
  for(const u of[.35,p.width*.31,p.width*.69,p.width-.35]){f.block(u,7.6,.8,15.2,.9,stone,.32);f.block(u,1.25,1.2,2.5,1.25,stone,.43);const g=new THREE.ConeGeometry(.48,2.7,4),q=f.point(u,.35);g.rotateY(f.normal+Math.PI/4);g.translate(q[0],16.5,q[1]);add(g,stone);}
 }else if(p.kind==='rectory'){
  for(const y of[.45,.65,.85,3.82,4.02,4.22,4.42,4.62,4.82,5.02,5.22,5.42,7.9,8.1])f.block(p.width/2,y,p.width-.1,.018,.045,'#c9c8b7',.07);
  for(let i=0;i<4;i++){const u=p.width*(i+1)/5;sash(f,u,6.8);if(Math.abs(u-p.entries[0].u)>1.1)sash(f,u,2.65);}
  const entry=p.entries[0];f.block(entry.u,entry.threshold+1.45,1.5,2.9,.1,'#eee9d9',.22);f.block(entry.u,entry.threshold+2.75,1.6,.4,.08,dark,.28);for(const side of[-1,1])f.block(entry.u+side*.86,entry.threshold+1.5,.18,3.2,.18,cream,.3);
  // Four slender two-storey columns; floor/steps supplied by shared approach.
  for(let i=0;i<4;i++){const u=p.width*[.03,.30,.65,.97][i],q=f.point(u,1.03),g=new THREE.CylinderGeometry(.21,.28,7.4,14);g.translate(q[0],4.65,q[1]);add(g,cream);circles.push({x:q[0],z:q[1],r:.31,kind:'rectory-column'});f.block(u,1.04,.7,.25,.7,cream,1.03);f.block(u,8.42,.72,.32,.65,cream,1.03);for(const side of[-1,1]){const g=new THREE.TorusGeometry(.13,.045,5,12),q=f.point(u+side*.25,1.37);g.rotateY(f.normal);g.translate(q[0],8.42,q[1]);add(g,cream);}}
  f.block(p.width/2,8.95,p.width+.35,.8,1.55,cream,.65);for(const y of[8.55,9.4])f.block(p.width/2,y,p.width+.6,.18,1.8,cream,.68);
  // Gable attic fanlight and narrow attic windows.
  for(let i=0;i<4;i++)sash(f,p.width*(i+.5)/4,9.65,.95,.5);
  const q=f.point(p.width/2,.17),shape=new THREE.Shape();shape.moveTo(-1.25,0);shape.lineTo(1.25,0);shape.absarc(0,0,1.25,0,Math.PI,false);const g=new THREE.ShapeGeometry(shape);g.rotateY(f.normal);g.translate(q[0],10.05,q[1]);add(g,glass);for(let k=0;k<=6;k++){const a=k*Math.PI/6;beam(f,p.width/2,10.05,[0,0],[Math.cos(a)*1.25,Math.sin(a)*1.25],.04,cream,.24);}
  for(let i=1;i<p.points.length;i++){const e=edge(p.points,i);if(e.length<4)continue;for(let j=0;j<Math.floor(e.length/3.5);j++)for(const y of[2.6,6.5])if(p.local(e.point((j+.5)*e.length/Math.floor(e.length/3.5)))[1]>-p.rearStart||y<5)sash(e,(j+.5)*e.length/Math.floor(e.length/3.5),y);}
 }else{
  // Small former convent: unequal cross-gables, pale carved bargeboards,
  // paired ground windows and pointed upper openings from the2014 reference.
  for(const[u,w,h]of[[p.width*.25,p.width*.5,3.2],[p.width*.75,p.width*.5,4.6]]){face(f,u,p.eave,[[-w/2,-.3],[w/2,-.3],[0,h]],stone,.04);beam(f,u,p.eave,[-w/2,0],[0,h],.22,cream,.2);beam(f,u,p.eave,[0,h],[w/2,0],.22,cream,.2);lancet(f,u,p.eave+.25,.8,1.5);for(const s of[-1,1])lancet(f,u+s*.75,3.9,1.1,2.25);for(const s of[-1,1])sash(f,u+s*.72,1.65,1.12,2.3);}
  // Rear and return elevations remain restrained, explicitly less evidenced.
  for(let i=2;i<p.points.length;i++){const e=edge(p.points,i);if(e.length<5)continue;const n=Math.floor(e.length/4);for(let j=0;j<n;j++){sash(e,(j+.5)*e.length/n,1.7,1,1.7);if(p.local(e.point(e.length/2))[1]>-p.rearStart)sash(e,(j+.5)*e.length/n,5.05,1,1.7);}}
 }
 if(p.kind!=='church'){const q=f.point(p.width*.12,-4);box(q[0],p.eave+p.rise-.3,q[1],.85,2.2,.85,'@campusBrick',f.normal);box(q[0],p.eave+p.rise+.83,q[1],1,.14,1,stone,f.normal);}
 b.groundFootprints=[p.points];b.somersetStudy={kind:p.kind,anchor:p.anchor,entries:p.entries,accuracy:p.accuracy};return true;
}

// All entrance paving, visible risers and collision heights share these surfaces.
export function planSomersetContext({ways,terrain}){
 const surfaces=[],paths=[],entries=[],raw=terrain.heightAt,buildings=ways.filter(b=>SOMERSET_CONTEXT_IDS.includes(b.id));
 function surface(f,id,u0,u1,d0,d1,height,kind='somerset-entry') {const h=typeof height==='function'?height:()=>height,s={...f,id,kind,u0,u1,d0,d1,height:h};s.vertices=[[u0,d0],[u1,d0],[u1,d1],[u0,d1]].map(([u,d])=>{const q=f.at(u,d);return[q[0],h(u,d),q[1]];});surfaces.push(s);return s;}
 for(const b of buildings){const m=planSomersetBuilding(b),e=m.front,o=e.point(0),t=e.point(1),n=e.point(0,1),f={at:(u,d)=>e.point(u,d),local:(x,z)=>[(x-o[0])*(t[0]-o[0])+(z-o[1])*(t[1]-o[1]),(x-o[0])*(n[0]-o[0])+(z-o[1])*(n[1]-o[1])]},base=terrain.baseHeightForBuilding(b);
  for(const v of m.entries){const id=`somerset-${b.id}-${v.key}`,top=base+v.threshold,landing=m.kind==='rectory'?1.5:.72,run=2.45,end=landing+run,foot=raw(...e.point(v.u,end))+.085,count=Math.max(1,Math.ceil(Math.abs(top-foot)/.16)),rise=(top-foot)/count;
   if(m.kind!=='rectory')surface(f,id+'-landing',v.u-v.width/2,v.u+v.width/2,.04,landing,top);
   for(let k=0;k<count;k++)surface(f,id+'-step-'+k,v.u-v.width/2,v.u+v.width/2,landing+run*k/count,landing+run*(k+1)/count,top-rise*k,'somerset-step');
   for(let k=0;k<4;k++){const d0=end+.32*k,d1=end+.32*(k+1);surface(f,id+'-apron-'+k,v.u-v.width/2,v.u+v.width/2,d0,d1,(u,d)=>foot+(raw(...e.point(u,end+1.28))+.085-foot)*smooth((d-end)/1.28));}
   entries.push({...v,id,buildingId:b.id,frame:f,top,foot,count,rise,landing,run,end});paths.push({id,tags:{highway:'steps',source:'Photo-supported short entrance steps; dimensions interpreted'},points:[e.point(v.u,end+1.28),e.point(v.u,.2)]});
  }
  if(m.kind==='rectory')surface(f,'rectory-portico',.15,m.width-.15,.05,1.5,base+.9,'somerset-portico');
 }
 const exclude=(x,z,r=0)=>surfaces.some(s=>{const[u,d]=s.local(x,z);return u>=s.u0-r&&u<=s.u1+r&&d>=s.d0-r&&d<=s.d1+r;});
 const heightAt=(x,z)=>{let y=raw(x,z);for(const s of surfaces){const[u,d]=s.local(x,z),gap=Math.hypot(Math.max(s.u0-u,0,u-s.u1),Math.max(s.d0-d,0,d-s.d1));if(gap>.65)continue;const under=s.height(clamp(u,s.u0,s.u1),clamp(d,s.d0,s.d1))-.12;y=Math.min(y,y+(under-y)*(1-smooth(gap/.65)));}return y;};
 return{surfaces,paths,entries,heightAt,exclude,stats:{buildings:buildings.length,entrances:entries.length,accuracy:'Source outlines and local DEM; photo-supported short stairs with estimated width/run/threshold. No invented interior access or full parcel terrace.'}};
}
export function addSomersetApproaches(plan,{add,box,circles=[]}){
 for(const s of plan.surfaces){const v=[],uv=[];for(const ids of[[0,1,2],[0,2,3]]){let[a,b,c]=ids.map(i=>s.vertices[i]);if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];for(const q of[a,b,c]){v.push(...q);uv.push(q[0],q[2]);}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,'@campusLimestone');
  // Continuous structural support below the paved skin prevents floating treads.
  if(s.kind==='somerset-step'||s.kind==='somerset-portico'||s.id.endsWith('landing')){const q=s.at((s.u0+s.u1)/2,(s.d0+s.d1)/2),a=s.at(0,0),b=s.at(0,1),top=s.height((s.u0+s.u1)/2,(s.d0+s.d1)/2),floor=plan.heightAt(...q)-.08,h=Math.max(.16,top-floor);box(q[0],top-h/2-.025,q[1],s.u1-s.u0,h-.025,s.d1-s.d0+.01,'@campusBrownstone',Math.atan2(b[0]-a[0],b[1]-a[1]));}
 }
 for(const e of plan.entries)for(const side of[-1,1]){const u=e.u+side*(e.width/2+.03),points=e.buildingId===412246182?[e.landing,e.end]:[.18,e.landing,e.end];for(let k=1;k<points.length;k++){const d0=points[k-1],d1=points[k],h=d=>d<=e.landing?e.top:e.top+(e.foot-e.top)*(d-e.landing)/e.run,a=e.frame.at(u,d0),b=e.frame.at(u,d1),av=new THREE.Vector3(a[0],h(d0)+.9,a[1]),bv=new THREE.Vector3(b[0],h(d1)+.9,b[1]),g=new THREE.CylinderGeometry(.025,.025,av.distanceTo(bv),6);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),bv.clone().sub(av).normalize()));g.translate(...av.add(bv).multiplyScalar(.5).toArray());add(g,'@campusMetal');for(let j=0;j<=Math.ceil((d1-d0)/.35);j++){const d=d0+(d1-d0)*j/Math.ceil((d1-d0)/.35),q=e.frame.at(u,d);box(q[0],h(d)+.45,q[1],.035,.9,.035,'@campusMetal');circles.push({x:q[0],z:q[1],r:.045,kind:'somerset-entry-rail'});}}}
 return plan.stats;
}
