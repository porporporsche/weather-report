"use strict";
/* ---------- flow ---------- */
function cur(){return view||home||DEFAULT_HOME}
function header(){
  const rp=document.getElementById("retroPlace"); if(rp) rp.textContent=cur().name;
  const isHome=!view;
  $("pin").hidden=!isHome;
  $("placeName").textContent=cur().name;
  $("away").hidden=isHome; if(!isHome)$("awayText").textContent=`${view.name} を表示中`;
  document.querySelectorAll(".chips button").forEach(b=>b.setAttribute("aria-current",String(!!view&&b.dataset.name===view.name)));
}
function skeleton(){
  $("nowTemp").innerHTML='--<small>°</small>';$("nowPhrase").innerHTML='<span class="spin">◌</span> 取得中…';$("nowMeta").innerHTML="";
  $("baroVal").innerHTML='----<small>hPa</small>';$("baroChips").innerHTML="";$("baroNote").textContent="";$("pchart").innerHTML="";$("plegend").innerHTML="";
  $("hours").innerHTML='<div class="skel">読み込み中…</div>';$("twoDays").innerHTML='<div class="card skel">読み込み中…</div><div class="card skel">読み込み中…</div>';$("week").innerHTML='<div class="skel">読み込み中…</div>';
}
function cacheKey(p){return "wx.c."+p.lat.toFixed(2)+","+p.lon.toFixed(2)}
function saveCache(place,main,mods){
  if(MOCK)return;
  try{const idx=store.get("wx.cidx",[]).filter(k=>k!==cacheKey(place));idx.unshift(cacheKey(place));
    idx.slice(3).forEach(k=>{try{localStorage.removeItem(k)}catch(_){}});
    store.set("wx.cidx",idx.slice(0,3)); localStorage.setItem(cacheKey(place),JSON.stringify({at:Date.now(),main,mods}));}catch(_){}
}
function loadCache(place){return store.get(cacheKey(place),null)}

