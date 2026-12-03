import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {createLandmarks} from '../src/landmarks.js';
import {scottGroundLayout} from '../src/scott.js';
import {inside,project} from '../src/physics.js';
const load=path=>JSON.parse(fs.readFileSync(new URL(path,import.meta.url)));
const survey=load('../public/data/scott-survey.json');
const manifest=load('../sources/scott-survey/crop-manifest.json');

test('bundled survey crop is complete, matches its manifest, and remains small',()=>{
 const crop=fs.readFileSync(new URL('../sources/scott-survey/scott-crop.laz',import.meta.url));
 assert.equal(crop.toString('ascii',0,4),'LASF');
 assert.deepEqual([crop[24],crop[25]],[1,4]);
 assert.equal(Number(crop.readBigUInt64LE(247)),manifest.cropPointCount);
 assert.ok(manifest.cropPointCount>10000,'enough survey samples for this pilot');
 assert.equal(createHash('sha256').update(crop).digest('hex'),manifest.cropSha256);
 assert.ok(crop.length<2_000_000,'ship the local crop rather than the regional tile');
 assert.ok(crop.readDoubleLE(179)-crop.readDoubleLE(187)<120,'native metre crop width');
 assert.ok(crop.readDoubleLE(195)-crop.readDoubleLE(203)<110,'native metre crop depth');
});

test('Scott model keeps higher volumes recessed behind the low street frontage',()=>{
 const points=survey.selectedRuntimeFootprint.points.map(p=>[...p]),before=JSON.stringify(points);
 const solids=[],vertices=[];
 const api={sign(){},polygon(p,y,h){if(h>0)solids.push({p,y,h});},
  add(g){const p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>9)vertices.push([p.getX(i),p.getZ(i)]);g.dispose();},
  box(x,y,z,w,h,d,key,rot=0){if(y+h/2<=9)return;for(const a of [-1,1])for(const b of [-1,1])vertices.push([x+Math.cos(rot)*a*w/2+Math.sin(rot)*b*d/2,z-Math.sin(rot)*a*w/2+Math.cos(rot)*b*d/2]);}
 };
 const study=createLandmarks(api).scott({points,tags:{name:'Scott Hall'}});
 const e=study.edge,origin=e.point(0,0),n=[Math.sin(e.normal),Math.cos(e.normal)];
 const depth=p=>(p[0]-origin[0])*n[0]+(p[1]-origin[1])*n[1];
 const tall=solids.filter(s=>s.y+s.h>9);assert.ok(tall.length>=2,'upper roof and connecting volume are present');
 for(const s of tall)for(const p of s.p)assert.ok(depth(p)<-5,'a tall mass must not return to the street frontage');
 for(const p of vertices)assert.ok(depth(p)<-5,'high details must not float over the low frontage');
 assert.equal(JSON.stringify(points),before,'rendering must not mutate the chosen source footprint');
});


test('historical survey provenance and selected footprint agree with preserved sources',()=>{
 assert.equal(survey.surveyYear,2014);
 assert.equal(survey.representsCurrentConditions,false);
 assert.equal(survey.coordinateSystem.inputHorizontalEPSG,6347);
 assert.equal(survey.coordinateSystem.inputVerticalEPSG,5703);
 assert.equal(survey.coordinateSystem.inputUnits,'metre');
 assert.equal(survey.sources.lidar.cropSha256,manifest.cropSha256);
 assert.equal(survey.sources.lidar.cropPointCount,manifest.cropPointCount);
 assert.equal(survey.sources.osm.wayId,251382286);
 assert.equal(survey.sources.rutgers.buildingNumber,3038);
 const feature=load('../sources/scott-survey/rutgers-scott.json').features[0];
 assert.equal(feature.attributes.OBJECTID,survey.sources.rutgers.objectId);
 const ring=feature.geometry.rings[0],points=survey.selectedRuntimeFootprint.points;
 assert.equal(points.length,ring.length);
 for(let i=0;i<ring.length;i++){
  const expected=project({lon:ring[i][0],lat:ring[i][1]});
  assert.ok(Math.hypot(points[i][0]-expected[0],points[i][1]-expected[1])<1e-5,'derived footprint must match the preserved Rutgers feature');
 }
 assert.deepEqual(points[0],points.at(-1),'footprint remains closed');
 const i=survey.selectedRuntimeFootprint.frontEdgeIndex;
 assert.deepEqual(survey.runtimeFrame.origin,points[i]);
 assert.ok(Math.abs(Math.hypot(points[i+1][0]-points[i][0],points[i+1][1]-points[i][1])-survey.runtimeFrame.length)<1e-5);
});

test('measured roof heights use one datum and the upper mass stays within Scott',()=>{
 const datum=survey.entranceDatum;
 assert.ok(datum.sampleCount>=20);
 assert.ok(datum.p10M<=datum.elevationM&&datum.elevationM<=datum.p90M);
 for(const roof of Object.values(survey.roofs)){
  assert.ok(roof.sampleCount>=20,'roof level needs multiple returns');
  assert.ok(roof.p10M<=roof.elevationM&&roof.elevationM<=roof.p90M);
  assert.ok(Math.abs(roof.elevationM-datum.elevationM-roof.heightAboveEntranceM)<.002,'absolute elevations and gameplay heights must share a datum');
 }
 assert.ok(survey.roofs.front.heightAboveEntranceM>6&&survey.roofs.front.heightAboveEntranceM<8.5);
 assert.ok(survey.roofs.upper.heightAboveEntranceM>10&&survey.roofs.upper.heightAboveEntranceM<13);
 const p=survey.runtimeUpperVolume.points,footprint=survey.selectedRuntimeFootprint.points;
 for(let i=0;i<p.length;i++){
  for(let t=0;t<=1;t+=.1){const next=p[(i+1)%p.length],x=p[i][0]*(1-t)+next[0]*t,z=p[i][1]*(1-t)+next[1]*t;assert.equal(inside(x,z,footprint),true,'every upper-volume edge stays inside the chosen footprint');}
 }
 assert.ok(survey.runtimeUpperVolume.dMax<-5,'upper volume is set back, not part of the front wall');
});


test('Scott keeps the source outline while leaving the connector passage open below its soffit',()=>{
 const source=survey.selectedRuntimeFootprint.points,before=JSON.stringify(source),layout=scottGroundLayout(source);
 const area=p=>Math.abs(p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a[0]*b[1]-b[0]*a[1];},0))/2;
 assert.ok(Math.abs(area(source)-area(layout.front)-area(layout.rear)-area(layout.passage))<1e-6,'ground wings and overhead connector partition the GIS outline exactly');
 const [a,b]=layout.passageAxis,solids=[];
 createLandmarks({polygon(p,y,h){if(h>0)solids.push({p,y,h});},box(){},sign(){},add(g){g.dispose();},circles:[]}).scott({points:source});
 for(let t=.1;t<1;t+=.1){
  const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
  assert.equal(inside(x,z,layout.front),false);assert.equal(inside(x,z,layout.rear),false);
  assert.ok(layout.columns.every(c=>Math.hypot(c.x-x,c.z-z)>c.r+.35),'support columns leave the cross-passage clear');
  assert.ok(solids.filter(s=>inside(x,z,s.p)).every(s=>s.y>=layout.soffit),'a wall or basement shell must not seal the ground passage');
 }
 assert.ok(layout.soffit>=2.4,'underpass provides clearance even at the front datum');
 assert.equal(JSON.stringify(source),before);
});
