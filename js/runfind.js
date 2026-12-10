"use strict";
/* ---------- 案6 走れる時間を探す：条件に合う時間帯を8日間から一覧にする ---------- */
const RF_DEF={from:6,to:8,tmin:3,tmax:18,dry:true,wind:6};
function rfPrefs(){return Object.assign({},RF_DEF,store.get("wx.runfind",{}));}
let RF_LAST=null;
// 条件に合う連続した時間をまとめて返す [{day, a, b, best}]
function runFind(main,c=rfPrefs()){
  const h=main.hourly,nowK=main.current.time.slice(0,13),out=[];let cur=null;
  h.time.forEach((t,i)=>{
    const hh=+t.slice(11,13),ok=t.slice(0,13)>=nowK&&hh>=c.from&&hh<=c.to
      &&h.temperature_2m[i]!=null&&h.temperature_2m[i]>=c.tmin&&h.temperature_2m[i]<=c.tmax
      &&(!c.dry||((h.precipitation[i]??0)<0.1&&(h.precipitation_probability[i]??0)<40))
      &&(h.wind_speed_10m[i]??0)<=c.wind;
    if(ok){const sc=runScore(h.temperature_2m[i],h.dew_point_2m?.[i],h.wind_speed_10m[i],h.precipitation[i],h.precipitation_probability[i]);
      if(cur&&cur.day===t.slice(0,10)&&cur.b===hh-1){cur.b=hh;if(sc>cur.sc){cur.sc=sc;cur.best=hh}}
      else{cur={day:t.slice(0,10),a:hh,b:hh,sc,best:hh};out.push(cur);}}
  });
  return out;
}
function renderRunFind(main){
  RF_LAST=main;const el=$("rfOut");if(!el||!main||!main.hourly)return;
  const c=rfPrefs(),r=runFind(main,c),wd=t=>"日月火水木金土"[new Date(t+"T12:00:00").getDay()];
  $("rfCond").textContent=`${c.from}〜${c.to}時・気温${c.tmin}〜${c.tmax}℃・${c.dry?"雨なし・":""}風${c.wind}m/s以下`;
  el.innerHTML=r.length?r.map(x=>{const lv=runLevel(x.sc);return `<div class="rf-row"><span class="rf-d num">${+x.day.slice(5,7)}/${+x.day.slice(8,10)}<small>（${wd(x.day)}）</small></span><span class="rf-t num">${x.a}${x.b>x.a?"〜"+x.b:""}時台</span><span class="rf-s"><i style="background:${lv[2]}"></i>${lv[0]}（${x.best}時 ${x.sc}点）</span></div>`;}).join("")
    :'<div class="sub" style="padding:6px 2px">該当なし。条件をゆるめてみてください。</div>';
}
function rfUI(){
  const c=rfPrefs(),num=(id,v,min,max,st=1)=>`<input type="number" id="${id}" value="${v}" min="${min}" max="${max}" step="${st}" inputmode="numeric">`;
  $("rfForm").innerHTML=`<label>時間帯 ${num("rfFrom",c.from,0,23)}〜${num("rfTo",c.to,0,23)}時</label>
    <label>気温 ${num("rfTmin",c.tmin,-20,40)}〜${num("rfTmax",c.tmax,-20,40)}℃</label>
    <label>風 ${num("rfWind",c.wind,1,20)}m/s以下</label>
    <label class="sw"><input type="checkbox" id="rfDry" ${c.dry?"checked":""}><span>雨なし（降水確率40%未満）</span></label>
    <button type="button" class="ghost" id="rfReset">元に戻す</button>`;
  const save=()=>{const g=id=>+$(id).value;let v={from:g("rfFrom"),to:g("rfTo"),tmin:g("rfTmin"),tmax:g("rfTmax"),wind:g("rfWind"),dry:$("rfDry").checked};
    if(v.from>v.to)[v.from,v.to]=[v.to,v.from];if(v.tmin>v.tmax)[v.tmin,v.tmax]=[v.tmax,v.tmin];
    if(Object.values(v).some(x=>typeof x==="number"&&isNaN(x)))return;store.set("wx.runfind",v);if(RF_LAST)renderRunFind(RF_LAST);};
  $("rfForm").querySelectorAll("input").forEach(i=>i.onchange=save);
  $("rfReset").onclick=()=>{store.set("wx.runfind",{});rfUI();if(RF_LAST)renderRunFind(RF_LAST);};
}
EXTRA_HOOKS.push(renderRunFind);
