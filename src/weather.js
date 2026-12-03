// Current model-derived weather for a fixed campus location; no device location
// permission, account or API key. Open-Meteo data: CC BY 4.0.
// https://open-meteo.com/en/docs — this is not a live campus weather station.
const FIELDS=['temperature_2m','relative_humidity_2m','is_day','precipitation','rain','snowfall','weather_code','cloud_cover','wind_speed_10m','wind_direction_10m'];
export const WEATHER_URL='https://api.open-meteo.com/v1/forecast?latitude=40.4997&longitude=-74.4477&current='+FIELDS.join(',')+'&temperature_unit=celsius&wind_speed_unit=kmh&precipitation_unit=mm&timeformat=unixtime&timezone=GMT&forecast_days=1';
export const REFRESH_MS=15*60*1000;
export const TIMEOUT_MS=8000;
export const MAX_AGE_MS=90*60*1000;
const FUTURE_TOLERANCE_MS=15*60*1000;
export const FALLBACK_WEATHER=Object.freeze({status:'fallback',condition:'clear',observedAtMs:null,fetchedAtMs:null,temperatureC:null,humidity:null,isDay:true,precipitationMm:0,rainMm:0,snowfallCm:0,code:null,cloudCover:.3,windSpeedKmh:5,windDirectionDeg:220,reason:'not-loaded'});
const CODES=new Set([0,1,2,3,45,48,51,53,55,56,57,61,63,65,66,67,71,73,75,77,80,81,82,85,86,95,96,99]);
const UNITS={time:'unixtime',temperature_2m:'°C',relative_humidity_2m:'%',is_day:'',precipitation:'mm',rain:'mm',snowfall:'cm',weather_code:'wmo code',cloud_cover:'%',wind_speed_10m:'km/h',wind_direction_10m:'°'};
class WeatherError extends Error{constructor(code){super(code);this.code=code;}}
function number(value,min,max,name){if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)throw new WeatherError('invalid-'+name);return value;}
function fresh(time,now){return Number.isFinite(time)&&Number.isFinite(now)&&now-time<=MAX_AGE_MS&&time-now<=FUTURE_TOLERANCE_MS;}
export function weatherIsFresh(weather,nowMs=Date.now()){return weather?.status!=='fallback'&&fresh(weather?.observedAtMs,nowMs);}
export function normalizeWeather(payload,nowMs=Date.now()){
 if(!payload||typeof payload!=='object'||Array.isArray(payload)||!payload.current||!payload.current_units||!Number.isFinite(nowMs))throw new WeatherError('invalid-response');
 const c=payload.current,units=payload.current_units;
 for(const [key,unit]of Object.entries(UNITS))if(units[key]!==unit)throw new WeatherError('invalid-unit-'+key);
 const timestamp=number(c.time,1,Number.MAX_SAFE_INTEGER/1000,'time');
 if(!Number.isInteger(timestamp))throw new WeatherError('invalid-time');
 const observedAtMs=timestamp*1000;
 if(nowMs-observedAtMs>MAX_AGE_MS)throw new WeatherError('outdated');
 if(observedAtMs-nowMs>FUTURE_TOLERANCE_MS)throw new WeatherError('future');
 const temperatureC=number(c.temperature_2m,-90,65,'temperature'),humidity=number(c.relative_humidity_2m,0,100,'humidity');
 const isDay=number(c.is_day,0,1,'day');if(!Number.isInteger(isDay))throw new WeatherError('invalid-day');
 const precipitationMm=number(c.precipitation,0,500,'precipitation'),rainMm=number(c.rain,0,500,'rain'),snowfallCm=number(c.snowfall,0,500,'snowfall');
 const code=number(c.weather_code,0,99,'code');if(!CODES.has(code))throw new WeatherError('invalid-code');
 const cloudCover=number(c.cloud_cover,0,100,'cloud-cover')/100,windSpeedKmh=number(c.wind_speed_10m,0,400,'wind-speed'),windDirectionDeg=number(c.wind_direction_10m,0,360,'wind-direction')%360;
 let condition='clear';
 if([95,96,99].includes(code))condition='storm';
 else if([71,73,75,77,85,86].includes(code)||snowfallCm>.01)condition='snow';
 else if([51,53,55,56,57,61,63,65,66,67,80,81,82].includes(code)||rainMm>.01||precipitationMm>.01)condition='rain';
 else if([45,48].includes(code))condition='fog';
 else if(code>=2||cloudCover>=.45)condition='cloudy';
 return Object.freeze({status:'current',condition,observedAtMs,fetchedAtMs:nowMs,temperatureC,humidity,isDay:!!isDay,precipitationMm,rainMm,snowfallCm,code,cloudCover,windSpeedKmh,windDirectionDeg,reason:null});
}

// In-memory cache only. Callers may inject an isolated {value:null} cache for
// tests; no persisted object is ever trusted as validated weather. Failed refresh
// rechecks the observation's age rather than indefinitely extending its life.
const sharedCache={value:null};
export async function fetchCampusWeather({fetchImpl=globalThis.fetch,now=Date.now,signal,cache=sharedCache,timeoutMs=TIMEOUT_MS,setTimer=setTimeout,clearTimer=clearTimeout}={}){
 const controller=new AbortController();let timer,interrupt,reason;
 const failure=code=>{const at=now();return cache.value&&fresh(cache.value.observedAtMs,at)?Object.freeze({...cache.value,status:'cached',reason:code,attemptedAtMs:at}):Object.freeze({...FALLBACK_WEATHER,reason:code,attemptedAtMs:at});};
 if(signal?.aborted)return failure('aborted');
 const abort=()=>{reason='aborted';controller.abort(signal?.reason);interrupt?.(new WeatherError(reason));};
 try{
  const interrupted=new Promise((_,reject)=>{interrupt=reject;timer=setTimer(()=>{reason='timeout';controller.abort();reject(new WeatherError(reason));},timeoutMs);});
  signal?.addEventListener('abort',abort,{once:true});
  const request=(async()=>{
   if(typeof fetchImpl!=='function')throw new WeatherError('unavailable');
   const response=await fetchImpl(WEATHER_URL,{signal:controller.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
   if(!response?.ok)throw new WeatherError('http-'+(response?.status||'error'));
   const payload=await response.json();return normalizeWeather(payload,now());
  })();
  const weather=await Promise.race([request,interrupted]);
  if(cache.value&&fresh(cache.value.observedAtMs,now())&&cache.value.observedAtMs>weather.observedAtMs)return failure('older-response');
  cache.value=weather;return weather;
 }catch(error){return failure(reason||error?.code||'network');}
 finally{clearTimer(timer);signal?.removeEventListener('abort',abort);}
}
