"use strict";

/*
 * Christmas giveaway (preview). One source for the landing page, the Official Rules page
 * and the rules markdown. Edit the copy here, then run: node scripts/giveaway-xmas.js --md <path>
 * Legal's wording is kept exact where Legal gave exact text. Blanks stay as [brackets].
 */

const URL_PAGE = "https://thestonerpost.com/giveaway/";
const ELIGIBLE_STATES = ["Alaska", "Arizona", "California", "Colorado", "Connecticut", "Delaware", "Illinois", "Maine", "Maryland", "Massachusetts", "Michigan", "Minnesota", "Missouri", "Montana", "Nevada", "New Jersey", "New Mexico", "New York", "Ohio", "Oregon", "Rhode Island", "Vermont", "Virginia", "Washington"];
const ELIGIBLE_LIST = ELIGIBLE_STATES.join(", ") + " and the District of Columbia";

const GA = {
  email: "tips@thestonerpost.com",
  entrySubject: "Christmas Giveaway Entry",
  winnerSubject: "Christmas Giveaway Winner List",
  startDisplay: "December 15, 2026 at 2:00 p.m. Pacific Time",
  start: "December 15, 2026 at 2:00 p.m. Pacific Time",
  close: "Thursday, December 24, 2026, at 11:59 p.m. Pacific Time",
  checkTime: "9:00 p.m.",
};

const NPN = "No purchase or payment of any kind is necessary to enter or win. A purchase or payment will not increase your chances of winning. Void where prohibited.";

// Rules sections: h = heading, p = array of paragraphs (HTML). {{PAGE}} becomes the giveaway page URL.
const RULES = [
  { h: "Sponsor", p: [
    "The Stoner Post™ Christmas Giveaway (the “Sweepstakes”) is a random-drawing sweepstakes. It is not a lottery, raffle or contest of skill.",
    "The Sweepstakes is sponsored by BurnsChronik Studios, Temecula, California (“Sponsor”), publisher of The Stoner Post. Sean Burns is the Publisher. The Stoner Post does not sell cannabis. The Sweepstakes is not sponsored, endorsed or administered by, or associated with, X, Instagram, Facebook, Meta or Kit, and is not co-sponsored by any licensed cannabis business.",
    "Questions: <a href=\"mailto:tips@thestonerpost.com\">tips@thestonerpost.com</a>.",
  ] },
  { h: "Eligibility", p: [
    "Open only to legal residents of " + ELIGIBLE_LIST + " who are 21 or older at entry. Void elsewhere and where prohibited.",
    "Employees and contractors of Sponsor, and their immediate family and household members, are not eligible.",
  ] },
  { h: "Entry Period", p: [
    "The Entry Period begins on " + GA.start + ", when these Official Rules are posted at <a href=\"{{PAGE}}\">{{PAGE}}</a>.",
    "The Entry Period ends at the earlier of: (1) 11:59 p.m. Pacific Time on the day @TheStonerPost on X first shows 1,500 or more followers (the “Unlock”); or (2) " + GA.close + " (the “Fallback Close”).",
    "The Unlock only decides when the Entry Period ends. It does not decide who may enter, and the prize will be awarded whether or not the Unlock is reached. Sponsor checks the public follower count on the @TheStonerPost X profile once a day at " + GA.checkTime + " Pacific Time. Sponsor's records of the count and the closing time are final. Sponsor will post the actual closing date and time on the giveaway page within 24 hours after the Entry Period ends.",
  ] },
  { h: "How to Enter", p: [
    "(a) Complete the entry form at <a href=\"{{PAGE}}\">{{PAGE}}</a> and click the confirmation link in the email Kit sends you. Entering adds you to The Stoner Post newsletter, and you may unsubscribe at any time and remain entered. A form entry is complete only when it is confirmed. Existing subscribers must also submit the form and confirm. By submitting the form you confirm that you are 21 or older and a legal resident of an eligible state; or (b) email <a href=\"mailto:tips@thestonerpost.com?subject=Christmas%20Giveaway%20Entry\">tips@thestonerpost.com</a> with the subject “Christmas Giveaway Entry” and your full name, age and state of residence; this entry does not subscribe you. Limit one entry per person via (a) or (b). Both methods have the same chance of winning, except that an optional X bonus entry can add one more entry (Section 5).",
  ] },
  { h: "Optional Bonus Entry", p: [
    "Entrants who follow @TheStonerPost on X and repost the official giveaway post during the Entry Period receive one (1) additional entry, limit one bonus entry per person. The bonus is not required to enter or win. Sponsor will verify bonus actions by hand before awarding. No entries are awarded for likes, tags, or activity on Instagram, Facebook or any other platform. Persons using more than one X account, or more than one email address, will be disqualified.",
  ] },
  { h: "Prize", p: [
    "One (1) winner will receive one (1) prize pack.",
    "One prize pack: Gallant Gravity Water Pipe, Glass Signature Edition (provided free by Gallant; ARV $59.99), Royal Queen Seeds papers, filter tips and grinder, Kanha holiday stickers and The Stoner Post stickers (combined ARV under $40). Total ARV under $100. Prize provided free by Gallant; The Stoner Post was not paid for this giveaway. Prize images are illustrations; actual items may vary in appearance.",
    "The prize pack includes no cannabis, THC, seeds or other controlled substance, and no lighter or fuel. Prize ships by private carrier with adult signature required to a verified address in an eligible state. Sponsor may substitute a prize of equal or greater value if the prize cannot lawfully be delivered to the winner.",
    "Sponsor pays shipping. The prize is not transferable, and no cash alternative is offered. The winner is solely responsible for any taxes.",
  ] },
  { h: "Drawing and Winner Determination", p: [
    "On Monday, December 28, 2026, Sponsor will select one potential winner and one alternate in a random drawing from all eligible entries received during the Entry Period, using a computerized random number generator. Sponsor will keep the list of eligible entries and the drawing record.",
  ] },
  { h: "Notification, Verification and Shipping", p: [
    "Sponsor will notify the potential winner by email by December 30, 2026. The potential winner has five (5) days from the notice to respond, and must provide a government-issued photo ID showing they are 21 or older, proof of residence in an eligible state, and a shipping address in an eligible state. The winner's photo ID is verified before shipping, and the prize ships only to the address on the ID. Sponsor views the ID to confirm age and address and does not keep a copy.",
    "If the potential winner does not respond in time, cannot be reached, fails verification or declines, the prize is forfeited and the alternate is notified, with the same process. Sponsor is not responsible for lost, late, filtered or misdirected emails.",
    "The prize ships within seven (7) days after the winner is verified. Prize ships by private carrier with adult signature required to a verified address in an eligible state. Delivery dates depend on the carrier and are not guaranteed.",
  ] },
  { h: "Odds", p: [
    "Odds of winning depend on the number of eligible entries received. Entrants who claim the bonus have two entries.",
  ] },
  { h: "Privacy", p: [
    "Sponsor collects your email address, and for entry by email your name, age and state, to run the Sweepstakes. Entering through the form adds you to The Stoner Post newsletter, which is sent through Kit. Entering by email does not. For the bonus entry, Sponsor looks at public X activity by hand. See <a href=\"https://thestonerpost.com/privacy/\">thestonerpost.com/privacy</a> and <a href=\"https://kit.com/privacy\" rel=\"noopener\" target=\"_blank\">Kit's privacy policy</a>. Sponsor does not sell entrants' personal information.",
  ] },
  { h: "Publicity", p: [
    "Sponsor will use a winner's name, likeness, city, state or social media handle in connection with the Sweepstakes only with the winner's separate written consent. Consent is not a condition of winning.",
  ] },
  { h: "General Conditions and Release", p: [
    "By entering, each entrant agrees to these Official Rules and to Sponsor's decisions, which are final. Sponsor may disqualify anyone who tampers with the entry process or breaks these rules. If fraud or a technical failure affects the Sweepstakes, Sponsor may modify or end it, and will award the prize by random drawing from eligible entries received up to that point if it can do so fairly.",
    "To the fullest extent permitted by law, entrants release Sponsor, The Stoner Post, X, Instagram, Facebook, Meta and Kit from claims arising out of the Sweepstakes or any prize. This does not waive claims that cannot be waived under applicable law.",
  ] },
  { h: "Winner List", p: [
    "To ask for the winner's first name, last initial, city and state, email <a href=\"mailto:tips@thestonerpost.com?subject=Christmas%20Giveaway%20Winner%20List\">tips@thestonerpost.com</a> with the subject “Christmas Giveaway Winner List” within 60 days after the drawing.",
  ] },
  { h: "Governing Law", p: [
    "California law governs, without regard to conflict-of-law rules. Except where prohibited, disputes will be resolved in the state or federal courts in Riverside County, California.",
  ] },
  { h: "Adults 21+", p: [
    "This Sweepstakes and The Stoner Post are for adults 21 and older. Nothing here is medical advice. Know the laws where you live.",
  ] },
];

