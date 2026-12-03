import {mockWeather,MOCK_WEATHER_LABEL} from './weather-fixture.mjs';
// Run after `npm run build` and a local Vite preview on port 5181.
// This deliberately uses only rendered UI/canvas output, not development hooks.
import {chromium,webkit} from '@playwright/test';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';

const useFixture=process.env.MOCK_WEATHER==='1';
const atmosphere=useFixture?MOCK_WEATHER_LABEL:'Real API request; this interaction test does not independently verify live-weather accuracy.';
const base=process.env.PREVIEW_URL||'http://127.0.0.1:5181';
const viewport={width:1366,height:768},results=[];
const engines={chromium,webkit};
const requested=(process.env.BROWSERS||'chromium,webkit').split(',');
await fs.mkdir('evidence',{recursive:true});
const mapImage=page=>page.locator('#map').evaluate(canvas=>canvas.toDataURL());
const isPlaying=page=>page.locator('body').evaluate(body=>body.classList.contains('playing'));
async function ready(page){
 await page.waitForFunction(()=>document.querySelector('#play')&&!document.querySelector('#play').disabled,null,{timeout:60000});
 await page.waitForFunction(()=>document.querySelector('#perf').textContent.includes('FPS'),null,{timeout:10000});
 assert.equal(await page.evaluate(()=>typeof window.__sim),'undefined','production must omit development controls');
 assert.equal(await page.locator('#error').textContent(),'','no startup error shown');
}
async function hold(page,key,ms){await page.keyboard.down(key);await page.waitForTimeout(ms);await page.keyboard.up(key);await page.waitForTimeout(250);}

