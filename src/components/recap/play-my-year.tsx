"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, type TargetAndTransition } from "motion/react";
import { ChevronLeft, ChevronRight, Film, Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { recordRecap } from "@/lib/recap-video";
import { Scaled, type DeckItem } from "./deck";
import { Turntable } from "./turntable";

type Entrance = { initial: TargetAndTransition; animate: TargetAndTransition };
const spring = { type: "spring", stiffness: 160, damping: 16 } as const;

/** Each stat arrives its own way: the platter spins a number in, a receipt prints, a sticker slaps on, a domino falls. */
function entrance(id: string): Entrance {
  if (id === "minutes" || id === "vinyl") return { initial: { rotate: -540, scale: 0.2, opacity: 0, filter: "blur(8px)" }, animate: { rotate: 0, scale: 1, opacity: 1, filter: "blur(0px)", transition: { duration: 1.1, ease: [0.16, 1, 0.3, 1] } } };
  if (id === "song" || id === "artist" || id === "goat") return { initial: { y: "-110%", rotate: -6 }, animate: { y: 0, rotate: 0, transition: { ...spring, stiffness: 120 } } };
  if (id === "obsession" || id === "crush") return { initial: { scale: 1.6, rotate: -14, opacity: 0 }, animate: { scale: 1, rotate: -2, opacity: 1, transition: { type: "spring", stiffness: 420, damping: 12 } } };
  if (id === "streak") return { initial: { rotateX: -90, transformOrigin: "50% 100%" }, animate: { rotateX: 0, transition: { type: "spring", stiffness: 90, damping: 9 } } };
  if (id === "poster") return { initial: { y: "40%", scale: 0.9, opacity: 0 }, animate: { y: 0, scale: 1, opacity: 1, transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] } } };
  if (["top-artists", "race", "burnout", "wonders", "ghosted", "taste"].includes(id)) return { initial: { clipPath: "inset(0 0 100% 0)" }, animate: { clipPath: "inset(0 0 0% 0)", transition: { duration: 1.2, ease: "linear" } } };
  return { initial: { rotateY: 90, opacity: 0 }, animate: { rotateY: 0, opacity: 1, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] } } };
}

/** "Play my year": the deck as a show, one card at a time on a turntable that spins faster as the year goes on. */
export function PlayMyYear({ year, items }: { year: number; items: DeckItem[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [video, setVideo] = useState<{ busy: boolean; note: string | null }>({ busy: false, note: null });
  const reduced = useReducedMotion();
  const item = items[i];

  useEffect(() => {
    const el = dialog.current;
    if (open) el?.showModal();
    else el?.close();
  }, [open]);

  const step = (d: number) => setI((n) => Math.max(0, Math.min(items.length - 1, n + d)));

  async function makeVideo() {
    setVideo({ busy: true, note: "Pressing your video…" });
    try {
      const file = await recordRecap(year, items.map((x) => x.href), (n) => setVideo({ busy: true, note: `Recording card ${n} of ${items.length}…` }));
      if (navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file], title: `My ${year}` }); setVideo({ busy: false, note: "Shared" }); return; }
        catch (error) { if (error instanceof DOMException && error.name === "AbortError") { setVideo({ busy: false, note: null }); return; } }
      }
      const url = URL.createObjectURL(file);
      Object.assign(document.createElement("a"), { href: url, download: file.name }).click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setVideo({ busy: false, note: "Video saved" });
    } catch {
      setVideo({ busy: false, note: "This browser can’t record video. Try Chrome, Edge or Safari." });
    }
  }

  const e = entrance(item?.id ?? "");
  return (
    <>
      {/* The loud entry point: a turntable you can't miss, the record turns as soon as you press play. */}
      <button type="button" onClick={() => { setI(0); setOpen(true); }}
        className="group relative mb-8 grid w-full gap-4 overflow-hidden border-2 border-text bg-[radial-gradient(circle_at_30%_20%,#2a1f4a,transparent_60%),radial-gradient(circle_at_80%_90%,#4a1f2f,transparent_55%)] p-5 text-left sm:grid-cols-[1fr_1.1fr] sm:items-center sm:p-7">
        <div>
          <p className="text-xs font-bold tracking-widest text-muted-text uppercase">{items.length} cards · about a minute</p>
          <p className="display mt-1 text-5xl leading-none sm:text-7xl">Play my {year}</p>
          <span className="mt-4 inline-flex min-h-11 items-center gap-2 bg-text px-4 font-semibold text-ground transition-transform group-hover:-translate-y-0.5"><Play className="size-4 fill-current" aria-hidden />Press play</span>
        </div>
        <Turntable speed={2.4} playing={false} label={String(year)} className="max-w-sm justify-self-center transition-transform duration-500 group-hover:rotate-[-2deg]" />
      </button>

      <dialog ref={dialog} onClose={() => setOpen(false)} aria-label={`Play my ${year}`}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-[#0b0a09] p-0 text-text backdrop:bg-black">
        {open && item && (
          <div className="grid h-full grid-rows-[auto_auto_1fr_auto] gap-3 p-4"
            onKeyDown={(ev) => { if (ev.key === "ArrowRight") step(1); if (ev.key === "ArrowLeft") step(-1); }}>
            <div className="flex items-center gap-1" aria-hidden>
              {items.map((x, n) => <span key={x.id} className="h-1 flex-1 rounded-full bg-white/15"><span className="block h-full rounded-full bg-text transition-[width] duration-300" style={{ width: n <= i ? "100%" : "0%" }} /></span>)}
            </div>
            <div className="flex items-center justify-between gap-2">
              {/* The platter speeds up card by card: the year picks up pace. */}
              <div className="w-24 sm:w-32"><Turntable speed={Math.max(0.35, 2.2 - i * 0.14)} label={String(year)} /></div>
              <p className="min-w-0 flex-1 truncate text-sm font-semibold" aria-live="polite">{i + 1} / {items.length} · {item.label}</p>
              <Button variant="ghost" className="size-11" aria-label="Close" onClick={() => setOpen(false)}><X aria-hidden /></Button>
            </div>
            <button type="button" aria-label="Next card" onClick={() => step(1)} className="relative grid min-h-0 place-items-center [perspective:1400px]">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div key={item.id} className="w-[min(100%,calc((100dvh-15rem)*0.8))]"
                  initial={reduced ? { opacity: 0 } : e.initial} animate={reduced ? { opacity: 1 } : e.animate} exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.2 } }}>
                  <Scaled label={item.summary}>{item.card}</Scaled>
                </motion.div>
              </AnimatePresence>
            </button>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <Button variant="outline" className="size-11" aria-label="Previous card" disabled={i === 0} onClick={() => step(-1)}><ChevronLeft aria-hidden /></Button>
                <Button variant="outline" className="size-11" aria-label="Next card" disabled={i === items.length - 1} onClick={() => step(1)}><ChevronRight aria-hidden /></Button>
              </div>
              <div className="flex items-center gap-3">
                <span role="status" className="max-w-[40vw] truncate text-xs text-muted-text">{video.note}</span>
                <Button className="min-h-11" disabled={video.busy} onClick={() => void makeVideo()}><Film aria-hidden />Save as video</Button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
