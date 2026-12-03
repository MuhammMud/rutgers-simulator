// Bishop Quad residence study. Source XY unchanged; architectural dimensions
// interpreted from Rutgers photographs/plan, not an as-built survey.
import * as THREE from 'three';
import {createLandmarks} from './landmarks.js';
import {inside} from './physics.js';
export const BISHOP_RESIDENTIAL_IDS=new Set([251381856,251381951,251382212,251382390,251381323,251382357,251381571,1450694089]);
const norm=Math.hypot(.788,.616),U=[.788/norm,-.616/norm],V=[-.616/norm,-.788/norm];
export const bishopQuadAt=(u,v)=>[-170+U[0]*u+V[0]*v,-409+U[1]*u+V[1]*v];
export const bishopQuadLocal=(x,z)=>[(x+170)*U[0]+(z+409)*U[1],(x+170)*V[0]+(z+409)*V[1]];
const clean=p=>Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1):p.slice();
const config={
 251381856:{name:'HEGEMAN',eave:10.8,rows:3,anchor:[40,-31.8],front:5,roof:'hegeman'},
 251381951:{name:'LEUPP',eave:7.5,rows:2,anchor:[35,29.6],front:1,entryEnd:1.65,roof:'leupp'},
 251382212:{name:'PELL',eave:10.8,rows:3,anchor:[51.3,20],front:0,roof:'pell'},
 251382390:{name:'WESSELS',eave:7.5,rows:2,anchor:[19.6,18],front:1,entryStart:1.65,roof:'wessels'},
 251381323:{name:'BRETT',eave:12.8,rows:4,front:3,modern:true},
 251382357:{name:'TINSLEY',eave:12.8,rows:4,front:3,modern:true},
 251381571:{name:'DEMAREST',eave:12.6,rows:4,front:14,roof:'demarest'},
};
export function planBishopResidential(b){
 if(!BISHOP_RESIDENTIAL_IDS.has(b.id))return null;
 if(b.id===1450694089)return{bridge:true,anchor:bishopQuadAt(57,0),groundFootprints:[],height:7.5};
 const c=config[b.id],p=clean(b.points),e=createLandmarks({}).edge(p,c.front);
 return{...c,sourceOutline:p,anchor:e.point(c.entryStart??(c.entryEnd?e.length-c.entryEnd:e.length/2),.6),height:c.eave+(c.modern?.5:5.8),entry:{edge:c.front,u:c.entryStart??(c.entryEnd?e.length-c.entryEnd:e.length/2),threshold:.10}};
}
function clip(poly,axis,bound,greater){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=(a[axis]-bound)*(greater?1:-1),db=(b[axis]-bound)*(greater?1:-1);if(da>=0)out.push(a);if((da>=0)!==(db>=0)){const t=da/(da-db);out.push(a.map((q,j)=>q+(b[j]-q)*t));}}return out;}
export function buildBishopResidential(b,api){
 const plan=planBishopResidential(b);if(!plan)return false;
 const {polygon,box,add,sign,circles=[]}=api,{edge}=createLandmarks(api),p=clean(b.points),brick='@campusBrickWarm',trim='#dedfd1',dark='#4b554e',slate='@campusSlate',glass='@campusGlass';
 const block=(u,v,y,w,h,d,m)=>{const q=bishopQuadAt(u,v);box(q[0],y,q[1],w,h,d,m,Math.atan2(-U[1],U[0]));};
 function face(points,m){if(points.length<3)return;const vs=[],uv=[];for(let i=1;i<points.length-1;i++)for(const q of[points[0],points[i],points[i+1],points[0],points[i+1],points[i]]){vs.push(...q);uv.push(q[0]+q[2],q[1]);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vs,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,m);}
 function beam(a,b,r,m){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),g=new THREE.CylinderGeometry(r,r,d.length(),7);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate(...A.add(B).multiplyScalar(.5).toArray());add(g,m);}
 function arch(e,u,y,w,h,m=trim,offset=.18){const r=w/2,s=new THREE.Shape();s.moveTo(-r-.22,0);s.lineTo(-r-.22,h-r);s.absarc(0,h-r,r+.22,Math.PI,0,true);s.lineTo(r+.22,0);s.lineTo(r,0);s.lineTo(r,h-r);s.absarc(0,h-r,r,0,Math.PI,false);s.lineTo(-r,0);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:.30,bevelEnabled:false,curveSegments:24}),q=e.point(u,offset);g.rotateY(e.normal);g.translate(q[0],y,q[1]);add(g,m);}
 function sash(e,u,y,w=1.1,h=1.9,modern=false){
  e.block(u,y,w+.16,h+.16,.09,dark,.10);e.block(u,y,w,h,.07,glass,.16);
  for(const s of[-1,1]){e.block(u+s*w/2,y,.065,h+.12,.15,trim,.22);e.block(u,y+s*h/2,w+.12,.065,.15,trim,.22);}
  e.block(u,y,.04,h,.15,trim,.24);
  if(modern){e.block(u,y-h/2-.43,w+.16,.8,.18,'@campusLimestone',.17);return;}
  for(const a of[-.28,0,.28])e.block(u,y+h*a,w,.035,.14,trim,.23);
  e.block(u,y-h/2-.10,w+.28,.13,.28,trim,.20);e.block(u,y+h/2+.13,w+.26,.21,.18,trim,.17);e.block(u,y+h/2+.23,.20,.36,.22,trim,.19);
 }
 function roof(poly,axis,min,max,eave,rise,gambrel=true){
  const profile=gambrel?[[0,0],[.22,.72],[.5,1],[.78,.72],[1,0]]:[[0,0],[.5,1],[1,0]];
  const lp=poly.map(q=>bishopQuadLocal(...q));
  for(let i=1;i<profile.length;i++){
   const [ta,ha]=profile[i-1],[tb,hb]=profile[i],a=min+(max-min)*ta,c=min+(max-min)*tb,part=clip(clip(lp,axis,a,true),axis,c,false);if(part.length<3)continue;
   const h=q=>eave+rise*(ha+(hb-ha)*(q[axis]-a)/(c-a)),g=new THREE.ShapeGeometry(new THREE.Shape(part.map(q=>{const r=bishopQuadAt(...q);return new THREE.Vector2(r[0],-r[1]);})));g.rotateX(-Math.PI/2);const pos=g.attributes.position;
   for(let k=0;k<pos.count;k++)pos.setY(k,h(bishopQuadLocal(pos.getX(k),pos.getZ(k))));g.computeVertexNormals();add(g,slate);
   for(let j=0;j<lp.length;j++){const q=lp[j],r=lp[(j+1)%lp.length],v=r[axis]-q[axis];let t0=0,t1=1;if(Math.abs(v)<1e-5){if(q[axis]<a-.001||q[axis]>c+.001)continue;}else{const aa=(a-q[axis])/v,bb=(c-q[axis])/v;t0=Math.max(0,Math.min(aa,bb));t1=Math.min(1,Math.max(aa,bb));}if(t1-t0<1e-5)continue;const A=q.map((x,k)=>x+(r[k]-x)*t0),B=q.map((x,k)=>x+(r[k]-x)*t1),aa=bishopQuadAt(...A),bb=bishopQuadAt(...B);face([[aa[0],eave,aa[1]],[bb[0],eave,bb[1]],[bb[0],h(B),bb[1]],[aa[0],h(A),aa[1]]],brick);}
  }
 }
 function dormer(e,u,eave){
  const q=(a,y,d)=>{const r=e.point(u+a,d);return[r[0],y,r[1]];},bottom=eave+.55,top=bottom+2.1;
  face([q(-.79,bottom,-.38),q(.79,bottom,-.38),q(.79,top,-.38),q(0,top+.58,-.38),q(-.79,top,-.38)],trim);
  face([q(-.79,bottom,-.38),q(-.79,top,-.38),q(-.79,top,-2.35),q(-.79,bottom,-2.35)],trim);face([q(.79,bottom,-.38),q(.79,bottom,-2.35),q(.79,top,-2.35),q(.79,top,-.38)],trim);
  for(const s of[-1,1])face([q(s*.88,top,-.25),q(0,top+.65,-.25),q(0,top+.65,-2.45),q(s*.88,top,-2.45)],slate);
  e.block(u,bottom+1.02,1.04,1.72,.06,glass,-.30);for(const side of[-1,1]){e.block(u+side*.55,bottom+1.02,.08,1.84,.12,trim,-.25);e.block(u,bottom+1.02+side*.88,1.18,.08,.12,trim,-.25);}for(const f of[-.43,0,.43])e.block(u,bottom+1.02+f,1.05,.035,.12,trim,-.22);e.block(u,bottom+1.02,.04,1.74,.12,trim,-.22);
 }
 if(plan.bridge){
  // Three open arches on either long face. Do not restore a solid generic box
  // across the mapped pedestrian passage between Pell and Hegeman.
  const lo=-7.45,hi=8.14,width=(hi-lo)/3;
  for(const u of[53.5,61.65]){
   const ends=[bishopQuadAt(u,lo),bishopQuadAt(u,hi)],other=bishopQuadAt(u+(u<57?1:-1),hi),e=edge([ends[0],ends[1],other],0);
   for(let i=0;i<=3;i++){const v=lo+i*width;block(u,v,1.55,.42,3.0,.50,trim);block(u,v,.18,.65,.24,.72,trim);const q=bishopQuadAt(u,v);circles.push({x:q[0],z:q[1],r:.38,kind:'bishop-arcade-column'});}
   for(let i=0;i<3;i++)arch(e,(i+.5)*width,.08,width-.54,3.76,trim,0);
   e.block(e.length/2,4.04,e.length+.3,.5,.55,trim,0);
  }
  polygon(p,4.28,.20,trim);roof(p,0,53.4,61.7,4.48,2.0,false);return true;
 }
 polygon(p,-3.8,plan.eave+3.8,brick);polygon(p,plan.eave,0,plan.modern?'#636b62':slate);
 if(plan.modern)polygon(p,-.02,1.32,'@campusLimestone');
 for(let i=0;i<p.length;i++){
  const e=edge(p,i);if(e.length<2.1)continue;
  for(const[y,h,d]of[[plan.eave-.15,.18,.22],[plan.eave+.08,.19,.45]])e.block(e.length/2,y,e.length+.12,h,d,trim,.13);
  if(!plan.modern)for(let a=.4;a<e.length;a+=.66)e.block(a,plan.eave-.33,.14,.20,.22,trim,.14);
  const bays=Math.max(1,Math.round(e.length/(plan.modern?3.8:3.25))),gap=e.length/bays;
  for(let k=0;k<bays;k++)for(let row=0;row<plan.rows;row++){
   const u=(k+.5)*gap;if(i===plan.front&&row===0&&Math.abs(u-plan.entry.u)<1.45)continue;
   const y=plan.modern?1.0+row*3.0:1.5+row*3.12;sash(e,u,y,plan.modern?1.23:1.06,plan.modern?1.72:1.86,plan.modern&&row>0);
   if(plan.name==='DEMAREST'&&row===1)for(const side of[-1,1])e.block(u+side*.78,y,.34,1.87,.07,trim,.14);
  }
  if(!plan.modern){for(const u of[.18,e.length-.18])for(let y=.35;y<plan.eave-.4;y+=.5)e.block(u,y,.34,.22,.12,'@campusBrick',.12);}
  if(e.length>7)for(const u of[.38,e.length-.38])e.block(u,plan.eave/2,.065,plan.eave,.08,dark,.2);
 }
 if(plan.roof==='wessels')roof(p,0,7.7,21.95,7.5,4.6);
 if(plan.roof==='leupp')roof(p,1,29.9,42.85,7.5,4.6);
 if(plan.roof==='pell')roof(p,0,49.25,62.9,10.8,3.1);
 if(plan.roof==='hegeman'){
  const lp=p.map(q=>bishopQuadLocal(...q));for(const[poly,axis,min,max]of[[clip(lp,1,-31.7,false),1,-43.4,-31.7],[clip(lp,1,-31.7,true),0,51.65,63.2]])if(poly.length>2)roof(poly.map(q=>bishopQuadAt(...q)),axis,min,max,10.8,1.8,false);
 }
 if(plan.roof==='demarest'){
  const lp=p.map(q=>bishopQuadLocal(...q)),u0=Math.min(...lp.map(q=>q[0])),u1=Math.max(...lp.map(q=>q[0])),v0=Math.min(...lp.map(q=>q[1])),v1=Math.max(...lp.map(q=>q[1]));
  // U-shaped roof follows three clipped wings; courtyard stays open.
  const back=clip(lp,1,v1-11,true),side=clip(lp,1,v1-11,false);
  roof(back.map(q=>bishopQuadAt(...q)),1,v1-11,v1,plan.eave,2.9,false);
  for(const [min,max]of[[u0,u0+11],[u1-11,u1]]){const part=clip(clip(side,0,min,true),0,max,false);if(part.length>2)roof(part.map(q=>bishopQuadAt(...q)),0,min,max,plan.eave,3,false);}
  const cu=(u0+u1)/2,cv=v1-5.5,q=bishopQuadAt(cu,cv),angle=Math.atan2(-U[1],U[0]);
  const drum=new THREE.CylinderGeometry(1.3,1.45,1.15,8);drum.rotateY(angle);drum.translate(q[0],16,q[1]);add(drum,trim);const tower=new THREE.CylinderGeometry(1.08,1.08,2.55,8);tower.rotateY(angle);tower.translate(q[0],17.8,q[1]);add(tower,glass);
  for(let i=0;i<8;i++){const a=i*Math.PI/4+angle;box(q[0]+Math.cos(a)*1.09,17.8,q[1]+Math.sin(a)*1.09,.11,2.65,.11,trim,a);}
  const cap=new THREE.ConeGeometry(1.5,1.3,8);cap.rotateY(angle);cap.translate(q[0],19.75,q[1]);add(cap,'#7b8983');beam([q[0],20.3,q[1]],[q[0],21.1,q[1]],.035,dark);
 }
 if(['wessels','leupp'].includes(plan.roof)){
  for(let i=0;i<p.length;i++){const e=edge(p,i),A=bishopQuadLocal(...e.point(0)),B=bishopQuadLocal(...e.point(e.length));if(e.length<12||((plan.roof==='wessels'?Math.abs(A[0]-B[0]):Math.abs(A[1]-B[1]))>.5))continue;
   const n=Math.max(2,Math.round(e.length/5.7));for(let k=0;k<n;k++)dormer(e,(k+.5)*e.length/n,plan.eave);
  }
 }
 // A readable building-specific entrance and name. Closed interior doors are
 // intentional; no invisible opening or invented internal route is offered.
 const e=edge(p,plan.front),mid=plan.entry.u;e.block(mid,1.2,1.8,2.3,.08,dark,.18);
 for(const s of[-1,1])e.block(mid+s*.46,1.28,.79,1.85,.07,glass,.24);
 if(!plan.modern){arch(e,mid,.1,2.2,3.1);e.block(mid,3.45,3,.27,.42,trim,.22);}else e.block(mid,2.6,2.8,.18,1.15,trim,.42);
 const label=e.point(Math.min(e.length-2.2,mid+3.2),.30);sign(plan.name,label[0],plan.modern?3.15:4.05,label[1],Math.min(3.3,plan.name.length*.34),e.normal,trim);
 // Restrained chimney volumes complete the roof silhouette; positions estimated.
 if(!plan.modern){const center=p.reduce((a,q)=>[a[0]+q[0]/p.length,a[1]+q[1]/p.length],[0,0]);for(const fraction of[.2,.78]){const q=e.point(e.length*fraction,-3.2);if(inside(...q,p)){box(q[0],plan.eave+2.4,q[1],.9,2.8,1.15,brick,e.angle);box(q[0],plan.eave+3.85,q[1],1.08,.15,1.32,trim,e.angle);}}}
 return true;
}
