"use strict";
/* ---------- 案9 平年との比較：1991〜2020年の同じ時期の平均と比べる ---------- */
// 過去データは一度取れば変わらないので、地点ごとに「日ごとの平年値」だけを保存して使い回す
const NORM={key:"",data:null,busy:false};
const normKey=(lat,lon)=>`wx.norm.${(+lat).toFixed(1)},${(+lon).toFixed(1)}`;
const normDoy=ymd=>{const d=new Date(ymd+"T12:00:00"),s=new Date(d.getFullYear(),0,1,12);let n=Math.round((d-s)/86400000);
  const leap=new Date(d.getFullYear(),1,29).getDate()===29;if(!leap&&n>=59)n++;return n;}; // 0〜365（2月29日を365日の年にも置く）
// 30年分の日ごとの値から、前後7日を含めた平均を出す
function normCompute(j){
  const t=j.daily.time,mx=j.daily.temperature_2m_max,mn=j.daily.temperature_2m_min,pr=j.daily.precipitation_sum;
  const acc=Array.from({length:366},()=>[0,0,0,0,0,0]);
  t.forEach((d,i)=>{const n=normDoy(d);for(let k=-7;k<=7;k++){const a=acc[(n+k+366)%366];
    if(mx[i]!=null){a[0]+=mx[i];a[1]++;} if(mn[i]!=null){a[2]+=mn[i];a[3]++;} if(pr[i]!=null){a[4]+=pr[i];a[5]++;}}});
  const r1=v=>Math.round(v*10)/10;
  return {v:1,max:acc.map(a=>a[1]?r1(a[0]/a[1]):null),min:acc.map(a=>a[3]?r1(a[2]/a[3]):null),rain:acc.map(a=>a[5]?r1(a[4]/a[5]):null)};
}
async function normLoad(lat,lon){
  const k=normKey(lat,lon);if(NORM.key===k&&NORM.data)return NORM.data;
  const saved=store.get(k,null);if(saved&&saved.v===1){NORM.key=k;NORM.data=saved;return saved;}
  if(NORM.busy)return null;NORM.busy=true;
  try{let data;
    if(MOCK){data=await getJSON(`fixtures/${MOCK}-norm.json`);}
    else{const u=new URL("https://archive-api.open-meteo.com/v1/archive");
      Object.entries({latitude:lat,longitude:lon,start_date:"1991-01-01",end_date:"2020-12-31",timezone:"auto",daily:"temperature_2m_max,temperature_2m_min,precipitation_sum"}).forEach(([a,b])=>u.searchParams.set(a,b));
      data=normCompute(await getJSON(u,{timeout:30000}));}
    store.set(k,data);NORM.key=k;NORM.data=data;return data;
  }catch(e){return null}finally{NORM.busy=false}
}
function normFor(ymd){const n=NORM.data;if(!n)return null;const i=normDoy(ymd);return {max:n.max[i],min:n.min[i],rain:n.rain[i]};}
const normSign=v=>`${v>=0?"+":"−"}${Math.abs(v).toFixed(1)}`;
// 今日の最高・最低が平年とどれだけ違うか（1行）
function normText(main){
  if(!main||!NORM.data||NORM.key!==normKey(main.latitude,main.longitude))return "";
  const d=main.daily,n=normFor(d.time[0]);if(!n||n.max==null||d.temperature_2m_max[0]==null)return "";
  const dx=d.temperature_2m_max[0]-n.max,word=Math.abs(dx)<1?"平年並み":dx>0?`平年より${Math.abs(dx).toFixed(0)}℃高い`:`平年より${Math.abs(dx).toFixed(0)}℃低い`;
  return `今日の最高気温は${word}（平年 ${n.max.toFixed(0)}℃）`;
}
// 今日・明日のカードに「平年比」の行を足す。取れないときは何も足さない
function renderNormals(main){
  if(!main||main.latitude==null)return;
  const paint=()=>{if(!NORM.data||NORM.key!==normKey(main.latitude,main.longitude))return;
    const d=main.daily;document.querySelectorAll("#twoDays .day").forEach((card,i)=>{const n=normFor(d.time[i]);const dl=card.querySelector("dl");
      if(!n||!dl||n.max==null||card.querySelector(".norm"))return;
      const hx=d.temperature_2m_max[i]-n.max,lx=d.temperature_2m_min[i]-n.min;
      dl.insertAdjacentHTML("beforeend",`<dt class="norm">平年比</dt><dd class="norm num">最高 <b class="${hx>=0?"h":"l"}">${normSign(hx)}℃</b>・最低 <b class="${lx>=0?"h":"l"}">${normSign(lx)}℃</b><span class="sub">（平年 ${n.max.toFixed(0)}°/${n.min.toFixed(0)}°）</span></dd>`);});
    const nt=normText(main);if($("hutDays")&&nt&&!$("hutDays").textContent.includes("平年"))$("hutDays").insertAdjacentHTML("beforeend",`<br>${esc(nt)}`);};
  if(NORM.data&&NORM.key===normKey(main.latitude,main.longitude))paint();
  else normLoad(main.latitude,main.longitude).then(paint);
}
EXTRA_HOOKS.push(renderNormals);
