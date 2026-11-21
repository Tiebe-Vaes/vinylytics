"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Check } from "lucide-react";
import { VISUALS, VISUAL_LABELS, artName, type CardVisual } from "@/lib/card-options";
import { inkHex, inkText, type Ink } from "@/lib/ink";

/** A small drawing of each visual's shape, in a 40×50 box like the post card. */
function Shape({ visual, fg }: { visual: CardVisual; fg: string }) {
  const art = artName(visual);
  if (art) return <image href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/card-art/${art}.png`} x={3} y={6} width={34} height={34} />;
  const disc = (cx: number, cy: number, r: number) => (
    <><circle cx={cx} cy={cy} r={r} fill="#0f0f10" /><circle cx={cx} cy={cy} r={r * 0.34} fill={fg} /></>
  );
  switch (visual) {
    case "sleeve": return <>{disc(25, 22, 11)}<rect x={7} y={12} width={18} height={20} fill={fg} opacity={0.55} /></>;
    case "grooves": return <>{[13, 10, 7].map((r) => <circle key={r} cx={20} cy={22} r={r} fill="none" stroke={fg} strokeWidth={1.2} />)}<circle cx={20} cy={22} r={3.5} fill={fg} /></>;
    case "turntable": return <>{disc(18, 24, 12)}<path d="M34 8 L31 26 L25 30" stroke={fg} strokeWidth={1.6} fill="none" /></>;
    case "label": return disc(20, 22, 13);
    case "stack": return <><rect x={15} y={8} width={16} height={16} fill={fg} opacity={0.5} /><rect x={11} y={12} width={16} height={16} fill={fg} opacity={0.75} /><rect x={7} y={16} width={16} height={16} fill="#0f0f10" /></>;
    case "sticker": return <><circle cx={27} cy={14} r={8} fill={fg} />{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <rect key={i} x={7 + i * 3.4} y={26} width={1.6 + (i % 3)} height={8} fill={fg} />)}</>;
    case "waveform": return <>{[6, 10, 14, 9, 16, 12, 7, 11].map((h, i) => <rect key={i} x={6 + i * 3.6} y={34 - h} width={2.4} height={h} fill={fg} />)}</>;
    case "dots": return <>{[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <circle key={i} cx={10 + (i % 3) * 10} cy={12 + Math.floor(i / 3) * 10} r={1.5 + ((i * 5) % 4)} fill={fg} />)}</>;
    case "mosaic": return <>{[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <rect key={i} x={7 + (i % 3) * 9} y={9 + Math.floor(i / 3) * 9} width={8} height={8} fill={fg} opacity={0.45 + (i % 3) * 0.2} />)}</>;
    case "cover": return <rect x={8} y={9} width={24} height={24} fill={fg} opacity={0.7} />;
    case "cassette": return <><rect x={5} y={13} width={30} height={20} rx={2} fill={fg} opacity={0.6} /><rect x={9} y={16} width={22} height={6} fill={fg} />{[14, 26].map((x) => <circle key={x} cx={x} cy={27} r={3} fill="#0f0f10" />)}</>;
    case "ticket": return <path d="M5 14 H35 V20 A3 3 0 0 0 35 26 V32 H5 V26 A3 3 0 0 0 5 20 Z" fill={fg} opacity={0.75} transform="rotate(-6 20 23)" />;
    case "headphones": return <><path d="M9 28 V22 A11 11 0 0 1 31 22 V28" fill="none" stroke={fg} strokeWidth={2.4} /><rect x={6} y={25} width={7} height={12} rx={3} fill={fg} /><rect x={27} y={25} width={7} height={12} rx={3} fill={fg} /></>;
    case "cd": return <><circle cx={20} cy={23} r={14} fill={fg} opacity={0.8} /><circle cx={20} cy={23} r={4} fill="#0f0f10" /></>;
    case "speaker": return <><rect x={11} y={6} width={18} height={34} rx={1.5} fill="#0f0f10" /><circle cx={20} cy={14} r={3.5} fill={fg} /><circle cx={20} cy={29} r={7} fill={fg} /></>;
    case "mic": return <><rect x={15} y={7} width={10} height={16} rx={5} fill={fg} /><path d="M11 18 A9 9 0 0 0 29 18" fill="none" stroke={fg} strokeWidth={1.6} /><rect x={19} y={27} width={2} height={8} fill={fg} /><rect x={13} y={35} width={14} height={2} fill={fg} /></>;
  }
}

export function VisualTiles({ value, onChange, ink }: { value: CardVisual; onChange: (v: CardVisual) => void; ink: Ink }) {
  const bg = inkHex(ink);
  const fg = inkText(bg);
  return (
    <RadioGroup aria-label="Visual" value={value} onValueChange={(v) => onChange(v as CardVisual)}
      // Two rows that scroll sideways: every visual stays in reach without a long strip.
      className="-mx-1 grid auto-cols-[4.5rem] grid-flow-col grid-rows-2 gap-2 overflow-x-auto px-1 pt-1 pb-2 [scrollbar-width:thin]">
      {VISUALS.map((visual) => (
        <Radio.Root key={visual} value={visual}
          className="group/tile relative flex w-[4.5rem] shrink-0 cursor-pointer flex-col items-center gap-1 outline-none focus-visible:[&>svg]:ring-2 focus-visible:[&>svg]:ring-text">
          <svg viewBox="0 0 40 50" aria-hidden="true"
            className="aspect-[4/5] w-full ring-offset-2 ring-offset-ground transition-transform duration-150 group-hover/tile:-translate-y-0.5 group-data-[checked]/tile:ring-2 group-data-[checked]/tile:ring-text"
            style={{ background: bg }}>
            <Shape visual={visual} fg={fg} />
          </svg>
          <span className="text-xs font-semibold">{VISUAL_LABELS[visual]}</span>
          <Radio.Indicator className="absolute top-1 right-1 grid size-4 place-items-center rounded-full bg-text text-ground">
            <Check className="size-3" aria-hidden="true" />
          </Radio.Indicator>
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}
