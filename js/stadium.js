// Tic Tac Toe Stadium: draws the arena and replays the latest tournament.
// Everything is drawn in code on a <canvas>, so there are no image files.
// Data: data/index.json names the latest tournament file (see doc/data-format.md).

const cv = document.getElementById("arena");
const g = cv.getContext("2d");
const W = cv.width, H = cv.height;

// Pitch and board geometry (canvas pixels).
const PITCH = { x: 170, y: 140, w: 620, h: 320 };
const CELL = 86;
const BOARD = { x: W / 2 - 1.5 * CELL, y: PITCH.y + PITCH.h / 2 - 1.5 * CELL };
const TEAM = ["#ff5a4f", "#3fa8ff"]; // first player red, second blue
const WIN_LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

// ---- Crowd ---------------------------------------------------------------
// Each fan has a seat, a shirt colour and its own timing so they don't
// move in step. "excite" (0..1) sets how hard the whole crowd jumps.
const fans = [];
let excite = 0.15;
let wave = -1;      // angle of the Mexican wave in radians, -1 = no wave
let waveLeft = 0;   // how many more laps the wave runs
const flashes = []; // camera flashes in the stands

function buildCrowd() {
  const cx = W / 2, cy = H / 2;
  for (let y = 18; y < H - 8; y += 15) {
    for (let x = 14; x < W - 8; x += 13) {
      const jx = x + ((y / 15) % 2) * 6;          // stagger rows like seats
      const onPitch = jx > PITCH.x - 22 && jx < PITCH.x + PITCH.w + 22 &&
                      y > PITCH.y - 22 && y < PITCH.y + PITCH.h + 22;
      // Keep fans inside an oval bowl, outside the pitch.
      const ox = (jx - cx) / (W / 2 - 4), oy = (y - cy) / (H / 2 - 4);
      if (onPitch || ox * ox + oy * oy > 1.08) continue;
      if (Math.random() < 0.08) continue;          // a few empty seats
      const side = jx < cx ? 0 : 1;                 // fans sit with their team
      const loyal = Math.random() < 0.7;
      const shirt = loyal ? TEAM[side] :
        ["#f2f2f2", "#ffd54a", "#7ddc6b", "#c58cff"][Math.floor(Math.random() * 4)];
      const skin = ["#f1c9a5", "#d9a77b", "#a8754f", "#6e4a33"][Math.floor(Math.random() * 4)];
      fans.push({ x: jx, y, shirt, skin, side, phase: Math.random() * 6.28,
                  speed: 4 + Math.random() * 4, angle: Math.atan2(y - cy, jx - cx) });
    }
  }
}

function drawCrowd(t) {
  // Dark concrete bowl behind the seats.
  g.fillStyle = "#1a2138";
  g.beginPath(); g.ellipse(W / 2, H / 2, W / 2 - 2, H / 2 - 2, 0, 0, 6.283); g.fill();
  for (const f of fans) {
    let lift = Math.max(0, Math.sin(t * f.speed + f.phase)) * 5 * excite;
    let arms = excite > 0.6 && Math.sin(t * f.speed + f.phase) > 0.3;
    if (wave >= 0) {
      let d = Math.abs(((f.angle - wave + 9.42) % 6.283) - 3.14);
      if (d < 0.25) { lift = 8 * (1 - d / 0.25); arms = true; }
    }
    const y = f.y - lift;
    g.fillStyle = f.shirt;
    g.beginPath(); g.arc(f.x, y + 4, 5, Math.PI, 0); g.fill();       // shoulders
    g.fillStyle = f.skin;
    g.beginPath(); g.arc(f.x, y - 2, 3.2, 0, 6.283); g.fill();        // head
    if (arms) {
      g.strokeStyle = f.skin; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(f.x - 4, y + 2); g.lineTo(f.x - 6, y - 7);
      g.moveTo(f.x + 4, y + 2); g.lineTo(f.x + 6, y - 7); g.stroke();
    }
  }
  // Camera flashes when the crowd is excited.
  if (Math.random() < excite * 0.6 && fans.length) {
    const f = fans[Math.floor(Math.random() * fans.length)];
    flashes.push({ x: f.x, y: f.y - 6, life: 1 });
  }
  for (let i = flashes.length - 1; i >= 0; i--) {
    const fl = flashes[i];
    g.fillStyle = `rgba(255,255,255,${fl.life})`;
    g.beginPath(); g.arc(fl.x, fl.y, 3 + 4 * fl.life, 0, 6.283); g.fill();
    fl.life -= 0.12; if (fl.life <= 0) flashes.splice(i, 1);
  }
}

