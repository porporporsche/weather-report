"use strict";
/* ---------- パンダをタップしたときの反応 ---------- */
const PANDA_LINES={
  rain:["雨、たのしいね！","長靴ぴちゃぴちゃ","かっぱ、にあう？"],
  snow:["さむいね〜","雪だるまできたよ","マフラーぬくぬく"],
  hot:["あついね〜","かき氷たべたい","ぼうし、にあう？"],
  sun:["いいお天気！","おさんぽ行こ","お花つけたよ"],
  cloud:["くもりもすき","笹おいしいよ","あそぼ！"],
  night:["むにゃ…","まだねむい…","おやすみ…"],
};
// お酒の場面のせりふ（3回に1回のタップ）
const DRINK_LINES={whisky:["ウイスキー、だいすき♡","この香り、たまらない","ぎゅーっ♡"],champagne:["かんぱーい！","しゅわしゅわ〜","今日もおつかれさま"],sake:["ぷはー、しみる〜","熱燗もいいね","もう一杯だけ…"]};
let PD_LAST="",PD_N=0,PD_T=0,PD_D=Math.floor(Math.random()*3);
const PD_DRINKS=["whisky","champagne","sake"];
function pandaReact(svg){
  const night=svg.classList.contains("pd-night"),lines=PANDA_LINES[night?"night":svg.dataset.wx]||PANDA_LINES.cloud;
  PD_N++;let r=night?"sleepy":["jump","spin","talk"].filter(x=>x!==PD_LAST)[Math.floor(Math.random()*2)],drink="";
  if(PD_N%3===0){r="drink";drink=night?"sake":PD_DRINKS[PD_D++%PD_DRINKS.length];}
  else if(!night&&PD_N%5===0)r="love";
  PD_LAST=r;svg.dataset.drink=drink;
  const say=r==="drink"?(night?"寝る前に一杯…":DRINK_LINES[drink][Math.floor(Math.random()*DRINK_LINES[drink].length)]):r==="love"?"だいすき！":lines[Math.floor(Math.random()*lines.length)];
  const t=svg.querySelector(".pd-say-text"),box=svg.querySelector(".pd-say-box");
  if(t&&box){t.textContent=say;const fs=r==="drink"&&say.length>8?9:10;t.setAttribute("font-size",fs);const w=Math.max(36,say.length*(fs+.2)+16);let x=Math.min(66-w/2,74-w*.35);if(r==="drink")x=Math.max(8,Math.min(x,128-w));box.setAttribute("width",w.toFixed(1));box.setAttribute("x",x.toFixed(1));t.setAttribute("x",(x+w/2).toFixed(1));}
  svg.classList.remove("pd-react","pd-react-jump","pd-react-spin","pd-react-talk","pd-react-love","pd-react-sleepy","pd-react-drink");
  void svg.getBoundingClientRect();
  svg.classList.add("pd-react","pd-react-"+r);
  clearTimeout(PD_T);PD_T=setTimeout(()=>svg.classList.remove("pd-react","pd-react-"+r),r==="drink"?2800:2000);
  try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}
}
document.addEventListener("click",e=>{const s=e.target.closest&&e.target.closest(".hut-panda");if(s)pandaReact(s);});
document.addEventListener("keydown",e=>{const s=e.target;if((e.key==="Enter"||e.key===" ")&&s&&s.classList&&s.classList.contains("hut-panda")){e.preventDefault();pandaReact(s);}});
