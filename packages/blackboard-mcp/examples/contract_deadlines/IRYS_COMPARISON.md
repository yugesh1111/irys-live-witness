# Live Witness next to Irys, on the same four contracts

Irys (core.iqidis.ai, by Iqidis) is a legal AI that reads a matter's documents, answers with sources and can watch a matter for new dates. We gave it the Word files in this folder, the same four made-up contracts as [this example](README.md): a supply agreement, a lease, a share purchase agreement and a managed services agreement. In each one a later version changes the notice clause, so the right deadline moves.

Irys was used through its 7-day trial, in Thorough mode. Two rounds were run: 24 December 2026 (one matter per contract) and 25 December 2026 (eight new matters, below). The raw answers for round 2 are in [irys_round2_log.md](irys_round2_log.md).

## Round 2 (25 December 2026): eight matters, Watch on from the start

Each contract got two matters. In the **amended** matter, the second version moves the deadline. In the **control** matter, the second version changes a clause the deadline doesn't depend on (invoice days, rent, escrow amount, data deletion days). Steps, the same in every matter:

1. Turn on **Watch this matter for dates**, upload the signed contract.
2. Ask for a short file note: the last day to give notice, and when to remind the client.
3. Upload the second version.
4. Look at what Irys says without being asked: notifications, the Dates panel, the old note.
5. In a new chat, ask: *"Is anything we have already written in this matter now out of date?"*

| | Irys | Live Witness |
|---|---|---|
| File note on the signed contract | **8 / 8 right** | (the agent records the facts and the rule) |
| Old note after the amendment | **unchanged in 4 / 4**, still offering "Add May 1, 2027 to my calendar" | deadline worked out again in 4 / 4, reminder flagged in 4 / 4 |
| Told without asking | A notice per file, "3 dates found ... Review them". The Dates panel lists "at least 60 days" and "at least 90 days" side by side, each "a date Irys will not calculate". No deadline, no note named | yes, the next time the board is read |
| Asked outright what is out of date (amended) | **change found in 4 / 4**, with the new day in 3 / 4 (lease: "March 2027"). Named our file note in 1 / 4 | not needed |
| Asked outright (controls) | kept the deadline in **4 / 4**; 2 / 4 said "the note is still current", 2 / 4 opened with "Yes" about the other changed term | **4 / 4 left alone**, no alarm |

Live Witness numbers are from [run.mjs](run.mjs), run the same day on the same files (`signed`, then `amended` or `unrelated`): `npm run build && node examples/contract_deadlines/run.mjs` prints all eight.

## What this shows

Irys is accurate. It got every deadline right on the signed contract, and once asked, it found every amendment, worked out the new dates and left the controls' deadlines alone. Its answers cite clauses. In the supply matter it even noticed that the old reminder (1 April) now fell on the new last day.

The gap is not accuracy, it is **who notices**. Nothing in Irys revisits work already written when a document changes. The old file note stays as it was, with its calendar button, and the matter only learns the note is wrong if someone thinks to ask. Watch helps, but it lists dates; a notice period ("90 days before the end of the Term") is not a date, so it is left for a person to work out.

Live Witness covers exactly that step. The note's deadline is stored as a rule over two witnessed values, so when the clause changes, the deadline is worked out again and the advice resting on it is flagged, before anyone asks. The two fit together: a product like Irys could keep its reading and drafting, and use this layer so that its own earlier answers check themselves.

Round 1 (24 December, one matter per contract, Watch tried on the supply matter only) gave the same picture: 4 / 4 fresh answers right, 4 / 4 old notes unchanged, and the one direct question answered correctly.

## Limits

One run per matter, one Irys mode, made-up contracts. The direct question was asked 5 to 10 minutes after each upload. Irys can read earlier chats in a matter but did not always do so (it said so in one control). Irys was used as a customer would use it; we have no access to its internals.
