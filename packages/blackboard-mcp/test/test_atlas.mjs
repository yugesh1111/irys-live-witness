// Live Witness on Latent Atlas: the real `atlas` command, the real server, a throwaway folder.
//   BLACKBOARD_ATLAS_COMMAND=/path/to/atlas node test/test_atlas.mjs      (default: atlas on PATH)
import { spawn, spawnSync } from "child_process";
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, readFileSync, rmSync, realpathSync } from "fs";
import { tmpdir } from "os";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
const HERE = dirname(fileURLToPath(import.meta.url)), ATLAS = process.env.BLACKBOARD_ATLAS_COMMAND || "atlas";
if (spawnSync(ATLAS, ["--help"]).error) { console.log(`SKIPPED: \`${ATLAS}\` is not installed. See "Running on Latent Atlas" in the README.`); process.exit(0); }
let pass = 0, fail = 0;
const check = (label, ok, extra) => { console.log(`  ${ok ? "PASS" : "FAIL"}: ${label}${ok || extra === undefined ? "" : "  → " + JSON.stringify(extra).slice(0, 600)}`); ok ? pass++ : fail++; };
const open = async (dir, env = {}) => {
  const proc = spawn(process.execPath, [join(HERE, "../dist/index.js")], { stdio: ["pipe", "pipe", "inherit"], env: { ...process.env, BLACKBOARD_MCP_OUTPUT: "json", CLAUDE_PROJECT_DIR: dir, BLACKBOARD_SOURCES: "atlas", ...env } });
  let buf = "", n = 0; const waiting = new Map();
  proc.stdout.on("data", d => { buf += d; for (let i; (i = buf.indexOf("\n")) >= 0; buf = buf.slice(i + 1)) { const m = JSON.parse(buf.slice(0, i)); waiting.get(m.id)?.(m); } });
  const req = (method, params) => new Promise((ok, no) => { const id = ++n; setTimeout(() => no(new Error("timeout " + method)), 40000).unref(); waiting.set(id, ok); proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n"); });
  await req("initialize", { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "t", version: "1" } });
  proc.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
  return { call: async (name, args) => { const r = await req("tools/call", { name, arguments: args }); const t = r.result?.content?.[0]?.text; try { return JSON.parse(t); } catch { return { error: t ?? r.error }; } }, close: () => proc.kill() };
};
/** A one-page PDF with these lines, breaks and all. */
const pdf = lines => {
  const text = `BT /F1 11 Tf 72 720 Td 14 TL ${lines.map(l => `(${l.replace(/[()\\]/g, "\\$&")}) Tj T*`).join(" ")} ET`;
  const objs = ["<</Type/Catalog/Pages 2 0 R>>", "<</Type/Pages/Kids[3 0 R]/Count 1>>", "<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>", `<</Length ${text.length}>>stream\n${text}\nendstream`, "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>"];
  let out = "%PDF-1.4\n"; const at = objs.map((o, i) => { const p = out.length; out += `${i + 1} 0 obj${o}endobj\n`; return p; });
  const x = out.length;
  return `${out}xref\n0 6\n0000000000 65535 f \n${at.map(p => String(p).padStart(10, "0") + " 00000 n \n").join("")}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
};
const lease = notice => pdf(["LEASE OF 14 QUAY STREET", "2. Term", "The Term ends on 30 September 2027.", "3. Break", "The Tenant must give the Landlord written notice of at least", `${notice} days before the end of the Term.`]);
const by = (st, id) => st.entries.find(e => e.id === id);

const dir = realpathSync(mkdtempSync(join(tmpdir(), "lw-atlas-")));
const CASES = join(HERE, "../examples/contract_deadlines/supply"), DOC = "Kestrel-Morrow Supply Agreement.docx";
const fact = (label, content, name, is, target, expect) => ({ label, content, confidence: 0.95, value: { name, is }, witness: { kind: "file", target, expect } });
try {
  copyFileSync(join(CASES, "signed", DOC), join(dir, DOC));
  writeFileSync(join(dir, "lease.pdf"), lease(60));
  writeFileSync(join(dir, "shop.json"), '{ "free_shipping_min": 50 }\n');
  writeFileSync(join(dir, ".env"), "RETRY_LIMIT=5\n");
  let s = await open(dir);
  const { blackboard_id: bb } = await s.call("bb_create", { task: "deadlines" });
  console.log("1. Facts attach through Atlas");
  const doc = await s.call("bb_add_document", { blackboard_id: bb, path: DOC });
  check("a Word file comes whole from atlas_open, first paragraph to last", /^Supply Agreement/i.test(doc.text ?? "") && /4\.2 .*60 days/.test(doc.text) && /laws of India|governed by/i.test(doc.text), doc);
  const a = await s.call("bb_add_entries", { blackboard_id: bb, entries: [
    fact("Term end", "The Initial Term ends on 30 June 2027.", "term_end", "30 June 2027", DOC, "30 June 2027"),
    fact("Notice", "Notice of non-renewal is due at least 60 days before the end of the Initial Term.", "notice", 60, DOC, "at least 60 days before the end of the Initial Term"),
    fact("Lease end", "The lease ends on 30 September 2027.", "lease_end", "30 September 2027", "lease.pdf", "The Term ends on 30 September 2027"),
    fact("Lease notice", "The Tenant must give at least 60 days notice before the end of the Term.", "lease_notice", 60, "lease.pdf", "at least 60 days before the end of the Term"),
    fact("Free shipping", "Orders ship free from $50.", "ship_min", 50, "shop.json", '"free_shipping_min": 50'),
    fact("Retries", "The retry limit is 5.", "retries", 5, ".env", "RETRY_LIMIT=5"),
  ] });
  const id = (a.created_entries ?? []).map(e => e.id);
  check("every fact got its witness, the PDF ones across a line break", id.length === 6 && !a.live_witness.witness_errors.length && !a.live_witness.value_errors, a.live_witness ?? a);
  const marks = JSON.parse(readFileSync(join(dir, ".blackboard", bb, "state.json"), "utf-8")).entries.map(e => !!e.witness?.mark);
  check("files Atlas indexes carry its cursor; .env, which it skips, does not", marks.slice(0, 5).every(Boolean) && marks[5] === false, marks);
  const r = await s.call("bb_add_entries", { blackboard_id: bb, entries: [
    { type: "calculation", label: "Last day", content: "", confidence: 0.9, rule: { name: "last_day", expr: "term_end - notice", says: "Give notice by {result}." } },
    { type: "calculation", label: "Lease last day", content: "", confidence: 0.9, rule: { name: "lease_last", expr: "lease_end - lease_notice", says: "Tell the landlord by {result}." } },
  ] });
  const [d1, d2] = r.created_entries.map(e => e.id);
  const rem = (await s.call("bb_add_entries", { blackboard_id: bb, entries: [{ type: "strategy", label: "Reminder", content: "Remind Kestrel in the last week of April.", confidence: 0.8, derived_from: [d1] }] })).created_entries[0].id;
  s.close();

  console.log("2. Nothing changed: Atlas says so, and nothing is read");
  s = await open(dir);
  let v = await s.call("bb_verify", { blackboard_id: bb, scope: "all" });
  check("five facts vouched for by Atlas, .env read and compared", v.sources?.unchanged === 5 && v.sources?.read === 1 && v.holds.length === 6, v);

  console.log("3. The Word contract is amended between sessions");
  s.close();
  copyFileSync(join(CASES, "amended", DOC), join(dir, DOC));
  s = await open(dir);
  let st = await s.call("bb_get_state", { blackboard_id: bb });
  check("the deadline moved from 1 May to 1 April 2027", by(st, d1)?.content === "Give notice by 1 April 2027.", by(st, d1));
  check("the reminder resting on it is held for review", by(st, rem)?.status === "at_risk", by(st, rem));
  check("the lease deadline, in another file, is untouched", by(st, d2)?.content === "Tell the landlord by 1 August 2027." && by(st, d2)?.status === "active", by(st, d2));

  console.log("4. The PDF lease is replaced");
  writeFileSync(join(dir, "lease.pdf"), lease(90));
  st = await s.call("bb_get_state", { blackboard_id: bb });
  check("the lease deadline moved to 2 July 2027", by(st, d2)?.content === "Tell the landlord by 2 July 2027.", by(st, d2));

  console.log("5. What Atlas can't see is never called unchanged");
  writeFileSync(join(dir, ".env"), "RETRY_LIMIT=8\n");
  st = await s.call("bb_get_state", { blackboard_id: bb });
  check("a change in .env is still caught, by reading it", by(st, id[5])?.value?.is === 8, by(st, id[5]));
  s.close();
  spawnSync(ATLAS, ["stop", dir]); rmSync(join(dir, ".atlas"), { recursive: true, force: true });
  writeFileSync(join(dir, "shop.json"), '{ "free_shipping_min": 40 }\n');
  s = await open(dir);
  st = await s.call("bb_get_state", { blackboard_id: bb });
  check("the index was deleted and rebuilt, so its history is gone: files are compared, and the change is caught", by(st, id[4])?.value?.is === 40, by(st, id[4]));
  v = await s.call("bb_verify", { blackboard_id: bb, scope: "all" });
  check("and the facts carry on from the new history", v.sources?.unchanged === 5, v.sources);
  rmSync(join(dir, "lease.pdf"));
  st = await s.call("bb_get_state", { blackboard_id: bb });
  check("a deleted file makes its facts stale", by(st, id[2])?.status === "stale" && by(st, id[3])?.status === "stale", by(st, id[2]));
  s.close();

  console.log("6. Atlas is not there");
  writeFileSync(join(dir, "shop.json"), '{ "free_shipping_min": 45 }\n');
  s = await open(dir, { BLACKBOARD_ATLAS_COMMAND: join(dir, "no-such-atlas") });
  v = await s.call("bb_verify", { blackboard_id: bb, scope: "all" });
  st = await s.call("bb_get_state", { blackboard_id: bb });
  check("Word facts are reported as unchecked, not as holding or broken", v.unreachable?.some(u => u.entry === id[1]) && by(st, id[1])?.status === "active" && by(st, id[1])?.witness.state === "unreachable", v.unreachable);
  check("plain files are still read and compared", by(st, id[4])?.value?.is === 45, by(st, id[4]));
  s.close();
} finally {
  spawnSync(ATLAS, ["stop", dir]);
  rmSync(dir, { recursive: true, force: true });
}
console.log(`\n=== Atlas: ${pass} passed, ${fail} failed ===`);
process.exit(fail ? 1 : 0);
