import Link from "next/link";
import { notFound } from "next/navigation";
import { meta, type Item } from "@/lib/data";
import { getContentRepository } from "@/lib/repositories/content-repository";
import { FavoriteButton, Poster, Row } from "./content";
import { ButtonLink } from "./ui";
import { ResumeLink, WatchedButton } from "./watched";

export async function Detail({
  slug,
  type,
  season = 1,
}: {
  slug: string;
  type: Item["type"];
  season?: number;
}) {
  const repo = getContentRepository();
  const item =
    type === "drama" ? await repo.getDramaBySlug(slug) : await repo.getFilmBySlug(slug);
  if (!item) notFound();

  const [seasons, all, related] = await Promise.all([
    type === "drama" ? repo.getSeasons(item.id) : Promise.resolve([]),
    type === "drama" ? repo.getEpisodesByDrama(item.id) : Promise.resolve([]),
    repo.getRelatedContent(item),
  ]);

  const current = seasons.find((s) => s.seasonNumber === season) ?? seasons[0];

  return (
    <div className="space-y-10">
      <div
        className="grid gap-6 rounded-3xl p-5 md:grid-cols-[18rem_1fr]"
        style={{
          background: `linear-gradient(135deg, hsl(${item.hue} 55% 22%), #090910 75%)`,
        }}
      >
        <Poster item={item} className="mx-auto w-56 md:w-full" />
        <div className="space-y-4">
          <h1 className="text-4xl font-semibold">{item.title}</h1>
          <p className="max-w-prose text-muted">{item.description}</p>
          <div className="flex flex-wrap gap-2">
            {item.genres.map((g) => (
              <Link
                key={g}
                href={`/genres/${g.toLowerCase().replaceAll(" ", "-")}`}
                className="rounded-full bg-surface px-3 py-1 text-sm"
              >
                {g}
              </Link>
            ))}
          </div>
          <p className="text-sm">
            {item.releaseYear}, {meta(item)}
            {item.type === "drama" && `, ${item.totalSeasons} season(s), ${item.status}`}. Rating{" "}
            {item.rating.toFixed(1)}/5
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href={`/watch/${slug}`}>
              {type === "drama" ? "Play first episode" : "Play film"}
            </ButtonLink>
            <ResumeLink slug={slug} />
            <FavoriteButton slug={slug} contentId={item.id} type={item.type} />
          </div>
        </div>
      </div>

      {current && (
        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Episodes</h2>
          <nav aria-label="Seasons" className="flex gap-2">
            {seasons.map((s) => (
              <Link
                key={s.id}
                href={`/drama/${slug}?season=${s.seasonNumber}`}
                className={`rounded-full px-4 py-2 text-sm ${
                  s.id === current.id ? "bg-primary" : "bg-surface"
                }`}
              >
                {s.title}
              </Link>
            ))}
          </nav>
          {all.map((e, n) =>
            e.seasonId !== current.id ? null : (
              <div key={e.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-surface p-3">
                <Link
                  href={`/watch/${slug}?ep=${e.episodeNumber}`}
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  <span
                    className="grid h-12 w-20 shrink-0 place-items-center rounded-lg"
                    style={{ background: `hsl(${item.hue + n * 8} 50% 25%)` }}
                  >
                    {e.episodeNumber}
                  </span>
                  <span>
                    {e.title}
                    <span className="block text-xs text-muted">
                      {e.duration} min. {e.description}
                    </span>
                  </span>
                </Link>
                <WatchedButton id={e.id} />
              </div>
            ),
          )}
        </section>
      )}

      <Row title={type === "drama" ? "Related dramas" : "Related films"} list={related} />
    </div>
  );
}