/* ---------- ランニングの走りやすさ ---------- */
async function loadWeather(){
  const s=++seq,place=cur();header();
  $("refreshBtn").innerHTML='<span class="spin">↻</span> 更新';
  try{
    if(navigator.onLine===false) throw Object.assign(new Error("オフライン"),{net:true});
    // 予報本体と4モデル比較を同時に取りに行き、本体が届いたらすぐ表示（比較は後から差し込む）
    const modsP=fetchModels(place.lat,place.lon).catch(()=>null);
    const main=await fetchMain(place.lat,place.lon);
    if(s!==seq)return;
    $("pageMsg").innerHTML="";
    const cached=loadCache(place);
    const emptyMods={daily:{},hourly:{time:[]}};
    render(main,(cached&&cached.mods)||emptyMods,place); renderRun(main); renderRetro(main); renderExtras(main);
    saveCache(place,main,(cached&&cached.mods)||emptyMods);
    maybeRadar(place);
    modsP.then(mods=>{ if(s!==seq||!mods)return; try{render(main,mods,place);}catch(_){} saveCache(place,main,mods); });
    $("updated").textContent=`取得 ${new Date().toLocaleString("ja-JP",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})}（日本時間）・ 地点 ${place.lat.toFixed(2)}, ${place.lon.toFixed(2)}`;
  }catch(e){
    if(s!==seq)return;
    const c=loadCache(place);
    const why=e.net?"通信がつながりませんでした":"予報サービスがエラーを返しました";
    if(c){
      try{render(c.main,c.mods,place);renderRun(c.main);renderRetro(c.main);renderExtras(c.main);maybeRadar(place);}catch(_){}
      $("pageMsg").innerHTML=`<div class="msg">${why}（${esc(e.message||e)}）。${esc(new Date(c.at).toLocaleString("ja-JP",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}))} に取得したデータを表示しています。<button class="retry" id="retryBtn">再読み込み</button></div>`;
    }else{
      $("pageMsg").innerHTML=`<div class="msg">${why}（${esc(e.message||e)}）。電波の良い場所で「再読み込み」を押してください。<button class="retry" id="retryBtn">再読み込み</button></div>`;
      $("nowPhrase").textContent="取得できません";
    }
    const rb=$("retryBtn"); if(rb) rb.onclick=()=>{$("pageMsg").innerHTML="";loadWeather()};
    if(e.net) window.addEventListener("online",()=>loadWeather(),{once:true});
  }finally{if(s===seq)$("refreshBtn").textContent="↻ 更新";}
}
// レーダーは同じ場所なら5分以内は読み直さない
let lastRadar={k:"",t:0};
function maybeRadar(place){const k=place.lat.toFixed(2)+","+place.lon.toFixed(2);if(k===lastRadar.k&&Date.now()-lastRadar.t<300000&&RADAR.frames.length)return;lastRadar={k,t:Date.now()};loadRadar(place.lat,place.lon);}
// 前回のデータがあれば、通信を待たずにすぐ表示する
function paintCached(place){const c=loadCache(place);if(!c)return false;try{render(c.main,c.mods,place);renderRun(c.main);renderRetro(c.main);renderExtras(c.main);$("updated").textContent="前回のデータを表示中・最新を取得しています…";return true}catch(_){return false}}
const kmBetween=(a,b)=>{const R0=6371,dl=(b.lat-a.lat)*Math.PI/180,dn=(b.lon-a.lon)*Math.PI/180,x=Math.sin(dl/2)**2+Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(dn/2)**2;return 2*R0*Math.asin(Math.sqrt(x))};
async function locate(){
  $("pageMsg").innerHTML="";
  try{
    const g=await getGPS();
    const name=await reverseName(g.lat,g.lon)||`${g.lat}, ${g.lon}`;
    home={...g,name};store.set("wx.home",home);
  }catch(e){
    const why=e&&e.code===1?"位置情報の利用が許可されていません。ブラウザの設定で許可すると現在地を表示できます。":"現在地を取得できませんでした。";
    $("pageMsg").innerHTML=`<div class="msg">${why}${home?"前回の現在地（"+esc(home.name)+"）":"東京都港区"}を表示しています。</div>`;
  }
}
async function goHome(refreshGPS){
  view=null;header();
  const known=home;
  // 前回の現在地があれば、GPSを待たずにその場所の予報を表示・取得しておく
  if(known){ if(!paintCached(known)) skeleton(); loadWeather(); } else { skeleton(); }
  if(!refreshGPS){ if(!known) loadWeather(); return; }
  if(!known) $("placeName").textContent="位置を取得中…";
  $("pageMsg").innerHTML="";
  try{
    const g=await getGPS();
    if(view) return; // 途中で別の都市に切り替えた
    const moved=!known||kmBetween(known,g)>1.5;
    home={...g,name:moved?(known&&!moved?known.name:"現在地"):known.name};
    if(moved){ store.set("wx.home",home); header(); if(!paintCached(home)) skeleton(); loadWeather(); }
    // 地名はあとから書き換える
    reverseName(g.lat,g.lon).then(n=>{ if(!n) return; home={...home,name:n}; store.set("wx.home",home); if(!view) header(); });
  }catch(e){
    const why=e&&e.code===1?"位置情報の利用が許可されていません。ブラウザの設定で許可すると現在地を表示できます。":"現在地を取得できませんでした。";
    if(!known) loadWeather();
    $("pageMsg").insertAdjacentHTML("afterbegin",`<div class="msg">${why}${known?"前回の現在地（"+esc(known.name)+"）":"東京都港区"}を表示しています。</div>`);
  }
}
function goCity(c){view=c;if(!paintCached(c))skeleton();toggleSheet(false);if(!isDesk())setTab("now");window.scrollTo({top:0});$("pageMsg").innerHTML="";loadWeather();}

function toggleSheet(o){$("sheet").hidden=!o;$("switchBtn").setAttribute("aria-expanded",String(o));}
$("switchBtn").onclick=e=>{e.stopPropagation();toggleSheet($("sheet").hidden)};
document.addEventListener("click",e=>{if(!$("sheet").hidden&&!$("sheet").contains(e.target)&&e.target!==$("switchBtn"))toggleSheet(false)});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("sheet").hidden){toggleSheet(false);$("switchBtn").focus()}});
$("backHome").onclick=()=>goHome(true);
$("refreshBtn").onclick=()=>view?loadWeather():goHome(true);
const chips=(list,el)=>{$(el).innerHTML=list.map(([n,la,lo])=>`<button type="button" data-name="${n}" data-lat="${la}" data-lon="${lo}">${n}</button>`).join("");
  $(el).querySelectorAll("button").forEach(b=>b.onclick=()=>goCity({name:b.dataset.name,lat:+b.dataset.lat,lon:+b.dataset.lon}));};
