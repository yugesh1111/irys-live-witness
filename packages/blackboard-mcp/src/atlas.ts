/**
 * Latent Atlas as the source provider: https://github.com/dl1683/Latent-Space-Reasoning
 *
 * Atlas owns the folder: it notices changes (atlas_changes) and serves verified text (atlas_map, atlas_open).
 * Live Witness asks it what changed since each fact was last checked, reads only those files, and works out
 * what the change reaches. This file is the whole join: it uses Atlas's public MCP tools and nothing else.
 *
 * Plain text is read where it lies, as Atlas's own instructions say; Word and PDF text comes from atlas_open.
 */
import { access } from "fs/promises";
import { join, basename } from "path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { PROJECT_DIR } from "./store.js";
import { disk, type SourceProvider } from "./sources.js";

type Reply = Record<string, any>;

/** Text that only Atlas can take out of the file. */
const CONTAINER = /\.(?:docx|pdf)$/i;
/** Errors that mean "the index moved while you asked". Anything else is final. */
const TRANSIENT = new Set(["index_not_ready", "stale_generation", "stale_cursor", "stale_source", "invalid_pointer", "refresh_incomplete", "source_unavailable"]);
const PATIENCE_MS = 8000;
const MAX_STEPS = 5000;

class AtlasError extends Error {
  constructor(readonly reason: string, hint?: string) { super(`Atlas: ${reason}${hint ? ` (${hint})` : ""}`); }
}
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

/**
 * A PDF breaks a sentence wherever the line is full. Join those breaks, so that "at least" and
 * "60 days' notice" are one line again, and leave headings and numbered clauses on their own.
 */
export function unwrap(page: string): string {
  const out: string[] = [];
  for (const line of page.split(/\r?\n/).map(l => l.trim()).filter(Boolean)) {
    const prev = out[out.length - 1];
    const clause = /^(?:\d+(?:\.\d+)+\s|\d+[.)]\s|\([a-z\d]{1,4}\)\s)/i.test(line);
    const open = prev !== undefined && !/[.;:!?]["'”’)]*$/.test(prev);
    if (open && !clause && (/^[a-z\d]/.test(line) || prev.length >= 40)) out[out.length - 1] = `${prev} ${line}`;
    else out.push(line);
  }
  return out.join("\n");
}

