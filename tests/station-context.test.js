import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {planStationContext,buildStationShell,addStationContext,STATION_RAIL_Y,STATION_PLATFORM_Y} from '../src/station-context.js';
import {inside,BOUNDS} from '../src/physics.js';
const source=JSON.parse(fs.readFileSync(new URL('../public/data/gateway-context.json',import.meta.url)));
const ways=source.features.filter(w=>w.type==='way'),terrain={heightAt:()=>0};
test('Station context preserves source XY and source street portals, with bounded elevated tracks',()=>{
 const before=JSON.stringify(ways),plan=planStationContext({ways,terrain});assert.equal(JSON.stringify(ways),before);assert.equal(plan.railY,STATION_RAIL_Y);assert.equal(plan.platformY,STATION_PLATFORM_Y);assert.ok(plan.tracks.length>=4);assert.ok(plan.collisionPolys.length>0);
 for(const t of plan.tracks)for(const p of[t.a,t.b])assert.ok(p[0]>=85-.001&&p[0]<=255+.001&&p[1]>=160-.001&&p[1]<=370+.001);
 for(const w of ways.filter(w=>[374622081,11671955].includes(w.id)))for(let i=1;i<w.points.length;i++)for(let t=0;t<=1;t+=.05){const a=w.points[i-1],b=w.points[i],q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];assert.equal(plan.collisionPolys.some(p=>inside(...q,p)),false,'Somerset Street stays clear');}
 const t=plan.tracks.find(t=>t.a[1]<255&&t.b[1]>255)||plan.tracks[0];assert.ok(plan.exclude(...t.a));assert.equal(BOUNDS.maxZ,255);
});
test('Station shells and railway produce finite absolute geometry without moving footprints',()=>{
 const plan=planStationContext({ways,terrain}),polys=[];let count=0;
 const api={stationPlan:plan,polys,add(g){count++;assert.equal(g.userData.grounded,true);assert.ok(g.attributes.uv);for(const a of Object.values(g.attributes))assert.ok([...a.array].every(Number.isFinite));g.dispose();}};
 for(const b of ways.filter(w=>[277741597,277741598].includes(w.id))){const before=JSON.stringify(b.points);assert.equal(buildStationShell(b,api),true);assert.equal(JSON.stringify(b.points),before);assert.ok(b.stationContextStudy.sourceXY);}
 addStationContext(plan,api);assert.ok(count>100&&count<2000);assert.equal(polys.length,plan.collisionPolys.length);
});
