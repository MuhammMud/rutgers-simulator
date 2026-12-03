import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {mockWeather,MOCK_WEATHER_LABEL} from './weather-fixture.mjs';
const before=process.argv.includes('--before'),dir=before?'evidence/v13-refinement':'evidence';
const views=[
 {id:'murray-roof',x:51,z:-94,target:[87,-110],pitch:.25},
 {id:'milledoler-roof',x:28,z:-142,target:[61,-148],pitch:.2},
 {id:'vandyck-roof',x:15,z:-128,target:[-19,-116],pitch:.21},
 {id:'context-roof',x:29.58,z:-148.75,target:[46,-182],pitch:.15},
 {id:'canopy',x:33,z:-74,target:[48,-115],pitch:.035},
 {id:'lawn',x:23,z:-91,target:[52,-138],pitch:-.10},
 {id:'students',x:35,z:-76,target:[41,-75.5],pitch:-.06}
];
if(!before)views.push({id:'murray-roof-elevated',x:51,z:-94,target:[87,-110],pitch:-.05,eyeHeight:18},{id:'milledoler-roof-elevated',x:28,z:-142,target:[61,-148],pitch:-.12,eyeHeight:14},{id:'vandyck-roof-elevated',x:15,z:-128,target:[-19,-116],pitch:-.10,eyeHeight:18});
const browser=await chromium.launch({headless:process.env.HEADLESS==='1'}),page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1}),errors=[],samples=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
try{await mockWeather(page);const start=performance.now();await page.goto('http://127.0.0.1:5173/?place=mall');await page.waitForFunction(()=>window.__sim?.state().ready,null,{timeout:60000});const readyMs=Math.round(performance.now()-start);
for(const v of views){assert.equal(await page.evaluate(v=>window.__sim.blocked(v.x,v.z),v),false,v.id+' clear pose');await page.evaluate(v=>{window.__sim.reviewPose({...v,yaw:Math.atan2(v.x-v.target[0],v.z-v.target[1])});window.__sim.review(true);},v);await page.waitForTimeout(1100);await page.screenshot({path:`${dir}/refinement-${v.id}.png`});samples.push({id:v.id,stats:(await page.evaluate(()=>window.__sim.state())).stats});}
if(!before){await page.goto('http://127.0.0.1:5173/evidence/refinement.html');for(const b of await page.locator('nav button').all()){await b.click();await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));}await page.locator('nav button').first().click();await page.locator('#split').fill('65');assert.equal(await page.locator('#comparison').evaluate(e=>e.style.getPropertyValue('--split')),'65%');await page.locator('#split').fill('50');await page.screenshot({path:'evidence/refinement-review-page.png',fullPage:true});}
assert.deepEqual(errors,[]);const report={passed:true,version:before?'v0.13 baseline':'v0.14 refinement',atmosphere:MOCK_WEATHER_LABEL,readyMs,views,samples,errors};await fs.writeFile(`${dir}/refinement-review-report.json`,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));}finally{await browser.close();}
