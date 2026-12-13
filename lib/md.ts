// A tiny Markdown-to-HTML renderer for the CV and letter format in lib/prompts.ts. Escapes everything first.
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const inline = (s: string) =>
  esc(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1<em>$2</em>")
    .replace(/\[(.+?)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');

export function mdToHtml(md: string): string {
  const out: string[] = [];
  let list = false;
  const close = () => {
    if (list) out.push("</ul>");
    list = false;
  };
  for (const raw of (md || "").replace(/```[a-z]*\n?/g, "").split("\n")) {
    const line = raw.trimEnd();
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    if (h) {
      close();
      out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`);
    } else if (/^\s*[-*•]\s+/.test(line)) {
      if (!list) out.push("<ul>");
      list = true;
      out.push(`<li>${inline(line.replace(/^\s*[-*•]\s+/, ""))}</li>`);
    } else if (!line.trim()) close();
    else {
      close();
      out.push(`<p>${inline(line)}</p>`);
    }
  }
  close();
  return out.join("\n");
}

/** Split a chatbot answer into its CV, COVER LETTER and FORM ANSWERS parts (headings as asked for in lib/prompts.ts). */
export function splitAnswer(text: string): { cv: string; letter: string; answers: string } {
  const parts = { cv: "", letter: "", answers: "" } as Record<"cv" | "letter" | "answers", string>;
  let cur: keyof typeof parts | null = null;
  const lines: Record<string, string[]> = { cv: [], letter: [], answers: [] };
  for (const line of (text || "").split("\n")) {
    const h = line.replace(/[#*_:"'`]/g, "").replace(/^\s*\d+[.)]\s*/, "").trim().toLowerCase();
    if (/^(tailored )?cv$|^(tailored )?(curriculum vitae|resume|résumé)$/.test(h)) { cur = "cv"; continue; }
    if (/^cover letter$/.test(h)) { cur = "letter"; continue; }
    if (/^(application )?form answers$/.test(h)) { cur = "answers"; continue; }
    if (cur) lines[cur].push(line);
  }
  for (const k of Object.keys(parts) as (keyof typeof parts)[]) parts[k] = lines[k].join("\n").replace(/^\s*-{3,}\s*$/gm, "").trim();
  if (!parts.cv && !parts.letter && !parts.answers) parts.cv = text.trim();
  return parts;
}

/** "£28392.00 to £31157.00" → "£28,392 – £31,157" */
export function niceSalary(s: string): string {
  return (s || "")
    .replace(/£\s?(\d{4,})(?:\.00)?/g, (_, n) => "£" + Number(n).toLocaleString("en-GB"))
    .replace(/\s+(to|-)\s+£/g, " – £");
}

/** First place, plus how many others: "Birmingham, B15 2UL +4 more" */
export function shortPlace(s: string): string {
  const parts = (s || "").split(";").map((x) => x.trim()).filter(Boolean);
  return parts.length > 1 ? `${parts[0]} +${parts.length - 1} more` : parts[0] || "";
}
