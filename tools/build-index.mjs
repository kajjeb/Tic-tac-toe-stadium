// Rebuilds data/index.json, data/journal.json and the RSS feeds feed.xml (EN) and feed-fr.xml (FR) from the tournament files
// under data/YYYY/MM/DD/*.json. Run by .github/workflows/index.yml after the
// gateway adds a file; run it by hand with `node tools/build-index.mjs`.
// Hand-made sample files (sample: true) are ignored once a real one exists.
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = "data";
const MAX_FILES = 500, MAX_JOURNAL = 50;

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : /^\d{2,4}\.json$/.test(n) ? [p] : [];
  });
}

const entries = [];
for (const file of walk(root)) {
  let d;
  try { d = JSON.parse(readFileSync(file, "utf8")); } catch (e) { console.error("skipping unreadable", file); continue; }
  entries.push({ path: file.slice(root.length + 1).split("\\").join("/"), d });
}
const real = entries.filter((e) => !e.d.sample);
const use = (real.length ? real : entries).sort((a, b) => (a.d.start || a.path).localeCompare(b.d.start || b.path));

writeFileSync(join(root, "index.json"), JSON.stringify({
  format: 1,
  latest: use.length ? use[use.length - 1].path : null,
  files: use.slice(-MAX_FILES).map((e) => e.path),
}, null, 1) + "\n");

const name = (d, id) => (d.players.find((p) => p.id === id) || { name: id }).name;
// The winner's interview for the page's newspaper feed: who spoke, their streak and mood,
// and the text in both languages. null for a tie, for older files (no reports) and when
// the gateway wrote no text; the page then falls back to the story.
function interviewOf(d) {
  const r = (d.reports || []).find((x) => x.id === d.winner);
  if (!r || !r.text) return null;
  return { name: name(d, d.winner), streak: r.streak ?? null, mood: r.mood ?? null, text: r.text };
}
const journal = use.slice(-MAX_JOURNAL).reverse().map(({ path, d }) => ({
  file: path, tournament: d.tournament, start: d.start, end: d.end,
  winner: d.winner ? name(d, d.winner) : null,
  gameCount: d.gameCount ?? d.games.length,
  standings: d.standings.map((s) => ({ name: name(d, s.id), won: s.won, drawn: s.drawn, lost: s.lost, missed: s.missed ?? null })),
  story: d.story || null,
  interview: interviewOf(d),
}));
writeFileSync(join(root, "journal.json"), JSON.stringify({ format: 1, entries: journal }, null, 1) + "\n");
console.log(`index: ${use.length} tournament file(s); journal: ${journal.length} entries`);

// RSS 2.0 feeds, one per language, newest tournament first. Pages serves them at /feed.xml and /feed-fr.xml.
const SITE = "https://kajjeb.github.io/tic-tac-toe-stadium/";
const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const rfc822 = (iso) => new Date(iso).toUTCString();
function feed(lang) {
  const fr = lang === "fr";
  const items = journal.slice(0, 30).map((e) => {
    const score = e.standings.map((s) => `${s.name} ${s.won}`).join(" – ");
    const text = (e.story && (e.story[lang] || e.story.en)) || score;
    const title = fr ? `Tournoi ${e.tournament} : ${e.winner ? e.winner + " gagne" : "égalité"} (${score})`
                     : `Tournament ${e.tournament}: ${e.winner ? e.winner + " wins" : "level"} (${score})`;
    return `  <item>
   <title>${esc(title)}</title>
   <link>${SITE}</link>
   <guid isPermaLink="false">tic-tac-toe-stadium-${esc(e.file)}</guid>
   ${e.end || e.start ? `<pubDate>${rfc822(e.end || e.start)}</pubDate>` : ""}
   <description>${esc(text)}</description>
  </item>`;
  }).join("\n");
  const last = journal.length && (journal[0].end || journal[0].start);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
 <channel>
  <title>Tic Tac Toe Stadium</title>
  <link>${SITE}</link>
  <atom:link href="${SITE}${fr ? "feed-fr.xml" : "feed.xml"}" rel="self" type="application/rss+xml"/>
  <description>${fr ? "Résultats des tournois de deux cerveaux ESP32 qui évoluent." : "Tournament results from two evolving ESP32 brains."}</description>
  <language>${lang}</language>
${last ? `  <lastBuildDate>${rfc822(last)}</lastBuildDate>\n` : ""}${items}
 </channel>
</rss>
`;
}
writeFileSync("feed.xml", feed("en"));
writeFileSync("feed-fr.xml", feed("fr"));
