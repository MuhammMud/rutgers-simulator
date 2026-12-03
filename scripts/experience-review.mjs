import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {mockWeather,MOCK_WEATHER_LABEL} from './weather-fixture.mjs';
const browser=await chromium.launch({headless:process.env.HEADLESS==='1'}),page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
try{
 await mockWeather(page);await page.goto('http://127.0.0.1:5173/?place=mall');await page.waitForFunction(()=>window.__sim?.state().ready,null,{timeout:60000});
 const pose=await page.evaluate(()=>{const people=window.__sim.state().students.people.filter(p=>p.kind==='sit');if(people.length!==2)throw Error('Expected two seated students');const x=people.reduce((n,p)=>n+p.x,0)/2,z=people.reduce((n,p)=>n+p.z,0)/2;for(const [dx,dz] of [[-6,5],[-5,6],[-6,0],[0,6]]){if(!window.__sim.blocked(x+dx,z+dz))return{x:x+dx,z:z+dz,yaw:Math.atan2(dx,dz),pitch:-.15};}throw Error('No clear seated-student review pose');});
 await page.evaluate(p=>{window.__sim.reviewPose(p);window.__sim.review(true);},pose);await page.waitForTimeout(1500);await page.screenshot({path:'evidence/experience-students.png'});
 await page.goto('http://127.0.0.1:5173/evidence/experience.html');await page.locator('img').evaluateAll(images=>images.forEach(i=>i.loading='eager'));await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));assert.equal(await page.locator('img').count(),8);await page.screenshot({path:'evidence/experience-review-page.png',fullPage:true});
 await page.goto('http://127.0.0.1:5173/evidence/garden-pilot.html');for(const b of await page.locator('nav button').all()){await b.click();await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));}await page.locator('nav button').first().click();await page.screenshot({path:'evidence/garden-review-page.png',fullPage:true});
 assert.deepEqual(errors,[]);const report={passed:true,atmosphere:MOCK_WEATHER_LABEL,seatedPose:pose,galleryImages:8,errors};await fs.writeFile('evidence/experience-review-report.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}finally{await browser.close();}
