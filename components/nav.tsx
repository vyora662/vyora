"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, House, Library, Search, User } from "lucide-react";
import { Logo } from "./logo";

const links = [
  { href: "/", label: "Home", Icon: House },
  { href: "/explore", label: "Explore", Icon: Compass },
  { href: "/search", label: "Search", Icon: Search },
  { href: "/library", label: "Library", Icon: Library },
  { href: "/profile", label: "Profile", Icon: User },
];

export function Nav() {
  const path = usePathname();
  return (
    <header className="contents">
      <div className="px-5 py-4 md:border-b md:border-white/10 md:pb-4">
        <Link href="/" aria-label="VYORA home"><Logo /></Link>
      </div>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-white/10 bg-surface pb-[env(safe-area-inset-bottom)] md:absolute md:bottom-auto md:left-auto md:right-5 md:top-2 md:gap-2 md:border-0 md:bg-transparent">
        {links.map(({ href, label, Icon }) => {
          const active = path === href;
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-1 px-3 py-2 text-xs md:flex-row md:text-sm ${active ? "text-white" : "text-muted hover:text-white"}`}>
              <Icon size={20} className={active ? "text-accent" : ""} />
              {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