chips(CITIES.jp,"chipsJP");chips(CITIES.world,"chipsWorld");
$("searchForm").addEventListener("submit",async ev=>{
  ev.preventDefault();const q=$("searchInput").value.trim();if(!q)return;
  $("searchOut").innerHTML='<span class="sub"><span class="spin">◌</span> 検索中…</span>';
  try{const j=await getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=ja&format=json`);
    const r=j.results||[];
    if(!r.length){$("searchOut").innerHTML='<span class="sub">見つかりませんでした。別の表記で試してください。</span>';return}
    $("searchOut").innerHTML=r.map((x,i)=>`<div class="result"><span>${esc(x.name)}<span class="sub"> ${esc([x.admin1,x.country].filter(Boolean).join("・"))}</span></span><button type="button" data-i="${i}">表示</button></div>`).join("");
    $("searchOut").querySelectorAll("button").forEach(b=>b.onclick=()=>{const x=r[+b.dataset.i];goCity({name:x.name,lat:+x.latitude.toFixed(3),lon:+x.longitude.toFixed(3)})});
  }catch(e){$("searchOut").innerHTML='<span class="sub">検索できませんでした。通信状態を確認してください。</span>'}
});
// 画面に戻ってきたとき、30分以上経っていれば更新
let lastLoad=Date.now();
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&Date.now()-lastLoad>30*60000){lastLoad=Date.now();setTimeout(()=>view?loadWeather():goHome(true),1200)}});

const TABS=["now","radar","week","city","retro"];
const isDesk=()=>matchMedia("(min-width:1024px)").matches;
const TAB_TARGET={now:".a-run",radar:".a-radar",week:".a-week",retro:".a-retro"};
function setTab(t,{scroll=true}={}){
  if(!TABS.includes(t))t="now";
  document.querySelectorAll("#tabbar button").forEach(b=>b.setAttribute("aria-current",b.dataset.tab===t?"page":"false"));
  if(isDesk()){
    if(t==="city"){toggleSheet(true);window.scrollTo({top:0,behavior:"smooth"});$("searchInput").focus({preventScroll:true});}
    else{toggleSheet(false);const el=document.querySelector(TAB_TARGET[t]);if(el&&scroll)el.scrollIntoView({behavior:"smooth",block:"start"});}
    return;
  }
  document.body.dataset.tab=t;
  if(scroll)window.scrollTo({top:0});
  if(t==="radar"&&RADAR.map)setTimeout(()=>RADAR.map.invalidateSize(),60);
  if(t==="retro")setTimeout(swingNeedles,30);
  if(t==="city")setTimeout(()=>$("searchInput").focus({preventScroll:true}),50);
  try{history.replaceState(null,"",t==="now"?location.pathname+location.search:"#"+t)}catch(_){}
}
document.querySelectorAll("#tabbar button").forEach(b=>b.onclick=e=>{e.stopPropagation();setTab(b.dataset.tab)});
$("sheetHome").onclick=()=>{setTab("now");goHome(true)};
// PC：見えている欄に合わせてタブの色を変える
if("IntersectionObserver" in window){
  const io=new IntersectionObserver(es=>{if(!isDesk())return;es.forEach(e=>{if(e.isIntersecting){const t=Object.keys(TAB_TARGET).find(k=>e.target.matches(TAB_TARGET[k]));if(t)document.querySelectorAll("#tabbar button").forEach(b=>b.setAttribute("aria-current",b.dataset.tab===t?"page":"false"));}})},{rootMargin:"-40% 0px -50% 0px"});
  Object.values(TAB_TARGET).forEach(sel=>{const el=document.querySelector(sel);if(el)io.observe(el)});
}
matchMedia("(min-width:1024px)").addEventListener?.("change",()=>{ if(!isDesk()) setTab(document.body.dataset.tab||"now",{scroll:false}); setTimeout(()=>RADAR.map&&RADAR.map.invalidateSize(),80); });
document.body.dataset.tab="now";
setTab((location.hash||"").slice(1)||"now",{scroll:false});

prefsInit();
header();
goHome(true);
// 案7 ホーム画面に置く（公開ページのときだけ）
if("serviceWorker" in navigator&&!MOCK&&location.protocol==="https:")window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
