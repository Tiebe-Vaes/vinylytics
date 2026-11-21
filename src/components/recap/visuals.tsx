import Link from "next/link";
import { Users } from "lucide-react";
import { hashInk, inkHex, inkText } from "@/lib/ink";
import { albumHref, artistHref } from "@/lib/href";
import { CompareLink } from "./compare-link";

const n = (v: number) => Math.round(v).toLocaleString("en-GB");
const dayLong = (key: string) => new Date(`${key}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** The opener: today's date in earlier years, each year a record you can drop the needle on (it opens that day in History). */
export function OnThisDay({ today, days }: { today: string; days: { day: string; minutes: number; topTrack: string | null; topArtist: string | null }[] }) {
  const label = new Date(`${today}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
  return (
    <section aria-labelledby="otd" className="mb-8">
      <p className="text-xs font-bold tracking-widest text-muted-text uppercase">On this day</p>
      <h2 id="otd" className="text-2xl font-bold tracking-tight">{label}, in earlier years</h2>
      {days.length ? (
        <ul className="-mx-4 mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
          {days.map((d) => (
            <li key={d.day} className="w-56 shrink-0 snap-start">
              <Link href={`/history?day=${d.day}`} className="group flex items-center gap-3 border border-strong p-3 hover:bg-raised">
                <span aria-hidden className="relative size-14 shrink-0 rounded-full motion-safe:group-hover:animate-[spin_1.4s_linear_infinite]" style={{ background: "repeating-radial-gradient(circle, #0f0f10 0 2px, #2a2826 2px 3px)" }}>
                  <span className="absolute inset-[30%] rounded-full" style={{ background: inkHex(hashInk(d.topArtist ?? d.day)) }} />
                </span>
                <span className="min-w-0">
                  <strong className="nums block text-xl">{d.day.slice(0, 4)}</strong>
                  <span className="block truncate text-sm">{d.topTrack ?? "Listening day"}</span>
                  <small className="nums text-muted-text">{n(d.minutes)} min</small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="mt-2 text-sm text-muted-text">No plays on this date in earlier years yet.</p>}
    </section>
  );
}

/** Skip rate as a scratched record: the red arc is the share of plays you skipped. */
export function SkipMeter({ kind, name, rate, plays }: { kind: string; name: string; rate: number; plays: number }) {
  const r = 40, c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 100 100" className="size-28 shrink-0" role="img" aria-label={`${Math.round(rate * 100)}% skipped`}>
        <circle cx={50} cy={50} r={48} fill="#0f0f10" />
        {[44, 36, 28].map((g) => <circle key={g} cx={50} cy={50} r={g} fill="none" stroke="#2a2826" strokeWidth={1} />)}
        <circle cx={50} cy={50} r={r} fill="none" stroke="#e5484d" strokeWidth={6} strokeDasharray={`${c * rate} ${c}`} transform="rotate(-90 50 50)" strokeLinecap="round" />
        <circle cx={50} cy={50} r={16} fill="#eeebe4" />
        <text x={50} y={54} textAnchor="middle" fontSize={12} fontWeight={800} fill="#0f0f10">{Math.round(rate * 100)}%</text>
      </svg>
      <div className="min-w-0">
        <p className="text-xs font-bold tracking-widest text-muted-text uppercase">{kind} you skipped most</p>
        <p className="text-xl font-bold break-words">{name}</p>
        <p className="nums text-sm text-muted-text">{Math.round(rate * 100)}% of {n(plays)} plays cut short</p>
      </div>
    </div>
  );
}

/** Artist streaks as lanes across the year: each bar runs from the streak's first to last day. */
export function StreakLanes({ year, streaks }: { year: number; streaks: { artist: string; days: number; from: string; to: string }[] }) {
  const start = Date.UTC(year, 0, 1), end = Date.UTC(year + 1, 0, 1);
  const pos = (key: string) => Math.max(0, Math.min(1, (Date.parse(`${key}T00:00:00Z`) - start) / (end - start)));
  const months = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
  return (
    <div>
      <div aria-hidden className="mb-1 ml-[7.5rem] grid grid-cols-12 text-[10px] text-muted-text sm:ml-[9.5rem]">{months.map((m, i) => <span key={i}>{m}</span>)}</div>
      <ol className="grid gap-1.5">
        {streaks.map((s) => {
          const bg = inkHex(hashInk(s.artist));
          const left = pos(s.from), width = Math.max(0.012, pos(s.to) - left + 1 / 365);
          return (
            <li key={s.artist + s.from} className="grid grid-cols-[7rem_1fr] items-center gap-2 sm:grid-cols-[9rem_1fr]">
              <Link href={artistHref(s.artist)} className="truncate text-sm font-semibold hover:underline">{s.artist}</Link>
              <div className="relative h-7 bg-raised" title={`${dayLong(s.from)} – ${dayLong(s.to)}`}>
                <span className="absolute inset-y-0 flex items-center justify-end px-1.5 text-xs font-bold" style={{ left: `${left * 100}%`, width: `${width * 100}%`, minWidth: "2.2rem", background: bg, color: inkText(bg) }}>
                  {s.days}d
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Albums you played most of, as sleeves on a shelf: the fill on each spine is how much of the album you heard. */
export function VinylAlbums({ albums }: { albums: { albumId: string; name: string; artist: string; played: number; total: number }[] }) {
  return (
    <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
      {albums.map((a) => {
        const bg = inkHex(hashInk(a.artist));
        const share = Math.min(1, a.played / Math.max(1, a.total));
        return (
          <li key={a.albumId} className="w-36 shrink-0 snap-start">
            <Link href={albumHref(a.albumId)} className="group block">
              <span className="relative block aspect-square overflow-hidden" style={{ background: bg, color: inkText(bg) }}>
                <span className="absolute top-2 left-2 right-2 line-clamp-3 text-sm font-bold leading-tight">{a.name}</span>
                <span aria-hidden className="absolute -right-6 bottom-3 size-20 rounded-full transition-transform duration-500 group-hover:-translate-x-3" style={{ background: "repeating-radial-gradient(circle, #0f0f10 0 2px, #2a2826 2px 3px)" }} />
                <span className="absolute inset-x-0 bottom-0 h-2 bg-black/30"><span className="block h-full bg-current" style={{ width: `${share * 100}%` }} /></span>
              </span>
              <span className="mt-1 block truncate text-sm font-semibold">{a.artist}</span>
              <span className="nums text-xs text-muted-text">{a.played} of {a.total} tracks</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Compare with a friend, loud: it was a small button under the deck and nobody saw it. */
export function CompareCard({ code, year }: { code: string; year: number }) {
  return (
    <section aria-labelledby="match" className="my-10 grid gap-4 border-2 border-text bg-[linear-gradient(120deg,#b0306a,#6e3a8c_45%,#1f4fd8)] p-5 text-[#eeebe4] sm:grid-cols-[1fr_auto] sm:items-center sm:p-7">
      <div>
        <p className="flex items-center gap-2 text-xs font-bold tracking-widest uppercase opacity-90"><Users className="size-4" aria-hidden />New · no account needed</p>
        <h2 id="match" className="display mt-1 text-4xl leading-none sm:text-6xl">How well do you match?</h2>
        <p className="mt-2 max-w-prose text-sm opacity-90">Send a friend your {year} link. Their own Vinylytics compares your top 15 artists with theirs and shows who you both love. Nothing is uploaded; the link itself carries your artists.</p>
      </div>
      <div className="[&_button]:bg-[#eeebe4] [&_button]:text-[#0f0f10] [&_span]:text-[#eeebe4]"><CompareLink code={code} /></div>
    </section>
  );
}

