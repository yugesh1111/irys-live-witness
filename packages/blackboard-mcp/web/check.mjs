// node web/check.mjs : runs the browser bundle on the four contracts, as examples/contract_deadlines/run.mjs does.
import { newBoard, addEntries, openBoard, saveFile } from "./site/engine.js";
import { CASES } from "./site/cases.js"; import { TEXTS } from "./site/contracts.js";
export async function setup(k) {
  const c = CASES[k], t = TEXTS[k]; saveFile(t.file, t.signed);
  const bb = newBoard(c.title);
  const facts = (await addEntries(bb, c.facts.map(([label, content, name, is, expect]) => ({ type: "observation", label, content, confidence: .95, value: { name, is }, witness: { kind: "file", target: t.file, expect } })))).entries;
  const rule = (await addEntries(bb, [{ type: "calculation", label: "Last day", content: "", confidence: .9, rule: { name: "last_day", expr: c.expr, says: c.says } }])).entries[0];
  const rem = (await addEntries(bb, [{ type: "strategy", label: "Reminder", content: c.advice, confidence: .8, derived_from: [rule.id] }])).entries[0];
  return { bb, facts, rule, rem, file: t.file };
}
let ok = true;
for (const k of Object.keys(CASES)) for (const v of ["amended", "unrelated"]) {
  const s = await setup(k), before = s.rule.content;
  saveFile(s.file, TEXTS[k][v]); const rep = await openBoard(s.bb);
  const good = v === "amended" ? before.includes(CASES[k].want[0]) && s.rule.content.includes(CASES[k].want[1]) && s.rem.status === "at_risk"
                               : s.rule.content === before && s.rule.status === "active" && s.rem.status === "active";
  ok &&= good; console.log(good ? "OK  " : "FAIL", k, v, "|", before, "->", s.rule.content, "| reminder", s.rem.status, "| revised", rep.revised.map(r => `${r.name} ${r.from}->${r.to}`).join(","));
}
process.exit(ok ? 0 : 1);
