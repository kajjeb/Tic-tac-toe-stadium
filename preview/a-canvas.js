// Option A: a 3D-looking stadium drawn on a plain 2D canvas, no library.
// Every point has world coordinates (x right, y away from the camera, z up)
// and goes through a small perspective camera (project()). Shapes are sorted
// far to near and painted in that order ("painter's algorithm"), so the near
// stands correctly cover what is behind them.

const cv = document.getElementById("arena");
const g = cv.getContext("2d");
let W = 0, H = 0;
function fit() {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = r.width * dpr; cv.height = r.height * dpr; W = r.width; H = r.height;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener("resize", fit);

// ---- Camera ---------------------------------------------------------------
const cam = { p: [0, 0, 0], f: [0, 0, 0], r: [0, 0, 0], u: [0, 0, 0], F: 1 };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };

// yaw swings the camera around the stadium, elev is how high it looks down from.
function setCamera(yaw, elev, dist) {
  cam.p = [dist * Math.cos(elev) * Math.sin(yaw), -dist * Math.cos(elev) * Math.cos(yaw), dist * Math.sin(elev)];
  cam.f = norm(sub([0, 3, 0], cam.p));
  cam.r = norm(cross(cam.f, [0, 0, 1]));
  cam.u = cross(cam.r, cam.f);
  cam.F = W * 1.0;
}
// World point -> [screen x, screen y, depth, scale (pixels per world unit)].
function project(x, y, z) {
  const v = [x - cam.p[0], y - cam.p[1], z - cam.p[2]];
  const d = dot(v, cam.f), s = cam.F / d;
  return [W / 2 + dot(v, cam.r) * s, H * 0.52 - dot(v, cam.u) * s, d, s];
}

// ---- Stadium geometry -----------------------------------------------------
const PITCH = [24, 15];          // half width, half depth of the grass
const TIERS = 9, SEGS = 88;      // rows of seats, pieces around the bowl
const tierZ = (k) => 1.4 + k * 1.15;       // seat height of tier k
const tierA = (k) => [26.5 + k * 1.7, 18 + k * 1.7]; // tier half-size
// A rounded-rectangle ring ("superellipse"): angle -> point on the ring.
function ring(a, b, t) {
  const c = Math.cos(t), s = Math.sin(t), e = 0.45;
  return [a * Math.sign(c) * Math.abs(c) ** e, b * Math.sign(s) * Math.abs(s) ** e];
}

const fans = [];
function buildCrowd() {
  const extra = ["#f2f2f2", "#ffd54a", "#7ddc6b", "#c58cff"];
  const skins = ["#f1c9a5", "#d9a77b", "#a8754f", "#6e4a33"];
  for (let k = 0; k < TIERS; k++) {
    const per = 2 + Math.floor(k / 3);         // outer rows are longer, more seats
    for (let i = 0; i < SEGS * per; i++) {
      if (Math.random() < 0.07) continue;      // a few empty seats
      const t = (i + 0.5) / (SEGS * per) * Math.PI * 2;
      const [ax, ay] = tierA(k), [bx, by] = tierA(k + 1);
      const p = ring((ax + bx) / 2 + 0.25, (ay + by) / 2 + 0.25, t);
      const side = p[0] < 0 ? 0 : 1;           // fans sit with their team
      const loyal = Math.random() < 0.72;
      fans.push({ x: p[0], y: p[1], z: tierZ(k), t, side,
        shirt: loyal ? TEAM[side] : extra[Math.floor(Math.random() * 4)],
        skin: skins[Math.floor(Math.random() * 4)],
        phase: Math.random() * 6.28, speed: 4 + Math.random() * 4 });
    }
  }
}

