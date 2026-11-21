import { redirect } from "next/navigation";
import { pageQuery } from "@/lib/spotify/chart-filters";
import { CHART_KEYS } from "./charts-view";

/** Charts moved onto the home page, under the crate; old links keep their filters. */
export default async function ChartsPage({searchParams}: {searchParams: Promise<Record<string,string | string[] | undefined>>}) {
  const query = pageQuery(await searchParams, CHART_KEYS);
  redirect(`/?${query}#charts`);
}
