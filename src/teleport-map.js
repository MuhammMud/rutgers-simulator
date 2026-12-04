// Full-campus map. World coordinates remain identical to walking/collision data.
export function mapTransform(bounds,width,height,padding=24){
 const spanX=bounds.maxX-bounds.minX,spanZ=bounds.maxZ-bounds.minZ;
 const scale=Math.min((width-padding*2)/spanX,(height-padding*2)/spanZ);
 return {scale,left:(width-spanX*scale)/2,top:(height-spanZ*scale)/2};
}
export function mapToWorld(px,py,bounds,width,height,padding=24){
 const t=mapTransform(bounds,width,height,padding);
 if(!Number.isFinite(t.scale)||t.scale<=0)return null;
 const x=(px-t.left)/t.scale+bounds.minX,z=(py-t.top)/t.scale+bounds.minZ;
 return x>=bounds.minX&&x<=bounds.maxX&&z>=bounds.minZ&&z<=bounds.maxZ?{x,z}:null;
}
export function findMapTarget(point,bounds,isSafe,maxDistance=12){
 if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.z))return null;
 const within=(x,z)=>x>=bounds.minX&&x<=bounds.maxX&&z>=bounds.minZ&&z<=bounds.maxZ;
 if(!within(point.x,point.z))return null;
 if(isSafe(point.x,point.z))return {...point,adjusted:false,distance:0};
 // Search concentric rings, closest first; never jump across the campus.
 for(let radius=.75;radius<=maxDistance;radius+=.75){
  const count=Math.max(24,Math.ceil(2*Math.PI*radius/.75));
  for(let n=0;n<count;n++){
   const angle=n/count*Math.PI*2,x=point.x+Math.cos(angle)*radius,z=point.z+Math.sin(angle)*radius;
   if(Math.hypot(x-point.x,z-point.z)<=maxDistance&&within(x,z)&&isSafe(x,z))return {x,z,adjusted:true,distance:radius};
  }
 }
 return null;
}