// Pre-built quads (4 world points + colour) for the stands and outer wall.
const quads = [];
function buildStands() {
  for (let k = 0; k < TIERS; k++) {
    const [ax, ay] = tierA(k), [bx, by] = tierA(k + 1);
    const z0 = k ? tierZ(k - 1) : 0, z1 = tierZ(k);
    for (let i = 0; i < SEGS; i++) {
      const t0 = i / SEGS * 6.2832, t1 = (i + 1) / SEGS * 6.2832;
      const i0 = ring(ax, ay, t0), i1 = ring(ax, ay, t1), o0 = ring(bx, by, t0), o1 = ring(bx, by, t1);
      const side = (i0[0] + i1[0]) < 0 ? 0 : 1;
      const lit = 0.75 + 0.25 * Math.sin(t0);     // the far side catches more light
      quads.push({ pts: [[i0[0], i0[1], z1], [i1[0], i1[1], z1], [o1[0], o1[1], z1], [o0[0], o0[1], z1]],
        col: shade(k % 2 ? "#2a3457" : "#323d66", lit) });
      quads.push({ pts: [[i0[0], i0[1], z0], [i1[0], i1[1], z0], [i1[0], i1[1], z1], [i0[0], i0[1], z1]],
        col: shade(side ? "#1d4f86" : "#86302b", lit * 0.9), cull: true });
      if (k === TIERS - 1) {   // outer wall, seen from the near side
        quads.push({ pts: [[o1[0], o1[1], 0], [o0[0], o0[1], 0], [o0[0], o0[1], z1 + 1.2], [o1[0], o1[1], z1 + 1.2]],
          col: shade("#151b33", lit), cull: true });
      }
    }
  }
}
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.min(255, Math.round(v * k)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// ---- Match state (filled in by the replay hooks) ---------------------------
const BOARD_H = 1.3, CELL = 3.4;
const marks = [];   // {cell, mark, team, z, vz}
let winLine = null, winTeam = 0, excite = 0.15, wave = -1, waveLeft = 0;
const flashes = [];
const score = [0, 0];
const cellXY = (i) => [((i % 3) - 1) * CELL, (1 - Math.floor(i / 3)) * CELL];

// ---- Drawing --------------------------------------------------------------
function poly(pts, fill, cull) {
  const p = pts.map((q) => project(...q));
  if (cull) {     // skip faces that turn their back to the camera
    let a = 0;
    for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length; a += p[i][0] * p[j][1] - p[j][0] * p[i][1]; }
    if (a > 0) return;
  }
  g.fillStyle = fill; g.beginPath(); g.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]);
  g.closePath(); g.fill();
}
function line3(a, b, col, w) {
  const p = project(...a), q = project(...b);
  g.strokeStyle = col; g.lineWidth = w * (p[3] + q[3]) / 2; g.beginPath();
  g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
}

function drawSky(t) {
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, "#050816"); gr.addColorStop(1, "#18224a");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = "rgba(255,255,255,0.6)";
  for (let i = 0; i < 60; i++) {
    const x = (i * 137.5) % W, y = (i * 71.3) % (H * 0.3);
    g.globalAlpha = 0.3 + 0.3 * Math.sin(t * 2 + i); g.fillRect(x, y, 1.5, 1.5);
  }
  g.globalAlpha = 1;
}

function drawPitch() {
  const [px, py] = PITCH;
  poly([[-px - 2, -py - 2, 0], [px + 2, -py - 2, 0], [px + 2, py + 2, 0], [-px - 2, py + 2, 0]], "#1f6b2c");
  for (let i = 0; i < 12; i++) {             // mowed stripes
    const x0 = -px + i * 2 * px / 12, x1 = x0 + 2 * px / 12;
    poly([[x0, -py, 0], [x1, -py, 0], [x1, py, 0], [x0, py, 0]], i % 2 ? "#2f8f3a" : "#38a446");
  }
  const L = "rgba(255,255,255,0.8)";
  line3([-px + 1, -py + 1, 0], [px - 1, -py + 1, 0], L, 0.25); line3([px - 1, -py + 1, 0], [px - 1, py - 1, 0], L, 0.25);
  line3([px - 1, py - 1, 0], [-px + 1, py - 1, 0], L, 0.25); line3([-px + 1, py - 1, 0], [-px + 1, -py + 1, 0], L, 0.25);
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * 6.2832, b = (i + 1) / 48 * 6.2832;
    line3([9 * Math.cos(a), 9 * Math.sin(a), 0], [9 * Math.cos(b), 9 * Math.sin(b), 0], L, 0.25);
  }
  // Team colour aprons at each end, flat on the grass.
  for (let s = 0; s < 2; s++) {
    const x0 = s ? px - 6 : -px + 2, x1 = x0 + 4;
    poly([[x0, -py + 3, 0.02], [x1, -py + 3, 0.02], [x1, py - 3, 0.02], [x0, py - 3, 0.02]], TEAM[s]);
  }
}

