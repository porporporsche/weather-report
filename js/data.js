"use strict";
async function getJSON(url,{timeout=15000}={}){
  const ac=new AbortController(); const tm=setTimeout(()=>ac.abort(),timeout);
  try{const r=await fetch(url,{signal:ac.signal});if(!r.ok){const e=new Error("HTTP "+r.status);e.status=r.status;throw e;}return await r.json();}
  catch(e){if(e.name==="AbortError"){const t=new Error("タイムアウト");t.net=true;throw t;} if(e instanceof TypeError)e.net=true; throw e;}
  finally{clearTimeout(tm)}
}
// 通信エラー（スリープ復帰直後など）は間隔をあけて最大3回まで再試行
async function getJSONRetry(url,tries=3){
  let last;
  for(let k=0;k<tries;k++){
    if(k) await new Promise(r=>setTimeout(r,k===1?1500:4000));
    try{return await getJSON(url)}catch(e){last=e; if(!e.net&&!(e.status>=500||e.status===429)) break;}
  }
  throw last;
}
function fetchMain(lat,lon){
  if(MOCK)return getJSON(`fixtures/${MOCK}-main.json`);
  const u=new URL("https://api.open-meteo.com/v1/forecast");
  Object.entries({latitude:lat,longitude:lon,timezone:"auto",forecast_days:8,wind_speed_unit:"ms",
    current:"temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,weather_code,pressure_msl,wind_speed_10m,wind_direction_10m,precipitation,is_day",
    hourly:"temperature_2m,dew_point_2m,precipitation_probability,precipitation,weather_code,pressure_msl,is_day,wind_speed_10m,wind_direction_10m,relative_humidity_2m,apparent_temperature,cloud_cover,uv_index,wind_gusts_10m",
    minutely_15:"precipitation",forecast_minutely_15:8,
    daily:"weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,wind_direction_10m_dominant,uv_index_max,sunshine_duration,sunrise,sunset,wind_gusts_10m_max"
  }).forEach(([k,v])=>u.searchParams.set(k,v));
  return getJSONRetry(u);
}
function fetchModels(lat,lon){
  if(MOCK)return getJSON(`fixtures/${MOCK}-models.json`);
  const u=new URL("https://api.open-meteo.com/v1/forecast");
  Object.entries({latitude:lat,longitude:lon,timezone:"auto",forecast_days:8,models:MODELS.map(m=>m[0]).join(","),
    hourly:"pressure_msl,temperature_2m,precipitation",daily:"weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum"
  }).forEach(([k,v])=>u.searchParams.set(k,v));
  return getJSON(u);
}
// 大気の質（PM2.5）。取れなくても他の表示には影響させない
function fetchAir(lat,lon){
  if(MOCK)return getJSON(`fixtures/${MOCK}-air.json`).catch(()=>null);
  const u=new URL("https://air-quality-api.open-meteo.com/v1/air-quality");
  Object.entries({latitude:lat,longitude:lon,timezone:"auto",forecast_days:3,hourly:"pm2_5"}).forEach(([k,v])=>u.searchParams.set(k,v));
  return getJSON(u);
}
async function reverseName(lat,lon){
  if(MOCK)return `試し用：${MOCK}`;
  try{const j=await getJSON(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=ja`);
    const n=[j.principalSubdivision,j.city||j.locality].filter(Boolean);
    const uniq=n.filter((x,i)=>n.indexOf(x)===i);
    return uniq.join(" ")||null;}catch(e){return null}
}
function getGPS(){
  if(MOCK)return Promise.resolve({lat:DEFAULT_HOME.lat,lon:DEFAULT_HOME.lon});
  return new Promise((res,rej)=>{
    if(!("geolocation" in navigator))return rej({code:"unsupported"});
    navigator.geolocation.getCurrentPosition(p=>res({lat:+p.coords.latitude.toFixed(3),lon:+p.coords.longitude.toFixed(3)}),e=>rej(e),{enableHighAccuracy:false,timeout:8000,maximumAge:900000});
  });
}

/* ---------- pressure analysis ---------- */
function dayIndexes(times){const m={};times.forEach((t,i)=>{const d=t.slice(0,10);(m[d]=m[d]||[]).push(i)});return m;}
function dayPressure(times,p){
  const out={};const byDay=dayIndexes(times);
  for(const [d,idx] of Object.entries(byDay)){
    const vals=idx.map(i=>p[i]).filter(v=>v!=null);
    let drop=0;
    idx.forEach(i=>{for(let k=1;k<=6;k++){const j=i-k;if(j<0||p[j]==null||p[i]==null)continue;drop=Math.max(drop,p[j]-p[i]);}});
    out[d]={min:vals.length?Math.min(...vals):null,max:vals.length?Math.max(...vals):null,drop,level:drop>=6?"大":drop>=3?"中":"小",
      trend:(p[idx[idx.length-1]]??0)-(p[idx[0]]??0)};
  }
  return out;
}

/* ---------- render ---------- */
