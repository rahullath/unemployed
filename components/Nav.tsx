"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Support } from "@/components/Support";

const I = {
  today: "M12 3v2m0 14v2M5 12H3m18 0h-2M6.3 6.3 4.9 4.9m14.2 14.2-1.4-1.4M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  jobs: "M4 7h16M4 12h16M4 17h10",
  applied: "M5 12.5 10 17 19 7",
  profile: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0",
  more: "M5 12h.01M12 12h.01M19 12h.01",
};

const LINKS = [
  ["/", "Today", I.today],
  ["/jobs", "Jobs", I.jobs],
  ["/applied", "Applied", I.applied],
  ["/profile", "Profile", I.profile],
  ["/settings", "More", I.more],
] as const;

const MORE = ["/settings", "/connect", "/alerts", "/setup"];

export function Nav() {
  const path = usePathname() || "/";
  const active = (href: string) =>
    href === "/" ? path === "/" : href === "/settings" ? MORE.some((m) => path.startsWith(m)) : path.startsWith(href);
  return (
    <>
      <header className="no-print sticky top-0 z-20 border-b border-line/70 bg-paper/80 backdrop-blur-md">
        <div className="relative mx-auto flex max-w-3xl items-center gap-1 px-4 py-3">
          <Link href="/" className="tap mr-auto flex items-center gap-2 font-semibold tracking-tight">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-accent text-white">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d={I.applied} /></svg>
            </span>
            <span className="display text-lg">job search</span>
          </Link>
          <nav className="hidden gap-1 sm:flex">
            {LINKS.map(([href, label]) => (
              <Link key={href} href={href}
                className={`rounded-full px-3.5 py-1.5 text-sm transition ${active(href) ? "bg-ink text-white" : "text-muted hover:bg-white hover:text-ink"}`}>
                {label}
              </Link>
            ))}
          </nav>
          <span className="ml-1"><Support /></span>
        </div>
      </header>
      {/* Phones: thumb-reach tabs, like an app once it's on the home screen. */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {LINKS.map(([href, label, d]) => (
            <Link key={href} href={href} className={`flex flex-col items-center gap-0.5 min-h-14 justify-center py-2 text-xs ${active(href) ? "text-accent" : "text-muted"}`}>
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
