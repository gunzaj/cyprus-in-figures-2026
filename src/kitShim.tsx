import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type ThemeKind = "light" | "dark";

const FONT_FAMILY = 'Inter, -apple-system, BlinkMacSystemFont, system-ui, "Segoe UI", sans-serif';

const LIGHT = {
  bg: { base: "#fcfcfc", subtle: "#f7f7f7", elevated: "#fcfcfc" },
  text: {
    primary: "#141414",
    secondary: "#14141499",
    tertiary: "#14141466",
    onColor: "#fcfcfc",
    onPrimary: "#fcfcfc",
    accent: "#0c64c1",
    success: "#009957",
    warning: "#c27400",
    danger: "#c21d2e",
  },
  fill: {
    primary: "#070707",
    primaryHover: "#2f2f2f",
    secondary: "#77777717",
    secondaryHover: "#77777726",
    hover: "#1414140f",
    pressed: "#14141417",
    accent: "#1084fe",
  },
  border: { subtle: "#1414140d", weak: "#1414141a", default: "#14141426", strong: "#1414144d", focus: "#14141466" },
  dataviz: {
    categorical: ["#1084FE", "#FF9800", "#00BCA6"],
    other: "#777777",
    negative: "#FF263C",
    singleSeriesRest: "#80BEFE",
    sequential: ["#80BEFE", "#459FFE", "#1084FE", "#0C64C1", "#084382"],
    diverging: ["#C21D2E", "#FF8C98", "#E8E8E8", "#80BEFE", "#0C64C1"],
  },
};

const DARK = {
  bg: { base: "#070707", subtle: "#111111", elevated: "#181818" },
  text: {
    primary: "#fcfcfc",
    secondary: "#fcfcfc99",
    tertiary: "#fcfcfc66",
    onColor: "#fcfcfc",
    onPrimary: "#141414",
    accent: "#459ffe",
    success: "#38d591",
    warning: "#ffaf38",
    danger: "#ff5667",
  },
  fill: {
    primary: "#fafafa",
    primaryHover: "#d5d5d5",
    secondary: "#7777772c",
    secondaryHover: "#77777747",
    hover: "#fcfcfc14",
    pressed: "#fcfcfc1f",
    accent: "#1084fe",
  },
  border: { subtle: "#fcfcfc0d", weak: "#fcfcfc1a", default: "#fcfcfc26", strong: "#fcfcfc4d", focus: "#fcfcfc66" },
  dataviz: {
    categorical: ["#1084FE", "#FF9800", "#00BCA6"],
    other: "#777777",
    negative: "#FF263C",
    singleSeriesRest: "#084382",
    sequential: ["#084382", "#0C64C1", "#1084FE", "#459FFE", "#80BEFE"],
    diverging: ["#FF5667", "#82131F", "#262626", "#084382", "#459FFE"],
  },
};

function buildTheme(kind: ThemeKind) {
  const base = kind === "light" ? LIGHT : DARK;
  return {
    ...base,
    kind,
    font: { family: FONT_FAMILY, mono: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" },
    radius: { sm: 4, md: 8, lg: 12, xl: 16, full: 9999 },
    motion: { hover: "140ms", easing: "ease" },
  };
}

export type GrokTheme = ReturnType<typeof buildTheme>;

const STORAGE_KEY = "cyprus-figures-theme";

function systemKind(): ThemeKind {
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return "light";
}

function storedKind(): ThemeKind | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
}