// The board: a raised dark platform, grid lines, and pieces with real height.
function drawBoard(t) {
  const h = 6, z = BOARD_H;
  const c = [[-h, -h], [h, -h], [h, h], [-h, h]];
  for (let i = 0; i < 4; i++) {                 // platform sides
    const a = c[i], b = c[(i + 1) % 4];
    poly([[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], z], [a[0], a[1], z]], i % 2 ? "#0e1626" : "#172238", true);
  }
  poly(c.map((q) => [q[0], q[1], z]), "#1d2a45");
  for (let i = 1; i < 3; i++) {
    const o = -1.5 * CELL + i * CELL;
    line3([o, -1.5 * CELL + 0.4, z + 0.01], [o, 1.5 * CELL - 0.4, z + 0.01], "#e8ecff", 0.22);
    line3([-1.5 * CELL + 0.4, o, z + 0.01], [1.5 * CELL - 0.4, o, z + 0.01], "#e8ecff", 0.22);
  }
  // Pieces fall onto the board and bounce once. They're drawn back to front.
  const sorted = [...marks].sort((a, b) => project(...cellXY(b.cell), 0)[2] - project(...cellXY(a.cell), 0)[2]);
  for (const m of sorted) {
    m.vz -= 0.045; m.z += m.vz;
    if (m.z < 0) { m.z = 0; m.vz = Math.abs(m.vz) > 0.15 ? -m.vz * 0.35 : 0; }
    const [cx, cy] = cellXY(m.cell), base = z + m.z, r = CELL * 0.3, col = TEAM[m.team];
    const path = m.mark === "x"
      ? [[[cx - r, cy - r], [cx + r, cy + r]], [[cx + r, cy - r], [cx - r, cy + r]]]
      : [Array.from({ length: 25 }, (_, i) => [cx + r * Math.cos(i / 24 * 6.2832), cy + r * Math.sin(i / 24 * 6.2832)])];
    for (let layer = 0; layer <= 6; layer++) {   // stack slices to give the piece height
      const zz = base + layer * 0.12, top = layer === 6;
      for (const seg of path) {
        for (let i = 0; i + 1 < seg.length; i++)
          line3([seg[i][0], seg[i][1], zz], [seg[i + 1][0], seg[i + 1][1], zz], top ? col : shade(col, 0.45), 0.55);
      }
    }
  }
  if (winLine) {
    const a = cellXY(winLine[0]), b = cellXY(winLine[2]);
    g.save(); g.shadowColor = "#ffd54a"; g.shadowBlur = 25;
    line3([a[0], a[1], z + 1.2], [b[0], b[1], z + 1.2], "#ffd54a", 0.4 + 0.12 * Math.sin(t * 10));
    g.restore();
  }
}

function drawFan(f, t) {
  let lift = Math.max(0, Math.sin(t * f.speed + f.phase)) * 0.5 * excite;
  let arms = excite > 0.6 && Math.sin(t * f.speed + f.phase) > 0.3;
  if (wave >= 0) {
    const d = Math.abs(((f.t - wave + 9.42) % 6.283) - 3.14);
    if (d < 0.3) { lift = 0.9 * (1 - d / 0.3); arms = true; }
  }
  const [sx, sy, , s] = project(f.x, f.y, f.z + lift);
  if (s < 2) return;
  g.fillStyle = f.shirt;
  g.beginPath(); g.ellipse(sx, sy - 0.35 * s, 0.38 * s, 0.42 * s, 0, 0, 6.283); g.fill();
  g.fillStyle = f.skin;
  g.beginPath(); g.arc(sx, sy - 0.95 * s, 0.24 * s, 0, 6.283); g.fill();
  if (arms) {
    g.strokeStyle = f.skin; g.lineWidth = 0.12 * s; g.beginPath();
    g.moveTo(sx - 0.3 * s, sy - 0.5 * s); g.lineTo(sx - 0.45 * s, sy - 1.35 * s);
    g.moveTo(sx + 0.3 * s, sy - 0.5 * s); g.lineTo(sx + 0.45 * s, sy - 1.35 * s); g.stroke();
  }
}

// The big screen behind the far stand, with the live score.
function drawScreen() {
  const y = tierA(TIERS)[1] + 1, z0 = tierZ(TIERS - 1) + 2, z1 = z0 + 6.5;
  line3([-6, y + 0.5, 0], [-6, y + 0.5, z0], "#3a4260", 0.6); line3([6, y + 0.5, 0], [6, y + 0.5, z0], "#3a4260", 0.6);
  poly([[-11, y, z0], [11, y, z0], [11, y, z1], [-11, y, z1]], "#2b3152");
  poly([[-10.4, y - 0.05, z0 + 0.6], [10.4, y - 0.05, z0 + 0.6], [10.4, y - 0.05, z1 - 0.6], [-10.4, y - 0.05, z1 - 0.6]], "#000");
  const [cx, cy, , s] = project(0, y - 0.1, (z0 + z1) / 2);
  const names = [document.getElementById("nameX").textContent, document.getElementById("nameO").textContent];
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `bold ${1.6 * s}px "Courier New", monospace`;
  g.fillStyle = TEAM[0]; g.fillText(names[0].toUpperCase(), cx - 5.5 * s, cy - 1.2 * s);
  g.fillStyle = TEAM[1]; g.fillText(names[1].toUpperCase(), cx + 5.5 * s, cy - 1.2 * s);
  g.font = `bold ${2.6 * s}px "Courier New", monospace`; g.fillStyle = "#ffd54a";
  g.fillText(`${score[0]} - ${score[1]}`, cx, cy + 1.3 * s);
}

