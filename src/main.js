import * as THREE from 'three';
import {atmosphere} from './atmosphere.js';
import {fetchCampusWeather,FALLBACK_WEATHER,REFRESH_MS,weatherIsFresh} from './weather.js';
import {buildWorld,PLACES} from './world.js';
import {move,blocked,safeLanding,followGroundHeight,BOUNDS} from './physics.js';
import {NAVIGATION_MODES,MODE_LABELS,validMode,lookInput,walkInput,WALK_KEYS,MAX_PITCH} from './navigation.js';
import {CAMPUS_ARRIVAL,WALK_PATH,WALK_STOPS,createCampusWalk,advanceCampusWalk,campusWalkGuidance} from './campus-walk.js';
import {validTravelMode,updateTravelVelocity} from './travel-mode.js';
import './style.css';
import {createPlayerView} from './player-view.js';
import {createLoadingScreen} from './loading-screen.js';
import {createTeleportMap,findMapTarget} from './teleport-map.js';
import {createMapPlaces,canonicalPlaceId} from './map-places.js';
import {createTouchControls,touchMovement} from './touch-controls.js';
import {getDeviceProfile} from './device-profile.js';
import './teleport-map.css';
import './mobile.css';
const $=s=>document.querySelector(s), canvas=$('#world'), keys=new Set();
// A shareable touch preview also lets hybrid devices choose the phone controls.
const touchPreview=new URLSearchParams(location.search).get('controls')==='touch';
const deviceProfile=getDeviceProfile({coarsePointer:matchMedia('(pointer: coarse)').matches,finePointer:matchMedia('(any-pointer: fine)').matches,width:innerWidth,height:innerHeight,forceMobile:touchPreview});
const touchDevice=deviceProfile.mobile;
document.body.classList.toggle('touch-device',touchDevice);
const mapPlaces=createMapPlaces(PLACES);
const entryId=new URLSearchParams(location.search).get('place');
const daylightReview=import.meta.env.DEV&&new URLSearchParams(location.search).get('lighting')==='daylight';
const explicitEntry=Object.hasOwn(PLACES,entryId),entryPlace=explicitEntry?PLACES[entryId]:PLACES.scott;
const campusWalk=createCampusWalk(false),motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
let teleportMap,playerView,touchControls,preparingArrival=false,resumeAfterMap=false,travelMode='walk',thirdPerson=true,shoulder=1;
const loadingScreen=createLoadingScreen();
let reducedMotion=motionPreference.matches,introDisabled=true,introTime=0,arrivalSettling=0,focusTarget=null,discoveryStop=null;
motionPreference.addEventListener('change',e=>{reducedMotion=e.matches;if(reducedMotion){arrivalSettling=0;if(focusTarget){yaw=focusTarget.yaw;pitch=focusTarget.pitch;focusTarget=null;}}});
let renderer,world,lighting,shadowAnchor,active=false,yaw=entryPlace.yaw,pitch=entryPlace.pitch,low=touchDevice,ready=false,controlMode=touchDevice?'drag':'mouse',collisionFrames=0,hasStarted=false;
let weather=FALLBACK_WEATHER,weatherBusy=false,weatherFetchedAt=0;
const position={x:entryPlace.x,z:entryPlace.z},velocity={x:0,z:0},visited=new Set();
const scene=new THREE.Scene();scene.background=new THREE.Color('#b9cecd');scene.fog=new THREE.Fog('#c6d2c5',115,420);
const camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,1900);camera.rotation.order='YXZ';
function toast(message){$('#toast').textContent=message;$('#toast').style.opacity=1;clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').style.opacity=0,3600);}
let dragging=false,mouseX=0,mouseY=0,reviewEyeHeight=1.72,cameraGroundHeight=null;
function groundHeightAt(x=position.x,z=position.z){const h=world?.heightAt?.(x,z);return Number.isFinite(h)?h:0;}
function resetGroundHeight(){playerView?.reset();cameraGroundHeight=followGroundHeight(cameraGroundHeight,groundHeightAt(),0,{reset:true});}
function safeArrival(x,z){return ready&&safeLanding(x,z,world.polys,world.circles,world.isSafeGround);}
function clearInput(){keys.clear();velocity.x=velocity.z=0;dragging=false;touchControls?.reset();}
function playLabel(){return travelMode==='bike'?(hasStarted?'Continue your ride  →':'Explore by bike  →'):hasStarted?'Continue your walk  →':campusWalk.enabled?'Begin the College Ave walk  →':(explicitEntry?'Start exploring  →':'Explore from Scott Hall  →');}
function stop(){active=false;clearInput();focusTarget=null;document.body.classList.remove('playing');$('#crosshair').hidden=true;if(hasStarted)$('#explore-options').open=true;if(document.pointerLockElement===canvas)document.exitPointerLock();if(ready)$('#play').textContent=playLabel();}
function activate(){
 if(!ready||preparingArrival||teleportMap?.isOpen())return;
 if(!hasStarted){
  if(!safeArrival(position.x,position.z)){
   const target=findMapTarget(position,BOUNDS,safeArrival);
   if(!target){toast('Open the map with M and choose safe ground to begin.');return;}
   position.x=target.x;position.z=target.z;
  }
  resetGroundHeight();if(!introDisabled&&!reducedMotion)arrivalSettling=1;
 }
 active=true;hasStarted=true;clearInput();document.body.classList.add('playing');$('#crosshair').hidden=touchDevice||thirdPerson||controlMode==='keyboard';canvas.focus({preventScroll:true});
}
function syncMode(){
 $('#navigation-mode').value=controlMode;$('#lookmode').textContent='Controls: '+MODE_LABELS[controlMode];
 const keyboard=controlMode==='keyboard',verb=travelMode==='bike'?'Ride':'Walk';
 $('#walking-help').innerHTML=keyboard?`<kbd>↑ ↓</kbd> ${verb} <kbd>← →</kbd> Turn`:`<kbd>W A S D</kbd> / <kbd>Arrows</kbd> ${verb}`;
 $('#navigation-help').innerHTML=keyboard?`<span><kbd>↑ ↓</kbd> ${verb} <kbd>← →</kbd> Turn</span><small><kbd>A D</kbd> Move sideways · <kbd>PgUp PgDn</kbd> Look up/down · <kbd>0</kbd> Level view<br>You can also drag the view with your trackpad.</small>`:`<span><kbd>W A S D</kbd> / <kbd>Arrows</kbd> ${verb}</span><small>`+(controlMode==='mouse'?'Move the mouse to look; Escape releases it.':'Hold and drag the view to look around.')+'<br><kbd>PgUp PgDn</kbd> Look up/down · <kbd>0</kbd> Level view</small>';
 $('#travel-help').innerHTML=travelMode==='bike'?'<kbd>Space</kbd> Brake · <kbd>Shift</kbd> Pedal faster · <kbd>M</kbd> Map':'<kbd>Shift</kbd> Faster · <kbd>E / B</kbd> Bike · <kbd>M</kbd> Map';
 $('.arrival-help').innerHTML=keyboard?`<kbd>↑ ↓</kbd> ${verb} <kbd>← →</kbd> Turn · no mouse needed`:`<kbd>W A S D</kbd> ${verb} · ${controlMode==='mouse'?'mouse to look':'drag to look'}`;
}
function setTravelMode(mode,{announce=true}={}){
 const next=validTravelMode(mode);if(next===travelMode){if(active)canvas.focus({preventScroll:true});return;}
 travelMode=next;clearInput();focusTarget=null;arrivalSettling=0;
 if(next==='bike'){leaveWalk();introDisabled=true;}
 document.body.classList.toggle('biking',next==='bike');
 document.querySelectorAll('[data-travel-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.travelMode===next)));
 syncMode();if(ready)$('#play').textContent=playLabel();
 if($('#touch-bike')){$('#touch-bike').textContent=next==='bike'?'Walk':'Bike';$('#touch-bike').setAttribute('aria-pressed',String(next==='bike'));$('#touch-bike').setAttribute('aria-label',next==='bike'?'Switch to walking':'Switch to biking');}
 if(announce)toast(next==='bike'?(touchDevice?'Bike selected. Release the joystick to brake.':'Bike selected. Explore freely; Space brakes, B returns to walking.'):'Walking selected. Take your time around campus.');
 if(active)canvas.focus({preventScroll:true});
}
document.querySelectorAll('[data-travel-mode]').forEach(button=>button.addEventListener('click',()=>{if(ready&&!preparingArrival&&!teleportMap?.isOpen())setTravelMode(button.dataset.travelMode);}));
function setMode(mode){stop();controlMode=validMode(mode);syncMode();}
function setView(next,{announce=true}={}){
 thirdPerson=Boolean(next);playerView?.reset();document.body.classList.toggle('third-person',thirdPerson);
 $('#view-mode').innerHTML='View: '+(thirdPerson?'Third person':'First person')+' <kbd>F</kbd>';
 $('#view-mode').setAttribute('aria-label','Camera view: '+(thirdPerson?'third person':'first person')+'. F toggles, V selects first person.');
 $('#crosshair').hidden=touchDevice||!active||thirdPerson||controlMode==='keyboard';
 if($('#touch-view')){$('#touch-view').textContent=thirdPerson?'1st person':'3rd person';$('#touch-view').setAttribute('aria-label',thirdPerson?'Switch to first person':'Switch to third person');$('#touch-view').setAttribute('aria-pressed',String(thirdPerson));}
 if(announce)toast(touchDevice?(thirdPerson?'Third-person view':'First-person view'):(thirdPerson?'Third person · Q swaps shoulder; V returns to first person.':'First person · F returns to third person.'));
 if(active)canvas.focus({preventScroll:true});
}
$('#view-mode').onclick=()=>{if(ready&&!preparingArrival)setView(!thirdPerson);};
function captureFallback(){if(controlMode!=='mouse'||!ready)return;controlMode='drag';syncMode();activate();toast('Mouse capture unavailable. Hold and drag the view to look.');}
async function play(){if(!ready||preparingArrival||teleportMap?.isOpen())return;if(touchDevice||controlMode!=='mouse'){activate();return;}try{await canvas.requestPointerLock();}catch{captureFallback();}}
$('#play').addEventListener('click',play);
function leaveWalk(){campusWalk.enabled=false;$('#walk-panel').hidden=true;$('#discovery').hidden=true;focusTarget=null;}
$('#free-explore').onclick=()=>{leaveWalk();play();};
$('#leave-walk').onclick=()=>{leaveWalk();canvas.focus({preventScroll:true});};
$('#dismiss-discovery').onclick=()=>{$('#discovery').hidden=true;canvas.focus({preventScroll:true});};
$('#look-at-stop').onclick=()=>{if(!discoveryStop)return;focusTarget={yaw:Math.atan2(position.x-discoveryStop.target[0],position.z-discoveryStop.target[1]),pitch:discoveryStop.pitch};if(reducedMotion){yaw=focusTarget.yaw;pitch=focusTarget.pitch;focusTarget=null;}canvas.focus({preventScroll:true});};
$('#restart-walk').onclick=async()=>{if(!ready||preparingArrival)return;const arrival=findMapTarget(CAMPUS_ARRIVAL,BOUNDS,safeArrival);if(!arrival){toast('Choose a safe starting spot on the campus map.');return;}if(!await prepareArrival(arrival))return;setTravelMode('walk',{announce:false});Object.assign(campusWalk,createCampusWalk());clearInput();Object.assign(position,{x:arrival.x,z:arrival.z});resetGroundHeight();yaw=CAMPUS_ARRIVAL.yaw;pitch=CAMPUS_ARRIVAL.pitch;hasStarted=false;introDisabled=false;$('#discovery').hidden=true;const url=new URL(location.href);url.searchParams.delete('place');history.replaceState(null,'',url);play();};
$('#navigation-mode').addEventListener('change',e=>setMode(e.target.value));
$('#lookmode').onclick=()=>{setMode(NAVIGATION_MODES[(NAVIGATION_MODES.indexOf(controlMode)+1)%NAVIGATION_MODES.length]);toast(MODE_LABELS[controlMode]+' selected. Continue when you’re ready.');};
$('#pause').onclick=stop;$('#retry').onclick=()=>location.reload();
canvas.addEventListener('click',()=>{if(!active&&ready)play();});
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement===canvas){if(teleportMap?.isOpen()){document.exitPointerLock();return;}if(controlMode==='mouse')activate();else document.exitPointerLock();}else if(controlMode==='mouse')stop();});
document.addEventListener('pointerlockerror',captureFallback);
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.pointerType==='pen'||!active||e.button!==0)return;dragging=true;mouseX=e.clientX;mouseY=e.clientY;canvas.focus({preventScroll:true});});
window.addEventListener('pointerup',()=>dragging=false);window.addEventListener('pointercancel',()=>dragging=false);
window.addEventListener('mousemove',e=>{if(touchDevice||!active||(!document.pointerLockElement&&!dragging))return;const dx=document.pointerLockElement?e.movementX:e.clientX-mouseX,dy=document.pointerLockElement?e.movementY:e.clientY-mouseY;mouseX=e.clientX;mouseY=e.clientY;focusTarget=null;yaw-=dx*.002;pitch=Math.max(-MAX_PITCH,Math.min(MAX_PITCH,pitch-dy*.002));});
window.addEventListener('keydown',e=>{
 if(preparingArrival)return;
 if(e.code==='KeyM'&&!e.target.closest?.('input,textarea,select,[contenteditable=true]')){if(!e.repeat&&ready){e.preventDefault();teleportMap?.toggle();}return;}
 if(e.code==='Escape'){if(teleportMap?.isOpen()){e.preventDefault();teleportMap.close();}else stop();return;}
 if(teleportMap?.isOpen())return;
 if(['KeyB','KeyE'].includes(e.code)&&!e.target.closest?.('select,input,textarea,[contenteditable=true]')){if(!e.repeat&&ready){e.preventDefault();setTravelMode(travelMode==='walk'?'bike':'walk');}return;}
 if(['KeyF','KeyV','KeyQ'].includes(e.code)&&!e.target.closest?.('select,input,textarea,[contenteditable=true]')){
  if(!e.repeat&&ready){e.preventDefault();if(e.code==='KeyQ'){shoulder*=-1;playerView?.reset();if(thirdPerson)toast('Camera shoulder switched.');}else setView(e.code==='KeyF'?!thirdPerson:false);}return;
 }
 if(!active||e.target.closest?.('select,input,textarea,button,a'))return;
 if(WALK_KEYS.has(e.code)||(travelMode==='bike'&&e.code==='Space')){e.preventDefault();if(e.code==='Digit0')pitch=0;keys.add(e.code);}
});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
// A far teleport prepares its destination before changing physical position.
// While moving normally, the streaming queue runs incrementally behind the fog.
async function prepareArrival(target){
 if(preparingArrival)return false;
 if(!world.streaming.needsPreparation(target))return true;
 preparingArrival=true;stop();loadingScreen.begin();
 try{
  await world.streaming.prepare(target,{onProgress:f=>loadingScreen.stage('Preparing your next stop…','Loading the scenery around your destination.',f*85)});
  await loadingScreen.stage('Warming up nearby materials…','Getting this part of campus ready.',90);
  await renderer.compileAsync(scene,camera);renderer.shadowMap.needsUpdate=true;
  await loadingScreen.stage('Your destination is ready.','Continue exploring College Avenue.',100);
  return true;
 }catch(error){console.error(error);$('#error').textContent='That area could not be prepared. Please retry or reload.';$('#retry').hidden=false;return false;}
 finally{preparingArrival=false;loadingScreen.finish();}
}

