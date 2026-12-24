import { newBoard, addEntries, openBoard, saveFile, readFile } from "./engine.js";
import { CASES } from "./cases.js";
import { TEXTS } from "./contracts.js";

const $ = id => document.getElementById(id);
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const show = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? `${+v.slice(8)} ${MONTHS[+v.slice(5, 7) - 1]} ${v.slice(0, 4)}` : String(v);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const docx = s => String(s).replace(/\.txt\b/g, ".docx");
const time = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

let key = "supply", m = null, busy = false;

/** What the agent did when it first read the contract: the same calls as examples/contract_deadlines/run.mjs. */
async function setup(k) {
  key = k; const c = CASES[k], t = TEXTS[k];
  saveFile(t.file, t.signed);
  const bb = newBoard(c.title);
  const facts = (await addEntries(bb, c.facts.map(([label, content, name, is, expect]) =>
    ({ type: "observation", label, content, confidence: .95, value: { name, is }, witness: { kind: "file", target: t.file, expect } })))).entries;
  const rule = (await addEntries(bb, [{ type: "calculation", label: "Last day", content: "", confidence: .9, rule: { name: "last_day", expr: c.expr, says: c.says } }])).entries[0];
  const rem = (await addEntries(bb, [{ type: "strategy", label: "Reminder", content: c.advice, confidence: .8, derived_from: [rule.id] }])).entries[0];
  m = { bb, facts, rule, rem, file: t.file, seen: new Map() };
  $("contract").value = t.signed; $("fname").textContent = t.file.replace(/\.txt$/, ".docx");
  $("plainNote").textContent = c.plain; $("opened").textContent = "saved when the contract was read";
  $("log").hidden = true; $("saved").textContent = "";
  for (const b of document.querySelectorAll(".tab")) b.setAttribute("aria-selected", String(b.dataset.k === k));
  diff(); render(new Set());
}

function chip(e) {
  if (e.status === "stale") return '<span class="chip bad">No longer in the contract</span>';
  if (e.status === "at_risk") return '<span class="chip warn">Held for review</span>';
  if (e.status === "active" && m.changed?.has(e.id)) return '<span class="chip rev">Revised just now</span>';
  return '<span class="chip ok">Holds</span>';
}

function render(flash) {
  const rows = [];
  for (const e of [...m.facts, m.rule, m.rem]) {
    const kind = e === m.rule ? "Deadline, worked out" : e === m.rem ? "Reminder" : `Fact · ${e.label}`;
    let meta = "";
    if (e.value?.line) meta = `<p class="meta">Watching the clause: <q>${esc(e.value.line.length > 150 ? e.value.line.slice(0, 150) + "…" : e.value.line)}</q></p>`;
    if (e === m.rule) meta = `<p class="meta">Rule: <code>${esc(e.rule.expr.replace(/ - /g, " − "))}</code>, re-run when its inputs change</p>`;
    if (e === m.rem) meta = `<p class="meta">Rests on the deadline above</p>`;
    const r = e.revisions?.at(-1);
    const was = r ? `<p class="was">Was: <s>${esc(r.content_before)}</s> (${esc(show(r.from))} → ${esc(show(r.to))})</p>` : "";
    const why = e.status === "at_risk" && e.risk ? `<p class="why">Why: ${esc(docx(e.risk.reason))}. A person should confirm it before it is used.</p>` : e.status === "stale" && e.witness?.detail ? `<p class="why">${esc(docx(e.witness.detail))}</p>` : "";
    rows.push(`<li class="entry${flash.has(e.id) ? " flash" : ""}"><div class="row"><span class="kind">${esc(kind)}</span>${chip(e)}</div><p class="text">${esc(e.content)}</p>${meta}${was}${why}</li>`);
  }
  $("entries").innerHTML = rows.join("");
}

function diff() {
  const a = TEXTS[key].signed.split("\n").map(s => s.trim()).filter(Boolean), b = $("contract").value.split("\n").map(s => s.trim()).filter(Boolean);
  const gone = a.filter(x => !b.includes(x)), added = b.filter(x => !a.includes(x));
  const el = $("changes");
  el.hidden = !gone.length && !added.length;
  el.innerHTML = el.hidden ? "" : `<h3>Changed from the signed version</h3>` + gone.map(x => `<div><del>${esc(x)}</del></div>`).join("") + added.map(x => `<div><ins>${esc(x)}</ins></div>`).join("");
}

async function reopen() {
  if (busy) return; busy = true;
  try {
    saveFile(m.file, $("contract").value);
    $("saved").textContent = `Saved ${time()}. Opening the file again…`;
    const label = id => { const e = m.bb.entries.find(x => x.id === id); return e === m.rule ? "the deadline" : e === m.rem ? "the reminder" : (e?.label ?? id).toLowerCase(); };
    const rep = await openBoard(m.bb);
    m.changed = new Set(rep.revised.flatMap(r => [r.entry, ...r.recomputed.map(x => x.entry)]));
    const items = [`Re-read ${esc(m.file.replace(/\.txt$/, ".docx"))} and checked ${rep.checked} saved fact${rep.checked === 1 ? "" : "s"} against it.`];
    for (const r of rep.revised) {
      items.push(`The clause behind <b>${esc(label(r.entry))}</b> now says <b>${esc(show(r.to))}</b> instead of ${esc(show(r.from))}, so the fact was revised in place.`);
      for (const x of r.recomputed) items.push(`The rule ran again: <b>${esc(show(x.from))}</b> became <b>${esc(show(x.to))}</b>.`);
    }
    for (const b of rep.broken) items.push(`The <b>${esc(label(b.entry))}</b> fact is no longer supported by the contract: ${esc(docx(b.detail))}`);
    for (const r of rep.restored) items.push(`The <b>${esc(label(r.entry))}</b> fact matches the contract again.`);
    const held = m.bb.entries.filter(e => e.status === "at_risk").map(e => label(e.id));
    if (held.length) items.push(`Held for a person to review: ${held.map(esc).join(" and ")}. ${held.length > 1 ? "They rest" : "It rests"} on something that changed.`);
    const open = m.bb.signals.filter(s => s.status === "open").length;
    if (open) items.push(`${open} re-check note${open === 1 ? " is" : "s are"} open on the file until someone confirms or retracts the work.`);
    if (!rep.revised.length && !rep.broken.length && !rep.restored.length) items.push(held.length ? "Nothing new changed since the last time it was opened." : "Every saved fact still matches the contract. Nothing was disturbed.");
    $("logItems").innerHTML = items.map(x => `<li>${x}</li>`).join("");
    $("log").hidden = false;
    $("opened").textContent = `opened again at ${time()}`;
    $("saved").textContent = `Saved ${time()}.`;
    render(m.changed);
  } finally { busy = false; }
}

$("tabs").innerHTML = Object.entries(CASES).map(([k, c]) => `<button class="tab" role="tab" data-k="${k}" aria-selected="false">${esc(c.title)}</button>`).join("");
$("tabs").addEventListener("click", e => { const b = e.target.closest(".tab"); if (b) setup(b.dataset.k); });
for (const b of document.querySelectorAll("[data-preset]")) b.addEventListener("click", () => { $("contract").value = TEXTS[key][b.dataset.preset]; diff(); });
$("contract").addEventListener("input", diff);
$("reopen").addEventListener("click", reopen);
setup("supply");
window.__demo = { get m() { return m; }, readFile };