for(const name of requested){
 const engine=engines[name];assert.ok(engine,`unknown requested browser engine: ${name}`);
 const result={engine:name,atmosphere,scope:name==='webkit'?'Playwright WebKit engine; not Safari hardware/browser certification':'Playwright Chromium desktop browser',viewport,checks:[],consoleErrors:[],httpErrors:[]};
 results.push(result);
 try{await fs.access(engine.executablePath());}catch{result.status='not-installed';result.reason='Browser executable is not installed; no engine test performed.';continue;}
 let browser,page;
 try{
  browser=await engine.launch({headless:process.env.HEADLESS==='1'});
  page=await browser.newPage({viewport,deviceScaleFactor:1});
  page.on('pageerror',e=>result.consoleErrors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')result.consoleErrors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400)result.httpErrors.push({status:r.status(),url:r.url()});});
  if(useFixture)await mockWeather(page);
  const start=performance.now();await page.goto(`${base}/?place=queens`);await ready(page);
  result.readyMs=Math.round(performance.now()-start);
  assert.equal(await page.locator('#destination').inputValue(),'queens','production URL chooses Old Queens');
  // Location/minimap refresh is throttled independently of the first render;
  // initial HTML may briefly retain The Yard before the scheduled refresh.
  await page.waitForFunction(()=>document.querySelector('#location').textContent==='Old Queens',null,{timeout:3000});
  assert.equal(await page.locator('#location').textContent(),'Old Queens');
  assert.equal(await page.locator('#navigation-mode').inputValue(),'keyboard','laptop keys are the default');
  const playBox=await page.locator('#play').boundingBox();assert.ok(playBox&&playBox.x>=0&&playBox.y>=0&&playBox.x+playBox.width<=viewport.width&&playBox.y+playBox.height<=viewport.height,'start button fits the laptop viewport');
  await page.screenshot({path:`evidence/production-${name}-welcome.png`});
  result.checks.push('built app ready at laptop viewport','URL entry and visible place label','production has no __sim','start button visible');

  await page.locator('#play').click();await page.waitForFunction(()=>document.body.classList.contains('playing'));
  await page.waitForTimeout(700); // Let the first visited-place marker settle.
  const beforeWalk=await mapImage(page);await hold(page,'ArrowUp',1100);
  assert.notEqual(await mapImage(page),beforeWalk,'walking must change the visible minimap, without development state access');
  const beforeTurn=await mapImage(page);await hold(page,'ArrowLeft',500);
  assert.notEqual(await mapImage(page),beforeTurn,'turning must change the minimap heading');
  await page.keyboard.press('Escape');await page.waitForTimeout(300);assert.equal(await isPlaying(page),false);
  const paused=await mapImage(page);await hold(page,'ArrowUp',700);assert.equal(await mapImage(page),paused,'paused keyboard input must not change map position');
  assert.match(await page.locator('#play').textContent(),/Continue/);
  await page.locator('#play').click();assert.equal(await isPlaying(page),true);await page.locator('#pause').click();assert.equal(await isPlaying(page),false);
  result.checks.push('keyboard walking changes rendered map','keyboard turning changes rendered heading','Escape pauses','paused movement is ignored','continue and pause button work');

  const options=await page.locator('#destination option').evaluateAll(nodes=>nodes.map(n=>({id:n.value,name:n.textContent})));
  assert.ok(options.length>=9,'all initial College Avenue destinations remain available');
  result.destinations=[];
  for(const option of options){
   await page.locator('#destination').selectOption(option.id);await page.locator('#visit').click();
   await page.waitForFunction(()=>document.body.classList.contains('playing'));
   await page.waitForFunction(expected=>document.querySelector('#location').textContent===expected,option.name);
   assert.equal(new URL(page.url()).searchParams.get('place'),option.id,'Visit updates the shareable URL');
   result.destinations.push({id:option.id,label:await page.locator('#location').textContent(),url:new URL(page.url()).search});
   await page.keyboard.press('Escape');
  }
  result.checks.push('all destination buttons activate and update URL/label');
  await page.goto(`${base}/?place=honors`);await ready(page);
  assert.equal(await page.locator('#destination').inputValue(),'honors');
  await page.waitForFunction(()=>document.querySelector('#location').textContent==='Honors College',null,{timeout:3000});
  assert.equal(await page.locator('#location').textContent(),'Honors College');
  await page.locator('#play').click();await page.waitForTimeout(350);
  await page.screenshot({path:`evidence/production-${name}-honors.png`});await page.keyboard.press('Escape');
  result.checks.push('second direct destination link survives full production reload');

  await page.goto(base+'/');await ready(page);assert.equal(await page.locator('#explore-options').evaluate(e=>e.open),false,'default arrival keeps options secondary');assert.match(await page.locator('#play').textContent(),/Begin the College Ave walk/);await page.screenshot({path:`evidence/production-${name}-arrival.png`});await page.locator('#play').click();await page.locator('#walk-panel').waitFor({state:'visible'});assert.equal(await page.locator('#walk-name').textContent(),'Murray Hall');await page.waitForTimeout(1600);await page.screenshot({path:`evidence/production-${name}-walk.png`});await page.locator('#leave-walk').click();assert.equal(await page.locator('#walk-panel').isVisible(),false);assert.equal(await isPlaying(page),true);result.checks.push('default composed arrival starts optional walk','leaving guidance preserves free exploration');

  const attribution=await page.request.get(`${base}/data/SOURCES.txt`);
  assert.equal(attribution.status(),200);const sourceText=await attribution.text();
  assert.match(sourceText,/OpenStreetMap/i);assert.match(sourceText,/ODbL/i);assert.match(sourceText,/interpret|estimat|approx/i);
  const notices=await page.request.get(`${base}/data/THIRD_PARTY_NOTICES.txt`);
  assert.equal(notices.status(),200);const noticeText=await notices.text();
  assert.match(noticeText,/Three\.js/i);assert.match(noticeText,/MIT License/i);
  assert.match(noticeText,/Copyright[^\n]*three\.js authors/i);assert.match(noticeText,/Permission is hereby granted/i);
  assert.match(sourceText,/THIRD_PARTY_NOTICES\.txt/);
  assert.equal(await page.locator('a[href="/data/SOURCES.txt"]').count(),1);
  assert.equal(await page.locator('a[href="https://www.openstreetmap.org/copyright"]').count(),1);
  assert.equal(await page.evaluate(()=>typeof window.__sim),'undefined');
  result.checks.push('source attribution served and linked','map license and estimation limitations retained','Three.js MIT permission and copyright notice served');
  assert.deepEqual(result.consoleErrors,[],'no browser console/page errors');assert.deepEqual(result.httpErrors,[],'no failed resource requests');
  result.status='passed';
 }catch(error){result.status='failed';result.error=error.message;if(page)await page.screenshot({path:`evidence/production-${name}-failure.png`}).catch(()=>{});
 }finally{if(browser)await browser.close();}
 console.log(JSON.stringify({engine:name,status:result.status,readyMs:result.readyMs,error:result.error}));
}
const report={atmosphere,testedAt:new Date().toISOString(),base,viewport,passed:results.some(r=>r.status==='passed')&&!results.some(r=>r.status==='failed'),engines:results,limits:['WebKit engine results do not establish Safari hardware performance.','Keyboard movement is observed through visible map changes; development collision-coordinate assertions are covered by separate tests.','Loading failure/retry and phone notice are covered by the laptop interaction suite.','On direct destination links the initial HTML location label can briefly show The Yard until the scheduled minimap/location refresh; the test waits at most three seconds for the correct label.']};
await fs.writeFile('evidence/production-browser-report.json',JSON.stringify(report,null,2)+'\n');
assert.equal(report.passed,true,'at least one installed engine must pass, with no tested-engine failures');
