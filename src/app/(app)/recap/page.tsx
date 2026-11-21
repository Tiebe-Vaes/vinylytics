import Form from "next/form";
import { Suspense } from "react";
import { Empty, PageHeader, Panel } from "@/components/panel";
import { SpotifyAttribution } from "@/components/music/attribution";
import { ShareButton } from "@/components/sleeve/share-button";
import { Skeleton } from "@/components/ui/skeleton";
import { firstListeningYear, getRecap, recapInsights } from "@/lib/spotify/recap";
import { getRecapExtras } from "@/lib/spotify/recap-extras";
import { Deck, type DeckItem } from "@/components/recap/deck";
import { PlayMyYear } from "@/components/recap/play-my-year";
import { CompareCard, OnThisDay, SkipMeter, StreakLanes, VinylAlbums } from "@/components/recap/visuals";
import { encodeTaste } from "@/lib/taste-code";
import { recapSlides, slideCard, slideFields, slideHref } from "@/lib/spotify/recap-slides";
import { specElement, withDemo } from "@/lib/card-spec";
import { demoAllowed } from "@/lib/env";
import { cardOptions } from "@/lib/card-options";
import { listeningDays } from "@/lib/spotify/history";
import { localDateKey } from "@/lib/time";

export const dynamic = "force-dynamic";
const number = (n:number) => Math.round(n).toLocaleString("en-GB");
const pageNumber = (v:unknown) => typeof v === "string" && /^[1-9]\d{0,4}$/.test(v) ? Number(v) : 1;

export default async function RecapPage({searchParams}: {searchParams: Promise<{year?:string; albums?:string; streaks?:string}>}) {
  const p = await searchParams;
  const today = localDateKey();
  const thisYear = Number(today.slice(0,4));
  const firstYear = await firstListeningYear(thisYear);
  const requested = Number(p.year);
  const year = Number.isInteger(requested) && requested >= firstYear && requested <= thisYear ? requested : thisYear;
  const recap = await getRecap(year);
  return <>
    <PageHeader title="Year recap" description="Your year in music, drawn from your listening history." actions={<SpotifyAttribution/>}/>
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <Form action="/recap" className="flex items-end gap-2">
        <label className="grid gap-1 text-xs text-muted-text">Listening year
          <select name="year" defaultValue={year} className="h-11 border border-strong bg-ground px-3 text-base font-semibold text-text">
            {Array.from({length:thisYear-firstYear+1},(_,i)=>thisYear-i).map(y=><option key={y}>{y}</option>)}
          </select>
        </label>
        <button className="h-11 border border-strong px-3 text-sm font-semibold hover:bg-muted">Show year</button>
      </Form>
      {recap.plays > 0 && <ShareButton href={`/api/card/recap?year=${year}`} filename={`vinylytics-${year}-recap.png`} title={`${year} recap`} defaultInk="cobalt"
        preview={{ cover: "Artist artwork", period: String(year), lead: recap.artist?.name, stat: `${number(recap.minutes)} minutes`, rows: "Year highlights" }}/>}
    </div>
    {/* One flow: what happened on this date before, the show, the cards, then the stories behind the numbers. */}
    <Suspense fallback={<Skeleton className="mb-8 h-28"/>}><Memories today={today}/></Suspense>
    {!recap.plays && <Empty>No music plays recorded for {year}. Choose another year or import your history in Settings.</Empty>}
    {recap.plays > 0 && <Suspense fallback={<Skeleton className="h-96"/>}><Extras year={year} recap={recap}/></Suspense>}
    {recap.plays > 0 && <Suspense fallback={<Skeleton className="mt-8 h-40"/>}><Highlights year={year} albumPage={pageNumber(p.albums)} streakPage={pageNumber(p.streaks)}/></Suspense>}
  </>;
}