// ---- Pitch, banners and board -------------------------------------------
function drawPitch(names) {
  const p = PITCH;
  for (let i = 0; i < 10; i++) {                   // mowed stripes
    g.fillStyle = i % 2 ? "#2f8f3a" : "#34a043";
    g.fillRect(p.x + i * p.w / 10, p.y, p.w / 10 + 1, p.h);
  }
  g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = 3;
  g.strokeRect(p.x + 6, p.y + 6, p.w - 12, p.h - 12);
  g.beginPath(); g.arc(W / 2, p.y + p.h / 2, 150, 0, 6.283); g.stroke();
  // Team banners at each end of the pitch.
  for (let s = 0; s < 2; s++) {
    const bx = s === 0 ? p.x + 14 : p.x + p.w - 74;
    g.fillStyle = TEAM[s];
    g.fillRect(bx, p.y + 40, 60, p.h - 80);
    g.save(); g.translate(bx + 30, p.y + p.h / 2); g.rotate(s === 0 ? -Math.PI / 2 : Math.PI / 2);
    g.fillStyle = "#fff"; g.font = "bold 26px system-ui, sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText((names[s] || "?").toUpperCase(), 0, 0); g.restore();
  }
  // Board: a raised dark platform with white grid lines.
  g.fillStyle = "rgba(10,20,30,0.55)";
  g.fillRect(BOARD.x - 10, BOARD.y - 10, CELL * 3 + 20, CELL * 3 + 20);
  g.strokeStyle = "#fff"; g.lineWidth = 5; g.lineCap = "round";
  for (let i = 1; i < 3; i++) {
    g.beginPath(); g.moveTo(BOARD.x + i * CELL, BOARD.y + 6); g.lineTo(BOARD.x + i * CELL, BOARD.y + 3 * CELL - 6);
    g.moveTo(BOARD.x + 6, BOARD.y + i * CELL); g.lineTo(BOARD.x + 3 * CELL - 6, BOARD.y + i * CELL); g.stroke();
  }
}

function cellCentre(i) {
  return [BOARD.x + (i % 3 + 0.5) * CELL, BOARD.y + (Math.floor(i / 3) + 0.5) * CELL];
}

// A mark grows in over about a third of a second (k goes 0 to 1).
function drawMark(i, mark, colour, k) {
  const [cx, cy] = cellCentre(i), r = CELL * 0.3;
  g.strokeStyle = colour; g.lineWidth = 9; g.lineCap = "round";
  g.shadowColor = colour; g.shadowBlur = 12;
  g.beginPath();
  if (mark === "x") {
    const a = Math.min(1, k * 2), b = Math.max(0, k * 2 - 1);
    g.moveTo(cx - r, cy - r); g.lineTo(cx - r + 2 * r * a, cy - r + 2 * r * a);
    if (b > 0) { g.moveTo(cx + r, cy - r); g.lineTo(cx + r - 2 * r * b, cy - r + 2 * r * b); }
  } else {
    g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + 6.283 * k);
  }
  g.stroke(); g.shadowBlur = 0;
}

function drawFloodlights() {
  for (const [x, y] of [[40, 40], [W - 40, 40], [40, H - 40], [W - 40, H - 40]]) {
    const grad = g.createRadialGradient(x, y, 2, x, y, 70);
    grad.addColorStop(0, "rgba(255,240,180,0.9)"); grad.addColorStop(1, "rgba(255,240,180,0)");
    g.fillStyle = grad; g.beginPath(); g.arc(x, y, 70, 0, 6.283); g.fill();
  }
}

