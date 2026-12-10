"use strict";
/* ---------- 案3 生活の指数 ---------- */
// 評価は1（良い・緑）〜5（悪い・赤）。mode: always=常に / auto=時期や条件が合うときだけ / off=出さない
const IDX_DEF=[["umb","傘","always"],["wear","服装","always"],["wash","洗濯","always"],["head","頭痛","always"],
  ["uv","紫外線","auto"],["heat","熱中症","auto"],["star","星空","auto"],["air","大気の質","auto"]];
const IDX_COLOR=["var(--r4)","var(--r3)","var(--r2)","var(--r1)","var(--hi)"];
const IDX_AIR={key:"",at:0,data:null};
function idxPrefs(){return Object.assign(Object.fromEntries(IDX_DEF.map(d=>[d[0],d[2]])),store.get("wx.idx",{}));}
const ixHH=(h,i)=>+h.time[i].slice(11,13);
// 指数を見る時間帯：今日の残り（7〜22時）。もう過ぎていれば明日の7〜22時
function idxWindow(main){
  const h=main.hourly,nk=main.current.time.slice(0,13);let ni=h.time.findIndex(t=>t.slice(0,13)===nk);if(ni<0)ni=0;
  const day=h.time[ni].slice(0,10),pick=(d,from)=>h.time.map((t,i)=>i).filter(i=>i>=from&&h.time[i].slice(0,10)===d&&ixHH(h,i)>=7&&ixHH(h,i)<=22);
  let idx=pick(day,ni),label="今日";
  if(!idx.length){const d2=h.time.find(t=>t.slice(0,10)>day);idx=d2?pick(d2.slice(0,10),0):[];label="明日";}
  return {ni,idx,label,day:idx.length?h.time[idx[0]].slice(0,10):day,nowH:+main.current.time.slice(11,13),month:+main.current.time.slice(5,7)};
}
const ixArr=(h,k,idx)=>idx.map(i=>h[k]?h[k][i]:null);
const ixMax=a=>{a=a.filter(v=>v!=null);return a.length?Math.max(...a):null;};
const ixAvg=a=>{a=a.filter(v=>v!=null);return a.length?a.reduce((x,y)=>x+y,0)/a.length:null;};
const ixPeak=(h,k,idx)=>{let b=null;idx.forEach(i=>{if(h[k]&&h[k][i]!=null&&(b==null||h[k][i]>h[k][b]))b=i});return b;};
const ixRows=(h,idx,f)=>idx.map(i=>[`${ixHH(h,i)}時`,f(i)]);
// 暑さ指数（WBGT）の簡易推定：気温と湿度から（日本生気象学会の室内向けの式。日なたではこれより高くなる）
const wbgt=(t,rh)=>t==null||rh==null?null:0.725*t+0.0368*rh+0.00364*t*rh-3.246;
function moonLight(ymd){const d=new Date(ymd+"T21:00:00");const ph=(((d/86400000+2440587.5-2451550.1)/29.530588853)%1+1)%1;return (1-Math.cos(2*Math.PI*ph))/2;}

