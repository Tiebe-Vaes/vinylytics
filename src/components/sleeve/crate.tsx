"use client";

import { useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { EraView } from "@/lib/spotify/eras-data";
import { eraHref } from "@/lib/href";
import { eraSpan, Sleeve } from "./sleeve";

/** How many sleeves stand behind the front one; the rest of the crate isn't drawn. */
const DEPTH = 7;

/**
 * Your eras as records in a crate, newest at the front. Flick through with a
 * swipe, the scroll wheel, the arrow keys or the buttons; tap a sleeve further
 * back to pull it forward, tap the front one to open it. Flipped sleeves fall
 * forward out of view, like digging through a real crate.
 */
export function Crate({ eras }: { eras: EraView[] }) {
  const newestFirst = [...eras].reverse();
  const [front, setFront] = useState(0);
  const wheel = useRef(0);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const go = (i: number) => setFront(Math.max(0, Math.min(newestFirst.length - 1, i)));
  if (!newestFirst.length) return null;
  const current = newestFirst[front];

  return (
    <div>
      <div
        tabIndex={0}
        role="group"
        aria-roledescription="record crate"
        aria-label={`Your eras, ${front + 1} of ${newestFirst.length}: ${current.name}`}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); go(front + 1); }
          if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); go(front - 1); }
        }}
        // One wheel notch flips one record: deltas add up until they pass a threshold.
        onWheel={(e) => {
          if (Math.abs(e.deltaY) < Math.abs(e.deltaX) * 0.5) return;
          wheel.current += e.deltaY;
          if (Math.abs(wheel.current) > 60) { go(front + Math.sign(wheel.current)); wheel.current = 0; }
        }}
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY }; }}
        onPointerUp={(e) => {
          const start = drag.current;
          drag.current = null;
          if (!start) return;
          const dx = e.clientX - start.x, dy = e.clientY - start.y;
          const d = Math.abs(dx) > Math.abs(dy) ? -dx : dy;
          if (Math.abs(d) > 40) go(front + Math.sign(d));
        }}
        className="relative mx-auto h-[min(118vw,30rem)] w-full max-w-md touch-pan-y outline-offset-4 select-none [perspective:1200px]"
      >
        {newestFirst.map((era, i) => {
          const d = i - front;
          if (d < -1 || d > DEPTH) return null;
          // Behind: further back, higher up, a little darker. Flipped: fallen forward and gone.
          const style: CSSProperties = d < 0
            ? { transform: "translate3d(-50%, 30%, 80px) rotateX(-70deg)", opacity: 0 }
            : { transform: `translate3d(-50%, ${-d * 7}%, ${-d * 34}px) rotateX(${d === 0 ? -4 : -10}deg)`, filter: `brightness(${1 - d * 0.09})`, zIndex: DEPTH - d };
          const sleeve = <Sleeve era={era} href={null} />;
          return (
            <div key={era.id} className="absolute top-[12%] left-1/2 origin-bottom transition-[transform,opacity,filter] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none"
              // Sized by the crate's height too, so the front sleeve always clears the wall (12% + 56% < 72%).
              style={{ ...style, width: "min(74%, calc(min(118vw, 30rem) * 0.56))" }} aria-hidden={d !== 0} inert={d !== 0}>
              {d === 0 && (
                // The front record peeks out of its sleeve.
                <span aria-hidden className="absolute top-[6%] -right-[16%] -z-10 aspect-square w-[88%] rounded-full transition-transform duration-700 motion-reduce:transition-none"
                  style={{ background: "repeating-radial-gradient(circle, #0f0f10 0 2px, #2a2826 2px 3px)", boxShadow: "0 0 0 2px #3a3733" }}>
                  <span className="absolute inset-[34%] rounded-full bg-brand" />
                  <span className="absolute inset-[48%] rounded-full bg-ground" />
                </span>
              )}
              {d === 0
                ? <Link href={eraHref(era.id)} aria-label={`Open ${era.name}, ${eraSpan(era)}`} className="block outline-offset-4">{sleeve}</Link>
                : <button type="button" tabIndex={-1} onClick={() => go(i)} className="block w-full cursor-pointer">{sleeve}</button>}
            </div>
          );
        })}
        {/* The crate's front wall: the sleeves behind show only their top edges above it. */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 z-20 h-[28%] border-t-4 border-[#3a2616] bg-gradient-to-b from-[#7a4f2c] to-[#4a2f19] shadow-[0_-8px_24px_rgba(0,0,0,0.45)]">
          <span className="absolute inset-x-[30%] top-[38%] h-3 rounded-full bg-[#2a190c]" />
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="min-w-0 text-sm text-muted-text" aria-live="polite">
          <span className="nums font-semibold text-text">{front + 1}</span> / {newestFirst.length} · <span className="font-semibold text-text">{current.name}</span> · {eraSpan(current)}
        </p>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" className="size-11" aria-label="Newer era" disabled={front === 0} onClick={() => go(front - 1)}><ChevronLeft aria-hidden="true" /></Button>
          <Button variant="outline" className="size-11" aria-label="Older era" disabled={front === newestFirst.length - 1} onClick={() => go(front + 1)}><ChevronRight aria-hidden="true" /></Button>
        </div>
      </div>
      {/* Every era as a plain link too, for screen readers and keyboard users who skip the crate. */}
      <ul className="sr-only">{newestFirst.map((era) => <li key={era.id}><Link href={eraHref(era.id)}>{era.name}, {eraSpan(era)}</Link></li>)}</ul>
    </div>
  );
}
