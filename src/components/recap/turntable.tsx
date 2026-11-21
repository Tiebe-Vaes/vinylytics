import { cn } from "@/lib/utils";

/**
 * A turntable seen from above: platter with a strobe ring, record, label and a
 * tonearm. `speed` is seconds per turn (lower spins faster); `playing` drops
 * the arm onto the record. Pure CSS, still under reduced motion.
 */
export function Turntable({ speed = 1.8, playing = true, label, className }: { speed?: number; playing?: boolean; label?: string; className?: string }) {
  return (
    <div aria-hidden className={cn("relative aspect-[5/4] w-full rounded-[6%] border border-strong bg-gradient-to-br from-[#2b2724] to-[#151312] p-[6%] shadow-[0_20px_50px_rgba(0,0,0,0.5)]", className)}>
      {/* Platter with strobe dots, then the record. */}
      <div className="relative aspect-square h-full rounded-full bg-[conic-gradient(from_0deg,#8a857c_0_2deg,transparent_2deg_6deg)] p-[3%] [background-size:100%_100%]">
        <div className="relative size-full rounded-full motion-safe:animate-[spin_var(--turn)_linear_infinite]" style={{ ["--turn" as string]: `${speed}s`, animationPlayState: playing ? "running" : "paused",
          background: "repeating-radial-gradient(circle, #0f0f10 0 2px, #26231f 2px 3px)" }}>
          <div className="absolute inset-[34%] grid place-items-center rounded-full bg-brand text-center">
            <span className="max-w-[80%] truncate text-[0.6rem] font-bold tracking-widest text-ground uppercase sm:text-xs">{label}</span>
          </div>
          <div className="absolute inset-[48.5%] rounded-full bg-[#d9d4ca]" />
          {/* A highlight that stays put while the record turns under it. */}
        </div>
        <div className="pointer-events-none absolute inset-[3%] rounded-full bg-[conic-gradient(from_200deg,transparent_0_60deg,rgba(255,255,255,0.08)_80deg,transparent_110deg)]" />
      </div>
      {/* Tonearm: pivot top right, swings onto the outer grooves when playing. */}
      <div className="absolute top-[9%] right-[7%] size-[9%] rounded-full border-2 border-[#8a857c] bg-[#3a3631]" />
      <div className={cn("absolute top-[13%] right-[10.5%] h-[62%] w-[2.2%] origin-top rounded-full bg-gradient-to-b from-[#d9d4ca] to-[#8a857c] transition-transform duration-1000 ease-out motion-reduce:transition-none",
        playing ? "rotate-[24deg]" : "rotate-[6deg]")}>
        <span className="absolute -bottom-[2%] -left-[90%] h-[7%] w-[280%] rounded-sm bg-[#d9d4ca]" />
      </div>
      {/* Speed knob */}
      <div className="absolute right-[7%] bottom-[9%] grid size-[11%] place-items-center rounded-full border border-strong bg-[#1d1a18] text-[0.55rem] font-bold text-muted-text sm:text-xs">{Math.round(60 / speed)}</div>
    </div>
  );
}
