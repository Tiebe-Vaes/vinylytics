"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Share, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { CARD_SIZES, FIELDS, cardOptions, type CardFormat, type CardKind } from "@/lib/card-options";
import { MAX_COMBO, MAX_MIXTAPE, specBackground, specOptions, type CardSpec } from "@/lib/card-spec";
import { cropPhoto, dragFocus, photoRect } from "@/lib/photo-crop";
import { apiFetch } from "@/lib/api-fetch";
import { cn } from "@/lib/utils";
import { VinylLoader } from "@/components/vinyl-loader";
import type { ShareButtonProps } from "./share-button";
import { VisualTiles } from "./visual-tiles";
import { previewState, type Rendered } from "./preview-gate";
import { InkPicker } from "./ink-picker";
import { FieldToggles } from "./field-toggles";
import { PhotoControl, type Photo } from "./photo-control";
import { renameEra } from "@/app/(app)/eras/actions";

type Step = "what" | "look" | "colour" | "photo" | "details" | "share";
const STEP_LABEL: Record<Step, string> = { what: "What", look: "Look", colour: "Colour", photo: "Photo", details: "Details", share: "Share" };

const choice = "min-h-11 border border-strong px-3 text-sm font-semibold capitalize aria-pressed:bg-text aria-pressed:text-ground";

