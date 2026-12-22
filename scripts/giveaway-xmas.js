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

const AMENDMENT_2_NOTE = "<strong>Rules updated Dec. 22, 2026:</strong> Updated Section 5 (Optional Social Bonus Entry) to cover new official giveaway post(s) designated by Sponsor on X (@TheStonerPost), and added a free email method so any eligible entrant can claim the Section 5 bonus without a social media account. All base entries and all bonus entries already earned on the December 15, 2026 X post remain valid and counted even after that post is unpinned. Base entry remains free at https://thestonerpost.com/giveaway/ or by email (1 base entry per person). Nothing on Instagram or Facebook earns entries. The maximum remains three (3) entries per person (1 base entry + 1 Section 5 Social Bonus + 1 Section 5A Reply Bonus). The prize, eligibility, closing time (Dec. 24, 2026, 11:59 p.m. PT, or earlier if @TheStonerPost reaches 1,500 followers on X), and Dec. 28 drawing are unchanged. Free to enter, no purchase necessary. Void where prohibited.";
const CHANGE_NOTE_DEC15 = "<strong>Rules updated Dec. 15, 2026, 4:45 p.m. PT:</strong> Added an optional Reply Bonus (Section 5A): one extra entry for entrants on X who follow @TheStonerPost, like our official giveaway post, and reply to it with the exact words “The Stoner Post rules! #giveaway”, tagging three friends who are 21 or older. Entrants who enter by email can claim the same bonus with one free email to tips@thestonerpost.com, no X account needed. Everyone who has already entered can claim it too, until the giveaway closes. The most any person can have is three entries. Updated Sections 4, 5, 9, 10 and 12 to match. The prize, eligibility, closing time (Dec. 24, 11:59 p.m. PT, or earlier if @TheStonerPost reaches 1,500 followers) and the Dec. 28 drawing are unchanged. Free to enter, no purchase necessary.";

