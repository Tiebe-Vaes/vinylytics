import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy, terms and storage · Vinylytics" };

const UPDATED = "21 November 2026";
const ISSUES = "https://github.com/Tiebe-Vaes/vinylytics/issues";

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-6 border-t border-rule pt-6">
      <h2 id={`${id}-h`} className="mb-3 text-2xl font-bold tracking-tight">{title}</h2>
      <div className="grid max-w-prose gap-3 text-sm leading-relaxed [&_li]:ml-5 [&_li]:list-disc">{children}</div>
    </section>
  );
}

/** Privacy policy, terms of use, cookie and storage notice, disclaimer and contact, on one page with anchors. */
export default function LegalPage() {
  return (
    <main className="mx-auto grid max-w-3xl gap-8 px-4 py-10">
      <div>
        <Link href="/" className="text-sm font-semibold underline">← Back to Vinylytics</Link>
        <h1 className="display mt-4 text-5xl md:text-6xl">The small print</h1>
        <p className="mt-2 text-sm text-muted-text">Last updated {UPDATED}. Plain language first; nothing here is hidden elsewhere.</p>
      </div>

      <Section id="privacy" title="Privacy">
        <p><strong>The browser version</strong> (no sign-in) reads the files you drop in and stores your listening history <strong>only in your own browser</strong> (IndexedDB). It is never uploaded. Photos you add to share cards stay on your device; the card is drawn in your browser.</p>
        <p><strong>The hosted version</strong> (signed in with Spotify) stores your listening history in the database of the person who runs that copy. Your Spotify tokens are kept there to fetch recently played tracks. Only the owner can see it.</p>
        <p>What leaves your device, and only when you use the feature:</p>
        <ul>
          <li>Requests to Spotify when you connect your account (recent plays, artwork).</li>
          <li>Artwork images loaded from Spotify&apos;s image servers.</li>
          <li>The city you type for &quot;Weather you&quot;, sent to Open-Meteo to find its weather.</li>
          <li>Compare links: the link you send carries your year and top 15 artist names. Anyone you give it to can read them.</li>
        </ul>
        <p>Page visits are counted with Vercel Web Analytics: anonymous, without cookies and without anything that identifies you. Your listening history is never part of it.</p>
        <p>No ads, no tracking pixels, no selling or sharing of data. Delete everything at any time under Settings → Delete my data, or by clearing this site&apos;s data in your browser.</p>
      </Section>

      <Section id="terms" title="Terms of use">
        <p>Vinylytics is a free, personal tool for looking at your own listening history. Use it for yourself and to share cards about your own listening.</p>
        <p>It is provided as is, without warranty. Numbers come from the exports and APIs of the services you use and can differ from what those services show. Don&apos;t rely on them for anything important.</p>
        <p>Don&apos;t use Vinylytics to break the terms of Spotify, Apple or any other service, or to process someone else&apos;s data without their consent.</p>
        <p>Song, album and artist names and artwork belong to their rights holders. Spotify data is shown with attribution, as Spotify&apos;s developer terms require.</p>
      </Section>

      <Section id="storage" title="Cookies & storage">
        <p>The browser version sets <strong>no cookies</strong>. It uses your browser&apos;s storage (IndexedDB) for your history and a service worker so the app opens fast and works offline.</p>
        <p>The hosted version sets <strong>one session cookie</strong> when you sign in, to keep you signed in.</p>
        <p>All of this is strictly necessary for the app to work, so under EU rules no consent banner is needed. There are no third-party, analytics or advertising cookies: the visit counter above uses none. If that ever changes, you will be asked first.</p>
      </Section>

      <Section id="disclaimer" title="Disclaimer">
        <p>Vinylytics is an independent project. It is not affiliated with, endorsed by or sponsored by Spotify AB or Apple Inc. Spotify and Apple Music are trademarks of their respective owners.</p>
      </Section>

      <Section id="contact" title="Contact">
        <p>Questions, a privacy request or a bug: open an issue on <a href={ISSUES} className="font-semibold underline" target="_blank" rel="noreferrer">GitHub</a>.</p>
      </Section>
    </main>
  );
}
