import { INKS, isHexInk, type Ink } from "./ink";

export const CARD_SIZES = { post: { width: 1080, height: 1350 }, story: { width: 1080, height: 1920 } } as const;
export type CardFormat = keyof typeof CARD_SIZES;
export type CardKind = "era" | "top" | "item" | "recap";
export const DENSITIES = ["minimal", "light", "balanced", "detailed", "maximal"] as const;
export type Density = (typeof DENSITIES)[number];
export const FIELDS = ["period", "lead", "cover", "stat", "rows"] as const;
/** The card's one visual element. "cover" is the plain artwork; the rest draw from the card's own data. */
export const VISUALS = ["sleeve", "grooves", "turntable", "label", "stack", "sticker", "waveform", "dots", "mosaic", "cassette", "ticket", "headphones", "cd", "speaker", "mic",
  "art-boombox", "art-cassette", "art-crowd", "art-jukebox", "art-needle", "art-shopbag", "art-stack", "art-stage", "cover"] as const;
/** Illustrated visuals: a drawing from public/card-art, loaded by the renderer as a data URI. */
export const artName = (v: CardVisual) => (v.startsWith("art-") ? v.slice(4) : null);
export type CardVisual = (typeof VISUALS)[number];
export const VISUAL_LABELS: Record<CardVisual, string> = {
  sleeve: "Sleeve", grooves: "Grooves", turntable: "Turntable", label: "Label", stack: "Stack",
  sticker: "Sticker", waveform: "Waveform", dots: "Dots", mosaic: "Mosaic",
  cassette: "Cassette", ticket: "Ticket", headphones: "Headphones", cd: "CD", speaker: "Speaker", mic: "Mic",
  "art-boombox": "Boombox", "art-cassette": "Tape", "art-crowd": "Crowd", "art-jukebox": "Jukebox", "art-needle": "Needle drop",
  "art-shopbag": "Record bag", "art-stack": "Crate", "art-stage": "Stage", cover: "Cover only",
};
const DEFAULT_VISUAL: Record<CardKind, CardVisual> = { era: "sleeve", top: "stack", item: "turntable", recap: "dots" };
export type CardField = (typeof FIELDS)[number];
export const FIELD_LABELS: Record<CardKind, Record<CardField, string>> = {
  era: { period: "Dates", lead: "Leading artist", cover: "Artwork, when available", stat: "Listening time", rows: "Tracklist" },
  top: { period: "Date range", lead: "Number one", cover: "Artwork, when available", stat: "Leader’s total", rows: "Ranking" },
  item: { period: "Date range", lead: "Artist or category", cover: "Artwork, when available", stat: "Listening time", rows: "Listening facts" },
  recap: { period: "Year", lead: "Favourite artist", cover: "Artwork, when available", stat: "Listening time", rows: "Year highlights" },
};

/** Each step adds one fact: art only, then the headline number, dates, lead and the list. Title and site link are always on. */
export function presetFields(_kind: CardKind, density: Density): CardField[] {
  return (["cover", "stat", "period", "lead", "rows"] as const).slice(0, DENSITIES.indexOf(density) + 1);
}

/** `defaultVisual` lets one card (a recap slide) pick its own visual over the kind's default. */
/** What a card shows before anyone picks: the facts that carry each kind. A ranking is its list. */
const DEFAULT_FIELDS: Record<CardKind, CardField[]> = {
  era: ["cover", "stat"], top: ["period", "rows"], item: ["cover", "lead", "stat"], recap: ["lead", "stat"],
};

export function cardOptions(q: URLSearchParams, kind: CardKind, defaultInk: Ink, defaultVisual?: CardVisual) {
  const density = DENSITIES.find((d) => d === q.get("density")) ?? "light";
  const listed = q.get("fields")?.split(",");
  const ink = q.get("ink") ?? "";
  return {
    // A chart shared from its grid view looks like that grid unless a visual was picked.
    visual: VISUALS.find((v) => v === q.get("visual")) ?? (kind === "top" && q.get("view") === "grid" ? "mosaic" : defaultVisual ?? DEFAULT_VISUAL[kind]),
    format: q.get("format") === "story" ? "story" as const : "post" as const,
    ink: (isHexInk(ink) ? ink : INKS.find((i) => i.id === ink)?.id) ?? defaultInk,
    density,
    /** The illustration for an art visual, as a data URI; renderers fill it in. */
    art: undefined as string | undefined,
    fields: listed ? FIELDS.filter((f) => listed.includes(f)) : q.has("density") ? presetFields(kind, density) : DEFAULT_FIELDS[kind],
  };
}
