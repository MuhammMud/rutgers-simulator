import test from 'node:test';
import assert from 'node:assert/strict';
import {STARTUP_REGION,intersectsStartupRegion,pointInStartupRegion} from '../src/startup-region.js';
const pointBounds=(x,z)=>({minX:x,maxX:x,minZ:z,maxZ:z});
test('user outline includes the core route while deferring the library and outer neighborhood',()=>{
 for(const [x,z] of [[-36,18],[-60,43],[-392.706,-402.521],[-11,-202],[135,142]]){
  assert.equal(pointInStartupRegion(x,z),true,`Core place ${x},${z}`);
  assert.equal(intersectsStartupRegion(pointBounds(x,z)),true);
 }
 assert.equal(pointInStartupRegion(-448.162,-550.712),false);
 assert.equal(intersectsStartupRegion(pointBounds(-448.162,-550.712)),false);
 assert.equal(intersectsStartupRegion(pointBounds(-600,-50)),false);
});
test('full batch bounds account for crossings, enclosure and boundary contact',()=>{
 assert.equal(intersectsStartupRegion(null),true);
 assert.equal(intersectsStartupRegion({minX:-700,maxX:300,minZ:-800,maxZ:300},0),true);
 // Thin horizontal strip crosses the region without containing a trace vertex
 // or placing any rectangle corner inside the polygon.
 assert.equal(intersectsStartupRegion({minX:-700,maxX:300,minZ:-100,maxZ:-99},0),true);
 const [x,z]=STARTUP_REGION[0];
 assert.equal(intersectsStartupRegion(pointBounds(x,z),0),true);
 assert.equal(pointInStartupRegion(x,z),true);
 assert.equal(intersectsStartupRegion({minX:-800,maxX:-750,minZ:300,maxZ:350},0),false);
});
