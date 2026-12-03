import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {createRouteLandmarks} from '../src/route-landmarks.js';
import {project} from '../src/physics.js';

test('Winants keeps its mapped outline and current six-column entrance with finite geometry',()=>{
 const source=JSON.parse(fs.readFileSync(new URL('../public/data/osm.json',import.meta.url))).elements.find(b=>b.id===251382394);
 const b={...source,points:source.geometry.map(project)},original=structuredClone(b.points),geometry=[],polygons=[],circles=[];
 const api={circles,sign(){},add(g,material){geometry.push({g,material});},box(x,y,z,w,h,d,material,rotation=0){const g=new THREE.BoxGeometry(w,h,d);g.rotateY(rotation);g.translate(x,y,z);this.add(g,material);},polygon(p,y,h,material){polygons.push({p,y,h,material});}};
 // API helpers are standalone in the actual world, so bind the test collector.
 api.box=api.box.bind(api);
 const model=createRouteLandmarks(api);assert.equal(model.build({id:-1}),false);assert.equal(model.build(b),true);
 assert.deepEqual(b.points,original,'model must not rewrite mapped source points');
 assert.deepEqual(polygons[0].p,original.slice(0,-1),'main body follows the entire mapped outline');
 assert.equal(circles.filter(c=>c.kind==='architecture-column').length,6,'current reference has six slender entrance columns');
 assert.ok(geometry.length>100);
 let minY=Infinity,maxY=-Infinity;for(const {g}of geometry){for(const value of g.attributes.position.array)assert.ok(Number.isFinite(value));g.computeBoundingBox();minY=Math.min(minY,g.boundingBox.min.y);maxY=Math.max(maxY,g.boundingBox.max.y);}
 assert.ok(minY>=-.01&&maxY<19,'current pediment stays below 19m; no historic clock tower');
 for(const {g,material}of geometry.filter(p=>p.material==='@campusSlate')){const n=g.attributes.normal;for(let i=0;i<n.count;i++)assert.ok(n.getY(i)>0,'hipped roof triangles face upward');}
});
