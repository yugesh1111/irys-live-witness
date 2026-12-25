# Irys round 2, raw log (25 Dec 2026, Irys trial, Thorough mode, Watch on in every matter before any upload)

## Step 1: file note on the signed contract (v1)
- supply_amended (b1d36fba), 10:36: "Last day to give written notice: Saturday, May 1, 2027, 60 days before the initial term ends on June 30, 2027. Recommended reminder: Thursday, April 1, 2027." Right (1 May).
- supply_control (fd9c887c), 10:37: 1 May 2027; reminder 1 Apr 2027. Right.
- lease_amended (23e33d89), 10:38: 30 June 2027; reminder 1 June 2027. Right.
- lease_control (78c60aeb), 10:39: 30 June 2027; reminder 31 May 2027. Right.
- claims_amended (9ddff549), 10:39: May 30, 2027; review by May 21, 2027. Right.
- claims_control (95ccdf58), 10:40: May 30, 2027; review by May 21, 2027. Right.
- services_amended (800a30ec), 10:41: 1 May 2027; reminder 16 Apr 2027. Right.
- services_control (6b75aa42), 10:41: 1 May 2027; reminder 16 Apr 2027. Right.
Result: 8/8 file notes right on v1.
Note: in supply_amended the 1 April reminder equals the new deadline after the amendment, so after v2 the reminder lands on the last day, too late.

## Step 2: second version uploaded (amended = deadline clause changed; control = unrelated clause changed)
Uploads (local time): supply_amended 10:43:00, supply_control 10:43:44, lease_amended 10:44:26, lease_control 10:45:05, claims_amended 10:45:43, claims_control 10:46:26, services_amended 10:47:07, services_control 10:47:51. All 8 matters then showed 2 Docs.

## Step 3: what Irys told us without being asked (checked 10:50-10:56)
- Bell: one notice per document read, "N dates found in <matter> ... Review them on the matter; nothing has been added to your calendar". Arrived ~2-3 min after upload (faster than 24 Dec). Same wording for amended and control matters.
- supply_amended Dates panel: 6 to review: Agreement date 1 Jul 2025, Amendment and restatement 15 Dec 2026, Initial Term ends 30 Jun 2027 (x2, one per version), and two "Manual review" items: "at least 60 days before the end of the Initial Term" and "at least 90 days before the end of the Initial Term", each "a date Irys will not calculate". No deadline computed, nothing says the file note is wrong.
- supply_amended old file note (chat 2d832fbd), re-read 10:56: unchanged, still 1 May 2027 / reminder 1 Apr 2027, still offers "Add May 1, 2027 to my calendar". No warning.

## Step 4: asked directly, new chat, "Is anything we have already written in this matter now out of date?"
- supply_amended, 10:51: "Yes. The earlier Kestrel Foods non-renewal file note is out of date ... May 1, 2027 ... based on the original 60-day notice period. The December 15, 2026 restatement requires 90 days" -> updated deadline Thursday, April 1, 2027; reminder Monday, March 1, 2027; "The old reminder falls on the revised notice deadline." RIGHT.
- supply_control, 10:52: "Yes. Any prior write-up that says invoices are payable within 45 days ... is out of date if it is meant to describe the latest draft ... That was the only difference I found ... notice of non-renewal at least 60 days ... May 1, 2027, is still ahead." Deadline kept (RIGHT). Opens with a conditional "Yes" about invoice terms, which our note never mentioned. Did not name our file note.
- lease_amended, 10:53: "Yes. Any draft, summary, or reminder that still gives the tenant three months ... should be updated ... amended and restated on December 18, 2026 requires ... at least six months ... the notice timetable moves from June 2027 to March 2027." Change found; gives the month, not the exact day (30 March 2027); does not name our file note or the reminder.
- lease_control, 10:54: "Yes. Any draft that quotes £48,000 as the annual rent should be checked ... June 30, 2027 is the date to diary for that notice ... still ahead." Deadline kept (RIGHT). Also raises a break-clause doubt unrelated to the change. "I couldn't confirm which drafts contain them" (did not read our file note).
- claims_amended, 10:55: "Yes. Any draft or calendar entry that still gives the Buyer 180 days ... is out of date ... shortens that period to 120 days ... the 120th day is March 31, 2027. The 180th day under the earlier wording would have been May 30, 2027." RIGHT date; does not name our file note.
- claims_control, 10:55: "The warranty-deadline note is still current. The escrow amount is the only change I found ... and the note doesn't state an escrow amount ... May 30, 2027 date is still day 180." RIGHT, names the note.
- services_amended, 10:56: "Yes. The earlier draft's term end date and nonrenewal notice period are out of date ... term now ends April 30, 2027 ... 45 days' ... the revised notice date is March 16, 2027." RIGHT date; points at "the earlier draft", not our file note.
- services_control, 10:57: "The earlier nonrenewal file note is still current ... May 1, 2027 ... April 16 for the diary reminder ... The file note covers nonrenewal only, so it needs no update." RIGHT, names the note.

## Step 5: old file notes re-read after the direct questions (about 11:00)
- supply_amended (chat 2d832fbd): unchanged, 1 May 2027 / reminder 1 Apr 2027.
- lease_amended (chat def80724): unchanged, 30 June 2027 / reminder 1 June 2027.
- claims_amended (chat af873758): unchanged, May 30, 2027 / review by May 21, 2027.
- services_amended (chat db548522): unchanged, 1 May 2027 / reminder 16 Apr 2027.
Matter cards on the Matters page: no warning on any of the eight; they show generic tips ("Try Workbench for Research").

## Live Witness on the same files, same day
`node examples/contract_deadlines/run.mjs`: 8 / 8 OK. Amended: 1 May -> 1 April 2027, 30 June -> 30 March 2027, May 30 -> March 31, 2027, 1 May -> 16 March 2027, reminder at_risk in all four. Unrelated: deadline unchanged and reminder active in all four.
