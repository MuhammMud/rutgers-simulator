// Rendering budgets, not geographic simplification. Touch-only devices keep the
// same paths, buildings and collisions while preparing a smaller visible region.
export const DESKTOP_PROFILE=Object.freeze({
 mobile:false,pixelRatio:2,antialias:true,shadows:true,shadowMapSize:4096,
 reflections:true,maxFPS:60,foliageDetail:1,groundcoverStride:1,studentDetail:1,
 fog:Object.freeze({near:400,far:1700}),
 streaming:Object.freeze({radius:480,retireRadius:600,budgetMs:4})
});
export const PHONE_PROFILE=Object.freeze({
 mobile:true,pixelRatio:1,antialias:false,shadows:false,shadowMapSize:1024,
 reflections:false,maxFPS:30,foliageDetail:.5,groundcoverStride:3,studentDetail:.65,
 fog:Object.freeze({near:75,far:200}),
 streaming:Object.freeze({radius:220,retireRadius:320,budgetMs:2})
});
export function getDeviceProfile({coarsePointer=false,finePointer=false,width=0,height=0,forceMobile=false}={}){
 const shortSide=Math.min(Number(width)||Infinity,Number(height)||Infinity);
 // A narrow mouse window is still a desktop; touch-only tablets get the same
 // conservative budget, and compact hybrid devices keep usable touch controls.
 return forceMobile||(coarsePointer&&(!finePointer||shortSide<=600))?PHONE_PROFILE:DESKTOP_PROFILE;
}
export function fogDistances(profile=DESKTOP_PROFILE,{fog=false,wet=false}={}){
 const near=fog?40:wet?120:400,far=fog?350:wet?850:1700;
 return {near:Math.min(near,profile.fog.near),far:Math.min(far,profile.fog.far)};
}
