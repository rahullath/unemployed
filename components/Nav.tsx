import Link from "next/link";

const LINKS = [
  ["/", "Today"],
  ["/jobs", "All jobs"],
  ["/applied", "Applied"],
  ["/profile", "Profile"],
  ["/settings", "Settings"],
] as const;

export function Nav() {
  return (
    <nav className="no-print sticky top-0 z-10 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center gap-1 overflow-x-auto px-4 py-3 text-sm">
        <span className="mr-3 whitespace-nowrap font-semibold tracking-tight">job search</span>
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} className="whitespace-nowrap rounded-md px-2.5 py-1.5 text-muted hover:bg-white hover:text-ink">
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
