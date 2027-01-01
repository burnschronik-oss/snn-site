"use strict";

// New Year's 2027 Giveaway. Dates and entry version live in content/giveaway-new-year-2027.json.
// Export plain text: node scripts/giveaway-new-year-2027.js A|B <output path>
const fs = require("fs");
const path = require("path");
const { NPN, stripHtml } = require("./giveaway-xmas.js");
const C = require("../content/giveaway-new-year-2027.json");

const URL_PAGE = "https://thestonerpost.com/giveaway/";
const EMAIL = "tips@thestonerpost.com";
const ENTRY_SUBJECT = "New Year's 2027 Giveaway Entry";
const MAILTO = "mailto:" + EMAIL + "?subject=" + encodeURIComponent(ENTRY_SUBJECT);
const PRIZE = "a G Pen Dash II dry herb vaporizer in Retro Green, grinders, Royal Queen rolling papers and filter tips, and assorted stickers";
const ELIGIBILITY = "Open only to legal residents of " + C.eligibleStates.join(", ") + " and the District of Columbia who are 21 or older at entry. Void elsewhere and where prohibited.";
const DISCLOSURE = "Grenco Science (G Pen) provided the G Pen Dash II vaporizer and the G Pen grinders in this prize pack at no cost, and has also sent The Stoner Post free products for review. G Pen did not pay for this giveaway, is not a sponsor, and does not review or approve our coverage.";

function day(iso) {
  const d = iso.length === 10 ? new Date(iso + "T12:00:00Z") : new Date(iso);
  return new Intl.DateTimeFormat("en-US", { timeZone: iso.length === 10 ? "UTC" : "America/Los_Angeles", weekday: "long", month: "short", day: "numeric", year: "numeric" }).format(d);
}
function time(iso) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso));
}
const earliest = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", month: "short", day: "numeric", year: "numeric" }).format(new Date(C.dates.start)).replace(".", "");
const START = C.dates.liveAt
  ? day(C.dates.liveAt) + " at " + time(C.dates.liveAt) + " Pacific Time, when this giveaway went live"
  : "the date this page goes live, no earlier than " + earliest + " (and no earlier than " + time(C.dates.start) + " Pacific Time that day)";
const END = day(C.dates.end) + " at " + time(C.dates.end) + " Pacific Time";
const DRAW = day(C.dates.drawBy);
const CLAIM = C.dates.claimDays;

const NEWSLETTER = "https://thestonerpost.kit.com/c23446c882";
const BONUS_SUBJECT = "New Year's 2027 Giveaway Newsletter Bonus";
const BONUS_MAILTO = "mailto:" + EMAIL + "?subject=" + encodeURIComponent(BONUS_SUBJECT);
const FORM = "(a) Complete the entry form at <a href=\"{{PAGE}}\">{{PAGE}}</a> and click the confirmation link in the email Kit sends you. This form is free and open to all eligible residents of the 24 states listed in Section 2 and the District of Columbia. You do not need an X account. Entering adds you to The Stoner Post newsletter, and you may unsubscribe at any time and remain entered. A form entry counts only if it is submitted and confirmed during the Entry Period. Existing subscribers must also submit the form and confirm during the Entry Period; subscriptions from earlier giveaways do not count. By submitting the form you confirm that you are 21 or older and a legal resident of one of the 24 states listed in Section 2 or the District of Columbia.";
const ALT = "(b) All eligible residents of the 24 states listed in Section 2 and the District of Columbia may instead email <a href=\"" + MAILTO + "\">" + EMAIL + "</a> with the subject “" + ENTRY_SUBJECT + "” and your full name, age and state of residence. We must receive your email during the Entry Period. This entry does not subscribe you to the newsletter.";

