import { useState } from "react";
import { useGrokTheme } from "../kitShim";
import cystatDb from "../data/cystat-db.json";
import {
  CYSTAT_PAL,
  InflationBarChart,
  MultiLineChart,
  SectionCard,
  SegmentedControl,
  SourceCitation,
  StackedColumnChart,
  fmtIsoDate,
  fmtNum,
} from "./CystatCharts";

const DISTRICT_COLORS: Record<string, string> = {
  Lemesos: CYSTAT_PAL.copper,
  Pafos: CYSTAT_PAL.aegean,
  Larnaka: CYSTAT_PAL.teal,
  Lefkosia: CYSTAT_PAL.coral,
  Ammochostos: CYSTAT_PAL.purple,
  Total: CYSTAT_PAL.slate,
};

const FETCH_DATE = fmtIsoDate(cystatDb.fetchedAt);

function tableNote(ids: (keyof typeof cystatDb.tables)[]): string {
  const parts = ids.map((id) => {
    const t = cystatDb.tables[id];
    return `Table ${t.id} (updated ${fmtIsoDate(t.updated)})`;
  });
  return `CYSTAT-DB PX-Web API: ${parts.join("; ")}. Snapshotted ${FETCH_DATE}. Separate vintage from the 2026 Pocket-Book PDF.`;
}

/* ========================================================================== */
/* 1. NEW CHAPTER: HOUSING & DISTRICTS (0430041E, 0430050E, 1440011E)         */
/* ========================================================================== */

