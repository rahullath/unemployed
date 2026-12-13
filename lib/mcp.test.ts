import { test } from "node:test";
import assert from "node:assert/strict";
import { handle, handleBody, sameSecret, type Tool } from "./mcp.ts";
import { toRaw, parseEnvelope } from "./envelope.ts";

const tools: Tool[] = [
  { name: "echo", description: "", inputSchema: { type: "object" }, run: async (a) => `hi ${a.who}` },
  { name: "boom", description: "", inputSchema: { type: "object" }, run: async () => { throw new Error("nope"); } },
];

test("initialize echoes a supported protocol version", async () => {
  const r: any = await handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } }, tools);
  assert.equal(r.result.protocolVersion, "2025-06-18");
  assert.ok(r.result.capabilities.tools);
  const r2: any = await handle({ jsonrpc: "2.0", id: 2, method: "initialize", params: { protocolVersion: "1999-01-01" } }, tools);
  assert.equal(r2.result.protocolVersion, "2025-11-25");
});

test("notifications get no reply; unknown methods get an error", async () => {
  assert.equal(await handle({ jsonrpc: "2.0", method: "notifications/initialized" }, tools), null);
  const r: any = await handle({ jsonrpc: "2.0", id: 3, method: "nope" }, tools);
  assert.equal(r.error.code, -32601);
});

test("tools list and call, errors come back readable", async () => {
  const l: any = await handle({ jsonrpc: "2.0", id: 4, method: "tools/list" }, tools);
  assert.deepEqual(l.result.tools.map((t: any) => t.name), ["echo", "boom"]);
  assert.equal(l.result.tools[0].run, undefined);
  const c: any = await handle({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "echo", arguments: { who: "Sam" } } }, tools);
  assert.equal(c.result.content[0].text, "hi Sam");
  const b: any = await handle({ jsonrpc: "2.0", id: 6, method: "tools/call", params: { name: "boom" } }, tools);
  assert.equal(b.result.isError, true);
  assert.match(b.result.content[0].text, /nope/);
});

test("batches drop notifications", async () => {
  const r: any = await handleBody([{ jsonrpc: "2.0", method: "notifications/initialized" }, { jsonrpc: "2.0", id: 7, method: "ping" }], tools);
  assert.equal(r.length, 1);
});

test("sameSecret", () => {
  assert.ok(sameSecret("abc", "abc"));
  assert.ok(!sameSecret("abc", "abd"));
  assert.ok(!sameSecret("", ""));
});

test("jobs from alert emails become scored jobs", () => {
  const r = toRaw({ title: "Data Officer", company: "Wirral Council", location: "Wallasey", url: "https://x.y/1", closes: "2026-12-20", from: "LGJobs alert" })!;
  assert.equal(r.id, "alert:wirral-council|data-officer|wallasey");
  assert.equal(r.source, "alert");
  assert.match(r.description, /LGJobs alert/);
  assert.equal(toRaw({ title: "x" }), null);
  const e = parseEnvelope('=== UPDATES ===\n{"add_jobs":[{"title":"A","company":"B"}]}');
  assert.equal(e.add_jobs.length, 1);
});
