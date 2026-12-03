// Original Stonier study: OSM outline + Rutgers Residence Life exterior/plans.
// Metre heights, glazing details and colours are authored estimates, not a survey.
import {inside} from './physics.js';

export const STONIER_ID=251382331;
export const STONIER_HEIGHTS={main:15.45,wing:9.35,vestibule:3.25};

export function planStonier(source){
 const p=source.length>1&&Math.hypot(source[0][0]-source.at(-1)[0],source[0][1]-source.at(-1)[1])<.01?source.slice(0,-1):source.slice();
 if(p.length!==17)return null;
 // Floors 4/5 omit the end wings; floors 1–3 include them. Keep each
 // source vertex, including the southwest vestibule and shallow wall jogs.
 return {outline:p,main:[...p.slice(0,7),p[15],p[16]],
  wing:[...p.slice(6,11),p[13],p[14],p[15]],
  vestibule:p.slice(10,14),heights:{...STONIER_HEIGHTS}};
}

export function createStonier({box,polygon,sign}){
 function edge(p,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  let nx=dz/length,nz=-dx/length;
  if(inside((a[0]+b[0])/2+nx*.08,(a[1]+b[1])/2+nz*.08,p)){nx=-nx;nz=-nz;}
  return {length,nx,nz,normal:Math.atan2(nx,nz),point:(u,offset=0)=>[a[0]+dx*u/length+nx*offset,a[1]+dz*u/length+nz*offset],
   block(u,y,w,h,d,color,offset=.06){const x=a[0]+dx*u/length+nx*offset,z=a[1]+dz*u/length+nz*offset;box(x,y,z,d,h,w,color,Math.atan2(dx,dz));}};
 }
 function rim(p,y){
  polygon(p,y-.08,.08,'#63655f');
  for(let i=0;i<p.length;i++){const e=edge(p,p[i],p[(i+1)%p.length]);
   if(e.length<.2)continue;
   e.block(e.length/2,y-.19,e.length,.28,.18,'@campusLimestone',.045);
   e.block(e.length/2,y+.025,e.length+.025,.075,.23,'#c9c9b9',.06);
  }
 }
 function windowColumn(e,u,floors,seed,w=1.18){
  const step=3.05,base=.30,top=base+floors*step;
  e.block(u,(base+top)/2,w+.13,top-base,.075,'#384842',.045);
  for(let floor=0;floor<floors;floor++){
   const y=base+floor*step;
   // Narrow dark slots retain the strong vertical reading in the official
   // exterior. Individual warm blinds vary, while the white spandrels stay aligned.
   e.block(u,y+1.33,w,2.30,.045,'@campusGlass',.095);
   if((seed+floor*3)%5!==0){const drop=.33+((seed*7+floor*11)%6)*.105;
    e.block(u,y+2.45-drop/2,w-.09,drop,.018,(seed+floor)%3===0?'#a5a89a':'#c3bda6',.13);}
   for(const side of [-1,1])e.block(u+side*(w/2-.02),y+1.34,.045,2.32,.085,'#748077',.13);
   e.block(u,y+1.43,w,.045,.09,'#7e8981',.135);
   e.block(u,y+.20,w,.055,.10,'#9d9e8d',.14);
   if(floor<floors-1){
    e.block(u,y+2.69,w+.22,.73,.29,'@campusLimestone',.15);
    e.block(u,y+2.30,w+.24,.07,.34,'#a4a596',.17);
   }
  }
 }
 function rhythm(e,count,floors,seed){
  const margin=1.8,span=e.length-margin*2;
  for(let k=0;k<count;k++)windowColumn(e,margin+span*k/(count-1),floors,seed+k);
 }
 function build(b){
  if(Number(b.id)!==STONIER_ID)return false;
  const plan=planStonier(b.points);if(!plan)return false;
  const {outline:p,main,wing,vestibule,heights:h}=plan;
  // Shared source boundaries tile the original outer. Ground collision stays
  // unchanged: no unsupported courtyard, passage or footprint expansion.
  polygon(p,.10,h.vestibule-.10,'@campusBrick');
  polygon(main,h.vestibule,h.main-h.vestibule,'@campusBrick');
  polygon(wing,h.vestibule,h.wing-h.vestibule,'@campusBrick');
  rim(main,h.main);rim(wing,h.wing);rim(vestibule,h.vestibule);
  const street=edge(p,p[15],p[16]),lot=edge(p,p[3],p[6]);
  rhythm(street,9,5,3);rhythm(lot,9,5,12);
  // Pale end returns are characteristic of this modernist hall; no historic
  // cornice, quoin grid, pediment or pitched roof is substituted for them.
  for(const e of [street,lot])for(const u of [.48,e.length-.48])
   e.block(u,h.main/2,.72,h.main-.28,.16,'@campusLimestone',.055);
  // Lower three-storey southwest wing: its short side facing College Avenue
  // contains the entrance vestibule, so only upper levels receive glazing here.
  for(const [a,c] of [[7,8],[8,9],[9,10],[13,14]]){
   const e=edge(p,p[a],p[c]);
   if(e.length>5){rhythm(e,2,3,23+a);}
   else if(e.length>2.1)windowColumn(e,e.length/2,3,a,.9);
  }
  const door=edge(p,p[11],p[12]),w=Math.min(2.35,door.length-.45),u=door.length/2;
  door.block(u,1.38,w+.25,2.55,.10,'#384640',.06);
  for(const s of [-1,1]){
   door.block(u+s*w*.25,1.4,w*.46,2.3,.07,'@campusGlass',.12);
   door.block(u+s*.09,1.27,.045,.40,.11,'#c3b794',.19);
  }
  door.block(u,2.55,w,.08,.12,'#b6b8a7',.16);
  door.block(u,2.92,door.length+.18,.17,.58,'@campusLimestone',.13);
  const label=door.point(u,.28);
  // Authored identification plaque, not a claim about exact current signage.
  sign?.('STONIER HALL',label[0],2.83,label[1],1.65,door.normal,'#3c4840','Arial','#eee4c9');
  for(let i=0;i<p.length;i++){
   const e=edge(p,p[i],p[(i+1)%p.length]);
   if(e.length>.4)e.block(e.length/2,.20,e.length,.20,.12,'#9b9a88',.025);
  }
  b.stonierModel={mainHeight:h.main,wingHeight:h.wing,vestibuleHeight:h.vestibule};
  return true;
 }
 return {build};
}
