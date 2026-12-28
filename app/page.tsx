import Link from "next/link";
import { Continue, Poster, Row } from "@/components/content";
import { ButtonLink } from "@/components/ui";
import { getContentRepository } from "@/lib/repositories/content-repository";

export const dynamic = "force-dynamic";

export default async function Home() {
  const repo = getContentRepository();
  const [dramas, films, genres, featured, trending] = await Promise.all([
    repo.getAllDramas({ sort: "newest", limit: 12 }),
    repo.getAllFilms({ sort: "popular", limit: 12 }),
    repo.getAllGenres(),
    repo.getFeaturedContent(),
    repo.getTrendingContent(),
  ]);

  const hero = featured[0] ?? dramas[0] ?? films[0];

  return (
    <div className="space-y-10">
      {hero && (
        <section className="grid items-center gap-6 rounded-3xl bg-gradient-to-br from-primary/30 via-surface to-bg p-6 md:grid-cols-[1fr_16rem] md:p-10">
          <div className="space-y-4">
            <p className="text-muted">Every Story Has a World.</p>
            <h1 className="text-4xl font-semibold md:text-6xl">{hero.title}</h1>
            <p>
              {hero.description} {hero.genre}.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <ButtonLink href={`/watch/${hero.slug}`}>Watch Now</ButtonLink>
              <Link className="underline" href={`/${hero.type}/${hero.slug}`}>
                View Details
              </Link>
            </div>
          </div>
          <Poster item={hero} className="mx-auto w-48 md:w-full" />
        </section>
      )}

      <Continue />
      <Row title="Trending dramas" list={trending.filter((t) => t.type === "drama").slice(0, 8)} />
      <Row title="Popular short films" list={films.slice(0, 8)} />
      <Row
        title="New releases"
        list={[...dramas, ...films]
          .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate))
          .slice(0, 8)}
      />
      <Row
        title="Recommended for you"
        list={[...dramas, ...films].filter((i) => i.rating >= 4.6).slice(0, 8)}
      />

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Browse by genre</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {genres.map((g) => (
            <Link
              key={g.id}
              href={`/genres/${g.slug}`}
              className="rounded-2xl bg-surface p-5 hover:bg-primary"
            >
              {g.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
