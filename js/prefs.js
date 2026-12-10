"use strict";
/* ---------- 案4 ホームの並べ替え・登録地点、表示の設定 ---------- */
// 「いま」タブの欄。sel は並べ替える要素、off は隠す要素
const LAYOUT_DEF=[["nowcast","次の2時間の雨",".a-nowcast",".a-nowcast"],["idx","生活の指数",".a-idx",".a-idx"],
  ["run","走りやすさ",".a-run",".a-run"],["hero","現在の天気・気圧",".a-hero",".a-hero"],["hours","これから12時間",".nowrow",".a-hours"]];
const LAYOUT_KEYS=LAYOUT_DEF.map(d=>d[0]);
function layoutGet(){const v=store.get("wx.layout",null)||{};
  const order=(v.order||[]).filter(k=>LAYOUT_KEYS.includes(k));LAYOUT_KEYS.forEach(k=>{if(!order.includes(k))order.push(k)});
  return {order,hidden:(v.hidden||[]).filter(k=>LAYOUT_KEYS.includes(k))};}
function layoutApply(){
  const L=layoutGet();
  LAYOUT_DEF.forEach(([k,,sel,off])=>{const a=document.querySelector(sel),b=document.querySelector(off);
    if(a)a.style.order=String(L.order.indexOf(k)+1); if(b)b.toggleAttribute("data-off",L.hidden.includes(k));});
  const name=k=>LAYOUT_DEF.find(d=>d[0]===k)[1];
  $("prefLayout").innerHTML=L.order.map((k,i)=>`<div class="pref-row"><label class="sw"><input type="checkbox" data-show="${k}" ${L.hidden.includes(k)?"":"checked"}><span>${esc(name(k))}</span></label>
    <span class="pref-mv"><button type="button" class="ghost" data-up="${k}" ${i?"":"disabled"} aria-label="${esc(name(k))}を上へ">↑</button><button type="button" class="ghost" data-down="${k}" ${i<L.order.length-1?"":"disabled"} aria-label="${esc(name(k))}を下へ">↓</button></span></div>`).join("")
    +`<div class="pref-foot"><span class="sub">スマホの「いま」タブの並び順です。PCでは表示・非表示だけが効きます。</span><button type="button" class="ghost" id="layoutReset">元に戻す</button></div>`;
  const save=v=>{store.set("wx.layout",v);layoutApply();};
  $("prefLayout").querySelectorAll("[data-show]").forEach(c=>c.onchange=()=>{const v=layoutGet();v.hidden=v.hidden.filter(x=>x!==c.dataset.show);if(!c.checked)v.hidden.push(c.dataset.show);save(v);});
  $("prefLayout").querySelectorAll("[data-up],[data-down]").forEach(b=>b.onclick=()=>{const v=layoutGet(),k=b.dataset.up||b.dataset.down,i=v.order.indexOf(k),j=b.dataset.up?i-1:i+1;
    if(j<0||j>=v.order.length)return;[v.order[i],v.order[j]]=[v.order[j],v.order[i]];save(v);
    const nb=$("prefLayout").querySelector(`[data-${b.dataset.up?"up":"down"}="${k}"]`);if(nb&&!nb.disabled)nb.focus();});
  $("layoutReset").onclick=()=>{store.set("wx.layout",null);layoutApply();};
}
// 生活の指数の表示：常に／時期だけ／出さない
function idxPrefsUI(){
  const pf=idxPrefs(),opt=[["always","常に"],["auto","時期だけ"],["off","出さない"]];
  $("prefIdx").innerHTML=IDX_DEF.map(([k,name])=>`<div class="pref-row"><span>${esc(name)}</span><span class="seg" role="radiogroup" aria-label="${esc(name)}の表示">${opt.map(([v,l])=>
    `<button type="button" role="radio" aria-checked="${pf[k]===v}" data-k="${k}" data-v="${v}">${l}</button>`).join("")}</span></div>`).join("")
    +`<div class="pref-foot"><span class="sub">「時期だけ」：紫外線はUV3以上、熱中症は5〜9月か25℃以上、星空は16時以降、大気の質はPM2.5が多い日に出ます。</span></div>`;
  $("prefIdx").querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{const v=store.get("wx.idx",{});v[b.dataset.k]=b.dataset.v;store.set("wx.idx",v);idxPrefsUI();if(IDX_LAST)renderIdx(IDX_LAST);});
}
// 登録地点（自宅・職場など）。最大8か所
function placesGet(){return store.get("wx.places",[]).filter(p=>p&&p.name&&isFinite(p.lat)&&isFinite(p.lon));}
function placesUI(){
  const ps=placesGet();
  $("chipsSaved").innerHTML=ps.length?ps.map((p,i)=>`<span class="saved"><button type="button" data-go="${i}" aria-current="${String(!!view&&view.lat===p.lat&&view.lon===p.lon)}">${esc(p.name)}</button><button type="button" class="x" data-del="${i}" aria-label="${esc(p.name)}を登録から外す">×</button></span>`).join("")
    :'<span class="sub">まだありません。よく見る場所を登録すると、ここからすぐ切り替えられます。</span>';
  $("chipsSaved").querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{const p=ps[+b.dataset.go];goCity({name:p.name,lat:p.lat,lon:p.lon});});
  $("chipsSaved").querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{const v=placesGet();v.splice(+b.dataset.del,1);store.set("wx.places",v);placesUI();});
  const c=cur(),dup=ps.some(p=>Math.abs(p.lat-c.lat)<0.01&&Math.abs(p.lon-c.lon)<0.01);
  $("saveHere").disabled=dup||ps.length>=8;
  $("saveHere").textContent=dup?`「${c.name}」は登録済み`:ps.length>=8?"登録は8か所まで":`＋「${c.name}」を登録`;
}
function prefsInit(){
  EXTRA_HOOKS.push(()=>placesUI());
  layoutApply();idxPrefsUI();placesUI();alPrefsUI();rfUI();
  $("saveHere").onclick=()=>{const c=cur(),v=placesGet();const name=(c.name||"").replace(/^試し用：/,"")||"地点";
    v.push({name,lat:+(+c.lat).toFixed(3),lon:+(+c.lon).toFixed(3)});store.set("wx.places",v.slice(0,8));placesUI();};
}