// ---- Match state and drawing loop ---------------------------------------
const match = { names: ["...", "..."], board: [], winLine: null, winColour: "#fff" };

function frame(ms) {
  const t = ms / 1000;
  g.clearRect(0, 0, W, H);
  drawCrowd(t);
  drawFloodlights();
  drawPitch(match.names);
  for (const m of match.board) {
    m.k = Math.min(1, m.k + 0.06);
    drawMark(m.cell, m.mark, m.colour, m.k);
  }
  if (match.winLine) {                              // glowing winning line
    const [a, , c] = match.winLine, [x1, y1] = cellCentre(a), [x2, y2] = cellCentre(c);
    g.strokeStyle = "#ffd54a"; g.lineWidth = 7 + 3 * Math.sin(t * 10);
    g.shadowColor = "#ffd54a"; g.shadowBlur = 20;
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.shadowBlur = 0;
  }
  excite = Math.max(0.15, excite * 0.992);          // the noise dies down slowly
  if (wave >= 0) {
    wave += 0.06;
    if (wave > 6.283) { wave = 0; if (--waveLeft <= 0) wave = -1; }
  }
  requestAnimationFrame(frame);
}

// ---- Replay -------------------------------------------------------------
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function say(text) { $("announcer").textContent = text; }

async function replay(data) {
  const p = data.players, name = (id) => (p.find((q) => q.id === id) || { name: id }).name;
  const team = (id) => (id === p[0].id ? 0 : 1);
  match.names = [p[0].name, p[1] ? p[1].name : "?"];
  $("nameX").textContent = match.names[0]; $("nameO").textContent = match.names[1];
  $("tourney").textContent = `Tournament ${data.tournament}`;
  const wins = [0, 0];
  for (let n = 0; n < data.games.length; n++) {
    const game = data.games[n];
    match.board = []; match.winLine = null;
    $("gameNo").textContent = `Game ${n + 1} of ${data.games.length}`;
    say(line("start", { x: name(game.x), o: name(game.o), n: n + 1 }));
    await sleep(1400);
    const cells = Array(9).fill(null);
    for (let i = 0; i < game.moves.length; i++) {
      const id = i % 2 === 0 ? game.x : game.o, mark = i % 2 === 0 ? "x" : "o";
      cells[game.moves[i]] = mark;
      match.board.push({ cell: game.moves[i], mark, colour: TEAM[team(id)], k: 0 });
      excite = Math.min(1, excite + 0.08);
      await sleep(650);
    }
    if (game.winner) {
      const wm = game.winner === game.x ? "x" : "o";
      match.winLine = WIN_LINES.find((l) => l.every((c) => cells[c] === wm)) || null;
      wins[team(game.winner)]++;
      excite = 1;
      if (Math.random() < 0.35) { wave = 0; waveLeft = 1; }
      const loser = game.winner === game.x ? game.o : game.x;
      say(line("win", { w: name(game.winner), l: name(loser), n: n + 1 }));
    } else {
      excite = 0.45;
      say(line("draw", { n: n + 1 }));
    }
    $("scoreX").textContent = wins[0]; $("scoreO").textContent = wins[1];
    await sleep(2600);
  }
  // End of the tournament: the champion, a long Mexican wave, the interview.
  const top = data.standings[0], second = data.standings[1] || { won: 0, id: "?" };
  if (data.winner) {
    say(line("end", { w: name(data.winner), ww: top.won, lw: second.won }));
    excite = 1; wave = 0; waveLeft = 3;
  } else {
    say(line("endDraw", {}));
  }
  showInterview(data, name);
  await sleep(9000);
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
  buildCrowd();
  requestAnimationFrame(frame);
  try {
    const index = await (await fetch("data/index.json", { cache: "no-store" })).json();
    const data = await (await fetch("data/" + index.latest, { cache: "no-store" })).json();
    $("sampleNote").hidden = !data.sample;
    showCards(data);
    for (;;) await replay(data);                    // replay the latest tournament forever
  } catch (e) {
    say("The scoreboard lost its signal (" + e.message + "). Open the site through a web server, not as a file.");
  }
}
main();