// Optional X-only bonus: placeholder removed Dec 15, 2026 after Legal cleared it. Kept out of the page head.
const X_POST = "The Stoner Post Christmas Giveaway: one prize pack with Gallant Gravity, rolling papers, filter tips, a grinder and stickers. Free entry at thestonerpost.com/giveaway. Follow us and repost this for one bonus entry. 21+, eligible states, no purchase necessary. #giveaway";

function stripHtml(s) {
  return s.replace(/<a [^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g, (m, h, t) => (t === h || h.startsWith("mailto:") ? t : t + " (" + h + ")")).replace(/<[^>]+>/g, "");
}

function rulesMarkdown(meta = {}) {
  const out = [];
  out.push("# The Stoner Post Christmas Giveaway: Official Rules (final preview text)");
  out.push("");
  out.push(meta.header || "");
  out.push("");
  out.push("**" + NPN.toUpperCase() + "**");
  out.push("");
  RULES.forEach((s, i) => {
    out.push("## " + (i + 1) + ". " + s.h);
    out.push("");
    for (const p of s.p) out.push(stripHtml(p).replaceAll("{{PAGE}}", URL_PAGE), "");
  });
  if (meta.footer) out.push(meta.footer);
  return out.join("\n");
}

const X_POST_REPLY = "Prize provided free by Gallant; The Stoner Post was not paid.";

module.exports = { X_POST_REPLY, URL_PAGE, ELIGIBLE_STATES, ELIGIBLE_LIST, GA, NPN, RULES, X_POST, stripHtml, rulesMarkdown };

if (require.main === module) {
  const fs = require("fs");
  const i = process.argv.indexOf("--md");
  if (i > 0) {
    const meta = JSON.parse(fs.readFileSync(process.argv[i + 2], "utf8"));
    fs.writeFileSync(process.argv[i + 1], rulesMarkdown(meta));
    console.log("wrote", process.argv[i + 1]);
  }
  console.log("X post length:", X_POST.length);
}
