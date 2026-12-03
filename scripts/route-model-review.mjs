import {mockWeather,MOCK_WEATHER_LABEL} from './weather-fixture.mjs';
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:process.env.HEADLESS==='1'}),page=await browser.newPage({viewport:{width:1440,height:960},deviceScaleFactor:1}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const studies=[
 {id:'academic',x:-38,z:-184,target:[-43,-250],pitch:.16},
 {id:'academic-walkway',x:-14,z:-213,target:[-54,-282],pitch:.13},
 {id:'zimmerli',x:188,z:19,target:[174,-18],pitch:.12},
 {id:'winants',x:113,z:159,target:[80,167],pitch:.19}
];
try{
 await mockWeather(page);await page.goto('http://127.0.0.1:5173/?place=queens');await page.waitForFunction(()=>window.__sim?.state().ready,null,{timeout:45000});
 const views=[];
 for(const s of studies){
  const pose={x:s.x,z:s.z,yaw:Math.atan2(s.x-s.target[0],s.z-s.target[1]),pitch:s.pitch};
  assert.equal(await page.evaluate(p=>window.__sim.blocked(p.x,p.z),pose),false,`${s.id} camera is outside buildings`);
  await page.evaluate(p=>{window.__sim.reviewPose(p);window.__sim.review(true);},pose);await page.waitForTimeout(1500);
  await page.screenshot({path:`evidence/route-${s.id}.png`});views.push({...s,pose,stats:await page.evaluate(()=>window.__sim.state().stats)});
 }
 assert.deepEqual(errors,[]);await fs.writeFile('evidence/route-model-review.json',JSON.stringify({passed:true,atmosphere:MOCK_WEATHER_LABEL,views,errors},null,2)+'\n');console.log(JSON.stringify({passed:true,atmosphere:MOCK_WEATHER_LABEL,views,errors}));
}finally{await browser.close();}
