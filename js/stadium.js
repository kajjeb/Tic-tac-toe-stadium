// Tic Tac Toe Stadium: loads the latest tournament and replays it in the 3D
// arena (js/arena3d.js). This file runs the clock, the scoreboard, the
// announcer and the fighter cards; the arena only draws.
// Data: data/index.json names the latest tournament file (see doc/data-format.md).

const WIN_LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const $ = (id) => document.getElementById(id);
// Replay pacing. A Tournament of Power file has many players and 1300 games, so its replay runs fast;
// the Skip button (or a new file) cuts any replay short and jumps to the results.
let speed = 1, skipping = false;
const waiting = new Set();
const sleep = (ms) => new Promise((r) => {
  if (skipping) return r();
  const w = { r }; waiting.add(w);
  w.id = setTimeout(() => { waiting.delete(w); r(); }, ms * speed);
});
function skipReplay() { skipping = true; for (const w of waiting) { clearTimeout(w.id); w.r(); } waiting.clear(); }
function say(text) { $("announcer").textContent = text; }

// If WebGL is missing the replay still runs, with the scoreboard and announcer only.
const NO_ARENA = { names() {}, reset() {}, move() {}, win() {}, draw() {}, score() {}, end() {} };
let arena = NO_ARENA;

async function replay(data) {
  const p = data.players, name = (id) => (p.find((q) => q.id === id) || { name: id }).name;
  // Two players: red = first player, blue = second, for the whole tournament.
  // Three or more (Tournament of Power): red = the game's X player, blue = its O player, names and
  // the scoreboard follow each game, and the tally restarts with every match.
  const many = p.length > 2;
  speed = many ? 0.3 : 1; skipping = false;
  $("skipBtn").hidden = false;
  // Tournament of Power: results and bracket are shown at once, the replay is only the show.
  if (many) showResults(data, name);
  const team = (id, game) => (many ? (id === game.x ? 0 : 1) : id === p[0].id ? 0 : 1);
  const names = [p[0].name, p[1] ? p[1].name : "?"];
  $("nameX").textContent = names[0]; $("nameO").textContent = names[1];
  $("tourney").textContent = t("tourney", { n: data.tournament });
  arena.names(names);
  const wins = [0, 0];
  const tally = {};
  let lastMatch = null;
  $("scoreX").textContent = 0; $("scoreO").textContent = 0;
  for (let n = 0; n < data.games.length && !skipping; n++) {
    const game = data.games[n];
    if (many) {
      if (game.round !== lastMatch) { for (const k in tally) delete tally[k]; lastMatch = game.round; }
      arena.names([name(game.x), name(game.o)]);
      $("nameX").textContent = name(game.x); $("nameO").textContent = name(game.o);
      $("scoreX").textContent = tally[game.x] || 0; $("scoreO").textContent = tally[game.o] || 0;
    }
    arena.reset();
    curGame = [n + 1, data.games.length];
    $("gameNo").textContent = t("gameNo", { n: n + 1, m: data.games.length });
    say(line("start", { x: name(game.x), o: name(game.o), n: n + 1 }));
    await sleep(1400);
    const cells = Array(9).fill(null);
    for (let i = 0; i < game.moves.length && !skipping; i++) {
      const id = i % 2 === 0 ? game.x : game.o, mark = i % 2 === 0 ? "x" : "o";
      cells[game.moves[i]] = mark;
      arena.move(game.moves[i], mark, team(id, game));
      await sleep(700);
    }
    if (skipping) break;   // cut short in the middle of a game: no result for it
    if (game.winner) {
      const wm = game.winner === game.x ? "x" : "o";
      arena.win(WIN_LINES.find((l) => l.every((c) => cells[c] === wm)) || null, team(game.winner, game));
      wins[team(game.winner, game)]++;
      if (many) tally[game.winner] = (tally[game.winner] || 0) + 1;
      const loser = game.winner === game.x ? game.o : game.x;
      say(line("win", { w: name(game.winner), l: name(loser), n: n + 1 }));
    } else {
      arena.draw();
      say(line("draw", { n: n + 1 }));
    }
    if (many) { $("scoreX").textContent = tally[game.x] || 0; $("scoreO").textContent = tally[game.o] || 0; arena.score([tally[game.x] || 0, tally[game.o] || 0]); }
    else { $("scoreX").textContent = wins[0]; $("scoreO").textContent = wins[1]; arena.score(wins); }
    await sleep(2600);
  }
  $("skipBtn").hidden = true;
  // End of the tournament: the champion cheers, the crowd does a long wave.
  const top = data.standings[0], second = data.standings[1] || { won: 0, id: "?" };
  if (data.winner) say(line("end", { w: name(data.winner), ww: top.won, lw: second.won }));
  else say(line("endDraw", {}));
  arena.end(data.winner ? (many ? 0 : team(data.winner)) : null);
  replayDone = true;
  showResults(data, name);
  skipping = false;
  await sleep(many ? 3000 : 9000);
}

