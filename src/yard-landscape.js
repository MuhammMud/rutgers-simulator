// Yard courtyard: source XY retained; local grades/materials/steps photo-informed.
import * as THREE from 'three';
import {inside,segmentDistance} from './physics.js';
import {createLandmarks} from './landmarks.js';
import {clipZimmerliSourcePath} from './zimmerli-terrace.js';
import {addYardTable,addYardBikeRack} from './yard-furniture.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const clean=p=>p.length>2&&Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.01?p.slice(0,-1):p.slice();
function frame(a,b){const len=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/len,(b[1]-a[1])/len],v=[-u[1],u[0]];return{length:len,at:(s,d)=>[a[0]+s*u[0]+d*v[0],a[1]+s*u[1]+d*v[1]],local:(x,z)=>[(x-a[0])*u[0]+(z-a[1])*u[1],(x-a[0])*v[0]+(z-a[1])*v[1]]};}
export function planYardLandscape({ways,terrain,protectedSurfaces=[],sourcePathOverrides=new Map()}){
 const byId=new Map(ways.map(w=>[w.id,w])),main=byId.get(436905035),pavilion=byId.get(436905266),green=byId.get(575566968);
 if(!main||!pavilion||!green)throw new Error('Yard requires source main building, pavilion and village_green');
 const lawn=clean(green.points),body=clean(main.points),pav=clean(pavilion.points),courtyard=[body[10],...body.slice(11,19)],raw=terrain.heightAt;
 const near=(x,z,p,r)=>inside(x,z,p)||p.some((a,i)=>segmentDistance(x,z,a,p[(i+1)%p.length])<r);
 const bounds={minX:Math.min(...courtyard.map(p=>p[0]))-3,maxX:Math.max(...courtyard.map(p=>p[0]))+3,minZ:Math.min(...courtyard.map(p=>p[1]))-3,maxZ:Math.max(...courtyard.map(p=>p[1]))+3};
 const within=(x,z)=>x>=bounds.minX&&x<=bounds.maxX&&z>=bounds.minZ&&z<=bounds.maxZ;
 const protectedAt=(x,z)=>protectedSurfaces.some(s=>{const[u,d]=s.local(x,z);return u>=s.u0&&u<=s.u1&&d>=s.d0&&d<=s.d1;});
 const front=[(lawn[0][0]+lawn[1][0])/2,(lawn[0][1]+lawn[1][1])/2],back=[(lawn[3][0]+lawn[4][0])/2,(lawn[3][1]+lawn[4][1])/2],gradeFrame=frame(front,back),frontH=terrain.rawHeightAt(...front),backH=terrain.rawHeightAt(...back);
 const broad=(x,z)=>{if(!within(x,z)||protectedAt(x,z))return raw(x,z);const[t]=gradeFrame.local(x,z),target=frontH+(backH-frontH)*clamp(t/gradeFrame.length,0,1),dist=Math.min(...courtyard.map((a,i)=>segmentDistance(x,z,a,courtyard[(i+1)%courtyard.length]))),weight=inside(x,z,courtyard)?1:smooth(1-dist/2.5);return raw(x,z)+(target-raw(x,z))*weight;};
 const surfaces=[],rails=[],walls=[],routes=[],clipFrames=[];
 function rect(f,id,u0,u1,d0,d1,height,material='@yardPaving',cut=.11){const h=typeof height==='function'?height:()=>height,s={...f,id,kind:'yard-'+id,u0,u1,d0,d1,height:h,material,cut};s.vertices=[[u0,d0],[u1,d0],[u1,d1],[u0,d1]].map(([u,d])=>{const q=f.at(u,d);return[q[0],h(u,d),q[1]];});surfaces.push(s);return s;}
 function strip(points,width,id,material,customHeight){for(let i=0;i<points.length-1;i++){const f=frame(points[i],points[i+1]),n=Math.ceil(f.length/.8),ss=[];for(let k=0;k<n;k++)ss.push(rect(f,id+'-'+i+'-'+k,k*f.length/n,(k+1)*f.length/n,-width/2,width/2,customHeight||((u,d)=>broad(...f.at(u,d))+.1),material));clipFrames.push({local:f.local,surfaces:ss});}routes.push({id:'yard-'+id,tags:{highway:'footway',source:'Source-aligned Yard approach; photo-informed width and grades'},points});}
 // Source-aligned northern promenade and timber rear boardwalk.
 const north=byId.get(503485633),south=byId.get(589089561);
 strip(north.points.slice(1,3),5.0,'back-boardwalk','@yardBoardwalk');
 strip(north.points.slice(2),4.4,'north-promenade','@yardPaving');
 // South retail promenade follows source589089561. Two short flights and a
 // continuous parallel ramp interpret the separate routes visible in photo05.
 const southPoints=[...south.points].reverse(),lengths=southPoints.slice(1).map((p,i)=>Math.hypot(p[0]-southPoints[i][0],p[1]-southPoints[i][1])),total=lengths.reduce((a,b)=>a+b,0),h0=broad(...southPoints[0])+.1,h1=broad(...southPoints.at(-1))+.1,rise=Math.min(.16,Math.max(.10,(h1-h0)/8)),totalRise=rise*8;
 const flights=[{start:total*.26,count:4},{start:total*.72,count:4}],run=.42;
 const stairHeight=s=>h0+(h1-h0-totalRise)*s/total+flights.reduce((h,f)=>h+clamp(Math.floor((s-f.start)/run)+1,0,f.count)*rise,0);
 let walked=0;
 for(let i=0;i<lengths.length;i++){const f=frame(southPoints[i],southPoints[i+1]),offset=walked,breaks=[0,f.length];for(const flight of flights)for(let k=0;k<=flight.count;k++){const t=flight.start+k*run-offset;if(t>0&&t<f.length)breaks.push(t);}for(let t=.7;t<f.length;t+=.7)breaks.push(t);breaks.sort((a,b)=>a-b);const ss=[];
  for(let k=0;k<breaks.length-1;k++){const a=breaks[k],b=breaks[k+1];if(b-a<.001)continue;const mid=(a+b)/2,hs=stairHeight(offset+mid);ss.push(rect(f,'south-step-walk-'+i+'-'+k,a,b,-2.25,.75,hs));ss.push(rect(f,'south-ramp-'+i+'-'+k,a,b,.82,2.25,(u)=>h0+(h1-h0)*(offset+u)/total));}
  clipFrames.push({local:f.local,surfaces:ss});rails.push({a:f.at(0,.78),b:f.at(f.length,.78),ha:h0+(h1-h0)*offset/total,hb:h0+(h1-h0)*(offset+f.length)/total});walked+=f.length;
 }
 routes.push({id:'yard-south-ramp',tags:{highway:'footway',source:'Mapped promenade with photo-informed stair/parallel-ramp split'},points:southPoints});
 // Paved approach beside the pavilion, a distinct seven-step flight between
 // its north wall and the lawn. Keep the wide street arrival below it open.
 const edge=createLandmarks({}).edge(pav,3),sf=frame(edge.point(0,1.5),edge.point(edge.length,1.5)),top=broad(...sf.at(sf.length,0))+.1,count=7,step=.15,start=sf.length-count*.4,bottom=top-count*step,ss=[];
 ss.push(rect(sf,'screen-lower-landing',0,start,-1,1,bottom));
 for(let k=0;k<count;k++)ss.push(rect(sf,'screen-tread-'+k,start+k*.4,start+(k+1)*.4,-1,1,bottom+(k+1)*step,'@campusLimestone',.25));
 clipFrames.push({local:sf.local,surfaces:ss});rails.push({a:sf.at(start-.3,-1.02),b:sf.at(sf.length,-1.02),ha:bottom,hb:top});
 // Do not extend the rear wall axis through the pavilion's bent front wing.
 // Approach around its north corner, then turn into the side stair lane.
 const frontEdge=createLandmarks({}).edge(pav,2),approachPoints=[frontEdge.point(-4,2.1),frontEdge.point(frontEdge.length-.45,2.1),sf.at(0,0)],approachLengths=approachPoints.slice(1).map((p,i)=>Math.hypot(p[0]-approachPoints[i][0],p[1]-approachPoints[i][1])),approachTotal=approachLengths.reduce((a,b)=>a+b,0),ah=broad(...approachPoints[0])+.1;
 let approachDone=0;for(let i=0;i<approachLengths.length;i++){const offset=approachDone;strip(approachPoints.slice(i,i+2),2.65,'screen-stair-apron-'+i,'@yardPaving',(u)=>ah+(bottom-ah)*smooth((offset+u)/approachTotal));approachDone+=approachLengths[i];}
 // Source lawn boundary includes the granite seating/retaining edge. Leave
 // its northern/top edges low, and keep the screen-side passage outside it.
 for(const i of[0,1,2]){const a=lawn[i],b=lawn[(i+1)%lawn.length];walls.push({a,b,topA:broad(...a)+.31,topB:broad(...b)+.31,width:.36});}
 const le=createLandmarks({}).edge(lawn,2),screenPoint=le.point(le.length*.58,-.45),screen={x:screenPoint[0],z:screenPoint[1],angle:le.normal+Math.PI,width:9.5,height:4.0,bottom:2.2,ground:broad(...screenPoint),source:'Photo-estimated position along source lawn edge2; not a surveyed point'};
 const pavilionPlan={points:pav,anchor:pav[1],base:broad(...pav[1]),roof:4.05,screen};
 // Sample immutable support planes. Terrain remains below authored paths while
 // exact walking support follows their tops; no whole-yard foundation plateau.
 const cells=new Map(),cellSize=4,key=(x,z)=>Math.floor(x/cellSize)+','+Math.floor(z/cellSize);
 for(const s of surfaces){for(let x=Math.floor((Math.min(...s.vertices.map(p=>p[0]))-2.2)/cellSize);x<=Math.floor((Math.max(...s.vertices.map(p=>p[0]))+2.2)/cellSize);x++)for(let z=Math.floor((Math.min(...s.vertices.map(p=>p[2]))-2.2)/cellSize);z<=Math.floor((Math.max(...s.vertices.map(p=>p[2]))+2.2)/cellSize);z++){const k=x+','+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(s);}}
 const atSurface=(x,z)=>{for(const s of cells.get(key(x,z))||[]){const[u,d]=s.local(x,z);if(u>=s.u0-1e-7&&u<=s.u1+1e-7&&d>=s.d0-1e-7&&d<=s.d1+1e-7)return s.height(u,d);}return null;};
 const heightAt=(x,z)=>{if(!within(x,z)||protectedAt(x,z))return raw(x,z);const base=broad(x,z);let h=base;for(const s of cells.get(key(x,z))||[]){const[u,d]=s.local(x,z),cu=clamp(u,s.u0,s.u1),cd=clamp(d,s.d0,s.d1),distance=Math.hypot(u-cu,d-cd);if(distance>2.2)continue;const target=s.height(cu,cd)-.085;h=Math.min(h,base+(target-base)*smooth(1-distance/2.2));}return h;};
 const surfaceHeightAt=(x,z)=>atSurface(x,z)??broad(x,z)+.1;
 // Render-only native grass clearance. A coarse two-metre terrain triangle
 // must not bridge back through the independently tessellated plaza/steps.
 // Walking continues to use heightAt plus the exact authored support surfaces.
 const terrainMeshHeightAt=(x,z)=>{const h=heightAt(x,z);if(!within(x,z)||protectedAt(x,z))return h;const distance=Math.min(...courtyard.map((a,i)=>segmentDistance(x,z,a,courtyard[(i+1)%courtyard.length]))),weight=inside(x,z,courtyard)?1:smooth(1-distance/2.4);return h-.5*weight;};
 const pathRenderOverrides=new Map();for(const w of ways.filter(w=>['footway','path','pedestrian'].includes(w.tags?.highway))){let parts=sourcePathOverrides.get(w.id)??[w.points],changed=false;for(const f of clipFrames){const next=[];for(const p of parts){const out=clipZimmerliSourcePath(p,f.surfaces,f.local,2.4);next.push(...out.segments);changed||=out.changed;}parts=next;}if(changed)pathClosable();function pathClosable(){pathRenderOverrides.set(w.id,parts);}}
 const exclude=(x,z,r=0)=>within(x,z)&&near(x,z,courtyard,Math.max(0,r));
 const placements={tables:[],bikeRacks:[]},ne=createLandmarks({}).edge(lawn,4),be=createLandmarks({}).edge(lawn,3);
 for(const [f,positions]of[[ne,[.25,.5,.76]],[be,[.25,.7]]])for(const t of positions){const q=f.point(f.length*t,1.9);placements.tables.push({x:q[0],z:q[1],angle:f.angle,palette:placements.tables.length%3===0?'scarlet':placements.tables.length%3===1?'cream':'sage',chairs:3});}
 // A frontage rack near the pavilion, outside both pedestrian approach axes.
 placements.bikeRacks.push({x:pav[1][0]+2.9,z:pav[1][1]+1.2,angle:edge.angle,bicycle:true});
 const shrubs=[];for(let u=3;u<le.length-4;u+=2.2){const q=le.point(u,-.85);if(Math.hypot(q[0]-screen.x,q[1]-screen.z)>4.7)shrubs.push({x:q[0],z:q[1],r:.48+(u%3)*.07});}
 return{heightAt,terrainMeshHeightAt,surfaceHeightAt,broadHeightAt:broad,surfaces,pathRenderOverrides,modeledPathIds:new Set(),exclude,placements,pavilionPlan,lawn,courtyard,screen,rails,walls,paths:routes,shrubs,stats:{sourceLawnId:green.id,sourcePavilionId:pavilion.id,pavingSurfaces:surfaces.length,gradeRise:backH-frontH,accuracy:'Source XY; interpreted shallow local flights, screen and materials'}};
}
function absoluteApi(api){const add=(g,c)=>{g.userData.grounded=true;api.add(g,c);},box=(x,y,z,w,h,d,c,r=0)=>{const g=new THREE.BoxGeometry(w,h,d);g.rotateY(r);g.translate(x,y,z);add(g,c);};return{...api,add,box};}
function face(vertices,api,color){const data=[],uv=[],ids=THREE.ShapeUtils.triangulateShape(vertices.map(v=>new THREE.Vector2(v[0],v[2])),[]);for(const tri of ids){let[a,b,c]=tri.map(i=>vertices[i]);if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];for(const p of[a,b,c]){data.push(...p);uv.push(p[0],p[2]);}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(data,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();api.add(g,color);}
export function buildYardPavilion(b,api){if(b.id!==436905266)return false;const p=api.yardPlan.pavilionPlan,A=absoluteApi(api),{edge}=createLandmarks(A),top=p.base+p.roof;
 face(p.points.map(q=>[q[0],top,q[1]]),A,'#8a8778');
 for(let i=0;i<p.points.length;i++){const e=edge(p.points,i),n=Math.ceil(e.length/.65);for(let k=0;k<n;k++){const u=(k+.5)*e.length/n,q=e.point(u),floor=Math.min(api.yardPlan.broadHeightAt(...q),api.yardPlan.heightAt(...q))-.18,h=top-floor;e.block(u,floor+h/2,e.length/n+.015,h,.24,'#aa9475',0);}
  e.block(e.length/2,top-.18,e.length,.34,.36,'#c1ad87',.08);
  const bays=Math.max(1,Math.floor(e.length/2.1));for(let k=0;k<bays;k++){const u=(k+.5)*e.length/bays,q=e.point(u),floor=api.yardPlan.broadHeightAt(...q);if(i===3){e.block(u,top-1.15,e.length/bays-.13,.75,.08,'@glass',.14);}else{const glassTop=top-.6,glassBottom=floor+.12;e.block(u,(glassTop+glassBottom)/2,e.length/bays-.14,glassTop-glassBottom,.09,'@glass',.15);e.block(u,glassBottom+.03,e.length/bays-.1,.06,.13,'#485251',.2);}
   for(const a of[u-e.length/bays/2+.04,u+e.length/bays/2-.04])e.block(a,(floor+top-.4)/2,.07,top-.4-floor,.15,'#485251',.2);
  }
  // Fine vertical timber joints; roof louvers below are an authored detail.
  for(let u=.16;u<e.length;u+=.22)e.block(u,top-.6,.014,.65,.025,'#796a56',.155);
 }
 const q=p.points[1].map((v,i)=>(v+p.points[2][i])/2),e=edge(p.points,1);for(let k=0;k<5;k++)e.block(e.length/2,top+.14+k*.16,e.length-.6,.075,.11,'#9f998a',-.45);
 if(api.sign){const label=()=>api.sign('STARBUCKS',q[0],top-.67,q[1],Math.min(5,e.length-.5),e.normal,null,'Arial','#f6f0df');api.withGroundFrame?api.withGroundFrame('absolute',label):label();}
 b.groundFootprints=[p.points];return true;
}
export function addYardLandscape(plan,api){const A=absoluteApi(api),{box,add}=A;
 // The plaza is paved all the way to the street; lawn and pavilion retain
 // their own exact source outlines. Fine draping keeps stair cuts unobscured.
 const pavementTriangles=[],holes=[plan.lawn,plan.pavilionPlan.points],all=[...plan.courtyard,...holes.flat()],ids=THREE.ShapeUtils.triangulateShape(plan.courtyard.map(p=>new THREE.Vector2(...p)),holes.map(poly=>poly.map(p=>new THREE.Vector2(...p))));
 // Keep a continuous plaza skin beneath the separate stair/ramp surfaces.
 // Repeated rectangle subtraction left cracks at shared edges and bends.
 // Only the actual lawn and pavilion are holes; the smoothed support cut
 // holds this finely sampled skin below the authored treads.
 function pavement(a,b,c,depth=0){const ps=[a,b,c],lens=ps.map((p,i)=>Math.hypot(p[0]-ps[(i+1)%3][0],p[1]-ps[(i+1)%3][1])),i=lens.indexOf(Math.max(...lens));if(lens[i]>.65&&depth<16){const j=(i+1)%3,k=(i+2)%3,m=[(ps[i][0]+ps[j][0])/2,(ps[i][1]+ps[j][1])/2];pavement(ps[i],m,ps[k],depth+1);pavement(m,ps[j],ps[k],depth+1);return;}pavementTriangles.push(ps.map(q=>[q[0],plan.heightAt(...q)+.015,q[1]]));}
 for(const t of ids)pavement(...t.map(i=>all[i]));
 const pv=[],uv=[];for(let [a,b,c]of pavementTriangles){if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];for(const q of[a,b,c]){pv.push(...q);uv.push(q[0],q[2]);}}const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(pv,3));pg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));pg.computeVertexNormals();pg.userData.yardPlaza=true;add(pg,'@yardPaving');
 face(plan.lawn.map(p=>[p[0],plan.broadHeightAt(...p)+.025,p[1]]),A,'@grass');
 for(const s of plan.surfaces){face(s.vertices,A,s.material);if(s.id.includes('tread')||s.id.includes('south-step')){const h=s.vertices[0][1],q=s.at((s.u0+s.u1)/2,(s.d0+s.d1)/2),length=s.u1-s.u0,width=s.d1-s.d0,angle=Math.atan2(s.at(1,0)[0]-s.at(0,0)[0],s.at(1,0)[1]-s.at(0,0)[1]);box(q[0],h-.815,q[1],width,1.6,length,s.material,angle);}}
 function beam(a,b,r,color){const v=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),l=v.length(),g=new THREE.CylinderGeometry(r,r,l,7);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.multiplyScalar(1/l)));g.translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);add(g,color);}
 for(const rail of plan.rails){const n=Math.ceil(Math.hypot(rail.a[0]-rail.b[0],rail.a[1]-rail.b[1])/1.3);for(let i=0;i<=n;i++){const t=i/n,x=rail.a[0]+(rail.b[0]-rail.a[0])*t,z=rail.a[1]+(rail.b[1]-rail.a[1])*t,h=rail.ha+(rail.hb-rail.ha)*t;beam([x,h,z],[x,h+.92,z],.033,'#7f8986');api.circles?.push({x,z,r:.045,kind:'yard-rail'});}beam([rail.a[0],rail.ha+.92,rail.a[1]],[rail.b[0],rail.hb+.92,rail.b[1]],.037,'#89928d');}
 for(const wall of plan.walls){const f=frame(wall.a,wall.b),n=Math.ceil(f.length/.7);for(let i=0;i<n;i++){const t=(i+.5)/n,q=f.at(f.length*t,0),top=wall.topA+(wall.topB-wall.topA)*t,h=.44;box(q[0],top-h/2,q[1],wall.width,h,f.length/n+.02,'@campusBrownstone',Math.atan2(wall.b[0]-wall.a[0],wall.b[1]-wall.a[1]));box(q[0],top+.035,q[1],wall.width+.1,.07,f.length/n+.02,'@campusLimestone',Math.atan2(wall.b[0]-wall.a[0],wall.b[1]-wall.a[1]));}}
 for(const rail of plan.rails){const f=frame(rail.a,rail.b);for(let d=0;d<=f.length;d+=.45){const q=f.at(d,0);api.circles?.push({x:q[0],z:q[1],r:.04,kind:'yard-rail-continuous'});}}
 for(const wall of plan.walls){const f=frame(wall.a,wall.b);for(let d=0;d<=f.length;d+=.4){const q=f.at(d,0);api.circles?.push({x:q[0],z:q[1],r:.19,kind:'yard-seatwall'});}}
 const s=plan.screen,t=[Math.cos(s.angle),-Math.sin(s.angle)];box(s.x,s.ground+s.bottom+s.height/2,s.z,s.width,s.height,.24,'#303c3c',s.angle);
 for(const u of[-.37,-.13,.13,.37]){const x=s.x+t[0]*s.width*u,z=s.z+t[1]*s.width*u,h=plan.broadHeightAt(x,z);box(x,(h+s.ground+s.bottom)/2,z,.17,s.ground+s.bottom-h,.17,'#a4aca4');api.circles?.push({x,z,r:.14,kind:'yard-screen-post'});}
 // Original text artwork keeps the screen readable without redistributing video.
 if(api.sign){const label=()=>api.sign('RUTGERS  ·  THE YARD',s.x+Math.sin(s.angle)*.14,s.ground+s.bottom+s.height/2,s.z+Math.cos(s.angle)*.14,s.width-.5,s.angle,'#a83942','Georgia','#fff0d5');api.withGroundFrame?api.withGroundFrame('absolute',label):label();}
 for(const p of plan.shrubs){const y=plan.broadHeightAt(p.x,p.z);for(let k=0;k<3;k++){const g=new THREE.IcosahedronGeometry(p.r*(.65+k*.08),1);g.scale(1,.66,1);g.translate(p.x+Math.sin(k*2.6)*.25,y+.35,p.z+Math.cos(k*2.6)*.22);add(g,['#5f7751','#71875b','#84946a'][k]);}}
 for(const p of plan.placements.tables){const y=plan.surfaceHeightAt(p.x,p.z);if(api.withGroundFrame)api.withGroundFrame(y,()=>addYardTable(p,api));}
 for(const p of plan.placements.bikeRacks){const y=plan.surfaceHeightAt(p.x,p.z);if(api.withGroundFrame)api.withGroundFrame(y,()=>addYardBikeRack(p,api));}
 return{...plan.stats,tables:plan.placements.tables.length,bikeRacks:plan.placements.bikeRacks.length};
}
