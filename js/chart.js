"use strict";
let CH=null;
let CMODE=store.get("wx.chart","press");
function drawChart(mode){
  if(mode){CMODE=mode;store.set("wx.chart",mode);}
  document.querySelectorAll(".ctabs button").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.mode===CMODE)));
  if(!CH)return;
  const {times,h,mods,ni}=CH, n=times.length;
  const W=680,H=200,L=40,Rr=CMODE==="rain"?36:10,T=12,B=26;
  const X=i=>L+(W-L-Rr)*i/(n-1);
  const modelSeries=key=>MODELS.map(([m,label,col])=>{const a=mods.hourly[`${key}_${m}`];return a&&a.some(v=>v!=null)?{name:label,color:`var(${col})`,w:1.2,data:a,dash:"4 3"}:null}).filter(Boolean);
  let series=[],title="",unit="",bars=null,ref=null,yfmt=v=>v,minSpan=6;
  if(CMODE==="temp"){
    series=[{name:"気温（最適ブレンド）",color:"var(--ink)",w:2.4,data:h.temperature_2m},{name:"露点",color:"var(--rain)",w:2.2,data:h.dew_point_2m||[]},...modelSeries("temperature_2m")];
    title="8日間の気温と露点（℃）";unit="℃";minSpan=8;
  }else if(CMODE==="rain"){
    bars=h.precipitation||[];
    series=[{name:"降水確率（右目盛）",color:"var(--muted)",w:1.6,data:h.precipitation_probability||[],axis2:true}];
    title="8日間の1時間降水量（mm）と降水確率";unit="mm";
  }else{
    series=[{name:"最適ブレンド",color:"var(--ink)",w:2.4,data:h.pressure_msl},...modelSeries("pressure_msl")];
    title="8日間の気圧予報（hPa）";unit="hPa";ref=1013;
  }
  // 縦軸
  let lo,hi;
  if(CMODE==="rain"){const mx=Math.max(1,...bars.filter(v=>v!=null));hi=mx<=2?2:mx<=5?5:mx<=10?10:Math.ceil(mx/10)*10;lo=0;}
  else{const all=series.filter(s=>!s.axis2).flatMap(s=>s.data).filter(v=>v!=null);lo=Math.floor(Math.min(...all))-1;hi=Math.ceil(Math.max(...all))+1;
    if(hi-lo<minSpan){const m=(hi+lo)/2;lo=Math.floor(m-minSpan/2);hi=Math.ceil(m+minSpan/2);}}
  const Y=v=>T+(H-T-B)*(hi-v)/(hi-lo), Y2=v=>T+(H-T-B)*(100-v)/100;
  const span=hi-lo, step=CMODE==="rain"?(hi<=2?0.5:hi<=5?1:hi<=10?2:hi/5):span>24?8:span>16?6:span>8?4:2;
  let g="";
  for(let v=Math.ceil(lo/step)*step;v<=hi+1e-9;v+=step){const vv=+v.toFixed(2);g+=`<line x1="${L}" x2="${W-Rr}" y1="${Y(vv)}" y2="${Y(vv)}" stroke="var(--line)"/><text x="${L-5}" y="${Y(vv)+3}" text-anchor="end">${vv}</text>`;}
  if(CMODE==="rain")[0,50,100].forEach(v=>g+=`<text x="${W-Rr+5}" y="${Y2(v)+3}">${v}%</text>`);
  if(ref!=null&&lo<ref&&hi>ref)g+=`<line x1="${L}" x2="${W-Rr}" y1="${Y(ref)}" y2="${Y(ref)}" stroke="var(--muted)" stroke-dasharray="2 4"/>`;
  if(CMODE==="temp"&&lo<0&&hi>0)g+=`<line x1="${L}" x2="${W-Rr}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--cold)" stroke-dasharray="2 4"/>`;
  times.forEach((t,i)=>{if(t.slice(11,13)==="00"){g+=`<line x1="${X(i)}" x2="${X(i)}" y1="${T}" y2="${H-B}" stroke="var(--line)"/>`;
    if(i<n-12)g+=`<text x="${X(i)+3}" y="${H-10}">${+t.slice(5,7)}/${+t.slice(8,10)}</text>`}});
  g+=`<rect x="${L}" y="${T}" width="${Math.max(0,X(ni)-L)}" height="${H-T-B}" fill="var(--bg)" opacity=".6"/>`;
  if(bars){const bw=Math.max(1,(W-L-Rr)/n-0.4);bars.forEach((v,i)=>{if(!v)return;g+=`<rect x="${(X(i)-bw/2).toFixed(1)}" y="${Y(Math.min(v,hi)).toFixed(1)}" width="${bw.toFixed(2)}" height="${(H-B-Y(Math.min(v,hi))).toFixed(1)}" fill="var(--rain)"/>`;});}
  series.slice().reverse().forEach(s=>{const YY=s.axis2?Y2:Y;let d="",pen=false;s.data.forEach((v,i)=>{if(v==null){pen=false;return}d+=(pen?"L":"M")+X(i).toFixed(1)+" "+YY(v).toFixed(1);pen=true});
    if(d)g+=`<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.w}" ${s.dash?`stroke-dasharray="${s.dash}"`:""} stroke-linejoin="round"/>`});
  const main=series[0], nowV=CMODE==="rain"?null:main.data[ni];
  g+=`<line x1="${X(ni)}" x2="${X(ni)}" y1="${T}" y2="${H-B}" stroke="var(--hot)" stroke-width="1.5"/>`+(nowV!=null?`<circle cx="${X(ni)}" cy="${Y(nowV)}" r="4" fill="var(--hot)"/>`:"")+`<text x="${X(ni)+5}" y="${T+10}" style="fill:var(--hot)">今</text>`;
  // 要約
  let sum="";
  if(CMODE==="temp"){const d=h.dew_point_2m||[];const gap=Math.max(0,(h.temperature_2m[ni]??0)-(d[ni]??0));
    sum=`いまの露点 ${R(d[ni])}℃（気温との差 ${gap.toFixed(1)}℃）`+(gap<=2?" ・ 霧や結露が出やすい状態です":(d[ni]>=20?" ・ 蒸し暑く感じやすい状態です":""));}
  else if(CMODE==="rain"){const next=bars.slice(ni,ni+24).reduce((a,v)=>a+(v||0),0);const tot=bars.slice(ni).reduce((a,v)=>a+(v||0),0);
    sum=`この先24時間 ${next.toFixed(1)}mm ・ 8日間合計 ${tot.toFixed(1)}mm`;}
  $("pchart").innerHTML=`<div class="label" style="margin:6px 0 4px">${title}</div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}">${g}</svg>`+(sum?`<div class="sub" style="margin-top:4px">${sum}</div>`:"");
  $("plegend").innerHTML=(bars?`<span><i style="background:var(--rain);height:8px"></i>1時間降水量</span>`:"")+series.map(s=>`<span><i style="background:${s.color}"></i>${s.name}</span>`).join("");
}
document.querySelectorAll(".ctabs button").forEach(b=>b.onclick=()=>drawChart(b.dataset.mode));

