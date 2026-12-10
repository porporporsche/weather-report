// 検査スクリプト： node tools/check.mjs
// ファイルの大きさ、読み込み先の存在、構文、名前の重複、APIキーの書き込みを調べる。
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LIMIT = 15 * 1024;
const errors = [], warns = [];
const rel = p => p.replace(ROOT + "/", "").replace(ROOT + "\\", "");

const html = readFileSync(join(ROOT, "index.html"), "utf8");

// 1. index.html が読み込むローカルファイルが存在するか
const refs = [...html.matchAll(/<(?:script[^>]*\ssrc|link[^>]*\shref)="([^"]+)"/g)]
  .map(m => m[1]).filter(u => !/^(https?:)?\/\//.test(u) && !u.startsWith("data:"));
for (const r of refs) if (!existsSync(join(ROOT, r))) errors.push(`index.html が読み込む ${r} がありません`);
const scripts = [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map(m => m[1]).filter(u => !/^(https?:)?\/\//.test(u));

// 2. 大きさ
const files = [];
for (const d of ["css", "js"]) {
  const p = join(ROOT, d);
  if (existsSync(p)) for (const f of readdirSync(p)) files.push(join(p, f));
}
for (const f of files) {
  const kb = statSync(f).size / 1024;
  if (kb * 1024 > LIMIT) errors.push(`${rel(f)} が ${kb.toFixed(1)}KB です（上限15KB）`);
}
const hkb = statSync(join(ROOT, "index.html")).size / 1024;
if (hkb * 1024 > LIMIT) warns.push(`index.html が ${hkb.toFixed(1)}KB です（案0のあとは15KB以内が目標）`);

// 3. 構文（node --check）
for (const f of files.filter(f => f.endsWith(".js"))) {
  try { execFileSync(process.execPath, ["--check", f], { stdio: "pipe" }); }
  catch (e) { errors.push(`${rel(f)} に構文エラー：\n${String(e.stderr).split("\n").slice(0, 5).join("\n")}`); }
}

// 4. グローバル名の重複（行頭の宣言だけを見る）
const seen = new Map();
const order = scripts.map(s => join(ROOT, s)).filter(existsSync);
for (const f of order) {
  const src = readFileSync(f, "utf8");
  for (const m of src.matchAll(/^(?:async\s+)?(?:function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm)) {
    const n = m[1];
    if (seen.has(n) && seen.get(n) !== rel(f)) errors.push(`名前「${n}」が ${seen.get(n)} と ${rel(f)} の両方で宣言されています`);
    else seen.set(n, rel(f));
  }
}

// 5. 読み込み順：app.js は最後
if (scripts.length && !scripts[scripts.length - 1].endsWith("app.js") && scripts.some(s => s.endsWith("app.js")))
  errors.push("js/app.js は最後に読み込んでください");

// 6. 埋め込みスクリプトが大きく残っていないか
const inline = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const inlineLines = inline.reduce((a, s) => a + s.split("\n").length, 0);
if (scripts.length && inlineLines > 20) warns.push(`index.html に埋め込みのスクリプトが ${inlineLines} 行残っています`);

// 7. APIキーらしきもの
for (const f of [join(ROOT, "index.html"), ...files]) {
  const s = readFileSync(f, "utf8");
  if (/(api[_-]?key|apikey|appid|access[_-]?token)\s*[=:]/i.test(s)) errors.push(`${rel(f)} にAPIキーらしき記述があります`);
}

// 8. 試し用データの組
const fx = join(ROOT, "fixtures");
if (existsSync(fx)) {
  const names = readdirSync(fx).filter(f => f.endsWith(".json"));
  for (const f of names) {
    try { JSON.parse(readFileSync(join(fx, f), "utf8")); } catch { errors.push(`fixtures/${f} がJSONとして読めません`); }
    const m = f.match(/^(.+)-(main|models|air|norm)\.json$/);
    if (!m) warns.push(`fixtures/${f} は「名前-main.json」「名前-models.json」「名前-air.json」「名前-norm.json」の形になっていません`);
    else if (!["air","norm"].includes(m[2]) && !names.includes(`${m[1]}-${m[2] === "main" ? "models" : "main"}.json`)) warns.push(`fixtures/${f} の相方がありません`);
  }
}

for (const w of warns) console.log("注意: " + w);
for (const e of errors) console.log("エラー: " + e);
if (errors.length) { console.log(`\n${errors.length}件のエラー`); process.exit(1); }
console.log(`OK（JS ${files.filter(f => f.endsWith(".js")).length}ファイル、CSS ${files.filter(f => f.endsWith(".css")).length}ファイル）`);
