import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {planYard} from '../src/yard-landmark.js';
import {inside,project} from '../src/physics.js';
test('Yard wing subdivision preserves the mapped footprint and open courtyard',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url)));
 const source=data.elements.find(e=>e.tags.name==='Sojourner Truth Apartments');
 const points=source.geometry.map(project),before=JSON.stringify(points);
 const volumes=planYard({...source,points}).wings.map(wing=>wing.points);
 assert.equal(volumes.length,3);
 for(let x=-123;x<-24;x+=.75)for(let z=3;z<96;z+=.75){
  assert.equal(volumes.some(p=>inside(x,z,p)),inside(x,z,points),`footprint differs at ${x}, ${z}`);
 }
 assert.equal(JSON.stringify(points),before,'source geometry must not change');
 assert.equal(volumes.some(p=>inside(-60,43,p)),false,'courtyard spawn stays outside all rendered wings');
});