// Entry method: keep the two versions separate. Only the selected version is published.
const ENTRY_VERSIONS = {
  A: [
    FORM,
    ALT,
    "Limit one (1) base entry per person across all entry methods combined. You may also earn one (1) optional newsletter bonus entry, for a maximum of two (2) entries per person. Every entry has the same chance of winning. Liking, following, reposting or commenting on social media does not earn an entry.",
  ],
  B: [
    FORM,
    ALT,
    // TODO (pending Sean): X entry method §4(c). Legal Review suggests a reply-only X entry because the current method conflicts with our Editorial Policy.
    "(c) To enter on X, during the Entry Period follow @TheStonerPost on X, then like, repost once and comment on the official New Year's 2027 Giveaway post from @TheStonerPost. If you already follow @TheStonerPost, keep following and complete the other steps during the Entry Period. Leave a comment that says “Happy New Year!” You receive only one base entry per person, no matter how many comments you leave. We check entries by hand. Your account and the required actions must be visible to us when we check them before the drawing by " + DRAW + ".",
    "Limit one (1) base entry per person and one (1) base entry per X account, across all entry methods combined. Entering through more than one method does not earn extra entries, and we will count only one base entry from each person. Anyone who uses duplicate or multiple X accounts, or a bot account, to enter will be disqualified. Each entry from X, the site form and email goes into the same random drawing and has the same chance of winning. You may also earn one (1) optional newsletter bonus entry, for a maximum of two (2) entries per person.",
    "If you enter on X, you must follow the <a href=\"https://help.x.com/en/rules-and-policies/x-rules\">X Rules</a> and the <a href=\"https://help.x.com/en/rules-and-policies/x-contest-rules\">Guidelines for Promotions on X</a>. Do not create additional accounts to enter. This giveaway is not sponsored, endorsed or administered by, or associated with, X (Twitter). Entrants release X from any liability arising out of the giveaway.",
  ],
};

const BONUS = [
  "Joining The Stoner Post newsletter is free and optional. If you have one valid base entry, you can earn one (1) additional bonus entry by signing up for the newsletter using the newsletter form at <a href=\"{{PAGE}}#newsletter-bonus\">{{PAGE}}#newsletter-bonus</a> and clicking Kit's confirmation link during the Entry Period. Existing subscribers must also submit that form and confirm during the Entry Period. A confirmed entry through the site giveaway form under (a) also adds you to the newsletter and earns this same bonus entry automatically, so you do not need to sign up a second time.",
  "If you enter by email, you can claim the same bonus entry by adding the words “Yes, add me to The Stoner Post newsletter” to your entry email, or by sending a separate email before the Entry Period ends to <a href=\"" + BONUS_MAILTO + "\">" + EMAIL + "</a> with the subject “" + BONUS_SUBJECT + "”. We will add you to the newsletter through Kit and send you a confirmation link, which you must click during the Entry Period. Email entrants may also use the newsletter signup form on the giveaway page.",
  "Unless we can match the same email address, entrants on X or anyone using a different email address must tell us which base entry to match before the Entry Period ends, by emailing <a href=\"" + BONUS_MAILTO + "\">" + EMAIL + "</a> from the newsletter email address with the subject “" + BONUS_SUBJECT + "” and their X handle or entry email address. Signing up for the newsletter by itself does not create a base entry.",
  "The maximum is two (2) entries per person: one (1) base entry plus one (1) newsletter bonus entry. Unsubscribing after your newsletter signup has been confirmed does not cancel your base entry or your bonus entry."
];

