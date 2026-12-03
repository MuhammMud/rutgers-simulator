import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {project,blocked} from '../src/physics.js';
import {createTerrain} from '../src/terrain.js';
import {queensContextAccess} from '../src/queens-context-access.js';
import {planOldQueens} from '../src/old-queens.js';
import {planKirkpatrick} from '../src/kirkpatrick.js';
import {planQueensApproaches,addQueensApproaches} from '../src/queens-approaches.js';
import {createWalkSurfaces} from '../src/walk-surfaces.js';
const ways=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url))).elements.filter(e=>e.geometry).map(e=>({...e,points:e.geometry.map(project)}));
const old=ways.find(w=>w.id===251382204),chapel=ways.find(w=>w.id===251381943),oldModel=planOldQueens(old),chapelModel=planKirkpatrick(chapel);
old.terrainGradeReview=chapel.terrainGradeReview=true;old.terrainFoundationMode=chapel.terrainFoundationMode='natural';old.terrainAnchorPoint=oldModel.anchor;chapel.terrainAnchorPoint=chapelModel.front.point(chapelModel.front.length/2,1.5);
const context=ways.filter(b=>[251381757,251382376,251382275].includes(b.id));for(const b of context){b.terrainFoundationMode='natural';b.terrainGradeReview=true;b.terrainAnchorPoint=queensContextAccess(b).anchor;}
const terrain=createTerrain(JSON.parse(fs.readFileSync(new URL('../public/data/terrain.json',import.meta.url))),[old,chapel,...context]);
function fixture(){const before=JSON.stringify(ways),p=planQueensApproaches({ways,terrain}),circles=[];addQueensApproaches(p,{circles,box(...a){assert(a.slice(0,6).every(Number.isFinite));assert(a.slice(3,6).every(v=>v>0));},add(g){assert([...g.attributes.position.array].every(Number.isFinite));}});assert.equal(JSON.stringify(ways),before);return{p,circles,walk:createWalkSurfaces(p.surfaces,{baseHeightAt:p.heightAt})};}
test('Queens approaches preserve mapping and share model floor thresholds',()=>{const{p}=fixture();assert.equal(p.entries.length,11);for(const e of p.entries){const model=e.buildingId===old.id?oldModel:chapelModel;const threshold=({251381757:1.55,251382376:.32,251382275:.24})[e.buildingId]??(e.buildingId===old.id?model.entries.find(x=>'old-queens-'+x.key===e.id).threshold:model.floor);assert(Math.abs(e.top-terrain.baseHeightForBuilding(ways.find(w=>w.id===e.buildingId))-threshold)<1e-8);}assert(p.roadRenderOverrides.has(201339663));});
test('Every authored stair and returning ramp route is continuous and unobstructed',()=>{const{p,circles,walk}=fixture();for(const path of p.paths){for(let i=1;i<path.points.length;i++){const a=path.points[i-1],b=path.points[i];assert(walk.canTraverse(...a,...b),path.id+' height jump');const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.12);for(let k=0;k<=n;k++){const q=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n];assert(!blocked(...q,[],circles,.38),path.id+' rail obstruction');}}}const front=p.entries.find(e=>e.id==='kirkpatrick-front');for(let d=front.door+.5;d<front.end+.5;d+=.1)assert(!blocked(...front.at(0,d),chapelModel.groundFootprints,[],.38),'porch arcade blocked');});
test('Treads remain above underfill and lawn circle has no invisible square',()=>{const{p,walk}=fixture();for(const s of p.surfaces.filter(s=>s.id.includes('tread'))){const u=(s.u0+s.u1)/2,d=(s.d0+s.d1)/2,q=s.at(u,d);assert(p.heightAt(...q)<=s.height(u,d)-.419);assert(Math.abs(walk.heightAt(...q)-s.height(u,d))<1e-7);}const circle=p.circles[0],q=[circle.point[0]+2.8,circle.point[1]+2.8];assert(!p.exclude(...q));assert(Math.abs(p.heightAt(...q)-terrain.heightAt(...q))<1e-8);assert(p.exclude(...circle.point));});
test('Local lawn grading eases back to source ground at longitudinal bounds',()=>{const{p}=fixture();for(const zone of p.zones){for(const d of[zone.d0,zone.d1]){const u=zone.width/2+zone.shoulder*.7,a=zone.at(u,d-.001),b=zone.at(u,d+.001);assert(Math.abs(p.heightAt(...a)-p.heightAt(...b))<.02,zone.id+' longitudinal seam');}}});