export function HousingDistrictsChapter() {
  const theme = useGrokTheme();
  const [unitType, setUnitType] = useState<"Total" | "Houses" | "Apartments">("Total");
  const [priceMetric, setPriceMetric] = useState<"Median EUR/m2" | "% change vs 2015">("Median EUR/m2");
  const [buyerView, setBuyerView] = useState<"2025 District Mix" | "Foreign Share 2015-2025">("2025 District Mix");
  const [permitMetric, setPermitMetric] = useState<"Dwelling units" | "Permit value (EUR mn)" | "Permits">("Dwelling units");

  const unitKey = unitType === "Total" ? "total" : unitType === "Houses" ? "houses" : "apartments";
  const priceSeries = cystatDb.housingPrices.districts.map((d) => ({
    id: d,
    label: d,
    color: DISTRICT_COLORS[d] ?? CYSTAT_PAL.aegean,
    values:
      priceMetric === "Median EUR/m2"
        ? cystatDb.housingPrices.medianEur[unitKey][d as keyof typeof cystatDb.housingPrices.medianEur.total]
        : cystatDb.housingPrices.pctChangeVs2015[unitKey][d as keyof typeof cystatDb.housingPrices.pctChangeVs2015.total],
  }));

  const subtitleYearIdx = cystatDb.housingPrices.years.indexOf(2025);
  const subtitleYear = cystatDb.housingPrices.years[subtitleYearIdx];
  const rankedPrices = priceSeries
    .flatMap((s) => {
      const value: number | null | undefined = s.values[subtitleYearIdx];
      return value === null || value === undefined ? [] : [{ district: s.label, value }];
    })
    .sort((a, b) => b.value - a.value);
  const missingPrices = priceSeries
    .filter((s) => !rankedPrices.some((r) => r.district === s.label))
    .map((s) => s.label);

  const signedPct = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(1)}%`;
  const unitLabel = unitType === "Total" ? "All dwellings" : unitType;
  let priceSubtitle = "";
  if (rankedPrices.length > 0) {
    if (priceMetric === "Median EUR/m2") {
      const leaders = rankedPrices.filter((r) => r.value === rankedPrices[0].value);
      const rest = rankedPrices.slice(leaders.length).map((r) => `${r.district} (€${fmtNum(r.value)})`);
      const leaderNames = leaders.map((r) => r.district).join(" and ");
      priceSubtitle = `${unitLabel}: ${leaderNames} ${leaders.length === 1 ? "leads" : "share the lead"} at €${fmtNum(leaders[0].value)}/m² in ${subtitleYear}`;
      if (rest.length === 1) {
        priceSubtitle += `, followed by ${rest[0]}`;
      } else if (rest.length > 1) {
        priceSubtitle += `, followed by ${rest.slice(0, -1).join(", ")}, and ${rest[rest.length - 1]}`;
      }
    } else {
      priceSubtitle = `${unitLabel}, change from 2015 to ${subtitleYear}: ${rankedPrices.map((r) => `${r.district} (${signedPct(r.value)})`).join(", ")}`;
    }
  }
  if (missingPrices.length > 0) {
    const missing = `No 2025 data for ${missingPrices.join(", ")}`;
    priceSubtitle = priceSubtitle ? `${priceSubtitle}. ${missing}` : missing;
  }

  const buyerDistrictsOnly = ["Pafos", "Larnaka", "Lemesos", "Ammochostos", "Lefkosia"] as const;
  const latestBuyerIdx = cystatDb.housingBuyers.years.length - 1;
  const latestPriceIdx = cystatDb.housingPrices.years.length - 1;
  const latestPermitIdx = cystatDb.buildingPermits.years.length - 1;

  const permitDistrictsOnly = ["Lefkosia", "Lemesos", "Larnaka", "Pafos", "Ammochostos"] as const;
  const permitStack = permitDistrictsOnly.map((d) => {
    const raw =
      permitMetric === "Dwelling units"
        ? cystatDb.buildingPermits.dwellingUnits[d]
        : permitMetric === "Permit value (EUR mn)"
          ? cystatDb.buildingPermits.valueEur000[d].map((v) => (v === null ? null : Number((v / 1000).toFixed(1))))
          : cystatDb.buildingPermits.permits[d];
    return {
      id: d,
      label: d,
      color: DISTRICT_COLORS[d],
      values: raw,
    };
  });


  const permitSubtitle = (() => {
    const years = cystatDb.buildingPermits.years;
    const series =
      permitMetric === "Dwelling units"
        ? cystatDb.buildingPermits.dwellingUnits.Total
        : permitMetric === "Permit value (EUR mn)"
          ? cystatDb.buildingPermits.valueEur000.Total.map((v) => (v === null ? null : v / 1000))
          : cystatDb.buildingPermits.permits.Total;
    const points = years.flatMap((year, i) => {
      const value = series[i];
      return value === null || value === undefined ? [] : [{ year, value }];
    });
    if (points.length === 0) return "No building permit data in this snapshot.";
    const peak = points.reduce((best, p) => (p.value > best.value ? p : best));
    const trough = points.reduce((best, p) => (p.value < best.value ? p : best));
    const latest = points[points.length - 1];
    const fmt = (v: number) =>
      permitMetric === "Permit value (EUR mn)" ? `€${fmtNum(v, 0)}mn` : fmtNum(v, 0);
    const noun =
      permitMetric === "Dwelling units"
        ? "authorised dwelling units"
        : permitMetric === "Permit value (EUR mn)"
          ? "permit value"
          : "building permits";
    if (peak.year === latest.year) {
      return `${noun[0].toUpperCase()}${noun.slice(1)} fell to ${fmt(trough.value)} in ${trough.year} and reached a high of ${fmt(latest.value)} in ${latest.year}`;
    }
    return `${noun[0].toUpperCase()}${noun.slice(1)} peaked at ${fmt(peak.value)} in ${peak.year}, fell to ${fmt(trough.value)} in ${trough.year}, and reached ${fmt(latest.value)} in ${latest.year}`;
  })();

  const kpiCards = [
    {
      label: "Lemesos Median Price (2025)",
      value: `€${fmtNum(cystatDb.housingPrices.medianEur.total.Lemesos[latestPriceIdx] ?? 0)}/m²`,
      sub: `Highest district (+83% vs Ammochostos €${fmtNum(cystatDb.housingPrices.medianEur.total.Ammochostos[latestPriceIdx] ?? 0)})`,
      color: CYSTAT_PAL.copper,
    },
    {
      label: "Foreign Buyer Share (2025)",
      value: `${(cystatDb.housingBuyers.foreignPct.Total[latestBuyerIdx] ?? 0).toFixed(1)}%`,
      sub: `Pafos leads at ${(cystatDb.housingBuyers.foreignPct.Pafos[latestBuyerIdx] ?? 0).toFixed(1)}% vs Lefkosia ${(cystatDb.housingBuyers.foreignPct.Lefkosia[latestBuyerIdx] ?? 0).toFixed(1)}%`,
      color: CYSTAT_PAL.aegean,
    },
    {
      label: "Authorised Dwelling Units (2025)",
      value: fmtNum(cystatDb.buildingPermits.dwellingUnits.Total[latestPermitIdx] ?? 0),
      sub: `Up from ${fmtNum(cystatDb.buildingPermits.dwellingUnits.Total[cystatDb.buildingPermits.years.indexOf(2020)] ?? 0)} in 2020 (2008 peak: 20,082)`,
      color: CYSTAT_PAL.teal,
    },
    {
      label: "Pafos Median Price (2025)",
      value: `€${fmtNum(cystatDb.housingPrices.medianEur.total.Pafos[latestPriceIdx] ?? 0)}/m²`,
      sub: `+${(cystatDb.housingPrices.pctChangeVs2015.total.Pafos[latestPriceIdx] ?? 0).toFixed(1)}% vs 2015 (Table 0430041E)`,
      color: CYSTAT_PAL.gold,
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* Vintage banner */}
      <div
        style={{
          padding: "11px 15px",
          borderRadius: 12,
          background: theme.bg.elevated,
          border: `1px solid ${theme.border.default}`,
          borderLeft: `3.5px solid ${CYSTAT_PAL.aegean}`,
          fontSize: 12.5,
          color: theme.text.secondary,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <span>
          <strong style={{ color: theme.text.primary }}>CYSTAT-DB Live Series Chapter:</strong> District housing prices, buyer origin, and 23-year building permits snapshotted from the Statistical Service of Cyprus PX-Web API (kept separate from the 2026 Pocket-Book PDF vintage).
        </span>
        <span style={{ fontSize: 11.5, color: theme.text.tertiary, whiteSpace: "nowrap" }}>
          Snapshot date: {FETCH_DATE}
        </span>
      </div>

      {/* KPI Strip */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(215px, 1fr))", gap: 12 }}>
        {kpiCards.map((k) => (
          <div
            key={k.label}
            style={{
              background: theme.bg.elevated,
              border: `1px solid ${theme.border.default}`,
              borderLeft: `3.5px solid ${k.color}`,
              borderRadius: 12,
              padding: "13px 15px",
            }}
          >
            <div style={{ fontSize: 11.5, fontWeight: 600, color: theme.text.secondary }}>{k.label}</div>
            <div style={{ fontSize: 24, fontWeight: 750, color: theme.text.primary, marginTop: 4, fontVariantNumeric: "tabular-nums" }}>
              {k.value}
            </div>
            <div style={{ fontSize: 11.5, color: theme.text.tertiary, marginTop: 4 }}>{k.sub}</div>
          </div>
        ))}
      </div>

      {/* 1a. Median Price per m2 by District */}
      <SectionCard
        title="Median Residential Price per m² by District (2015 to 2025)"
        subtitle={priceSubtitle}
        accent={CYSTAT_PAL.copper}
        right={
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <SegmentedControl
              options={["Total", "Houses", "Apartments"] as const}
              value={unitType}
              onChange={setUnitType}
              accent={CYSTAT_PAL.copper}
            />
            <SegmentedControl
              options={["Median EUR/m2", "% change vs 2015"] as const}
              value={priceMetric}
              onChange={setPriceMetric}
              accent={CYSTAT_PAL.aegean}
            />
          </div>
        }
      >
        <MultiLineChart
          years={cystatDb.housingPrices.years}
          series={priceSeries}
          yFormat={(v) => (priceMetric === "Median EUR/m2" ? `€${fmtNum(v, 0)}` : `${v > 0 ? "+" : ""}${fmtNum(v, 0)}%`)}
          valueFormat={(v) => (priceMetric === "Median EUR/m2" ? `€${fmtNum(v, 0)}/m²` : `${v > 0 ? "+" : ""}${v.toFixed(1)}%`)}
          yMinOverride={priceMetric === "Median EUR/m2" ? 0 : undefined}
          showZeroLine={priceMetric === "% change vs 2015"}
        />
        <SourceCitation kind="cystat-db" text={tableNote(["0430041E"])} />
      </SectionCard>

      {/* 1b. Cypriot vs Foreign Buyers by District */}
      <SectionCard
        title="Cypriot vs. Foreign Residential Buyers by District (2015 to 2025)"
        subtitle="Foreign buyers accounted for 54.4% of residential purchases nationwide in 2025, ranging from 78.9% in Pafos to 16.5% in Lefkosia"
        accent={CYSTAT_PAL.aegean}
        right={
          <SegmentedControl
            options={["2025 District Mix", "Foreign Share 2015-2025"] as const}
            value={buyerView}
            onChange={setBuyerView}
            accent={CYSTAT_PAL.aegean}
          />
        }
      >
        {buyerView === "2025 District Mix" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {(["Total", ...buyerDistrictsOnly] as const).map((d) => {
              const fPct = cystatDb.housingBuyers.foreignPct[d][latestBuyerIdx] ?? 0;
              const cPct = cystatDb.housingBuyers.cypriotPct[d][latestBuyerIdx] ?? 0;
              const totalCnt = cystatDb.housingBuyers.totalCount[d][latestBuyerIdx] ?? 0;
              const foreignCnt = cystatDb.housingBuyers.foreignCount[d][latestBuyerIdx] ?? 0;
              return (
                <div key={d} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      alignItems: "baseline",
                      gap: "2px 8px",
                      fontSize: 12.5,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    <span style={{ fontWeight: d === "Total" ? 700 : 600, color: theme.text.primary }}>
                      {d === "Total" ? "Cyprus Total" : d}
                    </span>
                    <span style={{ color: theme.text.secondary }}>
                      <strong style={{ color: CYSTAT_PAL.aegean }}>{fPct.toFixed(1)}% foreign</strong> ({fmtNum(foreignCnt)} of {fmtNum(totalCnt)}) | {cPct.toFixed(1)}% Cypriot
                    </span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      height: 18,
                      borderRadius: 6,
                      overflow: "hidden",
                      background: theme.bg.subtle,
                      border: `1px solid ${theme.border.subtle}`,
                    }}
                  >
                    <div
                      style={{
                        width: `${fPct}%`,
                        background: CYSTAT_PAL.aegean,
                        transition: "width 200ms ease",
                      }}
                      title={`Foreign buyers: ${fPct.toFixed(1)}%`}
                    />
                    <div
                      style={{
                        width: `${cPct}%`,
                        background: CYSTAT_PAL.copper,
                        opacity: 0.78,
                        transition: "width 200ms ease",
                      }}
                      title={`Cypriot buyers: ${cPct.toFixed(1)}%`}
                    />
                  </div>
                </div>
              );
            })}
            <div style={{ display: "flex", gap: 14, fontSize: 11.5, color: theme.text.secondary, marginTop: 2 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <span style={{ width: 9, height: 9, borderRadius: 2, background: CYSTAT_PAL.aegean }} /> Foreign buyers
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <span style={{ width: 9, height: 9, borderRadius: 2, background: CYSTAT_PAL.copper, opacity: 0.78 }} /> Cypriot buyers
              </span>
            </div>
          </div>
        ) : (
          <MultiLineChart
            years={cystatDb.housingBuyers.years}
            series={(["Total", ...buyerDistrictsOnly] as const).map((d) => ({
              id: d,
              label: d === "Total" ? "Cyprus Total" : d,
              color: DISTRICT_COLORS[d],
              values: cystatDb.housingBuyers.foreignPct[d],
              dashed: d === "Total",
            }))}
            yMinOverride={0}
            yFormat={(v) => `${fmtNum(v, 0)}%`}
            valueFormat={(v) => `${v.toFixed(1)}%`}
          />
        )}
        <SourceCitation kind="cystat-db" text={tableNote(["0430050E"])} />
      </SectionCard>

      {/* 1c. Building Permits by District (2003-2025) */}
      <SectionCard
        title="Building Permits by District (2003 to 2025)"
        subtitle={permitSubtitle}
        accent={CYSTAT_PAL.teal}
        right={
          <SegmentedControl
            options={["Dwelling units", "Permit value (EUR mn)", "Permits"] as const}
            value={permitMetric}
            onChange={setPermitMetric}
            accent={CYSTAT_PAL.teal}
          />
        }
      >
        <StackedColumnChart
          years={cystatDb.buildingPermits.years}
          series={permitStack}
          yFormat={(v) => (permitMetric === "Permit value (EUR mn)" ? `€${fmtNum(v, 0)}m` : fmtNum(v, 0))}
          valueFormat={(v) =>
            permitMetric === "Permit value (EUR mn)" ? `€${fmtNum(v, 1)}mn` : fmtNum(v, 0)
          }
        />
        <SourceCitation kind="cystat-db" text={tableNote(["1440011E"])} />
      </SectionCard>
    </div>
  );
}

/* ========================================================================== */
/* 2. LONG-TERM DISTRICT POPULATION & CITIZENSHIP (1820055E, 1820035E)        */
/* ========================================================================== */

export function LongTermPopulationSection() {
  const theme = useGrokTheme();
  const [popView, setPopView] = useState<"5 Districts" | "Cyprus Total">("5 Districts");

  const yearsPop = cystatDb.districtPopulation.years;
  const lastPop = yearsPop.length - 1;
  const districts = ["Lefkosia", "Lemesos", "Larnaka", "Pafos", "Ammochostos"] as const;

  const popSeries =
    popView === "Cyprus Total"
      ? [
          {
            id: "Total",
            label: "Cyprus Total",
            color: CYSTAT_PAL.aegean,
            values: cystatDb.districtPopulation.thousands.Total,
          },
        ]
      : districts.map((d) => ({
          id: d,
          label: d,
          color: DISTRICT_COLORS[d],
          values: cystatDb.districtPopulation.thousands[d],
        }));

  const citYears = cystatDb.citizenship.years;
  const lastCit = citYears.length - 1;
  const idx2020 = citYears.indexOf(2020);
  const cyp25 = cystatDb.citizenship.cypriot[lastCit] ?? 0;
  const eu25 = cystatDb.citizenship.otherEu[lastCit] ?? 0;
  const nonEu25 = cystatDb.citizenship.nonEu[lastCit] ?? 0;
  const nonEu20 = cystatDb.citizenship.nonEu[idx2020] ?? 0;
  const tot25 = cystatDb.citizenship.total[lastCit] ?? 1;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <SectionCard
        title="33-Year District Population Growth (1992 to 2025)"
        subtitle="Cyprus grew from 619.2k to 997.4k (+61.1%); Pafos more than doubled from 54.1k to 110.9k (+105.0%)"
        accent={CYSTAT_PAL.aegean}
        right={
          <SegmentedControl
            options={["5 Districts", "Cyprus Total"] as const}
            value={popView}
            onChange={setPopView}
            accent={CYSTAT_PAL.aegean}
          />
        }
      >
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>
          {(["Total", ...districts] as const).map((d) => {
            const start = cystatDb.districtPopulation.thousands[d][0] ?? 0;
            const end = cystatDb.districtPopulation.thousands[d][lastPop] ?? 0;
            const pct = start > 0 ? ((end - start) / start) * 100 : 0;
            return (
              <div
                key={d}
                style={{
                  padding: "9px 11px",
                  borderRadius: 10,
                  background: theme.bg.subtle,
                  border: `1px solid ${theme.border.subtle}`,
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 600, color: theme.text.tertiary }}>
                  {d === "Total" ? "Cyprus Total" : d}
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, color: theme.text.primary, fontVariantNumeric: "tabular-nums" }}>
                  {start.toFixed(1)}k → {end.toFixed(1)}k
                </div>
                <div style={{ fontSize: 11, fontWeight: 600, color: CYSTAT_PAL.teal }}>+{pct.toFixed(1)}% since 1992</div>
              </div>
            );
          })}
        </div>

        <MultiLineChart
          years={yearsPop}
          series={popSeries}
          yMinOverride={0}
          yFormat={(v) => `${fmtNum(v, 0)}k`}
          valueFormat={(v) => `${v.toFixed(1)}k`}
        />
        <SourceCitation kind="cystat-db" text={tableNote(["1820055E"])} />
      </SectionCard>

      <SectionCard
        title="Population by Citizenship Group (2013 to 2025)"
        subtitle="Non-EU residents rose from 100,916 in 2020 to 152,931 at end-2025 (+51.5%), while Cypriot citizens reached 744,385"
        accent={CYSTAT_PAL.copper}
      >
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))", gap: 10 }}>
          {[
            {
              label: "Cypriot Citizens (2025)",
              val: fmtNum(cyp25),
              sub: `${((cyp25 / tot25) * 100).toFixed(1)}% of total population`,
              color: CYSTAT_PAL.aegean,
            },
            {
              label: "Other EU Citizens (2025)",
              val: fmtNum(eu25),
              sub: `${((eu25 / tot25) * 100).toFixed(1)}% of total population`,
              color: CYSTAT_PAL.teal,
            },
            {
              label: "Non-EU Citizens (2025)",
              val: fmtNum(nonEu25),
              sub: `${((nonEu25 / tot25) * 100).toFixed(1)}% share (up from ${fmtNum(nonEu20)} in 2020)`,
              color: CYSTAT_PAL.copper,
            },
          ].map((c) => (
            <div
              key={c.label}
              style={{
                padding: "10px 12px",
                borderRadius: 10,
                background: theme.bg.subtle,
                border: `1px solid ${theme.border.subtle}`,
                borderLeft: `3px solid ${c.color}`,
              }}
            >
              <div style={{ fontSize: 11.5, color: theme.text.tertiary }}>{c.label}</div>
              <div style={{ fontSize: 20, fontWeight: 750, color: theme.text.primary, fontVariantNumeric: "tabular-nums" }}>{c.val}</div>
              <div style={{ fontSize: 11.5, color: theme.text.secondary }}>{c.sub}</div>
            </div>
          ))}
        </div>

        <StackedColumnChart
          years={citYears}
          series={[
            { id: "cyp", label: "Cypriot", color: CYSTAT_PAL.aegean, values: cystatDb.citizenship.cypriot },
            { id: "eu", label: "Other EU", color: CYSTAT_PAL.teal, values: cystatDb.citizenship.otherEu },
            { id: "noneu", label: "Non-EU", color: CYSTAT_PAL.copper, values: cystatDb.citizenship.nonEu },
          ]}
          yFormat={(v) => `${fmtNum(v / 1000, 0)}k`}
          valueFormat={(v) => fmtNum(v, 0)}
        />
        <SourceCitation kind="cystat-db" text={tableNote(["1820035E"])} />
      </SectionCard>
    </div>
  );
}

/* ========================================================================== */
/* 3. WAGES VS. LONG-TERM INFLATION (1110020E, 0410050E)                      */
/* ========================================================================== */

export function WagesAndInflationSection() {
  const theme = useGrokTheme();
  const [wageMode, setWageMode] = useState<"Mean vs Median" | "Men vs Women (Mean)">("Mean vs Median");

  const earnYears = cystatDb.earnings.years;
  const lastEarn = earnYears.length - 1;
  const mean25 = cystatDb.earnings.meanTotal[lastEarn] ?? 0;
  const med25 = cystatDb.earnings.medianTotal[lastEarn] ?? 0;
  const male25 = cystatDb.earnings.meanMales[lastEarn] ?? 0;
  const female25 = cystatDb.earnings.meanFemales[lastEarn] ?? 0;

  const wageSeries =
    wageMode === "Mean vs Median"
      ? [
          { id: "mean", label: "Mean monthly earnings", color: CYSTAT_PAL.aegean, values: cystatDb.earnings.meanTotal },
          { id: "median", label: "Median monthly earnings", color: CYSTAT_PAL.copper, values: cystatDb.earnings.medianTotal },
        ]
      : [
          { id: "men", label: "Men (mean)", color: CYSTAT_PAL.aegean, values: cystatDb.earnings.meanMales },
          { id: "women", label: "Women (mean)", color: CYSTAT_PAL.teal, values: cystatDb.earnings.meanFemales },
          { id: "all", label: "Total (mean)", color: CYSTAT_PAL.slate, values: cystatDb.earnings.meanTotal, dashed: true },
        ];

  const infYears = cystatDb.inflation.years;
  const infVals = cystatDb.inflation.ratePct;
  const decadeAvg = (start: number, end: number) => {
    const vals = infYears
      .map((y, i) => (y >= start && y <= end ? infVals[i] : null))
      .filter((v): v is number => v !== null);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <SectionCard
        title="Average Monthly Earnings: Mean vs. Median & Gender Gap (2010 to 2025)"
        subtitle="In 2025, mean gross monthly earnings reached €2,591 while the median stood at €1,953; men averaged €2,764 vs €2,373 for women"
        accent={CYSTAT_PAL.aegean}
        right={
          <SegmentedControl
            options={["Mean vs Median", "Men vs Women (Mean)"] as const}
            value={wageMode}
            onChange={setWageMode}
            accent={CYSTAT_PAL.aegean}
          />
        }
      >
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 10 }}>
          {[
            { k: "2025 Mean", v: `€${fmtNum(mean25)}`, s: `+€${fmtNum(mean25 - (cystatDb.earnings.meanTotal[0] ?? 0))} since 2010` },
            { k: "2025 Median", v: `€${fmtNum(med25)}`, s: `€${fmtNum(mean25 - med25)} below the mean` },
            { k: "Men (2025 Mean)", v: `€${fmtNum(male25)}`, s: "Gross monthly earnings" },
            { k: "Women (2025 Mean)", v: `€${fmtNum(female25)}`, s: `${(((male25 - female25) / male25) * 100).toFixed(1)}% below men's mean` },
          ].map((item) => (
            <div
              key={item.k}
              style={{
                padding: "10px 12px",
                borderRadius: 10,
                background: theme.bg.subtle,
                border: `1px solid ${theme.border.subtle}`,
              }}
            >
              <div style={{ fontSize: 11.5, color: theme.text.tertiary }}>{item.k}</div>
              <div style={{ fontSize: 19, fontWeight: 750, color: theme.text.primary, fontVariantNumeric: "tabular-nums" }}>{item.v}</div>
              <div style={{ fontSize: 11.5, color: theme.text.secondary }}>{item.s}</div>
            </div>
          ))}
        </div>

        <MultiLineChart
          years={earnYears}
          series={wageSeries}
          yFormat={(v) => `€${fmtNum(v, 0)}`}
          valueFormat={(v) => `€${fmtNum(v, 0)}`}
        />
        <SourceCitation kind="cystat-db" text={tableNote(["1110020E"])} />
      </SectionCard>

      <SectionCard
        title="66 Years of Annual CPI Inflation in Cyprus (1960 to 2025)"
        subtitle="From independence to 2025: 1974 shock (+16.2%), 1980 oil spike (+13.5%), 2013-2016 deflation, 2022 surge (+8.4%), cooling to +0.1% in 2025"
        accent={CYSTAT_PAL.coral}
      >
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 8 }}>
          {[
            { label: "1960s avg", v: decadeAvg(1960, 1969) },
            { label: "1970s avg", v: decadeAvg(1970, 1979) },
            { label: "1980s avg", v: decadeAvg(1980, 1989) },
            { label: "1990s avg", v: decadeAvg(1990, 1999) },
            { label: "2000s avg", v: decadeAvg(2000, 2009) },
            { label: "2010s avg", v: decadeAvg(2010, 2019) },
            { label: "2020-2025 avg", v: decadeAvg(2020, 2025) },
          ].map((d) => (
            <div
              key={d.label}
              style={{
                padding: "8px 10px",
                borderRadius: 9,
                background: theme.bg.subtle,
                border: `1px solid ${theme.border.subtle}`,
              }}
            >
              <div style={{ fontSize: 10.5, color: theme.text.tertiary }}>{d.label}</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: theme.text.primary, fontVariantNumeric: "tabular-nums" }}>
                {d.v >= 0 ? "+" : ""}{d.v.toFixed(1)}%
              </div>
            </div>
          ))}
        </div>

        <InflationBarChart years={infYears} values={infVals} />
        <SourceCitation kind="cystat-db" text={tableNote(["0410050E"])} />
      </SectionCard>
    </div>
  );
}

