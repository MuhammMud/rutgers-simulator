import {mockWeather,MOCK_WEATHER_LABEL} from './weather-fixture.mjs';
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {PLACES} from '../src/world.js';
import {BOUNDS} from '../src/physics.js';
const browser=await chromium.launch({headless:process.env.HEADLESS==='1'});
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
const errors=[],httpErrors=[],milestones=[],heldKeys=new Set();let initialReadyMs,planningMs,path,walkStart;
const fast=process.env.ROUTE_SPEED==='fast';
const pilot=process.env.ROUTE_SCOPE==='mall',evidenceName=pilot?'garden-walk':'launch-route';
const routePlaces=pilot?{...PLACES,pilotnorth:{name:'Mall north path',x:15,z:-128}}:PLACES;
const ids=pilot?['scott','mall','pilotnorth']:['queens','chapel','yard','scott','mall','honors','studentcenter','gym','library'];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)httpErrors.push({status:r.status(),url:r.url()});});
const read=()=>page.evaluate(()=>window.__sim.state());
async function key(code,on){if(on&&!heldKeys.has(code)){await page.keyboard.down(code);heldKeys.add(code);}else if(!on&&heldKeys.has(code)){await page.keyboard.up(code);heldKeys.delete(code);}}
async function release(){for(const k of [...heldKeys])await key(k,false);}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
try{
 await mockWeather(page);
 await fs.mkdir('evidence',{recursive:true});const startup=performance.now();await page.goto('http://127.0.0.1:5173/?place='+ids[0]);
 await page.waitForFunction(()=>window.__sim?.state().ready,null,{timeout:45000});initialReadyMs=Math.round(performance.now()-startup);
 assert.equal((await read()).controlMode,'keyboard');
 const plannedAt=performance.now();
 // Plan while paused, before measuring walking. Actual runtime collision queries
 // include building bodies, projecting columns, trees and all furniture.
 path=await page.evaluate(({places,bounds,ids})=>{
  const step=2,margin=.7,clearCache=new Map();
  const free=(x,z)=>!window.__sim.blocked(x,z)&&!window.__sim.blocked(x-margin,z)&&!window.__sim.blocked(x+margin,z)&&!window.__sim.blocked(x,z-margin)&&!window.__sim.blocked(x,z+margin);
  const segment=(a,b)=>{const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.ceil(d/.45));for(let k=0;k<=n;k++){const t=k/n;if(!free(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))return false;}return true;};
  const gridKey=(x,z)=>x+','+z;
  const gridFree=(x,z)=>{const k=gridKey(x,z);if(!clearCache.has(k))clearCache.set(k,free(x*step,z*step));return clearCache.get(k);};
  function nearest(p){const x=Math.round(p.x/step),z=Math.round(p.z/step);for(let radius=0;radius<=5;radius++)for(let dx=-radius;dx<=radius;dx++)for(let dz=-radius;dz<=radius;dz++)if(Math.max(Math.abs(dx),Math.abs(dz))===radius&&gridFree(x+dx,z+dz)&&segment(p,{x:(x+dx)*step,z:(z+dz)*step}))return {x:x+dx,z:z+dz};throw new Error('No grid link near '+p.name);}
  function find(start,end){
   const a=nearest(start),b=nearest(end),goal=gridKey(b.x,b.z),nodes=new Map(),closed=new Set(),heap=[];
   const push=n=>{heap.push(n);let i=heap.length-1;while(i){const p=(i-1)>>1;if(heap[p].f<=n.f)break;heap[i]=heap[p];i=p;}heap[i]=n;};
   const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;if(heap[j].f>=last.f)break;heap[i]=heap[j];i=j;}heap[i]=last;}return top;};
   const first={...a,g:0,f:Math.hypot(a.x-b.x,a.z-b.z),parent:null};nodes.set(gridKey(a.x,a.z),first);push(first);let expanded=0,last;
   while(heap.length){const n=pop(),k=gridKey(n.x,n.z);if(closed.has(k))continue;if(k===goal){last=n;break;}closed.add(k);if(++expanded>100000)throw new Error('Route grid limit exceeded');
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){if(!dx&&!dz)continue;const x=n.x+dx,z=n.z+dz,key=gridKey(x,z);if(closed.has(key)||x*step<bounds.minX||x*step>bounds.maxX||z*step<bounds.minZ||z*step>bounds.maxZ||!gridFree(x,z))continue;
     const cost=n.g+Math.hypot(dx,dz),old=nodes.get(key);if(old&&old.g<=cost)continue;
     if(!segment({x:n.x*step,z:n.z*step},{x:x*step,z:z*step}))continue;
     const next={x,z,g:cost,f:cost+Math.hypot(x-b.x,z-b.z),parent:n};nodes.set(key,next);push(next);
    }
   }
   if(!last)throw new Error('No collision-free route from '+start.name+' to '+end.name);
   const raw=[];for(let n=last;n;n=n.parent)raw.push({x:n.x*step,z:n.z*step});raw.reverse();raw.unshift({x:start.x,z:start.z});raw.push({x:end.x,z:end.z});
   const smooth=[raw[0]];for(let i=0;i<raw.length-1;){let next=i+1;for(let j=Math.min(raw.length-1,i+30);j>i+1;j--)if(segment(raw[i],raw[j])){next=j;break;}smooth.push(raw[next]);i=next;}
   return {points:smooth,expanded,length:smooth.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-smooth[i].x,p.z-smooth[i].z),0)};
  }
  return ids.slice(1).map((id,i)=>({from:ids[i],to:id,...find(places[ids[i]],places[id])}));
 },{places:routePlaces,bounds:BOUNDS,ids});planningMs=Math.round(performance.now()-plannedAt);
 await page.waitForTimeout(2000);await page.locator('#play').click();await page.waitForFunction(()=>window.__sim.state().active);
 await page.evaluate(()=>{
  window.__routeMeasure={running:true,intervals:[],last:null,travelMetres:0,lastPosition:null,heapStart:performance.memory?.usedJSHeapSize??null};
  const tick=now=>{const r=window.__routeMeasure;if(!r.running)return;if(r.last!==null)r.intervals.push(now-r.last);r.last=now;const p=window.__sim.state().position;if(r.lastPosition)r.travelMetres+=Math.hypot(p.x-r.lastPosition.x,p.z-r.lastPosition.z);r.lastPosition=p;requestAnimationFrame(tick);};requestAnimationFrame(tick);
 });
 walkStart=performance.now();let progressAt=walkStart,progressPosition=(await read()).position;
 for(const leg of path){
  if(fast)await key('ShiftLeft',true);
  for(const target of leg.points.slice(1)){
   while(true){
    const state=await read();assert.equal(state.active,true,'continuous route remains active');
    const dx=target.x-state.position.x,dz=target.z-state.position.z,distance=Math.hypot(dx,dz);if(distance<.45)break;
    const desired=Math.atan2(-dx,-dz),difference=wrap(desired-state.yaw);
    await key('ArrowLeft',difference>.055);await key('ArrowRight',difference<-.055);await key('ArrowUp',Math.abs(difference)<.24);
    assert.equal(await page.evaluate(p=>window.__sim.blocked(p.x,p.z),state.position),false,'camera stays outside runtime colliders');
    const now=performance.now();if(now-walkStart>12*60*1000)throw new Error('Full route exceeded 12 minutes');
    if(now-progressAt>5000){if(Math.hypot(state.position.x-progressPosition.x,state.position.z-progressPosition.z)<.15)throw new Error('Route stalled near '+leg.to+' at '+JSON.stringify(state.position));progressAt=now;progressPosition=state.position;}
    await page.waitForTimeout(60);
   }
  }
  await release();await page.waitForTimeout(200);const at=await read();milestones.push({id:leg.to,position:at.position,elapsedSeconds:Math.round((performance.now()-walkStart)/1000),collisionFrames:at.collisionFrames});console.log('Walked to',leg.to,JSON.stringify(milestones.at(-1)));
 }
 await release();const measured=await page.evaluate(()=>{const r=window.__routeMeasure;r.running=false;const xs=[...r.intervals].sort((a,b)=>a-b),sum=xs.reduce((a,b)=>a+b,0);return {frameCount:xs.length,averageFps:xs.length*1000/sum,medianFrameMs:xs[Math.floor(xs.length*.5)],p95FrameMs:xs[Math.floor(xs.length*.95)],p99FrameMs:xs[Math.floor(xs.length*.99)],framesOver50ms:xs.filter(x=>x>50).length,framesOver100ms:xs.filter(x=>x>100).length,travelMetres:r.travelMetres,heapStart:r.heapStart,heapEnd:performance.memory?.usedJSHeapSize??null};});
 const durationSeconds=(performance.now()-walkStart)/1000;await page.screenshot({path:`evidence/${evidenceName}-finish.png`});assert.ok(measured.travelMetres>(pilot?100:500),'a substantial continuous campus route was walked');assert.deepEqual(errors,[]);assert.deepEqual(httpErrors,[]);
 const report={passed:true,atmosphere:MOCK_WEATHER_LABEL,movementMode:fast?'Shift fast walk (7 m/s)':'normal walk (3.5 m/s)',viewport:{width:1440,height:900,dpr:1},initialReadyMs,planningMs,route:ids,path:path.map(l=>({from:l.from,to:l.to,length:l.length,waypoints:l.points.length})),milestones,durationSeconds,measured,performanceTargetMet:measured.averageFps>=45,checks:['one initial URL spawn; no teleports during route','actual keyboard walk and turn controller',pilot?'Scott, Mall and north path connected by continuous outdoor walking':'all nine campus arrivals connected by continuous outdoor walking','runtime building, tree, furniture and column collision avoidance','frame intervals collected during the full walk, excluding precomputed route planning','zero console/page/HTTP errors'],limitations:['Automated keyboard steering is a stability/performance test, not a human usability study.','Route follows collision-free exterior space, including lawns and crossings; it is not an accessibility or sidewalk-only route.','One Mac/Chromium at DPR1; heap values are browser estimates, not a leak diagnosis.'],errors,httpErrors};
 await fs.writeFile(`evidence/${evidenceName}-report.json`,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:true,durationSeconds,initialReadyMs,planningMs,measured},null,2));
}catch(error){await release().catch(()=>{});await page.evaluate(()=>{if(window.__routeMeasure)window.__routeMeasure.running=false;}).catch(()=>{});await fs.writeFile(`evidence/${evidenceName}-report.json`,JSON.stringify({passed:false,atmosphere:MOCK_WEATHER_LABEL,error:error.message,initialReadyMs,planningMs,milestones,errors,httpErrors},null,2)+'\n');await page.screenshot({path:`evidence/${evidenceName}-failure.png`}).catch(()=>{});throw error;}finally{await browser.close();}
