import {mockWeather,MOCK_WEATHER_LABEL} from './weather-fixture.mjs';
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const before=process.argv.includes('--before'),dir=before?'evidence/v10':'evidence';await fs.mkdir(dir,{recursive:true});
let views=[
 {id:'milledoler',x:28,z:-142,target:[61,-148],pitch:.15},
 {id:'new-jersey',x:33,z:30,target:[64,14],pitch:.22},
 {id:'voorhees',x:68,z:-52,target:[109,-52],pitch:.17},
 {id:'geology',x:111,z:151,target:[86,117],pitch:.2},
 {id:'van-nest',x:38,z:149,target:[52,114],pitch:.18},
 {id:'observatory',x:214,z:62,target:[204,36],pitch:.14},
 {id:'mall-garden',x:33,z:-80,target:[68,-133],pitch:.04},
 {id:'queens-garden',x:137,z:161,target:[77,120],pitch:.04},
];
if(!before)views=JSON.parse(await fs.readFile('evidence/v10/heritage-review-report.json','utf8')).views;
if(!before)views.push(
 {id:'new-jersey-front',x:92.0946,z:-.2266,target:[69.776,11.0374],pitch:.25},
 {id:'voorhees-front',x:143.0603,z:22.3342,target:[134.1641,1.1243],pitch:.12},
 {id:'geology-front',x:100,z:154,target:[86,117],pitch:.19},
 {id:'van-nest-front',x:65,z:145,target:[52,114],pitch:.17},
 {id:'observatory-front',x:220,z:37,target:[204,36],pitch:.18}
);
const browser=await chromium.launch({headless:process.env.HEADLESS==='1'}),page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
try{
 await mockWeather(page);
 const start=performance.now();await page.goto('http://127.0.0.1:5173/?place=mall');await page.waitForFunction(()=>window.__sim?.state().ready,null,{timeout:45000});const readyMs=Math.round(performance.now()-start),samples=[];
 for(const v of views){
  if(before){const free=await page.evaluate(v=>{for(let r=0;r<10;r++)for(let i=0;i<16;i++){const x=v.x+Math.cos(i*Math.PI/8)*r,z=v.z+Math.sin(i*Math.PI/8)*r;if(!window.__sim.blocked(x,z))return{x,z};}throw new Error('No clear view '+v.id);},v);Object.assign(v,free);}
  assert.equal(await page.evaluate(v=>window.__sim.blocked(v.x,v.z),v),false,`${v.id} review position stays clear`);
  await page.evaluate(v=>{window.__sim.reviewPose({x:v.x,z:v.z,yaw:Math.atan2(v.x-v.target[0],v.z-v.target[1]),pitch:v.pitch});window.__sim.review(true);},v);await page.waitForTimeout(1800);await page.screenshot({path:`${dir}/heritage-${v.id}.png`});const state=await page.evaluate(()=>window.__sim.state());samples.push({id:v.id,stats:state.stats,landscapeCounts:state.landscapeCounts});
 }
 assert.deepEqual(errors,[]);await fs.writeFile(`${dir}/heritage-review-report.json`,JSON.stringify({passed:true,atmosphere:MOCK_WEATHER_LABEL,readyMs,views,samples,errors},null,2)+'\n');console.log(JSON.stringify({passed:true,atmosphere:MOCK_WEATHER_LABEL,readyMs,views,samples,errors}));
}finally{await browser.close();}
