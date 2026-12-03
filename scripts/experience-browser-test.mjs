import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {CAMPUS_ARRIVAL,WALK_PATH,WALK_STOPS} from '../src/campus-walk.js';
import {mockWeather,MOCK_WEATHER_LABEL} from './weather-fixture.mjs';
const captureOnly=process.argv.includes('--capture-only');
const dpr=Number(process.env.DPR||1),evidenceDir=process.env.EVIDENCE_DIR||'evidence';assert.ok([1,2].includes(dpr));await fs.mkdir(evidenceDir,{recursive:true});
const browser=await chromium.launch({headless:process.env.HEADLESS==='1'}),page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:dpr}),errors=[],held=new Set(),checks=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const state=()=>page.evaluate(()=>window.__sim.state()),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
async function key(code,on){if(on&&!held.has(code)){await page.keyboard.down(code);held.add(code);}else if(!on&&held.has(code)){await page.keyboard.up(code);held.delete(code);}}
async function release(){for(const code of [...held])await key(code,false);}
try{
 await mockWeather(page);const at=performance.now();await page.goto('http://127.0.0.1:5173/');await page.waitForFunction(()=>window.__sim?.state().ready,null,{timeout:60000});const readyMs=Math.round(performance.now()-at);
 const initial=await state();assert.deepEqual(initial.position,{x:CAMPUS_ARRIVAL.x,z:CAMPUS_ARRIVAL.z});assert.equal(initial.walk.enabled,true);assert.ok(initial.students.stats.students>=8);assert.ok(initial.students.stats.walkers>=2);
 assert.equal(await page.locator('#explore-options').evaluate(e=>e.open),false);await page.waitForTimeout(1800);await page.screenshot({path:`${evidenceDir}/experience-arrival.png`});
 await page.locator('#play').click();await page.waitForFunction(()=>window.__sim.state().active);assert.equal(await page.evaluate(()=>!!document.pointerLockElement),false);await page.waitForTimeout(1900);await page.screenshot({path:`${evidenceDir}/experience-first-steps.png`});
 checks.push('default source-path arrival and one primary action','fictional students rendered','laptop start without pointer lock');
 const liveBefore=(await state()).students.people;await page.waitForTimeout(1500);const liveAfter=(await state()).students.people;
 assert.ok(liveBefore.some((p,i)=>Math.hypot(p.x-liveAfter[i].x,p.z-liveAfter[i].z)>.4),'ambient walkers move');
 if(captureOnly){await fs.writeFile(`${evidenceDir}/experience-initial-report.json`,JSON.stringify({readyMs,initial,checks,errors},null,2)+'\n');assert.deepEqual(errors,[]);console.log(JSON.stringify({readyMs,students:initial.students.stats,errors}));}
 else{
  for(const p of WALK_PATH){assert.equal(await page.evaluate(p=>window.__sim.blocked(p.x,p.z),p),false,'all discovery path vertices are clear');}
  const began=performance.now();await page.evaluate(()=>{window.__experienceFrames={last:null,values:[],running:true};const tick=t=>{const r=window.__experienceFrames;if(!r.running)return;if(r.last!==null)r.values.push(t-r.last);r.last=t;requestAnimationFrame(tick);};requestAnimationFrame(tick);});
  const visits=[];
  for(let index=1;index<WALK_PATH.length;index++){
   const target=WALK_PATH[index];let lastProgress=performance.now(),lastPosition=(await state()).position;
   while(true){const s=await state(),dx=target.x-s.position.x,dz=target.z-s.position.z;if(Math.hypot(dx,dz)<.45)break;
    const turn=wrap(Math.atan2(-dx,-dz)-s.yaw);await key('ArrowLeft',turn>.045);await key('ArrowRight',turn<-.045);await key('ArrowUp',Math.abs(turn)<.16);
    assert.equal(await page.evaluate(p=>window.__sim.blocked(p.x,p.z),s.position),false,'player stays outside blockers');
    if(performance.now()-lastProgress>5000){assert.ok(Math.hypot(s.position.x-lastPosition.x,s.position.z-lastPosition.z)>.15,'discovery walk does not stall');lastProgress=performance.now();lastPosition=s.position;}
    assert.ok(performance.now()-began<120000,'short walk completes within two minutes of automated input');await page.waitForTimeout(60);
   }
   await release();await page.waitForTimeout(250);const stop=WALK_STOPS.find(s=>s.point===index);if(!stop)continue;
   assert.equal(await page.locator('#discovery-name').textContent(),stop.name);await page.locator('#look-at-stop').click();await page.waitForTimeout(1700);
   const facing=await state(),desired=Math.atan2(facing.position.x-stop.target[0],facing.position.z-stop.target[1]);assert.ok(Math.abs(wrap(desired-facing.yaw))<.04,'optional look control faces the discovery');assert.ok(Math.abs(facing.pitch-stop.pitch)<.01,'optional look settles pitch');
   if(stop.id==='murray'){await page.evaluate(p=>window.__sim.reviewPose({pitch:p}),-.4);await page.locator('#look-at-stop').click();await page.waitForTimeout(1700);assert.ok(Math.abs((await state()).pitch-stop.pitch)<.01,'already aligned yaw still corrects pitch');
    await page.evaluate(()=>window.__sim.reviewPose({pitch:-.4}));await page.locator('#look-at-stop').click();await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(120);assert.ok(Math.abs((await state()).pitch-stop.pitch)<.003,'changed reduced-motion preference settles focus immediately');await page.emulateMedia({reducedMotion:'no-preference'});
    await page.evaluate(()=>window.__sim.reviewPose({pitch:-.4}));await page.locator('#look-at-stop').click();await page.mouse.move(720,420);await page.mouse.down();await page.mouse.move(820,450,{steps:4});await page.mouse.up();const manual=await state();await page.waitForTimeout(350);assert.ok(Math.abs((await state()).pitch-manual.pitch)<.001,'manual dragging cancels optional look');await page.locator('#look-at-stop').click();await page.waitForTimeout(1700);
   }
   await page.screenshot({path:`${evidenceDir}/experience-${stop.id}.png`});visits.push({id:stop.id,position:facing.position,discovered:facing.walk.discovered});await page.locator('#dismiss-discovery').click();
  }
  const end=await state(),walkSeconds=(performance.now()-began)/1000;assert.deepEqual(end.walk.discovered,WALK_STOPS.map(s=>s.id));assert.match(await page.locator('#walk-progress').textContent(),/COMPLETE/);
  const timing=await page.evaluate(()=>{const r=window.__experienceFrames;r.running=false;const xs=r.values.sort((a,b)=>a-b);return {frames:xs.length,averageFps:1000*xs.length/xs.reduce((a,b)=>a+b,0),p95Ms:xs[Math.floor(xs.length*.95)],framesOver50ms:xs.filter(v=>v>50).length};});
  checks.push('actual keyboard follows all path bends','all three discoveries reached once','optional landmark look control','walk completes without stalls or penetration');
  await page.keyboard.press('Escape');const paused=await state();await page.keyboard.press('ArrowUp');await page.waitForTimeout(200);assert.deepEqual((await state()).position,paused.position);assert.deepEqual((await state()).walk.discovered,paused.walk.discovered);
  await page.locator('#destination').selectOption('queens');await page.locator('#visit').click();assert.equal((await state()).walk.enabled,false);assert.equal(new URL(page.url()).searchParams.get('place'),'queens');
  await page.keyboard.press('Escape');await page.locator('#restart-walk').click();assert.equal((await state()).walk.stage,0);assert.deepEqual((await state()).position,{x:CAMPUS_ARRIVAL.x,z:CAMPUS_ARRIVAL.z});
  await page.locator('#leave-walk').click();assert.equal((await state()).walk.enabled,false);assert.equal(await page.locator('#walk-panel').isVisible(),false);
  checks.push('pause preserves progress and clears movement','destination travel leaves optional walk','restart resets route and discoveries','free exploration hides guidance');
  const context=await browser.newContext({viewport:{width:1366,height:768},deviceScaleFactor:1,reducedMotion:'reduce'}),reduced=await context.newPage();await mockWeather(reduced);await reduced.goto('http://127.0.0.1:5173/');await reduced.waitForFunction(()=>window.__sim?.state().ready,null,{timeout:60000});await reduced.locator('#play').click();const peopleA=await reduced.evaluate(()=>window.__sim.state().students.people);await reduced.waitForTimeout(1400);const peopleB=await reduced.evaluate(()=>window.__sim.state().students.people);assert.deepEqual(peopleA.map(p=>[p.x,p.z,p.yaw]),peopleB.map(p=>[p.x,p.z,p.yaw]));await context.close();checks.push('reduced motion freezes ambient locomotion');
  assert.deepEqual(errors,[]);await fs.writeFile(`${evidenceDir}/experience-browser-report.json`,JSON.stringify({passed:true,atmosphere:MOCK_WEATHER_LABEL,readyMs,viewport:{width:1440,height:900,dpr},students:initial.students.stats,visits,walk:{durationSeconds:walkSeconds,collisionFrames:end.collisionFrames,timing},checks,errors},null,2)+'\n');console.log(JSON.stringify({passed:true,readyMs,students:initial.students.stats,timing,collisionFrames:end.collisionFrames,checks,errors}));
 }
}catch(e){await page.screenshot({path:`${evidenceDir}/experience-failure.png`}).catch(()=>{});console.error(errors);throw e;}finally{await release().catch(()=>{});await browser.close();}
