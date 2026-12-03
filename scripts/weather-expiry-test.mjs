import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {mockWeather} from './weather-fixture.mjs';
const b=await chromium.launch({headless:false}),p=await b.newPage({viewport:{width:1366,height:768}});const errors=[];let requests=0;
p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.url().includes('api.open-meteo.com'))requests++;});
try{await mockWeather(p,{ageMinutes:89});await p.goto('http://127.0.0.1:5173/?place=mall');await p.waitForFunction(()=>window.__sim?.state().weather.status==='current',null,{timeout:45000});await p.locator('#play').click();
 const before=await p.evaluate(()=>window.__sim.state().weather);
 // Advance only wall-clock time: rendering continues without a network poll.
 await p.evaluate(()=>{const now=Date.now();Date.now=()=>now+2*60*1000;});
 await p.waitForFunction(()=>window.__sim.state().weather.status==='fallback',null,{timeout:2000});
 const after=await p.evaluate(()=>window.__sim.state().weather);assert.equal(after.reason,'outdated');assert.equal(after.observedAtMs,null);assert.equal(requests,1,'expired display resets without waiting for another network request');assert.match(await p.locator('#weather-condition').textContent(),/unavailable.*illustrative/);assert.deepEqual(errors,[]);
 await p.screenshot({path:'evidence/weather-expiry.png'});await fs.writeFile('evidence/weather-expiry-report.json',JSON.stringify({passed:true,mode:'Synthetic 89-minute observation; browser wall clock advanced two minutes',before,after,requests,errors},null,2));console.log('Displayed weather expires before the next poll; one API request, no errors');
}finally{await b.close();}