type ThemeCtx = { theme: GrokTheme; toggle: () => void };
const ThemeContext = createContext<ThemeCtx | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [manual, setManual] = useState<ThemeKind | null>(() => storedKind());
  const [system, setSystem] = useState<ThemeKind>(() => systemKind());

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setSystem(mq.matches ? "dark" : "light");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const kind = manual ?? system;
  const theme = useMemo(() => buildTheme(kind), [kind]);

  useEffect(() => {
    document.documentElement.style.colorScheme = kind;
    document.documentElement.dataset.theme = kind;
    document.body.style.background = theme.bg.base;
    document.body.style.color = theme.text.primary;
  }, [kind, theme]);

  const toggle = useCallback(() => {
    setManual((prev) => {
      const next: ThemeKind = (prev ?? system) === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  }, [system]);

  const value = useMemo(() => ({ theme, toggle }), [theme, toggle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

function useThemeCtx(): ThemeCtx {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("ThemeProvider missing");
  return ctx;
}

export function useGrokTheme(): GrokTheme {
  return useThemeCtx().theme;
}

/** Light / Dark toggle shown in the top-right of the page header. */
export function ThemeToggle() {
  const { theme, toggle } = useThemeCtx();
  const dark = theme.kind === "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      title={dark ? "Switch to light theme" : "Switch to dark theme"}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "5px 11px",
        borderRadius: 999,
        border: "1px solid " + theme.border.default,
        background: theme.fill.secondary,
        color: theme.text.primary,
        fontSize: 12.5,
        fontWeight: 600,
        fontFamily: "inherit",
        cursor: "pointer",
        lineHeight: 1.2,
        transition: "all " + theme.motion.hover + " " + theme.motion.easing,
      }}
    >
      <span aria-hidden="true" style={{ fontSize: 14 }}>
        {dark ? "\u2600" : "\u263E"}
      </span>
      {dark ? "Light" : "Dark"}
    </button>
  );
}

function resolveSrc(src: string): string {
  if (src.startsWith("asset:")) {
    return import.meta.env.BASE_URL + "charts/" + src.slice("asset:".length);
  }
  return src;
}

function aspect(ratio?: string | number): string | undefined {
  if (typeof ratio === "number") return ratio > 0 ? String(ratio) : undefined;
  if (!ratio) return undefined;
  const m = /^\s*(\d+(?:\.\d+)?)\s*(?:[\/:]\s*(\d+(?:\.\d+)?))?\s*$/.exec(ratio);
  if (!m) return undefined;
  const a = Number(m[1]);
  const b = m[2] === undefined ? 1 : Number(m[2]);
  return a > 0 && b > 0 ? a + " / " + b : undefined;
}

/** Stand-in for the canvas kit Image: figure + caption, click to view full size. */
export function Image({
  src,
  alt,
  ratio,
  caption,
}: {
  src: string;
  alt: string;
  ratio?: string | number;
  caption?: string;
  fit?: "contain" | "cover";
}) {
  const theme = useGrokTheme();
  const [open, setOpen] = useState(false);
  const [broken, setBroken] = useState(false);
  const url = resolveSrc(src);
  const ar = aspect(ratio);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <figure style={{ margin: 0, display: "flex", flexDirection: "column", gap: 8, width: "100%", maxWidth: "100%" }}>
      <div
        role="button"
        tabIndex={0}
        aria-label={alt + " (click to view full size)"}
        onClick={() => !broken && setOpen(true)}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !broken) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        style={{
          position: "relative",
          boxSizing: "border-box",
          width: "100%",
          maxWidth: "100%",
          overflow: "hidden",
          borderRadius: 8,
          cursor: broken ? "default" : "zoom-in",
          background: "#ffffff",
          ...(ar ? { aspectRatio: ar } : {}),
          boxShadow: theme.kind === "light" ? "inset 0 0 0 1px " + theme.border.weak : undefined,
        }}
      >
        {broken ? (
          <div style={{ padding: 16, textAlign: "center", color: theme.text.secondary, fontSize: 14 }}>{alt}</div>
        ) : (
          <img
            src={url}
            alt={alt}
            loading="lazy"
            decoding="async"
            onError={() => setBroken(true)}
            style={{
              display: "block",
              width: "100%",
              maxWidth: "100%",
              height: ar ? "100%" : "auto",
              objectFit: "contain",
              backgroundColor: "#ffffff",
            }}
          />
        )}
      </div>
      {caption ? (
        <figcaption style={{ fontSize: 14, lineHeight: "20px", letterSpacing: "0.1px", color: theme.text.secondary }}>
          {caption}
        </figcaption>
      ) : null}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={alt}
          onClick={() => setOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0,0,0,0.82)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
            cursor: "zoom-out",
          }}
        >
          <img
            src={url}
            alt={alt}
            style={{ maxWidth: "96vw", maxHeight: "86vh", objectFit: "contain", background: "#fff", borderRadius: 8 }}
          />
          {caption ? (
            <div style={{ color: "#fcfcfc", fontSize: 14, marginTop: 12, textAlign: "center", maxWidth: 900 }}>{caption}</div>
          ) : null}
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close"
            style={{
              position: "fixed",
              top: 14,
              right: 16,
              border: "none",
              background: "rgba(255,255,255,0.15)",
              color: "#fff",
              borderRadius: 999,
              width: 36,
              height: 36,
              fontSize: 20,
              cursor: "pointer",
            }}
          >
            \u00d7
          </button>
        </div>
      )}
    </figure>
  );
}
