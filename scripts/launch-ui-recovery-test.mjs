import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:process.env.HEADLESS==='1'}),expectedErrors=[],checks=[];
try{
 const phone=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),phonePage=await phone.newPage();
 await phonePage.goto('http://127.0.0.1:5173');await phonePage.locator('#phone-notice').waitFor({state:'visible'});
 assert.equal(await phonePage.locator('#toast').isVisible(),false,'empty toast is absent, including during its initial opacity transition');
 assert.equal(await phonePage.locator('#desktop-start').isVisible(),false);assert.equal(await phonePage.evaluate(()=>window.__sim===undefined),true);
 await phonePage.screenshot({path:'evidence/phone-desktop-notice.png'});await phone.close();checks.push('phone notice has no unsupported controls or empty toast');
 const context=await browser.newContext({viewport:{width:1366,height:768},deviceScaleFactor:1}),page=await context.newPage();
 page.on('pageerror',e=>expectedErrors.push(e.message));page.on('console',m=>{if(m.type()==='error')expectedErrors.push(m.text());});
 await page.route('**/data/osm.json',route=>route.fulfill({status:503,contentType:'application/json',body:'{}'}));
 await page.goto('http://127.0.0.1:5173');await page.locator('#error').waitFor({state:'visible'});
 assert.equal(await page.locator('#desktop-start').isVisible(),false,'unavailable controls are hidden on failure');
 assert.equal(await page.locator('#play').isEnabled(),false);
 const welcome=await page.locator('#welcome').boundingBox();
 for(const id of ['error','retry']){const box=await page.locator('#'+id).boundingBox();assert.ok(box.y>=welcome.y&&box.y+box.height<=welcome.y+welcome.height,id+' is inside initial panel viewport without scrolling');}
 await page.screenshot({path:'evidence/laptop-loading-error.png'});checks.push('load failure and Retry are immediately visible at laptop size');
 const count=expectedErrors.length;await page.unroute('**/data/osm.json');await page.locator('#retry').click();await page.waitForFunction(()=>window.__sim?.state().ready,null,{timeout:40000});
 assert.equal(await page.locator('#desktop-start').isVisible(),true);assert.equal(await page.locator('#play').isEnabled(),true);assert.equal(await page.locator('#retry').isVisible(),false);assert.equal(expectedErrors.length,count);
 await context.close();checks.push('Retry reloads campus and restores start controls without new errors');
 const report={passed:true,checks,expectedErrors};await fs.writeFile('evidence/launch-ui-recovery-report.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{await browser.close();}
