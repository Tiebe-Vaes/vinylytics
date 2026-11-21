import { classicOf, inkHex, inkText, type ClassicInkId, type Ink, type InkId } from "@/lib/ink";
import type { CardVisual } from "@/lib/card-options";

/**
 * The one visual element on a share card. Shapes are SVG in a 100×100 box;
 * text and cover art sit on top as HTML, because Satori draws SVG text without
 * the card fonts. Data-driven motifs read `series` (weeks, months or ranks).
 */

const RECORD = "#0f0f10";
const GROOVE = "#2a2826";
/** A second ink that reads well next to each classic; other inks borrow their nearest classic's pair. */
const PARTNER: Record<ClassicInkId, InkId> = {
  cobalt: "mustard", vermilion: "teal", mustard: "vermilion", green: "mustard",
  plum: "orange", teal: "orange", orange: "cobalt", redviolet: "mustard",
};
const STACK: Record<ClassicInkId, [InkId, InkId]> = {
  cobalt: ["mustard", "vermilion"], vermilion: ["mustard", "teal"], mustard: ["plum", "green"], green: ["mustard", "redviolet"],
  plum: ["orange", "teal"], teal: ["mustard", "orange"], orange: ["cobalt", "green"], redviolet: ["mustard", "teal"],
};

/** Averages `values` into `n` buckets and scales them to 0–1. No data yields a gentle curve rather than an empty card. */
export function shape(values: number[] | undefined, n: number): number[] {
  const src = values?.length ? values : Array.from({ length: n }, (_, i) => 0.35 + 0.5 * Math.sin((i / Math.max(1, n - 1)) * Math.PI));
  const buckets = Math.min(n, src.length);
  const out = Array.from({ length: buckets }, (_, i) => {
    const from = Math.floor((i * src.length) / buckets), to = Math.max(from + 1, Math.floor(((i + 1) * src.length) / buckets));
    const part = src.slice(from, to);
    return part.reduce((s, v) => s + v, 0) / part.length;
  });
  const max = Math.max(...out, 0);
  return out.map((v) => (max > 0 ? Math.max(0, v) / max : 0));
}

/** `hex` darkened toward black by `amount` (0–1). */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v * (1 - amount)));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

type Props = {
  visual: CardVisual; size: number; ink: Ink; series?: number[];
  artwork: string | null; badge?: string; caption?: string; edition: string; covers?: (string | null)[];
  /** The drawing for an art-* visual. */
  art?: string;
};

const display = { fontFamily: "Big Shoulders", fontWeight: 900 as const, textTransform: "uppercase" as const };

/** A record seen from above; `label` is a fill colour, and the cover replaces it when there is art.
 * A plain function, not a component: Satori serialises SVG children without rendering components. */
function record(cx: number, cy: number, r: number, series: number[], label: string, hole: string) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={RECORD} />
      {series.map((v, i) => (
        <circle key={i} cx={cx} cy={cy} r={r * (0.92 - (i * 0.5) / series.length)} fill="none" stroke={GROOVE} strokeWidth={0.25 + v * 0.9} />
      ))}
      <circle cx={cx} cy={cy} r={r * 0.34} fill={label} />
      <circle cx={cx} cy={cy} r={r * 0.04} fill={hole} />
    </g>
  );
}

/** Cover art clipped into the record label, positioned in the 100-unit box. */
function LabelArt({ src, cx, cy, r, size }: { src: string | null; cx: number; cy: number; r: number; size: number }) {
  if (!src) return null;
  const d = (r * 2 * size) / 100;
  // eslint-disable-next-line @next/next/no-img-element -- Satori renders an embedded image into the PNG.
  return <img src={src} alt="" width={d} height={d} style={{ position: "absolute", left: ((cx - r) * size) / 100, top: ((cy - r) * size) / 100, borderRadius: d / 2, objectFit: "cover" }} />;
}

