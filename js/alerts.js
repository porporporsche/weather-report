"use strict";
/* ---------- 案2 条件アラート：当てはまると画面上部に帯を出す（最大2本） ---------- */
// 各項目のしきい値 [敏感, 標準, 控えめ]
const AL_DEF=[
  ["rain","雨",["60分以内に少しでも降る","30分以内に傘が要る雨（0.5mm/時以上）","30分以内に強い雨（5mm/時以上）"]],
  ["wind","風",["瞬間風速8m/s以上","瞬間風速10m/s以上","瞬間風速15m/s以上"]],
  ["press","気圧",["3時間で3hPa以上下がる","3時間で4hPa以上下がる","3時間で6hPa以上下がる"]],
  ["temp","気温",["前日より3℃以上の差","5℃以上の差、または最低0℃以下・最高30℃以上","8℃以上の差"]],
  ["dew","蒸し暑さ",["露点18℃以上","露点20℃以上","露点22℃以上"]],
];
const AL_LV=["sens","std","low","off"],AL_LVJ={sens:"敏感",std:"標準",low:"控えめ",off:"オフ"};
const AL_PRESET={
  commute:{name:"通勤型",v:{rain:"std",wind:"std",press:"off",temp:"std",dew:"off"}},
  head:{name:"頭痛対策型",v:{rain:"std",wind:"off",press:"sens",temp:"std",dew:"off"}},
  runner:{name:"ランナー型",v:{rain:"sens",wind:"std",press:"off",temp:"off",dew:"std"}},
};
function alPrefs(){const v=store.get("wx.alerts",null)||{};
  return {lv:Object.assign({rain:"std",wind:"std",press:"std",temp:"std",dew:"off"},v.lv||{}),from:v.from??7,to:v.to??22,notify:!!v.notify};}
