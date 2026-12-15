// Tic Tac Toe Stadium: loads the latest tournament and replays it in the 3D
// arena (js/arena3d.js). This file runs the clock, the scoreboard, the
// announcer, the fighter cards and the interview; the arena only draws.
// Data: data/index.json names the latest tournament file (see doc/data-format.md).

const WIN_LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function say(text) { $("announcer").textContent = text; }

// If WebGL is missing the replay still runs, with the scoreboard and announcer only.
const NO_ARENA = { names() {}, reset() {}, move() {}, win() {}, draw() {}, score() {}, end() {} };
let arena = NO_ARENA;

async function replay(data) {
  const p = data.players, name = (id) => (p.find((q) => q.id === id) || { name: id }).name;
  const team = (id) => (id === p[0].id ? 0 : 1);   // red = first player, blue = second
  const names = [p[0].name, p[1] ? p[1].name : "?"];
  $("nameX").textContent = names[0]; $("nameO").textContent = names[1];
  $("tourney").textContent = `Tournament ${data.tournament}`;
  arena.names(names);
  const wins = [0, 0];
  $("scoreX").textContent = 0; $("scoreO").textContent = 0;
  for (let n = 0; n < data.games.length; n++) {
    const game = data.games[n];
    arena.reset();
    $("gameNo").textContent = `Game ${n + 1} of ${data.games.length}`;
    say(line("start", { x: name(game.x), o: name(game.o), n: n + 1 }));
    await sleep(1400);
    const cells = Array(9).fill(null);
    for (let i = 0; i < game.moves.length; i++) {
      const id = i % 2 === 0 ? game.x : game.o, mark = i % 2 === 0 ? "x" : "o";
      cells[game.moves[i]] = mark;
      arena.move(game.moves[i], mark, team(id));
      await sleep(700);
    }
    if (game.winner) {
      const wm = game.winner === game.x ? "x" : "o";
      arena.win(WIN_LINES.find((l) => l.every((c) => cells[c] === wm)) || null, team(game.winner));
      wins[team(game.winner)]++;
      const loser = game.winner === game.x ? game.o : game.x;
      say(line("win", { w: name(game.winner), l: name(loser), n: n + 1 }));
    } else {
      arena.draw();
      say(line("draw", { n: n + 1 }));
    }
    $("scoreX").textContent = wins[0]; $("scoreO").textContent = wins[1];
    arena.score(wins);
    await sleep(2600);
  }
  // End of the tournament: the champion cheers, the crowd does a long wave.
  const top = data.standings[0], second = data.standings[1] || { won: 0, id: "?" };
  if (data.winner) say(line("end", { w: name(data.winner), ww: top.won, lw: second.won }));
  else say(line("endDraw", {}));
  arena.end(data.winner ? team(data.winner) : null);
  showInterview(data, name);
  showResults(data, name);
  await sleep(9000);
}

// Standings and the gateway's own words, shown while the champion cheers and kept on screen afterwards.
function showResults(data, name) {
  $("results").hidden = false;
  const total = data.gameCount ?? data.games.length;
  const when = data.start ? new Date(data.start).toLocaleString() : "time unknown";
  $("resultsMeta").textContent = `Tournament ${data.tournament}, ${when}: ${total} games` +
    (total > data.games.length ? ` (the replay shows the first ${data.games.length})` : "") + ".";
  const body = $("standings").querySelector("tbody"); body.innerHTML = "";
  const show = (v) => (v === null || v === undefined ? "–" : v);
  for (const s of data.standings) {
    const tr = document.createElement("tr");
    for (const v of [name(s.id), show(s.won), show(s.drawn), show(s.lost), show(s.missed)]) {
      const td = document.createElement("td"); td.textContent = v; tr.appendChild(td);   // text, never HTML
    }
    body.appendChild(tr);
  }
  $("story").textContent = (data.story && data.story.en) || "";
}

// The journal: one line per tournament, newest first (data/journal.json is built by the GitHub Action).
async function showJournal() {
  try {
    const j = await (await fetch("data/journal.json", { cache: "no-store" })).json();
    const list = $("journalList"); list.innerHTML = "";
    for (const e of j.entries) {
      const li = document.createElement("li");
      const when = e.start ? new Date(e.start).toLocaleString() : "time unknown";
      const score = e.standings.map((s) => `${s.name} ${s.won}`).join(" – ");
      li.textContent = `${when}, tournament ${e.tournament}: ${score}, ${e.winner ? e.winner + " wins" : "level"}. ` +
        ((e.story && e.story.en) || "");
      list.appendChild(li);
    }
    if (!j.entries.length) list.innerHTML = "<li>No tournaments yet.</li>";
  } catch (e) { /* no journal file yet: leave the placeholder */ }
}

function showInterview(data, name) {
  const q = $("interview");
  if (data.story && data.story.en) { q.textContent = data.story.en; return; } // gateway's own words
  if (!data.winner) { q.textContent = "No champion, no microphone. Both fighters went straight back to training."; return; }
  const rep = (data.reports || []).find((r) => r.id === data.winner) || {};
  const top = data.standings[0], loser = data.standings.find((s) => s.id !== data.winner) || { id: "?" };
  const gen = (data.players.find((p) => p.id === data.winner) || {}).generation || "thousands of";
  const hot = (rep.mood ?? 0) > 50 || (rep.streak ?? 0) >= 2;
  q.textContent = `${name(data.winner).toUpperCase()}: ` +
    line(hot ? "interviewHot" : "interviewCalm", { ww: top.won, l: name(loser.id), gen });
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
      <dt>Won / drawn / lost</dt><dd>${show(s.won)} / ${show(s.drawn)} / ${show(s.lost)}</dd>
      <dt>Streak</dt><dd>${show(r.streak)}</dd><dt>Mood</dt><dd>${show(r.mood)}</dd>
      <dt>Generation</dt><dd>${show(p.generation)}</dd><dt>Firmware</dt><dd>${show(p.fw)}</dd>
      <dt>Board</dt><dd>${p.id}</dd></dl>`;
    card.querySelector("h3").textContent = p.name;    // names as text, never as HTML
    box.appendChild(card);
  });
}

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
        showCards(data);
        showJournal();
        await replay(data);
        say("The fighters are back in training. The next tournament starts within the hour.");
      } else {
        await sleep(60000);                         // nothing new: look again in a minute
      }
    }
  } catch (e) {
    say("The scoreboard lost its signal (" + e.message + "). Open the site through a web server, not as a file.");
  }
}
main();
