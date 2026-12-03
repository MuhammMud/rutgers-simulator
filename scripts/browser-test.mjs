import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
await fs.mkdir('evidence',{recursive:true});
const survey=JSON.parse(await fs.readFile('public/data/scott-survey.json','utf8'));
const browser=await chromium.launch({headless:process.env.HEADLESS==='1'});
const page=await browser.newPage({viewport:{width:1440,height:960},deviceScaleFactor:1});
const startup={};const errors=[];page.on('response',r=>{if(r.status()>=400)console.log('HTTP error',r.status(),r.url())});page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
try {
 const initialStart=performance.now();await page.goto('http://127.0.0.1:5173');
 await page.waitForFunction(()=>window.__sim?.state().ready,null,{timeout:30000});
 startup.initialReadyMs=Math.round(performance.now()-initialStart);await page.waitForTimeout(2000);
 await page.screenshot({path:'evidence/01-arrival.png'});
 await page.locator('#lookmode').click();await page.locator('#play').click();await page.waitForFunction(()=>window.__sim.state().active);
 const before=await page.evaluate(()=>window.__sim.state());
 await page.keyboard.down('KeyW');await page.waitForTimeout(1100);await page.keyboard.up('KeyW');
 const after=await page.evaluate(()=>window.__sim.state());assert.ok(Math.hypot(after.position.x-before.position.x,after.position.z-before.position.z)>1,'W moves player');
 await page.mouse.move(850,430);await page.mouse.down();await page.mouse.move(1000,470,{steps:5});await page.mouse.up();await page.waitForTimeout(200);
 const looked=await page.evaluate(()=>window.__sim.state());assert.notEqual(looked.yaw,before.yaw,'drag mouse rotates camera');
 await page.keyboard.press('Escape');await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>window.__sim.state().active),false);
 const paused=await page.evaluate(()=>window.__sim.state().position);await page.keyboard.down('ArrowUp');await page.waitForTimeout(500);await page.keyboard.up('ArrowUp');assert.deepEqual(await page.evaluate(()=>window.__sim.state().position),paused);
 const landmarks={},scottSamples=[];
 for(const id of ['yard','scott','mall']){
  await page.evaluate(id=>window.__sim.teleport(id),id);await page.locator('#play').click();await page.waitForTimeout(2500);
  await page.screenshot({path:`evidence/${id}.png`});landmarks[id]=await page.evaluate(()=>window.__sim.state());
  if(id==='scott'){for(let sample=0;sample<5;sample++){await page.waitForTimeout(1100);scottSamples.push((await page.evaluate(()=>window.__sim.state())).stats);}}
  await page.evaluate(()=>window.__sim.review(true));await page.waitForTimeout(150);await page.screenshot({path:`evidence/${id}-unlabelled.png`});await page.evaluate(()=>window.__sim.review(false));
  if(id==='mall'){await page.evaluate(()=>window.__sim.reviewPose({yaw:.14,pitch:0}));await page.waitForTimeout(150);await page.screenshot({path:'evidence/mall-north.png'});}
  await page.keyboard.press('Escape');await page.waitForTimeout(150);
 }
 // Pilot-area detail captures and a clear approach from sidewalk to entrance.
 const focusPoses=[
  {name:'scott-approach-same-camera',x:-27.41,z:20.04,yaw:-.378,pitch:.14},
  {name:'scott-approach',x:-18.90,z:31.19,yaw:-.378,pitch:.14},
  {name:'scott-detail',x:-18.01,z:19.18,yaw:-.92,pitch:.24},
  {name:'scott-garden',x:-40.5,z:3.4,yaw:-1.18,pitch:.09}
 ];
 for(const pose of focusPoses){await page.evaluate(p=>{window.__sim.reviewPose(p);window.__sim.review(true)},pose);await page.waitForTimeout(350);await page.screenshot({path:`evidence/${pose.name}.png`});}
 await page.evaluate(()=>window.__sim.review(false));
 const approachClear=await page.evaluate(frame=>{const a=frame.origin,t=frame.tangent,n=frame.outward;for(let d=1.2;d<=12;d+=.25)if(window.__sim.blocked(a[0]+t[0]*9.3+n[0]*d,a[1]+t[1]*9.3+n[1]*d))return false;return true;},survey.runtimeFrame);
 assert.equal(approachClear,true,'Scott entrance approach remains clear after planting');
 await page.evaluate(()=>{window.__sim.reviewPose({x:28,z:-140,yaw:-1.365,pitch:.08});window.__sim.review(true)});await page.waitForTimeout(500);await page.screenshot({path:'evidence/milledoler-unlabelled.png'});await page.evaluate(()=>window.__sim.review(false));
 await page.locator('[data-place="scott"]').click();await page.keyboard.down('ArrowUp');await page.waitForTimeout(8000);await page.keyboard.up('ArrowUp');
 const wall=await page.evaluate(()=>window.__sim.state());assert.equal(await page.evaluate(p=>window.__sim.blocked(p.x,p.z),wall.position),false,'remains outside building');
 await page.keyboard.down('ArrowUp');await page.waitForTimeout(1500);await page.keyboard.up('ArrowUp');
 const wall2=await page.evaluate(()=>window.__sim.state());assert.ok(Math.hypot(wall2.position.x-wall.position.x,wall2.position.z-wall.position.z)<.5,'holds at Scott facade'); assert.ok(wall2.collisionFrames>looked.collisionFrames,'actual controller registered building collision'); console.log('Collision samples',wall.position,wall2.position); assert.ok(Math.hypot(wall2.position.x+36,wall2.position.z-18)<24,'facade prevents full forward displacement'); assert.equal(await page.evaluate(p=>window.__sim.blocked(p.x,p.z),wall2.position),false,'continued forward input cannot enter facade');
 const frontageDistance=(wall2.position.x-survey.runtimeFrame.origin[0])*survey.runtimeFrame.outward[0]+(wall2.position.z-survey.runtimeFrame.origin[1])*survey.runtimeFrame.outward[1];
 assert.ok(frontageDistance>.95,'camera stays outside the projecting Scott frontage');
 await page.keyboard.press('Escape');await page.waitForTimeout(200);await page.locator('#quality').click();assert.match(await page.locator('#quality').textContent(),/Low/);
 await page.goto('http://127.0.0.1:5173/evidence/review.html');
 await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));
 await page.locator('#view').selectOption('scott-garden');
 await page.waitForFunction(()=>[...document.querySelectorAll('#compare img')].every(i=>i.complete&&i.naturalWidth>0));
 assert.match(await page.locator('#compare img').first().getAttribute('src'),/v06\/scott-garden.png/,'view selector changes both comparison images');
 await page.locator('#view').selectOption('scott-approach');
 await page.waitForFunction(()=>[...document.querySelectorAll('#compare img')].every(i=>i.complete&&i.naturalWidth>0));
 await page.locator('#split').fill('65');
 assert.equal(await page.locator('#compare').evaluate(el=>el.style.getPropertyValue('--split')),'65%','comparison slider updates');
 await page.screenshot({path:'evidence/review-page.png'});
 const revisitStart=performance.now();await page.getByRole('link',{name:'Walk this area →'}).click();
 await page.waitForFunction(()=>window.__sim?.state().ready,null,{timeout:30000});
 startup.reviewReturnReadyMs=Math.round(performance.now()-revisitStart);
 assert.deepEqual(await page.evaluate(()=>window.__sim.state().position),{x:-36,z:18},'review link starts at Scott');
 assert.deepEqual(errors,[],'no browser errors');
 await fs.writeFile('evidence/browser-report.json',JSON.stringify({passed:true,checks:['loads','W movement','drag mouse look','Escape pause','paused arrows ignored','three clear spawns','arrow movement is obstructed by actual Scott footprint without penetration','quality toggle','Scott planted entrance approach clear','projecting facade collision','review images, view selector and slider','review link starts at Scott'],startup,scottSamples,landmarks,collision:wall2,errors},null,2));
 console.log(JSON.stringify({passed:true,startup,scottSamples,landmarks,collision:wall2,errors},null,2));
}catch(error){console.error('Browser errors collected:',errors);throw error;}finally{await browser.close()}