/* ========================================================================== */
/* 4. WHERE TOURISTS STAY & 1980-2025 ARRIVALS (2022060E, 2022020E)           */
/* ========================================================================== */

const STAY_LOC_COLORS: Record<string, string> = {
  "Pafos/Polis": CYSTAT_PAL.aegean,
  "Ayia Napa": CYSTAT_PAL.copper,
  Paralimni: CYSTAT_PAL.gold,
  Larnaka: CYSTAT_PAL.teal,
  Lemesos: CYSTAT_PAL.purple,
  Lefkosia: CYSTAT_PAL.slate,
  "Other / Two or More": "#9AA4B2",
};

const ARRIVAL_MARKET_COLORS: Record<string, string> = {
  "United Kingdom": CYSTAT_PAL.aegean,
  Israel: CYSTAT_PAL.copper,
  Poland: CYSTAT_PAL.teal,
  Germany: CYSTAT_PAL.gold,
  Russia: CYSTAT_PAL.coral,
  Greece: CYSTAT_PAL.purple,
  Sweden: CYSTAT_PAL.mint,
};

export function TouristStayAndLongTermArrivalsSection() {
  const theme = useGrokTheme();
  const [stayCountry, setStayCountry] = useState<keyof typeof cystatDb.touristStay.byCountry>("Total");
  const [arrMode, setArrMode] = useState<"Total Arrivals" | "Top Source Markets">("Total Arrivals");

  const stayData = cystatDb.touristStay.byCountry[stayCountry];
  const stayLocs = ["Pafos/Polis", "Ayia Napa", "Paralimni", "Larnaka", "Lemesos", "Lefkosia", "Other / Two or More"] as const;
  const staySeries = stayLocs.map((loc) => ({
    id: loc,
    label: loc,
    color: STAY_LOC_COLORS[loc] ?? CYSTAT_PAL.slate,
    values:
      loc === "Other / Two or More"
        ? stayData.sharePct[loc].map((v, i) => {
            const hill = stayData.sharePct["Hill Resorts (2017-2019)"][i];
            if (v === null && hill === null) return null;
            return (v ?? 0) + (hill ?? 0);
          })
        : stayData.sharePct[loc],
  }));

  const stayYears = cystatDb.touristStay.years;
  const idx19 = stayYears.indexOf(2019);
  const idx25 = stayYears.indexOf(2025);
  const pafosTot19 = cystatDb.touristStay.byCountry.Total.sharePct["Pafos/Polis"][idx19] ?? 0;
  const pafosTot25 = cystatDb.touristStay.byCountry.Total.sharePct["Pafos/Polis"][idx25] ?? 0;
  const pafosUk19 = cystatDb.touristStay.byCountry["United Kingdom"].sharePct["Pafos/Polis"][idx19] ?? 0;
  const pafosUk25 = cystatDb.touristStay.byCountry["United Kingdom"].sharePct["Pafos/Polis"][idx25] ?? 0;
  const selectedPafos19 = stayData.sharePct["Pafos/Polis"][idx19];
  const selectedPafos25 = stayData.sharePct["Pafos/Polis"][idx25];
  const stayWho = stayCountry === "Total" ? "all tourists" : `tourists from ${stayCountry}`;
  const staySubtitle =
    selectedPafos19 === null || selectedPafos25 === null
      ? `Share of ${stayWho} staying in Pafos/Polis. 2020 has no published location breakdown.`
      : `Pafos/Polis accounted for ${selectedPafos19.toFixed(1)}% of stays by ${stayWho} in 2019 and ${selectedPafos25.toFixed(1)}% in 2025. 2020 has no published location breakdown.`;

  const arrYears = cystatDb.touristArrivals.years;
  const arrSeries =
    arrMode === "Total Arrivals"
      ? [
          {
            id: "Total",
            label: "Total Tourist Arrivals",
            color: CYSTAT_PAL.copper,
            values: cystatDb.touristArrivals.series.Total,
          },
        ]
      : (["United Kingdom", "Israel", "Poland", "Germany", "Russia", "Greece", "Sweden"] as const).map((c) => ({
          id: c,
          label: c,
          color: ARRIVAL_MARKET_COLORS[c],
          values: cystatDb.touristArrivals.series[c],
        }));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <SectionCard
        title="Where Tourists Actually Stay in Cyprus (2017 to 2025)"
        subtitle={staySubtitle}
        accent={CYSTAT_PAL.aegean}
        right={
          <select
            aria-label="Filter tourist stay by country"
            value={stayCountry}
            onChange={(e) => setStayCountry(e.target.value as keyof typeof cystatDb.touristStay.byCountry)}
            style={{
              padding: "6px 10px",
              borderRadius: 9,
              border: `1px solid ${theme.border.default}`,
              background: theme.bg.subtle,
              color: theme.text.primary,
              fontSize: 12.5,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {cystatDb.touristStay.countries.map((c) => (
              <option key={c} value={c}>
                {c === "Total" ? "All Countries (Total)" : c}
              </option>
            ))}
          </select>
        }
      >
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 10 }}>
          <div
            style={{
              padding: "10px 12px",
              borderRadius: 10,
              background: theme.bg.subtle,
              border: `1px solid ${theme.border.subtle}`,
              borderLeft: `3px solid ${CYSTAT_PAL.aegean}`,
            }}
          >
            <div style={{ fontSize: 11.5, color: theme.text.tertiary }}>Pafos/Polis Share (All Tourists)</div>
            <div style={{ fontSize: 19, fontWeight: 750, color: theme.text.primary, fontVariantNumeric: "tabular-nums" }}>
              {pafosTot19.toFixed(1)}% → {pafosTot25.toFixed(1)}%
            </div>
            <div style={{ fontSize: 11.5, color: theme.text.secondary }}>2019 to 2025 (-{(pafosTot19 - pafosTot25).toFixed(1)} pp)</div>
          </div>
          <div
            style={{
              padding: "10px 12px",
              borderRadius: 10,
              background: theme.bg.subtle,
              border: `1px solid ${theme.border.subtle}`,
              borderLeft: `3px solid ${CYSTAT_PAL.copper}`,
            }}
          >
            <div style={{ fontSize: 11.5, color: theme.text.tertiary }}>UK Tourists Staying in Pafos/Polis</div>
            <div style={{ fontSize: 19, fontWeight: 750, color: theme.text.primary, fontVariantNumeric: "tabular-nums" }}>
              {pafosUk19.toFixed(1)}% → {pafosUk25.toFixed(1)}%
            </div>
            <div style={{ fontSize: 11.5, color: theme.text.secondary }}>2019 to 2025 (-{(pafosUk19 - pafosUk25).toFixed(1)} pp)</div>
          </div>
        </div>

        <StackedColumnChart
          years={stayYears}
          series={staySeries}
          maxOverride={102}
          yFormat={(v) => `${fmtNum(v, 0)}%`}
          valueFormat={(v) => `${v.toFixed(1)}%`}
        />
        <SourceCitation kind="cystat-db" text={tableNote(["2022060E"])} />
      </SectionCard>

      <SectionCard
        title="45 Years of Tourist Arrivals by Country of Residence (1980 to 2025)"
        subtitle="Annual arrivals grew nearly 13x from 353,375 in 1980 to a record 4,534,073 in 2025, with Israel and Poland surging after 2021"
        accent={CYSTAT_PAL.copper}
        right={
          <SegmentedControl
            options={["Total Arrivals", "Top Source Markets"] as const}
            value={arrMode}
            onChange={setArrMode}
            accent={CYSTAT_PAL.copper}
          />
        }
      >
        <MultiLineChart
          years={arrYears}
          series={arrSeries}
          yMinOverride={0}
          yFormat={(v) => (v >= 1_000_000 ? `${(v / 1_000_000).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 2 })}M` : `${fmtNum(v / 1000, 0)}k`)}
          valueFormat={(v) => fmtNum(v, 0)}
        />
        <SourceCitation kind="cystat-db" text={tableNote(["2022020E"])} />
      </SectionCard>
    </div>
  );
}

