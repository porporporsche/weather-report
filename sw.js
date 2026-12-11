// 案7 ホーム画面に置く：画面の部品を端末に保存し、電波がなくても開けるようにする。
// 画面の部品は「通信を先に試し、だめなら保存分」なので、GitHubを更新すれば次に開いたとき新しい画面になる。
// 予報データは保存しない（前回の予報はページ側が localStorage に持っている）。
const CORE = "wx-core-v7", LIB = "wx-lib-v1";
const FILES = ["./", "index.html", "manifest.webmanifest",
  "css/base.css", "css/layout.css", "css/retro.css", "css/features.css",
  "js/util.js", "js/data.js", "js/render.js", "js/radar.js", "js/chart.js", "js/run.js", "js/retro.js",
  "js/hut-lines.js", "js/hut.js", "js/panda.js", "js/panda-react.js", "js/nowcast.js", "js/indices.js", "js/prefs.js", "js/alerts.js", "js/runfind.js", "js/normals.js", "js/app.js",
  "img/wall.jpg", "img/wood.jpg", "img/chalk.jpg", "icons/icon-192.png", "icons/icon-512.png"];
const LIB_HOSTS = ["cdnjs.cloudflare.com", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CORE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: "reload" })).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CORE && k !== LIB).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
async function networkFirst(req) {
  const c = await caches.open(CORE);
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch(req, { signal: ctl.signal, cache: "no-cache" }); clearTimeout(t);
    if (r.ok) c.put(req.mode === "navigate" ? "index.html" : req, r.clone());
    return r;
  } catch (err) {
    const hit = await c.match(req.mode === "navigate" ? "index.html" : req, { ignoreSearch: true });
    if (hit) return hit;
    throw err;
  }
}
async function staleWhileRevalidate(req) {
  const c = await caches.open(LIB), hit = await c.match(req);
  const net = fetch(req).then(r => { if (r.ok || r.type === "opaque") c.put(req, r.clone()); return r; }).catch(() => null);
  return hit || (await net) || Response.error();
}
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (u.origin === self.location.origin) { if (!u.pathname.includes("/fixtures/")) e.respondWith(networkFirst(req)); return; }
  if (LIB_HOSTS.includes(u.hostname)) e.respondWith(staleWhileRevalidate(req));
});
