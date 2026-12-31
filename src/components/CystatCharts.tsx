import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useGrokTheme } from "../kitShim";

export const CYSTAT_PAL = {
  copper: "#D4742C",
  aegean: "#0C64C1",
  sky: "#1084FE",
  teal: "#009957",
  mint: "#00BCA6",
  gold: "#C27400",
  coral: "#C21D2E",
  slate: "#6E7781",
  purple: "#7C4DFF",
} as const;

export function fmtNum(n: number, decimals = 0): string {
  return n.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function fmtIsoDate(iso: string | null | undefined): string {
  if (!iso) return "n/a";
  return iso.slice(0, 10);
}

export function SourceCitation({
  kind,
  text,
}: {
  kind: "cystat-db" | "pocket-book";
  text: string;
}) {
  const theme = useGrokTheme();
  const accent = kind === "cystat-db" ? CYSTAT_PAL.aegean : CYSTAT_PAL.copper;
  const label = kind === "cystat-db" ? "CYSTAT-DB" : "2026 Pocket-Book";
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 8,
        paddingTop: 10,
        marginTop: 4,
        borderTop: `1px solid ${theme.border.subtle}`,
        fontSize: 11.5,
        color: theme.text.tertiary,
      }}
    >
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          padding: "2px 8px",
          borderRadius: 999,
          fontSize: 10.5,
          fontWeight: 700,
          letterSpacing: "0.02em",
          color: accent,
          background: `${accent}16`,
          border: `1px solid ${accent}30`,
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </span>
      <span>{text}</span>
    </div>
  );
}