/** A photo card is drawn in this tab from the card's data, so the photo itself never leaves the device. */
async function renderWithPhoto(src: string, photo: Photo, signal: AbortSignal): Promise<Blob> {
  const url = new URL(src, "https://vinylytics.invalid");
  url.searchParams.set("as", "json");
  const response = await apiFetch(url.pathname + url.search, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("Card data unavailable");
  const spec = (await response.json()) as CardSpec;
  const { specPng, dataUri } = await import("@/lib/card-client");
  const options = specOptions(url.searchParams, spec);
  const artwork = spec.type === "content" && options.fields.includes("cover") ? await dataUri(spec.card.cover) : null;
  const { width, height } = CARD_SIZES[options.format];
  return specPng(spec, artwork, options, { src: cropPhoto(photo.image, width, height, photo.x, photo.y, photo.zoom, specBackground(spec, options), photo.opacity) });
}

export default function CardComposer({ href, filename, title = "Share card", defaultInk = "cobalt", scope, preview, combo, rename, mixtape: startMixtape, onClose }: ShareButtonProps & { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const base = new URL(href, "https://vinylytics.invalid");
  const kind = base.pathname.split("/")[3] as CardKind;
  const [options, updateOptions] = useState(() => cardOptions(base.searchParams, kind, defaultInk));
  const router = useRouter();
  const [step, setStep] = useState<Step>(combo ? "what" : "look");
  const [name, setName] = useState(rename?.name ?? "");
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Rendered | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [shareError, setShareError] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [comboIds, setComboIds] = useState<string[]>(() => (combo ? [combo.first] : []));
  // Mixtape: up to ten stats as a cassette tracklist; combo: up to four as tiles.
  const [mixtape, setMixtape] = useState(Boolean(startMixtape));
  const maxPicks = mixtape ? MAX_MIXTAPE : MAX_COMBO;
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [drag, setDrag] = useState<{ x0: number; y0: number; dx: number; dy: number } | null>(null);
  // Confirmation lives in the dialog: a toast would sit behind the modal's top layer.
  const [done, setDone] = useState<string | null>(null);
  if (comboIds.length > 1) {
    base.searchParams.delete("slide");
    base.searchParams.set("slides", comboIds.join(","));
    if (mixtape) base.searchParams.set("layout", "mixtape");
  }
  // Combos and the poster have their own layout; visual and facts don't apply to them.
  const ownLayout = comboIds.length > 1 || base.searchParams.get("slide") === "poster";
  base.searchParams.set("visual", options.visual);
  base.searchParams.set("format", options.format);
  base.searchParams.set("ink", options.ink);
  base.searchParams.set("fields", options.fields.join(","));
  const cardSrc = base.pathname + base.search;
  // The photo is part of what's on screen, so it is part of the preview's identity.
  const src = photo ? `${cardSrc}#photo=${photo.key}-${photo.x.toFixed(3)}-${photo.y.toFixed(3)}-${photo.zoom}-${photo.opacity}` : cardSrc;
  const downloadName = filename.replace(/\.png$/i, "") + (options.format === "story" ? "-story.png" : ".png");
  // A changed URL immediately invalidates the previous file, including before effects run.
  // The old image stays on screen, dimmed, until the new one is ready.
  const { ready, error } = previewState(result, src, failed);
  const latest = useRef<string | null>(null);

  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => { el?.close(); };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function generate() {
      try {
        let blob: Blob;
        if (photo) {
          blob = await renderWithPhoto(cardSrc, photo, controller.signal);
        } else {
          const response = await apiFetch(cardSrc, { signal: controller.signal, cache: "no-store" });
          if (!response.ok || !response.headers.get("content-type")?.startsWith("image/png")) throw new Error("PNG unavailable");
          blob = await response.blob();
        }
        if (controller.signal.aborted) return;
        const objectUrl = URL.createObjectURL(blob);
        const image = new Image();
        image.src = objectUrl;
        try { await image.decode(); } catch (error) { URL.revokeObjectURL(objectUrl); throw error; }
        if (controller.signal.aborted) { URL.revokeObjectURL(objectUrl); return; }
        const file = typeof File === "undefined" ? null : new File([blob], downloadName, { type: "image/png" });
        let canShare = false;
        try { canShare = Boolean(file && navigator.canShare?.({ files: [file] })); } catch { /* Save PNG stays available. */ }
        // Revoke the replaced preview only once the new one is in place.
        if (latest.current) URL.revokeObjectURL(latest.current);
        latest.current = objectUrl;
        setResult({ src, objectUrl, file, canShare });
        setFailed(null);
        setShareError(false);
      } catch {
        if (!controller.signal.aborted) setFailed(src);
      }
    }
    void generate();
    return () => controller.abort();
    // `src` already covers every photo field; the photo object itself is read inside.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, attempt, downloadName]);

  useEffect(() => () => { if (latest.current) URL.revokeObjectURL(latest.current); }, []);

  async function share() {
    if (!ready?.file) return;
    setSharing(true);
    setShareError(false);
    try { await navigator.share({ title, files: [ready.file] }); setDone("Shared"); }
    catch (error) { if (!(error instanceof DOMException && error.name === "AbortError")) setShareError(true); }
    finally { setSharing(false); }
  }

  function save() {
    if (!ready) return;
    Object.assign(document.createElement("a"), { href: ready.objectUrl, download: downloadName }).click();
    setDone("Card saved");
  }

  function dismiss() {
    // Release the native modal's focus trap before the trigger takes focus.
    dialog.current?.close();
    onClose();
  }

  function reset() {
    setDone(null);
    setFailed(null);
    setShareError(false);
  }

  // Patches apply to the latest options, so quick taps in one frame all land.
  function setOptions(patch: (o: typeof options) => Partial<typeof options>) {
    reset();
    updateOptions((o) => {
      const next = { ...o, ...patch(o) };
      const same = next.visual === o.visual && next.ink === o.ink && next.format === o.format &&
        next.fields.join(",") === o.fields.join(",");
      return same ? o : next;
    });
  }

  function changePhoto(next: Photo | null) {
    reset();
    setPhoto(next);
  }

  // Renaming an era lives here now: the name is what the card shows.
  async function saveName() {
    if (!rename || !name.trim()) return;
    const form = new FormData();
    form.set("eraId", rename.eraId);
    form.set("name", name.trim());
    try { await renameEra(form); setDone("Era renamed"); setAttempt((n) => n + 1); router.refresh(); }
    catch { setDone("Couldn’t rename the era"); }
  }

  // Dragging the preview moves the photo; the card redraws once on release.
  function endDrag(el: HTMLElement) {
    if (!photo || !drag) return setDrag(null);
    const { width: W, height: H } = CARD_SIZES[options.format];
    const r = photoRect(photo.image.naturalWidth, photo.image.naturalHeight, W, H, photo.x, photo.y, photo.zoom);
    const box = el.getBoundingClientRect();
    setDrag(null);
    if (Math.abs(drag.dx) + Math.abs(drag.dy) < 3) return;
    changePhoto({ ...photo, x: dragFocus(photo.x, drag.dx, box.width, W, r.dw), y: dragFocus(photo.y, drag.dy, box.height, H, r.dh) });
  }

  const size = CARD_SIZES[options.format];
  const ratio = options.format === "story" ? "9 / 16" : "4 / 5";
  // Combos and the poster have their own layout, so look and details don't apply to them.
  const steps: Step[] = [...(combo ? ["what" as const] : []), ...(ownLayout ? [] : ["look" as const]), "colour", "photo", ...(ownLayout ? [] : ["details" as const]), "share"];
  const at = Math.max(0, steps.indexOf(step));
  const go = (i: number) => setStep(steps[Math.min(steps.length - 1, Math.max(0, i))]);
  const panel = steps[at];
  return (
    <dialog ref={dialog} aria-labelledby={headingId} onCancel={(event) => { event.preventDefault(); event.stopPropagation(); dismiss(); }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-ground p-0 text-text backdrop:bg-black/80 md:m-auto md:h-auto md:max-h-[94dvh] md:w-[min(95vw,64rem)] md:border md:border-strong">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-rule bg-ground px-4 py-2">
        <h2 id={headingId} className="min-w-0 text-lg font-semibold break-words">{comboIds.length > 1 ? (mixtape ? `Your mixtape · ${comboIds.length} tracks` : `${comboIds.length} cards in one`) : title}</h2>
        <Button variant="ghost" className="size-11" aria-label="Close" onClick={dismiss}><X aria-hidden="true" /></Button>
      </header>
      <div className="md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-start md:gap-6 md:p-4">
        {/* The card stays in view while the steps below it scroll, so every change is visible as it happens. */}
        <div className="sticky top-[3.75rem] z-10 flex flex-col items-center border-b border-rule bg-ground px-4 pt-3 pb-2 md:top-[4.75rem] md:border-0 md:p-0">
          <div aria-busy={!ready && !error} className="grid w-full place-items-center overflow-hidden bg-raised p-2">
            <div className={cn("relative grid place-items-center", options.format === "story" ? "aspect-[9/16]" : "aspect-[4/5]", "max-h-[36dvh] [--preview-h:36dvh] md:max-h-[70dvh] md:[--preview-h:70dvh]", photo && "cursor-grab touch-none active:cursor-grabbing")}
              style={{ width: `min(100%, calc(var(--preview-h) * ${ratio}))` }}
              onPointerDown={photo ? (e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag({ x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 }); } : undefined}
              onPointerMove={drag ? (e) => setDrag({ ...drag, dx: e.clientX - drag.x0, dy: e.clientY - drag.y0 }) : undefined}
              onPointerUp={drag ? (e) => endDrag(e.currentTarget) : undefined}
              onPointerCancel={() => setDrag(null)}>
              {result && (
                // eslint-disable-next-line @next/next/no-img-element -- this is the exact locally generated download Blob.
                <img src={result.objectUrl} width={size.width} height={size.height} alt={`${title}, ${options.format} preview`} draggable={false}
                  className={cn("size-full object-contain transition-opacity duration-200", !ready && "opacity-40")}
                  style={drag ? { transform: `translate(${drag.dx}px, ${drag.dy}px)` } : undefined} />
              )}
              {!result && !error && <VinylLoader label="Pressing your card…" className="absolute" />}
              {error && <Button variant="outline" className="absolute" onClick={() => { setFailed(null); setAttempt((n) => n + 1); }}>Retry</Button>}
            </div>
          </div>
          <p className="mt-1.5 text-xs text-muted-text" role="status">
            {error ? "Couldn’t render this card." : done && ready ? `${done} ✓` : ready ? [scope, `${size.width} × ${size.height}`].filter(Boolean).join(" · ") : result ? "Updating…" : null}
          </p>
        </div>
        <div className="px-4 pt-3 pb-6 md:p-0">
          {/* Every step is one tap away, so going back to change the colour never means starting over. */}
          <nav aria-label="Steps" className="-mx-4 mb-4 overflow-x-auto px-4 md:mx-0 md:px-0">
            <ol className="flex gap-1.5">
              {steps.map((s, i) => (
                <li key={s}>
                  <button type="button" onClick={() => setStep(s)} aria-current={s === panel ? "step" : undefined}
                    className="flex min-h-11 items-center gap-2 border border-strong px-3 text-sm font-semibold whitespace-nowrap aria-[current=step]:bg-text aria-[current=step]:text-ground">
                    <span className="nums text-xs opacity-70">{i + 1}</span>{STEP_LABEL[s]}
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <div className="min-h-48">
            {panel === "what" && combo && (
              <fieldset>
                <legend className="mb-2 font-semibold">Make it</legend>
                <div className="mb-4 grid grid-cols-2 gap-2">
                  <button type="button" className={choice} aria-pressed={!mixtape} onClick={() => { reset(); setMixtape(false); setComboIds((ids) => ids.slice(0, MAX_COMBO)); }}>Combo card · up to {MAX_COMBO}</button>
                  <button type="button" className={choice} aria-pressed={mixtape} onClick={() => { reset(); setMixtape(true); }}>Your mixtape · up to {MAX_MIXTAPE}</button>
                </div>
                <p className="mb-2 text-xs text-muted-text">{mixtape ? "Pick up to ten stats: they become the tracklist of your own cassette." : "Put up to four stats on one card."} {comboIds.length} picked.</p>
                <div className="grid gap-1">
                  {combo.options.map((o) => {
                    const on = comboIds.includes(o.id);
                    const locked = o.id === combo.first || (!on && comboIds.length >= maxPicks);
                    return (
                      <label key={o.id} className={cn("flex min-h-11 items-center gap-3 border-b border-rule text-sm", locked && !on && "opacity-50")}>
                        <input type="checkbox" className="size-4 accent-[var(--text)]" checked={on} disabled={locked}
                          onChange={() => { reset(); setComboIds((ids) => (on ? ids.filter((id) => id !== o.id) : [...ids, o.id])); }} />
                        {o.label}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}
            {panel === "look" && <div><p className="mb-2 font-semibold">Visual</p>
              <VisualTiles value={options.visual} ink={options.ink} onChange={(visual) => setOptions(() => ({ visual }))} /></div>}
            {panel === "colour" && <InkPicker value={options.ink} eraInk={defaultInk} eraLabel={kind === "era" ? "This era" : "Default"}
              onChange={(ink) => setOptions(() => ({ ink }))} />}
            {panel === "photo" && <PhotoControl photo={photo} onChange={changePhoto} coverOf={async () => {
              const url = new URL(cardSrc, "https://vinylytics.invalid");
              url.searchParams.set("as", "json");
              const spec = (await (await apiFetch(url.pathname + url.search)).json()) as CardSpec;
              return spec.type === "content" ? spec.card.cover ?? null : null;
            }} />}
            {panel === "details" && <div className="grid gap-5">
              {rename && <form className="grid gap-2" onSubmit={(e) => { e.preventDefault(); void saveName(); }}>
                <label htmlFor={`${headingId}-name`} className="font-semibold">Era name</label>
                <div className="flex gap-2">
                  <input id={`${headingId}-name`} value={name} maxLength={80} required onChange={(e) => setName(e.target.value)}
                    className="h-11 min-w-0 flex-1 border border-strong bg-ground px-3 text-sm" />
                  <Button type="submit" className="min-h-11" disabled={!name.trim() || name.trim() === rename.name}>Save name</Button>
                </div>
              </form>}
              <FieldToggles kind={kind} fields={options.fields} preview={preview} ink={options.ink}
                onToggle={(f) => setOptions((o) => ({ fields: FIELDS.filter((v) => (v === f) !== o.fields.includes(v)) }))} />
            </div>}
            {panel === "share" && <div className="grid gap-4">
              <fieldset><legend className="mb-2 font-semibold">Format</legend><div className="flex gap-1">
                {(["post", "story"] as CardFormat[]).map((format) => <button key={format} type="button" className={choice} aria-pressed={options.format === format}
                  onClick={() => setOptions(() => ({ format }))}>{format === "post" ? "Post 4:5" : "Story 9:16"}</button>)}
              </div></fieldset>
              <div className="flex flex-wrap gap-2">
                {ready?.canShare && <Button className="min-h-11" onClick={share} disabled={sharing}><Share />Share</Button>}
                <Button className="min-h-11" variant={ready?.canShare ? "outline" : "default"} onClick={save} disabled={!ready}><Download />Save PNG</Button>
              </div>
              {shareError && <p role="alert" className="text-sm">Sharing failed. Try again or save the PNG.</p>}
            </div>}
          </div>
          <div className="mt-6 flex items-center justify-between gap-2 border-t border-rule pt-4">
            <Button variant="outline" className="min-h-11" disabled={at === 0} onClick={() => go(at - 1)}><ChevronLeft aria-hidden="true" />Back</Button>
            {panel !== "share"
              ? <Button className="min-h-11" onClick={() => go(at + 1)}>Next<ChevronRight aria-hidden="true" /></Button>
              : <Button className="min-h-11" variant="outline" disabled={!ready} onClick={save}><Download aria-hidden="true" />Save PNG</Button>}
          </div>
        </div>
      </div>
    </dialog>
  );
}
