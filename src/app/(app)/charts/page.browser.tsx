"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

/** Charts moved onto the home page, under the crate; old links keep their filters. */
function Redirect() {
  const params = useSearchParams();
  const router = useRouter();
  useEffect(() => { router.replace(`/?${params}#charts`); }, [params, router]);
  return null;
}

export default function BrowserChartsPage() {
  return <Suspense><Redirect /></Suspense>;
}