// The gateway's own words in the page language, falling back to English.
const storyText = (story) => (story && (story[lang] || story.en)) || "";

// Standings and the gateway's own words, shown while the champion cheers and kept on screen afterwards.
function showResults(data, name) {
  $("results").hidden = false;
  const total = data.gameCount ?? data.games.length;
  const when = data.start ? new Date(data.start).toLocaleString(lang) : t("timeUnknown");
  $("resultsMeta").textContent = t("resultsMeta", { n: data.tournament, when, total }) +
    (total > data.games.length ? t("replayFirst", { m: data.games.length }) : "") + ".";
  const body = $("standings").querySelector("tbody"); body.innerHTML = "";
  const show = (v) => (v === null || v === undefined ? "–" : v);
  for (const s of data.standings) {
    const tr = document.createElement("tr");
    for (const v of [name(s.id), show(s.won), show(s.drawn), show(s.lost), show(s.missed)]) {
      const td = document.createElement("td"); td.textContent = v; tr.appendChild(td);   // text, never HTML
    }
    body.appendChild(tr);
  }
  $("story").textContent = storyText(data.story);
  drawBracket(data, name);   // js/bracket.js: only draws for a Tournament of Power file
}

// The journal: one line per tournament, newest first (data/journal.json is built by the GitHub Action).
async function showJournal() {
  try {
    const j = await (await fetch("data/journal.json", { cache: "no-store" })).json();
    const list = $("journalList"); list.innerHTML = "";
    for (const e of j.entries) {
      const li = document.createElement("li");
      const when = e.start ? new Date(e.start).toLocaleString(lang) : t("timeUnknown");
      const score = e.standings.map((s) => `${s.name} ${s.won}`).join(" – ");
      li.textContent = t("journalLine", { when, n: e.tournament, score, res: e.winner ? t("wins", { w: e.winner }) : t("level") }) +
        storyText(e.story);
      list.appendChild(li);
    }
    if (!j.entries.length) list.innerHTML = `<li>${t("noTourneys")}</li>`;
  } catch (e) { /* no journal file yet: leave the placeholder */ }
}

function showCards(data) {
  const box = $("cards"); box.innerHTML = "";
  data.players.forEach((p, i) => {
    const s = data.standings.find((q) => q.id === p.id) || {};
    const r = (data.reports || []).find((q) => q.id === p.id) || {};
    const show = (v) => (v === null || v === undefined ? "–" : v); // missing data stays visible
    const card = document.createElement("div");
    card.className = "card " + (i === 0 ? "x" : i === 1 ? "o" : "");
    card.innerHTML = `<h3></h3><dl>
      <dt>${t("cWdl")}</dt><dd>${show(s.won)} / ${show(s.drawn)} / ${show(s.lost)}</dd>
      <dt>${t("cStreak")}</dt><dd>${show(r.streak)}</dd><dt>${t("cMood")}</dt><dd>${show(r.mood)}</dd>
      <dt>${t("cGen")}</dt><dd>${show(p.generation)}</dd><dt>${t("cFw")}</dt><dd>${show(p.fw)}</dd>
      <dt>${t("cBoard")}</dt><dd>${p.id}</dd></dl>`;
    card.querySelector("h3").textContent = p.name;    // names as text, never as HTML
    box.appendChild(card);
  });
}

// Language switch: redraw the parts built by script from the last tournament shown.
// The announcer line changes with the next game.
let lastData = null, replayDone = false, curGame = null;
onLangChange = () => {
  drawNews();                                 // news.js: the feed does not depend on a replay
  if (!lastData) return;
  const p = lastData.players, name = (id) => (p.find((q) => q.id === id) || { name: id }).name;
  showCards(lastData); showJournal();
  if (replayDone) { showResults(lastData, name); }
  $("tourney").textContent = t("tourney", { n: lastData.tournament });
  if (curGame) $("gameNo").textContent = t("gameNo", { n: curGame[0], m: curGame[1] });
};

async function main() {
  try { arena = Arena3D.buildArena($("arena")); }
  catch (e) { $("arenaNote").hidden = false; }
  try {
    let shown = null;
    for (;;) {
      const index = await (await fetch("data/index.json", { cache: "no-store" })).json();
      if (index.latest && index.latest !== shown) {
        // A new tournament: replay it once, show the results, then wait for the next one.
        const data = await (await fetch("data/" + index.latest, { cache: "no-store" })).json();
        shown = index.latest;
        $("sampleNote").hidden = !data.sample;
        lastData = data;
        showCards(data);
        showJournal();
        replayDone = false;
        await replay(data);
        say(t("backTraining"));
      } else {
        await sleep(60000);                         // nothing new: look again in a minute
      }
    }
  } catch (e) {
    say(t("lost", { e: e.message }));
  }
}
$("skipBtn").addEventListener("click", skipReplay);
main();
