// Rebuilds data/index.json and data/journal.json from the tournament files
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
const journal = use.slice(-MAX_JOURNAL).reverse().map(({ path, d }) => ({
  file: path, tournament: d.tournament, start: d.start, end: d.end,
  winner: d.winner ? name(d, d.winner) : null,
  gameCount: d.gameCount ?? d.games.length,
  standings: d.standings.map((s) => ({ name: name(d, s.id), won: s.won, drawn: s.drawn, lost: s.lost, missed: s.missed ?? null })),
  story: d.story || null,
  interview: d.interview || null,
}));
writeFileSync(join(root, "journal.json"), JSON.stringify({ format: 1, entries: journal }, null, 1) + "\n");
console.log(`index: ${use.length} tournament file(s); journal: ${journal.length} entries`);
