import test from 'node:test';
import assert from 'node:assert/strict';
import {bannerFaceGeometry} from '../src/campus-banners.js';
test('two banner faces have independent outward orientation and readable UV direction',()=>{
 const spec={x:10,z:20,y:4,rotation:.8,offset:.43,width:.74,height:1.25};
 const a=bannerFaceGeometry(spec),b=bannerFaceGeometry(spec,true);
 for(const g of [a,b]){for(const v of Object.values(g.attributes))assert.ok([...v.array].every(Number.isFinite));g.computeBoundingBox();assert.ok(g.boundingBox.min.y>=3.375&&g.boundingBox.max.y<=4.625);}
 assert.ok(a.attributes.normal.getZ(0)*b.attributes.normal.getZ(0)<0);
 assert.deepEqual([...a.attributes.uv.array],[...b.attributes.uv.array],'back is rotated physically instead of mirroring lettering UVs');
 a.dispose();b.dispose();
});
