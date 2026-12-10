"use strict";
/* ---------- 案1 次の1時間の雨：15分ごとの降水から、文と時計の図を作る ---------- */
// minutely_15 の各値は「その時刻までの15分間」の降水量。いまを含む枠から8枠（2時間）を見る
function nowcastSlots(main){
  const m=main&&main.minutely_15; if(!m||!m.precipitation||!m.time)return [];
  const now=main.current.time.slice(0,16);
  let i=m.time.findIndex(t=>t>now); if(i<0)return [];
  return m.time.slice(i,i+8).map((t,k)=>{const d=new Date(t+":00");d.setMinutes(d.getMinutes()-15);
    return {start:`${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`,min:d.getMinutes(),mm:m.precipitation[i+k]};});
}
const NC_WET=0.1; // 15分で0.1mm（1時間あたり0.4mm）以上を「雨」とする
function nowcastText(main){
  const s=nowcastSlots(main); if(!s.length||s.some(x=>x.mm==null))return null;
  const kind=(main.current.temperature_2m??9)<=1?"雪":"雨";
  const wet=s.map(x=>x.mm>=NC_WET), mx=Math.max(...s.map(x=>x.mm))*4;
  const power=mx>=10?"強い":mx>=5?"やや強い":mx<1?"弱い":"";
  const sub=wet.some(Boolean)?`最大 ${mx.toFixed(1)}mm/時の${power}${kind}`:"";
  if(!wet.some(Boolean))return {state:"none",text:`この先2時間、${kind}の予報はありません`,sub,slots:s};
  if(wet[0]){const k=wet.indexOf(false);
    return {state:k<0?"long":"now",text:k<0?`いま${kind}が降っています。2時間ほど続く見込み`:`いま${kind}が降っています。${s[k].start}ごろに止む見込み`,sub,slots:s};}
  const a=wet.indexOf(true),b=wet.indexOf(false,a);
  return {state:"start",text:b<0?`${s[a].start}ごろに降り出し、2時間以上続く見込み`:`${s[a].start}ごろに降り出し、${s[b].start}ごろに止む見込み`,sub,slots:s};
}
// 時計の文字盤：外側の輪＝この先1時間、内側の輪＝1〜2時間後。塗った所が雨
function nowcastClock(r){
  const C=50,arc=(rad,m0)=>{const a0=(m0/60)*2*Math.PI-Math.PI/2,a1=((m0+15)/60)*2*Math.PI-Math.PI/2,g=.04;
    const p=a=>`${(C+rad*Math.cos(a)).toFixed(1)} ${(C+rad*Math.sin(a)).toFixed(1)}`;
    return `M${p(a0+g)}A${rad} ${rad} 0 0 1 ${p(a1-g)}`;};
  const segs=r.slots.map((x,k)=>{const rad=k<4?40:29,op=x.mm<NC_WET?0:x.mm*4>=5?1:x.mm*4>=1?.7:.42;
    return `<path d="${arc(rad,x.min)}" stroke="${op?"var(--rain)":"var(--line)"}" stroke-opacity="${op||1}" stroke-width="9" fill="none"/>`;}).join("");
  const nowMin=r.nowMin, ha=(nowMin/60)*2*Math.PI-Math.PI/2;
  const ticks=[0,15,30,45].map(m=>{const a=(m/60)*2*Math.PI-Math.PI/2;return `<text x="${(C+49*Math.cos(a)).toFixed(1)}" y="${(C+49*Math.sin(a)+3).toFixed(1)}" font-size="8" text-anchor="middle" fill="var(--muted)">${m}</text>`;}).join("");
  return `<svg viewBox="-4 -4 108 108" width="96" height="96" role="img" aria-label="${esc(r.text)}">${segs}${ticks}
    <line x1="${C}" y1="${C}" x2="${(C+21*Math.cos(ha)).toFixed(1)}" y2="${(C+21*Math.sin(ha)).toFixed(1)}" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/><circle cx="${C}" cy="${C}" r="3" fill="var(--ink)"/></svg>`;
}
function renderNowcast(main){
  const r=nowcastText(main), el=$("nowcast"); if(!el)return;
  el.classList.toggle("nc-empty",!r); if(!r)return;
  el.dataset.state=r.state; r.nowMin=MOCK?+main.current.time.slice(14,16):new Date().getMinutes();
  $("ncText").textContent=r.text;
  $("ncSub").textContent=[r.sub,"外側の輪：この先1時間　内側：1〜2時間後"].filter(Boolean).join(" ・ ");
  $("ncClock").innerHTML=nowcastClock(r);
}
