"use strict";
/* ---------- 案8 レトロを山小屋風に：窓の外の山・ウェザーハウス・道しるべ・小屋の黒板 ---------- */
const hutDate=s=>new Date(s.length===16?s+":00":s);
function hutSpan(min){if(min<0)return "—";if(min<60)return `${Math.max(1,Math.round(min/5)*5||1)}分`;const h=Math.floor(min/60),m=Math.round((min%60)/10)*10;
  return h>=48?`${Math.floor(h/24)}日以上先`:`${h}時間${m&&m<60?m+"分":""}`;}
// 時間帯：朝（日の出から2時間）・昼・夕（日の入り前1時間〜後30分）・夜
function hutPhase(main){
  const d=main.daily,now=hutDate(main.current.time),i=d.time.indexOf(main.current.time.slice(0,10));
  if(i<0||!d.sunrise||!d.sunset)return main.current.is_day?"day":"night";
  const sr=hutDate(d.sunrise[i]),ss=hutDate(d.sunset[i]),m=60000;
  if(now<sr-30*m||now>ss.getTime()+30*m)return "night";
  if(now<sr.getTime()+120*m)return "dawn";
  if(now>ss-60*m)return "dusk";
  return "day";
}
const HUT_SKY={
  day:{sun:["#8FCBEF","#E2F2FD","#7D8FA3","#4F7A3E"],part:["#9DC6E3","#E4EEF5","#7A8A9C","#4E7340"],cloud:["#A9B6C1","#D9DFE4","#6E7C89","#4A6340"],rain:["#76838F","#B3BCC4","#55626F","#3E5534"],snow:["#AEB9C4","#E8EDF2","#8C98A6","#E3EAF1"],storm:["#4E5866","#8A939C","#434D58","#33482C"]},
  dawn:{sun:["#F5B98B","#FCE7C8","#8A7E94","#4D6B42"],part:["#E9B795","#F6E2CC","#857D8F","#4B6640"],cloud:["#B8A9A6","#E1D7CF","#76727C","#475E3E"],rain:["#7E7F88","#B9B5B4","#5A5E68","#3C5234"],snow:["#C4B9BE","#EDE6E6","#8E8B98","#E3E7EE"],storm:["#5A5560","#8F8890","#45434E","#33462C"]},
  dusk:{sun:["#E8875E","#F9CF8E","#6A5D78","#3F5A37"],part:["#D98466","#F1C69A","#665B74","#3D5636"],cloud:["#9C8A8E","#D3C2B6","#5D5866","#3B5034"],rain:["#6B6872","#A9A2A2","#4E4F5A","#344A2F"],snow:["#A39BA8","#DCD3D6","#77738A","#D9E0EA"],storm:["#4C4552","#7F7580","#3D3946","#2E4229"]},
  night:{sun:["#0F1A33","#2A3B66","#26304D","#1F3324"],part:["#142039","#33426A","#283250","#1F3324"],cloud:["#1E2433","#3A4256","#2A3040","#1E2E22"],rain:["#1A2029","#353D4A","#262C36","#1C2A20"],snow:["#1B2440","#3A4877","#2C3555","#C9D3DF"],storm:["#14181F","#2C323C","#22272F","#18241B"]},
};
// 窓の景色のアニメーション：雲が流れ、雨や雪が降り、星がまたたく（動きを減らす設定では止まる）
function hutFx(o){
  const rnd=i=>{const x=Math.sin(i*12.9898)*43758.5453;return x-Math.floor(x);};
  let back="",front="";
  if(o.stars)back+=`<g fill="#fff">${[[40,20,1.4],[96,34,1.2],[150,14,1.6],[212,30,1.2],[318,18,1.4],[236,52,1.1],[18,46,1],[182,44,1],[280,40,1.2],[66,8,1]].map(([x,y,r],i)=>`<circle class="hw-star" style="animation-delay:${(i*0.73%3).toFixed(2)}s" cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g>`;
  if(o.sun)back+=`<circle class="hw-halo" cx="${o.sx}" cy="${o.sy}" r="28" fill="${o.sc}"/><circle cx="${o.sx}" cy="${o.sy}" r="16" fill="${o.sc}"/>`;
  if(o.bird)back+=`<g class="hw-bird"><path class="hw-wing" d="M0 0 q4 -4 8 0 q4 -4 8 0" stroke="#2f3a44" stroke-width="1.4" fill="none" stroke-linecap="round"/><path class="hw-wing" style="animation-delay:.2s" d="M22 8 q3 -3 6 0 q3 -3 6 0" stroke="#2f3a44" stroke-width="1.2" fill="none" stroke-linecap="round"/></g>`;
  if(o.cloud){const cl=(x,y,s)=>`<ellipse cx="${x}" cy="${y}" rx="${44*s}" ry="${12*s}"/><ellipse cx="${x+26*s}" cy="${y-6*s}" rx="${26*s}" ry="${11*s}"/>`;
    const lay=(arr,cls,op)=>`<g class="hw-cloud ${cls}" fill="#fff" opacity="${op}">${[0,342].map(dx=>arr.map(([x,y,s])=>cl(x+dx,y,s)).join("")).join("")}</g>`;
    back+=lay(o.part?[[70,30,1]]:[[70,24,1],[236,26,1.1]],"",o.cloudOp)+(o.part?"":lay([[150,12,.7],[310,16,.6]],"slow",o.cloudOp*.7));}
  if(o.rain){let d="";for(let i=0;i<70;i++){const x=rnd(i)*420,y=-150+rnd(i+99)*300;d+=`M${x.toFixed(0)} ${y.toFixed(0)} l-6 16 `;}
    front+=`<g class="hw-rain" stroke="#D7E3EE" stroke-width="1.4" opacity=".8"><path d="${d}"/></g>`;}
  if(o.snow)[[0,2.2,"a"],[50,1.5,"b"]].forEach(([off,r,c])=>{let s="";for(let i=0;i<34;i++){const x=rnd(i+off)*360-10,y=-150+rnd(i+off+300)*300;s+=`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r}"/>`;}
    front+=`<g class="hw-snow ${c}" fill="#fff">${s}</g>`;});
  return {back,front};
}
function hutWindow(main){
  const ph=hutPhase(main),k=wmo(main.current.weather_code)[1],[s1,s2,mt,hl]=HUT_SKY[ph][k]||HUT_SKY[ph].cloud;
  const sun=(k==="sun"||k==="part")&&ph!=="night",moon=ph==="night"&&(k==="sun"||k==="part"),stars=ph==="night"&&k!=="rain"&&k!=="storm"&&k!=="cloud";
  const rain=k==="rain"||k==="storm",snow=k==="snow",cloud=k==="part"||k==="cloud"||rain||snow;
  const sunY=ph==="dawn"||ph==="dusk"?58:34,sunX=ph==="dusk"?60:ph==="dawn"?290:262;
  const fx=hutFx({stars,sun,sx:sunX,sy:sunY,sc:ph==="day"?"#FFE08A":"#FFC27A",bird:sun&&ph!=="night",cloud,part:k==="part",cloudOp:rain?.35:k==="part"?.85:.6,rain,snow});
  fx.back=fx.back.replace(/(<g class="hw-cloud)/,"<!--c-->$1");if(!fx.back.includes("<!--c-->"))fx.back+="<!--c-->";
  const label=`窓の外：${{dawn:"朝",day:"昼",dusk:"夕方",night:"夜"}[ph]}・${wmo(main.current.weather_code)[0]}`;
  return `<svg viewBox="0 0 342 150" preserveAspectRatio="none" role="img" aria-label="${label}"><defs><linearGradient id="hsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient></defs>
    <rect width="342" height="150" fill="url(#hsky)"/>
    ${fx.back.split("<!--c-->")[0]}${moon?`<path d="M268 22a14 14 0 1 0 12 22a11 11 0 0 1-12-22z" fill="#F4E7B8"/>`:""}
    ${fx.back.split("<!--c-->")[1]||""}
    <path d="M0 118 L48 70 L78 92 L128 40 L170 84 L206 58 L250 96 L292 62 L342 104 L342 150 L0 150 Z" fill="${mt}"/>
    <path d="M128 40 L114 56 L124 54 L132 60 L142 52 Z M292 62 L282 74 L292 72 L300 76 Z M48 70 L40 80 L50 78 L56 82 Z" fill="${ph==="night"?"#B9C3D3":"#F7F9FB"}"/>
    <path d="M0 132 L60 118 L130 128 L210 116 L290 126 L342 120 L342 150 L0 150 Z" fill="${hl}"/>
    ${fx.front}
    <rect x="168" y="0" width="6" height="150" fill="#3B2312"/><rect x="0" y="72" width="342" height="5" fill="#3B2312"/>
    <path d="M10 0 L70 0 L18 150 L-40 150 Z" fill="#fff" opacity=".10"/><path d="M190 0 L215 0 L170 150 L145 150 Z" fill="#fff" opacity=".07"/></svg>`;
}
// ウェザーハウス：湿度65%以上で傘の男性、未満で女性が外に出る
function hutHouse(h){
  const wet=h>=65,dim=.12;
  return `<svg viewBox="0 0 150 164" role="img" aria-label="ウェザーハウス：湿度${R(h)}%、${wet?"湿っているので傘の男性が出ている":"乾いているので女性が出ている"}">
    <defs><linearGradient id="hroof" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8A5630"/><stop offset="1" stop-color="#4A2A14"/></linearGradient></defs>
    <path d="M6 66 L75 8 L144 66 Z" fill="url(#hroof)" stroke="#2E190B" stroke-width="2"/><g stroke="#2E190B" stroke-width="1" opacity=".5"><path d="M24 54 L75 14 M44 60 L75 30 M75 14 L126 54 M75 30 L106 60"/></g>
    <rect x="20" y="62" width="110" height="94" fill="#E9D6B4" stroke="#3E2412" stroke-width="2"/><g stroke="#C8B28C" stroke-width="1"><path d="M20 80 H130 M20 98 H130 M20 116 H130 M20 134 H130"/></g><path d="M22 70 h106" stroke="#7A4A26" stroke-width="4"/>
    <path d="M34 156 V112 a16 16 0 0 1 32 0 V156 Z M84 156 V112 a16 16 0 0 1 32 0 V156 Z" fill="#3E2412"/>
    <circle cx="75" cy="44" r="7" fill="#F4EAD2" stroke="#B8893B" stroke-width="2"/><text x="75" y="47.5" font-size="8" text-anchor="middle" fill="#2B2118" font-family="Cormorant Garamond,serif" font-weight="600">${R(h)}</text>
    <g class="hut-fig" opacity="${wet?dim:1}" style="transform:translateY(${wet?4:0}px)"><circle cx="50" cy="114" r="6" fill="#F2C9A0"/><path d="M42 148 L50 120 L58 148 Z" fill="#C8323A"/><rect x="40" y="134" width="20" height="3" fill="#fff"/></g>
    <g class="hut-fig" opacity="${wet?1:dim}" style="transform:translateY(${wet?0:4}px)"><circle cx="100" cy="114" r="6" fill="#F2C9A0"/><rect x="94" y="121" width="12" height="27" fill="#2F4A6B"/><path d="M84 108 a16 9 0 0 1 32 0 Z" fill="#14222C"/><line x1="100" y1="108" x2="100" y2="124" stroke="#14222C" stroke-width="1.5"/></g></svg>`;
}
// 道しるべ：次の雨（いま降っていれば止むまで）と、日の入り／日の出まで
function hutSigns(main){
  const h=main.hourly,now=hutDate(main.current.time),kind=(main.current.temperature_2m??9)<=1?"雪":"雨",out=[];
  const s=nowcastSlots(main),wetNow=s.length?s[0].mm>=NC_WET:(main.current.precipitation||0)>0;
  const wetH=i=>(h.precipitation[i]??0)>=0.5||(h.precipitation_probability[i]??0)>=60;
  const nk=main.current.time.slice(0,13);let ni=h.time.findIndex(t=>t.slice(0,13)===nk);if(ni<0)ni=0;
  if(wetNow){const k=s.findIndex(x=>x.mm<NC_WET);let min;
    if(k>=0){const [hh,mm]=s[k].start.split(":").map(Number);const t=new Date(now);t.setHours(hh,mm,0,0);if(t<now)t.setDate(t.getDate()+1);min=(t-now)/60000;}
    else{const j=h.time.findIndex((t,i)=>i>ni&&!wetH(i));min=j<0?99999:(hutDate(h.time[j])-now)/60000;}
    out.push([`${kind}がやむまで`,hutSpan(min)]);}
  else{const k=s.findIndex(x=>x.mm>=NC_WET);let min;
    if(k>=0){const [hh,mm]=s[k].start.split(":").map(Number);const t=new Date(now);t.setHours(hh,mm,0,0);if(t<now)t.setDate(t.getDate()+1);min=(t-now)/60000;}
    else{const j=h.time.findIndex((t,i)=>i>ni&&wetH(i));min=j<0?99999:(hutDate(h.time[j])-now)/60000-30;}
    out.push([`次の${kind}まで`,min>=99999?"8日以上先":hutSpan(Math.max(5,min))]);}
  const d=main.daily;if(d.sunset&&d.sunrise){const i=d.time.indexOf(main.current.time.slice(0,10));
    if(i>=0){const ss=hutDate(d.sunset[i]),sr=hutDate(d.sunrise[i]);
      if(now<sr)out.push(["日の出まで",hutSpan((sr-now)/60000)]);
      else if(now<ss)out.push(["日没まで",hutSpan((ss-now)/60000)]);
      else if(d.sunrise[i+1])out.push(["日の出まで",hutSpan((hutDate(d.sunrise[i+1])-now)/60000)]);}}
  return out;
}
// 小屋番のひと言：HUT_LINES（hut-lines.js）の条件を上から調べる
function hutQuote(main){
  const c=main.current,h=main.hourly,d=main.daily,k=wmo(c.weather_code)[1],s=nowcastSlots(main);
  const nk=c.time.slice(0,13);let ni=h.time.findIndex(t=>t.slice(0,13)===nk);if(ni<0)ni=0;
  const p3=h.pressure_msl[ni+3],snowy=k==="snow"||(c.temperature_2m??9)<=1;
  const wetNow=s.length?s[0].mm>=NC_WET:(c.precipitation||0)>0;
  const gust=Math.max(0,...(h.wind_gusts_10m||h.wind_speed_10m).slice(ni,ni+6).filter(v=>v!=null));
  const cond={"いま雪":wetNow&&snowy,"いま雨":wetNow&&!snowy,"雨が近い":!wetNow&&s.some(x=>x.mm>=NC_WET),
    "気圧が下がる":p3!=null&&c.pressure_msl-p3>=2,"強風":gust>=10,"冷え込む":(d.temperature_2m_min[1]??9)<=3,
    "暑い":(d.temperature_2m_max[0]??0)>=30,"蒸し暑い":(c.dew_point_2m??0)>=20,"よく晴れる":k==="sun"&&!!c.is_day,
    "夜":!c.is_day,"くもり":k==="cloud"||k==="part","いつも":true};
  const day=+c.time.slice(8,10);
  for(const [name] of HUT_LINES){if(!cond[name])continue;const all=HUT_LINES.filter(x=>x[0]===name);return all[day%all.length][1];}
  return "";
}
function renderHut(main){
  if(!$("hutWindow"))return;
  const k=wmo(main.current.weather_code)[1],t=main.current.temperature_2m??15;
  const pw=k==="rain"||k==="storm"?"rain":k==="snow"?"snow":(k==="sun"||k==="part")&&main.current.is_day?(t>=25?"hot":"sun"):"cloud";
  $("hutWindow").innerHTML=hutWindow(main)+hutPanda({wx:pw,night:hutPhase(main)==="night"});
  $("hutHouse").innerHTML=hutHouse(main.current.relative_humidity_2m??50);
  $("hutHouseCap").textContent=`ウェザーハウス　湿度 ${R(main.current.relative_humidity_2m)}%`;
  $("hutSigns").innerHTML=hutSigns(main).map(([a,b])=>`<div class="sign"><span>${esc(a)}</span><span>${esc(b)}</span></div>`).join("");
  const d=main.daily,day=i=>`${esc(wmo(d.weather_code[i])[0])} ${R(d.temperature_2m_max[i])}°/${R(d.temperature_2m_min[i])}°`;
  $("hutQuote").textContent=hutQuote(main);
  $("hutDays").innerHTML=`本日 ${day(0)}　／　明日 ${day(1)}${typeof normText==="function"&&normText(main)?`<br>${esc(normText(main))}`:""}`;
}
