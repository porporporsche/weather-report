"use strict";
/* ---------- レトロ（アナログ計器） ---------- */
const RP=(cx,cy,r,deg)=>{const a=deg*Math.PI/180;return [cx+r*Math.sin(a),cy-r*Math.cos(a)]};
const f1=v=>v.toFixed(1);
function nowIdx(main){const k=main.current.time.slice(0,13);const i=main.hourly.time.findIndex(t=>t.slice(0,13)===k);return i<0?0:i}
const BEAUFORT=[[0.3,"静穏"],[1.6,"至軽風"],[3.4,"軽風"],[5.5,"軟風"],[8.0,"和風"],[10.8,"疾風"],[13.9,"雄風"],[17.2,"強風"],[20.8,"疾強風"],[24.5,"大強風"],[28.5,"全強風"],[32.7,"暴風"],[999,"颶風"]];
function beaufort(ms){for(let i=0;i<BEAUFORT.length;i++)if(ms<BEAUFORT[i][0])return [i,BEAUFORT[i][1]];return [12,"颶風"]}
function needle(cx,cy,len,tail,deg,cls,w=5){
  return `<g class="rneedle ${cls}" data-deg="${deg}" style="transform-origin:${cx}px ${cy}px">
    <polygon points="${cx-w/2},${cy+tail} ${cx+w/2},${cy+tail} ${cx+1},${cy-len} ${cx-1},${cy-len}" />
    <circle cx="${cx}" cy="${cy+tail-2}" r="${w*1.1}"/></g>`;
}
function bezel(cx,cy,r,id){
  return `<defs><radialGradient id="br${id}" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#f3dc9a"/><stop offset=".45" stop-color="#c39a48"/><stop offset=".8" stop-color="#8a6424"/><stop offset="1" stop-color="#5e4318"/></radialGradient>
  <radialGradient id="fc${id}" cx="45%" cy="40%" r="75%"><stop offset="0" stop-color="#fbf4e2"/><stop offset=".85" stop-color="#efe1bf"/><stop offset="1" stop-color="#d9c79c"/></radialGradient></defs>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#br${id})"/><circle cx="${cx}" cy="${cy}" r="${r-6}" fill="#6b4a1c" opacity=".55"/>
  <circle cx="${cx}" cy="${cy}" r="${r-9}" fill="url(#fc${id})"/>`;
}
function glass(cx,cy,r){return `<path d="M${cx-r*0.7},${cy-r*0.45} A${r} ${r} 0 0 1 ${cx+r*0.5},${cy-r*0.78}" stroke="#fff" stroke-opacity=".45" stroke-width="${r*0.08}" fill="none" stroke-linecap="round"/>`}
function barometerSVG(p,prev){
  const cx=150,cy=150,lo=960,hi=1060,A=v=>-135+(Math.max(lo,Math.min(hi,v))-lo)/(hi-lo)*270;
  let g=bezel(cx,cy,146,"b");
  const zones=[[960,980,"暴風雨"],[980,1000,"雨"],[1000,1020,"変わりやすい"],[1020,1040,"晴"],[1040,1060,"快晴"]];
  zones.forEach(([a,b,t],i)=>{const [x,y]=RP(cx,cy,i===2?66:70,A((a+b)/2));g+=`<text x="${x}" y="${y+5}" class="rz${i===2?" sm":""}" text-anchor="middle">${t}</text>`});
  for(let v=lo;v<=hi;v+=2){const mj=v%10===0,[x1,y1]=RP(cx,cy,mj?110:116,A(v)),[x2,y2]=RP(cx,cy,126,A(v));g+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#2b2118" stroke-width="${mj?1.8:0.8}"/>`;}
  for(let v=lo;v<=hi;v+=10){const [x,y]=RP(cx,cy,100,A(v));g+=`<text x="${x}" y="${y+4}" class="rn" text-anchor="middle">${v}</text>`}
  g+=`<path d="M${RP(cx,cy,128,-135).join(" ")} A128 128 0 1 1 ${RP(cx,cy,128,135).join(" ")}" fill="none" stroke="#2b2118" stroke-width="1"/>`;
  g+=`<text x="${cx}" y="${cy+44}" class="rt" text-anchor="middle">気 圧 計</text><text x="${cx}" y="${cy+58}" class="rs" text-anchor="middle">BAROMETER · hPa</text>`;
  g+=`<rect x="${cx-34}" y="${cy+66}" width="68" height="22" rx="3" fill="#2b2118"/><text x="${cx}" y="${cy+82}" class="rd" text-anchor="middle">${f1(p)}</text>`;
  if(prev!=null)g+=needle(cx,cy,118,0,A(prev),"set",2.2);
  g+=needle(cx,cy,120,26,A(p),"main",6);
  g+=`<circle cx="${cx}" cy="${cy}" r="8" fill="url(#brb)" stroke="#5e4318"/>`+glass(cx,cy,132);
  return `<svg viewBox="0 0 300 300" role="img" aria-label="気圧計 ${f1(p)}ヘクトパスカル">${g}</svg>`;
}
function thermoSVG(t,dp){
  const top=34,bot=250,lo=-10,hi=40,Y=v=>bot-(Math.max(lo,Math.min(hi,v))-lo)/(hi-lo)*(bot-top);
  let g=`<defs><linearGradient id="tb" x1="0" x2="1"><stop offset="0" stop-color="#e9dcbc"/><stop offset=".5" stop-color="#f8f0dc"/><stop offset="1" stop-color="#e0cfa6"/></linearGradient>
    <linearGradient id="tg" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".05"/><stop offset=".35" stop-color="#fff" stop-opacity=".45"/><stop offset=".55" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
  <rect x="6" y="6" width="128" height="288" rx="10" fill="#7a5530"/><rect x="12" y="12" width="116" height="276" rx="7" fill="url(#tb)"/>
  <circle cx="70" cy="22" r="3.2" fill="#b8893b"/><circle cx="70" cy="280" r="3.2" fill="#b8893b"/>`;
  for(let v=lo;v<=hi;v+=2){const mj=v%10===0,y=Y(v);g+=`<line x1="${mj?44:50}" x2="60" y1="${y}" y2="${y}" stroke="#2b2118" stroke-width="${mj?1.4:0.7}"/>`;if(mj)g+=`<text x="40" y="${y+4}" class="rn" text-anchor="end">${v}</text>`}
  [14,32,50,68,86,104].forEach(F=>{const y=Y((F-32)*5/9);g+=`<line x1="80" x2="88" y1="${y}" y2="${y}" stroke="#2b2118" stroke-width="1"/><text x="92" y="${y+4}" class="rn sm">${F}</text>`});
  g+=`<text x="40" y="26" class="rs" text-anchor="end">℃</text><text x="94" y="26" class="rs">℉</text>`;
  g+=`<rect x="64" y="${top-8}" width="12" height="${bot-top+18}" rx="6" fill="#fffaf0" stroke="#b9a77d"/>`;
  g+=`<g class="rmerc" style="transform-origin:70px ${bot+10}px;transform:scaleY(0)" data-scale="${(bot+10-Y(t))/(bot+10-top+4)}"><rect x="67" y="${top-4}" width="6" height="${bot+10-top+4}" fill="#a8321e"/></g>`;
  g+=`<circle cx="70" cy="${bot+16}" r="13" fill="#a8321e"/><circle cx="66" cy="${bot+12}" r="4" fill="#fff" opacity=".45"/>`;
  g+=`<rect x="64" y="${top-8}" width="12" height="${bot-top+18}" rx="6" fill="url(#tg)"/>`;
  if(dp!=null){const y=Y(dp);g+=`<polygon points="78,${y} 86,${y-5} 86,${y+5}" fill="#2c4f7c"/>`}
  return `<svg viewBox="0 0 140 300" role="img" aria-label="温度計 ${f1(t)}度、露点${dp!=null?Math.round(dp):"不明"}度">${g}</svg>`;
}
function hygroSVG(h){
  const cx=100,cy=104,A=v=>-120+v/100*240;
  let g=bezel(cx,cy,96,"h");
  const band=(a,b,col)=>{const [x1,y1]=RP(cx,cy,70,A(a)),[x2,y2]=RP(cx,cy,70,A(b));return `<path d="M${x1} ${y1} A70 70 0 ${A(b)-A(a)>180?1:0} 1 ${x2} ${y2}" stroke="${col}" stroke-width="9" fill="none" opacity=".8"/>`};
  g+=band(0,40,"#c99a2e")+band(40,65,"#4f6b2d")+band(65,100,"#2c4f7c");
  for(let v=0;v<=100;v+=5){const mj=v%20===0,[x1,y1]=RP(cx,cy,mj?74:78,A(v)),[x2,y2]=RP(cx,cy,84,A(v));g+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#2b2118" stroke-width="${mj?1.5:.7}"/>`;if(mj){const [x,y]=RP(cx,cy,56,A(v));g+=`<text x="${x}" y="${y+4}" class="rn sm" text-anchor="middle">${v}</text>`}}
  [[20,"乾燥"],[52,"快適"],[82,"多湿"]].forEach(([v,t])=>{const [x,y]=RP(cx,cy,38,A(v));g+=`<text x="${x}" y="${y+4}" class="rz sm" text-anchor="middle">${t}</text>`});
  g+=`<text x="${cx}" y="${cy+44}" class="rt sm" text-anchor="middle">湿 度 計</text><text x="${cx}" y="${cy+62}" class="rv" text-anchor="middle">${Math.round(h)}%</text>`;
  g+=needle(cx,cy,78,16,A(h),"main",4.5)+`<circle cx="${cx}" cy="${cy}" r="6" fill="url(#brh)" stroke="#5e4318"/>`+glass(cx,cy,86);
  return `<svg viewBox="0 0 200 200" role="img" aria-label="湿度計 ${Math.round(h)}パーセント">${g}</svg>`;
}
function windSVG(ms,dir){
  const cx=100,cy=100;let g=bezel(cx,cy,96,"w");
  for(let i=0;i<32;i++){const mj=i%2===0,[x1,y1]=RP(cx,cy,mj?74:78,i*11.25),[x2,y2]=RP(cx,cy,84,i*11.25);g+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#2b2118" stroke-width="${mj?1.2:.6}"/>`}
  const star=(r1,r2,n,rot,fill)=>{let pts=[];for(let i=0;i<n*2;i++){const [x,y]=RP(cx,cy,i%2?r2:r1,rot+i*180/n);pts.push(x.toFixed(1)+","+y.toFixed(1))}return `<polygon points="${pts.join(" ")}" fill="${fill}" stroke="#2b2118" stroke-width=".6"/>`};
  g+=star(46,12,4,45,"#e3d3ac")+star(62,14,4,0,"#c9b07a");
  [["北",0,"#a8321e"],["東",90,"#2b2118"],["南",180,"#2b2118"],["西",270,"#2b2118"]].forEach(([t,d,c])=>{const [x,y]=RP(cx,cy,68,d);g+=`<text x="${x}" y="${y+5}" class="rz" text-anchor="middle" style="fill:${c}">${t}</text>`});
  // 風が吹いてくる方向を矢の先で示す
  g+=`<g class="rneedle main" data-deg="${dir}" style="transform-origin:${cx}px ${cy}px"><polygon points="${cx},${cy-74} ${cx+7},${cy-56} ${cx+2},${cy-56} ${cx+2},${cy+50} ${cx+9},${cy+66} ${cx},${cy+58} ${cx-9},${cy+66} ${cx-2},${cy+50} ${cx-2},${cy-56} ${cx-7},${cy-56}" fill="#2b2118"/></g>`;
  g+=`<circle cx="${cx}" cy="${cy}" r="6" fill="url(#brw)" stroke="#5e4318"/>`+glass(cx,cy,86);
  return `<svg viewBox="0 0 200 200" role="img" aria-label="${dirJ(dir)}の風 毎秒${f1(ms)}メートル">${g}</svg>`;
}
function renderRetro(main){
  const c=main.current,h=main.hourly,d=main.daily,ni=nowIdx(main);
  const p=c.pressure_msl, prev=h.pressure_msl[ni-3]??null, dlt=prev!=null?p-prev:0;
  const [bf,bn]=beaufort(c.wind_speed_10m||0);
  const tend=dlt<=-1?"下がっています":dlt>=1?"上がっています":"ほぼ変わりません";
  const forecast=dlt<=-2?"天気は下り坂":dlt>=2?"天気は回復に向かう":p<1000?"雨になりやすい気圧":p>1020?"安定した晴れ模様":"大きな変化なし";
  $("retroBaro").innerHTML=barometerSVG(p,prev);
  $("retroBaroCap").innerHTML=`<b>${f1(p)}</b> hPa　3時間前より ${dlt>=0?"+":"−"}${f1(Math.abs(dlt))}（${tend}）<br><span>金の針＝3時間前　「${forecast}」</span>`;
  $("retroThermo").innerHTML=thermoSVG(c.temperature_2m,c.dew_point_2m);
  $("retroThermoCap").innerHTML=`気温 <b>${f1(c.temperature_2m)}</b>℃<br><span>体感 ${R(c.apparent_temperature)}℃ ・ <b style="font-size:inherit;color:#9cc3f0">◀</b>露点 ${R(c.dew_point_2m)}℃</span>`;
  $("retroHygro").innerHTML=hygroSVG(c.relative_humidity_2m);
  $("retroHygroCap").innerHTML=`湿度 <b>${R(c.relative_humidity_2m)}</b>%`;
  $("retroWind").innerHTML=windSVG(c.wind_speed_10m||0,c.wind_direction_10m||0);
  $("retroWindCap").innerHTML=`${dirJ(c.wind_direction_10m)}の風 <b>${f1(c.wind_speed_10m||0)}</b>m/s<br><span>風力${bf}（${bn}）</span>`;
  const line=i=>`${esc(wmo(d.weather_code[i])[0])}　最高 ${R(d.temperature_2m_max[i])}℃ ／ 最低 ${R(d.temperature_2m_min[i])}℃　降水 ${d.precipitation_probability_max[i]??"—"}%`;
  const now=new Date(); const wd="日月火水木金土";
  $("retroCard").innerHTML=`<div class="rc-h">天 気 予 報</div>
    <div class="rc-d">${now.getFullYear()}年${now.getMonth()+1}月${now.getDate()}日（${wd[now.getDay()]}）${String(now.getHours()).padStart(2,"0")}時${String(now.getMinutes()).padStart(2,"0")}分</div>
    <div class="rc-l"><span>本日</span>${line(0)}</div><div class="rc-l"><span>明日</span>${line(1)}</div>
    <div class="rc-l"><span>いま</span>${esc(wmo(c.weather_code)[0])}　${f1(c.temperature_2m)}℃　${f1(p)}hPa</div>
    <div class="rc-f">― <span id="retroPlace">${esc(cur().name)}</span> ―</div>`;
  if(retroVisible())swingNeedles();
}
function retroVisible(){const el=document.querySelector(".a-retro");return el&&el.offsetParent!==null}
function swingNeedles(){
  const els=document.querySelectorAll(".a-retro .rneedle,.a-retro .rmerc");
  els.forEach(el=>{el.style.transition="none";el.style.transform=el.classList.contains("rmerc")?"scaleY(0)":"rotate(-135deg)";});
  requestAnimationFrame(()=>requestAnimationFrame(()=>els.forEach(el=>{el.style.transition="";el.style.transform=el.classList.contains("rmerc")?`scaleY(${el.dataset.scale})`:`rotate(${el.dataset.deg}deg)`;})));
}

/* ---------- 下部タブ ---------- */
