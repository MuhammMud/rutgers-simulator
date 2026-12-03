import {createLandmarks} from './landmarks.js';

// Current businesses verified 2026-12-03 against The Yard directory and tenant
// location pages. Facade order reconciles Rutgers' 2019 full courtyard photo
// with the current Akihi48 closeup. Bay dimensions remain authored estimates,
// not a lease plan. See sources/reference-audit/yard-full-retail.json.
const YARD_ID=436905035;
export function planYardRetail(b){
 if(b?.id!==YARD_ID)return null;
 const {edge}=createLandmarks({}),source=b.points;
 const definition=[
  {tenant:'honeygrow',address:'36 College Avenue',edge:18,fraction:.50,width:9,text:'honeygrow',font:'Arial',color:'#f3efe2'},
  {tenant:'Krispy Pizza',address:'50 College Avenue',edge:9,fraction:.50,width:9,text:'KRISPY PIZZA',font:'Georgia',color:'#b83936',background:'#e9e2d2'},
  // Edge10 runs from the street toward the apartment entrance/back commons.
  {tenant:'Krispy Pizza',address:'50 College Avenue',edge:10,u:4.5,width:6,text:'KRISPY PIZZA',font:'Georgia',color:'#b83936',background:'#e9e2d2',returnSign:true},
  {tenant:'Akihi Bubble Tea',address:'48 College Avenue',edge:10,u:13.5,width:5.3,text:'AKIHI',font:'Arial',color:'#f6f4e6'},
  {tenant:'True Cuts',address:'46 College Avenue',edge:10,u:23,width:5.3,text:'TRUE CUTS',font:'Arial',color:'#eee9d8',appearance:'Name only; current exact sign design unverified.'},
  {tenant:'Jersey Mike’s Subs',address:'44 College Avenue',edge:10,u:33,width:6.2,text:'Jersey Mike’s Subs',font:'Arial',color:'#f1e6d6',background:'#a8423f'},
  // On edge16 u increases toward street: RU Hungry precedes former Surf Taco
  // (now El Jefe’s97) when walking inward from honeygrow.
  {tenant:'RU Hungry?',address:'95 Hamilton Street',edge:16,u:19,width:5.9,text:'RU HUNGRY?',font:'Arial',color:'#b83c38',background:'#eee4cc'},
  {tenant:'El Jefe’s Taqueria',address:'97 Hamilton Street',edge:16,u:8,width:6.1,text:'EL JEFE’S TAQUERIA',font:'Arial',color:'#f1e9d5',appearance:'Name only; modern design unverified. Address corroborates former Surf Taco location.'}
 ];
 return definition.map(s=>{const e=edge(source,s.edge),u=s.u??e.length*s.fraction;return {...s,u,width:Math.min(s.width,e.length-1),y:3.72,offset:.48,point:e.point(u,.48),normal:e.normal,precision:'Photo/address supported frontage and order; approximate bay dimensions.'};});
}

export function buildYardRetail(b,api,_plan){
 const records=planYardRetail(b);if(!records)return false;
 const {edge}=createLandmarks(api);
 for(const s of records){
  const e=edge(b.points,s.edge),q=e.point(s.u,s.offset);
  // Original text, never cropped source photography. Backing stays above the
  // existing glazing/retail route and introduces no ground collision.
  if(s.background)e.block(s.u,s.y,s.width+.14,s.width/8+.12,.06,s.background,.40);
  else if(api.sign){const shadow=e.point(s.u+.025,s.offset-.015);api.sign(s.text,shadow[0],s.y-.025,shadow[1],s.width,s.normal,null,s.font,'#344248');}
  api.sign?.(s.text,q[0],s.y,q[1],s.width,s.normal,null,s.font,s.color);
 }
 // Starbucks belongs on the separate low courtyard pavilion; its author owns
 // that frontage/sign placement. Never assign it a guessed tall-wing bay.
 return records;
}
