"use client";
import Link from "next/link";
import { toggleWatched, useStore } from "@/lib/store";

export function WatchedButton({ id }: { id: string }) {
  const on = useStore().watched.includes(id);
  return <button aria-pressed={on} onClick={() => toggleWatched(id)} className="rounded-full border border-white/20 px-4 py-2 text-sm">{on ? "Watched ✓" : "Mark as watched"}</button>;
}
export function ResumeLink({ slug }: { slug: string }) {
  const h = useStore().history.find((x) => x.slug === slug);
  return h ? <Link className="self-center underline" href={`/watch/${slug}?ep=${h.ep}`}>Continue watching</Link> : null;
}
