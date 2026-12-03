import test from 'node:test';
import assert from 'node:assert/strict';
import {isUnderground,isGroundBuilding} from '../src/map-semantics.js';
import fs from 'node:fs';
const data=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url)));
const way=id=>data.elements.find(e=>e.id===id);
test('actual Route 18 tunnels must not become surface streets',()=>{
 for(const id of [38209479,432348489])assert.equal(isUnderground(way(id)),true);
 assert.equal(isUnderground({tags:{tunnel:'building_passage'}}),false);
 assert.equal(isUnderground({tags:{layer:'-1'}}),false);
});
test('elevated Pell/Hegeman connection does not block the ground footprint',()=>{
 assert.equal(isGroundBuilding(way(1450694089)),false);
 assert.equal(isGroundBuilding(way(251381951)),true);
 assert.equal(isGroundBuilding({tags:{building:'yes',min_height:'4'}}),false);
});
