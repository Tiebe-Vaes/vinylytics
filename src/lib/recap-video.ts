import { apiFetch } from "@/lib/api-fetch";

/**
 * Play my year as a story video (1080 × 1920): every card's story PNG, drawn on
 * a canvas with a short zoom-in and fade, recorded with MediaRecorder. Runs in
 * real time (about 2.4 s a card) and needs the tab to stay visible.
 */
const W = 1080;
const H = 1920;
const PER_CARD = 2400;
const IN = 450;
const OUT = 250;

async function loadCard(href: string): Promise<ImageBitmap> {
  const url = new URL(href, "https://vinylytics.invalid");
  url.searchParams.set("format", "story");
  const res = await apiFetch(url.pathname + url.search, { cache: "no-store" });
  if (!res.ok) throw new Error("Card unavailable");
  return createImageBitmap(await res.blob());
}

function pickType(): string {
  for (const t of ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"]) if (MediaRecorder.isTypeSupported(t)) return t;
  throw new Error("No supported video type");
}

const ease = (t: number) => 1 - (1 - t) ** 3;

export async function recordRecap(year: number, hrefs: string[], progress: (n: number) => void): Promise<File> {
  const cards: ImageBitmap[] = [];
  for (const href of hrefs) cards.push(await loadCard(href));
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const g = canvas.getContext("2d")!;
  const type = pickType();
  const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 6_000_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const stopped = new Promise<void>((resolve) => { recorder.onstop = () => resolve(); });
  recorder.start(250);

  const start = performance.now();
  const total = cards.length * PER_CARD;
  await new Promise<void>((resolve) => {
    let last = -1;
    const frame = () => {
      const t = performance.now() - start;
      if (t >= total) return resolve();
      const n = Math.floor(t / PER_CARD);
      if (n !== last) { last = n; progress(n + 1); }
      const local = t - n * PER_CARD;
      const fadeIn = ease(Math.min(1, local / IN));
      const fadeOut = local > PER_CARD - OUT ? (PER_CARD - local) / OUT : 1;
      const scale = 0.9 + 0.1 * fadeIn + 0.02 * (local / PER_CARD);
      g.fillStyle = "#0b0a09";
      g.fillRect(0, 0, W, H);
      g.save();
      g.globalAlpha = Math.max(0, Math.min(fadeIn, fadeOut));
      g.translate(W / 2, H / 2);
      g.rotate((1 - fadeIn) * -0.08);
      g.scale(scale, scale);
      g.drawImage(cards[n], -W / 2, -H / 2, W, H);
      g.restore();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  recorder.stop();
  await stopped;
  cards.forEach((c) => c.close());
  const ext = type.startsWith("video/mp4") ? "mp4" : "webm";
  return new File([new Blob(chunks, { type: type.split(";")[0] })], `vinylytics-${year}.${ext}`, { type: type.split(";")[0] });
}