const alHH=t=>+t.slice(11,13), alInHours=(t,p)=>alHH(t)>=p.from&&alHH(t)<=p.to;
// 予報から、いま当てはまる注意を優先順（雨→風→気圧→気温→蒸し暑さ）に返す
function alertsFor(main,p=alPrefs()){
  if(!main||!main.hourly)return [];
  const h=main.hourly,out=[],nk=main.current.time.slice(0,13);let ni=h.time.findIndex(t=>t.slice(0,13)===nk);if(ni<0)ni=0;
  const nowT=main.current.time;
  // 雨：15分ごとの予報
  if(p.lv.rain!=="off"){const s=nowcastSlots(main);
    const [mins,rate]={sens:[60,0.4],std:[30,0.5],low:[30,5]}[p.lv.rain];
    const near=s.slice(0,mins/15+1).filter(x=>x.mm!=null&&x.mm*4>=rate), mx=Math.max(0,...s.map(x=>(x.mm||0)*4));
    if(near.length&&alInHours(nowT,p)){const first=near[0],k=s.indexOf(first);
      const stop=s.slice(k).find(x=>(x.mm||0)*4<rate);
      out.push({key:"rain",kind:"rain",text:k===0?`いま雨（最大${mx.toFixed(1)}mm/時）。${stop?stop.start+"ごろまで続く見込み":"2時間ほど続く見込み"}`:`${first.start}ごろから雨（最大${mx.toFixed(1)}mm/時）。傘を持って出ましょう`});}}
  // 風：この先12時間の外出時間帯の瞬間風速
  if(p.lv.wind!=="off"&&h.wind_gusts_10m){const lim={sens:8,std:10,low:15}[p.lv.wind];let b=null;
    for(let i=ni;i<Math.min(h.time.length,ni+12);i++){if(!alInHours(h.time[i],p))continue;const g=h.wind_gusts_10m[i];if(g!=null&&g>=lim&&(b==null||g>h.wind_gusts_10m[b]))b=i;}
    if(b!=null){const g=h.wind_gusts_10m[b];out.push({key:"wind",kind:"wind",text:`${alHH(h.time[b])}時ごろに瞬間風速${g.toFixed(0)}m/s。${g>=15?"外出は慎重に":g>=10?"自転車は注意":"傘がさしにくい"}`});}}
  // 気圧：この先24時間で、3時間の下がり幅が一番大きい所
  if(p.lv.press!=="off"){const lim={sens:3,std:4,low:6}[p.lv.press],pr=h.pressure_msl;let b={v:0};
    for(let i=ni+3;i<=Math.min(pr.length-1,ni+24);i++){const j=i-3;if(pr[i]==null||pr[j]==null)continue;if(pr[j]-pr[i]>b.v)b={v:pr[j]-pr[i],a:j,b:i};}
    if(b.v>=lim)out.push({key:"press",kind:"press",text:`${alHH(h.time[b.a])}〜${alHH(h.time[b.b])}時に気圧が${b.v.toFixed(0)}hPa下がります。頭痛に注意`});}
  // 気温：明日と今日の差、または厳しい冷え込み・暑さ
  if(p.lv.temp!=="off"&&main.daily.time.length>1){const d=main.daily,lim={sens:3,std:5,low:8}[p.lv.temp];
    const dl=d.temperature_2m_min[1]-d.temperature_2m_min[0],dh=d.temperature_2m_max[1]-d.temperature_2m_max[0];
    if(Math.abs(dl)>=lim&&Math.abs(dl)>=Math.abs(dh))out.push({key:"temp",kind:"temp",text:`明日の朝は今朝より${Math.abs(dl).toFixed(0)}℃${dl<0?"低く":"高く"}、${R(d.temperature_2m_min[1])}℃まで${dl<0?"下がります":"の見込み"}`});
    else if(Math.abs(dh)>=lim)out.push({key:"temp",kind:"temp",text:`明日の最高気温は今日より${Math.abs(dh).toFixed(0)}℃${dh<0?"低い":"高い"}${R(d.temperature_2m_max[1])}℃`});
    else if(p.lv.temp!=="low"){const lo=d.temperature_2m_min[1],hi=Math.max(d.temperature_2m_max[0],d.temperature_2m_max[1]);
      if(lo!=null&&lo<=0)out.push({key:"temp",kind:"temp",text:`明日の朝は${R(lo)}℃まで冷え込みます。路面の凍結に注意`});
      else if(hi!=null&&hi>=30)out.push({key:"temp",kind:"temp",text:`最高気温${R(hi)}℃の暑さ。熱中症に注意`});}}
  // 蒸し暑さ：この先12時間の露点
  if(p.lv.dew!=="off"&&h.dew_point_2m){const lim={sens:18,std:20,low:22}[p.lv.dew];let b=null;
    for(let i=ni;i<Math.min(h.time.length,ni+12);i++){if(!alInHours(h.time[i],p))continue;const v=h.dew_point_2m[i];if(v!=null&&v>=lim&&(b==null||v>h.dew_point_2m[b]))b=i;}
    if(b!=null)out.push({key:"dew",kind:"dew",text:`${alHH(h.time[b])}時ごろ露点${R(h.dew_point_2m[b])}℃。蒸し暑く、走るとバテやすい`});}
  return out;
}
const alToday=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;};
function alDismissed(){const v=store.get("wx.alertsOff",null);return v&&v.date===alToday()?v.keys:[];}
let AL_LAST=null;
function renderAlerts(main){
  AL_LAST=main;const el=$("alerts");if(!el)return;
  const off=alDismissed(),all=alertsFor(main),list=all.filter(a=>!off.includes(a.key)).slice(0,2);
  el.innerHTML=list.length?list.map(a=>`<div class="alert al-${a.kind}" role="status"><span class="al-ico" aria-hidden="true">${{rain:"☂",wind:"≋",press:"◒",temp:"🌡",dew:"💧"}[a.kind]}</span><span class="al-text">${esc(a.text)}</span><button type="button" class="al-x" data-dismiss="${a.key}" aria-label="今日はこの注意を出さない">×</button></div>`).join("")
    :`<div class="al-none">今日の注意：${all.length?"今日は閉じました":"なし"}</div>`;
  el.querySelectorAll("[data-dismiss]").forEach(b=>b.onclick=()=>{store.set("wx.alertsOff",{date:alToday(),keys:[...alDismissed(),b.dataset.dismiss]});renderAlerts(main);});
  alNotify(list);
  if($("prefAlerts")&&$("prefAlerts").closest("details").open)alPrefsUI();
}
// ブラウザの通知：ページを開いている間だけ。同じ注意は1日1回まで
function alNotify(list){
  const p=alPrefs();if(!p.notify||MOCK||!("Notification" in window)||Notification.permission!=="granted"||view)return;
  const sent=store.get("wx.alertsSent",{});const day=alToday();if(sent.date!==day){sent.date=day;sent.keys=[];}
  list.filter(a=>!sent.keys.includes(a.key)).forEach(a=>{try{new Notification("天気と気圧",{body:a.text,tag:"wx-"+a.key})}catch(_){}sent.keys.push(a.key);});
  store.set("wx.alertsSent",sent);
}
function alPrefsUI(){
  const p=alPrefs(),el=$("prefAlerts");if(!el)return;
  const save=v=>{store.set("wx.alerts",{lv:v.lv,from:v.from,to:v.to,notify:v.notify});alPrefsUI();if(AL_LAST)renderAlerts(AL_LAST);};
  const hrs=(id,v)=>`<select id="${id}">${Array.from({length:24},(_,i)=>`<option value="${i}" ${i===v?"selected":""}>${i}時</option>`).join("")}</select>`;
  const prev=AL_LAST?alertsFor(AL_LAST,p):[];
  el.innerHTML=`<div class="pref-row"><span>型から選ぶ</span><span class="chips">${Object.entries(AL_PRESET).map(([k,x])=>`<button type="button" data-preset="${k}" aria-current="${JSON.stringify(x.v)===JSON.stringify(p.lv)}">${x.name}</button>`).join("")}</span></div>`
    +AL_DEF.map(([k,name,desc])=>`<div class="pref-row al-row"><span>${name}<span class="sub al-desc">${p.lv[k]==="off"?"知らせない":esc(desc[AL_LV.indexOf(p.lv[k])])}</span></span><span class="seg" role="radiogroup" aria-label="${name}のアラート">${AL_LV.map(v=>
      `<button type="button" role="radio" aria-checked="${p.lv[k]===v}" data-al="${k}" data-v="${v}">${AL_LVJ[v]}</button>`).join("")}</span></div>`).join("")
    +`<div class="pref-row"><span>知らせる時間帯<span class="sub al-desc">雨・風・蒸し暑さは、この時間だけ</span></span><span>${hrs("alFrom",p.from)} 〜 ${hrs("alTo",p.to)}</span></div>`
    +`<div class="pref-row"><label class="sw"><input type="checkbox" id="alNotify" ${p.notify?"checked":""}><span>ブラウザの通知も出す<span class="sub al-desc">ページを開いている間だけ。閉じているときは届きません</span></span></label></div>`
    +`<div class="al-prev"><span class="label">いまの予報で出る帯</span>${prev.length?prev.slice(0,2).map(a=>`<div class="alert al-${a.kind} small"><span class="al-text">${esc(a.text)}</span></div>`).join("")+(prev.length>2?`<span class="sub">ほか${prev.length-2}件（帯は2本まで）</span>`:""):'<span class="sub">当てはまるものはありません</span>'}</div>`;
  el.querySelectorAll("[data-preset]").forEach(b=>b.onclick=()=>{const v=alPrefs();v.lv={...AL_PRESET[b.dataset.preset].v};save(v);});
  el.querySelectorAll("[data-al]").forEach(b=>b.onclick=()=>{const v=alPrefs();v.lv[b.dataset.al]=b.dataset.v;save(v);});
  $("alFrom").onchange=$("alTo").onchange=()=>{const v=alPrefs();v.from=+$("alFrom").value;v.to=+$("alTo").value;if(v.from>v.to)[v.from,v.to]=[v.to,v.from];save(v);};
  $("alNotify").onchange=async e=>{const v=alPrefs();v.notify=e.target.checked;
    if(v.notify&&"Notification" in window&&Notification.permission==="default"){try{await Notification.requestPermission()}catch(_){}}
    if(v.notify&&(!("Notification" in window)||Notification.permission==="denied")){v.notify=false;alert("このブラウザでは通知が許可されていません。ブラウザの設定で許可してください。");}
    save(v);};
}
EXTRA_HOOKS.push(renderAlerts);