// Four floodlight towers outside the corners, with glow added on top.
const TOWERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * 44, b * 35]);
function drawTower(x, y) {
  line3([x, y, 0], [x, y, 26], "#4a5272", 0.7);
  const ux = -Math.sign(x) * 0.6, uy = -Math.sign(y) * 0.6;
  poly([[x - 3 + ux, y + uy, 25], [x + 3 + ux, y + uy, 25], [x + 3 + ux, y + uy, 29], [x - 3 + ux, y + uy, 29]], "#fff3c4");
}
function drawGlow() {
  g.save(); g.globalCompositeOperation = "lighter";
  for (const [x, y] of TOWERS) {
    const [sx, sy, , s] = project(x, y, 27), r = 9 * s;
    const gr = g.createRadialGradient(sx, sy, 0, sx, sy, r);
    gr.addColorStop(0, "rgba(255,240,190,0.9)"); gr.addColorStop(1, "rgba(255,240,190,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(sx, sy, r, 0, 6.283); g.fill();
  }
  if (Math.random() < excite * 0.7 && fans.length) {     // camera flashes
    const f = fans[Math.floor(Math.random() * fans.length)];
    flashes.push({ f, life: 1 });
  }
  for (let i = flashes.length - 1; i >= 0; i--) {
    const fl = flashes[i], [sx, sy, , s] = project(fl.f.x, fl.f.y, fl.f.z + 1.2);
    g.fillStyle = `rgba(255,255,255,${fl.life})`;
    g.beginPath(); g.arc(sx, sy, (0.3 + 0.6 * fl.life) * s, 0, 6.283); g.fill();
    fl.life -= 0.1; if (fl.life <= 0) flashes.splice(i, 1);
  }
  g.restore();
}

function frame(ms) {
  const t = ms / 1000;
  setCamera(Math.sin(t * 0.12) * 0.3, 0.86 + Math.sin(t * 0.07) * 0.05, 118);
  drawSky(t);
  // Everything that can hide something else goes in one list, sorted by depth.
  const items = [];
  for (const q of quads) {
    const c = q.pts.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4, a[2] + p[2] / 4], [0, 0, 0]);
    items.push([project(...c)[2], () => poly(q.pts, q.col, q.cull)]);
  }
  for (const f of fans) items.push([project(f.x, f.y, f.z)[2] - 0.5, () => drawFan(f, t)]);
  for (const [x, y] of TOWERS) items.push([project(x, y, 15)[2], () => drawTower(x, y)]);
  items.push([project(0, tierA(TIERS)[1] + 1, 15)[2], drawScreen]);
  items.sort((a, b) => b[0] - a[0]);
  // The pitch lies under everything; the board sits at the centre depth.
  const boardDepth = project(0, 0, 0)[2];
  let boardDone = false;
  drawPitch();
  for (const [d, fn] of items) {
    if (!boardDone && d < boardDepth) { drawBoard(t); boardDone = true; }
    fn();
  }
  if (!boardDone) drawBoard(t);
  drawGlow();
  excite = Math.max(0.15, excite * 0.992);
  if (wave >= 0) { wave += 0.05; if (wave > 6.283) { wave = 0; if (--waveLeft <= 0) wave = -1; } }
  requestAnimationFrame(frame);
}

fit(); buildStands(); buildCrowd();
requestAnimationFrame(frame);
startReplay(window.SAMPLE, {
  reset() { marks.length = 0; winLine = null; },
  move(cell, mark, team) { marks.push({ cell, mark, team, z: 7, vz: 0 }); excite = Math.min(1, excite + 0.08); },
  win(cells, team) { winLine = cells; winTeam = team; excite = 1; if (Math.random() < 0.4) { wave = 0; waveLeft = 1; } },
  draw() { excite = 0.45; },
  score(w) { score[0] = w[0]; score[1] = w[1]; },
  end(team) { excite = 1; if (team !== null) { wave = 0; waveLeft = 3; } },
});