function rules(version = C.entryVersion) {
  if (!ENTRY_VERSIONS[version]) throw new Error("Unknown giveaway entry version: " + version);
  const x = version === "B";
  const result = [
    { h: "Sponsor", p: [
      C.title + " (the “Sweepstakes”) is a random-drawing sweepstakes. It is not a lottery, raffle or contest of skill.",
      "The Sweepstakes is sponsored by BurnsChronik Studios, Temecula, California (“Sponsor”), publisher of The Stoner Post. Sean Burns is the Publisher. The Stoner Post does not sell cannabis. The Sweepstakes is not sponsored, endorsed or administered by, or associated with, X (Twitter), Instagram, Facebook, Meta or Kit, and is not co-sponsored by any licensed cannabis business.",
      "Questions go to <a href=\"mailto:" + EMAIL + "\">" + EMAIL + "</a>.",
    ] },
    { h: "Eligibility", p: [
      ELIGIBILITY,
      "Employees and contractors of Sponsor, and their immediate family and household members, are not eligible.",
    ] },
    { h: "Entry Period", p: [
      "The Entry Period begins on " + START + ".",
      "The Entry Period ends on " + END + ". Entries received before the Entry Period begins or after it ends will not count. We use Pacific Time for every deadline.",
    ] },
    { h: "How to Enter", entry: true, p: ENTRY_VERSIONS[version] },
    { h: "Prize", p: [
      "One (1) winner will receive one (1) prize pack containing " + PRIZE + ".",
      "The G Pen Dash II has an approximate retail value (ARV) of " + C.vaporizerArv + ", based on G Pen's listed price. The other items have a combined ARV of " + C.accessoriesArv + ". The total ARV of the prize pack is " + C.totalArv + ".",
      DISCLOSURE,
      "The prize pack includes no cannabis, THC or other controlled substance.",
      // TODO (pending Sean): §5 shipping. UPS and FedEx prohibit shipping vaporizers; await Sean's decision on G Pen shipping directly or substituting the prize.
      "The Stoner Post ships the prize itself and pays for shipping. The prize is not transferable, and no cash alternative is offered. The winner is solely responsible for any taxes.",
    ] },
    { h: "Drawing and Winner Determination", p: [
      "By " + DRAW + ", Sponsor will select one potential winner and one alternate in a random drawing from all eligible entries received during the Entry Period, using a computerized random number generator. Sponsor will keep the list of eligible entries and the drawing record.",
    ] },
    { h: "Notification, Verification and Shipping", p: [
      "Sponsor will notify the potential winner by " + DRAW + ", at the email address used to enter" + (x ? ", or by direct message on X if the winner entered on X" : "") + ". The potential winner has " + CLAIM + " days from the notice to claim the prize and must provide a government-issued photo ID showing they are 21 or older, proof of residence in an eligible state or the District of Columbia, and a shipping address in an eligible state or the District of Columbia. Sponsor verifies that the winner is 21 or older before shipping, and the prize ships only to the address on the ID. Sponsor views the ID to confirm age and address and does not keep a copy.",
      "If the potential winner does not respond in time, cannot be reached, fails verification or declines, the prize is forfeited and the alternate is notified, with the same process. Sponsor is not responsible for lost, late, filtered or misdirected messages.",
      // TODO (pending Sean): §7 shipping. UPS and FedEx prohibit shipping vaporizers; await Sean's decision on G Pen shipping directly or substituting the prize.
      "The Stoner Post ships the prize within seven (7) days after the winner is verified. The vaporizer ships by UPS or FedEx, not USPS, with adult signature required. The rest of the prize pack also ships by UPS or FedEx with adult signature required. The prize ships only to a verified address in an eligible state or the District of Columbia. Delivery dates depend on the carrier and are not guaranteed.",
      "Sponsor may substitute a prize of equal or greater value if the prize cannot lawfully be delivered to the winner.",
    ] },
    { h: "Odds", p: [
      "Odds of winning depend on the number of eligible entries received. Each person has at most two (2) entries: one (1) base entry and one (1) optional newsletter bonus entry. Every entry has the same chance of winning regardless of entry method.",
    ] },
    { h: "Privacy", p: [
      "Sponsor collects your email address and state through the entry form. For entry by email, Sponsor collects your name, age, state and email address. Entering through the form adds you to The Stoner Post newsletter, which is sent through Kit. Entering by email does not." + (x ? " For entry on X, Sponsor records your X handle and the comment on the giveaway post, checks by hand that you followed @TheStonerPost and liked and reposted the post, and uses this information only to run the Sweepstakes and contact you if you win. Entering on X does not subscribe you to the newsletter." : "") + " For the newsletter bonus, Sponsor collects your email address and any X handle or entry email address you send to match the bonus to your base entry. We use these details to match entries; your newsletter email address is also used to send the newsletter through Kit. See <a href=\"https://thestonerpost.com/privacy/\">thestonerpost.com/privacy</a> and <a href=\"https://kit.com/privacy\" rel=\"noopener\" target=\"_blank\">Kit's privacy policy</a>. Sponsor does not sell entrants' personal information.",
    ] },
    { h: "Winner Privacy", p: [
      "We keep the winner's identity private. Sponsor will publish or share a winner's name, likeness, city, state or social media handle in connection with the Sweepstakes only after verifying that the winner is 21 or older and receiving the winner's separate written consent. Consent is not a condition of winning.",
    ] },
    { h: "General Conditions and Release", p: [
      "By entering, each entrant agrees to these Official Rules. Sponsor may disqualify anyone who tampers with the entry process or breaks these rules. If fraud or a technical failure affects the Sweepstakes, Sponsor may modify or end it, post a dated notice on the Official Rules page, and award the prize by random drawing from eligible entries received up to that point if it can do so fairly.",
      "To the fullest extent permitted by law, entrants release Sponsor, The Stoner Post, X (Twitter), Instagram, Facebook, Meta, Kit and G Pen (Grenco Science) from claims arising out of the Sweepstakes or any prize. This does not waive claims that cannot be waived under applicable law.",
    ] },
    { h: "Governing Law", p: [
      "California law governs, without regard to conflict-of-law rules. Except where prohibited, disputes will be resolved in the state or federal courts in Riverside County, California.",
    ] },
    { h: "Adults 21+", p: [
      "This Sweepstakes and The Stoner Post are for adults 21 and older. Nothing here is medical advice. Know the laws where you live.",
    ] },
  ];
  result.find((sec) => sec.entry).p = result.find((sec) => sec.entry).p.concat(["<strong>Optional newsletter bonus entry</strong>"], BONUS);
  return result;
}

