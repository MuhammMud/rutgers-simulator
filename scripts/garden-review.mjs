import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {mockWeather,MOCK_WEATHER_LABEL} from './weather-fixture.mjs';

const before=process.argv.includes('--before'),dir=before?'evidence/v11-garden':'evidence';
await fs.mkdir(dir,{recursive:true});
let views=[
 {id:'scott-approach',name:'Scott toward the Mall',x:-36,z:18,target:[-12,-32],pitch:.04},
 {id:'south-walk',name:'Southern grove',x:33,z:-74,target:[48,-115],pitch:.035},
 {id:'mall-walk',name:'Walk beneath the canopy',x:23,z:-91,target:[52,-138],pitch:.035},
 {id:'murray-garden',name:'Murray garden edge',x:33,z:-80,target:[68,-133],pitch:.04},
 {id:'north-walk',name:'Looking back toward Scott',x:15,z:-128,target:[30,-62],pitch:.04},
];
if(!before)views=JSON.parse(await fs.readFile('evidence/v11-garden/garden-review-report.json','utf8')).views;
if(!before)views.push(
 {id:'planting-detail',name:'Planting beside the walk',x:44,z:-80,target:[53,-75],pitch:-.035},
 {id:'seating-detail',name:'A place to pause',x:51,z:-122,target:[57,-116],pitch:-.07}
);
if(process.env.VIEWS)views=views.filter(v=>process.env.VIEWS.split(',').includes(v.id));
const browser=await chromium.launch({headless:process.env.HEADLESS==='1'});
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1}),errors=[],samples=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
try{
 await mockWeather(page);const start=performance.now();await page.goto('http://127.0.0.1:5173/?place=mall');
 await page.waitForFunction(()=>window.__sim?.state().ready,null,{timeout:60000});const readyMs=Math.round(performance.now()-start);
 for(const v of views){
  if(before)Object.assign(v,await page.evaluate(v=>{for(let r=0;r<6;r++)for(let k=0;k<16;k++){const x=v.x+Math.cos(k*Math.PI/8)*r,z=v.z+Math.sin(k*Math.PI/8)*r;if(!window.__sim.blocked(x,z))return{x,z};}throw Error('No clear camera '+v.id);},v));
  assert.equal(await page.evaluate(v=>window.__sim.blocked(v.x,v.z),v),false,`${v.id}: camera remains clear`);
  await page.evaluate(v=>{window.__sim.reviewPose({x:v.x,z:v.z,yaw:Math.atan2(v.x-v.target[0],v.z-v.target[1]),pitch:v.pitch});window.__sim.review(true);},v);
  await page.waitForTimeout(2200);await page.screenshot({path:`${dir}/garden-${v.id}.png`});
  const warmed=[];for(let i=0;i<3;i++){await page.waitForTimeout(1050);warmed.push((await page.evaluate(()=>window.__sim.state())).stats);}
  samples.push({id:v.id,warmed,state:await page.evaluate(()=>window.__sim.state())});
 }
 let gallery=null;
 if(!before&&!process.env.VIEWS){
  await page.goto('http://127.0.0.1:5173/evidence/garden-pilot.html');
  for(const button of await page.locator('nav button').all()){
   await button.click();await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));
  }
  await page.locator('nav button').first().click();await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));
  await page.locator('#split').fill('65');
  assert.equal(await page.locator('#comparison').evaluate(e=>e.style.getPropertyValue('--split')),'65%');
  await page.locator('#split').fill('50');await page.screenshot({path:'evidence/garden-review-page.png',fullPage:true});
  gallery={views:await page.locator('nav button').count(),imagesLoaded:true,slider:true};assert.equal(gallery.views,5);
 }
 assert.deepEqual(errors,[]);const report={passed:true,phase:before?'v0.11 baseline':'garden pilot',atmosphere:MOCK_WEATHER_LABEL,viewport:{width:1440,height:900,dpr:1},readyMs,views,samples,gallery,errors};
 await fs.writeFile(`${dir}/${process.env.VIEWS?'garden-detail-report':'garden-review-report'}.json`,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({passed:true,readyMs,samples:samples.map(s=>({id:s.id,warmed:s.warmed})),errors}));
}finally{await browser.close();}
