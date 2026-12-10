"use strict";
const DEFAULT_HOME={lat:35.658,lon:139.751,name:"東京都港区"};
const CITIES={
  jp:[["東京",35.6895,139.6917],["札幌",43.0642,141.3469],["仙台",38.2682,140.8694],["名古屋",35.1815,136.9066],["大阪",34.6937,135.5023],["京都",35.0116,135.7681],["広島",34.3853,132.4553],["福岡",33.5902,130.4017],["那覇",26.2124,127.6809]],
  world:[["ソウル",37.5665,126.978],["台北",25.033,121.5654],["上海",31.2304,121.4737],["香港",22.3193,114.1694],["バンコク",13.7563,100.5018],["シンガポール",1.3521,103.8198],["シドニー",-33.8688,151.2093],["ドバイ",25.2048,55.2708],["ロンドン",51.5072,-0.1276],["パリ",48.8566,2.3522],["ニューヨーク",40.7128,-74.006],["ロサンゼルス",34.0522,-118.2437],["ホノルル",21.3069,-157.8583]]
};
const MODELS=[["jma_seamless","気象庁","--m1"],["ecmwf_ifs025","ECMWF","--m2"],["gfs_seamless","GFS","--m3"],["icon_seamless","ICON","--m4"]];

// ?mock=<名前> で fixtures/ の試し用データを使う（通信・保存なし）
const MOCK=(m=>m&&/^[a-z0-9-]+$/.test(m)?m:null)(new URLSearchParams(location.search).get("mock"));
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
// モック中は保存せず、開いている間だけ覚えておく
const MOCK_MEM={};
const store={get(k,d){if(MOCK)return k in MOCK_MEM?JSON.parse(MOCK_MEM[k]):d;try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){if(MOCK){MOCK_MEM[k]=JSON.stringify(v);return;}try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

let home=store.get("wx.home",null);   // last GPS fix {lat,lon,name}
let view=null;                         // null = 現在地, else {lat,lon,name}
let seq=0;

/* ---------- weather codes / icons ---------- */
function wmo(c){c=+c;
  if(c===0)return["快晴","sun"]; if(c===1)return["晴れ","sun"]; if(c===2)return["晴れ時々くもり","part"]; if(c===3)return["くもり","cloud"];
  if(c===45||c===48)return["霧","cloud"]; if(c>=51&&c<=57)return["霧雨","rain"]; if(c>=61&&c<=67)return[c>=65?"強い雨":"雨","rain"];
  if(c>=71&&c<=77)return["雪","snow"]; if(c>=80&&c<=82)return["にわか雨","rain"]; if(c===85||c===86)return["にわか雪","snow"];
  if(c>=95)return["雷雨","storm"]; return["—","cloud"];}
const P={
  sun:'<circle cx="15" cy="15" r="6" fill="var(--sun)"/><g stroke="var(--sun)" stroke-width="2" stroke-linecap="round"><path d="M15 2v3M15 25v3M2 15h3M25 15h3M5.8 5.8l2.1 2.1M22.1 22.1l2.1 2.1M5.8 24.2l2.1-2.1M22.1 7.9l2.1-2.1"/></g>',
  moon:'<path d="M19 5a10 10 0 1 0 6 16A8 8 0 0 1 19 5z" fill="var(--sun)"/>',
  part:'<circle cx="20" cy="10" r="5" fill="var(--sun)"/><path d="M7 24a4.5 4.5 0 0 1 0-9 6.5 6.5 0 0 1 12.4-1.4A5 5 0 1 1 20 24z" fill="var(--cloud)"/>',
  partn:'<path d="M22 4a6 6 0 1 0 5 9 5 5 0 0 1-5-9z" fill="var(--sun)"/><path d="M7 24a4.5 4.5 0 0 1 0-9 6.5 6.5 0 0 1 12.4-1.4A5 5 0 1 1 20 24z" fill="var(--cloud)"/>',
  cloud:'<path d="M8 22a5 5 0 0 1 0-10 7 7 0 0 1 13.4-1.6A5.5 5.5 0 1 1 22 22z" fill="var(--cloud)"/>',
  rain:'<path d="M8 18a5 5 0 0 1 0-10 7 7 0 0 1 13.4-1.6A5.5 5.5 0 1 1 22 18z" fill="var(--cloud)"/><g stroke="var(--rain)" stroke-width="2" stroke-linecap="round"><path d="M10 21l-1.5 4M16 21l-1.5 4M22 21l-1.5 4"/></g>',
  storm:'<path d="M8 18a5 5 0 0 1 0-10 7 7 0 0 1 13.4-1.6A5.5 5.5 0 1 1 22 18z" fill="var(--cloud)"/><path d="M16 18l-4 6h4l-2 5 6-8h-4l2-3z" fill="var(--sun)"/>',
  snow:'<path d="M8 18a5 5 0 0 1 0-10 7 7 0 0 1 13.4-1.6A5.5 5.5 0 1 1 22 18z" fill="var(--cloud)"/><g fill="var(--cold)"><circle cx="10" cy="23" r="1.6"/><circle cx="16" cy="26" r="1.6"/><circle cx="22" cy="23" r="1.6"/></g>'
};
function icon(code,size=30,night=false){let k=wmo(code)[1]; if(night&&k==="sun")k="moon"; if(night&&k==="part")k="partn";
  return `<svg width="${size}" height="${size}" viewBox="0 0 30 30" aria-hidden="true">${P[k]}</svg>`;}
const dirJ=d=>["北","北北東","北東","東北東","東","東南東","南東","南南東","南","南南西","南西","西南西","西","西北西","北西","北北西"][Math.round(((d%360)/22.5))%16];
const med=a=>{a=a.filter(v=>v!=null&&!isNaN(v)).sort((x,y)=>x-y);if(!a.length)return null;const m=a.length>>1;return a.length%2?a[m]:(a[m-1]+a[m])/2};
const R=v=>v==null?"—":Math.round(v);

/* ---------- data ---------- */
