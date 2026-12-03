// Bildner/Miller companion context: preserved OSM outlines, original geometry
// based on dated2013 Rutgers photos,2018 Miller and current official location
// pages. Dimensions are interpretations; no image texture is bundled.
import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';
import {roofFacetGeometry} from './college-landmarks.js';
import {inside} from './physics.js';
export const WEST_FRONTAGE_IDS=[251381274,251382140];
const clean=p=>Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1):p.slice();
const edgePlan=createLandmarks({}).edge;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=v=>{const t=clamp(v,0,1);return t*t*(3-2*t);};
const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0];},0))/2;
function clip(p,fn){const out=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],va=fn(a),vb=fn(b),ia=va>=-1e-8,ib=vb>=-1e-8;if(ia)out.push(a);if(ia!==ib){const t=va/(va-vb);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}}const distinct=out.filter((q,i)=>!i||Math.hypot(q[0]-out[i-1][0],q[1]-out[i-1][1])>1e-7);if(distinct.length>1&&Math.hypot(distinct[0][0]-distinct.at(-1)[0],distinct[0][1]-distinct.at(-1)[1])<1e-7)distinct.pop();return distinct;}
function frame(e){const o=e.point(0),t=e.point(1),n=e.point(0,1);return{at:(u,d=0)=>e.point(u,d),local:q=>[(q[0]-o[0])*(t[0]-o[0])+(q[1]-o[1])*(t[1]-o[1]),(q[0]-o[0])*(n[0]-o[0])+(q[1]-o[1])*(n[1]-o[1])]};}
function hip(points,f,eave,rise,name){const p=points.map(f.local),u0=Math.min(...p.map(q=>q[0])),u1=Math.max(...p.map(q=>q[0])),d0=Math.min(...p.map(q=>q[1])),d1=Math.max(...p.map(q=>q[1])),planes=[q=>(f.local(q)[0]-u0)*rise/((u1-u0)/2),q=>(u1-f.local(q)[0])*rise/((u1-u0)/2),q=>(f.local(q)[1]-d0)*rise/((d1-d0)/2),q=>(d1-f.local(q)[1])*rise/((d1-d0)/2)],facets=[];for(const tri of THREE.ShapeUtils.triangulateShape(points.map(q=>new THREE.Vector2(...q)),[]))for(let i=0;i<4;i++){let ring=tri.map(k=>points[k]);for(let j=0;j<4;j++)if(i!==j)ring=clip(ring,q=>planes[j](q)-planes[i](q));if(ring.length>2&&area(ring)>.000001)facets.push({name:name+i,kind:'slope',points:ring.map(q=>[q[0],eave+planes[i](q),q[1]])});}return facets;}
export function planWestFrontage(b){
 if(!WEST_FRONTAGE_IDS.includes(b.id))return null;const points=clean(b.points),kind=b.id===251381274?'bildner':'miller',facets=[],volumes=[];
 let front,f,entry,anchor,top;
 if(kind==='bildner'){
  // College Avenue is east. Source14–23 defines the broad frontage; small
  // source20 recess contains the central doorway. Do not use the rear bay.
  front=edgePlan([points[14],points[23],points[0],points[9]],0);f=frame(front);const width=front.length;
  const towerCenter=width*.54,towerHalf=1.65,towerDepth=3.85,porchDepth=3.15;
  const tower=clip(clip(clip(points,q=>f.local(q)[0]-towerCenter+towerHalf),q=>towerCenter+towerHalf-f.local(q)[0]),q=>f.local(q)[1]+towerDepth);
  // Partition the exact outline, once: low front porch, main house, tower.
  const main=clip(points,q=>-porchDepth-f.local(q)[1]),porch=clip(points,q=>f.local(q)[1]+porchDepth);
  const withoutTower=[];
  for(const ring of[main,porch]){let remaining=ring;for(const fn of[q=>f.local(q)[0]-towerCenter+towerHalf,q=>towerCenter+towerHalf-f.local(q)[0],q=>f.local(q)[1]+towerDepth]){const outside=clip(remaining,q=>-fn(q));if(outside.length>2&&area(outside)>.001)withoutTower.push({points:outside,height:ring===main?10.15:4.35,kind:ring===main?'main':'porch'});remaining=clip(remaining,fn);}}
  for(const v of withoutTower){volumes.push(v);facets.push(...(v.kind==='main'?hip(v.points,f,v.height,1.0,'main-'):[{name:'porch',kind:'slope',points:v.points.map(q=>[q[0],v.height+.08,q[1]])}]));}
  volumes.push({points:tower,height:14.35,kind:'tower'});facets.push(...hip(tower,f,14.35,1.05,'tower-'));
  const door=edgePlan(points,20);entry={edgeIndex:20,u:door.length/2,point:door.point(door.length/2,.2),threshold:1.65,width:2.1};anchor=front.point(towerCenter,1.0);top=15.6;
 }else{
  front=edgePlan(points,5);f=frame(front);const entryBody=clip(points,q=>.2-f.local(q)[0]),wing=clip(points,q=>f.local(q)[0]-.2),gable=edgePlan(points,3),center=f.local(gable.point(gable.length/2))[0],half=gable.length/2+.25;
  volumes.push({points:entryBody,height:5.9,kind:'entry'},{points:wing,height:5.0,kind:'wing'});
  const h=q=>5.9+3.05*Math.max(0,1-Math.abs(f.local(q)[0]-center)/half);
  for(const sign of[-1,1]){const p=clip(entryBody,q=>(f.local(q)[0]-center)*sign);if(p.length>2)facets.push({name:'entry-gable-'+sign,kind:'slope',points:p.map(q=>[q[0],h(q),q[1]])});}
  facets.push({name:'long-low-roof',kind:'slope',points:wing.map(q=>[q[0],5.03,q[1]])});
  entry={edgeIndex:3,u:gable.length*.5,point:gable.point(gable.length*.5,.2),threshold:.12,width:2.2};anchor=gable.point(gable.length*.5,.8);top=9.25;
 }
 return{kind,points,front,frame:f,volumes,facets,entry,anchor,top,accuracy:'UnchangedOSM footprint; roof heights, facade details and entrance geometry interpreted from datedRutgers photos. No current photographic survey claimed.'};
}
export function buildWestFrontage(b,api){
 const p=planWestFrontage(b);if(!p)return false;const streetWindows=[];const{box,polygon,add,sign=()=>{}}=api,{edge}=createLandmarks(api),white='#eee9d9',trim='#d4cdb5',dark='#37403b',glass='@campusGlass',slate='@campusSlate',brick='@campusBrick';
 function face(e,u,y,shape,mat,offset=.16){const g=new THREE.ShapeGeometry(shape),q=e.point(u,offset);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,mat);}
 function arch(w,h){const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h-w/2);s.absarc(0,h-w/2,w/2,0,Math.PI,false);s.closePath();return s;}
 function sash(e,u,y,w=1.05,h=1.8,round=false){if(round){face(e,u,y-h/2,arch(w+.18,h+.15),white,.12);face(e,u,y-h/2+.06,arch(w,h-.03),glass,.21);}else{e.block(u,y,w+.18,h+.18,.08,white,.13);e.block(u,y,w,h,.06,glass,.2);}e.block(u,y,.055,h-.1,.05,white,.25);for(const yy of[-.25,0,.25])e.block(u,y+h*yy,w-.07,.045,.06,white,.25);e.block(u,y-h/2-.12,w+.3,.16,.24,trim,.12);}
 polygon(p.points,-4,4.12,p.kind==='bildner'?'#a79078':brick);
 for(const v of p.volumes)polygon(v.points,.08,v.height-.08,p.kind==='bildner'?white:brick);
 for(const facet of p.facets)add(roofFacetGeometry(facet),slate);
 // Close every exposed roof perimeter segment above its own supporting body,
 // including concave returns and the Miller gable. No floating roof planes.
 for(const v of p.volumes)for(const facet of p.facets.filter(f=>p.kind==='bildner'?f.name.startsWith(v.kind):v.kind==='entry'?f.name.startsWith('entry-'):f.name==='long-low-roof'))for(let i=0;i<facet.points.length;i++){
  const a=facet.points[i],c=facet.points[(i+1)%facet.points.length];if(Math.max(a[1],c[1])<v.height+.004)continue;
  const on=v.points.some((q,j)=>{const r=v.points[(j+1)%v.points.length],dx=r[0]-q[0],dz=r[1]-q[1],len=Math.hypot(dx,dz),is=x=>Math.abs((x[0]-q[0])*dz-(x[2]-q[1])*dx)<len*1e-5&&(x[0]-q[0])*dx+(x[2]-q[1])*dz>=-1e-5&&(x[0]-r[0])*dx+(x[2]-r[1])*dz<=1e-5;return is(a)&&is(c);});
  if(on&&Math.min(a[1],c[1])>=v.height-.01){const q=[[a[0],v.height,a[2]],[c[0],v.height,c[2]],c,a];for(const indices of[[0,1,2],[0,2,3]]){const tri=indices.map(i=>q[i]),normal=new THREE.Vector3().crossVectors(new THREE.Vector3(...tri[1]).sub(new THREE.Vector3(...tri[0])),new THREE.Vector3(...tri[2]).sub(new THREE.Vector3(...tri[0])));if(normal.lengthSq()>1e-10)add(roofFacetGeometry({kind:'gable',points:tri}),p.kind==='bildner'?white:brick);}}
 }
 if(p.kind==='bildner'){
  // Body-specific cornices/eave brackets follow the actual partition rather
  // than wrapping upper trim around the low porch.
  for(const v of p.volumes)for(let i=0;i<v.points.length;i++){const e=edge(v.points,i);if(e.length<.5)continue;for(const[y,h,d]of[[v.height-.12,.18,.4],[v.height+.07,.18,.65]])e.block(e.length/2,y,e.length+.08,h,d,trim,.12);if(v.kind!=='porch')for(let u=.45;u<e.length;u+=1.35){e.block(u,v.height-.48,.14,.58,.48,trim,.18);e.block(u+.12,v.height-.32,.11,.26,.57,white,.22);}}
  const tower=p.volumes.find(v=>v.kind==='tower');for(let i=0;i<tower.points.length;i++){const e=edge(tower.points,i);if(e.length>2.5){sash(e,e.length/2,12.55,.93,1.65,true);sash(e,e.length/2,8.0,1.05,2.0,true);}}
  // Upper street walls are the exposed edges of the partitioned main house,
  // not the original lower-porch perimeter. The narrow tower front is broken
  // into short source segments, so it also needs its own frontal bay.
  for(const v of p.volumes.filter(v=>v.kind!=='porch'))for(let i=0;i<v.points.length;i++){
   const e=edge(v.points,i);if(Math.cos(e.normal-p.front.normal)<.85||e.length<1.3)continue;
   const n=v.kind==='tower'?1:Math.max(1,Math.floor(e.length/2.1));
   for(let k=0;k<n;k++){
    const u=e.length*(k+.5)/n,w=Math.min(1.05,e.length/n-.35),q=e.point(u,.21);
    // Internal partition edges must not put windows behind the tower or an
    // adjoining body. Sample across the actual glazing width, not only center.
    const visible=y=>[-.5,0,.5].every(t=>{const q=e.point(u+t*w,.21);return !p.volumes.some(other=>other!==v&&other.height>y-1.2&&inside(...q,other.points));});
    const y=v.kind==='tower'?12.55:6.95;if(!visible(y))continue;
    sash(e,u,y,w,v.kind==='tower'?1.65:2.05,true);streetWindows.push({kind:v.kind,point:q,y,width:w});
    if(v.kind==='main'){sash(e,u,9.05,Math.min(.65,w),.78);streetWindows.push({kind:'main-attic',point:q,y:9.05,width:Math.min(.65,w)});}
    else if(visible(8)){sash(e,u,8,w,1.95,true);streetWindows.push({kind:'tower-middle',point:q,y:8,width:w});}
   }
  }
  // Most identifiable CollegeAve frontage: paired arched ground-bay windows,
  // recessed burgundy entry, and lower glazing beneath the white cornice.
  for(const index of[16,22]){const e=edge(p.points,index);for(const s of[-1,1])sash(e,e.length/2+s*.56,2.65,.9,1.7,index===22);}
  for(const index of[0,6,8,9,12,13,23,32]){const e=edge(p.points,index);if(e.length<2.5)continue;const n=Math.max(1,Math.floor(e.length/3.1));for(let k=0;k<n;k++){const u=e.length*(k+.5)/n;const q=e.point(u),depth=p.frame.local(q)[1];if(depth<-3.3){sash(e,u,6.95,1.05,1.9,true);sash(e,u,9.05,.65,.8);}sash(e,u,2.5,1.1,1.7);}}
  const d=edge(p.points,p.entry.edgeIndex),u=p.entry.u,base=p.entry.threshold;d.block(u,base+1.22,1.45,2.44,.1,'#633b43',.18);d.block(u,base+2.35,1.45,.28,.07,glass,.25);for(const side of[-1,1]){d.block(u+side*.86,base+1.25,.18,2.7,.25,white,.22);d.block(u+side*.22,base+.9,.4,1.4,.04,'#79505a',.25);}d.block(u,base+2.62,1.95,.22,.4,trim,.21);
  // Two main porch support piers stay close to the facade sides; collision is
  // within original building footprint rather than across the open stair.
  for(const index of[16,22]){const e=edge(p.points,index);for(const u of[.14,e.length-.14])e.block(u,2.25,.22,4.3,.24,white,.1);}
  const q=p.front.point(p.front.length*.70,2.4);sign('BILDNER CENTER',q[0],1.0,q[1],3.0,p.front.normal,null);
 }else{
  const f=edge(p.points,5),n=10;for(let k=0;k<n;k++)sash(f,f.length*(k+.5)/n,2.3,1.1,2.05);f.block(f.length/2,4.55,f.length,.12,.13,'#897d65',.1);f.block(f.length/2,5.0,f.length+.05,.16,.3,'#545b50',.06);
  const q=f.point(f.length*.56,.2);sign('MILLER HALL',q[0],3.85,q[1],5.5,f.normal,null);
  const e=edge(p.points,p.entry.edgeIndex),u=p.entry.u;face(e,u,p.entry.threshold,arch(2.05,3.7),dark,.15);face(e,u,p.entry.threshold+.08,arch(1.85,3.5),glass,.21);for(const xx of[-.5,0,.5])e.block(u+xx,.12+1.5,.06,2.8,.07,dark,.26);for(const yy of[.6,1.5,2.5,3])e.block(u,.12+yy,1.85,.06,.07,dark,.26);for(const side of[-1,1])sash(e,u+side*2.25,2.8,1.0,2.5,true);
  const h=3.05,w=e.length/2;for(const side of[-1,1]){const a=e.point(u+side*w,.14),c=e.point(u,.14),v=new THREE.Vector3(c[0]-a[0],h,c[1]-a[1]),g=new THREE.BoxGeometry(.14,.19,v.length());g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),v.clone().normalize()));g.translate((a[0]+c[0])/2,5.9+h/2,(a[1]+c[1])/2);add(g,trim);}e.block(u,5.92,e.length+.25,.18,.33,trim,.12);const o=e.point(u,.13),g=new THREE.CircleGeometry(.34,20);g.rotateY(e.normal);g.translate(o[0],7.15,o[1]);add(g,glass);
  for(const index of[2,8,9,11,13,14,16]){const side=edge(p.points,index);if(side.length<4)continue;const count=Math.max(1,Math.floor(side.length/3.5));for(let j=0;j<count;j++)sash(side,side.length*(j+.5)/count,2.4,1,1.75);}
 }
 b.groundFootprints=[p.points];b.westFrontageStudy={kind:p.kind,entry:p.entry,anchor:p.anchor,streetWindows,accuracy:p.accuracy};return true;
}
export function planWestFrontageApproaches({ways,terrain}){
 const raw=terrain.heightAt,surfaces=[],paths=[],entries=[];
 function rect(f,id,u0,u1,d0,d1,height,kind='west-entry'){const h=typeof height==='function'?height:()=>height,s={at:f.at,local:(x,z)=>f.local([x,z]),id,kind,u0,u1,d0,d1,height:h};s.vertices=[[u0,d0],[u1,d0],[u1,d1],[u0,d1]].map(([u,d])=>{const q=f.at(u,d);return[q[0],h(u,d),q[1]];});surfaces.push(s);}
 for(const b of ways.filter(b=>WEST_FRONTAGE_IDS.includes(b.id))){const m=planWestFrontage(b),e=edgePlan(m.points,m.entry.edgeIndex),f=frame(e),u=m.entry.u,w=m.entry.width,base=terrain.baseHeightForBuilding(b),top=base+m.entry.threshold;
  if(m.kind==='bildner'){
   const landing=.65,upperEnd=1.85,middleEnd=3.0,lowerEnd=5.55,approachEnd=8.5,foot=raw(...f.at(u,lowerEnd))+.09,upperDrop=Math.min(.53,(top-foot)*.4),middleTop=top-upperDrop;
   rect(f,'bildner-landing',u-w/2,u+w/2,.05,landing,top);
   for(const [start,end,a,c,label]of[[landing,upperEnd,top,middleTop,'upper'],[middleEnd,lowerEnd,middleTop,foot,'lower']]){const n=Math.max(1,Math.ceil(Math.abs(a-c)/.15));for(let i=0;i<n;i++)rect(f,'bildner-'+label+i,u-w/2,u+w/2,start+(end-start)*i/n,start+(end-start)*(i+1)/n,a+(c-a)*i/n,'west-step');}
   rect(f,'bildner-middle',u-w/2,u+w/2,upperEnd,middleEnd,middleTop);
   for(let k=0;k<7;k++){const a=lowerEnd+(approachEnd-lowerEnd)*k/7,c=lowerEnd+(approachEnd-lowerEnd)*(k+1)/7;rect(f,'bildner-apron'+k,u-w/2,u+w/2,a,c,(uu,d)=>foot+(raw(...f.at(uu,approachEnd))+.09-foot)*smooth((d-lowerEnd)/(approachEnd-lowerEnd)));}
   entries.push({id:'bildner',frame:f,u,width:w,top,foot,end:approachEnd,railEnd:lowerEnd,height:d=>d<landing?top:d<upperEnd?top+(middleTop-top)*(d-landing)/(upperEnd-landing):d<middleEnd?middleTop:d<lowerEnd?middleTop+(foot-middleTop)*(d-middleEnd)/(lowerEnd-middleEnd):foot});
  }else{
   const end=3.5;for(let k=0;k<10;k++){const a=.05+(end-.05)*k/10,c=.05+(end-.05)*(k+1)/10;rect(f,'miller-apron'+k,u-w/2,u+w/2,a,c,(uu,d)=>top+(raw(...f.at(uu,end))+.09-top)*smooth((d-.35)/(end-.35)));}entries.push({id:'miller',frame:f,u,width:w,top,end});
  }
  const en=entries.at(-1);paths.push({id:'west-frontage-'+en.id,tags:{highway:m.kind==='bildner'?'steps':'footway',source:'Photo-informed local entrance connection, interpreted dimensions'},points:[f.at(u,en.end),f.at(u,.5)]});
 }
 const exclude=(x,z,r=0)=>surfaces.some(s=>{const[u,d]=s.local(x,z);return u>=s.u0-r&&u<=s.u1+r&&d>=s.d0-r&&d<=s.d1+r;});
 const heightAt=(x,z)=>{let y=raw(x,z);for(const s of surfaces){const[u,d]=s.local(x,z),gap=Math.hypot(Math.max(s.u0-u,0,u-s.u1),Math.max(s.d0-d,0,d-s.d1));if(gap>.6)continue;const under=s.height(clamp(u,s.u0,s.u1),clamp(d,s.d0,s.d1))-.42;y=Math.min(y,y+(under-y)*(1-smooth(gap/.6)));}return y;};
 return{surfaces,paths,entries,heightAt,exclude,stats:{entrances:entries.length,accuracy:'Historical photo-supported Bildner two-flight stair and near-gradeMiller door; heights,widths and local route authored. Existingmappedsidewalksretained.'}};
}
export function addWestFrontageApproaches(plan,{add,box,circles=[]}){
 for(const s of plan.surfaces){const vertices=[],uv=[];for(const ids of[[0,1,2],[0,2,3]]){let[a,b,c]=ids.map(i=>s.vertices[i]);if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];for(const q of[a,b,c]){vertices.push(...q);uv.push(q[0],q[2]);}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,'@campusLimestone');if(s.id.startsWith('bildner')&&!s.id.includes('apron')){const q=s.at((s.u0+s.u1)/2,(s.d0+s.d1)/2),top=s.height((s.u0+s.u1)/2,(s.d0+s.d1)/2),floor=plan.heightAt(...q)-.08,h=Math.max(.18,top-floor),a=s.at(0,0),b=s.at(0,1);box(q[0],top-h/2-.02,q[1],s.u1-s.u0,h-.025,s.d1-s.d0+.01,'@campusBrownstone',Math.atan2(b[0]-a[0],b[1]-a[1]));}}
 for(const e of plan.entries.filter(e=>e.id==='bildner'))for(const side of[-1,1]){const u=e.u+side*(e.width/2+.04),n=Math.ceil(e.railEnd/.2);for(let k=0;k<n;k++){const d0=.15+(e.railEnd-.15)*k/n,d1=.15+(e.railEnd-.15)*(k+1)/n,a=e.frame.at(u,d0),b=e.frame.at(u,d1),ha=e.height(d0),hb=e.height(d1),av=new THREE.Vector3(a[0],ha+.9,a[1]),bv=new THREE.Vector3(b[0],hb+.9,b[1]),g=new THREE.CylinderGeometry(.025,.025,av.distanceTo(bv),6);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),bv.clone().sub(av).normalize()));g.translate(...av.add(bv).multiplyScalar(.5).toArray());add(g,'@campusMetal');box(a[0],ha+.45,a[1],.035,.9,.035,'@campusMetal');circles.push({x:a[0],z:a[1],r:.045,kind:'bildner-stair-rail'});}}
 return plan.stats;
}
