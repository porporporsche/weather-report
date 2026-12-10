"use strict";
/* ---------- 山小屋の窓の外のパンダ：遊ぶ → 笹を食べる → 眠る、を30秒でくり返す ----------
   天気で格好が変わる：雨＝雨合羽と長靴で水たまり遊び、雪＝ニット帽とマフラーで雪だるま、
   暑い晴れ＝麦わら帽子、晴れ＝耳に花、夜＝ナイトキャップでずっと眠る */
function hutPanda({wx="cloud",night=false}={}){
  const K="#26221f",W="#fbfaf6",line=`stroke="${K}" stroke-width="1.1"`;
  // 共通の体（座った姿）
  const ears=`<circle cx="46.5" cy="17" r="5.2" fill="${K}"/><circle cx="73.5" cy="17" r="5.2" fill="${K}"/>`;
  const body=`<ellipse cx="60" cy="74" rx="27" ry="3" fill="#000" opacity=".18"/>
    <ellipse cx="45" cy="68" rx="8.5" ry="5.5" fill="${K}"/><ellipse cx="75" cy="68" rx="8.5" ry="5.5" fill="${K}"/>
    <ellipse cx="60" cy="54" rx="21" ry="17" fill="${W}" ${line}/>`;
  const head=`<circle cx="60" cy="31" r="16" fill="${W}" ${line}/>
    <ellipse cx="53" cy="31" rx="4.3" ry="5.6" fill="${K}" transform="rotate(-22 53 31)"/><ellipse cx="67" cy="31" rx="4.3" ry="5.6" fill="${K}" transform="rotate(22 67 31)"/>
    <ellipse cx="60" cy="37" rx="2.2" ry="1.5" fill="${K}"/><circle cx="48.5" cy="38" r="2.6" fill="#f4a3a8" opacity=".55"/><circle cx="71.5" cy="38" r="2.6" fill="#f4a3a8" opacity=".55"/>`;
  const eyesOpen=`<circle cx="53.6" cy="30.6" r="1.7" fill="#fff"/><circle cx="66.4" cy="30.6" r="1.7" fill="#fff"/><circle cx="54" cy="30" r=".6" fill="${K}"/><circle cx="66.8" cy="30" r=".6" fill="${K}"/>`;
  const eyesHappy=`<path d="M51.4 31.4 q2.2 -2.4 4.4 0 M64.2 31.4 q2.2 -2.4 4.4 0" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
  const eyesSleep=`<path d="M51.2 30.6 q2.4 2 4.8 0 M64 30.6 q2.4 2 4.8 0" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
  const mouth=open=>open?`<ellipse class="pd-chew" cx="60" cy="40.2" rx="1.6" ry="1.2" fill="#b5545c"/>`:`<path d="M57.6 39.2 q1.2 1.4 2.4 0 q1.2 1.4 2.4 0" stroke="${K}" stroke-width=".9" fill="none" stroke-linecap="round"/>`;
  // 天気ごとの格好
  let under="",over="",hat="",prop="";
  if(wx==="rain"){
    under=`<ellipse cx="60" cy="73" rx="36" ry="4.5" fill="#9fc3dc" opacity=".55"/><ellipse class="pd-ripple" cx="60" cy="73" rx="20" ry="3" fill="none" stroke="#e8f3fb" stroke-width=".9"/><ellipse class="pd-ripple r2" cx="60" cy="73" rx="20" ry="3" fill="none" stroke="#e8f3fb" stroke-width=".9"/>`;
    over=`<path d="M39 58 Q40 38 60 37 Q80 38 81 58 Q81 72 60 72 Q39 72 39 58 Z" fill="#f6c21c" ${line}/><path d="M60 40 V70" stroke="#d9a60e" stroke-width="1"/><circle cx="60" cy="50" r="1.3" fill="#d9a60e"/><circle cx="60" cy="59" r="1.3" fill="#d9a60e"/>
      <rect x="37" y="64" width="15" height="9" rx="3.5" fill="#d8434b" ${line}/><rect x="68" y="64" width="15" height="9" rx="3.5" fill="#d8434b" ${line}/>`;
    hat=`<path d="M41.5 33 Q41 12 60 11.5 Q79 12 78.5 33 L75 33 Q74.5 17 60 16.5 Q45.5 17 45 33 Z" fill="#f6c21c" ${line}/><path d="M40 33 h8 M72 33 h8" stroke="#f6c21c" stroke-width="3" stroke-linecap="round"/>`;
  }else if(wx==="snow"){
    under=`<ellipse cx="60" cy="73" rx="40" ry="5" fill="#fff" opacity=".9"/>`;
    over=`<path d="M45 45 Q60 51 75 45 L75 49.5 Q60 55.5 45 49.5 Z" fill="#d23c45" ${line}/><path d="M70 49 l3 13 l-6 0 z" fill="#d23c45" ${line}/><path d="M68.5 60 h5" stroke="#fff" stroke-width="1"/>`;
    hat=`<path d="M44.5 25 Q45 10 60 10 Q75 10 75.5 25 Z" fill="#3d6fb6" ${line}/><path d="M44.5 25 h31" stroke="#fff" stroke-width="3"/><path d="M47 18 h26" stroke="#fff" stroke-width="1.2" stroke-dasharray="2 2"/><circle cx="60" cy="9" r="3.6" fill="#fff" ${line}/>`;
    prop=`<g transform="translate(97 52)"><circle cx="0" cy="13" r="8" fill="#fff" ${line}/><circle cx="0" cy="2" r="5.5" fill="#fff" ${line}/><circle cx="-1.8" cy="1.2" r=".7" fill="${K}"/><circle cx="1.8" cy="1.2" r=".7" fill="${K}"/><path d="M0 3 l3 1 l-3 .6z" fill="#ef8a2c"/><path d="M-4 -2.5 h8 l-1.5 -4 h-5z" fill="${K}"/></g>`;
  }else if(wx==="hot"){
    hat=`<ellipse cx="60" cy="18.5" rx="22" ry="4.2" fill="#e9c46a" ${line}/><path d="M48 18 Q48 7 60 7 Q72 7 72 18 Z" fill="#e9c46a" ${line}/><path d="M48.3 15.5 h23.4" stroke="#d1495b" stroke-width="2.4"/>`;
  }else if(wx==="sun"){
    hat=`<g transform="translate(76 13)"><circle r="2.2" fill="#ffd23f"/>${[0,72,144,216,288].map(a=>`<circle cx="${(3.6*Math.cos(a*Math.PI/180)).toFixed(2)}" cy="${(3.6*Math.sin(a*Math.PI/180)).toFixed(2)}" r="2.2" fill="#ff8fab"/>`).join("")}<circle r="1.6" fill="#ffd23f"/></g>`;
  }
  if(night)hat=`<path d="M45 22 Q47 9 60 9 Q70 9 76 16 Q84 22 88 30 L84 31 Q80 24 75.5 22 Z" fill="#6c7bd0" ${line}/><path d="M45 22 Q60 18 75.5 22" stroke="#fff" stroke-width="2.6" fill="none"/><circle cx="87" cy="31" r="3" fill="#fff" ${line}/>`;
  // 3つのしぐさ
  const ball=wx==="snow"?`<circle cx="0" cy="0" r="4.5" fill="#fff" ${line}/>`:`<circle r="6" fill="#ef476f" ${line}/><path d="M-6 0 Q0 -3 6 0 M-6 0 Q0 3 6 0" stroke="#fff" stroke-width="1.3" fill="none"/>`;
  const play=`<g class="pd-pose pd-play"><g class="pd-hop">
      <ellipse cx="42" cy="55" rx="5" ry="7.5" fill="${K}" transform="rotate(20 42 55)"/>
      <g class="pd-wave"><ellipse cx="85" cy="41" rx="4.8" ry="8" fill="${K}" transform="rotate(-48 85 41)"/></g>
      ${eyesHappy}${mouth(false)}</g>
      ${wx==="rain"?"":`<g class="pd-ball" transform="translate(${wx==="snow"?84:98} 66)">${ball}</g>`}</g>`;
  const eat=`<g class="pd-pose pd-eat">
      <g class="pd-bamboo"><path d="M71 66 L79 14" stroke="#6aa84f" stroke-width="3.4" stroke-linecap="round"/><path d="M72.6 55 l2.6 .4 M74.4 43 l2.6 .4 M76.2 31 l2.6 .4" stroke="#3f7d2c" stroke-width="1.2"/>
        <path d="M78.5 17 q9 -6 13 -2 q-7 4 -13 2z M77.5 24 q-9 -5 -12 0 q7 2 12 0z" fill="#7fc160"/></g>
      <ellipse cx="51" cy="52" rx="5" ry="7.5" fill="${K}" transform="rotate(-35 51 52)"/><ellipse cx="71.5" cy="47" rx="5" ry="7.5" fill="${K}" transform="rotate(30 71.5 47)"/>
      ${eyesHappy}${mouth(true)}</g>`;
  const sleep=`<g class="pd-pose pd-sleep">
      <ellipse cx="50" cy="57" rx="5" ry="7" fill="${K}" transform="rotate(-50 50 57)"/><ellipse cx="70" cy="57" rx="5" ry="7" fill="${K}" transform="rotate(50 70 57)"/>
      ${eyesSleep}<path d="M58 39.5 q2 1 4 0" stroke="${K}" stroke-width=".9" fill="none" stroke-linecap="round"/><circle class="pd-bubble" cx="63.5" cy="38.6" r="1.6" fill="#cfe9ff" stroke="#9cc3e6" stroke-width=".4"/>
      <g font-family="Cormorant Garamond,Georgia,serif" font-weight="600" fill="#fff" stroke="${K}" stroke-width=".35"><text class="pd-z" x="80" y="20" font-size="8">z</text><text class="pd-z z2" x="80" y="20" font-size="10">z</text><text class="pd-z z3" x="80" y="20" font-size="12">Z</text></g></g>`;
  // 3回に1回のタップで出る、お酒を楽しむ場面（ウイスキー・シャンパン・日本酒）
  const paw=(x,y,rot)=>`<ellipse cx="${x}" cy="${y}" rx="5" ry="7.2" fill="${K}" transform="rotate(${rot} ${x} ${y})"/>`;
  const drinks=`<g class="pd-drink d-whisky">
      <g class="pd-bottle"><rect x="51.5" y="47" width="17" height="24" rx="3.5" fill="#b8621f" ${line}/><path d="M53 49 v19" stroke="#e9a35a" stroke-width="1.6" opacity=".7"/>
        <path d="M55 47.5 Q55 43 57.6 41.5 V37 h4.8 v4.5 Q65 43 65 47.5" fill="#b8621f" ${line}/><rect x="57.2" y="33.5" width="5.6" height="4.4" rx="1" fill="#3a2414"/>
        <rect x="53.5" y="55" width="13" height="9" rx="1.5" fill="#f4e7c6" stroke="#8a5a2b" stroke-width=".6"/><path d="M56 58.2 h8 M57 61 h6" stroke="#8a5a2b" stroke-width=".8"/></g>
      ${paw(49,57,62)}${paw(71,57,-62)}${eyesHappy}<path d="M57.4 39.6 q2.6 2.4 5.2 0" stroke="${K}" stroke-width=".9" fill="#b5545c"/></g>
    <g class="pd-drink d-champagne">
      <g transform="translate(16 46)"><rect x="0" y="9" width="11" height="19" rx="3" fill="#2f5d3a" ${line}/><path d="M1.5 9 Q2 3 4 1.5 V-4 h3 v5.5 Q9 3 9.5 9 Z" fill="#2f5d3a" ${line}/><rect x="3.4" y="-6" width="4.2" height="5" rx="1" fill="#d9b44a"/><rect x="1.5" y="15" width="8" height="7" fill="#f2ead2"/></g>
      <g class="pd-flute"><path d="M70.5 25 h9 l-2 15 q-2.5 3 -5 0 z" fill="#fff6d8" fill-opacity=".55" stroke="#9aa7b3" stroke-width=".7"/><path d="M71.2 29 h7.6 l-1.5 10.6 q-2.3 2.6 -4.6 0 z" fill="#f2c84b" opacity=".9"/>
        <circle class="pd-fizz" cx="74" cy="37" r=".7" fill="#fff"/><circle class="pd-fizz f2" cx="76" cy="38" r=".6" fill="#fff"/><circle class="pd-fizz f3" cx="75" cy="36" r=".5" fill="#fff"/>
        <path d="M75 42 V50 M71.5 50.5 h7" stroke="#9aa7b3" stroke-width="1"/></g>
      ${paw(46,56,25)}${paw(75,50,-10)}${eyesHappy}<path d="M57.4 39.2 q2.6 2.6 5.2 0" stroke="${K}" stroke-width=".9" fill="#b5545c"/></g>
    <g class="pd-drink d-sake">
      <g transform="translate(92 50)"><path d="M3 0 h6 v3 Q14 10 13 18 Q12 24 6 24 Q0 24 -1 18 Q-2 10 3 3 Z" fill="#f7f3ea" ${line}/><path d="M0 13 Q6 16 12 13" stroke="#3d6fb6" stroke-width="1.6" fill="none"/><path d="M1 18 Q6 21 11 18" stroke="#3d6fb6" stroke-width="1" fill="none"/></g>
      <g class="pd-cup"><path d="M54.5 39 h11 l-1.6 6.4 h-7.8 z" fill="#f7f3ea" ${line}/><path d="M55.3 41.6 h9.4" stroke="#3d6fb6" stroke-width="1.1"/><path d="M55.6 39.6 h8.8" stroke="#e8d27a" stroke-width="1.2"/></g>
      ${paw(52,51,-20)}${paw(68,51,20)}${eyesHappy}<circle cx="48.5" cy="38" r="3.6" fill="#ff5c7a" opacity=".75"/><circle cx="71.5" cy="38" r="3.6" fill="#ff5c7a" opacity=".75"/></g>`;
  const name={rain:"雨合羽と長靴で",snow:"ニット帽とマフラーで",hot:"麦わら帽子で",sun:"耳に花をつけて",cloud:""}[wx]||"";
  const label=night?`窓の外でパンダが${wx==="rain"?"雨合羽のまま":""}ナイトキャップをかぶって眠っている`:`窓の外でパンダが${name}遊んだり笹を食べたり眠ったりしている`;
  return `<svg class="hut-panda${night?" pd-night":" pd-cycle"}" viewBox="0 0 120 78" role="button" tabindex="0" data-wx="${wx}" aria-label="${label}（タップすると反応します）">${under}${prop}
    <g class="pd-all"><g class="pd-breathe">${body}${over}${ears}${head}${hat}${night?sleep:play+eat+sleep}${drinks}
      <g class="pd-fx pd-blush"><circle cx="48.5" cy="38" r="3.4" fill="#ff7b93"/><circle cx="71.5" cy="38" r="3.4" fill="#ff7b93"/></g></g></g>
    <g class="pd-fx pd-hearts"><path class="pd-heart h1" d="M46 17 c-3 -2.6 -5 -4.4 -5 -6.6 a2.6 2.6 0 0 1 5 -1 a2.6 2.6 0 0 1 5 1 c0 2.2 -2 4 -5 6.6z" fill="#ff6b8b"/><path class="pd-heart h2" d="M60 11 c-3 -2.6 -5 -4.4 -5 -6.6 a2.6 2.6 0 0 1 5 -1 a2.6 2.6 0 0 1 5 1 c0 2.2 -2 4 -5 6.6z" fill="#ff8fab"/><path class="pd-heart h3" d="M74 17 c-3 -2.6 -5 -4.4 -5 -6.6 a2.6 2.6 0 0 1 5 -1 a2.6 2.6 0 0 1 5 1 c0 2.2 -2 4 -5 6.6z" fill="#ff6b8b"/><path class="pd-heart h4" d="M38 29 c-3 -2.6 -5 -4.4 -5 -6.6 a2.6 2.6 0 0 1 5 -1 a2.6 2.6 0 0 1 5 1 c0 2.2 -2 4 -5 6.6z" fill="#ffb3c6"/><path class="pd-heart h5" d="M82 29 c-3 -2.6 -5 -4.4 -5 -6.6 a2.6 2.6 0 0 1 5 -1 a2.6 2.6 0 0 1 5 1 c0 2.2 -2 4 -5 6.6z" fill="#ffb3c6"/></g><g class="pd-fx pd-sparks"><path class="pd-spark s0" d="M34 26 l1.2 2.8 l2.8 1.2 l-2.8 1.2 l-1.2 2.8 l-1.2 -2.8 l-2.8 -1.2 l2.8 -1.2z" fill="#ffe066"/><path class="pd-spark s1" d="M88 20 l1.2 2.8 l2.8 1.2 l-2.8 1.2 l-1.2 2.8 l-1.2 -2.8 l-2.8 -1.2 l2.8 -1.2z" fill="#ffe066"/><path class="pd-spark s2" d="M30 48 l1.2 2.8 l2.8 1.2 l-2.8 1.2 l-1.2 2.8 l-1.2 -2.8 l-2.8 -1.2 l2.8 -1.2z" fill="#ffe066"/><path class="pd-spark s3" d="M92 48 l1.2 2.8 l2.8 1.2 l-2.8 1.2 l-1.2 2.8 l-1.2 -2.8 l-2.8 -1.2 l2.8 -1.2z" fill="#ffe066"/><path class="pd-spark s4" d="M60 0 l1.2 2.8 l2.8 1.2 l-2.8 1.2 l-1.2 2.8 l-1.2 -2.8 l-2.8 -1.2 l2.8 -1.2z" fill="#ffe066"/></g>
    <g class="pd-fx pd-say"><rect class="pd-say-box" x="30" y="-17" width="60" height="20" rx="10" fill="#fff" stroke="${K}" stroke-width=".9"/><path d="M56 2.4 l5 7 l2 -7.4z" fill="#fff" stroke="${K}" stroke-width=".9" stroke-linejoin="round"/><rect x="54" y=".6" width="10" height="2.6" fill="#fff"/>
      <text class="pd-say-text" x="60" y="-3.4" font-size="10" text-anchor="middle" fill="${K}" font-family="Zen Kaku Gothic New,sans-serif" font-weight="700"></text></g></svg>`;
}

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
  if(t&&box){t.textContent=say;const w=Math.max(36,say.length*10.2+16),x=Math.min(66-w/2,74-w*.35);box.setAttribute("width",w.toFixed(1));box.setAttribute("x",x.toFixed(1));t.setAttribute("x",(x+w/2).toFixed(1));}
  svg.classList.remove("pd-react","pd-react-jump","pd-react-spin","pd-react-talk","pd-react-love","pd-react-sleepy","pd-react-drink");
  void svg.getBoundingClientRect();
  svg.classList.add("pd-react","pd-react-"+r);
  clearTimeout(PD_T);PD_T=setTimeout(()=>svg.classList.remove("pd-react","pd-react-"+r),r==="drink"?2800:2000);
  try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}
}
document.addEventListener("click",e=>{const s=e.target.closest&&e.target.closest(".hut-panda");if(s)pandaReact(s);});
document.addEventListener("keydown",e=>{const s=e.target;if((e.key==="Enter"||e.key===" ")&&s&&s.classList&&s.classList.contains("hut-panda")){e.preventDefault();pandaReact(s);}});
