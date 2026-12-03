import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createTerrain} from '../src/terrain.js';
const grid=(fn)=>({datumM:19.091,bounds:{minX:-20,maxX:40,minZ:-20,maxZ:40},columns:61,rows:61,stepX:1,stepZ:1,heightScale:.01,heights:Array.from({length:61*61},(_,i)=>Math.round(fn(i%61-20,Math.floor(i/61)-20)*100))});
const building=(id,x,z,w=6,d=6)=>({id,tags:{building:'yes'},points:[[x,z],[x+w,z],[x+w,z+d],[x,z+d],[x,z]]});
test('source-grid sampling preserves coordinates, negative lows and edge fallback',()=>{
 const t=createTerrain(grid((x,z)=>x*.2+z*.1-8));assert.ok(Math.abs(t.rawHeightAt(2.5,3.5)+7.15)<1e-6);assert.equal(t.rawHeightAt(-100,0),t.rawHeightAt(-20,0));assert.equal(t.heightAt(-10,-10),t.rawHeightAt(-10,-10));assert.ok(t.rawHeightAt(-10,-10)<0);assert.equal(t.datumM,19.091);
});
test('rigid foundation has stable anchor and continuously returns to raw terrain',()=>{
 const b=building(1,0,0);b.terrainAnchorPoint=[0,0];const t=createTerrain(grid((x,z)=>x*.2+z*.1),[b]);
 assert.equal(t.baseHeightForBuilding(b),0);assert.equal(t.heightAt(3,3),0);assert.equal(t.heightAt(-.2,3),0);assert.equal(t.heightAt(-6,3),t.rawHeightAt(-6,3));
 for(let x=-6;x<-.01;x+=.025)assert.ok(Math.abs(t.heightAt(x,3)-t.heightAt(x+.025,3))<.025,'No abrupt apron/blend boundary');
});
test('overlapping building falloffs do not switch at a nearest-building seam',()=>{
 const a=building(1,0,0,4,6),b=building(2,10,0,4,6);a.terrainAnchorPoint=[0,0];b.terrainAnchorPoint=[14,0];const t=createTerrain(grid(x=>x*.2),[a,b]);
 let max=0;for(let x=4.4;x<9.6;x+=.01)max=Math.max(max,Math.abs(t.heightAt(x,3)-t.heightAt(x+.01,3)));assert.ok(max<.03);assert.equal(t.heightAt(2,3),t.baseHeightForBuilding(a));assert.equal(t.heightAt(12,3),t.baseHeightForBuilding(b));
});
test('touching foundations share a consistent plateau; elevated roofs do not flatten ground',()=>{
 const a=building(1,0,0,4,6),b=building(2,4,0,4,6),roof=building(3,15,0);roof.tags.building='roof';const t=createTerrain(grid(x=>x*.2),[a,b,roof]);assert.equal(t.baseHeightForBuilding(a),t.baseHeightForBuilding(b));assert.ok(Math.abs(t.heightAt(3.999,3)-t.heightAt(4.001,3))<1e-8);assert.equal(t.heightAt(17,3),t.rawHeightAt(17,3));assert.equal(t.stats.foundationCount,2);
});
test('real terrain preserves source profile evidence without claiming exact stairs',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../public/data/terrain.json',import.meta.url))),t=createTerrain(data);
 assert.equal(data.heights.length,data.columns*data.rows);assert.ok(t.rawHeightAt(200,-600)<-18);assert.ok(t.rawHeightAt(-399.779,-396.956)>t.rawHeightAt(-379.895,-412.6)+1.2);
 for(const p of data.sourceReviewSamples)assert.ok(Math.abs(t.rawHeightAt(p.x,p.z)-p.sourceRelativeM)<.15,`${p.name}: runtime/source comparison`);
});
test('outer context keeps river low and joins the detailed grid continuously',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../public/data/terrain.json',import.meta.url))),t=createTerrain(data);
 assert.ok(t.contextBounds.maxX>1100&&t.contextBounds.minZ<-1500);assert.ok(t.rawHeightAt(300,-300)<-18);
 for(const z of [-600,-300,0,200])assert.ok(Math.abs(t.rawHeightAt(data.bounds.maxX-.0001,z)-t.rawHeightAt(data.bounds.maxX+.0001,z))<.001,'No resolution-boundary jump');
 assert.equal(t.rawHeightAt(1e5,-500),t.rawHeightAt(t.contextBounds.maxX,-500));
});

test('reviewed hillside buildings keep natural grades and a stable architectural datum',()=>{
 const b=building('terraced',0,0,6,20);b.terrainFoundationMode='natural';b.terrainAnchorPoint=[3,10];
 const t=createTerrain(grid((x,z)=>z*.3-3),[b]);
 assert.equal(t.baseHeightForBuilding(b),0);
 for(const [x,z] of [[3,1],[3,19],[-.1,10],[6.1,10]])assert.equal(t.heightAt(x,z),t.rawHeightAt(x,z));
 assert.ok(t.heightAt(3,19)-t.heightAt(3,1)>5);
});


test('reviewed lawn smoothing removes local spikes without flattening the broad slope or changing raw data',()=>{
 const b=building('review',0,0,6,10);b.terrainFoundationMode='natural';b.terrainGradeReview=true;
 const data=grid((x,z)=>x*.06+z*.02+(x===3&&z===3?.7:0));
 const t=createTerrain(data,[b]),raw=createTerrain(data);
 assert.equal(t.rawHeightAt(3,3),raw.rawHeightAt(3,3));
 assert.ok(t.heightAt(3,3)<t.rawHeightAt(3,3)-.3);
 assert.ok(Math.abs(t.heightAt(3,3)-t.rawHeightAt(3,3))<=.450001);
 assert.ok(Math.abs((t.heightAt(5,8)-t.heightAt(1,8))-.24)<.03);
 assert.equal(t.heightAt(30,30),raw.heightAt(30,30));
 for(let x=-14;x<20;x+=.1)assert.ok(Math.abs(t.heightAt(x,8)-t.heightAt(x+.1,8))<.04);
});