export function createTeleportMap({getWorld,getPosition,places,bounds,isSafe,onOpen=()=>{},onClose=()=>{},onTeleport}){
 const mapPadding=8;
 let opened=false,selected=null,requested=null,previousFocus=null,busy=false;
 const dialog=document.createElement('dialog');
 dialog.className='teleport-map';
 dialog.setAttribute('aria-labelledby','teleport-map-title');
 dialog.setAttribute('aria-describedby','teleport-map-help');
 dialog.innerHTML=`<div class="teleport-map-heading"><div><p class="teleport-map-eyebrow">YOUR CAMPUS, AT A GLANCE</p><h2 id="teleport-map-title">College Avenue</h2></div><button type="button" class="teleport-map-close" aria-label="Close campus map">×</button></div>
 <p id="teleport-map-help">Choose a spot on the map or a place below, then teleport there.</p>
 <div class="teleport-map-body"><div class="teleport-map-sheet"><canvas aria-label="Full College Avenue map. Select a spot with your pointer, or use the named places list."></canvas><span class="teleport-map-north" aria-hidden="true">N ↑</span><div class="teleport-map-legend"><span><i class="teleport-map-you"></i>You are here</span><span><i class="teleport-map-destination"></i>Selected spot</span></div></div><nav class="teleport-map-places" aria-label="Choose a destination"><h3>Places to explore</h3><div class="teleport-map-place-list"></div></nav></div>
 <div class="teleport-map-footer"><p class="teleport-map-status" role="status" aria-live="polite">Choose a spot to begin.</p><button type="button" class="teleport-map-go" disabled>Teleport</button></div><p class="teleport-map-credit">Map data © OpenStreetMap contributors · Building shapes and paths show the current game world.</p>`;
 document.body.append(dialog);
 const canvas=dialog.querySelector('canvas'),ctx=canvas.getContext('2d'),go=dialog.querySelector('.teleport-map-go'),status=dialog.querySelector('.teleport-map-status'),closeButton=dialog.querySelector('.teleport-map-close');
 const placeEntries=Object.entries(places||{}).filter(([,p])=>Number.isFinite(p.x)&&Number.isFinite(p.z));
 const list=dialog.querySelector('.teleport-map-place-list');
 const destinationButtons=[];
 placeEntries.forEach(([id,p],i)=>{
  const button=document.createElement('button');button.type='button';button.className='teleport-map-place';
  const number=document.createElement('span');number.textContent=String(p.mapNumber??i+1);number.setAttribute('aria-hidden','true');
  const label=document.createElement('span');label.textContent=p.name;button.append(number,label);
  button.setAttribute('aria-pressed','false');button.addEventListener('click',()=>select({x:p.x,z:p.z},id));list.append(button);destinationButtons.push([id,button]);
 });
 const trigger=document.createElement('button');trigger.type='button';trigger.className='teleport-map-trigger';trigger.innerHTML='Open campus map <kbd>M</kbd>';trigger.setAttribute('aria-haspopup','dialog');trigger.addEventListener('click',open);document.querySelector('#map-panel')?.append(trigger);

 function draw(){
  if(!opened)return;
  const rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height;
  if(w<1||h<1)return;
  const ratio=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);
  const t=mapTransform(bounds,w,h,mapPadding),xy=(x,z)=>[t.left+(x-bounds.minX)*t.scale,t.top+(z-bounds.minZ)*t.scale];
  const world=getWorld();ctx.clearRect(0,0,w,h);ctx.fillStyle='#e3e6cf';ctx.fillRect(t.left,t.top,(bounds.maxX-bounds.minX)*t.scale,(bounds.maxZ-bounds.minZ)*t.scale);
  ctx.save();ctx.beginPath();ctx.rect(t.left,t.top,(bounds.maxX-bounds.minX)*t.scale,(bounds.maxZ-bounds.minZ)*t.scale);ctx.clip();
  function path(points){ctx.beginPath();points.forEach(([x,z],i)=>i?ctx.lineTo(...xy(x,z)):ctx.moveTo(...xy(x,z)));}
  for(const ring of world?.waterPolys||[]){
   path(ring);ctx.closePath();
   for(const hole of ring.holes||[]){hole.forEach(([x,z],i)=>i?ctx.lineTo(...xy(x,z)):ctx.moveTo(...xy(x,z)));ctx.closePath();}
   ctx.fillStyle='#a9c5be';ctx.fill('evenodd');
  }
  for(const way of world?.ways||[]){
   const tags=way.tags||{};
   if(tags.amenity==='parking'&&tags.parking!=='underground'&&tags.tunnel!=='yes'&&!(Number(tags.layer)<0)&&!tags.building){path(way.points);ctx.closePath();ctx.fillStyle='#c8c5b2';ctx.fill();ctx.strokeStyle='#b2b09b';ctx.lineWidth=.6;ctx.stroke();}
   if(tags.highway==='service'&&tags.tunnel!=='yes'&&!(Number(tags.layer)<0)){path(way.points);ctx.strokeStyle='#ccc6b1';ctx.lineWidth=Math.max(1.5,3.5*t.scale);ctx.stroke();}
  }
  for(const road of world?.roads||[]){path(road.points);ctx.strokeStyle='#b6baa7';ctx.lineWidth=Math.max(3,7*t.scale);ctx.lineJoin='round';ctx.stroke();path(road.points);ctx.strokeStyle='#f4ead4';ctx.lineWidth=Math.max(1.8,4*t.scale);ctx.stroke();}
  for(const walkway of world?.paths||[]){path(walkway.points);ctx.strokeStyle='#fbf5e4';ctx.lineWidth=Math.max(1,1.8*t.scale);ctx.stroke();}
  for(const building of world?.buildings||[]){path(building.points);ctx.closePath();ctx.fillStyle='#b19b7d';ctx.fill();ctx.strokeStyle='#8b795e';ctx.lineWidth=.65;ctx.stroke();}
  // Numbered markers pair with the always-visible, keyboard-accessible names.
  placeEntries.forEach(([id,p],i)=>{
   const q=xy(p.x,p.z);ctx.beginPath();ctx.arc(...q,7,0,Math.PI*2);ctx.fillStyle=selected?.id===id?'#8f3038':'#a86450';ctx.fill();ctx.strokeStyle='#fff7e4';ctx.lineWidth=1;ctx.stroke();ctx.font='bold 8px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff7e4';ctx.fillText(String(p.mapNumber??i+1),q[0],q[1]+.5);
  });
  if(selected){
   const q=xy(selected.x,selected.z);
   if(selected.adjusted&&requested){const a=xy(requested.x,requested.z);ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...q);ctx.strokeStyle='#8f3038';ctx.lineWidth=1.5;ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.arc(...a,3,0,Math.PI*2);ctx.stroke();}
   ctx.beginPath();ctx.arc(...q,11,0,Math.PI*2);ctx.fillStyle='#962f3bd9';ctx.fill();ctx.strokeStyle='#fff9e8';ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.arc(...q,3,0,Math.PI*2);ctx.fillStyle='#fff9e8';ctx.fill();
  }
  const player=getPosition();if(player){const q=xy(player.x,player.z);ctx.beginPath();ctx.arc(...q,6.5,0,Math.PI*2);ctx.fillStyle='#284f4b';ctx.fill();ctx.strokeStyle='#fff9e8';ctx.lineWidth=2;ctx.stroke();ctx.font='bold 11px Arial';ctx.textAlign='left';ctx.textBaseline='middle';ctx.strokeStyle='#fbf4df';ctx.lineWidth=3;ctx.strokeText('You',q[0]+10,q[1]);ctx.fillStyle='#24483f';ctx.fillText('You',q[0]+10,q[1]);}
  ctx.restore();
 }
 function select(point,id){
  if(busy)return;
  requested=point;const target=findMapTarget(point,bounds,isSafe);selected=target?{...target,...(id?{id}:{})}:null;
  for(const [key,button]of destinationButtons)button.setAttribute('aria-pressed',String(key===selected?.id));
  go.disabled=!selected;
  const name=id?places[id].name:'Spot';
  status.textContent=selected?(selected.adjusted?`${name}: nearby safe ground selected (${selected.distance.toFixed(1)} m from your choice).`:`${name} selected. Ready to teleport.`):'No clear, gently sloped ground within 12 m of that spot. Choose a path or another place.';
  draw();
 }
 canvas.addEventListener('click',event=>{const rect=canvas.getBoundingClientRect();select(mapToWorld(event.clientX-rect.left,event.clientY-rect.top,bounds,rect.width,rect.height,mapPadding));});
 go.addEventListener('click',async()=>{
  if(!selected||busy)return;
  if(!isSafe(selected.x,selected.z)){selected=null;go.disabled=true;status.textContent='That spot is no longer clear. Please choose another spot.';draw();return;}
  busy=true;go.disabled=true;closeButton.disabled=true;status.textContent='Preparing your destination…';
  try{if(await onTeleport({...selected})===true){busy=false;close();}else{selected=null;status.textContent='Could not move to that spot. Please choose another spot.';draw();}}
  catch(error){console.error(error);selected=null;status.textContent='That area could not be prepared. Please choose another spot.';}
  finally{busy=false;closeButton.disabled=false;go.disabled=!selected;}
 });
 closeButton.addEventListener('click',close);
 dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
 dialog.addEventListener('close',()=>{if(opened&&!dialog.open)finishClose();});
 // Fit the dialog to the map's geographic proportions rather than letterboxing
 // a portrait campus inside an arbitrarily wide/tall sheet. Keep all destinations.
 function fitMap(){
  if(!opened)return;
  dialog.style.width='';dialog.style.height='';
  const sheet=canvas.getBoundingClientRect(),frame=dialog.getBoundingClientRect();
  const spanX=bounds.maxX-bounds.minX,spanZ=bounds.maxZ-bounds.minZ;
  const scale=Math.min((sheet.width-mapPadding*2)/spanX,(sheet.height-mapPadding*2)/spanZ);
  if(scale<=0)return;
  dialog.style.width=(frame.width-sheet.width+spanX*scale+mapPadding*2)+'px';
  dialog.style.height=(frame.height-sheet.height+spanZ*scale+mapPadding*2)+'px';
  draw();
 }
 window.addEventListener('resize',fitMap);
 const observer=new ResizeObserver(draw);observer.observe(canvas);
 function finishClose(){
  opened=false;selected=null;requested=null;go.disabled=true;
  if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
  onClose();
 }
 function open(){
  if(opened||!getWorld())return;
  previousFocus=document.activeElement;selected=null;requested=null;go.disabled=true;status.textContent='Choose a spot to begin.';
  for(const [,button]of destinationButtons)button.setAttribute('aria-pressed','false');
  onOpen();opened=true;dialog.showModal();closeButton.focus({preventScroll:true});fitMap();
 }
 function close(){if(!opened||busy)return;dialog.close();if(opened)finishClose();}
 return {open,close,toggle(){opened?close():open();},isOpen:()=>opened};
}
