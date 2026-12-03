import test from 'node:test';
import assert from 'node:assert/strict';
import {createMapPlaces,canonicalPlaceId,COLLEGE_AVENUE_AXIS} from '../src/map-places.js';
const at=(name,x,z)=>({name,x,z,yaw:.2,pitch:.1,description:'Preserved description'});
test('public map collapses review cameras into one landmark without mutating originals',()=>{
 const places={bookstore:at('Clock',79,218),bookstoreWalk:at('Café promenade',85,240),yard:at('Yard',-60,43),yardSteps:at('Yard steps',-61,50),yardPromenade:at('Yard shops',-39,52),library:at('Library',-480,-524),libraryCourt:at('Entrance',-423,-570),libraryColonnade:at('Colonnade',-448,-550),lot30:at('Parking',-509,-313)};
 const before=JSON.stringify(places),result=createMapPlaces(places);
 assert.deepEqual(Object.keys(result),['bookstore','yard','library']);assert.equal(result.library.name,'Alexander Library');assert.equal(result.yard.name,'The Yard');assert.equal(JSON.stringify(places),before);
 assert.equal(canonicalPlaceId('libraryCourt'),'library');assert.equal(canonicalPlaceId('yardSteps'),'yard');assert.equal(canonicalPlaceId('lot30'),null);
});
test('bookstore is first and remaining numbers follow the College Avenue axis',()=>{
 const places={library:at('a',-480,-524),scott:at('b',-36,18),bookstore:at('c',79,218),hillel:at('d',-122,-99),gym:at('e',-380,-434),bishopQuad:at('f',-140,-427)};
 const entries=Object.entries(createMapPlaces(places));assert.equal(entries[0][0],'bookstore');
 const along=p=>(p.x-79)*COLLEGE_AVENUE_AXIS.x+(p.z-218)*COLLEGE_AVENUE_AXIS.z;
 entries.forEach(([,p],i)=>{assert.equal(p.mapNumber,i+1);if(i>1)assert.ok(along(p)>=along(entries[i-1][1]));});
 assert.ok(entries.some(([id])=>id==='hillel'));assert.ok(entries.some(([id])=>id==='bishopQuad'));
 assert.deepEqual(createMapPlaces(places),createMapPlaces(Object.fromEntries(Object.entries(places).reverse())));
});
test('missing canonical viewpoint falls back to a reviewed alias and invalid coordinates are omitted',()=>{
 const result=createMapPlaces({libraryCourt:at('Court',-423,-570),scott:at('Invalid',NaN,0)});
 assert.equal(result.library.sourcePlaceId,'libraryCourt');assert.equal(result.library.x,-423);assert.equal(result.scott,undefined);
 assert.equal(canonicalPlaceId('academicWest'),'academic');assert.equal(canonicalPlaceId('bishopArcade'),'bishopQuad');
});
