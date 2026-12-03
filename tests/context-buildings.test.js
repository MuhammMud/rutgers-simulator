import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildContext} from '../src/context-buildings.js';
import {project} from '../src/physics.js';

const source=JSON.parse(readFileSync(new URL('../public/data/osm.json',import.meta.url))).elements.find(e=>e.id===251382210);
const deck={...source,points:source.geometry.map(project)};
function render(tags){
 const calls=[];
 buildContext({...deck,tags},{polygon:(...a)=>calls.push(['polygon',...a]),box:(...a)=>calls.push(['box',...a]),add:(g,c)=>{calls.push(['mesh',c]);g.dispose();},roads:[]});
 return calls;
}
test('College Avenue multi-storey garage renders as a parking deck, not a service shed',()=>{
 assert.equal(deck.tags.building,'garage');assert.equal(deck.tags.parking,'multi-storey');
 assert.deepEqual(render(deck.tags),render({...deck.tags,building:'parking'}));
 const body=render(deck.tags).find(c=>c[0]==='polygon');
 assert.ok(body[3]>6,'Fallback deck should have multiple levels; height remains provisional');
});
test('Multi-storey use preserves supplied height and level tags',()=>{
 const calls=render({...deck.tags,height:'12.4','building:levels':'4'});
 const body=calls.find(c=>c[0]==='polygon');
 assert.equal(body[3],12.4);
 assert.deepEqual(calls,render({...deck.tags,building:'parking',height:'12.4','building:levels':'4'}));
});

test('Elevated building link retains its outline above a clear ground plane',()=>{
 const bridgeSource=JSON.parse(readFileSync(new URL('../public/data/osm.json',import.meta.url))).elements.find(e=>e.id===1450694089);
 const bridge={...bridgeSource,points:bridgeSource.geometry.map(project)};
 const renderBridge=tags=>{
  const calls=[];
  buildContext({...bridge,tags},{polygon:(...a)=>calls.push(a),box:()=>assert.fail('No ground-level facade fixtures on elevated link'),add:g=>g.dispose(),roads:[]});
  return calls;
 };
 const basic=renderBridge(bridge.tags);
 assert.deepEqual(basic[0][0],bridge.points);
 assert.equal(basic[0][1],3.3,'Unsupplied clearance stays explicitly provisional');
 assert.equal(basic[0][2],3.3);
 const measured=renderBridge({...bridge.tags,min_height:'4.5',height:'8'});
 assert.equal(measured[0][1],4.5);assert.equal(measured[0][2],3.5);
 const levels=renderBridge({...bridge.tags,'building:min_level':'2'});
 assert.equal(levels[0][1],6.6);
});
