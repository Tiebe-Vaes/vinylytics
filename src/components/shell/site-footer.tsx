import Link from "next/link";

/** Legal links and the trademark line, on every page. */
export function SiteFooter() {
  return (
    <footer className="mx-auto max-w-5xl border-t border-rule px-4 pt-6 pb-32 text-xs text-muted-text md:pb-10">
      <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-2">
        <Link href="/legal#privacy" className="hover:text-text hover:underline">Privacy</Link>
        <Link href="/legal#terms" className="hover:text-text hover:underline">Terms</Link>
        <Link href="/legal#storage" className="hover:text-text hover:underline">Cookies &amp; storage</Link>
        <Link href="/legal#contact" className="hover:text-text hover:underline">Contact</Link>
      </nav>
      <p className="mt-3 max-w-prose">Vinylytics is an independent project, not affiliated with Spotify AB or Apple Inc. Spotify and Apple Music are trademarks of their owners.</p>
    </footer>
  );
}