export function atlasSources(command = process.env.BLACKBOARD_ATLAS_COMMAND || "atlas"): SourceProvider & { close(): Promise<void> } {
  let link: Promise<Client> | undefined;
  /** Files Atlas has shown it indexes. For any other file, silence says nothing. */
  const covered = new Set<string>();
  /** Text read at a given point in Atlas's history. */
  let texts = new Map<string, Promise<string>>();
  let at = "";

  const connect = () => link ??= (async () => {
    const client = new Client({ name: "blackboard-live-witness", version: "1.7.0" });
    client.onclose = () => { link = undefined; };
    const env = Object.fromEntries(Object.entries(process.env).filter((e): e is [string, string] => e[1] !== undefined));
    await client.connect(new StdioClientTransport({ command, args: ["mcp", PROJECT_DIR], env, stderr: "ignore" }));
    return client;
  })().catch(e => { link = undefined; throw new AtlasError(`could not start \`${command} mcp\``, (e as Error).message); });

  /** One tool call, repeated while Atlas is catching up with the folder. */
  async function ask(tool: string, args: Reply, patient = true): Promise<Reply> {
    const until = Date.now() + PATIENCE_MS;
    for (;;) {
      const r = await (await connect()).callTool({ name: tool, arguments: args });
      const text = (r.content as Array<{ type: string; text?: string }>).map(c => c.text ?? "").join("");
      let reply: Reply;
      try { reply = JSON.parse(text); } catch { throw new AtlasError("unreadable reply", text.slice(0, 120)); }
      if (!r.isError && !reply.error) return reply;
      const error = new AtlasError(String(reply.error ?? "error"), reply.reason ?? reply.hint);
      if (!patient || !TRANSIENT.has(error.reason) || Date.now() > until) throw error;
      await wait(100);
    }
  }

  function moveTo(mark: string) {
    if (mark !== at) { at = mark; texts = new Map(); }
    return mark;
  }

  /** A pointer into the file, if Atlas indexes it. Never built by hand: pointers are Atlas's to give. */
  async function pointerInto(path: string): Promise<string | undefined> {
    for (const query of [basename(path), path.replace(/[\/._-]+/g, " ")]) {
      const reply = await ask("atlas_map", { query, k: 20 });
      const hit = (reply.hits ?? []).find((h: Reply) => h.source_id === path);
      if (hit) { covered.add(path); return hit.spans?.[0]?.ptr_id; }
    }
    return undefined;
  }

  async function covers(path: string): Promise<boolean> {
    return covered.has(path) || (await pointerInto(path)) !== undefined;
  }

  /** The whole document through atlas_open: back to its first passage, then forward to its last. */
  async function openAll(path: string): Promise<string> {
    const pointer = await pointerInto(path);
    if (!pointer) throw new AtlasError(`${path} is not in its index`);
    const pdf = /\.pdf$/i.test(path);
    const parts: string[] = [];
    let ptr: string = pointer;
    // Asking for one character of a passage makes Atlas name the passages around it.
    for (let i = 0; i < MAX_STEPS; i++) {
      const r = await ask("atlas_open", { ptr_id: ptr, max_chars: 1, scope: "unit" }, false);
      const before = pdf ? r.page_nav?.previous_page_ptr_id : r.continuation?.previous_ptr_id;
      if (!before) break;
      ptr = before;
    }
    for (let next: string | null | undefined = ptr, i = 0; next && i < MAX_STEPS; i++) {
      const r: Reply = await ask("atlas_open", { ptr_id: next, max_chars: 16000, ...(pdf ? { max_pages: 5 } : {}) }, false);
      if (r.source_id !== path || r.verified !== true) throw new AtlasError(`could not verify ${path}`);
      if (r.truncated) throw new AtlasError(`${path} has a passage too long to open whole`);
      const more: Reply[] = (pdf ? r.following_pages : r.following_paragraphs) ?? [];
      parts.push(r.text, ...more.map(m => m.text));
      next = pdf ? (more.length ? more[more.length - 1].page_nav : r.page_nav)?.next_page_ptr_id : r.para_nav?.next_ptr_id;
    }
    return pdf ? parts.map(unwrap).join("\n") : parts.join("\n");
  }

  async function readContainer(path: string): Promise<string> {
    const until = Date.now() + PATIENCE_MS;
    for (;;) {
      try { return await openAll(path); } catch (e) {
        // The file was saved while it was being read: start again from the new version.
        if (!(e instanceof AtlasError) || !TRANSIENT.has(e.reason) || Date.now() > until) throw e;
        await wait(100);
      }
    }
  }

  /** The current end of Atlas's history, after it has looked at the folder. */
  async function now(): Promise<string> {
    const { to_cursor } = await ask("atlas_changes", { since: "" });
    return moveTo((await ask("atlas_changes", { since: to_cursor })).to_cursor);
  }

  return {
    name: "atlas",
    async read(path) {
      await access(join(PROJECT_DIR, path)); // gone is gone, whatever the index still holds
      if (!CONTAINER.test(path)) return disk.read(path);
      const known = texts.get(path);
      if (known) return known;
      const text = readContainer(path);
      texts.set(path, text);
      text.catch(() => texts.delete(path));
      return text;
    },
    async mark(path) {
      try {
        const mark = await now();
        return (await covers(path)) ? mark : undefined;
      } catch { return undefined; }
    },
    async changesSince(mark, paths) {
      try {
        const r = await ask("atlas_changes", { since: mark, paths });
        const to = moveTo(r.to_cursor);
        const s = r.summary;
        if (r.history_status !== "ok" || !s || s.omitted || ![s.added, s.modified, s.removed].every(Array.isArray)) return { mark: to };
        const changed = new Set<string>([...s.added, ...s.modified.map((m: Reply) => m.source_id), ...s.removed]);
        for (const p of paths) if (!changed.has(p) && !(await covers(p))) return { mark: to };
        return { mark: to, changed };
      } catch { return {}; }
    },
    async close() { const c = await link?.catch(() => undefined); await c?.close(); },
  };
}
