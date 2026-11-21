import Link from "next/link";
import { notFound } from "next/navigation";
import { SpotifyAttribution } from "@/components/music/attribution";
import { Panel } from "@/components/panel";
import { ShareButton } from "@/components/sleeve/share-button";
import { eraHours, eraSpan, Sleeve } from "@/components/sleeve/sleeve";
import { FlipSleeve } from "@/components/sleeve/flip-sleeve";
import { getEraDetail } from "@/lib/spotify/era-detail";
import { inkHex, inkText } from "@/lib/ink";
import { artistHref, trackHref } from "@/lib/href";

export const dynamic = "force-dynamic";

const longDate = (key: string) =>
  new Date(`${key}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export default async function EraPage({ params }: PageProps<"/eras/[id]">) {
  const { id } = await params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(id)) notFound();
  const detail = await getEraDetail(id);
  if (!detail) notFound();
  const { era, tracks, topDay, firstTrack, closer, peakWeek } = detail;
  const credits = [
    ["Running time", `${eraHours(era)} hours over ${era.weeks} weeks`],
    ["First song", firstTrack ? `${firstTrack.name} · ${firstTrack.artist}` : "—"],
    ["Peak week", `Week ${peakWeek.index + 1} · ${peakWeek.minutes} min`],
    ["The closer", closer ? `${closer.name} · ${closer.artist}` : "—"],
    ["Featuring", era.artists.map((a) => a.name).join(", ")],
    ["Biggest day", `${longDate(topDay.day)} · ${Math.round(topDay.minutes)} min`],
  ];
  // The back of the sleeve: everyone who played a part in this era, lead first, each with their songs.
  const byArtist = [...new Map(tracks.map((t) => [t.artist, tracks.filter((x) => x.artist === t.artist)])).entries()];
  const bg = inkHex(era.ink);
  const back = (
    <div className="flex aspect-square w-full flex-col gap-3 overflow-y-auto p-5 md:p-7" style={{ background: bg, color: inkText(bg) }}>
      <p className="text-xs font-bold tracking-widest uppercase opacity-80">The other side · {eraSpan(era)}</p>
      {byArtist.length ? byArtist.map(([artist, list], i) => (
        <div key={artist} className="border-t border-current/30 pt-2">
          <Link href={artistHref(artist)} className="flex items-baseline justify-between gap-2 font-bold hover:underline">
            <span className="truncate text-lg">{artist}</span><span className="shrink-0 text-xs opacity-80">{i === 0 ? "Lead" : "Featuring"}</span>
          </Link>
          <ol className="mt-1 grid gap-0.5 text-sm">{list.slice(0, 3).map((t) => (
            <li key={t.uri} className="flex justify-between gap-2"><Link href={trackHref(t.uri)} className="truncate hover:underline">{t.name}</Link><span className="nums shrink-0 opacity-80">{t.streams}×</span></li>
          ))}</ol>
        </div>
      )) : <p className="text-sm">No tracks in this era.</p>}
    </div>
  );

  return (
    <article className="grid gap-8">
      <div className="grid items-center gap-6 md:grid-cols-2 md:gap-10">
        <FlipSleeve label="Turn the sleeve over" front={<Sleeve era={era} size="hero" href={null} />} back={back} />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-muted-text">{eraSpan(era)}</p>
          <h1 className="display my-4 text-5xl md:text-7xl">{era.name}</h1>
          <p className="text-lg text-muted-text">{era.lead} led these {era.weeks} weeks on repeat.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <ShareButton href={`/api/card/era/${era.id}`} filename={`vinylytics-${era.id}.png`} title={era.name} defaultInk={era.ink} label="Share or customise"
              rename={{ eraId: era.id, name: era.name }}
              preview={{ cover: "Era artwork", period: eraSpan(era), lead: era.lead, stat: `${eraHours(era)} hours`, rows: tracks.slice(0, 3).map((t) => t.name).join(", ") }} />
          </div>
        </div>
      </div>

      <Panel title="Liner notes" action={<SpotifyAttribution />}>
        <dl className="border-l-4 pl-4" style={{ borderColor: inkHex(era.ink) }}>{credits.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[6rem_1fr] gap-3 border-t border-rule py-3 text-sm">
            <dt className="text-muted-text">{label}</dt><dd className="min-w-0 font-semibold break-words">{value}</dd>
          </div>
        ))}</dl>
      </Panel>
    </article>
  );
}
