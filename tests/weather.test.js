import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeWeather,fetchCampusWeather,weatherIsFresh,WEATHER_URL,REFRESH_MS,MAX_AGE_MS,FALLBACK_WEATHER} from '../src/weather.js';
const NOW=Date.UTC(2026,11,1,16,0);
function sample(overrides={}){return {current_units:{time:'unixtime',temperature_2m:'°C',relative_humidity_2m:'%',is_day:'',precipitation:'mm',rain:'mm',snowfall:'cm',weather_code:'wmo code',cloud_cover:'%',wind_speed_10m:'km/h',wind_direction_10m:'°'},current:{time:NOW/1000-600,temperature_2m:7.4,relative_humidity_2m:67,is_day:1,precipitation:0,rain:0,snowfall:0,weather_code:2,cloud_cover:64,wind_speed_10m:14,wind_direction_10m:240,...overrides}};}
const response=body=>({ok:true,json:async()=>body});
test('normalization preserves units, epoch freshness and weather severity',()=>{
 const w=normalizeWeather(sample(),NOW);assert.equal(w.observedAtMs,NOW-600000);assert.equal(w.cloudCover,.64);assert.equal(w.temperatureC,7.4);assert.equal(w.windSpeedKmh,14);assert.equal(w.condition,'cloudy');assert.equal(w.status,'current');
 for(const [code,condition]of [[0,'clear'],[3,'cloudy'],[45,'fog'],[56,'rain'],[65,'rain'],[75,'snow'],[85,'snow'],[95,'storm'],[99,'storm']])assert.equal(normalizeWeather(sample({weather_code:code,cloud_cover:5}),NOW).condition,condition);
 assert.equal(normalizeWeather(sample({weather_code:0,snowfall:.2}),NOW).condition,'snow');
 assert.equal(normalizeWeather(sample({weather_code:0,rain:.2}),NOW).condition,'rain');
 assert.equal(normalizeWeather(sample({is_day:0,wind_direction_10m:360}),NOW).isDay,false);
 assert.equal(normalizeWeather(sample({wind_direction_10m:360}),NOW).windDirectionDeg,0);
});
test('malformed, wrong-unit, outdated and future records cannot become current',()=>{
 for(const data of [null,{},[],sample({temperature_2m:null}),sample({wind_speed_10m:NaN}),sample({cloud_cover:101}),sample({weather_code:9}),sample({is_day:.5}),sample({time:String(NOW/1000)}),sample({time:(NOW-MAX_AGE_MS-1000)/1000}),sample({time:NOW/1000+901})])assert.throws(()=>normalizeWeather(data,NOW));
 const units=sample();units.current_units.wind_speed_10m='mph';assert.throws(()=>normalizeWeather(units,NOW),/invalid-unit/);
 assert.doesNotThrow(()=>normalizeWeather(sample({time:(NOW-MAX_AGE_MS)/1000}),NOW));
 assert.doesNotThrow(()=>normalizeWeather(sample({time:NOW/1000+900}),NOW));
});
test('failed refresh explicitly labels a still-valid cache then discards it when stale',async()=>{
 const cache={value:null};let clock=NOW;const options={cache,now:()=>clock};
 const first=await fetchCampusWeather({...options,fetchImpl:async(url,init)=>{assert.equal(url,WEATHER_URL);assert.equal(init.credentials,'omit');return response(sample());}});assert.equal(first.status,'current');
 clock+=REFRESH_MS;const cached=await fetchCampusWeather({...options,fetchImpl:async()=>{throw Error('offline');}});assert.equal(cached.status,'cached');assert.equal(cached.reason,'network');assert.equal(cached.observedAtMs,first.observedAtMs);assert.equal(cached.fetchedAtMs,first.fetchedAtMs);
 clock+=MAX_AGE_MS;const expired=await fetchCampusWeather({...options,fetchImpl:async()=>response(sample())});assert.equal(expired.status,'fallback');assert.equal(expired.reason,'outdated');assert.equal(expired.temperatureC,null);assert.equal(expired.observedAtMs,null);
 assert.equal(FALLBACK_WEATHER.temperatureC,null,'styled fallback must not invent an observed temperature');
});
test('eight-second timeout covers unresponsive fetch and JSON parsing, with abort cleanup',async()=>{
 for(const fetchImpl of [async()=>new Promise(()=>{}),async()=>({ok:true,json:()=>new Promise(()=>{})})]){
  let expire,cleared=false,seenSignal;
  const promise=fetchCampusWeather({cache:{value:null},now:()=>NOW,fetchImpl:(url,init)=>{seenSignal=init.signal;return fetchImpl();},setTimer:(fn,delay)=>{assert.equal(delay,8000);expire=fn;return 42;},clearTimer:id=>{assert.equal(id,42);cleared=true;}});
  expire();const result=await promise;assert.equal(result.status,'fallback');assert.equal(result.reason,'timeout');assert.equal(seenSignal.aborted,true);assert.equal(cleared,true);
 }
});
test('caller abort and non-OK responses return explicit fallback without stale success',async()=>{
 const controller=new AbortController();controller.abort();let fetched=false;
 const aborted=await fetchCampusWeather({signal:controller.signal,cache:{value:null},now:()=>NOW,fetchImpl:async()=>{fetched=true;}});assert.equal(fetched,false);assert.equal(aborted.reason,'aborted');
 const error=await fetchCampusWeather({cache:{value:null},now:()=>NOW,fetchImpl:async()=>({ok:false,status:503})});assert.equal(error.reason,'http-503');assert.equal(error.status,'fallback');
 const url=new URL(WEATHER_URL);assert.equal(url.searchParams.get('latitude'),'40.4997');assert.equal(url.searchParams.get('longitude'),'-74.4477');assert.equal(url.searchParams.get('timeformat'),'unixtime');assert.equal(REFRESH_MS,900000);
});

test('display freshness expires independently of network polling and cache status',()=>{
 const w=normalizeWeather(sample({time:NOW/1000-89*60}),NOW);
 for(const status of ['current','cached']){assert.equal(weatherIsFresh({...w,status},NOW),true);assert.equal(weatherIsFresh({...w,status},NOW+2*60*1000),false);}
 assert.equal(weatherIsFresh(FALLBACK_WEATHER,NOW),false);assert.equal(weatherIsFresh(undefined,NOW),false);
});