export function SectionCard({
  title,
  subtitle,
  accent,
  right,
  children,
}: {
  title: string;
  subtitle?: string;
  accent?: string;
  right?: ReactNode;
  children: ReactNode;
}) {
  const theme = useGrokTheme();
  return (
    <section
      style={{
        background: theme.bg.elevated,
        border: `1px solid ${theme.border.default}`,
        borderTop: accent ? `3px solid ${accent}` : `1px solid ${theme.border.default}`,
        borderRadius: 14,
        padding: "18px 20px",
        display: "flex",
        flexDirection: "column",
        gap: 14,
        minWidth: 0,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 10,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <h3
            style={{
              margin: 0,
              fontSize: 16,
              fontWeight: 700,
              color: theme.text.primary,
              letterSpacing: "-0.01em",
            }}
          >
            {title}
          </h3>
          {subtitle && (
            <div style={{ fontSize: 12.5, color: theme.text.secondary, marginTop: 3 }}>
              {subtitle}
            </div>
          )}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accent = CYSTAT_PAL.copper,
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  accent?: string;
}) {
  const theme = useGrokTheme();
  return (
    <div
      style={{
        display: "inline-flex",
        flexWrap: "wrap",
        gap: 4,
        padding: 3,
        borderRadius: 10,
        background: theme.bg.subtle,
        border: `1px solid ${theme.border.weak}`,
      }}
    >
      {options.map((opt) => {
        const active = opt === value;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            style={{
              border: "none",
              cursor: "pointer",
              padding: "5px 11px",
              borderRadius: 7,
              fontSize: 12,
              fontWeight: active ? 700 : 500,
              background: active ? accent : "transparent",
              color: active ? "#FFFFFF" : theme.text.secondary,
              transition: `all ${theme.motion.hover} ${theme.motion.easing}`,
              whiteSpace: "nowrap",
            }}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

function niceYScale(min: number, max: number): { min: number; max: number; ticks: number[] } {
  let lo = min;
  let hi = max;
  if (lo === hi) {
    if (lo === 0) {
      hi = 1;
    } else {
      const delta = Math.abs(lo) * 0.1;
      hi = lo + delta;
      lo = lo - delta;
    }
  }

  const range = hi - lo;
  const magnitude = 10 ** Math.floor(Math.log10(range));
  let step = magnitude * 10;
  search: for (let exponent = -3; exponent <= 2; exponent++) {
    for (const multiple of [1, 2, 2.5, 5]) {
      const candidate = multiple * magnitude * 10 ** exponent;
      const count = Math.ceil(hi / candidate - 1e-10) - Math.floor(lo / candidate + 1e-10);
      if (count <= 7) {
        step = candidate;
        break search;
      }
    }
  }

  const first = Math.floor(lo / step + 1e-10);
  const last = Math.ceil(hi / step - 1e-10);
  const ticks = Array.from({ length: last - first + 1 }, (_, index) => {
    const value = Number(((first + index) * step).toPrecision(12));
    return value === 0 ? 0 : value;
  });
  return { min: ticks[0], max: ticks[ticks.length - 1], ticks };
}

export type LineSeries = {
  id: string;
  label: string;
  color: string;
  values: readonly (number | null)[];
  dashed?: boolean;
};

export function MultiLineChart({
  years,
  series,
  height = 260,
  yFormat,
  valueFormat,
  yMinOverride,
  showZeroLine = false,
}: {
  years: readonly number[];
  series: readonly LineSeries[];
  height?: number;
  yFormat?: (v: number) => string;
  valueFormat?: (v: number) => string;
  yMinOverride?: number;
  showZeroLine?: boolean;
}) {
  const theme = useGrokTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(720);
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      if (el.clientWidth > 0) setContainerWidth(el.clientWidth);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [hidden, setHidden] = useState<Record<string, boolean>>({});

  const activeSeries = series.filter((s) => !hidden[s.id]);
  const allVals = activeSeries.flatMap((s) => s.values.filter((v): v is number => v !== null));
  const rawMin = allVals.length ? Math.min(...allVals) : 0;
  const rawMax = allVals.length ? Math.max(...allVals) : 100;
  const domainMin = yMinOverride !== undefined ? Math.min(yMinOverride, rawMin) : Math.min(rawMin, showZeroLine ? 0 : rawMin);
  const domainMax = showZeroLine ? Math.max(rawMax, 0) : rawMax;
  const { min: yMin, max: yMax, ticks: yTicks } = niceYScale(domainMin, domainMax);

  const compact = containerWidth < 500;
  const W = compact ? containerWidth : 720;
  const H = compact ? 230 : height;
  const padL = 58;
  const padR = 18;
  const padT = 16;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xOf = (i: number) =>
    years.length <= 1 ? padL + plotW / 2 : padL + (i / (years.length - 1)) * plotW;
  const yOf = (v: number) => padT + ((yMax - v) / (yMax - yMin || 1)) * plotH;

  const baseStep = years.length <= 12 ? 1 : years.length <= 26 ? 3 : 5;
  const xStep = compact
    ? Math.max(baseStep, Math.ceil(Math.max(1, years.length - 1) / Math.max(1, Math.floor(plotW / 44))))
    : baseStep;
  const formatY = yFormat ?? ((v: number) => fmtNum(v, 0));
  const formatVal = valueFormat ?? formatY;

  const activeIdx = hoverIdx ?? years.length - 1;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {series.map((s) => {
            const isOff = Boolean(hidden[s.id]);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setHidden((prev) => ({ ...prev, [s.id]: !prev[s.id] }))}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "3px 9px",
                  borderRadius: 999,
                  border: `1px solid ${isOff ? theme.border.weak : s.color + "55"}`,
                  background: isOff ? "transparent" : `${s.color}12`,
                  color: isOff ? theme.text.tertiary : theme.text.primary,
                  fontSize: 11.5,
                  fontWeight: 600,
                  cursor: "pointer",
                  opacity: isOff ? 0.55 : 1,
                }}
              >
                <span
                  style={{
                    width: 10,
                    height: 3,
                    borderRadius: 2,
                    background: s.color,
                    display: "inline-block",
                  }}
                />
                {s.label}
              </button>
            );
          })}
        </div>
        <div
          style={{
            fontSize: 12,
            color: theme.text.secondary,
            fontVariantNumeric: "tabular-nums",
            fontWeight: 600,
          }}
        >
          Year {years[activeIdx]}
          {hoverIdx === null ? " (latest)" : ""}
        </div>
      </div>

      {/* Readout strip for hovered or latest year */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 8,
          padding: "8px 12px",
          borderRadius: 10,
          background: theme.bg.subtle,
          border: `1px solid ${theme.border.subtle}`,
          fontSize: 12,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {activeSeries.map((s) => {
          const val = s.values[activeIdx];
          return (
            <div key={s.id} style={{ display: "inline-flex", alignItems: "center", gap: 5, marginRight: 8 }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: s.color }} />
              <span style={{ color: theme.text.secondary }}>{s.label}:</span>
              <strong style={{ color: theme.text.primary }}>{val === null ? "n/a" : formatVal(val)}</strong>
            </div>
          );
        })}
      </div>

      <div ref={containerRef} style={{ width: "100%", overflowX: "auto" }}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          style={{ width: "100%", minWidth: 0, height: "auto", display: "block" }}
          onMouseLeave={() => setHoverIdx(null)}
        >
          {yTicks.map((tv, i) => {
            const y = yOf(tv);
            return (
              <g key={i}>
                <line x1={padL} x2={W - padR} y1={y} y2={y} stroke={theme.border.subtle} strokeDasharray="3 3" />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10.5"
                  fill={theme.text.tertiary}
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {formatY(tv)}
                </text>
              </g>
            );
          })}

          {showZeroLine && yMin < 0 && yMax > 0 && (
            <line x1={padL} x2={W - padR} y1={yOf(0)} y2={yOf(0)} stroke={theme.border.strong} strokeWidth={1.2} />
          )}

          {years.map((yr, i) => {
            if (i % xStep !== 0 && i !== years.length - 1) return null;
            if (compact && i !== years.length - 1 && xOf(years.length - 1) - xOf(i) < 36) return null;
            return (
              <text
                key={yr}
                x={xOf(i)}
                y={H - 8}
                textAnchor={compact && i === years.length - 1 ? "end" : "middle"}
                fontSize="10.5"
                fill={theme.text.tertiary}
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {yr}
              </text>
            );
          })}

          {/* Hover vertical guide */}
          <line
            x1={xOf(activeIdx)}
            x2={xOf(activeIdx)}
            y1={padT}
            y2={H - padB}
            stroke={theme.border.default}
            strokeDasharray="3 3"
          />

          {/* Series paths */}
          {activeSeries.map((s) => {
            const segments: string[] = [];
            let cur: string[] = [];
            s.values.forEach((v, i) => {
              if (v === null) {
                if (cur.length > 0) {
                  segments.push(cur.join(" "));
                  cur = [];
                }
              } else {
                cur.push(`${cur.length === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`);
              }
            });
            if (cur.length > 0) segments.push(cur.join(" "));
            const activeVal = s.values[activeIdx];
            return (
              <g key={s.id}>
                {segments.map((d, si) => (
                  <path
                    key={si}
                    d={d}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={2.2}
                    strokeDasharray={s.dashed ? "5 4" : undefined}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ))}
                {activeVal !== null && (
                  <circle
                    cx={xOf(activeIdx)}
                    cy={yOf(activeVal)}
                    r={4}
                    fill={s.color}
                    stroke={theme.bg.elevated}
                    strokeWidth={1.6}
                  />
                )}
              </g>
            );
          })}

          {/* Invisible hover columns */}
          {years.map((yr, i) => {
            const colW = years.length <= 1 ? plotW : plotW / (years.length - 1);
            const left = Math.max(padL, xOf(i) - colW / 2);
            const right = Math.min(W - padR, xOf(i) + colW / 2);
            return (
              <rect
                key={yr}
                x={left}
                y={padT}
                width={Math.max(0, right - left)}
                height={plotH}
                fill="transparent"
                style={{ cursor: "pointer" }}
                onMouseEnter={() => setHoverIdx(i)}
                onClick={() => setHoverIdx(i)}
              />
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export type StackSeries = {
  id: string;
  label: string;
  color: string;
  values: readonly (number | null)[];
};

export function StackedColumnChart({
  years,
  series,
  height = 240,
  yFormat,
  valueFormat,
  maxOverride,
}: {
  years: readonly number[];
  series: readonly StackSeries[];
  height?: number;
  yFormat?: (v: number) => string;
  valueFormat?: (v: number) => string;
  maxOverride?: number;
}) {
  const theme = useGrokTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(720);
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      if (el.clientWidth > 0) setContainerWidth(el.clientWidth);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const totals = years.map((_, i) =>
    series.reduce((sum, s) => sum + (s.values[i] ?? 0), 0)
  );
  const missingYear = years.map((_, i) => series.every((item) => item.values[i] === null));
  const dataMax = Math.max(...totals, 1);
  const scaleTop = maxOverride !== undefined ? Math.max(maxOverride, dataMax) : dataMax;
  const { max: yMax, ticks: yTicks } = niceYScale(0, scaleTop);

  const compact = containerWidth < 500;
  const W = compact ? Math.max(containerWidth, 1) : 720;
  const H = compact ? 220 : height;
  const padL = 56;
  const padR = 14;
  const padT = 14;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const slotW = plotW / Math.max(years.length, 1);
  const barW = Math.max(6, Math.min(34, slotW * 0.68));
  const yOf = (v: number) => padT + ((yMax - v) / (yMax || 1)) * plotH;
  const baseStep = years.length <= 13 ? 1 : years.length <= 26 ? 2 : 4;
  const xStep = compact
    ? Math.max(baseStep, Math.ceil(years.length / Math.max(1, Math.floor((W - padL - padR) / 42))))
    : baseStep;
  const formatY = yFormat ?? ((v: number) => fmtNum(v, 0));
  const formatVal = valueFormat ?? formatY;

  const activeIdx = hoverIdx ?? years.length - 1;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {series.map((s) => (
            <div key={s.id} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11.5, color: theme.text.secondary }}>
              <span style={{ width: 9, height: 9, borderRadius: 2, background: s.color }} />
              {s.label}
            </div>
          ))}
        </div>
        <div style={{ fontSize: 12, fontWeight: 600, color: theme.text.secondary, fontVariantNumeric: "tabular-nums" }}>
          Year {years[activeIdx]}: <strong style={{ color: theme.text.primary }}>{missingYear[activeIdx] ? "n/a" : formatVal(totals[activeIdx])}</strong>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
          padding: "8px 12px",
          borderRadius: 10,
          background: theme.bg.subtle,
          border: `1px solid ${theme.border.subtle}`,
          fontSize: 12,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {series.map((s) => {
          const val = s.values[activeIdx];
          return (
            <div key={s.id} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
              <span style={{ width: 7, height: 7, borderRadius: 2, background: s.color }} />
              <span style={{ color: theme.text.secondary }}>{s.label}:</span>
              <strong style={{ color: theme.text.primary }}>{val === null ? "n/a" : formatVal(val)}</strong>
            </div>
          );
        })}
      </div>

      <div ref={containerRef} style={{ width: "100%", overflowX: "hidden" }}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          style={{ width: "100%", minWidth: 0, height: "auto", display: "block" }}
          onMouseLeave={() => setHoverIdx(null)}
        >
          {yTicks.map((tv, i) => {
            const y = yOf(tv);
            return (
              <g key={i}>
                <line x1={padL} x2={W - padR} y1={y} y2={y} stroke={theme.border.subtle} strokeDasharray="3 3" />
                <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10.5" fill={theme.text.tertiary} style={{ fontVariantNumeric: "tabular-nums" }}>
                  {formatY(tv)}
                </text>
              </g>
            );
          })}

          {years.map((yr, i) => {
            const cx = padL + i * slotW + slotW / 2;
            let acc = 0;
            const isActive = i === activeIdx;
            return (
              <g
                key={yr}
                style={{ cursor: "pointer" }}
                onMouseEnter={() => setHoverIdx(i)}
                onClick={() => setHoverIdx(i)}
              >
                <rect
                  x={padL + i * slotW}
                  y={padT}
                  width={slotW}
                  height={plotH}
                  fill={isActive ? theme.fill.hover : "transparent"}
                />
                {series.map((s) => {
                  const val = s.values[i] ?? 0;
                  const yTop = yOf(acc + val);
                  const yBot = yOf(acc);
                  acc += val;
                  if (val <= 0) return null;
                  return (
                    <rect
                      key={s.id}
                      x={cx - barW / 2}
                      y={yTop}
                      width={barW}
                      height={Math.max(0.5, yBot - yTop)}
                      fill={s.color}
                      opacity={isActive ? 1 : 0.85}
                    />
                  );
                })}
                {(i % xStep === 0 || i === years.length - 1) &&
                  !(compact && i !== years.length - 1 && (padL + (years.length - 1) * slotW + slotW / 2) - cx < 34) && (
                  <text
                    x={cx}
                    y={H - 8}
                    textAnchor={compact && i === years.length - 1 ? "end" : "middle"}
                    fontSize="10.5"
                    fontWeight={isActive ? 700 : 400}
                    fill={isActive ? theme.text.primary : theme.text.tertiary}
                    style={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    {yr}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function InflationBarChart({
  years,
  values,
  height = 240,
}: {
  years: readonly number[];
  values: readonly (number | null)[];
  height?: number;
}) {
  const theme = useGrokTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(740);
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      if (el.clientWidth > 0) setContainerWidth(el.clientWidth);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const valid = values.filter((v): v is number => v !== null);
  const { min: minVal, max: maxVal, ticks: yTicks } = niceYScale(
    Math.min(0, ...valid),
    Math.max(0, ...valid),
  );

  const compact = containerWidth < 500;
  const W = compact ? Math.max(containerWidth, 1) : 740;
  const H = compact ? 230 : height;
  const padL = 46;
  const padR = 14;
  const padT = 18;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const slotW = plotW / Math.max(years.length, 1);
  const barW = Math.max(4, slotW * 0.72);
  const yOf = (v: number) => padT + ((maxVal - v) / (maxVal - minVal || 1)) * plotH;
  const zeroY = yOf(0);
  const activeIdx = hoverIdx ?? years.length - 1;
  const activeVal = values[activeIdx];

  const milestones: { year: number; label: string }[] = [
    { year: 1974, label: "1974 (+16.2%)" },
    { year: 1980, label: "1980 (+13.5%)" },
    { year: 2022, label: "2022 (+8.4%)" },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
          padding: "8px 12px",
          borderRadius: 10,
          background: theme.bg.subtle,
          border: `1px solid ${theme.border.subtle}`,
          fontSize: 12.5,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <div>
          <span style={{ color: theme.text.secondary }}>Selected year: </span>
          <strong style={{ color: theme.text.primary }}>{years[activeIdx]}</strong>
          <span style={{ color: theme.text.secondary }}> | Annual CPI inflation: </span>
          <strong
            style={{
              color:
                activeVal === null
                  ? theme.text.tertiary
                  : activeVal < 0
                    ? CYSTAT_PAL.aegean
                    : activeVal >= 5
                      ? CYSTAT_PAL.coral
                      : CYSTAT_PAL.copper,
            }}
          >
            {activeVal === null ? "n/a" : `${activeVal > 0 ? "+" : ""}${activeVal.toFixed(1)}%`}
          </strong>
        </div>
        <div style={{ display: "flex", gap: 10, fontSize: 11, color: theme.text.tertiary }}>
          <span>{compact ? "Tap a bar to inspect a year" : "Hover or tap a bar (1960 to 2025)"}</span>
        </div>
      </div>

      <div ref={containerRef} style={{ width: "100%", overflowX: "hidden" }}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          style={{ width: "100%", minWidth: 0, height: "auto", display: "block" }}
          onMouseLeave={() => setHoverIdx(null)}
        >
          {yTicks.map((tv) => {
            const y = yOf(tv);
            return (
              <g key={tv}>
                <line
                  x1={padL}
                  x2={W - padR}
                  y1={y}
                  y2={y}
                  stroke={tv === 0 ? theme.border.strong : theme.border.subtle}
                  strokeDasharray={tv === 0 ? undefined : "3 3"}
                />
                <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10.5" fill={theme.text.tertiary}>
                  {tv}%
                </text>
              </g>
            );
          })}

          {years.map((yr, i) => {
            const val = values[i];
            const cx = padL + i * slotW + slotW / 2;
            const isActive = i === activeIdx;
            const fill =
              val === null
                ? "transparent"
                : val < 0
                  ? CYSTAT_PAL.aegean
                  : val >= 6
                    ? CYSTAT_PAL.coral
                    : CYSTAT_PAL.copper;
            const yTop = val === null ? zeroY : val >= 0 ? yOf(val) : zeroY;
            const barH = val === null ? 0 : Math.abs(yOf(val) - zeroY);

            return (
              <g key={yr} style={{ cursor: "pointer" }} onMouseEnter={() => setHoverIdx(i)} onClick={() => setHoverIdx(i)}>
                <rect
                  x={padL + i * slotW}
                  y={padT}
                  width={slotW}
                  height={plotH}
                  fill={isActive ? theme.fill.hover : "transparent"}
                />
                {val !== null && (
                  <rect
                    x={cx - barW / 2}
                    y={yTop}
                    width={barW}
                    height={Math.max(1, barH)}
                    rx={1.5}
                    fill={fill}
                    opacity={isActive ? 1 : 0.82}
                  />
                )}
                {(compact ? yr % 20 === 0 || i === years.length - 1 : yr % 10 === 0 || i === years.length - 1) &&
                  !(compact && i !== years.length - 1 && (padL + (years.length - 1) * slotW + slotW / 2) - cx < 36) && (
                  <text
                    x={cx}
                    y={H - 8}
                    textAnchor={compact && i === years.length - 1 ? "end" : "middle"}
                    fontSize="10.5"
                    fill={isActive ? theme.text.primary : theme.text.tertiary}
                  >
                    {yr}
                  </text>
                )}
              </g>
            );
          })}

          {milestones.map((m) => {
            const idx = years.indexOf(m.year);
            if (idx < 0) return null;
            const val = values[idx] ?? 0;
            const cx = padL + idx * slotW + slotW / 2;
            const y = Math.max(padT + 10, yOf(val) - 6);
            return (
              <text
                key={m.year}
                x={cx}
                y={y}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight={700}
                fill={CYSTAT_PAL.coral}
              >
                {compact ? String(m.year) : m.label}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
