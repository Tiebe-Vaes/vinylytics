import Link from "next/link";
import { Suspense } from "react";
import { NowPlayingCard } from "@/components/music/now-playing-card";
import { SpotifyAttribution } from "@/components/music/attribution";
import { Panel } from "@/components/panel";
import { Cover } from "@/components/sleeve/cover";
import { Crate } from "@/components/sleeve/crate";
import { eraHours, eraSpan } from "@/components/sleeve/sleeve";
import { EraTimeline } from "@/components/sleeve/era-timeline";
import { Shelf } from "@/components/sleeve/shelf";
import { topItems } from "@/lib/spotify/charts";
import { pageQuery, parseChartFilters } from "@/lib/spotify/chart-filters";
import { chartPatterns } from "@/lib/spotify/chart-patterns";
import type { Range } from "@/lib/spotify/types";
import { CHART_KEYS, ChartsView, PatternsView } from "./charts/charts-view";
import { roastWeek } from "@/lib/roast";
import { getEras } from "@/lib/spotify/eras-data";
import { topArtistsDb } from "@/lib/spotify/queries";
import { getNowPlayingView } from "@/lib/spotify/view";
import { weekSummary } from "@/lib/spotify/week";
import { hasDb } from "@/db";
import { ArrowUpRight } from "lucide-react";
import { addDaysKey, localDateKey } from "@/lib/time";
import { ShareButton } from "@/components/sleeve/share-button";
import { Skeleton } from "@/components/ui/skeleton";
import { artistHref } from "@/lib/href";

export const dynamic = "force-dynamic";

const WEEK_MS = 7 * 86_400_000;

async function Turntable() {
  const view = await getNowPlayingView();
  return (
    <div className="flex items-center justify-between gap-4 border-b border-rule pb-4">
      <NowPlayingCard
        initial={view.status === "connected" ? view.nowPlaying : null}
        fallback={view.status === "connected" ? view.lastPlayed : null}
        poll={view.status === "connected" && !view.demo}
      />
      {view.status !== "connected" && !process.env.SPOTIFY_CLIENT_ID ? (
        // Recap-only copies have no Spotify app; the export is their only source.
        <Link href="/settings/import" className="shrink-0 text-sm font-semibold underline">Import history</Link>
      ) : view.status !== "connected" && (
        <a href="/api/auth/login" className="shrink-0 text-sm font-semibold underline">
          {view.status === "broken" ? "Reconnect" : "Connect Spotify"}
        </a>
      )}
    </div>
  );
}

async function Patterns({ range }: { range: Range }) {
  return <PatternsView {...await chartPatterns(range)} />;
}

/** Home: your eras as a record crate, the charts under it. (Shelf and Charts used to be two tabs.) */
export default async function CratePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const now = new Date();
  const year = localDateKey(now).slice(0, 4);
  const query = pageQuery(await searchParams, CHART_KEYS);
  const { kind, sort, window, valid } = parseChartFilters(query);
  const [{ eras }, week, top, items] = await Promise.all([
    getEras(),
    weekSummary(),
    hasDb() ? topArtistsDb({ from: new Date(now.getTime() - WEEK_MS), to: now }, 3) : Promise.resolve([]),
    valid ? topItems({ kind, sort, from: window?.from ?? null, to: window?.to ?? null, limit: 20 }) : Promise.resolve([]),
  ]);

  const latestEra = eras.at(-1);
  return (
    <div className="flex flex-col gap-8">
      <Suspense fallback={<Skeleton className="h-[65px] w-full" />}>
        <Turntable />
      </Suspense>

      <section aria-labelledby="shelf-title">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <h1 id="shelf-title" className="display text-6xl sm:text-8xl">Your crate</h1>
          {latestEra && <ShareButton href={`/api/card/era/${latestEra.id}`} filename={`vinylytics-${latestEra.id}.png`}
            title={latestEra.name} defaultInk={latestEra.ink} label="Share latest era" rename={{ eraId: latestEra.id, name: latestEra.name }}
            preview={{ cover: "Era artwork", period: eraSpan(latestEra), lead: latestEra.lead, stat: `${eraHours(latestEra)} hours` }} />}
        </div>
        {eras.length ? <Crate eras={eras} /> : <Shelf eras={eras} />}
        <div className="mt-6"><EraTimeline eras={eras} today={localDateKey(now)} /></div>
      </section>

      <ChartsView query={query} items={items} patterns={<Suspense fallback={<Skeleton className="mt-10 h-56" />}><Patterns range={window} /></Suspense>} />

      <Link href={`/recap?year=${year}`} className="group flex flex-wrap items-end justify-between gap-4 border-y border-current bg-text px-5 py-6 text-ground sm:px-7">
        <span className="text-2xl font-bold tracking-tight sm:text-3xl">{year} in music</span>
        <span className="flex items-center gap-2 font-semibold">Open your recap <ArrowUpRight className="hover-reveal size-5 group-hover:-translate-y-0.5" aria-hidden /></span>
      </Link>

      {/* Something to share before a full export arrives: this week's top artists as a card. */}
      <Panel title="This week" action={<div className="flex items-center gap-3"><SpotifyAttribution />{top.length > 0 && <ShareButton label="Share week"
        href={`/api/card/top?${new URLSearchParams({ kind: "artist", sort: "time", range: "custom", from: addDaysKey(localDateKey(now), -6), to: localDateKey(now) })}`}
        filename="vinylytics-this-week.png" title="This week" scope="Top artists · last 7 days" />}</div>}>
        <p className="max-w-prose text-lg leading-snug text-balance">{roastWeek(week)}</p>
        {top.length > 0 && (
          <ol className="mt-5 flex flex-col">
            {top.map((a, i) => (
              <li key={a.name} className="flex items-center gap-3 border-t border-rule py-2.5">
                <span className="nums w-6 text-lg font-bold text-muted-text">{i + 1}</span>
                <Cover url={a.imageUrl} size={40} alt={a.name} />
                <Link href={artistHref(a.name)} className="min-w-0 flex-1 truncate font-semibold hover:underline">
                  {a.name}
                </Link>
                <span className="nums text-sm text-muted-text">{Math.round(a.minutes ?? 0)} min</span>
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </div>
  );
}
