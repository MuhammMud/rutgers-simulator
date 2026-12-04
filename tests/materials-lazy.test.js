import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createMaterials} from '../src/materials.js';

test('material requests defer texture painting and preserve baseline art out of order',()=>{
 const previous=globalThis.document;let canvases=0;
 globalThis.document={createElement:()=>{
  canvases++;const trace=createHash('sha256');
  const record=(type,args)=>trace.update(JSON.stringify([type,args]));
  const context=new Proxy({}, {set(o,k,v){record(k,v);o[k]=v;return true;},get(o,k){if(k in o)return o[k];return(...args)=>{record(k,args);if(k.startsWith('create'))return {addColorStop:(...a)=>record('addColorStop',a)};};}});
  return {getContext:()=>context,trace:()=>trace.digest('hex')};
 }};
 try{
  const mat=createMaterials();assert.equal(canvases,0);
  mat('#123456');mat('@mallWalk0');assert.equal(canvases,0);
  // Paint-command hashes captured from the original desktop texture generator.
  // Request late-palette bark first to catch accidental order-dependent seeds.
  const expected={'@bark':'ccebb5e9f0f5b1c39c3a3e133ece5cdaa909552cb0e63dffc4e549509c00723b','@brickScott':'c4877c9642d16bfdd0d3f9f9476c60a57e0116adfbb62435e043d71841b3f4ee'};
  for(const [key,hash]of Object.entries(expected)){
   const material=mat(key);assert.equal(material.map.image.trace(),hash);
   assert.equal(mat(key),material,'material and texture should be cached');
  }
  assert.equal(canvases,2,'only requested texture families are painted');
 }finally{globalThis.document=previous;}
});
