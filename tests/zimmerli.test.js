import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {project,blocked,inside,segmentDistance} from '../src/physics.js';
import {planZimmerli,buildZimmerli} from '../src/zimmerli-landmark.js';
import {planZimmerliTerrace,addZimmerliTerrace} from '../src/zimmerli-terrace.js';
import {createWalkSurfaces} from '../src/walk-surfaces.js';
const ways=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url))).elements.filter(e=>e.geometry).map(e=>({...e,points:e.geometry.map(project)}));
const building=ways.find(e=>e.id===251382381),model=planZimmerli(building),terrain={heightAt:()=>-3.44,baseHeightForBuilding:()=>-3.36};
function fixture(){const circles=[],geometry=[],api={circles,box(...a){assert(a.slice(0,6).every(Number.isFinite));assert(a.slice(3,6).every(v=>v>0));},polygon(p,y,h){assert(p.flat().every(Number.isFinite));assert(h>=0);},sign(){},add(g){assert([...g.attributes.position.array].every(Number.isFinite));geometry.push(g);}};return{circles,geometry,api};}
test('Zimmerli preserves source outline and opens a real canopy pocket',()=>{
 const b=structuredClone(building),before=JSON.stringify(b.points),f=fixture();assert(buildZimmerli(b,f.api));assert.equal(JSON.stringify(b.points),before);
 assert.deepEqual(model.origin,building.points[23]);assert(!blocked(...model.at(0,-1.5),b.groundFootprints,[],.38));
 for(const q of model.ground)assert(inside(...q,model.points)||model.points.some((a,i)=>segmentDistance(...q,a,model.points[(i+1)%model.points.length])<1e-5));
});
test('Zimmerli stairs and ramp provide traversable continuous routes clear of scenery',()=>{
 const plan=planZimmerliTerrace({ways,terrain}),f=fixture();addZimmerliTerrace(plan,f.api);const walk=createWalkSurfaces(plan.surfaces,{baseHeightAt:terrain.heightAt});
 for(const path of plan.paths)for(let j=1;j<path.points.length;j++){
  const a=path.points[j-1],b=path.points[j];assert(walk.canTraverse(...a,...b),path.id+' height jump');
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.2);
  for(let k=0;k<=n;k++){if(j===path.points.length-1&&k/n>.9)continue;const q=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n];assert(!blocked(...q,[model.ground],f.circles,.38),path.id+' obstacle');}
 }
 assert(Math.abs(walk.heightAt(...model.at(0,1.5))-plan.top)<1e-8);
});
test('Terrace keeps adjacent Voorhees clear and rendered treads match support elevations',()=>{
 const plan=planZimmerliTerrace({ways,terrain}),voorhees=ways.find(e=>e.tags.name==='Voorhees Hall');
 for(const s of plan.surfaces){for(const v of s.vertices)assert(!inside(v[0],v[2],voorhees.points));if(s.id.includes('tread')){const u=(s.u0+s.u1)/2,d=(s.d0+s.d1)/2;assert(s.vertices.every(v=>Math.abs(v[1]-s.height(u,d))<1e-9));}}
 const ramp=plan.surfaces.filter(s=>s.id==='ramp-lower'||s.id==='ramp-upper');assert(ramp.every(s=>Math.abs(s.height(s.u1,5)-s.height(s.u0,5))/(s.u1-s.u0)<1/12));
});
test('Coarse terrain stays below stair treads while exact walk heights remain unchanged',()=>{
 const plan=planZimmerliTerrace({ways,terrain}),walk=createWalkSurfaces(plan.surfaces,{baseHeightAt:terrain.heightAt});
 for(const s of plan.surfaces.filter(s=>s.id.includes('tread')||s.id==='middle-landing'||s.id==='upper-landing')){
  const u=(s.u0+s.u1)/2,d=(s.d0+s.d1)/2,q=plan.at(u,d),h=s.height(u,d);
  assert(plan.heightAt(...q)<=h-.4199);assert(Math.abs(walk.heightAt(...q)-h)<1e-8);
 }
 const outside=plan.at(-4.4,6.5);assert(plan.heightAt(...outside)<=terrain.heightAt(...outside));
});
test('Hamilton source footway is clipped locally without removing the rest of its route',()=>{
 const plan=planZimmerliTerrace({ways,terrain}),source=ways.find(w=>w.id===961788937),before=JSON.stringify(source.points),parts=plan.pathRenderOverrides.get(source.id);
 assert(parts?.length>=2);assert.deepEqual(parts[0][0],source.points[0]);assert.deepEqual(parts.at(-1).at(-1),source.points.at(-1));assert.equal(JSON.stringify(source.points),before);
 for(const part of parts)for(let i=1;i<part.length;i++)for(let t=0;t<=1;t+=.05){const a=part[i-1],b=part[i],q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];assert(!plan.exclude(...q),'source centreline still over authored terrace');}
});
test('Visible upper-landing guard continues the stair rail and blocks the entire exposed edge',()=>{
 const plan=planZimmerliTerrace({ways,terrain}),f=fixture();addZimmerliTerrace(plan,f.api);
 const guard=plan.rails.find(r=>r.id==='upper-landing-guard'),ret=plan.rails.find(r=>r.id==='upper-landing-return');
 assert(guard?.mesh&&ret?.mesh);assert.deepEqual(guard.a,[-3.67,2.35]);assert.deepEqual(guard.c,ret.a);
 assert.equal(guard.ha,plan.top);assert.equal(guard.hc,plan.top);
 // Check between visible posts as well as at their centres: the original
 // post-only collision left these intervals passable despite the top rail.
 for(const r of plan.rails){const a=plan.at(...r.a),b=plan.at(...r.c),n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.11);
  for(let k=0;k<=n;k++){const q=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n];assert(blocked(...q,[],f.circles,.38),'gap in visible rail');}
 }
 const clear=plan.at(-2.7,1.2);assert(!blocked(...clear,[model.ground],f.circles,.38),'guard narrows the upper landing unnecessarily');
});

test('Garden-facing landing perimeter has visible guards through to the door wall and terrace end',()=>{
 const plan=planZimmerliTerrace({ways,terrain}),f=fixture();addZimmerliTerrace(plan,f.api);
 const pocket=plan.surfaces.find(s=>s.id==='entry-pocket'),landing=plan.surfaces.find(s=>s.id==='upper-landing'),terrace=plan.surfaces.find(s=>s.id==='terrace');
 // Derive the previously uncovered garden boundary from the walking surfaces,
 // rather than checking only the rails that happen to have been constructed.
 const edges=[[[pocket.u1,pocket.d0],[pocket.u1,pocket.d1]],[[pocket.u1,landing.d0],[landing.u1,landing.d0]],[[terrace.u0,terrace.d0],[terrace.u1,terrace.d0]]];
 for(const [a,b] of edges)for(let t=0;t<=1;t+=.025){const q=plan.at(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);
  assert(plan.rails.some(r=>r.mesh&&segmentDistance(...q,plan.at(...r.a),plan.at(...r.c))<.13),'unguarded garden edge');
  assert(blocked(...q,[],f.circles,.38),'visible guard must stop movement');
 }
 const door=plan.at(0,-3.1);assert(!blocked(...door,[model.ground],f.circles,.38),'door approach stays open');
});
