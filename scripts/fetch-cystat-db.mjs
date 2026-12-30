#!/usr/bin/env node
/**
 * Fetches and snapshots CYSTAT-DB PX-Web tables into src/data/cystat-db.json
 * so the Cyprus in Figures 2026 dashboard remains 100% static for GitHub Pages.
 *
 * Usage: node scripts/fetch-cystat-db.mjs
 */

import { writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_PATH = resolve(__dirname, "../src/data/cystat-db.json");
const API_BASE = "https://cystatdb.cystat.gov.cy/api/v1/en/8.CYSTAT-DB/";

const TABLES = {
  "0430041E": {
    path: "Price Indices/House Price Index/0430041E.px",
    query: [
      { code: "MEASURE", selection: { filter: "item", values: ["0", "1"] } },
      { code: "RESIDENTIAL UNIT", selection: { filter: "item", values: ["0", "1", "2"] } },
      { code: "DISTRICT", selection: { filter: "all", values: ["*"] } },
      { code: "YEAR", selection: { filter: "all", values: ["*"] } },
    ],
  },
  "0430050E": {
    path: "Price Indices/House Price Index/0430050E.px",
    query: [
      { code: "MEASURE", selection: { filter: "item", values: ["0", "1"] } },
      { code: "DISTRICT", selection: { filter: "all", values: ["*"] } },
      { code: "YEAR", selection: { filter: "all", values: ["*"] } },
      { code: "BUYERS", selection: { filter: "all", values: ["*"] } },
    ],
  },
  "1440011E": {
    path: "Construction/Building Permits/1440011E.px",
    query: [
      { code: "YEAR", selection: { filter: "all", values: ["*"] } },
      { code: "DISTRICT", selection: { filter: "all", values: ["*"] } },
      { code: "URBAN/RURAL", selection: { filter: "item", values: ["0"] } },
      { code: "MEASUREMENT", selection: { filter: "item", values: ["0"] } },
      { code: "NUMBER/AREA/VALUE/DWELLING UNITS", selection: { filter: "item", values: ["0", "1", "2", "3"] } },
    ],
  },
  "1820055E": {
    path: "Population/Population/1820055E.px",
    query: [
      { code: "URBAN/RURAL AREAS", selection: { filter: "item", values: ["0"] } },
      { code: "DISTRICT", selection: { filter: "all", values: ["*"] } },
      { code: "YEAR", selection: { filter: "all", values: ["*"] } },
      { code: "NUMBER, PERCENTAGE", selection: { filter: "item", values: ["0", "1"] } },
    ],
  },
  "1820035E": {
    path: "Population/Population/1820035E.px",
    query: [
      { code: "YEAR", selection: { filter: "all", values: ["*"] } },
      { code: "AGE GROUP", selection: { filter: "item", values: ["0"] } },
      { code: "CITIZENSHIP", selection: { filter: "all", values: ["*"] } },
      { code: "SEX", selection: { filter: "item", values: ["0"] } },
    ],
  },
  "1110020E": {
    path: "Labour Cost and Earnings/Earnings/1110020E.px",
    query: [
      { code: "YEAR", selection: { filter: "all", values: ["*"] } },
      { code: "MEASURE", selection: { filter: "all", values: ["*"] } },
      { code: "SEX", selection: { filter: "all", values: ["*"] } },
    ],
  },
  "0410050E": {
    path: "Price Indices/Consumer Price Index/0410050E.px",
    query: [
      { code: "YEAR", selection: { filter: "all", values: ["*"] } },
    ],
  },
  "2022060E": {
    path: "Tourism/Tourists/Annual/2022060E.px",
    query: [
      { code: "COUNTRY OF USUAL RESIDENCE", selection: { filter: "item", values: ["0", "10", "31", "20", "5", "8", "25", "4", "21", "22"] } },
      { code: "YEAR", selection: { filter: "all", values: ["*"] } },
      { code: "LOCATION OF STAY IN CYPRUS", selection: { filter: "all", values: ["*"] } },
    ],
  },
  "2022020E": {
    path: "Tourism/Tourists/Annual/2022020E.px",
    query: [
      { code: "COUNTRY OF USUAL RESIDENCE", selection: { filter: "item", values: ["0", "29", "70", "21", "7", "9", "27", "33", "11", "23", "52"] } },
      { code: "YEAR", selection: { filter: "all", values: ["*"] } },
    ],
  },
};

function encodePath(p) {
  return p.split("/").map(encodeURIComponent).join("/");
}

function parseNum(raw) {
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim();
  if (!s || s === ".." || s === "..." || s === "-" || s === ":" || s === ".") return null;
  const n = Number(s.replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

async function fetchJson(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} for ${url}: ${txt.slice(0, 200)}`);
  }
  return res.json();
}

async function getTableUpdated(tablePath) {
  const parts = tablePath.split("/");
  const fileName = parts.pop();
  const dirUrl = API_BASE + parts.map(encodeURIComponent).join("/") + "/";
  const entries = await fetchJson(dirUrl);
  const match = entries.find((e) => e.id === fileName);
  return match?.updated ?? null;
}

async function fetchTable(id, cfg) {
  const url = API_BASE + encodePath(cfg.path);
  const [updated, meta, data] = await Promise.all([
    getTableUpdated(cfg.path),
    fetchJson(url),
    fetchJson(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: cfg.query, response: { format: "json" } }),
    }),
  ]);
  const varMaps = {};
  for (const v of meta.variables) {
    const map = {};
    v.values.forEach((code, idx) => {
      map[code] = v.valueTexts[idx];
    });
    varMaps[v.code] = map;
  }
  const keyCols = data.columns.filter((c) => c.type !== "c").map((c) => c.code);
  const valCols = data.columns.filter((c) => c.type === "c");
  const rows = [];
  for (const row of data.data) {
    const base = {};
    keyCols.forEach((col, i) => {
      base[col] = row.key[i];
    });
    if (valCols.length <= 1) {
      rows.push({ ...base, value: parseNum(row.values[0]) });
    } else {
      valCols.forEach((vc, vi) => {
        rows.push({ ...base, _contentCode: vc.code, _contentText: vc.text, value: parseNum(row.values[vi]) });
      });
    }
  }
  return {
    id,
    title: meta.title,
    path: cfg.path,
    url,
    updated,
    varMaps,
    rows,
  };
}

function buildSnapshot(rawTables, fetchedAt) {
  const meta = {};
  for (const [id, t] of Object.entries(rawTables)) {
    meta[id] = {
      id: t.id,
      title: t.title,
      updated: t.updated,
      url: t.url,
    };
  }

  // 1a. Housing median price per m2 (0430041E)
  const tPrice = rawTables["0430041E"];
  const priceYears = Object.entries(tPrice.varMaps["YEAR"]).map(([k, v]) => ({ k, y: Number(v) })).sort((a, b) => a.y - b.y);
  const priceDistricts = ["Lefkosia", "Ammochostos", "Larnaka", "Lemesos", "Pafos"];
  const unitKeys = { total: "0", houses: "1", apartments: "2" };
  const housingPrices = {
    years: priceYears.map((x) => x.y),
    districts: priceDistricts,
    medianEur: {},
    pctChangeVs2015: {},
  };
  for (const [uName, uCode] of Object.entries(unitKeys)) {
    housingPrices.medianEur[uName] = {};
    housingPrices.pctChangeVs2015[uName] = {};
    for (let dIdx = 0; dIdx < priceDistricts.length; dIdx++) {
      const dName = priceDistricts[dIdx];
      housingPrices.medianEur[uName][dName] = priceYears.map(({ k }) => {
        const r = tPrice.rows.find((x) => x["MEASURE"] === "0" && x["RESIDENTIAL UNIT"] === uCode && x["DISTRICT"] === String(dIdx) && x["YEAR"] === k);
        return r ? r.value : null;
      });
      housingPrices.pctChangeVs2015[uName][dName] = priceYears.map(({ k }) => {
        const r = tPrice.rows.find((x) => x["MEASURE"] === "1" && x["RESIDENTIAL UNIT"] === uCode && x["DISTRICT"] === String(dIdx) && x["YEAR"] === k);
        return r ? r.value : null;
      });
    }
  }

  // 1b. Cypriot vs Foreign buyers (0430050E)
  const tBuyers = rawTables["0430050E"];
  const buyerYears = Object.entries(tBuyers.varMaps["YEAR"]).map(([k, v]) => ({ k, y: Number(v) })).sort((a, b) => a.y - b.y);
  const buyerDistricts = ["Total", "Lefkosia", "Ammochostos", "Larnaka", "Lemesos", "Pafos"];
  const housingBuyers = {
    years: buyerYears.map((x) => x.y),
    districts: buyerDistricts,
    foreignPct: {},
    cypriotPct: {},
    totalCount: {},
    foreignCount: {},
    cypriotCount: {},
  };
  for (let dIdx = 0; dIdx < buyerDistricts.length; dIdx++) {
    const dName = buyerDistricts[dIdx];
    const pick = (measure, buyer) =>
      buyerYears.map(({ k }) => {
        const r = tBuyers.rows.find((x) => x["MEASURE"] === measure && x["DISTRICT"] === String(dIdx) && x["YEAR"] === k && x["BUYERS"] === buyer);
        return r ? r.value : null;
      });
    housingBuyers.totalCount[dName] = pick("0", "0");
    housingBuyers.cypriotCount[dName] = pick("0", "1");
    housingBuyers.foreignCount[dName] = pick("0", "2");
    housingBuyers.cypriotPct[dName] = pick("1", "1");
    housingBuyers.foreignPct[dName] = pick("1", "2");
  }

  // 1c. Building permits by district (1440011E)
  const tPermits = rawTables["1440011E"];
  const permitYears = Object.entries(tPermits.varMaps["YEAR"]).map(([k, v]) => ({ k, y: Number(v) })).sort((a, b) => a.y - b.y);
  const permitDistricts = [
    { code: "5", name: "Total" },
    { code: "0", name: "Lefkosia" },
    { code: "1", name: "Ammochostos" },
    { code: "2", name: "Larnaka" },
    { code: "3", name: "Lemesos" },
    { code: "4", name: "Pafos" },
  ];
  const buildingPermits = {
    years: permitYears.map((x) => x.y),
    districts: permitDistricts.map((d) => d.name),
    permits: {},
    areaSqm: {},
    valueEur000: {},
    dwellingUnits: {},
  };
  for (const { code, name } of permitDistricts) {
    const pick = (idx) =>
      permitYears.map(({ k }) => {
        const matches = tPermits.rows.filter((x) => x["YEAR"] === k && x["DISTRICT"] === code);
        return matches[idx] ? matches[idx].value : null;
      });
    buildingPermits.permits[name] = pick(0);
    buildingPermits.areaSqm[name] = pick(1);
    buildingPermits.valueEur000[name] = pick(2);
    buildingPermits.dwellingUnits[name] = pick(3);
  }

  // 2a. District population 1992-2025 (1820055E)
  const tPop = rawTables["1820055E"];
  const popYears = Object.entries(tPop.varMaps["YEAR"]).map(([k, v]) => ({ k, y: Number(v) })).sort((a, b) => a.y - b.y);
  const popDistricts = ["Total", "Lefkosia", "Ammochostos", "Larnaka", "Lemesos", "Pafos"];
  const districtPopulation = {
    years: popYears.map((x) => x.y),
    districts: popDistricts,
    thousands: {},
    sharePct: {},
  };
  for (let dIdx = 0; dIdx < popDistricts.length; dIdx++) {
    const dName = popDistricts[dIdx];
    districtPopulation.thousands[dName] = popYears.map(({ k }) => {
      const r = tPop.rows.find((x) => x["DISTRICT"] === String(dIdx) && x["YEAR"] === k && x["NUMBER, PERCENTAGE"] === "0");
      return r ? r.value : null;
    });
    districtPopulation.sharePct[dName] = popYears.map(({ k }) => {
      const r = tPop.rows.find((x) => x["DISTRICT"] === String(dIdx) && x["YEAR"] === k && x["NUMBER, PERCENTAGE"] === "1");
      return r ? r.value : null;
    });
  }

  // 2b. Citizenship mix 2013-2025 (1820035E)
  const tCit = rawTables["1820035E"];
  const citYears = Object.entries(tCit.varMaps["YEAR"]).map(([k, v]) => ({ k, y: Number(v) })).sort((a, b) => a.y - b.y);
  const pickCit = (cCode) =>
    citYears.map(({ k }) => {
      const r = tCit.rows.find((x) => x["YEAR"] === k && x["CITIZENSHIP"] === cCode);
      return r ? r.value : null;
    });
  const citizenship = {
    years: citYears.map((x) => x.y),
    total: pickCit("0"),
    cypriot: pickCit("1"),
    otherEu: pickCit("2"),
    nonEu: pickCit("3"),
  };

  // 3a. Monthly earnings 2010-2025 (1110020E)
  const tEarn = rawTables["1110020E"];
  const earnYears = Object.entries(tEarn.varMaps["YEAR"]).map(([k, v]) => ({ k, y: Number(v) })).sort((a, b) => a.y - b.y);
  const pickEarn = (mCode, sCode) =>
    earnYears.map(({ k }) => {
      const r = tEarn.rows.find((x) => x["YEAR"] === k && x["MEASURE"] === mCode && x["SEX"] === sCode);
      return r ? r.value : null;
    });
  const earnings = {
    years: earnYears.map((x) => x.y),
    meanTotal: pickEarn("0", "0"),
    meanMales: pickEarn("0", "1"),
    meanFemales: pickEarn("0", "2"),
    medianTotal: pickEarn("1", "0"),
    medianMales: pickEarn("1", "1"),
    medianFemales: pickEarn("1", "2"),
  };

  // 3b. Annual inflation 1960-2025 (0410050E)
  const tInf = rawTables["0410050E"];
  const infYears = Object.entries(tInf.varMaps["YEAR"]).map(([k, v]) => ({ k, y: Number(v) })).sort((a, b) => a.y - b.y);
  const inflation = {
    years: infYears.map((x) => x.y),
    ratePct: infYears.map(({ k }) => {
      const r = tInf.rows.find((x) => x["YEAR"] === k);
      return r ? r.value : null;
    }),
  };

  // 4a. Location of stay 2017-2025 (2022060E)
  const tStay = rawTables["2022060E"];
  const stayYears = Object.entries(tStay.varMaps["YEAR"]).map(([k, v]) => ({ k, y: Number(v) })).sort((a, b) => a.y - b.y);
  const stayCountries = [
    { code: "0", name: "Total" },
    { code: "10", name: "United Kingdom" },
    { code: "31", name: "Israel" },
    { code: "20", name: "Poland" },
    { code: "5", name: "Germany" },
    { code: "8", name: "Greece" },
    { code: "25", name: "Sweden" },
    { code: "4", name: "France" },
    { code: "21", name: "Romania" },
    { code: "22", name: "Russia" },
  ];
  const stayLocations = [
    { code: "1", name: "Paralimni" },
    { code: "2", name: "Ayia Napa" },
    { code: "3", name: "Larnaka" },
    { code: "4", name: "Lemesos" },
    { code: "5", name: "Pafos/Polis" },
    { code: "6", name: "Lefkosia" },
    { code: "7", name: "Hill Resorts (2017-2019)" },
    { code: "8", name: "Other / Two or More" },
  ];
  const touristStay = {
    years: stayYears.map((x) => x.y),
    locations: stayLocations.map((l) => l.name),
    countries: stayCountries.map((c) => c.name),
    byCountry: {},
  };
  for (const c of stayCountries) {
    const locMap = {};
    for (const l of stayLocations) {
      locMap[l.name] = stayYears.map(({ k }) => {
        const r = tStay.rows.find(
          (x) => x["COUNTRY OF USUAL RESIDENCE"] === c.code && x["YEAR"] === k && x["LOCATION OF STAY IN CYPRUS"] === l.code
        );
        return r ? r.value : null;
      });
    }
    const totals = stayYears.map(({ k }) => {
      const r = tStay.rows.find(
        (x) => x["COUNTRY OF USUAL RESIDENCE"] === c.code && x["YEAR"] === k && x["LOCATION OF STAY IN CYPRUS"] === "0"
      );
      return r ? r.value : null;
    });
    touristStay.byCountry[c.name] = { totalNumber: totals, sharePct: locMap };
  }

  // 4b. Tourist arrivals 1980-2025 (2022020E)
  const tArr = rawTables["2022020E"];
  const arrYears = Object.entries(tArr.varMaps["YEAR"]).map(([k, v]) => ({ k, y: Number(v) })).sort((a, b) => a.y - b.y);
  const arrCountries = [
    { code: "0", name: "Total" },
    { code: "29", name: "United Kingdom" },
    { code: "70", name: "Israel" },
    { code: "21", name: "Poland" },
    { code: "7", name: "Germany" },
    { code: "9", name: "Greece" },
    { code: "27", name: "Sweden" },
    { code: "33", name: "Russia" },
    { code: "11", name: "France" },
    { code: "23", name: "Romania" },
    { code: "52", name: "United States" },
  ];
  const touristArrivals = {
    years: arrYears.map((x) => x.y),
    countries: arrCountries.map((c) => c.name),
    series: {},
  };
  for (const c of arrCountries) {
    touristArrivals.series[c.name] = arrYears.map(({ k }) => {
      const r = tArr.rows.find((x) => x["COUNTRY OF USUAL RESIDENCE"] === c.code && x["YEAR"] === k);
      return r ? r.value : null;
    });
  }

  return {
    source: "CYSTAT-DB PX-Web API (Statistical Service of Cyprus)",
    apiBase: API_BASE,
    fetchedAt,
    tables: meta,
    housingPrices,
    housingBuyers,
    buildingPermits,
    districtPopulation,
    citizenship,
    earnings,
    inflation,
    touristStay,
    touristArrivals,
  };
}

async function main() {
  const fetchedAt = new Date().toISOString();
  const rawTables = {};
  for (const [id, cfg] of Object.entries(TABLES)) {
    process.stdout.write(`Fetching ${id} (${cfg.path})... `);
    rawTables[id] = await fetchTable(id, cfg);
    console.log(`OK (${rawTables[id].rows.length} rows, updated ${rawTables[id].updated})`);
  }
  const snapshot = buildSnapshot(rawTables, fetchedAt);
  await mkdir(dirname(OUT_PATH), { recursive: true });
  await writeFile(OUT_PATH, JSON.stringify(snapshot, null, 2) + "\n", "utf8");
  console.log(`Wrote ${OUT_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
