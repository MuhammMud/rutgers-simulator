// Work-weighted preparation progress: advances only after completed tasks.
// This is not a prediction of remaining time or GPU shader completion.
// Historical facts: Rutgers' own Great Places to Visit (September 3, 2025).
export const CAMPUS_FACTS=[
 'Rutgers began in 1766 as Queen’s College.',
 'The first intercollegiate football game was played at Rutgers in 1869.',
 'Old Queens was designed by John McComb Jr., who also helped design New York City Hall.',
];
export const FACT_SOURCE='https://www.rutgers.edu/news/great-places-visit-rutgers';
export const paintOpportunity=()=>new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
export function createLoadingScreen(){
 const screen=document.querySelector('#loading-screen'),label=document.querySelector('#loading-stage'),detail=document.querySelector('#loading-detail'),fact=document.querySelector('#loading-fact');
 const bar=document.querySelector('.loading-line'),fill=document.querySelector('#loading-fill'),progressLabel=document.querySelector('#loading-progress');
 let progress=0,current=0,timer,teleport=false;fact.textContent=CAMPUS_FACTS[0];
 const rotate=()=>{clearInterval(timer);timer=setInterval(()=>{current=(current+1)%CAMPUS_FACTS.length;fact.textContent=CAMPUS_FACTS[current];},7000);};
 rotate();
 return {
  begin(){teleport=true;clearInterval(timer);screen.classList.add('teleport-loading');screen.setAttribute('aria-label','Loading destination');progress=0;const dialog=document.querySelector('dialog[open]');if(dialog)dialog.append(screen);screen.hidden=false;document.body.classList.add('loading');fill.style.width='0%';bar.setAttribute('aria-valuenow','0');progressLabel.textContent='0% · preparation steps';label.textContent='Loading…';},
  async stage(text,note='Your first visit may take a little longer.',completed=progress){
   progress=Math.max(progress,Math.min(100,Number.isFinite(completed)?completed:progress));
   fill.style.width=progress+'%';bar.setAttribute('aria-valuenow',String(Math.floor(progress)));bar.setAttribute('aria-valuetext',Math.floor(progress)+'% of preparation steps · '+text);
   progressLabel.textContent=Math.floor(progress)+'% · preparation steps';
   label.textContent=teleport?'Loading…':text;detail.textContent=note;
   document.querySelector('#loading-status').textContent=text;
   await paintOpportunity();
  },
  finish(){clearInterval(timer);screen.hidden=true;document.body.append(screen);document.body.classList.remove('loading');},
  fail(){clearInterval(timer);screen.hidden=true;document.body.append(screen);document.body.classList.remove('loading');},
 };
}
