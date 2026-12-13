import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { mdToHtml } from "@/lib/md";
import { PrintButton } from "./PrintButton";

export const dynamic = "force-dynamic";

export default async function Print({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ doc?: string }> }) {
  const id = decodeURIComponent((await params).id);
  const { doc } = await searchParams;
  const [job] = await sql`select cv_md, letter_md, title, company from jobs where id = ${id}`;
  if (!job) notFound();
  const md = doc === "letter" ? job.letter_md : job.cv_md;
  return (
    <div className="min-h-screen bg-white">
      <div className="no-print flex items-center justify-between border-b border-line px-6 py-3 text-sm">
        <span className="text-muted">Choose "Save as PDF" as the printer.</span>
        <PrintButton />
      </div>
      <article className="doc mx-auto max-w-[760px] px-10 py-10" dangerouslySetInnerHTML={{ __html: mdToHtml(md) }} />
      <style>{`
        .doc { font-size: 10.5pt; line-height: 1.45; color: #111; }
        .doc h1 { font-size: 20pt; font-weight: 700; letter-spacing: -0.01em; margin: 0 0 2pt; }
        .doc h1 + p { color: #444; margin-bottom: 10pt; }
        .doc h2 { font-size: 9pt; font-weight: 700; text-transform: uppercase; letter-spacing: .1em; color: #2f5d50;
                  border-bottom: 1px solid #ddd; padding-bottom: 2pt; margin: 14pt 0 6pt; }
        .doc h3 { font-size: 10.5pt; font-weight: 600; margin: 8pt 0 0; }
        .doc h3 + p { color: #666; font-size: 9.5pt; margin: 0 0 2pt; }
        .doc p { margin: 0 0 6pt; }
        .doc ul { margin: 2pt 0 6pt 14pt; list-style: disc; }
        .doc li { margin: 1pt 0; }
        @page { size: A4; margin: 14mm; }
        @media print { .doc { padding: 0; max-width: none; } }
      `}</style>
    </div>
  );
}
