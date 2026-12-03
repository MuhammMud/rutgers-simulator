// Synthetic weather for reproducible art/performance evidence, never a claim
// about current New Brunswick conditions. Production uses the real API unless
// the production test explicitly opts in with MOCK_WEATHER=1.
export const MOCK_WEATHER_LABEL='Synthetic Open-Meteo-shaped sunny daytime fixture (35% cloud); not actual current weather.';
export const WEATHER_ROUTE='**/api.open-meteo.com/v1/forecast**';
export function weatherFixture(overrides={}){
 const {httpStatus=200,ageMinutes=0,units={},...current}=overrides;
 return {latitude:40.4997,longitude:-74.4477,utc_offset_seconds:0,timezone:'GMT',
  current_units:{time:'unixtime',interval:'seconds',temperature_2m:'°C',relative_humidity_2m:'%',is_day:'',precipitation:'mm',rain:'mm',snowfall:'cm',weather_code:'wmo code',cloud_cover:'%',wind_speed_10m:'km/h',wind_direction_10m:'°',...units},
  current:{time:Math.floor(Date.now()/1000)-ageMinutes*60,interval:900,temperature_2m:18,relative_humidity_2m:55,is_day:1,precipitation:0,rain:0,snowfall:0,weather_code:0,cloud_cover:35,wind_speed_10m:8,wind_direction_10m:235,...current}};
}
export async function mockWeather(page,overrides={}){
 await page.unroute(WEATHER_ROUTE);
 await page.route(WEATHER_ROUTE,route=>route.fulfill({status:overrides.httpStatus||200,contentType:'application/json',headers:{'access-control-allow-origin':'*','cache-control':'no-store'},body:JSON.stringify(weatherFixture(overrides))}));
 return {mode:'synthetic fixture',description:MOCK_WEATHER_LABEL,overrides};
}
