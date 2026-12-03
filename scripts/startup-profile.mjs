// Fresh browser profiles distinguish local transfer from CPU/first-frame startup.
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
const samples=[];
for(let sample=1;sample<=2;sample++){
 const browser=await chromium.launch({headless:false});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:1});
  await page.addInitScript(()=>{
   window.startupProfile={milestones:{},longTasks:[]};
   try{new PerformanceObserver(list=>{for(const e of list.getEntries())window.startupProfile.longTasks.push({start:e.startTime,duration:e.duration});}).observe({entryTypes:['longtask']});}catch{}
   const scan=()=>{
    const m=window.startupProfile.milestones,p=document.querySelector('#play'),f=document.querySelector('#perf'),s=document.querySelector('#loading-status');
    if(p&&!p.disabled&&m.playEnabled===undefined)m.playEnabled=performance.now();
    if(f&&f.textContent.includes('FPS')&&m.firstFps===undefined){m.firstFps=performance.now();m.firstFpsLabel=f.textContent;}
    if(s&&s.textContent.includes('buildings')&&m.preparingBuildings===undefined)m.preparingBuildings=performance.now();
   };
   new MutationObserver(scan).observe(document,{subtree:true,attributes:true,childList:true,characterData:true});
   document.addEventListener('DOMContentLoaded',()=>{window.startupProfile.milestones.domReady=performance.now();scan();});
   window.addEventListener('load',()=>{window.startupProfile.milestones.load=performance.now();scan();});
  });
  const start=performance.now();
  await page.goto(process.env.PREVIEW_URL||'http://127.0.0.1:5181/?place=queens',{waitUntil:'domcontentloaded'});
  const gotoMs=performance.now()-start;
  await page.waitForFunction(()=>window.startupProfile.milestones.firstFps!==undefined,null,{timeout:60000});
  await page.waitForTimeout(1200);
  const details=await page.evaluate(()=>({
   ...window.startupProfile,navigation:performance.getEntriesByType('navigation').map(e=>e.toJSON()),
   resources:performance.getEntriesByType('resource').map(e=>({name:new URL(e.name).pathname,initiator:e.initiatorType,start:e.startTime,duration:e.duration,responseStart:e.responseStart,responseEnd:e.responseEnd,transferSize:e.transferSize})),
   finalFps:document.querySelector('#perf').textContent
  }));
  const result={sample,condition:'Fresh Chromium process/profile; OS and driver caches may remain warm from prior runs',gotoMs,...details};samples.push(result);
  console.log(JSON.stringify(result));
 }finally{await browser.close();}
}
await fs.writeFile('evidence/production-startup-profile.json',JSON.stringify({testedAt:new Date().toISOString(),samples},null,2)+'\n');
