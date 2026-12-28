import Link from "next/link";
import { notFound } from "next/navigation";
import { Row } from "@/components/content";
import { VideoPlayer } from "@/components/player";
import { getContentRepository } from "@/lib/repositories/content-repository";

export default async function Watch({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ep?: string }>;
}) {
  const { slug } = await params;
  const { ep: epParam } = await searchParams;
  const repo = getContentRepository();

  const drama = await repo.getDramaBySlug(slug);
  const film = drama ? null : await repo.getFilmBySlug(slug);
  const item = drama ?? film;
  if (!item) notFound();

  const episodes = drama ? await repo.getEpisodesByDrama(drama.id) : [];
  const total = drama ? Math.max(1, episodes.length || drama.episodes || 1) : 1;
  const ep = Math.min(total, Math.max(1, Math.floor(Number(epParam)) || 1));
  const activeEpisode = drama
    ? episodes.find((e) => e.episodeNumber === ep) ?? episodes[ep - 1]
    : undefined;

  const relatedFilms = film ? await repo.getRelatedContent(film, 8) : [];
  const href = (n: number) => `/watch/${slug}?ep=${n}`;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">
        {item.title}
        {item.type === "drama" && `, episode ${ep}`}
      </h1>

      <VideoPlayer
        key={`${slug}-${ep}`}
        slug={slug}
        ep={ep}
        contentId={item.id}
        episodeId={activeEpisode?.id}
        type={item.type}
        videoUrl={item.type === "film" ? item.videoUrl : activeEpisode?.videoUrl ?? null}
      />

      <Link className="underline" href={`/${item.type}/${slug}`}>
        View details
      </Link>

      {item.type === "drama" ? (
        <nav aria-label="Episodes" className="flex flex-wrap gap-2">
          {ep > 1 && (
            <Link href={href(ep - 1)} className="rounded-full bg-surface px-4 py-2">
              Previous
            </Link>
          )}
          {Array.from({ length: total }, (_, n) => (
            <Link
              key={n}
              href={href(n + 1)}
              className={`rounded-full px-4 py-2 ${n + 1 === ep ? "bg-primary" : "bg-surface"}`}
            >
              {n + 1}
            </Link>
          ))}
          {ep < total && (
            <Link href={href(ep + 1)} className="rounded-full bg-surface px-4 py-2">
              Next
            </Link>
          )}
        </nav>
      ) : (
        <Row title="Related films" list={relatedFilms} />
      )}
    </div>
  );
}
