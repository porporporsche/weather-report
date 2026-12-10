"use strict";
let RAINTXT="";
const RADAR={map:null,base:null,dot:null,layers:[],frames:[],idx:0,timer:null,src:"",dark:null};
const isDark=()=>window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches;
function jstLabel(ms){const d=new Date(ms);return d.toLocaleTimeString("ja-JP",{hour:"2-digit",minute:"2-digit"});}
async function radarFrames(lat,lon){
  const inJapan=lat>20&&lat<46.5&&lon>122&&lon<154.5;
  if(inJapan){
    try{
      const [n1,n2]=await Promise.all([getJSON("https://www.jma.go.jp/bosai/jmatile/data/nowc/targetTimes_N1.json"),getJSON("https://www.jma.go.jp/bosai/jmatile/data/nowc/targetTimes_N2.json")]);
      const toMs=s=>Date.UTC(+s.slice(0,4),+s.slice(4,6)-1,+s.slice(6,8),+s.slice(8,10),+s.slice(10,12));
      const has=x=>!x.elements||x.elements.includes("hrpns");
      const past=n1.filter(has).sort((a,b)=>a.validtime.localeCompare(b.validtime)).slice(-13).filter((_,i,a)=>(a.length-1-i)%2===0);
      const fc=n2.filter(has).filter(x=>x.validtime>x.basetime).sort((a,b)=>a.validtime.localeCompare(b.validtime)).filter((_,i)=>i%2===1).slice(0,6);
      const f=[...past.map(x=>({...x,fc:false})),...fc.map(x=>({...x,fc:true}))].map(x=>({
        url:`https://www.jma.go.jp/bosai/jmatile/data/nowc/${x.basetime}/none/${x.validtime}/surf/hrpns/{z}/{x}/{y}.png`,
        t:toMs(x.validtime),fc:x.fc,maxNative:10}));
      if(f.length){RADAR.src="出典: 気象庁 ナウキャスト";return f;}
    }catch(e){
      // 時刻一覧が読めないとき: 5分ごとの発表時刻を計算してタイルを直接使う（10分前を最新とみなす）
      const pad=n=>String(n).padStart(2,"0");
      const stamp=ms=>{const d=new Date(ms);return `${d.getUTCFullYear()}${pad(d.getUTCMonth()+1)}${pad(d.getUTCDate())}${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00`};
      const latest=Math.floor(Date.now()/300000)*300000-600000, F=[];
      for(let k=-60;k<=0;k+=10){const t=latest+k*60000;F.push({url:`https://www.jma.go.jp/bosai/jmatile/data/nowc/${stamp(t)}/none/${stamp(t)}/surf/hrpns/{z}/{x}/{y}.png`,t,fc:false,maxNative:10});}
      for(let k=10;k<=60;k+=10){const t=latest+k*60000;F.push({url:`https://www.jma.go.jp/bosai/jmatile/data/nowc/${stamp(latest)}/none/${stamp(t)}/surf/hrpns/{z}/{x}/{y}.png`,t,fc:true,maxNative:10});}
      RADAR.src="出典: 気象庁 ナウキャスト"; return F;
    }
  }
  const j=await getJSON("https://api.rainviewer.com/public/weather-maps.json");
  const past=(j.radar&&j.radar.past)||[], fc=(j.radar&&j.radar.nowcast)||[];
  RADAR.src="出典: RainViewer";
  return [...past.slice(-7).map(x=>({...x,fc:false})),...fc.map(x=>({...x,fc:true}))].map(x=>({url:`${j.host}${x.path}/256/{z}/{x}/{y}/2/1_1.png`,t:x.time*1000,fc:x.fc,maxNative:7}));
}
function showFrame(i){
  const F=RADAR.frames; if(!F.length)return;
  RADAR.idx=(i+F.length)%F.length;
  RADAR.layers.forEach((l,k)=>l.setOpacity(k===RADAR.idx?0.72:0));
  const f=F[RADAR.idx]; const el=$("rtime");
  el.textContent=`${jstLabel(f.t)} ${f.fc?"予報":"実況"}`; el.classList.toggle("fc",!!f.fc);
  $("rslider").value=RADAR.idx;
}
function stopAnim(){clearInterval(RADAR.timer);RADAR.timer=null;$("rplay").textContent="▶";}
function playAnim(){stopAnim();RADAR.timer=setInterval(()=>showFrame(RADAR.idx+1),700);$("rplay").textContent="❚❚";}
async function loadRadar(lat,lon){
  if(!window.L){$("rnote").textContent="地図を読み込めませんでした。通信状態を確認して更新してください。";return;}
    if(!RADAR.map){
    RADAR.map=L.map("rmap",{zoomControl:false,attributionControl:false,minZoom:4,maxZoom:10,zoomSnap:2,zoomDelta:2,wheelPxPerZoomLevel:120});
    L.control.attribution({prefix:false}).addTo(RADAR.map);
    L.control.zoom({position:"topright"}).addTo(RADAR.map);
    $("rplay").onclick=()=>RADAR.timer?stopAnim():playAnim();
    $("rslider").oninput=e=>{stopAnim();showFrame(+e.target.value)};
    $("rbig").onclick=()=>{const b=$("nowrow").classList.toggle("big");$("rbig").textContent=b?"⤡ 戻す":"⤢ 拡大";setTimeout(()=>RADAR.map.invalidateSize(),60);};
  }
  if(!RADAR.base){
    // 背景地図: OpenStreetMap（APIキー不要）。色味はCSSでテーマに合わせる
    RADAR.base=L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,className:"basemap",attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(RADAR.map);
  }
  RADAR.map.setView([lat,lon],8);
  if(RADAR.dot)RADAR.dot.remove();
  RADAR.dot=L.circleMarker([lat,lon],{radius:6,color:"#fff",weight:2,fillColor:"#C2410C",fillOpacity:1}).addTo(RADAR.map);
  stopAnim(); RADAR.layers.forEach(l=>l.remove()); RADAR.layers=[]; RADAR.frames=[];
  $("rnote").innerHTML=RAINTXT||"雨雲を読み込み中…";
  try{
    const F=await radarFrames(lat,lon);
    RADAR.frames=F;
    RADAR.layers=F.map(f=>L.tileLayer(f.url,{opacity:0,maxNativeZoom:f.maxNative,maxZoom:10,zIndex:5,className:"radarlayer",attribution:RADAR.src.replace("出典: ","")}).addTo(RADAR.map));
    $("rslider").max=Math.max(0,F.length-1);
    $("rlegend").hidden=!RADAR.src.includes("気象庁");
    const lastPast=F.map(f=>f.fc).lastIndexOf(false);
    showFrame(lastPast>=0?lastPast:0);
    $("rnote").innerHTML=(RAINTXT?RAINTXT+" ":"")+`<span>${RADAR.src}</span>`;
  }catch(e){ $("rnote").innerHTML=(RAINTXT?RAINTXT+" ":"")+"雨雲データを取得できませんでした。"; }
  setTimeout(()=>RADAR.map.invalidateSize(),50);
}