/** Every stat as the card it shares as, then the festival poster. */
async function Extras({year,recap}:{year:number;recap:Awaited<ReturnType<typeof getRecap>>}) {
  const extras = await getRecapExtras(year);
  const cover = recap.artist?.imageUrl ?? null;
  const items: DeckItem[] = recapSlides(recap, extras).map(slide => ({
    id: slide.id, label: slide.kicker, ink: slide.ink, href: slideHref(slide, year), filename: `vinylytics-${year}-${slide.id}.png`,
    summary: [slide.kicker, slide.headline, slide.detail, ...(slide.rows ?? []).map(r => [r.label, r.value].filter(Boolean).join(" "))].filter(Boolean).join(". "),
    card: specElement(withDemo({type:"content", card: slideCard(slide, year, cover)}, demoAllowed()), cover,
      cardOptions(new URLSearchParams({fields: slideFields(slide).join(",")}), "recap", slide.ink, slide.visual)).element,
  }));
  const artists = extras?.topArtists ?? [];
  if (artists.length >= 3) items.push({
    id: "poster", label: "Your festival lineup", ink: "plum", href: `/api/card/recap?year=${year}&slide=poster`, filename: `vinylytics-${year}-fest.png`,
    summary: `Vinylytics Fest ${year}, headlined by ${artists.slice(0, 3).map(a => a.name).join(", ")}.`,
    card: specElement(withDemo({type:"poster", year, ink:"plum", artists: artists.map(a => ({name: a.name, minutes: a.minutes})), minutes: recap.minutes, streak: recap.longestStreak}, demoAllowed()),
      null, cardOptions(new URLSearchParams(), "recap", "plum")).element,
  });
  return <>
    <PlayMyYear year={year} items={items}/>
    <Deck year={year} items={items}/>
    {/* The mixtape: its own loud entry, so "put your year together" is never hidden in a menu. */}
    {items.length > 2 && <section aria-labelledby="mixtape" className="my-10 grid gap-4 border-2 border-text bg-[repeating-linear-gradient(135deg,#d9a21b_0_14px,#c8901a_14px_28px)] p-5 text-[#0f0f10] sm:grid-cols-[1fr_auto] sm:items-center sm:p-7">
      <div>
        <p className="text-xs font-bold tracking-widest uppercase">Side A · Side B</p>
        <h2 id="mixtape" className="display mt-1 text-4xl leading-none sm:text-6xl">Make your {year} mixtape</h2>
        <p className="mt-2 max-w-prose text-sm">Pick up to ten of your stats. They become the tracklist of your own cassette, ready to post.</p>
      </div>
      <div className="[&_button]:bg-[#0f0f10] [&_button]:text-[#eeebe4]">
        <ShareButton href={items[0].href} filename={`vinylytics-${year}-mixtape.png`} title="Your mixtape" defaultInk="mustard" label="Make my mixtape"
          mixtape combo={{ first: items[0].id, options: items.filter(it => it.id !== "poster").map(({id, label}) => ({id, label})) }}/>
      </div>
    </section>}
    {artists.length > 0 && <CompareCard year={year} code={encodeTaste(year, artists.map(a => a.name))}/>}
  </>;
}

async function Highlights({year,albumPage,streakPage}:{year:number;albumPage:number;streakPage:number}) {
  const {albumCompletion,artistStreaks,skips} = await recapInsights(year,albumPage,streakPage);
  const skipped = ([["Song",skips.tracks[0]],["Artist",skips.artists[0]]] as const).filter(([,item]) => item);
  // minmax(0,1fr): the sideways-scrolling album shelf must not widen the page.
  return <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-10">
    {skipped.length > 0 && <Panel title="Hit skip" subtitle="Out of songs and artists with at least ten plays.">
      <div className="grid gap-6 sm:grid-cols-2">{skipped.map(([kind,item]) => <SkipMeter key={kind} kind={kind} name={item!.name} rate={item!.skipRate} plays={item!.plays}/>)}</div>
    </Panel>}
    {artistStreaks.length > 0 && <Panel title="Your longest runs" subtitle="Days in a row with at least one play by the same artist, placed on the year.">
      <StreakLanes year={year} streaks={artistStreaks.slice(0,10)}/>
    </Panel>}
    {albumCompletion.length > 0 && <Panel title="Albums worth owning on vinyl" subtitle={`The albums you heard most of in ${year}; the bar is how much of each you played.`}>
      <VinylAlbums albums={albumCompletion.slice(0,10)}/>
    </Panel>}
  </div>;
}

async function Memories({today}:{today:string}) {
  const days = await listeningDays("2008-01-01",`${Number(today.slice(0,4))-1}-12-31`,today.slice(5));
  return <OnThisDay today={today} days={days}/>;
}