function rulesText(version = C.entryVersion) {
  const out = [
    C.title + ": Official Rules",
    "DRAFT FOR LEGAL REVIEW. Version " + version + (version === "B" ? " (X entry, with free site and email entries)" : " (fallback: site and email entries)") + ". Not published.",
    "",
    NPN.toUpperCase(),
    "",
  ];
  rules(version).forEach((s, i) => {
    if (s.entry) out.push("===== ENTRY METHOD: VERSION " + version + " =====", "");
    out.push((i + 1) + ". " + s.h, "");
    for (const p of s.p) {
      if (p.startsWith("(c) To enter on X,")) out.push("<!-- TODO (pending Sean): X entry method. Legal Review suggests a reply-only X entry. -->", "");
      if (p.startsWith("The Stoner Post ships the prize itself") || p.startsWith("The Stoner Post ships the prize within")) out.push("<!-- TODO (pending Sean): shipping. UPS and FedEx prohibit shipping vaporizers. -->", "");
      out.push(stripHtml(p).replaceAll("{{PAGE}}", URL_PAGE), "");
    }
    if (s.entry) out.push("===== END OF ENTRY METHOD =====", "");
  });
  return out.join("\n");
}

module.exports = { ELIGIBILITY, NEWSLETTER, BONUS_MAILTO, BONUS_SUBJECT, C, URL_PAGE, EMAIL, ENTRY_SUBJECT, MAILTO, PRIZE, DISCLOSURE, NPN, START, END, DRAW, CLAIM, rules, rulesText };

if (require.main === module) {
  const version = process.argv[2] || C.entryVersion;
  const dest = process.argv[3];
  if (dest) {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, rulesText(version));
    console.log("wrote", dest);
  } else process.stdout.write(rulesText(version));
}
