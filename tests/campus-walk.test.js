import test from 'node:test';
import assert from 'node:assert/strict';
import {CAMPUS_ARRIVAL,WALK_PATH,WALK_STOPS,createCampusWalk,advanceCampusWalk,campusWalkGuidance} from '../src/campus-walk.js';

test('discovery walk advances in order, once, without accepting distant stops',()=>{
 const w=createCampusWalk();assert.equal(advanceCampusWalk(w,WALK_PATH[4]),null);assert.equal(w.stage,0);
 for(const stop of WALK_STOPS){assert.equal(advanceCampusWalk(w,WALK_PATH[stop.point]),stop);advanceCampusWalk(w,WALK_PATH[stop.point]);}
 assert.deepEqual(w.discovered,['murray','rest','milledoler']);assert.equal(w.stage,3);assert.equal(campusWalkGuidance(w,WALK_PATH[4],0).complete,true);
});
test('guidance follows the source path bend and respects free exploration',()=>{
 const w=createCampusWalk();let g=campusWalkGuidance(w,CAMPUS_ARRIVAL,CAMPUS_ARRIVAL.yaw);assert.ok(Math.abs(g.turn)<.001);assert.ok(g.distance>30&&g.distance<40);
 advanceCampusWalk(w,WALK_PATH[1]);advanceCampusWalk(w,WALK_PATH[2]);g=campusWalkGuidance(w,WALK_PATH[2],0);
 assert.deepEqual(g.waypoint,WALK_PATH[3],'guide includes the bend, rather than cutting directly across the lawn');
 advanceCampusWalk(w,WALK_PATH[3]);assert.deepEqual(campusWalkGuidance(w,WALK_PATH[3],0).waypoint,WALK_PATH[4]);
 w.enabled=false;assert.equal(advanceCampusWalk(w,WALK_PATH[4]),null);assert.equal(campusWalkGuidance(w,WALK_PATH[4],0),null);
});
