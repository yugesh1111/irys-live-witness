// The four made-up contracts from examples/contract_deadlines, and the facts an agent records from each.
export const CASES = {
 supply:{title:"Supply agreement",client:"Kestrel",want:["1 May 2027","1 April 2027"],
  facts:[["Term end","The Initial Term ends on 30 June 2027.","term_end","30 June 2027","30 June 2027"],["Notice period","Notice of non-renewal is due at least 60 days before the end of the Initial Term.","notice",60,"at least 60 days before the end of the Initial Term"]],
  expr:"term_end - notice",says:"The last day Kestrel can give notice of non-renewal is {result}.",advice:"Remind Kestrel in the last week of April.",
  plain:"Kestrel must give notice of non-renewal by 1 May 2027. Remind them in the last week of April."},
 lease:{title:"Lease",client:"Tidewater",want:["30 June 2027","30 March 2027"],
  facts:[["Term end","The Term ends on 30 September 2027.","term_end","30 September 2027","The Term ends on 30 September 2027"],["Notice period","The Tenant must give notice at least three months before the end of the Term.","notice",3,"at least three months before the end of the Term"]],
  expr:"add_months(term_end, -notice)",says:"The last day Tidewater can give notice is {result}.",advice:"Remind Tidewater in mid June.",
  plain:"Tidewater must give notice by 30 June 2027. Remind them in mid June."},
 claims:{title:"Share purchase agreement",client:"Orrin",want:["May 30, 2027","March 31, 2027"],
  facts:[["Closing","Closing took place on December 1, 2026.","closing","December 1, 2026","Closing took place on December 1, 2026"],["Claims window","Warranty claims need written notice within 180 days after Closing.","window",180,"within one hundred and eighty (180) days after Closing"]],
  expr:"closing + window",says:"The last day Orrin can bring a warranty claim is {result}.",advice:"Finish the warranty review by mid May.",
  plain:"Orrin's last day to bring a warranty claim is May 30, 2027. Finish the review by mid May."},
 services:{title:"Managed services agreement",client:"Calder",want:["1 May 2027","16 March 2027"],
  facts:[["Term end","The Term ends on 31 May 2027.","term_end","31 May 2027","The Term ends on 31 May 2027"],["Notice period","Either party can stop renewal with 30 days' written notice.","notice",30,"gives 30 days' written notice"]],
  expr:"term_end - notice",says:"The last day Calder can give notice is {result}.",advice:"Remind Calder in mid April.",
  plain:"Calder must give notice by 1 May 2027. Remind them in mid April."}};