/* ========================================================================== */
/* 5. BURIED 2026 POCKET-BOOK STORIES ON HIGHLIGHTS                           */
/* ========================================================================== */

export function BuriedPocketBookStories({
  onNavigate,
}: {
  onNavigate: (chapter: "housing" | "people") => void;
}) {
  const theme = useGrokTheme();
  const stories = [
    {
      title: "Housing Permit Boom",
      badge: "Construction (p.27)",
      accent: CYSTAT_PAL.copper,
      headline: "9,292 → 16,171 dwelling units",
      delta: "+74.0% (2020 to 2025 p)",
      body: "Authorised permit value climbed from €2,710mn to €4,007mn (+47.9%), while average construction cost per m² of new private dwellings rose from €1,024 (2020) to €1,204 (2024).",
      ctaLabel: "Open Housing & Districts →",
      target: "housing" as const,
    },
    {
      title: "Rising Inequality as Arrears Fall",
      badge: "Living Conditions (p.9)",
      accent: CYSTAT_PAL.aegean,
      headline: "Gini 29.3 → 31.2",
      delta: "Arrears 15.4% → 12.0%",
      body: "Income inequality widened by 1.9 Gini points between 2020 and 2025 p even as the share of households in arrears on mortgage, rent, or utility bills fell by 3.4 percentage points.",
      ctaLabel: "Open People & Districts →",
      target: "people" as const,
    },
    {
      title: "Prison Population Nearly Doubled",
      badge: "Crime & Justice (p.10)",
      accent: CYSTAT_PAL.coral,
      headline: "632 → 1,167 prisoners",
      delta: "+84.7% (2020 to 2025 p)",
      body: "The prison population on 1 September rose from 632 in 2020 to 1,167 in 2025 p, lifting the incarceration rate from 71 to 118 prisoners per 100,000 population.",
      ctaLabel: "Open People & Districts →",
      target: "people" as const,
    },
  ];

  return (
    <SectionCard
      title="Buried Stories in the 2026 Pocket-Book"
      subtitle="Three shifts tucked inside the official 48-page CYSTAT 2026 edition"
      accent={CYSTAT_PAL.copper}
    >
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
        {stories.map((s) => (
          <div
            key={s.title}
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: 10,
              padding: "14px 16px",
              borderRadius: 12,
              background: theme.bg.subtle,
              border: `1px solid ${theme.border.weak}`,
              borderTop: `3px solid ${s.accent}`,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 13.5, fontWeight: 700, color: theme.text.primary }}>{s.title}</span>
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 600,
                    color: s.accent,
                    background: `${s.accent}16`,
                    padding: "2px 7px",
                    borderRadius: 999,
                    whiteSpace: "nowrap",
                  }}
                >
                  {s.badge}
                </span>
              </div>
              <div style={{ fontSize: 20, fontWeight: 750, color: theme.text.primary, fontVariantNumeric: "tabular-nums" }}>
                {s.headline}
              </div>
              <div style={{ fontSize: 12, fontWeight: 600, color: s.accent, fontVariantNumeric: "tabular-nums" }}>
                {s.delta}
              </div>
              <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5, color: theme.text.secondary }}>{s.body}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(s.target)}
              style={{
                alignSelf: "flex-start",
                border: "none",
                background: "transparent",
                padding: 0,
                cursor: "pointer",
                fontSize: 12,
                fontWeight: 700,
                color: s.accent,
              }}
            >
              {s.ctaLabel}
            </button>
          </div>
        ))}
      </div>
      <SourceCitation
        kind="pocket-book"
        text="Statistical Service of Cyprus, Cyprus in Figures, 2026 Edition (PDF tables: Living Conditions p.9, Crime p.10, Construction p.27). Figures are not mixed with CYSTAT-DB API series."
      />
    </SectionCard>
  );
}
