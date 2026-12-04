import {DESKTOP_PROFILE,fogDistances} from './device-profile.js';
import * as THREE from 'three';
import {Sky} from 'three/addons/objects/Sky.js';
// Original procedural cloud sky. Two altitude bands share one bounded shader;
// no downloaded panorama, weather service, raymarcher or reflection recapture.
export function createCloudSky({compact=false}={}){
 const uniforms={time:{value:0},coverage:{value:.47},softness:{value:.16},detail:{value:1},brightness:{value:1},cloudAmount:{value:.35},wind:{value:new THREE.Vector2(1,.3)}};
 const material=new THREE.ShaderMaterial({uniforms,side:THREE.BackSide,transparent:true,depthWrite:false,depthTest:true,fog:false,
  vertexShader:`varying vec3 vDirection;
   void main(){vDirection=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;gl_Position.z=gl_Position.w*.99998;}`,
  fragmentShader:`precision highp float;
   varying vec3 vDirection;uniform float time;uniform float coverage;uniform float softness;uniform float detail;uniform float brightness;uniform float cloudAmount;uniform vec2 wind;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}
   float fbm(vec2 p){float v=0.,a=.55;for(int i=0;i<${compact?2:4};i++){v+=a*noise(p);p=mat2(.8,.6,-.6,.8)*p*2.03+13.7;a*=.48;}return v;}
   void main(){
    vec3 ray=normalize(vDirection);if(ray.y<.018)discard;
    // Angular projection gives broad overhead forms and compressed distant banks.
    vec2 p=ray.xz/(ray.y+.22)*2.5-wind*time*.007;
    float shape=fbm(p),billow=noise(p*3.6+vec2(5.,2.));
    float density=smoothstep(coverage-softness,coverage+softness,shape+billow*.09);
    float lightSide=${compact?'noise(p+vec2(-.16,.08))':'fbm(p+vec2(-.16,.08))'};
    float silver=smoothstep(.02,.14,shape-lightSide);
    float core=smoothstep(.25,.85,density);
    vec3 shadow=vec3(.46,.59,.69),sunlit=vec3(1.,.975,.89);
    vec3 color=mix(sunlit,shadow,core*.45);color+=silver*vec3(.11,.095,.055);
    float cirrus=${compact?'0.':'smoothstep(.61,.8,fbm(p*vec2(.5,3.8)+vec2(30.,time*.001)))*.15*detail'};
    float horizon=smoothstep(.018,.15,ray.y);
    float alpha=clamp(density*.88+cirrus,0.,.94)*horizon*smoothstep(0.,.16,cloudAmount);
    gl_FragColor=vec4(color*brightness,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 const mesh=new THREE.Mesh(new THREE.SphereGeometry(1000,40,20),material);mesh.frustumCulled=false;mesh.renderOrder=-1;
 return {mesh,uniforms,update(dt,camera,low=false){uniforms.time.value+=Math.max(0,Math.min(dt,.1));uniforms.detail.value=low?0:1;mesh.position.copy(camera.position);}};
}
export function createPrecipitation({count=1800}={}){
 count=Math.max(0,Math.min(1800,Math.floor(count)));
 const positions=new Float32Array(count*3);let seed=717;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<count;i++){positions[i*3]=(random()-.5)*46;positions[i*3+1]=random()*27;positions[i*3+2]=(random()-.5)*46;}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
 const uniforms={time:{value:0},snow:{value:0},opacity:{value:0},wind:{value:new THREE.Vector2()}};
 const material=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
  vertexShader:`uniform float time;uniform float snow;uniform vec2 wind;varying float distanceFade;
   void main(){vec3 p=position;float speed=mix(18.,1.4,snow);p.y=mod(p.y-time*speed,27.)-4.;
    p.x=mod(p.x+wind.x*time*.3+23.,46.)-23.;p.z=mod(p.z+wind.y*time*.3+23.,46.)-23.;
    p.x+=sin(time+p.z)*snow*.45;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(mix(100.,44.,snow)/max(1.,-mv.z),2.,mix(22.,7.,snow));distanceFade=clamp(1.-length(p.xz)/25.,0.,1.);}`,
  fragmentShader:`uniform float opacity;uniform float snow;varying float distanceFade;
   void main(){vec2 p=gl_PointCoord-.5;float shape=mix((1.-smoothstep(.035,.09,abs(p.x)))*(1.-smoothstep(.3,.5,abs(p.y))),1.-smoothstep(.13,.48,length(p)),snow);
    gl_FragColor=vec4(mix(vec3(.76,.84,.87),vec3(.94,.96,1.),snow),shape*opacity*distanceFade);}`});
 const mesh=new THREE.Points(geometry,material);mesh.frustumCulled=false;mesh.visible=false;
 return {mesh,uniforms,update(dt,camera,low){uniforms.time.value+=Math.min(dt,.1);mesh.position.copy(camera.position);geometry.setDrawRange(0,low?Math.min(600,count):count);}};
}
// Artistic lighting is distinct from observation data. Clouds still control
// cover, wind and precipitation; wet/overcast states soften the warm direct sun.
export function weatherLightProfile(w){
 const day=w.isDay!==false,cover=Math.max(0,Math.min(1,w.cloudCover??.35)),wet=['rain','snow','storm'].includes(w.condition),fog=w.condition==='fog';
 const sunIntensity=day?(wet?Math.min(.85,3.25-cover*2.7):fog?.65:3.25-cover*2.7):.24;
 return {day,cover,wet,fog,sunIntensity,sunColor:day?(wet||fog?'#e2e7de':'#ffdcaa'):'#a6bddf',
  fillIntensity:day?.54+cover*.18:.38,fillColor:day?'#b9d5ed':'#778dab',groundColor:day?'#a08a68':'#6b736d',
  skyBrightness:day?1-cover*.3:.018,cloudBrightness:day?1-cover*.14:.12,environmentIntensity:day?.19:.055};
}

export function atmosphere(scene,renderer,{profile=DESKTOP_PROFILE}={}){
 const sky=new Sky();sky.scale.setScalar(3000);scene.add(sky);const clouds=createCloudSky({compact:profile.mobile});scene.add(clouds.mesh);
 const skyBrightness={value:1},skyCloudCover={value:.35};sky.material.uniforms.weatherBrightness=skyBrightness;sky.material.uniforms.weatherCloudCover=skyCloudCover;
 // A small illustrated color treatment supplies a clearer blue sky and warm
 // cloud contrast without replacing the weather-driven day/overcast/night state.
 sky.material.fragmentShader='uniform float weatherBrightness;\nuniform float weatherCloudCover;\n'+sky.material.fragmentShader.replace('gl_FragColor = vec4( retColor, 1.0 );',`
  float skyHeight=pow(clamp(direction.y,0.,1.),.45);
  vec3 paintedSky=mix(vec3(.48,.72,.81),vec3(.08,.36,.57),skyHeight);
  float gray=dot(paintedSky,vec3(.2126,.7152,.0722));
  paintedSky=mix(paintedSky,vec3(gray),weatherCloudCover*.65);
  retColor=mix(retColor*vec3(.82,.96,1.13),paintedSky,.24);
  gl_FragColor = vec4(retColor * weatherBrightness, 1.0);`);
 const uniforms=sky.material.uniforms;uniforms.turbidity.value=2.7;uniforms.rayleigh.value=1.65;uniforms.mieCoefficient.value=.004;uniforms.mieDirectionalG.value=.8;
 const direction=new THREE.Vector3(-130,130,-65).normalize();uniforms.sunPosition.value.copy(direction);
 // Capture the same sky for physically coherent glazing reflections and indirect light.
 if(profile.reflections){const envScene=new THREE.Scene(),envSky=sky.clone();envScene.add(envSky);const pmrem=new THREE.PMREMGenerator(renderer);const env=pmrem.fromScene(envScene,.04,.1,3000);scene.environment=env.texture;scene.environmentIntensity=.17;pmrem.dispose();}
 const sun=new THREE.DirectionalLight('#ffe0b2',2.8);sun.position.copy(direction.multiplyScalar(220));sun.castShadow=profile.shadows;sun.shadow.mapSize.set(profile.shadowMapSize,profile.shadowMapSize);Object.assign(sun.shadow.camera,{left:-190,right:190,top:190,bottom:-190,near:1,far:500});sun.shadow.normalBias=.06;sun.shadow.bias=-.00005;scene.add(sun);scene.add(sun.target);
 const ambient=new THREE.HemisphereLight('#c9dfec','#8d8065',.48);scene.add(ambient);scene.fog=new THREE.Fog('#d8dfd5',profile.fog.near,profile.fog.far);
 const precipitation=createPrecipitation({count:profile.mobile?400:1800});scene.add(precipitation.mesh);
 return {sun,clouds,precipitation,
  setWeather(w){
   const lightProfile=weatherLightProfile(w),{day,cover,wet,fog}=lightProfile;
   clouds.uniforms.cloudAmount.value=cover;clouds.uniforms.coverage.value=.72-cover*.48;clouds.uniforms.softness.value=.065+cover*.045;
   clouds.uniforms.brightness.value=lightProfile.cloudBrightness;
   const angle=(w.windDirectionDeg??270)*Math.PI/180,speed=Math.min(3,.25+(w.windSpeedKmh??6)/15);
   clouds.uniforms.wind.value.set(-Math.sin(angle)*speed,Math.cos(angle)*speed);precipitation.uniforms.wind.value.copy(clouds.uniforms.wind.value);
   skyBrightness.value=lightProfile.skyBrightness;skyCloudCover.value=cover;sun.intensity=lightProfile.sunIntensity;sun.color.set(lightProfile.sunColor);ambient.intensity=lightProfile.fillIntensity;
   ambient.color.set(lightProfile.fillColor);ambient.groundColor.set(lightProfile.groundColor);scene.environmentIntensity=lightProfile.environmentIntensity;
   scene.fog.color.set(day?(fog?'#c1ccca':wet?'#bac8cb':'#d8dfd5'):'#26394e');const distances=fogDistances(profile,{fog,wet});scene.fog.near=distances.near;scene.fog.far=distances.far;
   precipitation.mesh.visible=wet;precipitation.uniforms.snow.value=w.condition==='snow'?1:0;
   precipitation.uniforms.opacity.value=wet?Math.min(.65,.22+(w.precipitationMm??.2)*.09):0;
  },
  update(dt,camera,low){clouds.update(dt,camera,low);precipitation.update(dt,camera,low);sky.position.copy(camera.position);}
 };
}
