"use strict";
// 気温・露点・風・雨から0〜100点。目安: 気温8〜15℃、露点10℃以下、風5m/s以下、雨なしが満点
function runScore(t,dp,w,pr,pop){
  let sc=100; const why=[];
  if(t>15){sc-=(t-15)*3.2;} else if(t<5){sc-=(5-t)*2.5;}
  if(dp!=null&&dp>10){sc-=(dp-10)*3;}
  if(w!=null&&w>5){sc-=(w-5)*4;}
  if(pr!=null&&pr>=2){sc-=45;} else if(pr!=null&&pr>=0.2){sc-=25;}
  else if(pop!=null&&pop>=60){sc-=10;}
  return Math.max(0,Math.min(100,Math.round(sc)));
}
const runLevel=sc=>sc>=80?["最適","s4","var(--r4)"]:sc>=60?["良好","s3","var(--r3)"]:sc>=40?["まずまず","s2","var(--r2)"]:["不向き","s1","var(--r1)"];
// 気温＋露点（°F換算の合計）によるペース調整の目安
function paceAdj(t,dp){
  if(t==null||dp==null)return null;
  const sum=(t*9/5+32)+(dp*9/5+32);
  const tbl=[[100,"調整不要"],[110,"0〜0.5%遅く"],[120,"0.5〜1%遅く"],[130,"1〜2%遅く"],[140,"2〜3%遅く"],[150,"3〜4.5%遅く"],[160,"4.5〜6%遅く"],[170,"6〜8%遅く"],[180,"8〜10%遅く"]];
  for(const [lim,txt] of tbl) if(sum<=lim) return {txt,sum:Math.round(sum)};
  return {txt:"強度の高い練習は避ける",sum:Math.round(sum)};
}
function wear(feel){
  const x=feel+10; // 走ると体感は約10℃上がる
  if(x>=24)return "ノースリーブ・短パン";
  if(x>=18)return "半袖・短パン";
  if(x>=13)return "半袖＋アームカバー または 薄手長袖";
  if(x>=8)return "長袖・タイツ";
  if(x>=3)return "長袖＋ウインドブレーカー・手袋";
  return "防寒ウェア・手袋・ネックウォーマー";
}
function renderRun(main){
  const c=main.current,h=main.hourly;
  const nowKey=c.time.slice(0,13); let ni=h.time.findIndex(t=>t.slice(0,13)===nowKey); if(ni<0)ni=0;
  const g=(k,i)=>h[k]?h[k][i]:null;
  const sc=runScore(c.temperature_2m,c.dew_point_2m,c.wind_speed_10m,c.precipitation,g("precipitation_probability",ni));
  const [lab,,col]=runLevel(sc);
  $("runScore").innerHTML=`${sc}<small>/100</small>`;
  $("runLab").textContent=lab; $("runLab").style.background=col;
  const chip=(cls,txt)=>`<span class="why ${cls}">${txt}</span>`;
  const t=c.temperature_2m,dp=c.dew_point_2m,w=c.wind_speed_10m;
  let why="";
  why+=chip(t>22||t<0?"bad":t>15||t<5?"warn":"ok",`気温 <b>${R(t)}°</b>`);
  why+=chip(dp>18?"bad":dp>12?"warn":"ok",`露点 <b>${R(dp)}°</b>`);
  why+=chip(w>9?"bad":w>5?"warn":"ok",`風 ${dirJ(c.wind_direction_10m)} <b>${w!=null?w.toFixed(1):"—"}</b>m/s`);
  why+=chip(c.precipitation>=0.2?"bad":(g("precipitation_probability",ni)>=50?"warn":"ok"),c.precipitation>=0.2?`雨 <b>${c.precipitation}</b>mm`:`降水確率 <b>${g("precipitation_probability",ni)??"—"}</b>%`);
  $("runWhy").innerHTML=why;
  const notes=[];
  if(dp>18)notes.push("露点が高く汗が乾きにくい状態です。こまめな給水を。");
  else if(dp>12)notes.push("やや蒸します。いつもより給水を多めに。");
  if(t<5)notes.push("冷えます。ウォームアップを長めに。");
  if(w>7)notes.push("風が強めです。往路を向かい風にすると帰りが楽です。");
  if(c.precipitation>=0.2)notes.push("雨が降っています。路面の滑りに注意。");
  $("runNote").textContent=notes.join(" ")||"走るのにちょうど良いコンディションです。";
  // 24時間ストリップ
  const idx=[];for(let i=ni;i<Math.min(h.time.length,ni+24);i++)idx.push(i);
  const scores=idx.map(i=>runScore(g("temperature_2m",i),g("dew_point_2m",i),g("wind_speed_10m",i),g("precipitation",i),g("precipitation_probability",i)));
  // 2時間の平均が最も高い枠を2つ（重ならないように）
  const win=[];for(let k=0;k<scores.length-1;k++)win.push([k,(scores[k]+scores[k+1])/2]);
  win.sort((a,b)=>b[1]-a[1]); const best=[];
  for(const [k,v] of win){if(best.every(([b])=>Math.abs(b-k)>=3))best.push([k,v]); if(best.length===2)break;}
  const bestSet=new Set(best.flatMap(([k])=>[k,k+1]));
  $("runStrip").innerHTML=scores.map((v,k)=>{const [l,cls]=runLevel(v);const i=idx[k];return `<span class="${cls}${bestSet.has(k)?" best":""}" title="${h.time[i].slice(11,13)}時 ${v}点（${l}）"></span>`}).join("");
  $("runAxis").innerHTML=idx.map((i,k)=>`<span>${k%3===0?(k===0?"今":+h.time[i].slice(11,13)):""}</span>`).join("");
  const fmtW=([k,v])=>{const a=h.time[idx[k]],b=h.time[idx[k+1]];const day=a.slice(0,10)===c.time.slice(0,10)?"今日":"明日";return `${day} <b>${+a.slice(11,13)}〜${+b.slice(11,13)+1}時</b>（${Math.round(v)}点）`};
  $("runBest").innerHTML=best.length?`おすすめの時間帯：${best.map(fmtW).join("　")}`:"";
  // ヒント
  const pa=paceAdj(t,dp);
  const feel=c.apparent_temperature??t;
  $("runTips").innerHTML=
    `<div class="tip"><span class="label">ペース目安</span><span class="v">${pa?esc(pa.txt):"—"}</span><span class="sub">気温＋露点 ${pa?pa.sum:"—"}°F</span></div>`+
    `<div class="tip"><span class="label">服装</span><span class="v">${esc(wear(feel))}</span><span class="sub">体感${R(feel)}℃＋10℃で判断</span></div>`+
    `<div class="tip"><span class="label">給水</span><span class="v">${dp>18?"15分ごと":dp>12?"20分ごと":t>20?"20分ごと":"30分ごと"}</span><span class="sub">60分超のランで</span></div>`;
}