async function teleport(id){
 if(preparingArrival||!ready||!Object.hasOwn(PLACES,id))return false;
 const p=PLACES[id],target=findMapTarget(p,BOUNDS,safeArrival);
 if(!target){toast('No clear, gently sloped ground near that place. Choose another spot on the map.');return false;}
 if(!await prepareArrival(target))return false;
 leaveWalk();introDisabled=true;arrivalSettling=0;clearInput();position.x=target.x;position.z=target.z;resetGroundHeight();yaw=p.yaw;pitch=p.pitch;$('#destination').value=canonicalPlaceId(id)||'';$('#location').textContent=mapPlaces[canonicalPlaceId(id)]?.name||p.name;
 const url=new URL(location.href);url.searchParams.set('place',id);history.replaceState(null,'',url);toast(target.adjusted?`Arrived on nearby clear ground at ${p.name}.`:p.description);return true;
}
async function teleportToPoint(p){
 if(preparingArrival||!ready||!p||!safeArrival(p.x,p.z)){toast('Choose an open spot with gently sloped ground.');return false;}
 if(!await prepareArrival(p))return false;
 leaveWalk();introDisabled=true;arrivalSettling=0;reviewEyeHeight=1.72;clearInput();
 position.x=p.x;position.z=p.z;resetGroundHeight();pitch=0;focusTarget=null;resumeAfterMap=true;
 const url=new URL(location.href);url.searchParams.delete('place');history.replaceState(null,'',url);
 toast('You’re here. Keep exploring College Avenue.');return true;
}
document.querySelectorAll('[data-place]').forEach(b=>b.onclick=async()=>{if(await teleport(b.dataset.place))play();});$('#reset').onclick=async()=>{const resume=active;if(await teleport('scott')&&resume)play();};
function syncQuality(){
 $('#quality').textContent='Quality: '+(low?(touchDevice?'Phone':'Low'):'High');
 if($('#touch-quality'))$('#touch-quality').textContent='Graphics: '+(low?'Phone':'Detailed');
}
$('#quality').onclick=()=>{if(!ready)return;low=!low;renderer.setPixelRatio(Math.min(devicePixelRatio,low?1:touchDevice?1.5:2));renderer.shadowMap.enabled=!low;lighting.sun.castShadow=!low;renderer.shadowMap.needsUpdate=true;scene.traverse(o=>{if(o.material)for(const material of [o.material].flat())material.needsUpdate=true;});syncQuality();};
window.addEventListener('resize',()=>{clearInput();camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer?.setSize(innerWidth,innerHeight)});
for(const [id,p] of Object.entries(mapPlaces)){const option=document.createElement('option');option.value=id;option.textContent=p.mapNumber+'. '+p.name;$('#destination').append(option);}
$('#destination').value=explicitEntry?(canonicalPlaceId(entryId)||''):'scott';$('#explore-options').open=explicitEntry;
$('#visit').onclick=async()=>{if(await teleport($('#destination').value))play();};
syncMode();setView(true,{announce:false});$('#location').textContent=entryPlace.name;
const mc=$('#map').getContext('2d');
function minimap(){const w=300,h=280,s=.70;mc.clearRect(0,0,w,h);mc.fillStyle='#e5e4cd';mc.fillRect(0,0,w,h);const xy=(x,z)=>[w/2+(x-position.x)*s,h/2+(z-position.z)*s];
 for(const e of world.roads.concat(world.paths)){mc.beginPath();e.points.forEach((p,i)=>{const q=xy(...p);i?mc.lineTo(...q):mc.moveTo(...q)});mc.strokeStyle=world.roads.includes(e)?'#b9bbaf':'#f9f3df';mc.lineWidth=world.roads.includes(e)?6:2;mc.stroke();}
 for(const e of world.buildings){mc.beginPath();e.points.forEach((p,i)=>i?mc.lineTo(...xy(...p)):mc.moveTo(...xy(...p)));mc.fillStyle='#b3a58d';mc.fill();}
 if(campusWalk.enabled){mc.beginPath();WALK_PATH.forEach((p,i)=>i?mc.lineTo(...xy(p.x,p.z)):mc.moveTo(...xy(p.x,p.z)));mc.strokeStyle='#a6523c';mc.lineWidth=3;mc.stroke();for(const [i,stop]of WALK_STOPS.entries()){const p=WALK_PATH[stop.point];mc.beginPath();mc.arc(...xy(p.x,p.z),i===campusWalk.stage?6:4,0,Math.PI*2);mc.fillStyle=i<campusWalk.stage?'#748947':'#a6523c';mc.fill();}}
 Object.entries(mapPlaces).forEach(([id,p])=>{const q=xy(p.x,p.z);mc.beginPath();mc.arc(...q,7,0,Math.PI*2);mc.fillStyle=visited.has(id)?'#7d8f5b':'#a73742';mc.fill();mc.fillStyle='#fff5df';mc.font='9px Arial';mc.textAlign='center';mc.fillText(String(p.mapNumber),q[0],q[1]+3)});
 mc.save();mc.translate(...xy(position.x,position.z));mc.rotate(-yaw);mc.beginPath();mc.moveTo(0,-7);mc.lineTo(5,5);mc.lineTo(0,3);mc.lineTo(-5,5);mc.closePath();mc.fillStyle='#253e40';mc.strokeStyle='#fff';mc.lineWidth=2;mc.stroke();mc.fill();mc.restore();
}
let last=performance.now(),lastRender=0,fpsStart=last,frames=0,elapsed=0,stats={fps:0,calls:0,triangles:0};
function updateWalk(){
 if(active){const found=advanceCampusWalk(campusWalk,position);if(found){discoveryStop=found;$('#discovery-name').textContent=found.name;$('#discovery-detail').textContent=found.detail;$('#discovery').hidden=false;}}
 const g=campusWalkGuidance(campusWalk,position,yaw);$('#walk-panel').hidden=!g;if(!g)return;
 $('#walk-progress').textContent=g.complete?'THE SHORT WALK · COMPLETE':`THE SHORT WALK · ${campusWalk.stage+1} OF ${WALK_STOPS.length}`;
 $('#walk-name').textContent=g.complete?'A little more familiar.':g.stop.name;
 $('#walk-hint').textContent=g.complete?'Three moments on College Avenue.':g.stop.lead;
 $('#walk-distance').textContent=g.complete?'✓':Math.round(g.distance)+' m';
 $('#walk-arrow').hidden=g.complete;$('#walk-arrow').style.transform=`rotate(${-g.turn*180/Math.PI||0}deg)`;$('#walk-complete').hidden=!g.complete;
}
function frame(now){requestAnimationFrame(frame);if(!ready||preparingArrival||document.hidden){last=now;return;}
 // Cap phone work to 30Hz (and paused menus to 10Hz), preserving elapsed-time motion.
 const interval=touchDevice?(active?1000/30:100):0;
 if(interval&&now-lastRender<interval-1)return;
 lastRender=now;const dt=Math.min((now-last)/1000,.05);last=now;
 try{if(world.streaming?.update(position))renderer.shadowMap.needsUpdate=true;}catch(error){console.error(error);stop();ready=false;$('#error').textContent='The next part of campus could not be prepared. Reload to continue.';$('#retry').hidden=false;$('#play').disabled=true;$('#visit').disabled=true;return;}
 if(active){
  ({yaw,pitch}=lookInput({yaw,pitch},keys,dt,controlMode));const dir=walkInput(keys,yaw,controlMode);
  const stick=touchControls?.read();if(stick){const touch=touchMovement(stick,yaw);dir.x+=touch.x;dir.z+=touch.z;}
  updateTravelVelocity(velocity,dir,dt,{mode:travelMode,fast:keys.has('ShiftLeft')||keys.has('ShiftRight'),brake:keys.has('Space')||(touchDevice&&Math.hypot(dir.x,dir.z)<.001)});
  const targetX=position.x+velocity.x*dt,targetZ=position.z+velocity.z*dt;
  move(position,velocity.x*dt,velocity.z*dt,world.polys,world.circles,world.canTraverse);
  if(Math.hypot(position.x-targetX,position.z-targetZ)>.005){collisionFrames++;if(Math.abs(position.x-targetX)>.005)velocity.x=0;if(Math.abs(position.z-targetZ)>.005)velocity.z=0;}
 }
 const anchor=[Math.round(position.x/128)*128,Math.round(position.z/128)*128,Math.round(groundHeightAt()/2)*2];
 if(!shadowAnchor||anchor.some((v,i)=>v!==shadowAnchor[i])){shadowAnchor=anchor;lighting.sun.position.set(anchor[0],anchor[2],anchor[1]).add(lighting.offset);lighting.sun.target.position.set(anchor[0],anchor[2],anchor[1]);lighting.sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true;}
 if(focusTarget){if(keys.size||dragging)focusTarget=null;else{const turn=Math.atan2(Math.sin(focusTarget.yaw-yaw),Math.cos(focusTarget.yaw-yaw)),t=1-Math.exp(-5*dt);yaw+=turn*t;pitch+=(focusTarget.pitch-pitch)*t;if(Math.abs(turn)<.003&&Math.abs(focusTarget.pitch-pitch)<.003){yaw=focusTarget.yaw;pitch=focusTarget.pitch;focusTarget=null;}}}
 introTime+=dt;arrivalSettling=Math.max(0,arrivalSettling-dt*.8);const intro=!hasStarted&&!introDisabled&&!reducedMotion;
 const lift=intro?1:arrivalSettling*arrivalSettling*(3-2*arrivalSettling);
 cameraGroundHeight=followGroundHeight(cameraGroundHeight,groundHeightAt(),dt,{reducedMotion});
 playerView.update(dt,{camera,position,groundHeight:cameraGroundHeight,yaw:yaw+(intro?Math.sin(introTime*.12)*.018:0),pitch,velocity,travelMode,thirdPerson,shoulder,reducedMotion,eyeHeight:import.meta.env.DEV?reviewEyeHeight:1.72,lift});
 world.students?.update(dt,{player:position,isDay:weather.isDay!==false,reducedMotion});
 lighting.update?.(dt,camera,low);renderer.render(scene,camera);elapsed+=dt;frames++;
 if(now-fpsStart>1000){stats={fps:Math.round(frames*1000/(now-fpsStart)),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};$('#perf').textContent=stats.fps+' FPS';frames=0;fpsStart=now;}
 if(elapsed>(touchDevice?.4:.15)){elapsed=0;expireWeather();updateWalk();if(!touchDevice)minimap();const nearest=Object.entries(mapPlaces).sort((a,b)=>Math.hypot(position.x-a[1].x,position.z-a[1].z)-Math.hypot(position.x-b[1].x,position.z-b[1].z))[0];$('#location').textContent=nearest[1].name;
  if(active&&Math.hypot(position.x-nearest[1].x,position.z-nearest[1].z)<20&&!visited.has(nearest[0])){visited.add(nearest[0]);if(!campusWalk.enabled)toast(nearest[1].name+' · '+nearest[1].description)}$('#visits').textContent=visited.size+' / '+Object.keys(mapPlaces).length+' places visited';
  if(active&&(position.x<BOUNDS.minX+2||position.x>BOUNDS.maxX-2||position.z<BOUNDS.minZ+2||position.z>BOUNDS.maxZ-2))toast('The edge of this first walk. More campus another day.');
 }
}
function showWeather(w){
 if(daylightReview){
  weather={...FALLBACK_WEATHER,reason:'daylight-review'};lighting.setWeather(weather);
  $('#weather-condition').textContent='Illustrative daylight · local review';
  $('#weather-updated').textContent='Live weather paused for this review';
  $('#weather-panel').title='Development-only lighting reference. This sky is illustrative, not current New Brunswick weather.';
  return;
 }
 if(w.status!=='fallback'&&!weatherIsFresh(w))w={...FALLBACK_WEATHER,reason:'outdated'};
 weather=w;lighting.setWeather(w);
 const names={clear:'Clear',cloudy:'Cloudy',fog:'Fog',rain:'Rain',snow:'Snow',storm:'Thunderstorms'};
 const time=w.observedAtMs?new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'}).format(w.observedAtMs):null;
 $('#weather-condition').textContent=w.status==='fallback'?'Weather unavailable · illustrative sky':`New Brunswick · ${Math.round(w.temperatureC*9/5+32)}°F · ${names[w.condition]||'Cloudy'}`;
 $('#weather-updated').textContent=w.status==='fallback'?'Will retry automatically':`${w.status==='cached'?'Cached conditions':'Updated'} ${time} ET`;
 $('#weather-panel').title=w.status==='fallback'?'Current weather could not be loaded. A warm illustrative sky is shown.':`Model-based current weather for College Avenue. ${Math.round(w.cloudCover*100)}% cloud cover; wind ${Math.round(w.windSpeedKmh*.621371)} mph. ${w.status==='cached'?'Refresh unavailable; using the last recent report.':''}`;
}
function expireWeather(){if(weather.status!=='fallback'&&!weatherIsFresh(weather))showWeather({...FALLBACK_WEATHER,reason:'outdated'});}
async function refreshWeather(){
 if(daylightReview){showWeather(FALLBACK_WEATHER);return;}
 expireWeather();if(weatherBusy)return;weatherBusy=true;
 try{showWeather(await fetchCampusWeather());}finally{weatherBusy=false;weatherFetchedAt=Date.now();}
}
setInterval(()=>{if(ready&&!document.hidden)refreshWeather();},REFRESH_MS);
document.addEventListener('visibilitychange',()=>{if(ready&&!document.hidden){expireWeather();if(Date.now()-weatherFetchedAt>=REFRESH_MS)refreshWeather();}});
async function init(){try{await loadingScreen.stage('Opening College Avenue…','Preparing your first view.',0);renderer=new THREE.WebGLRenderer({canvas,antialias:deviceProfile.antialias,powerPreference:touchDevice?'default':'high-performance'});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,deviceProfile.pixelRatio));renderer.shadowMap.enabled=deviceProfile.shadows;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.9;
 lighting=atmosphere(scene,renderer,{profile:deviceProfile});lighting.offset=lighting.sun.position.clone();syncQuality();
 await loadingScreen.stage('Loading the campus map…','You’ll begin at Scott Hall, free to explore.',2);
 const response=await fetch('/data/osm.json');if(!response.ok)throw new Error('Campus map could not be loaded');const data=await response.json();world=await buildWorld(scene,data,{profile:deviceProfile,onProgress:(stage,detail,progress)=>loadingScreen.stage(stage,detail,progress)});
 await world.streaming.prepare(position,{onProgress:f=>loadingScreen.stage('Preparing your part of campus…','Distant scenery will be prepared as you explore.',74+10*f)});
 for(const [id,p]of Object.entries(PLACES))if(blocked(p.x,p.z,world.polys,world.circles))throw new Error('Spawn obstructed: '+id);
 if(blocked(CAMPUS_ARRIVAL.x,CAMPUS_ARRIVAL.z,world.polys,world.circles))throw new Error('Campus walk arrival obstructed');
 playerView=createPlayerView(scene,{polys:world.polys,circles:world.circles,heightAt:world.heightAt});
 resetGroundHeight();showWeather(FALLBACK_WEATHER);
 playerView.update(0,{camera,position,groundHeight:cameraGroundHeight,yaw,pitch,velocity,travelMode,thirdPerson,shoulder,reducedMotion:true});
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 await loadingScreen.stage('Warming up shaders…','Preparing lighting and materials. This stage may pause while your graphics card prepares materials.',86);
 playerView.setWarmup(true);await renderer.compileAsync(scene,camera);playerView.setWarmup(false);
 await loadingScreen.stage('Preparing reflections and shadows…','Rendering the campus before you start.',94);
 if(deviceProfile.reflections){world.prepareReflections?.(renderer);renderer.shadowMap.needsUpdate=true;await renderer.compileAsync(scene,camera);}
 playerView.update(0,{camera,position,groundHeight:cameraGroundHeight,yaw,pitch,velocity,travelMode,thirdPerson,shoulder,reducedMotion:true});
 renderer.render(scene,camera);await loadingScreen.stage('College Avenue is ready.','Your walk begins at Scott Hall.',100);
 ready=true;for(const id of ['play','visit','free-explore','restart-walk','view-mode'])$('#'+id).disabled=false;
 document.querySelectorAll('[data-travel-mode],#touch-map,#touch-bike,#touch-view,#touch-pause,#touch-quality').forEach(button=>button.disabled=false);
 $('#loading-status').hidden=true;$('#play').textContent=playLabel();loadingScreen.finish();
 last=performance.now();requestAnimationFrame(frame);refreshWeather();
 teleportMap=createTeleportMap({getWorld:()=>world,getPosition:()=>({...position,yaw}),places:mapPlaces,bounds:BOUNDS,
  isSafe:safeArrival,
  onOpen:()=>{resumeAfterMap=active;stop();},
  onClose:()=>{if(resumeAfterMap&&ready)play();},onTeleport:teleportToPoint});
 // Read-only diagnostics plus test controls only in Vite's development mode.
 if(import.meta.env.DEV)window.__sim={review:(on)=>{document.body.classList.toggle('review',on);scene.traverse(o=>{if(o.userData.reviewLabel)o.visible=!on;});},reviewPose:(p)=>{reviewEyeHeight=Number.isFinite(p.eyeHeight)?Math.max(1,Math.min(30,p.eyeHeight)):1.72;introDisabled=true;arrivalSettling=0;focusTarget=null;if(p.x!==undefined&&p.z!==undefined){if(blocked(p.x,p.z,world.polys,world.circles))throw new Error('Review pose obstructed');position.x=p.x;position.z=p.z;}resetGroundHeight();clearInput();if(p.yaw!==undefined)yaw=p.yaw;if(p.pitch!==undefined)pitch=p.pitch;},state:()=>({ready,active,controlMode,travelMode,thirdPerson,shoulder,groundHeight:groundHeightAt(),cameraGroundHeight,cameraY:camera.position.y,terrain:world.terrainStats,keys:[...keys],collisionFrames,position:{...position},velocity:{...velocity},yaw,pitch,stats,visited:[...visited],buildings:world.buildings.length,places:Object.keys(mapPlaces),streaming:world.streaming?.diagnostics(),landscape:world.landscapeStats,landscapeCounts:world.landscapeCounts,life:world.lifeStats,streets:world.streetStats,lot30:world.lot30Stats,lot35:world.lot35Stats,districts:world.districtStats,studentCenter:world.studentCenterStats,forecourt:world.forecourtStats,coveredWalkways:world.coveredStats,libraryWalk:world.libraryWalkStats,backdrop:world.backdropStats,pilot:world.pilotStats,walk:{...campusWalk,discovered:[...campusWalk.discovered]},students:world.students?.diagnostics(),banners:world.bannerRecords,weather:{...weather},sky:{cloudTime:lighting.clouds.uniforms.time.value,coverage:lighting.clouds.uniforms.coverage.value,cloudAmount:lighting.clouds.uniforms.cloudAmount.value,precipitation:lighting.precipitation.mesh.visible}}),teleport,blocked:(x,z)=>blocked(x,z,world.polys,world.circles)};
}catch(error){loadingScreen.fail();console.error(error);$('#desktop-start').hidden=true;$('#loading-status').hidden=true;$('#retry').hidden=false;$('#error').textContent='Unable to start: '+error.message+'. Close other tabs and retry in Safari or Chrome with WebGL enabled.';$('#play').textContent='Campus unavailable';}}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();loadingScreen.fail();stop();$('#error').textContent='Graphics connection lost. Reload to resume.';ready=false;$('#play').disabled=true;$('#visit').disabled=true;$('#retry').hidden=false});
if(touchDevice){
 $('#phone-notice').hidden=false;
 touchControls=createTouchControls({canvas,joystick:$('#touch-joystick'),thumb:$('#touch-thumb'),allowMouse:touchPreview,
  isActive:()=>active&&ready&&!preparingArrival&&!teleportMap?.isOpen(),
  onEngage:()=>{focusTarget=null;arrivalSettling=0;},
  onLook:(dx,dy)=>{yaw-=dx;pitch=Math.max(-MAX_PITCH,Math.min(MAX_PITCH,pitch-dy));}});
 $('#touch-map').onclick=()=>{if(ready&&!preparingArrival)teleportMap?.open();};
 $('#touch-bike').onclick=()=>{if(ready&&!preparingArrival)setTravelMode(travelMode==='bike'?'walk':'bike');};
 $('#touch-view').onclick=()=>{if(ready&&!preparingArrival)setView(!thirdPerson);};
 $('#touch-pause').onclick=stop;
 if($('#touch-quality'))$('#touch-quality').onclick=()=>$('#quality').click();
}
init();
