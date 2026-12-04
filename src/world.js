import {planAlexander} from './alexander-refinement.js';
import {planSection10Approaches,addSection10Approaches} from './section10-approaches.js';
import {buildYard} from './yard-landmark.js';
import {buildYardRetail} from './yard-retail.js';
import {planYardLandscape,buildYardPavilion,addYardLandscape} from './yard-landscape.js';
import {YARD_TRANSIT_SHELTER_ID,planYardTransitShelter,buildYardTransitShelter} from './yard-transit-shelter.js';
import {BISHOP_RESIDENTIAL_IDS,planBishopResidential,buildBishopResidential} from './bishop-residential.js';
import {planBishopResidentialApproaches,addBishopResidentialApproaches} from './bishop-residential-approaches.js';
import {HILLEL_ID,planHillel,buildHillel} from './hillel.js';
import {planHillelApproaches,addHillelApproaches} from './hillel-approaches.js';
import {planBishopHouse,buildBishopHouse} from './bishop-house.js';
import {planHurtado,buildHurtado} from './hurtado-landmark.js';
import {planBishopPlaceApproaches,addBishopPlaceApproaches} from './bishop-place-approaches.js';
import {planNewJersey,buildNewJersey} from './new-jersey-refinement.js';
import {planVoorhees,buildVoorhees} from './voorhees-refinement.js';
import {planHamiltonApproaches,addHamiltonApproaches} from './hamilton-approaches.js';
import {planCampusPockets} from './campus-pockets.js';
import {addPocketFurniture} from './campus-pocket-furniture.js';
import {planJohnston,buildJohnston,planJohnstonApproach,addJohnstonApproach} from './johnston-landmark.js';
import {WEST_FRONTAGE_IDS,planWestFrontage,buildWestFrontage,planWestFrontageApproaches,addWestFrontageApproaches} from './west-frontage.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {planSourceSteps,addSourceSteps} from './source-steps.js';
import {createTerrain} from './terrain.js';
import {createFordEducationLandmarks} from './ford-education-landmarks.js';
import {planMallApproaches,addMallApproaches} from './mall-approaches.js';
import {planZimmerli,buildZimmerli} from './zimmerli-landmark.js';
import {planZimmerliTerrace,addZimmerliTerrace} from './zimmerli-terrace.js';
import {planScottApproaches,addScottApproaches} from './scott-approaches.js';
import {planWinants,buildWinants} from './winants-landmark.js';
import {planWinantsApproach,addWinantsApproach} from './winants-approach.js';
import {planSomersetBuilding,planSomersetContext,buildSomersetContext,addSomersetApproaches,SOMERSET_CONTEXT_IDS} from './somerset-context.js';
import {planGateway,buildGateway} from './gateway-landmark.js';
import {planGatewayApproach,addGatewayApproach} from './gateway-approach.js';
import {planStationContext,addStationContext,buildStationShell,STATION_IDS} from './station-context.js';
import gatewaySource from '../public/data/gateway-context.json' with {type:'json'};
import {planOldQueens,buildOldQueens} from './old-queens.js';
import {planKirkpatrick,buildKirkpatrick} from './kirkpatrick.js';
import {planQueensApproaches,addQueensApproaches} from './queens-approaches.js';
import {createGrounding,createTerrainTiles} from './grounding.js';
import terrainData from '../public/data/terrain.json' with {type:'json'};
import {planGymApproach,addGymApproach} from './gym-approach.js';
import {createWalkSurfaces} from './walk-surfaces.js';
import {createLandmarks} from './landmarks.js';
import {addCampusLife} from './campus-life.js';
import {createCampusStudents} from './campus-students.js';
import {addSpatialInstances} from './spatial-instances.js';
import {createWorldStreaming} from './world-streaming.js';
import {inMallPilot,planMallWalk,addMallWalk} from './mall-walk.js';
import {planMallGarden,addMallGarden} from './mall-garden.js';
import {addCampusLamp} from './campus-fixtures.js';
import {createCampusBanners} from './campus-banners.js';
import {createQueensContext} from './queens-context.js';
import {queensContextAccess} from './queens-context-access.js';
import {createHeritageLandmarks} from './heritage-landmarks.js';
import {createMallLandmarks} from './mall-landmarks.js';
import {createCollegeLandmarks} from './college-landmarks.js';
import {createAcademicLandmarks} from './academic-landmarks.js';
import {buildSeminary} from './seminary-landmark.js';
import {buildSage} from './sage-landmark.js';
import {planAcademicTerraces,addAcademicTerraces} from './academic-terraces.js';
import {createRouteLandmarks} from './route-landmarks.js';
import {planCollegeLandscape,addCollegeFurniture,addCampusLandscapeDetail} from './college-landscape.js';
import {planCampusDistricts,addCampusDistricts} from './campus-districts.js';
import {planStudentCenterForecourt,addStudentCenterForecourt} from './student-center-forecourt.js';
import {planStudentCenterStretch,addStudentCenterStretch} from './student-center-stretch.js';
import {planLibraryWalk,addLibraryWalk} from './library-walk.js';
import {planLot30,addLot30} from './lot30.js';
import {createStonier} from './stonier.js';
import {buildBrower,planBrower} from './brower.js';
import {planBrowerApproaches,addBrowerApproaches} from './brower-approaches.js';
import {buildCilru} from './cilru.js';
import {buildStudentCenterShelter} from './student-center-shelter.js';
import {planCoveredWalkways,addCoveredWalkways} from './covered-walkways.js';
import {buildMettler} from './mettler.js';
import {planLot35Parking,planLot35,addLot35} from './lot35.js';
import {addCityStreets,streetWidth} from './city-streets.js';
import {addCityBackdrop} from './city-backdrop.js';
import surroundings from '../public/data/surroundings.json' with {type:'json'};
import {buildContext} from './context-buildings.js';
import {addFoliage,createFoliageResources} from './foliage.js';
import {createDeferredGeometry} from './deferred-geometry.js';
import {landscapeScott} from './scott.js';
import {createMaterials} from './materials.js';
import {isUnderground,isGroundBuilding} from './map-semantics.js';
import {project,inside,segmentDistance,blocked,BOUNDS} from './physics.js';
import college from '../public/data/college-avenue.json' with {type:'json'};
import scottSurvey from '../public/data/scott-survey.json' with {type:'json'};
export const PLACES = {
 yard:{name:'The Yard',x:-60,z:43,yaw:1.93,pitch:.12,description:'The front porch of College Avenue'},
 scott:{name:'Scott Hall',x:-36,z:18,yaw:-.92,pitch:.05,description:'Brick, glass, and a familiar classroom door'},
 mall:{name:'Voorhees Mall',x:23,z:-91,yaw:-1.42,pitch:.04,description:'Take the long way through the trees'}
};
PLACES.gymSteps={name:'Gym · entrance steps',x:-392.706,z:-402.521,yaw:2.237403,pitch:.18,description:'Three scroll-headed portals and the shallow front flight'};
PLACES.libraryColonnade={name:'Alexander · colonnade walk',x:-448.162,z:-550.712,yaw:-.918190,pitch:.12,description:'The gently rising walk to the recessed library entrance'};
PLACES.libraryCourt={name:'Alexander · entrance court',x:-423.533,z:-569.537,yaw:-.918190,pitch:.12,description:'Low reading wing and white entrance canopy'};
PLACES.yardSteps={name:'The Yard · screen steps',x:-61.150835,z:50.722856,yaw:2.048626,pitch:.15,description:'The short stair beside Starbucks and the lawn'};
PLACES.yardPromenade={name:'The Yard · restaurant promenade',x:-39.164489,z:51.860938,yaw:2.229069,pitch:.12,description:'Retail steps and the parallel ramp behind Starbucks'};
for(const place of college.landmarks)if(place.spawn&&!PLACES[place.id])PLACES[place.id]={name:place.name,...place.spawn};
// Starting point on the mapped Sicard Street access aisle, kept clear of props.
PLACES.lot30={name:'Lot 30',x:-508.9,z:-313.47,yaw:-.51,pitch:.08,description:'Solar canopies behind the Student Center'};
// Source driveway 320747259; arrival faces the two dorms and Lot 35.
PLACES.lot35={name:'Stonier, Mettler & Lot 35',x:-314,z:-362.44,yaw:-1.43,pitch:.12,description:'Residence halls across from the Student Center'};
PLACES.panera={name:'Panera Bread',x:-344,z:-348,yaw:-2.54,pitch:.09,description:'The café in the Student Center’s southern pavilion'};
PLACES.cilru={name:'CILRU · 122 College Avenue',x:-298.31,z:-305.36,yaw:1.67,pitch:.10,description:'Center for Islamic Life at Rutgers University'};
PLACES.brower={name:'Brower & covered walks',x:-339,z:-397,yaw:-.12,pitch:.12,description:'Brower’s exterior and the tall coffered walkways'};
PLACES.browerRear={name:'Brower · rear service side',x:-347.442,z:-522.999,yaw:3.076612,pitch:.10,description:'The lower service branch and rear lots beside the taller hall'};
PLACES.browerField={name:'Brower · Records Field stairs',x:-272.382768,z:-435.070722,yaw:2.234133,pitch:.12,description:'Split stairs and raised terrace beneath the Brower–Stonier canopy'};
PLACES.browerService={name:'Brower · rear return',x:-370.928,z:-476.724,yaw:-2.478256,pitch:.14,description:'The rear hall return and local service hardstanding'};
// Reviewed Seminary Place stretch. Source-coordinate street viewpoints, with
// individual destinations so paired wings do not read as anonymous context.
PLACES.academic={name:'Academic terraces',x:-11,z:-202,yaw:.52,pitch:.16,description:'Two wings joined by rising stairs and garden terraces'};
PLACES.academicWest={name:'Academic Building West',x:-28,z:-190,yaw:.52,pitch:.16,description:'The west wing and its lower Seminary Place entrance'};
PLACES.academicEast={name:'Academic Building East',x:14,z:-224,yaw:.52,pitch:.16,description:'The east wing beside the Honors College'};
PLACES.seminary={name:'New Brunswick Theological Seminary',x:-95,z:-153,yaw:.8,pitch:.12,description:'The modern Seminary building, distinct from Sage Library'};
PLACES.honorsLower={name:'Honors · Seminary Place approach',x:23,z:-238,yaw:-.25,pitch:.23,description:'The lower street edge and mapped stair connection'};
PLACES.seminaryStreet={name:'Seminary · College Avenue frontage',x:-171,z:-143,yaw:-.63,pitch:.17,description:'Brick chapel, clerestory and perimeter roof slopes'};
PLACES.sage={name:'Sage Library entrance',x:-84,z:-186,yaw:.33,pitch:.22,description:'Historic library portal above the two-stage stone stair approach'};
PLACES.vanDyck={name:'Van Dyck · Mall entrance',x:7,z:-126,yaw:2.01,pitch:.18,description:'White porch and gentle Mall approach'};
PLACES.milledoler={name:'Milledoler · front walk',x:39,z:-137,yaw:-1.02,pitch:.15,description:'Carved stone portal and softly falling side lawns'};
PLACES.ford={name:'Ford Hall',x:-115,z:-79,yaw:-1.29,pitch:.20,description:'Four-story brick block and flat parapet roof'};
PLACES.education={name:'Graduate School of Education',x:44,z:-235,yaw:-2.59,pitch:.20,description:'Recessed entrance, concrete ledges and Seminary Place garden'};
PLACES.murray={name:'Murray · Mall entrance',x:48,z:-83,yaw:-1.11,pitch:.19,description:'Engineering Building inscription, cupola and gentle entrance walk'};
PLACES.murrayRear={name:'Murray · lower rear wing',x:140,z:-125,yaw:1.85,pitch:.15,description:'Lower roof volumes and basement-level access beside Lot 16'};
PLACES.zimmerli={name:'Zimmerli · Hamilton terrace',x:166,z:11,yaw:.41,pitch:.17,description:'Recessed museum entrance, terrace and left-hand ramp'};
PLACES.bishopQuad={name:'Bishop Quad · residence courtyard',x:-139.962007,z:-427.40432,yaw:.664,pitch:.10,description:'Wessels, Leupp and Pell around the residential court'};
PLACES.bishopArcade={name:'Bishop Quad · Pell–Hegeman arcade',x:-115.854428,z:-451.771247,yaw:2.234133,pitch:.12,description:'Open arched connection and shallow steps between the halls'};
PLACES.hillel={name:'Rutgers Hillel · College Avenue',x:-122.0243,z:-99.5039,yaw:2.23179,pitch:.12,description:'Stone frontage, curved entrance and trellised patios at 70 College Avenue'};
PLACES.bishopHouse={name:'Bishop House · garden approach',x:-210.71279,z:-347.88673,yaw:-.835333,pitch:.20,description:'Pale tower, garden steps and the Bishop Beach edge'};
PLACES.hurtado={name:'Hurtado · Bishop Place entrance',x:-88,z:-318,yaw:.70,pitch:.15,description:'Brick wings and the curved entrance canopy'};
PLACES.newJersey={name:'New Jersey Hall · Hamilton approach',x:88,z:38,yaw:.72,pitch:.27,description:'Romanesque towers and the southern edge of Voorhees Mall'};
PLACES.newJerseyMall={name:'New Jersey Hall · Mall steps',x:74.041,z:-6.064,yaw:2.03746,pitch:.28,description:'Raised tower entrance facing Voorhees Mall'};
PLACES.willsWay={name:'Class of 1902 · Hamilton gate',x:94.85,z:42.83,yaw:-2.6662,pitch:.10,description:'Will’s Way steps toward Old Queens'};
PLACES.voorhees={name:'Voorhees Hall · Hamilton entrance',x:141,z:18,yaw:.40,pitch:.19,description:'Historic library arches beside the Zimmerli terrace'};
PLACES.geology={name:'Geology Hall · museum entrance',x:96,z:146,yaw:.39,pitch:.22,description:'Brownstone arches, raised portal and local side stairs'};
PLACES.vanNest={name:'Van Nest · Class of 1957 plaza',x:64,z:142,yaw:.40,pitch:.18,description:'Brick hall, carved porch and a stepped garden plaza'};
PLACES.schanck={name:'Schanck Observatory',x:218,z:41,yaw:1.05,pitch:.28,description:'Whitewashed octagons above the George Street slope'};
PLACES.queens={name:'Old Queens · south lawn',x:135,z:142,yaw:.38,pitch:.18,description:'Brownstone front, white cupola and circular lawn walk'};
PLACES.queensNorth={name:'Old Queens · north entrance',x:111,z:72,yaw:-2.77,pitch:.18,description:'North doorway and the walk toward the chapel'};
PLACES.chapel={name:'Kirkpatrick · open porch',x:171,z:121,yaw:.38,pitch:.22,description:'Three open stone arches with recessed entrance doors'};
PLACES.chapelEast={name:'Kirkpatrick · east steps',x:175,z:66.9,yaw:1.95,pitch:.19,description:'Transverse gable, side stairs and gradual lawn transitions'};
PLACES.scottPassage={name:'Scott · sheltered passage',x:3.92,z:-24.19,yaw:-2.76,pitch:.05,description:'Open ground-level connection beneath the classroom bridge'};
PLACES.bookstore={name:'Barnes & Noble · Rutgers clock',x:79,z:218,yaw:2.80,pitch:.32,description:'Gateway bookstore, red awnings and the Rutgers letter-clock'};
PLACES.bookstoreWalk={name:'Bookstore café promenade',x:85,z:240,yaw:-2.77,pitch:.12,description:'Raised café walk toward the station; exterior context beyond campus'};
PLACES.johnston={name:'Johnston Hall · College Avenue',x:62,z:198,yaw:1.933,pitch:.24,description:'Pale brick, steep dormers and unequal entrance towers'};
PLACES.miller={name:'Miller Hall · courtyard',x:-15.91,z:168.42,yaw:2.218,pitch:.18,description:'Low brick wing and arched entrance beside the mapped courtyard'};
PLACES.bildner={name:'Bildner & Miller · College Avenue',x:35.61,z:164.89,yaw:1.963,pitch:.24,description:'White Italianate frontage and the low brick Miller wing'};
PLACES.winants={name:'Winants Hall · lawn entrance',x:110,z:151.3,yaw:1.982,pitch:.20,description:'Six-column porch, shallow steps and layered roofline'};
PLACES.gate1882={name:'Class of 1882 · Somerset gate',x:76.2,z:212,yaw:-.224,pitch:.18,description:'The open gateway from Somerset into Queen’s Campus'};
PLACES.somerset={name:'Somerset · St. Peter’s frontage',x:116.2,z:201.1,yaw:-2.827,pitch:.31,description:'Church tower, pale-columned rectory and the Catholic Center'};
export async function buildWorld(scene,data,{onProgress=async()=>{}}={}) {
 await onProgress('Laying out College Avenue…','Preparing the map and natural ground levels.',5);
 const polys=[],circles=[],proceduralJobs=[];
 const initialSceneChildren=new Set(scene.children);
 let terrain,walkSurfaces;
 const supportHeight=(x,z)=>walkSurfaces?walkSurfaces.heightAt(x,z):terrain?.heightAt(x,z)||0;
 const grounding=createGrounding(supportHeight);
 const banners=createCampusBanners(scene,supportHeight);
 const mat=createMaterials();
 // Navigation/layout remains global; rendering commands are cheap recipes until
 // their spatial batch is requested. Keep the foundation frame from registration.
 const recipes=createDeferredGeometry({scene,materialFor:mat,grounding,cellSize:96,maxCommands:96});
 const boundsOf=points=>({minX:Math.min(...points.map(p=>p[0])),maxX:Math.max(...points.map(p=>p[0])),minZ:Math.min(...points.map(p=>p[1])),maxZ:Math.max(...points.map(p=>p[1]))});
 const captureGround=()=>{const frame=grounding.currentFrame(),height=walkSurfaces?walkSurfaces.heightAt:terrain?.heightAt||(()=>0),g=createGrounding(height);return geometry=>g.scoped(frame,()=>g.geometry(geometry));};
 const add=(g,color)=>{if(!g.attributes.position?.count){g.dispose();return;}g.computeBoundingBox();const b=g.boundingBox,ground=captureGround();recipes.queue({color,bounds:{minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z},create:()=>ground(g)});};
 function box(x,y,z,w,h,d,color,rot=0) {
  const ground=captureGround(),ex=Math.abs(Math.cos(rot)*w/2)+Math.abs(Math.sin(rot)*d/2),ez=Math.abs(Math.sin(rot)*w/2)+Math.abs(Math.cos(rot)*d/2);
  recipes.queue({color,bounds:{minX:x-ex,maxX:x+ex,minZ:z-ez,maxZ:z+ez},create:()=>{
   const g=new THREE.BoxGeometry(w,h,d);g.rotateY(rot);g.translate(x,y,z);
   if(['@paving','@asphalt'].includes(color)){const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i),p.getZ(i));}return ground(g);
  }});
 }
 function polygon(points,y,h,color) {
  if(points.length<3)return;const copy=points.map(p=>[...p]),ground=captureGround();
  recipes.queue({color,bounds:boundsOf(copy),create:()=>{
   const shape=new THREE.Shape(copy.map(p=>new THREE.Vector2(p[0],-p[1]))),g=h?new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false}):new THREE.ShapeGeometry(shape);
   g.rotateX(-Math.PI/2);g.translate(0,y,0);return ground(g);
  }});
 }
 function strip(points,width,y,color,spacing=2) {
  const height=walkSurfaces?walkSurfaces.heightAt:terrain.heightAt;
  for(let i=1;i<points.length;i++){
   const [a,b]=[points[i-1],points[i]],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<=.01)continue;
   // Bound each road job as well as its eventual mesh. Long streets must not
   // force all their terrain samples into the first frame.
   const pieces=Math.ceil(l/48);
   for(let j=0;j<pieces;j++){
    const aa=[a[0]+dx*j/pieces,a[1]+dz*j/pieces],bb=[a[0]+dx*(j+1)/pieces,a[1]+dz*(j+1)/pieces],length=l/pieces+width*.3;
    recipes.queue({color,bounds:{minX:Math.min(aa[0],bb[0])-width,maxX:Math.max(aa[0],bb[0])+width,minZ:Math.min(aa[1],bb[1])-width,maxZ:Math.max(aa[1],bb[1])+width},create:()=>{
     const g=new THREE.PlaneGeometry(width,length,Math.max(1,Math.ceil(width/spacing)),Math.max(1,Math.ceil(length/spacing)));g.rotateX(-Math.PI/2);g.rotateY(Math.atan2(dx,dz));g.translate((aa[0]+bb[0])/2,y+.0175,(aa[1]+bb[1])/2);
     const p=g.attributes.position,uv=g.attributes.uv;for(let k=0;k<p.count;k++){const x=p.getX(k),z=p.getZ(k);p.setY(k,p.getY(k)+height(x,z));uv.setXY(k,x,z);}g.computeVertexNormals();g.userData.grounded=true;return g;
    }});
   }
  }
 }
 function terrainJobs(bounds,heightAt,{spacing=2,tileSize=48}={}){
  let count=0;for(let x=bounds.minX;x<bounds.maxX-.01;x+=tileSize)for(let z=bounds.minZ;z<bounds.maxZ-.01;z+=tileSize){
   const tile={minX:x,maxX:Math.min(x+tileSize,bounds.maxX),minZ:z,maxZ:Math.min(z+tileSize,bounds.maxZ)};
   recipes.queue({color:'@grass',bounds:tile,create:()=>{let result;createTerrainTiles(tile,heightAt,g=>result=g,{spacing,tileSize});return result;}});count++;
  }return count;
 }
 // Keep the raw OSM database intact. Scott's reviewed Rutgers footprint feeds
 // rendering, collision and the mini-map through this one effective geometry.
 const styles=new Map(college.landmarks.map(p=>[p.osmId,p.style]));
 const existingIds=new Set(data.elements.map(e=>e.id));
 const sourceElements=[...data.elements,...gatewaySource.features.filter(e=>e.type==='way'&&!existingIds.has(e.id))];
 const ways=sourceElements.map(e=>({...e,campusStyle:styles.get(e.id),points:e.id===251382286?scottSurvey.selectedRuntimeFootprint.points.map(p=>[...p]):(e.points?e.points.map(p=>[...p]):e.geometry.map(project))})).filter(e=>{
  const xs=e.points.map(p=>p[0]),zs=e.points.map(p=>p[1]);return Math.max(...xs)>BOUNDS.minX-80&&Math.min(...xs)<BOUNDS.maxX+80&&Math.max(...zs)>BOUNDS.minZ-80&&Math.min(...zs)<BOUNDS.maxZ+80;
 });
 const buildings=ways.filter(e=>e.tags.building&&e.points.length>3&&e.tags.building!=='roof');
 // Entrance-relative building studies need an entrance datum, not a median
 // that can be pulled down by a lower rear garden. Raw source tags stay intact.
 const sf=scottSurvey.frame;
 for(const b of buildings){
  if(BISHOP_RESIDENTIAL_IDS.has(b.id)){const plan=planBishopResidential(b);b.terrainFoundationMode='natural';b.terrainGradeReview=true;b.terrainAnchorPoint=plan.anchor;if(plan.groundFootprints)b.groundFootprints=plan.groundFootprints;}
  if(b.id===HILLEL_ID){b.terrainFoundationMode='natural';b.terrainGradeReview=true;b.terrainAnchorPoint=planHillel(b).anchor;}
  if([436905035,436905266].includes(b.id)){b.terrainFoundationMode='natural';b.terrainGradeReview=true;}
  if(b.id===YARD_TRANSIT_SHELTER_ID){const plan=planYardTransitShelter(b);b.terrainFoundationMode='natural';b.terrainAnchorPoint=plan.anchor;b.groundFootprints=plan.groundFootprints;}
  if([251381304,251381915].includes(b.id)){const plan=b.id===251381304?planBishopHouse(b):planHurtado(b);b.terrainFoundationMode='natural';b.terrainGradeReview=true;b.terrainAnchorPoint=plan.anchor;b.groundFootprints=plan.groundFootprints;}
  if([251382162,251382382].includes(b.id)){const plan=b.id===251382162?planNewJersey(b):planVoorhees(b);b.terrainFoundationMode='natural';b.terrainGradeReview=true;b.terrainAnchorPoint=plan.anchor;if(plan.groundFootprints)b.groundFootprints=plan.groundFootprints;}
  const qc=queensContextAccess(b);if(qc){b.terrainFoundationMode='natural';b.terrainGradeReview=true;b.terrainAnchorPoint=qc.anchor;b.groundFootprints=qc.collisionPolys;}
  if(b.id===251382286)b.terrainAnchorPoint=[sf.origin[0]+9.3*sf.tangent[0]+4.5*sf.outward[0],sf.origin[1]+9.3*sf.tangent[1]+4.5*sf.outward[1]];
  if(b.id===251381216){b.terrainFoundationMode='natural';b.terrainGradeReview=true;b.terrainAnchorPoint=planAlexander(b).anchor;}
  if(b.id===251381434){b.terrainAnchorPoint=[-396.400,-399.615];b.terrainFoundationMode='natural';b.terrainGradeReview=true;}
  if(b.id===251381326){b.terrainAnchorPoint=planBrower(b).anchorPoint;b.terrainFoundationMode='natural';b.terrainGradeReview=true;}
  if(b.id===251382259)b.terrainAnchorPoint=[-334.591,-334.322];
  if([441863926,441863927,372377096,372376846,88914214,251382139,251382375,251381699,251381846,251382144,251382381,251382286,251382204,251381943].includes(b.id))b.terrainFoundationMode='natural';
  if([251382139,251382375,251381699,251381846,251382144,251382381,251382286,251382204,251381943].includes(b.id))b.terrainGradeReview=true;
  if(b.id===251382144){const e=createLandmarks({}).edge(b.points,4);b.terrainAnchorPoint=e.point(e.length/2,.8);}
  if(b.id===251382381)b.terrainAnchorPoint=planZimmerli(b).entranceAnchorPoint;
  if(b.id===251382394){b.terrainFoundationMode='natural';b.terrainGradeReview=true;b.terrainAnchorPoint=planWinants(b).entryAnchor;}
  if(b.id===251381214){b.terrainFoundationMode='natural';b.terrainGradeReview=true;b.terrainAnchorPoint=planJohnston(b).entryAnchor;}
  if(WEST_FRONTAGE_IDS.includes(b.id)){b.terrainFoundationMode='natural';b.terrainGradeReview=true;b.terrainAnchorPoint=planWestFrontage(b).anchor;}
  if(SOMERSET_CONTEXT_IDS.includes(b.id)){b.terrainFoundationMode='natural';b.terrainGradeReview=true;b.terrainAnchorPoint=planSomersetBuilding(b).anchor;}
  if(b.id===251381727){b.terrainFoundationMode='natural';b.terrainGradeReview=true;b.terrainAnchorPoint=planGateway(b).entryAnchor;}
  if(STATION_IDS.includes(b.id))b.terrainFoundationMode='natural';
  if(b.id===251382204)b.terrainAnchorPoint=planOldQueens(b).anchor;
  if(b.id===251381943){const m=planKirkpatrick(b);b.terrainAnchorPoint=m.front.point(m.front.length/2,1.5);}
  if(b.id===251382139)b.terrainAnchorPoint=[52.03,-144.35];
  if(b.id===251382375)b.terrainAnchorPoint=[-11.91,-117.47];
  if(b.id===251381846||b.id===251381699){
   const e=createLandmarks({}).edge(b.points,b.id===251381846?3:6);b.terrainAnchorPoint=e.point(e.length/2,.8);
  }
 }
 await onProgress('Shaping paths and stairs…','Connecting the buildings to the campus terrain.',10);
 terrain=createTerrain(terrainData,buildings);
 for(const b of buildings)if([441863926,441863927].includes(b.id)){
  const anchor=b.id===441863926?[-34.823247,-204.411875]:[7.693608,-236.813097];
  b.academicLowerLevelDrop=terrain.baseHeightForBuilding(b)-terrain.rawHeightAt(...anchor);
 }
 const honorsBuilding=buildings.find(b=>b.id===372377096);
 if(honorsBuilding)honorsBuilding.honorsEntranceBase=terrain.rawHeightAt(25.433426,-249.608647)-terrain.baseHeightForBuilding(honorsBuilding);
 const academicTerraces=planAcademicTerraces({ways,terrain});
 terrain={...terrain,heightAt:academicTerraces.heightAt};
 const mallApproaches=planMallApproaches({ways,terrain});
 terrain={...terrain,heightAt:mallApproaches.heightAt};
 const zimmerliTerrace=planZimmerliTerrace({ways,terrain});
 terrain={...terrain,heightAt:zimmerliTerrace.heightAt};
 const scottApproaches=planScottApproaches({ways,terrain});
 terrain={...terrain,heightAt:scottApproaches.heightAt};
 const queensApproaches=planQueensApproaches({ways,terrain});
 terrain={...terrain,heightAt:queensApproaches.heightAt};
 const winantsApproach=planWinantsApproach({ways,terrain});
 terrain={...terrain,heightAt:winantsApproach.heightAt};
 const gatewayApproach=planGatewayApproach({ways,terrain,sourceFeatures:gatewaySource.features});
 terrain={...terrain,heightAt:gatewayApproach.heightAt};
 const somersetPlan=planSomersetContext({ways,terrain});
 terrain={...terrain,heightAt:somersetPlan.heightAt};
 const johnstonApproach=planJohnstonApproach({ways,terrain});
 terrain={...terrain,heightAt:johnstonApproach.heightAt};
 const westFrontage=planWestFrontageApproaches({ways,terrain});
 terrain={...terrain,heightAt:westFrontage.heightAt};
 const hamiltonApproaches=planHamiltonApproaches({ways,terrain,protectedSurfaces:zimmerliTerrace.surfaces,sourcePathOverrides:new Map([...zimmerliTerrace.pathRenderOverrides,...queensApproaches.pathRenderOverrides,...gatewayApproach.pathRenderOverrides,...winantsApproach.pathRenderOverrides,...johnstonApproach.pathRenderOverrides])});
 terrain={...terrain,heightAt:hamiltonApproaches.heightAt};
 const bishopApproaches=planBishopPlaceApproaches({ways,terrain,protectedSurfaces:academicTerraces.surfaces,sourcePathOverrides:new Map([...zimmerliTerrace.pathRenderOverrides,...queensApproaches.pathRenderOverrides,...gatewayApproach.pathRenderOverrides,...winantsApproach.pathRenderOverrides,...johnstonApproach.pathRenderOverrides,...hamiltonApproaches.pathRenderOverrides])});
 terrain={...terrain,heightAt:bishopApproaches.heightAt};
 const gymBuilding=buildings.find(b=>b.id===251381434);
 const gymApproach=planGymApproach(gymBuilding.points,{terrain:terrain.heightAt,baseHeight:terrain.baseHeightForBuilding(gymBuilding)});
 terrain={...terrain,heightAt:gymApproach.terrainHeightAt};
 const section10Approaches=planSection10Approaches({ways,terrain,sourcePathOverrides:new Map([...zimmerliTerrace.pathRenderOverrides,...queensApproaches.pathRenderOverrides,...gatewayApproach.pathRenderOverrides,...winantsApproach.pathRenderOverrides,...johnstonApproach.pathRenderOverrides,...hamiltonApproaches.pathRenderOverrides,...bishopApproaches.pathRenderOverrides])});
 terrain={...terrain,heightAt:section10Approaches.heightAt};
 const browerBuilding=buildings.find(b=>b.id===251381326);
 const browerApproaches=planBrowerApproaches({ways,terrain,sourcePathOverrides:new Map([...zimmerliTerrace.pathRenderOverrides,...queensApproaches.pathRenderOverrides,...gatewayApproach.pathRenderOverrides,...winantsApproach.pathRenderOverrides,...johnstonApproach.pathRenderOverrides,...hamiltonApproaches.pathRenderOverrides,...bishopApproaches.pathRenderOverrides,...section10Approaches.pathRenderOverrides])});
 terrain={...terrain,heightAt:browerApproaches.heightAt};
 const hillelApproaches=planHillelApproaches({ways,terrain,sourcePathOverrides:new Map([...zimmerliTerrace.pathRenderOverrides,...queensApproaches.pathRenderOverrides,...gatewayApproach.pathRenderOverrides,...winantsApproach.pathRenderOverrides,...johnstonApproach.pathRenderOverrides,...hamiltonApproaches.pathRenderOverrides,...bishopApproaches.pathRenderOverrides,...section10Approaches.pathRenderOverrides,...browerApproaches.pathRenderOverrides])});
 terrain={...terrain,heightAt:hillelApproaches.heightAt};
 const residentialApproaches=planBishopResidentialApproaches({ways,terrain,sourcePathOverrides:new Map([...zimmerliTerrace.pathRenderOverrides,...queensApproaches.pathRenderOverrides,...gatewayApproach.pathRenderOverrides,...winantsApproach.pathRenderOverrides,...johnstonApproach.pathRenderOverrides,...hamiltonApproaches.pathRenderOverrides,...bishopApproaches.pathRenderOverrides,...section10Approaches.pathRenderOverrides,...browerApproaches.pathRenderOverrides,...hillelApproaches.pathRenderOverrides])});
 terrain={...terrain,heightAt:residentialApproaches.heightAt};
 const yardShelterPlan=planYardTransitShelter(buildings.find(b=>b.id===YARD_TRANSIT_SHELTER_ID),{heightAt:terrain.heightAt});
 const yardPlan=planYardLandscape({ways,terrain,protectedSurfaces:yardShelterPlan?.surfaces||[]});
 terrain={...terrain,heightAt:yardPlan.heightAt};
 const stationPlan=planStationContext({ways,terrain});
 const groundBuildings=buildings.filter(isGroundBuilding);
 groundBuildings.forEach(b=>polys.push(b.points));
 // Preserve source water boundaries separately from building footprints.
 const waterPolys=(surroundings.waterAreas||[]).flatMap(area=>area.outers.map(outer=>{
  const ring=outer.map(p=>[...p]);ring.holes=(area.inners||[]).filter(h=>inside(h[0][0],h[0][1],outer));return ring;
 }));
 const inWater=(x,z)=>waterPolys.some(p=>inside(x,z,p)&&!p.holes.some(h=>inside(x,z,h)));
 polys.push(...waterPolys.filter(p=>p.some(([x,z])=>x>BOUNDS.minX&&x<BOUNDS.maxX&&z>BOUNDS.minZ&&z<BOUNDS.maxZ)||[[BOUNDS.minX,BOUNDS.minZ],[BOUNDS.maxX,BOUNDS.maxZ]].some(([x,z])=>inside(x,z,p))));
 // Ground and every overlay sample the same vertical support model.
 const terrainTiles=terrainJobs(BOUNDS,yardPlan.terrainMeshHeightAt);
 const contextBounds=terrain.contextBounds||terrain.bounds;
 for(const b of [{minX:contextBounds.minX,maxX:BOUNDS.minX,minZ:contextBounds.minZ,maxZ:contextBounds.maxZ},{minX:BOUNDS.maxX,maxX:contextBounds.maxX,minZ:contextBounds.minZ,maxZ:contextBounds.maxZ},{minX:BOUNDS.minX,maxX:BOUNDS.maxX,minZ:contextBounds.minZ,maxZ:BOUNDS.minZ},{minX:BOUNDS.minX,maxX:BOUNDS.maxX,minZ:BOUNDS.maxZ,maxZ:contextBounds.maxZ}])if(b.maxX>b.minX&&b.maxZ>b.minZ)terrainJobs(b,terrain.heightAt,{spacing:12,tileSize:96});
 for(const e of ways) {
  if(e.tags.leisure==='park'||e.tags.landuse==='grass')polygon(e.points,-.01,0,'@grass');
  // Closed source pedestrian plazas are surfaces, not just perimeter paths.
  if(e.tags.area==='yes'&&e.tags.highway==='pedestrian'&&!browerApproaches.suppressedAreaIds.has(e.id))polygon(e.points,.075,0,e.tags.surface==='asphalt'?'@asphalt':'@paving');
  if(e.tags.leisure==='pitch'&&['tennis','basketball'].includes(e.tags.sport))polygon(e.points,.04,0,e.tags.sport==='tennis'?'#6f8d7b':'#8b9487');
 }
 const academicPathIds=new Set(academicTerraces.modeledPathIds);
 const sourceSteps=planSourceSteps(ways.filter(w=>!browerApproaches.modeledPathIds.has(w.id)&&!academicPathIds.has(w.id)&&!hamiltonApproaches.modeledPathIds.has(w.id)&&!bishopApproaches.modeledPathIds.has(w.id)&&!yardPlan.modeledPathIds.has(w.id)),{heightAt:terrain.heightAt,bounds:BOUNDS});
 const modeledStepIds=new Set([...browerApproaches.modeledPathIds,...sourceSteps.modeledIds,...academicPathIds,...scottApproaches.modeledPathIds,...hamiltonApproaches.modeledPathIds,...bishopApproaches.modeledPathIds,...yardPlan.modeledPathIds]);
 const roads=ways.filter(e=>!isUnderground(e)&&e.tags.highway&&!['footway','path','steps','pedestrian','cycleway','service','platform','corridor'].includes(e.tags.highway));
 const paths=ways.filter(e=>!isUnderground(e)&&['footway','path','pedestrian','steps','cycleway'].includes(e.tags.highway));
 for(const e of roads){const w=streetWidth(e);strip(e.points,w+4,.015,'@paving');strip(e.points,w,.055,'@asphalt');
  if(['College Avenue','Hamilton Street'].includes(e.tags.name))strip(e.points,.12,.08,'#d3b878');}
 for(const e of ways.filter(e=>!isUnderground(e)&&e.tags.highway==='service'))for(const points of bishopApproaches.roadRenderOverrides.get(e.id)??hamiltonApproaches.roadRenderOverrides.get(e.id)??queensApproaches.roadRenderOverrides.get(e.id)??[e.points])strip(points,4,.07,'#9d9e90');
 for(const e of paths)if(!modeledStepIds.has(e.id)){
  const sourcePoints=e.id===442708200?e.points.slice(0,-1):e.points;
  for(const points of residentialApproaches.pathRenderOverrides.get(e.id)??hillelApproaches.pathRenderOverrides.get(e.id)??browerApproaches.pathRenderOverrides.get(e.id)??section10Approaches.pathRenderOverrides.get(e.id)??yardPlan.pathRenderOverrides.get(e.id)??bishopApproaches.pathRenderOverrides.get(e.id)??hamiltonApproaches.pathRenderOverrides.get(e.id)??johnstonApproach.pathRenderOverrides.get(e.id)??winantsApproach.pathRenderOverrides.get(e.id)??gatewayApproach.pathRenderOverrides.get(e.id)??queensApproaches.pathRenderOverrides.get(e.id)??zimmerliTerrace.pathRenderOverrides.get(e.id)??[sourcePoints])strip(points,e.tags.highway==='pedestrian'?4:2.4,.1,'@paving');
 }
 // Photo-supported paved Miller frontage joins the mapped Lot2 courtyard.
 // The narrow apron width is an interpretation, not an expanded parking outline.
 const millerFront=buildings.find(b=>b.id===251382140);
 if(millerFront)for(const index of[3,5]){const e=createLandmarks({}).edge(millerFront.points,index);polygon([e.point(0,.08),e.point(e.length,.08),e.point(e.length,6),e.point(0,6)],.045,0,'@asphalt');}
 await onProgress('Building Rutgers landmarks…','Preparing the halls, homes and familiar storefronts.',18);
 let scottStudy;
 const api={box,polygon,sign:textSign,add,circles,roads,paths},landmarks=createLandmarks(api),stonier=createStonier(api),collegeLandmarks=createCollegeLandmarks(api),academicLandmarks=createAcademicLandmarks(api),routeLandmarks=createRouteLandmarks(api),mallLandmarks=createMallLandmarks(api),queensContext=createQueensContext(api),heritageLandmarks=createHeritageLandmarks(api),fordEducationLandmarks=createFordEducationLandmarks(api);
 let buildingsCompleted=0;
 for(const b of buildings){grounding.scoped(terrain.baseHeightForBuilding(b),()=>{
  if(b.id===251382144){const rear=landmarks.edge(b.points,10);b.murrayRearDoorBase=terrain.heightAt(...rear.point(rear.length/2,.35))-terrain.baseHeightForBuilding(b)+.08;}
  if(b.id===436905035){const model=buildYard(b,{...api,yardGroundAt:yardPlan.heightAt,baseHeight:terrain.baseHeightForBuilding(b)});buildYardRetail(b,api,model);return;}if(b.tags.name==='Scott Hall'){scottStudy=landmarks.scott(b);b.groundFootprints=[scottStudy.groundLayout.front,scottStudy.groundLayout.rear];return;}
  if(buildBishopResidential(b,api)||buildHillel(b,api)||buildYardPavilion(b,{...api,yardPlan,withGroundFrame:grounding.scoped,baseHeight:terrain.baseHeightForBuilding(b)})||buildYardTransitShelter(b,{...api,yardShelterPlan,heightAt:terrain.heightAt})||buildBishopHouse(b,api)||buildHurtado(b,api)||buildNewJersey(b,api)||buildVoorhees(b,api)||fordEducationLandmarks.build(b)||mallLandmarks.build(b)||heritageLandmarks.build(b)||queensContext.build(b))return;
  if(buildJohnston(b,api)||buildWestFrontage(b,api)||buildWinants(b,api)||buildSomersetContext(b,api)||buildGateway(b,api)||buildStationShell(b,{...api,stationPlan})||buildOldQueens(b,api)||buildKirkpatrick(b,api)||buildZimmerli(b,api)||collegeLandmarks.build(b)||academicLandmarks.build(b)||routeLandmarks.build(b))return;
  if(stonier.build(b)||buildMettler(b,api)||buildBrower(b,api)||buildCilru(b,api)||buildStudentCenterShelter(b,api)||buildSeminary(b,api)||buildSage(b,api))return;buildContext(b,api);
 });
  buildingsCompleted++;
  if(buildingsCompleted%6===0||buildingsCompleted===buildings.length)await onProgress('Building Rutgers landmarks…',`${buildingsCompleted} of ${buildings.length} campus and neighborhood buildings prepared.`,18+22*buildingsCompleted/buildings.length);
 }
 await onProgress('Connecting entrances and terraces…','Placing the steps, landings and covered walks.',40);
 // Architectural openings and collision share the same finalized ground plan.
 // Water polygons follow the original building entries and remain intact.
 polys.splice(0,groundBuildings.length,...groundBuildings.flatMap(b=>b.groundFootprints||[b.points]));
 walkSurfaces=createWalkSurfaces([...residentialApproaches.surfaces,...hillelApproaches.surfaces,...browerApproaches.surfaces,...section10Approaches.surfaces,...gymApproach.surfaces,...sourceSteps.surfaces,...academicTerraces.surfaces,...mallApproaches.surfaces,...zimmerliTerrace.surfaces,...scottApproaches.surfaces,...queensApproaches.surfaces,...gatewayApproach.surfaces,...winantsApproach.surfaces,...somersetPlan.surfaces,...johnstonApproach.surfaces,...westFrontage.surfaces,...hamiltonApproaches.surfaces,...bishopApproaches.surfaces,...yardPlan.surfaces,...(yardShelterPlan?.surfaces||[])],{baseHeightAt:terrain.heightAt});
 paths.push({id:'authored-gym-approach',tags:{highway:'footway',source:'Photo-informed interpretation; not an OSM way'},points:[gymApproach.at(gymApproach.center,25.3),gymApproach.at(gymApproach.center,gymApproach.stairEnd)]});
 paths.push(...browerApproaches.paths,...section10Approaches.paths);
 const section10ApproachStats=grounding.scoped('absolute',()=>addSection10Approaches(section10Approaches,api));
 const browerApproachStats=grounding.scoped('absolute',()=>addBrowerApproaches(browerApproaches,api));
 const gymApproachStats=grounding.scoped('absolute',()=>addGymApproach(gymApproach,{...api,polys}));
 const sourceStepStats=grounding.scoped('absolute',()=>addSourceSteps(sourceSteps,api));
 const yardStats=grounding.scoped('absolute',()=>addYardLandscape(yardPlan,{...api,polys,withGroundFrame:grounding.scoped,heightAt:supportHeight}));
 const residentialApproachStats=grounding.scoped('absolute',()=>addBishopResidentialApproaches(residentialApproaches,{...api,withGroundFrame:grounding.scoped}));
 const hillelApproachStats=grounding.scoped('absolute',()=>addHillelApproaches(hillelApproaches,api));
 grounding.scoped('absolute',()=>addBishopPlaceApproaches(bishopApproaches,api));
 grounding.scoped('absolute',()=>addHamiltonApproaches(hamiltonApproaches,api));
 grounding.scoped('absolute',()=>addJohnstonApproach(johnstonApproach,api));
 grounding.scoped('absolute',()=>addWestFrontageApproaches(westFrontage,api));
 grounding.scoped('absolute',()=>addWinantsApproach(winantsApproach,api));
 grounding.scoped('absolute',()=>addSomersetApproaches(somersetPlan,api));
 grounding.scoped('absolute',()=>addGatewayApproach(gatewayApproach,api));
 grounding.scoped('absolute',()=>addStationContext(stationPlan,{...api,polys}));
 paths.push(...residentialApproaches.paths,...yardPlan.paths,...bishopApproaches.paths,...hamiltonApproaches.paths,...johnstonApproach.paths,...westFrontage.paths,...winantsApproach.paths,...somersetPlan.paths,...gatewayApproach.paths,...mallApproaches.paths,...zimmerliTerrace.paths,...scottApproaches.paths);
 grounding.scoped('absolute',()=>addQueensApproaches(queensApproaches,api));
 grounding.scoped('absolute',()=>addZimmerliTerrace(zimmerliTerrace,api));
 grounding.scoped('absolute',()=>addScottApproaches(scottApproaches,api));
 grounding.scoped('absolute',()=>addMallApproaches(mallApproaches,api));
 const academicTerraceStats=grounding.scoped('absolute',()=>addAcademicTerraces(academicTerraces,api));
 const coveredPlan=planCoveredWalkways({ways,buildings,roads,paths,places:PLACES,obstacles:circles});
 const coveredStats=addCoveredWalkways(coveredPlan,{...api,heightAt:supportHeight,roofBaseHeight:terrain.baseHeightForBuilding(browerBuilding),pavingCutouts:browerApproaches.pavingCutouts,withGroundFrame:grounding.scoped});
 const forecourtPlan=planStudentCenterForecourt({ways,buildings,roads,paths,obstacles:circles});
 const forecourtStats=addStudentCenterForecourt(forecourtPlan,api);
 function textSign(text,x,y,z,width,angle=0,bg='#8b2e3c',font='Arial',textColor='#fff3d7') {
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128;const c=canvas.getContext('2d');if(bg){c.fillStyle=bg;c.fillRect(0,0,1024,128);}c.fillStyle=textColor;c.font='48px Arial';c.font=Math.min(100,48*920/c.measureText(text).width)+'px '+font;c.textAlign='center';c.textBaseline='middle';c.fillText(text,512,66);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(width,width/8),new THREE.MeshStandardMaterial({map:texture,roughness:1,transparent:!bg,alphaTest:.05,side:THREE.DoubleSide}));m.position.set(x,y+grounding.offsetAt(x,z),z);m.rotation.y=angle;m.userData.reviewLabel=bg!==null;m.userData.grounded=true;scene.add(m);
 }
 function inScottStudy(x,z){if(!scottStudy)return false;const e=scottStudy.edge,a=e.point(0,0),b=e.point(e.length,0);return segmentDistance(x,z,a,b)<17;}
 // Grade-support lawn triangles are plantable; only entry paving stays clear.
 const protectedWalks=createWalkSurfaces(walkSurfaces.surfaces.filter(s=>s.kind!=='mall-entry-lawn'&&s.kind!=='scott-entry-lawn'));
 await onProgress('Planting the campus…','Adding trees, gardens and places to pause.',46);
 const pocketPlan=planCampusPockets({ways,buildings,roads,paths,places:PLACES,obstacles:circles,heightAt:supportHeight,protectedAt:(x,z,r)=>residentialApproaches.exclude(x,z,r)||hillelApproaches.exclude(x,z,r)||yardPlan.exclude(x,z,r)||yardShelterPlan?.exclude(x,z,r)||protectedWalks.exclude(x,z,r+.25)||bishopApproaches.exclude(x,z,r)||hamiltonApproaches.exclude(x,z,r)||winantsApproach.exclude(x,z,r)||johnstonApproach.exclude(x,z,r)||westFrontage.exclude(x,z,r)||inWater(x,z)});
 const excludeLandscape=(x,z)=>residentialApproaches.exclude(x,z,1)||hillelApproaches.exclude(x,z,1)||browerApproaches.exclude(x,z,1)||yardPlan.exclude(x,z,1)||yardShelterPlan?.exclude(x,z,1)||pocketPlan.exclude(x,z)||bishopApproaches.exclude(x,z,1)||hamiltonApproaches.exclude(x,z,1)||johnstonApproach.exclude(x,z,1)||westFrontage.exclude(x,z,1)||winantsApproach.landscapeExclude(x,z,1)||somersetPlan.exclude(x,z,1)||gatewayApproach.exclude(x,z,1)||stationPlan.exclude(x,z,2)||queensApproaches.exclude(x,z,1)||zimmerliTerrace.exclude(x,z,1)||scottApproaches.exclude(x,z,1)||mallApproaches.exclude(x,z,2)||academicTerraces.exclude(x,z,2.8)||protectedWalks.exclude(x,z,2.8)||inScottStudy(x,z)||inWater(x,z)||forecourtPlan.exclude(x,z,.7)||coveredPlan.exclude(x,z,2.8);
 const landscape=planCollegeLandscape({ways,buildings,roads,paths,obstacles:circles,places:PLACES,exclude:excludeLandscape,bounds:BOUNDS,maxTrees:360,pointFeatures:data.pointFeatures});
 const treeData=landscape.trees;circles.push(...landscape.circles);
 // Photo-supported north lawn tree row; positions/species remain interpreted.
 const yardTreeEdge=landmarks.edge(yardPlan.lawn,4);
 for(const [i,t] of [.22,.50,.78].entries()){
  const [x,z]=yardTreeEdge.point(yardTreeEdge.length*t,-1.2);
  if(blocked(x,z,polys,circles,.5))continue;
  treeData.push({x,z,h:6.4+i*.6,r:1.6+i*.25,color:2,pilot:true,kind:'yard-lawn',source:'Yard courtyard photographs; authored tree positions and species'});circles.push({x,z,r:.24,kind:'yard-tree'});
 }

 // Photo-informed courtyard trees: interpreted species and positions, kept
 // clear of the mapped paths and the new stair approaches.
 treeData.push(...[[-98,-192,10,3.0],[-108,-178,8.4,2.5],[-119,-193,4.5,1.4]].map(([x,z,h,r])=>({x,z,h,r,color:2,pilot:true,kind:'seminary-courtyard',source:'NBTS courtyard photos; interpreted tree placement and species'})));
 treeData.push(...academicTerraces.plantings.filter(p=>p.tree).map(p=>({x:p.x,z:p.z,h:4.8,r:1.4,color:3,pilot:true,kind:'academic-passage',source:'Photo-informed young planting; interpreted position and species'})));
 // Local photo-informed planting frames the entrance instead of filling its axis.
 for(const p of winantsApproach.plantings.filter(p=>p.kind==='tree')){
  const [x,z]=p.point;if(blocked(x,z,polys,circles,.7)||treeData.some(t=>Math.hypot(t.x-x,t.z-z)<3))continue;
  treeData.push({x,z,h:11*p.scale,r:3.2*p.scale,color:2,pilot:true,kind:'winants-lawn',source:p.source});circles.push({x,z,r:.48});
 }
 for(const p of winantsApproach.plantings.filter(p=>p.kind==='shrub')){
  const [x,z]=p.point;if(blocked(x,z,polys,circles,.35))continue;
  grounding.scoped(supportHeight(x,z),()=>{for(let k=0;k<4;k++){const g=new THREE.IcosahedronGeometry(.38*p.scale,1);g.scale(1.25,.85,1);g.translate(x+Math.cos(k*2.4)*.32,.35*p.scale,z+Math.sin(k*2.4)*.25);add(g,k%2?'#647343':'#70824c');}});
 }
 for(const t of pocketPlan.trees){if(treeData.some(other=>Math.hypot(t.x-other.x,t.z-other.z)<2.8))continue;treeData.push(t);circles.push({x:t.x,z:t.z,r:.38,kind:'section6-tree'});}
 for(const tree of treeData)tree.pilot=!inScottStudy(tree.x,tree.z);
 await onProgress('Planting the campus…','Preparing the tree canopies along the avenues and lawns.',50);
 const foliageResources=createFoliageResources(),treeCells=new Map();
 for(const t of treeData){const key=Math.floor(t.x/48)+','+Math.floor(t.z/48);if(!treeCells.has(key))treeCells.set(key,[]);treeCells.get(key).push(t);}
 for(const trees of treeCells.values())for(let i=0;i<trees.length;i+=4){
  const chunk=trees.slice(i,i+4),bounds=boundsOf(chunk.flatMap(t=>[[t.x-t.r*2,t.z-t.r*2],[t.x+t.r*2,t.z+t.r*2]]));
  proceduralJobs.push({bounds,create:()=>{
   const group=new THREE.Group(),branches=[];
   addFoliage(group,chunk,mat,g=>branches.push(g),supportHeight,foliageResources);
   if(branches.length){const source=branches.map(g=>g.index?g.toNonIndexed():g),merged=mergeGeometries(source);if(!merged)throw new Error('Tree branches could not be prepared');const bark=new THREE.Mesh(merged,mat('@bark'));bark.castShadow=bark.receiveShadow=true;group.add(bark);source.forEach(g=>g.dispose());branches.forEach(g=>g.dispose());}
   return group;
  }});
 }
 const walkPlan=planMallWalk({landscape,paths,buildings,exclude:(x,z)=>yardPlan.exclude(x,z,1)||yardShelterPlan?.exclude(x,z,1)||pocketPlan.exclude(x,z)||bishopApproaches.exclude(x,z,1)||hamiltonApproaches.exclude(x,z,1)||johnstonApproach.exclude(x,z,1)||westFrontage.exclude(x,z,1)||winantsApproach.exclude(x,z,1)||somersetPlan.exclude(x,z,1)||gatewayApproach.exclude(x,z,1)||stationPlan.exclude(x,z,2)||queensApproaches.exclude(x,z,1)||inScottStudy(x,z)||academicTerraces.exclude(x,z,1)||zimmerliTerrace.exclude(x,z,1.5)||scottApproaches.exclude(x,z,1)||mallApproaches.exclude(x,z,1),include:(x,z)=>x>BOUNDS.minX&&x<BOUNDS.maxX&&z>BOUNDS.minZ&&z<BOUNDS.maxZ});
 addCollegeFurniture({...landscape,benches:landscape.benches.filter(b=>!walkPlan.benches.includes(b))},{box,circles,banner:banners.banner,lampModel:p=>addCampusLamp({box,add},p)});
 // Paving skins drape; each rigid furniture assembly shares one local datum.
 for(const p of pocketPlan.furniture){const c=Math.cos(p.angle),s=Math.sin(p.angle),w=p.kind==='bike-rack'?1.65:p.kind==='bench'?1.35:.85,d=p.kind==='bike-rack'?1.1:.65;polygon([[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[p.x+c*u+s*v,p.z-s*u+c*v]),.07,0,'@paving');grounding.scoped(supportHeight(p.x,p.z)+.075,()=>addPocketFurniture([p],api));}
 await onProgress('Furnishing the campus…','Adding garden beds, seating and courtyard planting.',55);
 const pocketStats=addCampusDistricts(scene,pocketPlan,{add,mat});
 const walkStats=addMallWalk(walkPlan,{box,add,circles});
 const outsidePilot=p=>!inMallPilot(p.x,p.z)||inScottStudy(p.x,p.z);
 const renderedLandscape={...landscape,beds:landscape.beds.filter(outsidePilot),shrubs:landscape.shrubs.filter(outsidePilot),perennials:landscape.perennials.filter(outsidePilot)};
 addCampusLandscapeDetail(scene,renderedLandscape,{add,mat});
 const lifeStats=addCampusLife(landscape,{box,add,circles,polys,paths,roads});
 const gardenPlan=planMallGarden({landscape,ways,buildings,paths,roads,places:PLACES,exclude:inScottStudy,obstacles:circles});
 const gardenStats=addMallGarden(scene,gardenPlan);
 // Sparse grass tufts and fallen leaves break up flat lawns without obscuring mapped paths.
 const tuftGeometry=new THREE.BufferGeometry(),bladeVertices=[];
 for(let j=0;j<7;j++){const a=j*2.4,w=.025,h=.13+(j%3)*.035,x=Math.cos(a)*.12,z=Math.sin(a)*.12;bladeVertices.push(x-w,0,z,x+w,0,z,x+.06,h,z+.025);}
 tuftGeometry.setAttribute('position',new THREE.Float32BufferAttribute(bladeVertices,3));tuftGeometry.computeVertexNormals();
 const tufts=landscape.groundcover.filter(([x,z])=>!inMallPilot(x,z)||inScottStudy(x,z));
 const grassTufts=new THREE.InstancedMesh(tuftGeometry,new THREE.MeshStandardMaterial({color:'#879254',side:THREE.DoubleSide,roughness:1}),tufts.length),tuftDummy=new THREE.Object3D();
 tufts.forEach(([x,z,scale=1],i)=>{tuftDummy.position.set(x,.025,z);tuftDummy.scale.setScalar(scale);tuftDummy.rotation.y=i*1.7;tuftDummy.updateMatrix();grassTufts.setMatrixAt(i,tuftDummy.matrix);});grassTufts.receiveShadow=true;addSpatialInstances(scene,grassTufts);
 function bench(x,z,rot=0){for(let i=0;i<5;i++)box(x,.55,z-.25+i*.12,2,.06,.09,'#87644a',rot);for(let i=0;i<4;i++)box(x,.8+i*.14,z+.28,2,.1,.06,'#87644a',rot);box(x-.65,.25,z,.13,.5,.55,'#40524a',rot);box(x+.65,.25,z,.13,.5,.55,'#40524a',rot);circles.push({x,z,r:1.1});}
 for(const [x,z] of [[29,-104],[38,-72],[15,-137],[60,-16]])if(!yardShelterPlan?.exclude(x,z,1.2)&&!blocked(x,z,polys,circles,2))bench(x,z);
 const prepareReflections=scottStudy?landscapeScott(scottStudy,{scene,add,mat,polygon,circles,polys,paths,heightAt:supportHeight}):null;
 // College Avenue banner poles come from the shared sidewalk-safe landscape plan.

 await onProgress('Completing the campus streets…','Preparing street details and the Student Center surroundings.',60);
 const lot30Plan=planLot30({ways,buildings,roads,paths,obstacles:[...circles,{x:PLACES.lot30.x,z:PLACES.lot30.z,r:7}]});
 const lot30Stats=addLot30(lot30Plan,api);
 const lot35Parking=planLot35Parking({ways,buildings,roads,paths,places:PLACES});
 const streetStats=addCityStreets({ways,roads,paths,buildings,places:PLACES,lot30Plan,lot35Parking},api);
 const districtPlan=planCampusDistricts({landscape,ways,buildings,roads,paths,places:PLACES,obstacles:circles,exclude:excludeLandscape,bounds:BOUNDS});
 const districtStats=addCampusDistricts(scene,districtPlan,{add,mat});
 // Reserve existing planted footprints when composing the focused public edge.
 const plantedObstacles=[...gardenPlan.plants,...districtPlan.plants].map(p=>({x:p.x,z:p.z,r:p.radius}));
 const legacyPlantObstacles=[...renderedLandscape.shrubs.map(p=>({x:p.x,z:p.z,r:p.width*.7})),...renderedLandscape.perennials.map(p=>({x:p.x,z:p.z,r:.45})),...renderedLandscape.beds.map(p=>({x:p.x,z:p.z,r:Math.max(...p.points.map(q=>Math.hypot(q[0]-p.x,q[1]-p.z)))}))];
 const studentCenterPlan=planStudentCenterStretch({ways,buildings,roads,paths,places:PLACES,obstacles:[...circles,...plantedObstacles,...legacyPlantObstacles],exclude:excludeLandscape});
 const studentCenterStats=addStudentCenterStretch(scene,studentCenterPlan,{...api,mat});
 await onProgress('Completing the northern campus…','Preparing Alexander Library and the residence surroundings.',64);
 const libraryPlan=planLibraryWalk({ways,buildings,roads,paths,places:PLACES,obstacles:[...circles,...plantedObstacles,...legacyPlantObstacles,...studentCenterPlan.plants.map(p=>({x:p.x,z:p.z,r:p.radius}))],exclude:excludeLandscape});
 const libraryWalkStats=addLibraryWalk(scene,libraryPlan,{...api,mat});
 const lot35Plan=planLot35({ways,buildings,roads,paths,places:PLACES,obstacles:[...circles,...plantedObstacles,...legacyPlantObstacles,...studentCenterPlan.plants.map(p=>({x:p.x,z:p.z,r:p.radius})),...libraryPlan.plants.map(p=>({x:p.x,z:p.z,r:p.radius}))]});
 const lot35Stats=addLot35(scene,lot35Plan,{...api,mat});
 await onProgress('Finishing the neighborhood…','Adding the streets and surroundings beyond campus.',68);
 const backdropStats=addCityBackdrop({...api,surfaceStrip:(p,w,y,c)=>strip(p,w,y,c,8),withGroundFrame:grounding.scoped,heightAt:supportHeight},{data:surroundings,existingWays:ways,bounds:BOUNDS});
 const bannerRecords=banners.finish();
 // Direct scene foliage/grass/garden meshes are grounded before the already-
 // grounded material batches and dynamic students are added.
 await onProgress('Preparing the scene…','Grounding the landscape and combining surfaces.',72);
 const streaming=createWorldStreaming(scene,{radius:125,forwardRadius:250,retireRadius:360,budgetMs:3});
 // Direct decorative objects also wait for their area before grounding/upload.
 for(const child of [...scene.children])if(!initialSceneChildren.has(child)){
  child.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(child);child.removeFromParent();
  streaming.add({bounds:{minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z},create:()=>{grounding.object(child);return child;}});
 }
 recipes.install(streaming);for(const job of proceduralJobs)streaming.add(job);
 await onProgress('Bringing College Avenue to life…','Preparing the students and nearby scenery.',74);
 const students=createCampusStudents(scene,{ways,roads,canTraverse:walkSurfaces.canTraverse,heightAt:walkSurfaces.heightAt,polys,circles:[...circles,...gardenPlan.plants.map(p=>({x:p.x,z:p.z,r:p.radius}))],paths,studentCenter:{ways,roads,circles:[...circles,...plantedObstacles,...legacyPlantObstacles,...studentCenterPlan.plants.map(p=>({x:p.x,z:p.z,r:p.radius}))]},libraryWalk:{ways,roads,gatheringAnchors:libraryPlan.gatheringAnchors,circles:[...circles,...plantedObstacles,...legacyPlantObstacles,...studentCenterPlan.plants.map(p=>({x:p.x,z:p.z,r:p.radius})),...libraryPlan.plants.map(p=>({x:p.x,z:p.z,r:p.radius}))]}});
 return {streaming,construction:recipes.diagnostics,residentialApproachStats,hillelApproachStats,yardStats,pocketStats:{...pocketStats,trees:pocketPlan.trees.length,furniture:pocketPlan.furniture.length,attribution:pocketPlan.attribution},terrainStats:{...terrain.stats,terrainTiles,sourceSteps:sourceStepStats,academicTerraces:academicTerraceStats},heightAt:walkSurfaces.heightAt,canTraverse:walkSurfaces.canTraverse,isSafeGround:(x,z)=>walkSurfaces.isSafeGround(x,z)&&(!stationPlan.exclude(x,z)||stationPlan.nearRoad(x,z)),gymApproachStats,section10ApproachStats,browerApproachStats,forecourtStats,coveredStats,lot30Stats,lot35Stats,streetStats,districtStats,studentCenterStats,libraryWalkStats,backdropStats,polys,waterPolys,circles,buildings,roads,paths,treeData,ways,students,prepareReflections,bannerRecords,lifeStats,pilotStats:{...gardenStats,...walkStats,trees:treeData.filter(t=>t.pilot).length},landscapeStats:landscape.attribution,landscapeCounts:{trees:treeData.length,beds:renderedLandscape.beds.length,shrubs:renderedLandscape.shrubs.length,perennials:renderedLandscape.perennials.length}};
}
