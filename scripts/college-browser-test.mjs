import {mockWeather,MOCK_WEATHER_LABEL} from './weather-fixture.mjs';
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

// Expanded-campus evidence is separate from the Scott regression suite.
// Run only after source preparation and world edits have finished: Vite reloads
// during a capture would invalidate timing, player state and screenshots.
const college=JSON.parse(await fs.readFile('public/data/college-avenue.json','utf8'));
const targets=college.landmarks.filter(p=>p.spawn);
const reviewOnly=process.argv.includes('--review-only');
assert.equal(targets.length,6,'this pass covers six added arrival points');
await fs.mkdir('evidence',{recursive:true});
const browser=await chromium.launch({headless:process.env.HEADLESS==='1'});
const page=await browser.newPage({viewport:{width:1440,height:960},deviceScaleFactor:1});
const errors=[],httpErrors=[],landmarks={},arrivals={};
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
page.on('response',response=>{if(response.status()>=400)httpErrors.push({status:response.status(),url:response.url()});});
let initialReadyMs=null,reviewPage=null,reviewCorrection=null;
try {
 await mockWeather(page);
 if(reviewOnly){
  // A review-page-only fix must not manufacture new gameplay measurements.
  // Preserve the completed gameplay run and explicitly record its prior error.
  const previous=JSON.parse(await fs.readFile('evidence/college-browser-report.json','utf8'));
  assert.equal(Object.keys(previous.landmarks||{}).length,6,'focused review requires all six completed gameplay samples');
  assert.equal(Object.keys(previous.arrivals||{}).length,9,'focused review requires all nine completed arrival checks');
  Object.assign(landmarks,previous.landmarks);Object.assign(arrivals,previous.arrivals);initialReadyMs=previous.initialReadyMs;
  reviewCorrection={initialFailure:{error:previous.error,consoleErrors:previous.errors,httpErrors:previous.httpErrors},change:'Added /favicon.svg link to the review page after its implicit favicon request returned 404.',gameplayMeasurements:'Preserved from the completed full run; not resampled.',reviewRerunAt:new Date().toISOString()};
 }else{
 const start=performance.now();await page.goto('http://127.0.0.1:5173/?place=queens');
 await page.waitForFunction(()=>window.__sim?.state().ready,null,{timeout:30000});
 initialReadyMs=Math.round(performance.now()-start);
 await page.locator('#lookmode').click();
 const ids=await page.evaluate(()=>window.__sim.state().places);
 assert.equal(ids.length,9,'all nine College Avenue arrivals are available');
 assert.equal(await page.locator('#destination option').count(),9,'all destinations are offered in the menu');
 for(const id of ids){
  await page.evaluate(id=>window.__sim.teleport(id),id);
  const expected=await page.evaluate(()=>window.__sim.state().position);
  assert.equal(await page.evaluate(p=>window.__sim.blocked(p.x,p.z),expected),false,`${id}: clear of all building and furniture colliders`);
  await page.locator('#destination').selectOption(id);
  await page.locator('#visit').click();
  await page.waitForFunction(()=>window.__sim.state().active);
  assert.deepEqual(await page.evaluate(()=>window.__sim.state().position),expected,`${id}: Visit button selects the same destination`);
  arrivals[id]={position:expected,clear:true,visitButton:true};
  await page.keyboard.press('Escape');
 }
 for(const place of targets){
  await page.evaluate(id=>{window.__sim.review(false);window.__sim.teleport(id);},place.id);
  await page.locator('#play').click();
  await page.waitForFunction(()=>window.__sim.state().active);
  await page.waitForTimeout(2500);
  const initial=await page.evaluate(()=>window.__sim.state());
  assert.deepEqual(initial.position,{x:place.spawn.x,z:place.spawn.z},`${place.name}: exact clear arrival`);
  assert.equal(await page.evaluate(p=>window.__sim.blocked(p.x,p.z),initial.position),false,`${place.name}: arrival is unobstructed`);
  assert.equal(await page.locator('#location').textContent(),place.name,`${place.name}: map label follows arrival`);
  const samples=[];
  for(let sample=0;sample<3;sample++){await page.waitForTimeout(1100);samples.push((await page.evaluate(()=>window.__sim.state())).stats);}
  await page.evaluate(()=>window.__sim.review(true));
  await page.waitForTimeout(150);
  await page.screenshot({path:`evidence/college-${place.id}.png`});
  // Each destination should be walkable, not merely a successful teleport.
  await page.keyboard.down('KeyW');await page.waitForTimeout(700);await page.keyboard.up('KeyW');await page.waitForTimeout(200);
  const walked=await page.evaluate(()=>window.__sim.state());
  const distance=Math.hypot(walked.position.x-initial.position.x,walked.position.z-initial.position.z);
  assert.ok(distance>.8,`${place.name}: walking forward moves from the arrival`);
  assert.equal(await page.evaluate(p=>window.__sim.blocked(p.x,p.z),walked.position),false,`${place.name}: walking remains outside colliders`);
  landmarks[place.id]={name:place.name,initial,samples,walk:{distanceMetres:distance,position:walked.position,collisionFrames:walked.collisionFrames},capture:`college-${place.id}.png`};
  await page.evaluate(()=>window.__sim.review(false));await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>window.__sim.state().active),false,`${place.name}: pause works`);
  console.log(place.id,JSON.stringify({samples,walkDistance:distance}));
 }
 }
 await page.goto('http://127.0.0.1:5173/evidence/college-avenue.html');
 await page.waitForLoadState('networkidle');
 reviewPage=await page.evaluate(()=>({title:document.title,images:[...document.images].map(i=>({src:i.getAttribute('src'),complete:i.complete,width:i.naturalWidth,height:i.naturalHeight})),maps:document.querySelectorAll('svg,canvas').length,links:[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href'))}));
 assert.ok(reviewPage.images.length>=6,'review includes all six landmark images');
 assert.ok(reviewPage.images.every(i=>i.complete&&i.width>0&&i.height>0),'all review images load');
 assert.ok(reviewPage.maps>0,'review page includes the campus map');
 await page.screenshot({path:'evidence/college-review-page.png',fullPage:true});
 assert.deepEqual(errors,[],'no browser console/page errors');
 assert.deepEqual(httpErrors,[],'all requested local resources load');
 const report={passed:true,atmosphere:MOCK_WEATHER_LABEL,viewport:{width:1440,height:960,dpr:1},initialReadyMs,checks:['nine clear arrivals including furniture collisions','nine destination Visit buttons','six exact clear arrivals','six map labels','three warmed render samples per destination','six unlabelled gameplay captures','walking from every added arrival','walk remains outside colliders','pause at every destination','review page images and map load','zero console/page/HTTP errors after review favicon correction'],arrivals,landmarks,reviewPage,...(reviewCorrection?{reviewCorrection}:{}),errors,httpErrors};
 await fs.writeFile('evidence/college-browser-report.json',JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({passed:true,initialReadyMs,errors,httpErrors},null,2));
}catch(error){
 await fs.writeFile('evidence/college-browser-report.json',JSON.stringify({passed:false,atmosphere:MOCK_WEATHER_LABEL,initialReadyMs,error:error.message,arrivals,landmarks,reviewPage,errors,httpErrors},null,2)+'\n');
 await page.screenshot({path:'evidence/college-failure.png'}).catch(()=>{});
 console.error('College browser errors:',errors,httpErrors);throw error;
}finally{await browser.close();}
