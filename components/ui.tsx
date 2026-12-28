import Link from "next/link";
import type { ReactNode } from "react";

export function ButtonLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-block rounded-full bg-primary px-6 py-3 font-semibold transition-colors hover:bg-accent">
      {children}
    </Link>
  );
}

export function PageShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-semibold md:text-5xl">{title}</h1>
      {children}
    </section>
  );
}
