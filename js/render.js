"use strict";
function render(main,mods,place){
  const c=main.current,h=main.hourly,d=main.daily;
  const [phrase]=wmo(c.weather_code);
  $("nowTemp").innerHTML=`${R(c.temperature_2m)}<small>°</small>`;
  $("nowPhrase").innerHTML=`${icon(c.weather_code,26,!c.is_day)}${esc(phrase)}`;
  $("nowMeta").innerHTML=[`体感 ${R(c.apparent_temperature)}°`,`湿度 ${R(c.relative_humidity_2m)}%`,`露点 ${R(c.dew_point_2m)}°`,`風 ${dirJ(c.wind_direction_10m)} ${c.wind_speed_10m!=null?c.wind_speed_10m.toFixed(1):"—"}m/s`,c.precipitation?`降水 ${c.precipitation}mm`:""].filter(Boolean).map(s=>`<span>${s}</span>`).join("");

  // now index in hourly
  const nowKey=c.time.slice(0,13);
  let ni=h.time.findIndex(t=>t.slice(0,13)===nowKey); if(ni<0)ni=0;
  const p=h.pressure_msl, hp=Math.round(c.pressure_msl);
  const p3=p[ni+3]??null, pm3=p[ni-3]??null;
  const tr=p3!=null?p3-c.pressure_msl:0;
  const trend=tr<=-1?"down":tr>=1?"up":"flat";
  const dp=dayPressure(h.time,p);
  const today=d.time[0];
  $("baroVal").innerHTML=`${hp}<small>hPa</small>`;
  $("baroTime").textContent=`${c.time.slice(11,16)} 現在（現地時刻）`;
  $("baroChips").innerHTML=`<span class="chip ${trend}">${{down:"↘ 下降中",up:"↗ 上昇中",flat:"→ 横ばい"}[trend]}</span> <span class="chip ${dp[today].level}">今日の影響度 ${dp[today].level}</span>`;
  const next24=p.slice(ni,ni+25).filter(v=>v!=null);
  const mn=Math.min(...next24),mx=Math.max(...next24),mnI=ni+p.slice(ni,ni+25).indexOf(mn);
  $("baroNote").textContent=`3時間後 ${p3!=null?Math.round(p3):"—"}hPa（${tr>=0?"+":""}${tr.toFixed(1)}）・24時間の幅 ${Math.round(mn)}〜${Math.round(mx)}hPa、最低は${h.time[mnI].slice(11,13)}時ごろ`
    +(pm3!=null?` ・ 3時間前比 ${(c.pressure_msl-pm3>=0?"+":"")}${(c.pressure_msl-pm3).toFixed(1)}`:"");
  CH={times:h.time,h,mods,ni}; drawChart();

  // hours
  $("hours").innerHTML=h.time.slice(ni,ni+12).map((t,k)=>{const i=ni+k;return `<div class="hr"><span class="t">${k===0?"今":t.slice(11,13)+"時"}</span>${icon(h.weather_code[i],22,!h.is_day[i])}<span class="tp num">${R(h.temperature_2m[i])}°</span><span class="p num">${h.precipitation_probability[i]??"—"}%</span><span class="hp num">${R(p[i])}</span></div>`}).join("");
  rainNote(main);

  // per-model daily
  const md=(key,i)=>{const o={};MODELS.forEach(([m])=>{o[m]=mods.daily[`${key}_${m}`]?.[i]??null});return o;};
  const mp={};MODELS.forEach(([m])=>{const arr=mods.hourly[`pressure_msl_${m}`];if(arr)mp[m]=dayPressure(mods.hourly.time,arr)});
  const days=d.time.map((t,i)=>{
    const hiM=md("temperature_2m_max",i),loM=md("temperature_2m_min",i);
    const his=[d.temperature_2m_max[i],...Object.values(hiM)],los=[d.temperature_2m_min[i],...Object.values(loM)];
    const hv=his.filter(v=>v!=null);
    return {t,i,code:d.weather_code[i],hi:med(his),lo:med(los),pop:d.precipitation_probability_max[i],rain:d.precipitation_sum[i],
      wind:d.wind_speed_10m_max[i],wdir:d.wind_direction_10m_dominant[i],press:dp[t]||{},
      spread:hv.length?Math.max(...hv)-Math.min(...hv):0,
      rel:reliability(Object.values(hiM),Object.values(md("precipitation_sum",i))),
      models:MODELS.map(([m,label])=>({label,code:md("weather_code",i)[m],hi:hiM[m],lo:loM[m],rain:md("precipitation_sum",i)[m],pr:mp[m]&&mp[m][t]}))};
  });
  const wd=t=>"日月火水木金土"[new Date(t+"T12:00:00").getDay()];
  const md2=t=>`${+t.slice(5,7)}/${+t.slice(8,10)}`;
  $("twoDays").innerHTML=days.slice(0,2).map((x,i)=>`<article class="card day">
    <span class="label">${i?"明日":"今日"}　${md2(x.t)}（${wd(x.t)}）</span>
    <div class="wx">${icon(x.code)}<span>${esc(wmo(x.code)[0])}</span></div>
    <div class="temps num"><span class="h">${R(x.hi)}°</span><span class="sub" style="font-size:16px"> / </span><span class="l">${R(x.lo)}°</span></div>
    <dl class="kv"><dt>降水確率</dt><dd class="num">${x.pop??"—"}%（${(x.rain??0).toFixed(1)}mm）</dd>
    <dt>気圧</dt><dd class="num">${R(x.press.min)}〜${R(x.press.max)}hPa <span class="chip ${x.press.level}">影響度 ${x.press.level}</span></dd>
    <dt>風</dt><dd>${dirJ(x.wdir)} 最大${x.wind!=null?x.wind.toFixed(1):"—"}m/s</dd>
    <dt>予報の信頼度</dt><dd><span class="chip rel${x.rel.g==="—"?"N":x.rel.g}">${x.rel.g}</span> <span class="sub">${esc(x.rel.why)}</span></dd></dl>
    <button type="button" class="more" data-open="${i}">時間ごとの予報 ▾</button></article>`).join("");
  $("twoDays").querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>{const el=$("week").querySelectorAll("details")[+b.dataset.open];if(el){el.open=true;el.scrollIntoView({behavior:"smooth",block:"start"})}});
  const wmn=Math.min(...days.map(x=>x.lo)),wmx=Math.max(...days.map(x=>x.hi)),span=Math.max(1,wmx-wmn);
  $("week").innerHTML=days.map((x,i)=>{const w=wd(x.t);const cls=w==="土"?"sat":w==="日"?"sun":"";
    return `<details><summary>
      <div class="d ${cls}">${md2(x.t)}<small>${w}${i===0?" 今日":i===1?" 明日":""}</small></div>${icon(x.code,26)}
      <div class="mid"><div class="range num"><span class="l" style="text-align:right">${R(x.lo)}°</span><span class="track"><b style="left:${(x.lo-wmn)/span*100}%;right:${100-(x.hi-wmn)/span*100}%"></b></span><span class="h">${R(x.hi)}°</span></div>
        <div class="meta num"><span class="p">☂${x.pop??"—"}%</span><span>${esc(wmo(x.code)[0])}</span><span class="chip rel${x.rel.g==="—"?"N":x.rel.g}" style="font-size:11px;padding:0 7px">信頼度${x.rel.g}</span></div></div>
      <div class="right"><span class="chip ${x.press.level}">${x.press.level}</span><span class="sub num">${R(x.press.min)}–${R(x.press.max)}</span></div>
    </summary><div class="detail">${dayHours(h,x.t,i===0?ni:0)}<table><tr><th>モデル</th><th>天気</th><th>最高</th><th>最低</th><th>雨量</th><th>気圧</th></tr>
      ${x.models.map(m=>`<tr><td>${m.label}</td><td>${m.code!=null?esc(wmo(m.code)[0]):"—"}</td><td class="num h">${R(m.hi)}</td><td class="num l">${R(m.lo)}</td><td class="num">${m.rain!=null?m.rain.toFixed(1):"—"}</td><td class="num">${m.pr?R(m.pr.min)+"–"+R(m.pr.max):"—"}</td></tr>`).join("")}
    </table><div class="sub" style="margin-top:6px">信頼度 ${x.rel.g}：${esc(x.rel.why)} ・ 気圧の最大6時間低下 ${x.press.drop!=null?x.press.drop.toFixed(1):"—"}hPa</div></div></details>`}).join("");
}

