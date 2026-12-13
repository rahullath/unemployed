// A small Model Context Protocol server (Streamable HTTP, stateless, JSON responses) with no dependencies.
// It lets the person's own AI (Claude custom connector, ChatGPT developer mode, Gemini CLI, Claude Code, Codex...)
// call this site directly: read the brief, save applications, add jobs. The tools live in app/api/mcp/[token]/route.ts.

export type Tool = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  run: (args: Record<string, any>) => Promise<string>;
};

type Msg = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, any> };

const SUPPORTED = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

export const INSTRUCTIONS = `This is the person's own job search site. Start every session by calling get_brief and following
the instructions at its top. Save results with save_session (the same OUTPUT FORMAT block the brief describes) instead of
asking the person to copy and paste. Never invent job ids: use the ids get_brief or list_jobs return.`;

const reply = (id: Msg["id"], result: unknown) => ({ jsonrpc: "2.0", id: id ?? null, result });
const fail = (id: Msg["id"], code: number, message: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

/** Answer one JSON-RPC message. Returns null for notifications, which get no reply. */
export async function handle(msg: Msg, tools: Tool[]): Promise<object | null> {
  if (!msg || typeof msg !== "object" || !msg.method) return fail(msg?.id, -32600, "Invalid request");
  const isNotification = msg.id === undefined || msg.method.startsWith("notifications/");
  switch (msg.method) {
    case "initialize": {
      const asked = String(msg.params?.protocolVersion || "");
      return reply(msg.id, {
        protocolVersion: SUPPORTED.includes(asked) ? asked : SUPPORTED[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "job-search", title: "My job search", version: "1.0.0" },
        instructions: INSTRUCTIONS,
      });
    }
    case "ping":
      return reply(msg.id, {});
    case "tools/list":
      return reply(msg.id, {
        tools: tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })),
      });
    case "tools/call": {
      const tool = tools.find((t) => t.name === msg.params?.name);
      if (!tool) return fail(msg.id, -32602, `Unknown tool: ${msg.params?.name}`);
      try {
        const text = await tool.run(msg.params?.arguments || {});
        return reply(msg.id, { content: [{ type: "text", text }], isError: false });
      } catch (e) {
        // Tool errors go back as results so the AI can read them and correct itself.
        return reply(msg.id, { content: [{ type: "text", text: `Error: ${(e as Error).message}` }], isError: true });
      }
    }
    case "resources/list":
      return reply(msg.id, { resources: [] });
    case "prompts/list":
      return reply(msg.id, { prompts: [] });
    default:
      return isNotification ? null : fail(msg.id, -32601, `Method not found: ${msg.method}`);
  }
}

export async function handleBody(body: unknown, tools: Tool[]): Promise<object | object[] | null> {
  if (Array.isArray(body)) {
    const out = (await Promise.all(body.map((m) => handle(m, tools)))).filter(Boolean) as object[];
    return out.length ? out : null;
  }
  return handle(body as Msg, tools);
}

/** Compare secrets without leaking how much matched through timing. */
export function sameSecret(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