const IDX_FN={
  umb(m,w){const h=m.hourly,idx=w.idx;const P=ixMax(ixArr(h,"precipitation_probability",idx))??0,M=ixMax(ixArr(h,"precipitation",idx))??0;
    const f=idx.find(i=>(h.precipitation[i]??0)>=0.5||(h.precipitation_probability[i]??0)>=60);
    const lv=M>=1||P>=70?5:M>=0.3||P>=50?4:P>=30?3:P>=10?2:1;
    return {lv,word:["不要","ほぼ不要","折りたたみ","あると安心","必要"][lv-1],
      why:f!=null?`${ixHH(h,f)}時から雨（最大${M.toFixed(1)}mm/時）`:`降水確率 最大${P}%`,
      rows:ixRows(h,idx,i=>`☂${h.precipitation_probability[i]??"—"}%　${(h.precipitation[i]??0).toFixed(1)}mm`)};},
  wear(m,w){const h=m.hourly,a=ixArr(h,"apparent_temperature",w.idx).filter(v=>v!=null);if(!a.length)return null;
    const lo=Math.min(...a),hi=Math.max(...a),av=(lo+hi)/2;
    const word=av>=28?"半袖":av>=23?"半袖・薄手":av>=18?"長袖シャツ":av>=13?"薄手の上着":av>=8?"コート":av>=3?"厚手のコート":"ダウン・手袋";
    const lv=av>=18&&av<24?1:av>=13&&av<27?2:av>=8&&av<30?3:av>=3&&av<33?4:5;
    return {lv,word,why:`体感 ${R(lo)}〜${R(hi)}℃`,rows:ixRows(h,w.idx,i=>`体感 ${R(h.apparent_temperature[i])}℃　風 ${R(h.wind_speed_10m[i])}m/s`)};},
  wash(m,w){const h=m.hourly,d=m.daily;let idx=w.idx.filter(i=>ixHH(h,i)>=9&&ixHH(h,i)<=15);if(!idx.length)idx=w.idx;
    const di=d.time.indexOf(w.day),sun=di>=0&&d.sunshine_duration?(d.sunshine_duration[di]??0)/3600:null;
    const wet=idx.find(i=>(h.precipitation[i]??0)>=0.3||(h.precipitation_probability[i]??0)>=60);
    const rh=ixAvg(ixArr(h,"relative_humidity_2m",idx)),ws=ixAvg(ixArr(h,"wind_speed_10m",idx));
    const rows=ixRows(h,idx,i=>`湿度 ${R(h.relative_humidity_2m?.[i])}%　☂${h.precipitation_probability[i]??"—"}%`);
    if(wet!=null)return {lv:5,word:"部屋干し",why:`${ixHH(h,wet)}時ごろに雨の見込み`,rows};
    const pts=(sun>=6?2:sun>=3?1:0)+(rh!=null&&rh<45?2:rh!=null&&rh<60?1:0)+(ws!=null&&ws>=2&&ws<=7?1:0);
    const lv=pts>=4?1:pts===3?2:pts===2?3:4;
    return {lv,word:["よく乾く","乾く","やや乾きにくい","乾きにくい"][lv-1],why:`日照${sun!=null?sun.toFixed(1):"—"}時間・湿度${R(rh)}%`,rows};},
  head(m,w){const h=m.hourly,p=h.pressure_msl,ni=w.ni,end=Math.min(p.length-1,ni+24);let best={v:0,a:ni,b:ni};
    for(let i=ni+1;i<=end;i++)for(let k=1;k<=6;k++){const j=i-k;if(j<ni||p[i]==null||p[j]==null)continue;if(p[j]-p[i]>best.v)best={v:p[j]-p[i],a:j,b:i};}
    const v=best.v,lv=v>=6?5:v>=4?4:v>=3?3:v>=1.5?2:1;
    const rows=[];for(let i=ni;i<=end;i+=2)rows.push([`${ixHH(h,i)}時`,`${R(p[i])}hPa`]);
    return {lv,word:["安定","弱い","やや注意","注意","警戒"][lv-1],
      why:v>=1.5?`${ixHH(h,best.a)}〜${ixHH(h,best.b)}時に${v.toFixed(1)}hPa低下`:"24時間の気圧の下がり方は小さい",rows};},
  uv(m,w){const h=m.hourly;if(!h.uv_index)return null;const pk=ixPeak(h,"uv_index",w.idx);if(pk==null)return null;const u=h.uv_index[pk];
    const lv=u<3?1:u<6?2:u<8?3:u<11?4:5;
    return {lv,word:["弱い","中程度","強い","非常に強い","極端に強い"][lv-1],why:`最大UV ${u.toFixed(0)}（${ixHH(h,pk)}時ごろ）${u>=3?"・日焼け止めを":""}`,
      rows:ixRows(h,w.idx.filter(i=>ixHH(h,i)<=17),i=>`UV ${(h.uv_index[i]??0).toFixed(1)}`),auto:u>=3};},
  heat(m,w){const h=m.hourly;if(!h.relative_humidity_2m)return null;let b=null,bv=-99;
    w.idx.forEach(i=>{const v=wbgt(h.temperature_2m[i],h.relative_humidity_2m[i]);if(v!=null&&v>bv){bv=v;b=i}});if(b==null)return null;
    const lv=bv<21?1:bv<25?2:bv<28?3:bv<31?4:5,tmax=ixMax(ixArr(h,"temperature_2m",w.idx));
    return {lv,word:["ほぼ安全","注意","警戒","厳重警戒","危険"][lv-1],why:`暑さ指数 推定${bv.toFixed(0)}（${ixHH(h,b)}時ごろ）`,
      rows:ixRows(h,w.idx,i=>`推定 ${R(wbgt(h.temperature_2m[i],h.relative_humidity_2m[i]))}`),auto:(w.month>=5&&w.month<=9)||(tmax??0)>=25};},
  star(m,w){const h=m.hourly;if(!h.cloud_cover)return null;const day=w.nowH>=4?m.current.time.slice(0,10):w.day;
    const idx=h.time.map((t,i)=>i).filter(i=>h.time[i].slice(0,10)===day&&ixHH(h,i)>=19&&ixHH(h,i)<=23);if(!idx.length)return null;
    let best=idx[0];idx.forEach(i=>{if((h.cloud_cover[i]??101)<(h.cloud_cover[best]??101))best=i});
    const cc=ixAvg(ixArr(h,"cloud_cover",idx)),ml=moonLight(day);
    let lv=cc<20?1:cc<40?2:cc<60?3:cc<85?4:5;if(ml>0.7&&lv<=2)lv++;
    return {lv,word:["よく見える","見える","雲の切れ間","見えにくい","見えない"][lv-1],
      why:`${ixHH(h,best)}時ごろ雲量${R(h.cloud_cover[best])}%・月明かり${ml>0.7?"強い":ml>0.3?"ふつう":"少ない"}`,
      rows:ixRows(h,idx,i=>`雲量 ${R(h.cloud_cover[i])}%`),auto:w.nowH>=16||w.label==="明日"};},
  air(m,w){const a=IDX_AIR.data;if(!a||!a.hourly||!a.hourly.pm2_5)return null;const h=a.hourly;
    const want=new Set(w.idx.map(i=>m.hourly.time[i])),idx=h.time.map((t,i)=>i).filter(i=>want.has(h.time[i]));
    // 評価は時間帯の平均（国の環境基準は日平均35μg/m³）、理由には最大値も添える
    const pk=ixPeak(h,"pm2_5",idx);if(pk==null)return null;const v=h.pm2_5[pk],av=ixAvg(idx.map(i=>h.pm2_5[i]));
    const lv=av<12?1:av<25?2:av<35?3:av<70?4:5;
    return {lv,word:["きれい","ふつう","やや多い","多い","非常に多い"][lv-1],why:`PM2.5 平均${R(av)}・最大${R(v)}μg/m³（${+h.time[pk].slice(11,13)}時ごろ）${lv>=3?"・長時間の屋外運動は控えめに":""}`,
      rows:idx.map(i=>[`${+h.time[i].slice(11,13)}時`,`${R(h.pm2_5[i])}μg/m³`]),auto:av>=25||v>=50};},
};
function idxList(main){
  if(!main||!main.hourly)return {w:null,items:[]};
  const w=idxWindow(main),pf=idxPrefs(),items=[];
  if(!w.idx.length)return {w,items};
  IDX_DEF.forEach(([k,name])=>{if(pf[k]==="off")return;let r=null;try{r=IDX_FN[k](main,w)}catch(e){r=null}
    if(!r)return; if(pf[k]==="auto"&&r.auto===false)return; items.push({key:k,name,...r});});
  return {w,items};
}
function renderIdx(main){
  const el=$("idx");if(!el)return;IDX_LAST=main;
  const {w,items}=idxList(main);
  el.classList.toggle("idx-empty",!items.length);if(!items.length)return;
  $("idxTitle").textContent=`生活の指数 · ${w.label} ${w.label==="今日"&&w.nowH>7?w.nowH+"時":"7時"}〜22時`;
  $("idxGrid").innerHTML=items.map(x=>`<details class="ix" data-k="${x.key}"><summary>
    <span class="ix-name">${esc(x.name)}</span><span class="ix-dot" style="background:${IDX_COLOR[x.lv-1]}" aria-hidden="true"></span>
    <b class="ix-word">${esc(x.word)}</b><span class="ix-why">${esc(x.why)}</span></summary>
    <div class="ix-rows">${x.rows.map(r=>`<span>${esc(r[0])}</span><span class="num">${esc(r[1])}</span>`).join("")}</div></details>`).join("");
  const k=main.latitude!=null?main.latitude.toFixed(2)+","+main.longitude.toFixed(2):"";
  if(k&&(IDX_AIR.key!==k||Date.now()-IDX_AIR.at>1800000)){IDX_AIR.key=k;IDX_AIR.at=Date.now();IDX_AIR.data=null;
    fetchAir(main.latitude,main.longitude).then(a=>{if(IDX_AIR.key!==k)return;IDX_AIR.data=a;if(IDX_LAST)renderIdx(IDX_LAST)}).catch(()=>{});}
}
let IDX_LAST=null;
// 予報が描かれるたびに呼ぶ（app.js の render の直後）
function renderExtras(main){
  try{renderNowcast(main)}catch(e){console.warn(e)}
  try{renderIdx(main)}catch(e){console.warn(e)}
  EXTRA_HOOKS.forEach(f=>{try{f(main)}catch(e){console.warn(e)}});
}
// ほかの機能（登録地点・アラートなど）が、予報の描画のたびに呼んでほしい関数を登録する
const EXTRA_HOOKS=[];