// 予報の信頼度：4モデルの最高気温の差と、雨（1mm以上）の判断が割れているかで A・B・C
function reliability(his,rains){
  const t=his.filter(v=>v!=null),r=rains.filter(v=>v!=null);
  if(t.length<3)return{g:"—",why:"モデルの予報がそろっていません"};
  const sp=Math.max(...t)-Math.min(...t),wet=r.filter(v=>v>=1).length,split=r.length>=3?Math.min(wet,r.length-wet):0;
  const rw=!r.length?"":wet===0?"雨なしで一致":wet===r.length?"雨ありで一致":`雨は${r.length}モデル中${wet}つ`;
  const why=`最高気温の差 ${sp.toFixed(1)}℃${rw?"・"+rw:""}`;
  if(sp<2&&split===0)return{g:"A",why};
  if(sp<4&&split<=1)return{g:"B",why};
  return{g:"C",why};
}
function dayHours(h,ymd,from){
  const idx=[];h.time.forEach((t,i)=>{if(t.slice(0,10)===ymd&&i>=from)idx.push(i)});
  if(!idx.length)return"";
  return `<div class="label" style="margin:2px 0 4px">時間ごと</div><div class="dh">`+idx.map(i=>`<div class="hr"><span class="t">${h.time[i].slice(11,13)}時</span>${icon(h.weather_code[i],22,!h.is_day[i])}<span class="tp num">${R(h.temperature_2m[i])}°</span><span class="w num">露 ${h.dew_point_2m?R(h.dew_point_2m[i])+"°":"—"}</span><span class="p num">☂${h.precipitation_probability[i]??"—"}%</span><span class="w num">${h.precipitation&&h.precipitation[i]?h.precipitation[i].toFixed(1)+"mm":"&nbsp;"}</span><span class="w">${h.wind_direction_10m?dirJ(h.wind_direction_10m[i])+" "+R(h.wind_speed_10m[i]):""}</span><span class="hp num">${R(h.pressure_msl[i])}</span></div>`).join("")+`</div>`;
}
function rainNote(main){
  const m=main.minutely_15; let txt="";
  if(m&&m.precipitation){
    const now=main.current.time; const arr=m.time.map((t,i)=>[t,m.precipitation[i]]).filter(([t])=>t>=now.slice(0,16)).slice(0,8);
    const wet=arr.filter(a=>a[1]>=0.1);
    if(!arr.length) txt="";
    else if(!wet.length) txt="この先2時間、雨は予想されていません。";
    else if(arr[0][1]>=0.1){const stop=arr.find(a=>a[1]<0.1);txt=`<b>雨が降っています</b>。${stop?stop[0].slice(11,16)+"ごろ弱まる見込み":"2時間ほど続く見込み"}。`}
    else txt=`<b>${wet[0][0].slice(11,16)}ごろから雨</b>の見込み（最大 ${Math.max(...wet.map(a=>a[1])).toFixed(1)}mm/15分）。`;
  }
  RAINTXT=txt; if(RADAR.src) $("rnote").innerHTML=txt+(txt?" ":"")+`<span>${RADAR.src}</span>`; else $("rnote").innerHTML=txt||"";
}

/* ---------- 雨雲レーダー ---------- */