export function CardVisualBox({ visual, size, ink, series, artwork, badge, caption, edition, covers, art }: Props) {
  const bg = inkHex(ink);
  const fg = inkText(bg);
  const accent = inkHex(PARTNER[classicOf(ink)]);
  const box = { position: "relative" as const, display: "flex", width: size, height: size, alignSelf: "center" as const };
  const svg = (children: React.ReactNode) => (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ position: "absolute", left: 0, top: 0 }}>{children}</svg>
  );

  if (visual.startsWith("art-")) {
    if (!art) return null;
    // eslint-disable-next-line @next/next/no-img-element -- Satori renders an embedded image into the PNG.
    return <img src={art} alt="" width={size} height={size} style={{ objectFit: "contain", alignSelf: "center" }} />;
  }

  if (visual === "cover") {
    if (!artwork) return null;
    // eslint-disable-next-line @next/next/no-img-element -- Satori renders an embedded image into the PNG.
    return <img src={artwork} alt="" width={size} height={size} style={{ objectFit: "contain", alignSelf: "center" }} />;
  }

  if (visual === "mosaic") {
    // The chart's grid view: up to nine tiles, cover art where it exists, else the rank on a stacked ink.
    const tiles = (covers?.length ? covers : [artwork]).slice(0, 9);
    const cols = tiles.length > 4 ? 3 : tiles.length > 1 ? 2 : 1;
    const gap = Math.round(size * 0.02);
    const cell = (size - gap * (cols - 1)) / cols;
    const tints = [accent, shade(accent, 0.2), inkHex(STACK[classicOf(ink)][1])];
    return (
      <div style={{ ...box, flexWrap: "wrap", gap, alignContent: "flex-start" }}>
        {tiles.map((src, i) => (
          <div key={i} style={{ position: "relative", display: "flex", width: cell, height: cell, background: tints[i % 3], alignItems: "center", justifyContent: "center" }}>
            {src
              // eslint-disable-next-line @next/next/no-img-element -- Satori renders an embedded image into the PNG.
              ? <img src={src} alt="" width={cell} height={cell} style={{ objectFit: "cover" }} />
              : <span style={{ ...display, fontSize: cell * 0.5, color: inkText(tints[i % 3]) }}>{String(i + 1).padStart(2, "0")}</span>}
            {src && <span style={{ position: "absolute", left: 0, bottom: 0, display: "flex", padding: `${cell * 0.03}px ${cell * 0.06}px`, background: RECORD, color: "#EEEBE4", fontSize: Math.max(14, cell * 0.11), fontWeight: 600 }}>{i + 1}</span>}
          </div>
        ))}
      </div>
    );
  }

  if (visual === "sleeve") {
    const rings = shape(series, 10);
    const px = (u: number) => (u * size) / 100;
    const print = { position: "absolute" as const, left: px(2), width: px(60), display: "flex", justifyContent: "center", color: fg, fontWeight: 600 as const };
    return (
      <div style={box}>
        {svg(<>
          {record(62, 50, 36, rings, accent, bg)}
          <rect x={2} y={12} width={60} height={76} fill={shade(bg, 0.32)} />
          {/* No cover: a printed sleeve (frame, catalogue line, caption) instead of a blank that reads as a missing image. */}
          {!artwork && <rect x={5} y={15} width={54} height={70} fill="none" stroke={fg} strokeWidth={0.4} opacity={0.4} />}
        </>)}
        {artwork
          // eslint-disable-next-line @next/next/no-img-element -- Satori renders an embedded image into the PNG.
          ? <img src={artwork} alt="" width={px(60)} height={px(76)} style={{ position: "absolute", left: px(2), top: px(12), objectFit: "cover" }} />
          : <>
            <div style={{ ...print, top: px(19), fontSize: Math.max(12, size * 0.036) }}>{edition}</div>
            {caption && <div style={{ ...print, top: px(74), fontSize: Math.max(12, size * 0.036) }}>{caption}</div>}
          </>}
      </div>
    );
  }

  if (visual === "grooves") {
    const rings = shape(series, 12);
    return (
      <div style={box}>
        {svg(<>
          {rings.map((v, i) => (
            <circle key={i} cx={50} cy={50} r={47 - (i * 31) / rings.length} fill="none" stroke={fg} strokeWidth={0.3 + v * 1.3} opacity={0.3 + v * 0.7} />
          ))}
          <circle cx={50} cy={50} r={13} fill={fg} />
          <circle cx={50} cy={50} r={1.4} fill={bg} />
        </>)}
        <LabelArt src={artwork} cx={50} cy={50} r={13} size={size} />
      </div>
    );
  }

  if (visual === "turntable") {
    const rings = shape(series, 10);
    return (
      <div style={box}>
        {svg(<>
          {record(44, 54, 42, rings, accent, bg)}
          <circle cx={90} cy={12} r={5} fill={fg} />
          <path d="M90 12 L82 62 L66 72" stroke={fg} strokeWidth={2.2} fill="none" strokeLinejoin="round" />
          <rect x={60} y={68} width={10} height={6} fill={fg} transform="rotate(-30 65 71)" />
        </>)}
        <LabelArt src={artwork} cx={44} cy={54} r={42 * 0.34} size={size} />
      </div>
    );
  }

  if (visual === "label") {
    const text = inkText(accent);
    return (
      <div style={box}>
        {svg(<>
          <circle cx={50} cy={50} r={48} fill={RECORD} />
          <circle cx={50} cy={50} r={44} fill="none" stroke={GROOVE} strokeWidth={0.6} />
          <circle cx={50} cy={50} r={38} fill="none" stroke={GROOVE} strokeWidth={1.2} />
          <circle cx={50} cy={50} r={30} fill={accent} />
          <circle cx={50} cy={50} r={1.6} fill={bg} />
        </>)}
        <div style={{ position: "absolute", left: size * 0.22, top: size * 0.27, width: size * 0.56, display: "flex", justifyContent: "center", color: text, fontSize: Math.max(12, size * 0.036), fontWeight: 600 }}>{edition}</div>
        {badge && <div style={{ ...display, position: "absolute", left: size * 0.2, top: size * 0.53, width: size * 0.6, display: "flex", justifyContent: "center", color: text, fontSize: size * 0.1 }}>{badge}</div>}
        {caption && <div style={{ position: "absolute", left: size * 0.22, top: size * 0.65, width: size * 0.56, display: "flex", justifyContent: "center", color: text, fontSize: Math.max(12, size * 0.032), fontWeight: 600 }}>{caption}</div>}
      </div>
    );
  }

  if (visual === "stack") {
    const [a, b] = STACK[classicOf(ink)].map(inkHex);
    return (
      <div style={box}>
        {svg(<>
          <rect x={40} y={4} width={56} height={56} fill={a} />
          <rect x={28} y={16} width={56} height={56} fill={b} />
          <rect x={16} y={28} width={56} height={56} fill={RECORD} />
          <circle cx={44} cy={56} r={20} fill="none" stroke={GROOVE} strokeWidth={1.2} />
          <circle cx={44} cy={56} r={13} fill="none" stroke={GROOVE} strokeWidth={0.6} />
          <circle cx={44} cy={56} r={6} fill={fg} />
        </>)}
        {artwork && (
          // eslint-disable-next-line @next/next/no-img-element -- Satori renders an embedded image into the PNG.
          <img src={artwork} alt="" width={size * 0.56} height={size * 0.56} style={{ position: "absolute", left: size * 0.16, top: size * 0.28, objectFit: "cover" }} />
        )}
      </div>
    );
  }

  if (visual === "sticker") {
    const raw = shape(series, 30);
    // A barcode needs density: stretch short series (a top five) across 30 bars with a fixed rhythm.
    const bars = raw.length >= 12 ? raw : Array.from({ length: 30 }, (_, i) => raw[Math.floor((i * raw.length) / 30)] * (0.45 + 0.55 * (((i * 7) % 5) / 4)));
    const step = 92 / bars.length;
    const text = inkText(accent);
    return (
      <div style={box}>
        {svg(bars.map((v, i) => <rect key={i} x={4 + i * step} y={62} width={Math.max(0.5, step * (0.25 + v * 0.65))} height={30} fill={fg} />))}
        <div style={{ position: "absolute", left: size * 0.46, top: size * 0.02, width: size * 0.48, height: size * 0.48, borderRadius: size, background: accent, color: text, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", transform: "rotate(-12deg)" }}>
          <span style={{ ...display, fontSize: size * 0.11, lineHeight: 1 }}>{badge ?? "TOP"}</span>
          {caption && <span style={{ fontSize: Math.max(13, size * 0.034), fontWeight: 600, marginTop: size * 0.012, textAlign: "center" }}>{caption}</span>}
        </div>
      </div>
    );
  }

  if (visual === "waveform") {
    const bars = shape(series, 26);
    const step = 92 / bars.length;
    return <div style={box}>{svg(bars.map((v, i) => {
      const h = 6 + v * 82;
      return <rect key={i} x={4 + i * step} y={96 - h} width={step * 0.68} height={h} fill={fg} />;
    }))}</div>;
  }

  // Objects from a music life: drawn flat in the card's ink, its partner accent and record black.
  if (visual === "cassette") return (
    <div style={box}>{svg(<>
      <rect x={4} y={18} width={92} height={62} rx={6} fill={accent} />
      <rect x={12} y={24} width={76} height={20} rx={2} fill={fg} />
      <rect x={24} y={50} width={52} height={18} rx={9} fill={RECORD} />
      {[34, 66].map((cx) => <g key={cx}><circle cx={cx} cy={59} r={7} fill={fg} /><circle cx={cx} cy={59} r={2.6} fill={RECORD} /></g>)}
      <path d="M22 80 L28 70 L72 70 L78 80 Z" fill={shade(accent, 0.25)} />
    </>)}</div>
  );
  if (visual === "ticket") {
    const text = inkText(accent);
    return (
      <div style={box}>
        {svg(<>
          <path d="M4 26 H96 V40 A8 8 0 0 0 96 56 V74 H4 V56 A8 8 0 0 0 4 40 Z" fill={accent} transform="rotate(-6 50 50)" />
          <line x1={70} y1={24} x2={72} y2={76} stroke={text} strokeWidth={0.8} strokeDasharray="2 2" transform="rotate(-6 50 50)" />
        </>)}
        <div style={{ ...display, position: "absolute", left: size * 0.08, top: size * 0.36, width: size * 0.6, display: "flex", justifyContent: "center", color: text, fontSize: size * 0.12, transform: "rotate(-6deg)" }}>{badge ?? "ADMIT ONE"}</div>
        {caption && <div style={{ position: "absolute", left: size * 0.08, top: size * 0.53, width: size * 0.6, display: "flex", justifyContent: "center", color: text, fontSize: Math.max(12, size * 0.034), fontWeight: 600, transform: "rotate(-6deg)" }}>{caption}</div>}
      </div>
    );
  }
  if (visual === "headphones") return (
    <div style={box}>{svg(<>
      <path d="M18 62 V48 A32 32 0 0 1 82 48 V62" fill="none" stroke={fg} strokeWidth={7} strokeLinecap="round" />
      <rect x={8} y={54} width={20} height={34} rx={8} fill={accent} />
      <rect x={72} y={54} width={20} height={34} rx={8} fill={accent} />
      <rect x={14} y={60} width={8} height={22} rx={4} fill={RECORD} />
      <rect x={78} y={60} width={8} height={22} rx={4} fill={RECORD} />
    </>)}</div>
  );
  if (visual === "cd") return (
    <div style={box}>{svg(<>
      <circle cx={50} cy={50} r={46} fill={fg} />
      <path d="M50 4 A46 46 0 0 1 96 50 L50 50 Z" fill={accent} opacity={0.55} />
      <path d="M4 50 A46 46 0 0 1 50 4 L50 50 Z" fill={inkHex(STACK[classicOf(ink)][1])} opacity={0.35} />
      {[40, 32, 24].map((r) => <circle key={r} cx={50} cy={50} r={r} fill="none" stroke={bg} strokeWidth={0.5} opacity={0.5} />)}
      <circle cx={50} cy={50} r={13} fill={bg} />
      <circle cx={50} cy={50} r={5} fill={RECORD} />
    </>)}</div>
  );
  if (visual === "speaker") return (
    <div style={box}>{svg(<>
      <rect x={22} y={4} width={56} height={92} rx={4} fill={RECORD} />
      <circle cx={50} cy={26} r={11} fill={accent} /><circle cx={50} cy={26} r={4} fill={RECORD} />
      <circle cx={50} cy={66} r={22} fill={accent} /><circle cx={50} cy={66} r={14} fill={shade(accent, 0.3)} /><circle cx={50} cy={66} r={6} fill={RECORD} />
    </>)}</div>
  );
  if (visual === "mic") return (
    <div style={box}>{svg(<>
      <rect x={34} y={6} width={32} height={46} rx={16} fill={fg} />
      {[16, 24, 32, 40].map((y) => <line key={y} x1={36} y1={y} x2={64} y2={y} stroke={RECORD} strokeWidth={1} opacity={0.5} />)}
      <path d="M26 40 A24 24 0 0 0 74 40" fill="none" stroke={accent} strokeWidth={5} />
      <rect x={47} y={64} width={6} height={22} fill={accent} />
      <rect x={30} y={86} width={40} height={6} rx={3} fill={accent} />
    </>)}</div>
  );

  // dots: one per bucket in a roughly 3:2 grid, sized by value.
  const dots = shape(series, 52);
  const cols = Math.min(dots.length, Math.max(4, Math.ceil(Math.sqrt(dots.length * 1.6))));
  const gap = 92 / cols;
  const top = 50 - (Math.ceil(dots.length / cols) * gap) / 2 + gap / 2;
  return <div style={box}>{svg(dots.map((v, i) => (
    <circle key={i} cx={4 + gap / 2 + (i % cols) * gap} cy={top + Math.floor(i / cols) * gap} r={0.8 + v * gap * 0.42} fill={fg} opacity={0.35 + v * 0.65} />
  )))}</div>;
}