const CHANGE_NOTE = AMENDMENT_2_NOTE.replaceAll("{{PAGE}}", URL_PAGE) + "</p>\n    <p class=\"rules-change giveaway-change-prev\">" + CHANGE_NOTE_DEC15;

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
    "(a) Complete the entry form at <a href=\"{{PAGE}}\">{{PAGE}}</a> and click the confirmation link in the email Kit sends you. Entering adds you to The Stoner Post newsletter, and you may unsubscribe at any time and remain entered. A form entry is complete only when it is confirmed. Existing subscribers must also submit the form and confirm. By submitting the form you confirm that you are 21 or older and a legal resident of an eligible state; or (b) email <a href=\"mailto:tips@thestonerpost.com?subject=Christmas%20Giveaway%20Entry\">tips@thestonerpost.com</a> with the subject “Christmas Giveaway Entry” and your full name, age and state of residence; this entry does not subscribe you. Limit one base entry per person via (a) or (b). Both methods have the same chance of winning. Each entrant may also earn up to two (2) optional bonus entries, one under Section 5 and one under Section 5A, for a maximum of three (3) entries per person.",
  ] },
  { n: "5", h: "Optional Social Bonus Entry (X or Free Email)", p: [
    "Updated December 22, 2026.",
    "<strong>(a) What it is.</strong> Each eligible entrant who has submitted a valid base entry under Section 4 may earn <strong>one (1) additional bonus entry</strong> under this Section 5 (the “Social Bonus”). It is free and optional, is not required to enter or win, and is limited to <strong>one (1) Social Bonus per person</strong> across all methods combined.",
    "<strong>(b) Preservation of prior entries.</strong> All Section 5 bonus entries already earned by following @TheStonerPost and reposting the December 15, 2026 X giveaway post (<a href=\"https://x.com/TheStonerPost/status/2133005338865811731\" rel=\"noopener\" target=\"_blank\">https://x.com/TheStonerPost/status/2133005338865811731</a>) remain valid and counted even after that post is unpinned.",
    "<strong>(c) How to earn the Social Bonus on X.</strong> During the Entry Period, using a single public personal account <strong>on X</strong>: follow @TheStonerPost, like, and repost (one repost only) any official giveaway post(s) designated by Sponsor on @TheStonerPost (including the December 15, 2026 post or a later official giveaway post). No entries are awarded for any activity on Instagram or Facebook.",
    "<strong>(d) Matching your social action to your entry.</strong> Provide your X handle either in the optional handle field on the entry form or by emailing <a href=\"mailto:tips@thestonerpost.com?subject=Christmas%20Giveaway%20Social%20Bonus\">tips@thestonerpost.com</a> with the subject “Christmas Giveaway Social Bonus” from the email address you used to enter under Section 4, before the Entry Period ends.",
    "<strong>(e) Free email method (no social media account needed).</strong> Any eligible entrant who entered under Section 4(a) or 4(b) may instead claim the exact same Section 5 Social Bonus by emailing <a href=\"mailto:tips@thestonerpost.com?subject=Christmas%20Giveaway%20Social%20Bonus\">tips@thestonerpost.com</a> from the email address used to enter, with the subject “Christmas Giveaway Social Bonus” and the words “Social Bonus Entry” in the body, before the Entry Period ends. No X account or activity is required.",
    "<strong>(f) Limits and anti-spam rules.</strong> Limit one (1) Social Bonus per person, regardless of how many times you like or repost. Multiple entries in a single day, repeat/duplicate reposts, and spam activity earn nothing more and may result in disqualification. Persons using more than one social media account on the same platform, or more than one email address, will be disqualified. Sponsor verifies social actions by hand; actions must remain public and in place when Sponsor checks and at the drawing.",
    "<strong>(g) Platform disclaimers.</strong> This Sweepstakes is in no way sponsored, endorsed, or administered by, or associated with, X, Instagram, Facebook, or Meta. By participating, each entrant grants a complete release of X, Instagram, Facebook, and Meta from any and all liability arising out of the Sweepstakes.",
  ] },
  { n: "5A", h: "Optional Reply Bonus Entry", p: [
    "Added December 15, 2026 at 4:45 p.m. Pacific Time.",
    "<strong>(a) What it is.</strong> Each eligible entrant may earn one (1) additional entry (the “Reply Bonus”). It is free and optional, and is not needed to enter or win. It is available to everyone who entered under Section 4, including entrants who entered before this Section was added. The Reply Bonus is available until the Entry Period ends.",
    "<strong>(b) How to earn it on X.</strong> Using one X account, do all of the following during the Entry Period: (1) follow @TheStonerPost; (2) like an official giveaway post designated by Sponsor on @TheStonerPost (including the December 15, 2026 post, even after it is unpinned, or a later official giveaway post); (3) reply publicly to that post with the exact words “The Stoner Post rules! #giveaway” (you may add your own words); and (4) in that reply, tag three (3) friends who are 21 or older. Tag people only, not businesses or brands, and do not tag anyone you know to be under 21. The required phrase in step (3) is set by Sponsor.",
    "<strong>(c) Matching your reply to your entry.</strong> Give Sponsor your X handle, either in the optional “X handle” field on the entry form or by emailing <a href=\"mailto:tips@thestonerpost.com?subject=Christmas%20Giveaway%20Bonus\">tips@thestonerpost.com</a> with the subject “Christmas Giveaway Bonus” from the email address you used to enter, with your X handle in the message. Actions you took before this Section was added count if they are still in place when Sponsor checks, and you give your handle before the Entry Period ends. The follow that counts for Section 5 also counts here.",
    "<strong>(d) Email method, no X account needed.</strong> Any eligible entrant (whether entered under Section 4(a) or 4(b)) may instead claim the Reply Bonus by emailing <a href=\"mailto:tips@thestonerpost.com?subject=Christmas%20Giveaway%20Bonus\">tips@thestonerpost.com</a> from the email address you used to enter, with the subject “Christmas Giveaway Bonus” and the words “The Stoner Post rules!” (you may add your own words). No X account, follow, like or tag is required for this method.",
    "<strong>(e) Limits.</strong> One (1) Reply Bonus per person, however it is claimed. Extra replies, extra tags and repeat posts earn nothing more. Persons using more than one X account, or more than one email address, will be disqualified. The maximum for any person is three (3) entries (Sections 4, 5 and 5A).",
    "<strong>(f) Verification.</strong> Sponsor checks the follow, like and reply by hand. The follow, like and reply must still be in place when Sponsor checks and when the drawing is held. Sponsor cannot count a reply it cannot see, such as one from a protected account, a deleted reply, or one that X filters from view. If you think your reply was missed, email <a href=\"mailto:tips@thestonerpost.com\">tips@thestonerpost.com</a> with a link to it before the Entry Period ends. Replies that are abusive, unlawful, spam, or about selling cannabis or any other illegal activity do not count.",
    "<strong>(g) Tagged friends.</strong> A tagged friend receives no entry, prize or promise of any kind from Sponsor and does not need to do anything. Sponsor will not contact, follow, add to a list, or save or use the handles of tagged people. Sponsor will not repost, quote or feature entrants' replies.",
    "<strong>(h) Platform.</strong> The Reply Bonus under Section 5A is on X or by free email only. See Section 5 for the separate optional Social Bonus available on X or by free email. No entries are awarded for any activity on Instagram or Facebook. This Sweepstakes is not sponsored, endorsed, or administered by, or associated with, X, Instagram, Facebook, or Meta.",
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
    "Odds of winning depend on the number of eligible entries received. Each entrant has one (1) base entry under Section 4. An entrant may earn up to one (1) Social Bonus entry under Section 5 (via X or free email) and up to one (1) Reply Bonus entry under Section 5A (via X or free email), so the most any person can have is three (3) entries. All entry methods for each tier have the same chance of winning. Bonus entries add to the total number of entries in the drawing and so affect everyone's odds.",
  ] },
  { h: "Privacy", p: [
    "Sponsor collects your email address and state through the entry form, and, if you choose to add it, your X handle. For entry by email, Sponsor collects your name, age and state. Entering through the form adds you to The Stoner Post newsletter, which is sent through Kit. Entering by email does not. For the bonus entries, Sponsor looks at public X activity by hand and uses your X handle only to match it to your entry. Sponsor does not collect or use the handles of people you tag. See <a href=\"https://thestonerpost.com/privacy/\">thestonerpost.com/privacy</a> and <a href=\"https://kit.com/privacy\" rel=\"noopener\" target=\"_blank\">Kit's privacy policy</a>. Sponsor does not sell entrants' personal information.",
  ] },
  { h: "Publicity", p: [
    "Sponsor will use a winner's name, likeness, city, state or social media handle in connection with the Sweepstakes only with the winner's separate written consent. Consent is not a condition of winning.",
  ] },
  { h: "General Conditions and Release", p: [
    "By entering, each entrant agrees to these Official Rules and to Sponsor's decisions, which are final. Sponsor may disqualify anyone who tampers with the entry process or breaks these rules. Sponsor may add optional ways to earn entries, or make other changes that do not reduce any entrant's entries or chances, by posting a dated notice on the Official Rules page and at <a href=\"{{PAGE}}\">{{PAGE}}</a>. Sponsor will not shorten the Entry Period, change the prize, or remove entries already earned, except as stated in this Section for fraud or technical failure. If fraud or a technical failure affects the Sweepstakes, Sponsor may modify or end it, and will award the prize by random drawing from eligible entries received up to that point if it can do so fairly.",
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
  out.push(stripHtml(CHANGE_NOTE).replace("[TIME]", meta.time || "[TIME]"));
  out.push("");
  out.push("**" + NPN.toUpperCase() + "**");
  out.push("");
  RULES.forEach((s, i) => {
    out.push("## " + (s.n || String(i >= 6 ? i : i + 1)) + ". " + s.h);
    out.push("");
    for (const p of s.p) out.push(stripHtml(p).replaceAll("{{PAGE}}", URL_PAGE), "");
  });
  if (meta.footer) out.push(meta.footer);
  return out.join("\n");
}

const X_POST_REPLY = "Prize provided free by Gallant; The Stoner Post was not paid.";

module.exports = { CHANGE_NOTE, CHANGE_NOTE_DEC15, AMENDMENT_2_NOTE, X_POST_REPLY, URL_PAGE, ELIGIBLE_STATES, ELIGIBLE_LIST, GA, NPN, RULES, X_POST, stripHtml, rulesMarkdown };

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
