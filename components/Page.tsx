import { Nav } from "@/components/Nav";

export function Page({ eyebrow, title, sub, children, wide = false }:
  { eyebrow?: React.ReactNode; title: React.ReactNode; sub?: React.ReactNode; children: React.ReactNode; wide?: boolean }) {
  return (
    <>
      <Nav />
      <main className={`mx-auto ${wide ? "max-w-4xl" : "max-w-3xl"} px-4 pb-10 pt-8`}>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1 className="display mt-1 text-3xl font-medium sm:text-4xl">{title}</h1>
        {sub && <p className="mt-2 text-muted">{sub}</p>}
        {children}
      </main>
    </>
  );
}
