// Work-weighted preparation progress: advances only after completed tasks.
// This is not a prediction of remaining time or GPU shader completion.
// Each fact keeps its official Rutgers source attached as the rotation changes.
export const FACT_SOURCE='https://www.rutgers.edu/news/great-places-visit-rutgers';
const history='https://www.rutgers.edu/about/our-revolutionary-roots-history';
const traditions='https://scarletknights.com/sports/2017/6/11/trads-tradition-html';
const factEntries=[
 ['Rutgers began in 1766 as Queen’s College.',history],
 ['The first intercollegiate football game was played at Rutgers in 1869.',FACT_SOURCE],
 ['Old Queens was designed by John McComb Jr., who also helped design New York City Hall.',FACT_SOURCE],
 ['Queen’s College became Rutgers College in 1825, honoring Revolutionary War veteran Henry Rutgers.',history],
 ['Scarlet was first proposed as Rutgers’ color in The Targum in May 1869.',traditions],
 ['The Scarlet Knight became Rutgers’ mascot in 1955.',traditions],
 ['Rutgers was selected as the first Peace Corps training site in 1961.',history],
 ['Kirkpatrick Chapel’s architect also designed New York City’s Plaza Hotel and Dakota Apartments.',FACT_SOURCE],
 ['The Rutgers Geology Museum is housed in historic Geology Hall on the Old Queens campus.',FACT_SOURCE],
 ['Rutgers beat Princeton 6–4 in their first football matchup on November 6, 1869.','https://scarletknights.com/sports/2026/9/14/rutgers-traditions'],
 ['Rutgers is the eighth-oldest university in the United States.','https://www.rutgers.edu/about/by-the-numbers'],
 ['Livingston College opened in 1969.','https://newbrunswick.rutgers.edu/about/history'],
];
export const CAMPUS_FACTS=factEntries.map(([text])=>text);
export const paintOpportunity=()=>new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
export function createLoadingScreen(){
 const screen=document.querySelector('#loading-screen'),label=document.querySelector('#loading-stage'),detail=document.querySelector('#loading-detail'),fact=document.querySelector('#loading-fact');
 const bar=document.querySelector('.loading-line'),fill=document.querySelector('#loading-fill'),progressLabel=document.querySelector('#loading-progress');
 const factLink=document.querySelector('.loading-fact a');
 let progress=0,current=Math.floor(Math.random()*CAMPUS_FACTS.length),timer,teleport=false;
 const showFact=()=>{fact.textContent=CAMPUS_FACTS[current];factLink.href=factEntries[current][1];};
 // The fill, number and accessible value must paint the same whole percentage.
 const renderProgress=(text)=>{
  const displayed=Math.floor(progress);
  fill.style.width=displayed+'%';
  bar.setAttribute('aria-valuenow',String(displayed));
  bar.setAttribute('aria-valuetext',displayed+'% of preparation steps · '+text);
  progressLabel.textContent=displayed+'% · preparation steps';
 };
 showFact();
 timer=setInterval(()=>{current=(current+1)%CAMPUS_FACTS.length;showFact();},7000);
 return {
  begin(){teleport=true;clearInterval(timer);screen.classList.add('teleport-loading');screen.setAttribute('aria-label','Loading destination');progress=0;const dialog=document.querySelector('dialog[open]');if(dialog)dialog.append(screen);screen.hidden=false;document.body.classList.add('loading');screen.setAttribute('aria-busy','true');renderProgress('Loading destination');label.textContent='Loading…';},
  async stage(text,note='Your first visit may take a little longer.',completed=progress){
   progress=Math.max(progress,Math.min(100,Number.isFinite(completed)?completed:progress));
   renderProgress(text);
   label.textContent=teleport?'Loading…':text;detail.textContent=note;
   document.querySelector('#loading-status').textContent=text;
   await paintOpportunity();
  },
  finish(){clearInterval(timer);screen.setAttribute('aria-busy','false');screen.hidden=true;document.body.append(screen);document.body.classList.remove('loading');},
  fail(){clearInterval(timer);screen.setAttribute('aria-busy','false');screen.hidden=true;document.body.append(screen);document.body.classList.remove('loading');},
 };
}
