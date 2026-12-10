// 試し用データの保存： node tools/save-fixture.mjs <名前> <緯度> <経度>
// 例: node tools/save-fixture.mjs tokyo 35.658 139.751
// js/data.js の fetchMain / fetchModels と同じ条件で取得し、fixtures/ に保存する。
// data.js の取得項目を変えたら、ここも同じに直すこと。
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import vm from "node:vm";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const [name, lat, lon] = process.argv.slice(2);
if (!name || !/^[a-z0-9-]+$/.test(name) || isNaN(+lat) || isNaN(+lon)) {
  console.log("使い方: node tools/save-fixture.mjs <名前(英小文字・数字・-)> <緯度> <経度>");
  process.exit(1);
}
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MODELS = ["jma_seamless", "ecmwf_ifs025", "gfs_seamless", "icon_seamless"];
const url = params => { const u = new URL("https://api.open-meteo.com/v1/forecast"); for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v); return u; };

const main = url({ latitude: lat, longitude: lon, timezone: "auto", forecast_days: 8, wind_speed_unit: "ms",
  current: "temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,weather_code,pressure_msl,wind_speed_10m,wind_direction_10m,precipitation,is_day",
  hourly: "temperature_2m,dew_point_2m,precipitation_probability,precipitation,weather_code,pressure_msl,is_day,wind_speed_10m,wind_direction_10m,relative_humidity_2m,apparent_temperature,cloud_cover,uv_index,wind_gusts_10m",
  minutely_15: "precipitation", forecast_minutely_15: 8,
  daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,wind_direction_10m_dominant,uv_index_max,sunshine_duration,sunrise,sunset,wind_gusts_10m_max" });
const air = (() => { const u = new URL("https://air-quality-api.open-meteo.com/v1/air-quality"); for (const [k, v] of Object.entries({ latitude: lat, longitude: lon, timezone: "auto", forecast_days: 3, hourly: "pm2_5" })) u.searchParams.set(k, v); return u; })();
const models = url({ latitude: lat, longitude: lon, timezone: "auto", forecast_days: 8, models: MODELS.join(","),
  hourly: "pressure_msl,temperature_2m,precipitation", daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum" });

mkdirSync(join(ROOT, "fixtures"), { recursive: true });
for (const [kind, u] of [["main", main], ["models", models], ["air", air]]) {
  const r = await fetch(u);
  if (!r.ok) { console.log(`取得に失敗しました（${kind}: HTTP ${r.status}）`); process.exit(1); }
  const out = join(ROOT, "fixtures", `${name}-${kind}.json`);
  writeFileSync(out, JSON.stringify(await r.json()));
  console.log("保存: fixtures/" + `${name}-${kind}.json`);
}

// 平年値（1991〜2020年）：js/normals.js の normCompute をそのまま使って計算し、計算後の形で保存する
const ctx = { EXTRA_HOOKS: [], console }; vm.createContext(ctx);
vm.runInContext(readFileSync(join(ROOT, "js/normals.js"), "utf8"), ctx);
const hu = new URL("https://archive-api.open-meteo.com/v1/archive");
for (const [k, v] of Object.entries({ latitude: lat, longitude: lon, start_date: "1991-01-01", end_date: "2020-12-31", timezone: "auto", daily: "temperature_2m_max,temperature_2m_min,precipitation_sum" })) hu.searchParams.set(k, v);
const hr = await fetch(hu);
if (hr.ok) { writeFileSync(join(ROOT, "fixtures", `${name}-norm.json`), JSON.stringify(vm.runInContext("normCompute", ctx)(await hr.json()))); console.log(`保存: fixtures/${name}-norm.json`); }
else console.log(`平年値は取得できませんでした（HTTP ${hr.status}）`);
