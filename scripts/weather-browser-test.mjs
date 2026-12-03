import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {mockWeather} from './weather-fixture.mjs';

// Run --live separately. Synthetic render checks never count as verification of
// actual current conditions or upstream API availability.
const live=process.argv.includes('--live');
const base=process.env.BASE_URL||'http://127.0.0.1:5173';
const scenarios=live?[{id:'live'}]:[
 {id:'day',overrides:{},condition:'clear',isDay:true},
 {id:'clear-zero',overrides:{cloud_cover:0},condition:'clear',isDay:true},
 {id:'rain',overrides:{weather_code:61,precipitation:1.2,rain:1.2,cloud_cover:94},condition:'rain',isDay:true},
 {id:'night',overrides:{is_day:0,cloud_cover:20},condition:'clear',isDay:false},
 {id:'snow',overrides:{weather_code:73,temperature_2m:-2,precipitation:.8,snowfall:.56,cloud_cover:88},condition:'snow',isDay:true},
 {id:'unavailable',overrides:{httpStatus:503},reason:'http-503'},
 {id:'stale',overrides:{ageMinutes:120},reason:'outdated'},
];
await fs.mkdir('evidence',{recursive:true});
const report={mode:live?'Unmocked Open-Meteo API request':'Synthetic weather fixtures; not actual current weather',startedAt:new Date().toISOString(),passed:false,verifiedLive:false,scenarios:[],errors:[],expectedNetworkErrors:[]};
const browser=await chromium.launch({headless:process.env.HEADLESS==='1'});
let page;
try{
 for(const scenario of scenarios){
  page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
  const errors=[],consoleErrors=[],responses=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')consoleErrors.push({text:m.text(),url:m.location().url});});
  page.on('response',r=>{if(r.url().includes('api.open-meteo.com'))responses.push({status:r.status(),url:r.url()});});
  if(!live)await mockWeather(page,scenario.overrides);
  const start=performance.now();await page.goto(base+'/?place=queens');
  await page.waitForFunction(()=>window.__sim?.state().ready,null,{timeout:45000});
  await page.waitForFunction(()=>{const w=window.__sim?.state().weather;return w&&(w.status!=='fallback'||w.reason!=='not-loaded');},null,{timeout:12000});
  const readyMs=Math.round(performance.now()-start);
  await page.locator('#play').click();
  await page.evaluate(()=>window.__sim.reviewPose({pitch:.15}));
  await page.waitForTimeout(1500);
  const initial=await page.evaluate(()=>window.__sim.state());
  await page.waitForTimeout(900);
  const state=await page.evaluate(()=>window.__sim.state());
  const ui=await page.evaluate(()=>({condition:document.querySelector('#weather-condition').textContent,updated:document.querySelector('#weather-updated').textContent,title:document.querySelector('#weather-panel').title,attribution:!!document.querySelector('a[href="https://open-meteo.com/"]'),canvas:[...document.querySelectorAll('canvas')].map(c=>({width:c.width,height:c.height}))}));
  const w=state.weather;
  assert.ok(ui.attribution,'weather source attribution is available');
  assert.ok(ui.canvas.some(c=>c.width===1440&&c.height===900),'desktop scene canvas has finite expected dimensions');
  for(const n of [state.position.x,state.position.z,state.pitch,state.yaw,state.sky.cloudTime,state.sky.coverage,state.sky.cloudAmount,...Object.values(state.stats)])assert.ok(Number.isFinite(n),'camera/render/sky statistics are finite');
  assert.ok(state.stats.calls>0&&state.stats.triangles>0&&state.stats.fps>0,'scene is rendering');
  assert.ok(state.sky.cloudTime>initial.sky.cloudTime,'cloud animation advances while walking view is active');
  assert.equal(state.sky.precipitation,['rain','snow','storm'].includes(w.condition),'precipitation follows accepted weather');
  assert.ok(Math.abs(state.sky.coverage-(.72-w.cloudCover*.48))<1e-6,'cloud coverage uses accepted weather');
  assert.equal(state.sky.cloudAmount,w.cloudCover,'cloud opacity amount follows accepted cover, including exactly zero');
  if(scenario.reason){
   assert.equal(w.status,'fallback');assert.equal(w.reason,scenario.reason);
  }else if(!live){
   assert.equal(w.status,'current');assert.equal(w.condition,scenario.condition);assert.equal(w.isDay,scenario.isDay);
  }
  if(w.status==='fallback'){
   assert.equal(w.observedAtMs,null);assert.equal(w.temperatureC,null);
   assert.equal(ui.condition,'Weather unavailable · illustrative sky');
   assert.equal(ui.updated,'Will retry automatically');
  }else{
   const time=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'}).format(w.observedAtMs);
   assert.equal(ui.updated,`${w.status==='cached'?'Cached conditions':'Updated'} ${time} ET`);
   assert.ok(ui.condition.includes(`${Math.round(w.temperatureC*9/5+32)}°F`),'displayed temperature matches accepted record');
   assert.match(ui.title,/Model-based current weather/);
   assert.ok(Date.now()-w.observedAtMs<=90*60*1000&&w.observedAtMs-Date.now()<=15*60*1000,'UI observation is recent');
  }
  // A deliberately unavailable endpoint can produce a browser network console
  // error; keep it in the report, never suppress unrelated/shader errors.
  for(const error of consoleErrors){
   const expected503=scenario.reason==='http-503'&&error.url.includes('api.open-meteo.com')&&/503/.test(error.text);
   const liveNetwork=live&&w.status==='fallback'&&error.url.includes('api.open-meteo.com')&&!/WebGL|shader/i.test(error.text);
   (expected503||liveNetwork?report.expectedNetworkErrors:errors).push(error);
  }
  const capture=`evidence/weather-${scenario.id}.png`;await page.screenshot({path:capture});
  const result={id:scenario.id,mode:live?'Actual API request':'Synthetic fixture',input:scenario.overrides??null,readyMs,weather:w,sky:state.sky,cloudTimeDelta:state.sky.cloudTime-initial.sky.cloudTime,stats:state.stats,ui,responses,capture,errors};
  report.scenarios.push(result);report.errors.push(...errors);
  assert.deepEqual(errors,[],`${scenario.id}: no page/graphics/unexpected console errors`);
  console.log(JSON.stringify({id:scenario.id,status:w.status,condition:w.condition,reason:w.reason,fps:state.stats.fps}));
  if(live)report.verifiedLive=w.status==='current'&&responses.some(r=>r.status===200);
  await page.close();page=null;
 }
 report.passed=live?report.verifiedLive:true;
 if(live&&!report.verifiedLive)report.limitation='The real upstream request did not yield an accepted current record. The explicit fallback works; live-data availability is not verified.';
}catch(error){report.error=error.message;if(page)await page.screenshot({path:'evidence/weather-failure.png'}).catch(()=>{});process.exitCode=1;}
finally{
 await browser.close();report.completedAt=new Date().toISOString();
 await fs.writeFile(`evidence/weather-${live?'live':'browser'}-report.json`,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({passed:report.passed,mode:report.mode,verifiedLive:report.verifiedLive,error:report.error,limitation:report.limitation}));
}
