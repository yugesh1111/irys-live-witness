// The Live Witness engine in a browser tab. This file only wires the real modules in ../src together the way
// the MCP server's bb_add_entries and bb_get_state handlers do; the checking itself is the shipped code.
import type { Blackboard, Entry } from "../src/types.js";
import { addEntriesToBb } from "../src/logic.js";
import { makeWitness, watchLiveFiles, watchNamedFiles, linkTypedNumbers, verify, type VerifyReport } from "../src/witness.js";
import { attachValue } from "../src/reactive.js";
import { blackboards } from "../src/store.js";
import { files, writeFile, ROOT } from "./shims/vfs";

export { ROOT };
export const readFile = (rel: string) => files.get(`${ROOT}/${rel}`) ?? "";
export const saveFile = writeFile;

let n = 0;
export function newBoard(task: string): Blackboard {
  const now = new Date().toISOString();
  const bb: Blackboard = { id: `demo${++n}`, task, iteration: 0, entries: [], signals: [], documents: [], metadata: {}, created_at: now, updated_at: now };
  blackboards.set(bb.id, bb);
  return bb;
}

/** What bb_add_entries does with the entries an agent sends. */
export async function addEntries(bb: Blackboard, raw: unknown[]) {
  const { newEntries, witnessSpecs, reactiveErrors } = addEntriesToBb(bb, raw, "agent");
  const witnessErrors: Array<{ id: string; error: string }> = [];
  for (const { entry, spec } of witnessSpecs) {
    const r = await makeWitness(bb, entry, spec);
    if (r.witness) {
      entry.witness = r.witness;
      if (entry.value && !entry.rule && r.content !== undefined) {
        const err = attachValue(entry, r.content);
        if (err) reactiveErrors.push({ id: entry.id, error: `value not tracked: ${err}` });
      }
    } else witnessErrors.push({ id: entry.id, error: r.error! });
  }
  await watchLiveFiles(bb, newEntries);
  for (const entry of newEntries) await watchNamedFiles(entry);
  await linkTypedNumbers(bb, newEntries);
  return { entries: newEntries as Entry[], witnessErrors, reactiveErrors };
}

/** What bb_get_state does when a new session opens the board: re-check what it is about to return. */
export async function openBoard(bb: Blackboard): Promise<VerifyReport> {
  const live = new Set(["active", "disputed", "at_risk", "stale"]);
  return verify(bb, { scope: bb.entries.filter(e => live.has(e.status)).map(e => e.id), maxAgeSeconds: 60 });
}
