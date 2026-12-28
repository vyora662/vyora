import Link from "next/link";
import { Grid } from "@/components/content";
import { PageShell } from "@/components/ui";
import { getContentRepository } from "@/lib/repositories/content-repository";

export const dynamic = "force-dynamic";

export default async function Explore({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const f = (await searchParams).filter ?? "All";
  const repo = getContentRepository();
  const [allGenres, allContent] = await Promise.all([
    repo.getAllGenres(),
    repo.searchContent(),
  ]);

  const filters = [
    "All",
    "Drama",
    "Short Films",
    "Trending",
    "Popular",
    "New Releases",
    ...allGenres.map((g) => g.name),
  ];

  let list = allContent;
  if (f === "Drama") list = allContent.filter((i) => i.type === "drama");
  else if (f === "Short Films") list = allContent.filter((i) => i.type === "film");
  else if (f === "Trending") list = allContent.filter((i) => i.trending);
  else if (f === "Popular") list = [...allContent].sort((a, b) => b.rating - a.rating).slice(0, 12);
  else if (f === "New Releases")
    list = [...allContent].sort((a, b) => b.releaseDate.localeCompare(a.releaseDate)).slice(0, 12);
  else if (f !== "All") list = allContent.filter((i) => i.genres.includes(f));

  return (
    <PageShell title="Explore">
      <nav aria-label="Filters" className="flex gap-2 overflow-x-auto pb-2">
        {filters.map((x) => (
          <Link
            key={x}
            href={`/explore?filter=${encodeURIComponent(x)}`}
            aria-current={x === f ? "true" : undefined}
            className={`shrink-0 rounded-full px-4 py-2 text-sm ${
              x === f ? "bg-primary" : "bg-surface"
            }`}
          >
            {x}
          </Link>
        ))}
      </nav>
      <Grid list={list} />
    </PageShell>
  );
}
