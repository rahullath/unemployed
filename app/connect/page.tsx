import { Page } from "@/components/Page";
import { CopyButton } from "@/components/CopyButton";
import { getSetting } from "@/lib/db";
import { secretToken, siteUrl } from "@/lib/briefdata";
import { newAgentKey } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function Connect() {
  const url = `${siteUrl()}/api/mcp/${await secretToken("agent_token")}`;
  const seen = await getSetting<string | null>("agent_last_seen", null);
  return (
    <Page eyebrow="Connect your AI" title="Skip the copying"
      sub="If your AI can connect to apps, give it this site once. It then reads your brief, saves CVs and letters, adds jobs from your alert emails and updates your applications by itself. If it can't, copy and paste still works for everything.">
      <section className="card mt-6 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">Your site's private AI address</h2>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${seen ? "bg-mint text-mint-ink" : "bg-paper text-muted"}`}>
            {seen ? `last used ${new Date(seen).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}` : "not connected yet"}
          </span>
        </div>
        <p className="mt-3 break-all rounded-xl bg-paper p-3 font-mono text-xs">{url}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <CopyButton text={url} label="Copy address" className="btn-accent" />
          <form action={newAgentKey}><button className="btn-quiet">Make a new address (the old one stops working)</button></form>
        </div>
        <p className="mt-3 text-xs text-muted">
          Treat it like a password: whoever has it can read and change your job search (not your email, nothing else).
          Only paste it into your own AI's settings.
        </p>
      </section>

      <h2 className="display mt-10 text-2xl">Pick your AI</h2>
      <div className="mt-4 space-y-3">
        <Option name="Claude" tag="works on the free plan" tagClass="bg-mint text-mint-ink" steps={[
          "claude.ai → Settings → Connectors → Add custom connector.",
          "Name: My job search. URL: paste the address above. Leave the advanced settings empty. Add.",
          "On the same page, connect Gmail (and Google Drive if you like). The free plan allows one custom connector: this one.",
          "New chat → press + → make sure My job search and Gmail are on → say “Start my job session.”",
        ]} />
        <Option name="ChatGPT" tag="paid plans" tagClass="bg-sky text-sky-ink" steps={[
          "Settings → Apps & Connectors → Advanced settings → turn on Developer mode.",
          "Create → Name: My job search, URL: the address above, Authentication: none → tick that you trust it → Create.",
          "In a chat, pick Developer mode from the + menu and switch on My job search. Say “Start my job session.”",
          "Some plans only allow reading through custom connectors. If saving fails, use copy and paste on the Today page.",
        ]} />
        <Option name="Gemini" tag="copy and paste" tagClass="bg-paper text-muted" steps={[
          "The Gemini app can read your Gmail (switch on Google Workspace in its settings) but can't connect to other sites.",
          "So use the Today page: copy the brief, paste Gemini's answer back. Same result, two extra pastes.",
          "Gemini CLI on a computer can connect: add the address as an httpUrl server in ~/.gemini/settings.json (see below).",
        ]} />
        <Option name="Mistral Le Chat" tag="works on the free plan" tagClass="bg-mint text-mint-ink" steps={[
          "Le Chat → Connectors → Custom MCP Connector.",
          "Name: myjobsearch (no spaces). URL: the address above. Save.",
          "In a chat, switch the connector on and say “Start my job session.”",
        ]} />
        <Option name="Open source, on your own computer" tag="Open WebUI, LM Studio, Goose" tagClass="bg-paper text-muted" steps={[
          "Open WebUI (with Ollama): Settings → Tools / Connections → add an MCP server of type Streamable HTTP with the address above.",
          "LM Studio: turn on remote MCP (Developer settings), then add the address as a remote server in mcp.json.",
          "Goose: goose configure → Add extension → Remote extension (Streamable HTTP) → paste the address.",
          "Small local models write weaker letters and follow the session rules less reliably. Use the biggest model your computer runs well.",
        ]} />
        <Option name="Coding agents" tag="Claude Code, Codex, Gemini CLI, Cursor…" tagClass="bg-paper text-muted" steps={[
          "Add the address as a remote (HTTP) MCP server. Claude Code: claude mcp add --transport http jobs <address>",
          "Gemini CLI, in ~/.gemini/settings.json: { \"mcpServers\": { \"jobs\": { \"httpUrl\": \"<address>\" } } }",
          "Open your copy of the code too. AGENTS.md in it tells the agent how the site works and how to fix a job board that stopped working.",
        ]} />
      </div>

      <section className="card mt-10 p-5">
        <h2 className="font-semibold">Also connect, if your AI offers them</h2>
        <ul className="mt-3 space-y-3 text-sm">
          <li><b>Gmail</b>: the most useful one. Your AI reads replies from employers and your job-alert emails, then updates this site. Read-only is enough.</li>
          <li><b>GitHub</b>: lets your AI read and fix your copy of the code, e.g. when a job board changes. Changes go live by themselves after a minute.</li>
          <li><b>Supabase</b>: direct access to your database. Not needed day to day (the address above covers it); handy only for fixing a problem.</li>
          <li><b>Google Drive</b>: so it can read old CVs, essays and certificates when it digs for material.</li>
        </ul>
      </section>
    </Page>
  );
}

function Option({ name, tag, tagClass, steps }: { name: string; tag: string; tagClass: string; steps: string[] }) {
  return (
    <details className="card group px-5 py-4">
      <summary className="flex items-center justify-between gap-3">
        <span className="font-semibold">{name} <span className={`ml-2 rounded-full px-2.5 py-0.5 text-xs font-medium ${tagClass}`}>{tag}</span></span>
        <span className="text-muted transition group-open:rotate-45">+</span>
      </summary>
      <ol className="mt-4 space-y-2 text-sm">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-3"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-paper text-[11px] font-semibold">{i + 1}</span><span className="break-words">{s}</span></li>
        ))}
      </ol>
    </details>
  );
}
