import Link from "next/link";
import { notFound } from "next/navigation";
import { Grid } from "@/components/content";
import { PageShell } from "@/components/ui";
import { getContentRepository } from "@/lib/repositories/content-repository";

export const dynamic = "force-dynamic";

export default async function GenrePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ type?: string; sort?: string }>;
}) {
  const repo = getContentRepository();
  const genre = await repo.getGenreBySlug((await params).slug);
  if (!genre) notFound();

  const q = await searchParams;
  const type = q.type === "drama" || q.type === "film" ? q.type : undefined;
  const sort = q.sort === "popular" ? "popular" : "newest";
  const list = await repo.searchContent({ genre: genre.name, type, sort });

  const chip = (label: string, t: string | undefined, s: string, on: boolean) => (
    <Link
      key={label}
      href={`/genres/${genre.slug}?${new URLSearchParams({ ...(t && { type: t }), sort: s })}`}
      className={`rounded-full px-4 py-2 text-sm ${on ? "bg-primary" : "bg-surface"}`}
    >
      {label}
    </Link>
  );

  return (
    <PageShell title={genre.name}>
      <p className="text-muted">
        {genre.description} {list.length} title(s).
      </p>
      <div className="flex flex-wrap gap-2">
        {chip("All", undefined, sort, !type)}
        {chip("Dramas", "drama", sort, type === "drama")}
        {chip("Short films", "film", sort, type === "film")}
        {chip("Newest", type, "newest", sort === "newest")}
        {chip("Popular", type, "popular", sort === "popular")}
      </div>
      {(["drama", "film"] as const)
        .filter((t) => !type || t === type)
        .map((t) => (
          <section key={t} className="space-y-3">
            <h2 className="text-xl font-semibold">
              {t === "drama" ? "Drama series" : "Short films"}
            </h2>
            <Grid list={list.filter((c) => c.type === t)} />
          </section>
        ))}
    </PageShell>
  );
}
