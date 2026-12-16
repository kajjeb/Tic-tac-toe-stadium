// Tournament of Power drawing (three to five players): a vertical pyramid of the playoffs and the
// preliminary grid under it. Reads `matches` from a "bracket" tournament file (doc/data-format.md).
// Plain script, no libraries. Everything from the file goes in as text, never as HTML.

function drawBracket(data, name) {
  const box = document.getElementById("bracket");
  if (!box) return;
  const ms = data.kind === "bracket" && Array.isArray(data.matches) ? data.matches : [];
  box.hidden = ms.length === 0;
  box.querySelector("#bracketBody").innerHTML = "";
  if (!ms.length) return;
  const body = box.querySelector("#bracketBody");
  const prelim = ms.filter((m) => m.stage === "prelim");
  const play = ms.filter((m) => m.stage === "playoff");
  const ids = data.players.map((p) => p.id);

  // Prelim points per player and the seed (rank after the prelims). Ties keep the file's standings order.
  const pts = {}; ids.forEach((i) => (pts[i] = 0));
  prelim.forEach((m) => { pts[m.a] += m.pointsA; pts[m.b] += m.pointsB; });
  const order = data.standings.map((s) => s.id);
  const seeds = ids.slice().sort((x, y) => pts[y] - pts[x] || order.indexOf(x) - order.indexOf(y));
  const seed = {}; seeds.forEach((id, i) => (seed[id] = i + 1));
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  // --- Playoff pyramid -------------------------------------------------------------------------
  if (play.length) {
    // Rows from the final downwards: the matches whose winners played in the match above.
    const rows = [];   // rows[d] = list of {m, slot} for depth d below the final
    const final = play.length - 1;
    const queue = [{ k: final, d: 0 }];
    const parentOf = {};
    const placed = new Set();
    for (let q = 0; q < queue.length; q++) {
      const { k, d } = queue[q];
      if (placed.has(k)) continue;
      placed.add(k);
      (rows[d] = rows[d] || []).push(k);
      [play[k].a, play[k].b].forEach((p) => {
        for (let f = k - 1; f >= 0; f--) if (play[f].winner === p && !placed.has(f) && !queue.some((x) => x.k === f)) { parentOf[f] = k; queue.push({ k: f, d: d + 1 }); break; }
      });
    }
    const pyr = el("div", "pyr");
    pyr.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "svg")).setAttribute("class", "lines");
    const champ = data.winner;
    const top = el("div", "row r0");
    top.appendChild(el("div", "pcard champ", "\u{1F451} " + (champ ? name(champ) : "?") + " · " + t("bChampion")));
    top.firstChild.dataset.p = champ || ""; top.firstChild.dataset.k = "champ";
    pyr.appendChild(top);
    rows.forEach((list, d) => {
      const row = el("div", "row r" + (d + 1));
      list.forEach((k) => {
        const m = play[k], grp = el("div", "grp");
        [[m.a, m.pointsA], [m.b, m.pointsB]].forEach(([p, sc]) => {
          const c = el("div", "pcard " + (m.winner === p ? "win" : "lose"));
          c.dataset.p = p; c.dataset.k = k;
          c.appendChild(el("span", "seed s" + seed[p], seed[p]));
          c.appendChild(el("span", "nm", name(p)));
          c.appendChild(el("span", "sc", sc));
          // Entered with a bye: this is the player's first playoff match and it is not in the deepest row.
          if (d < rows.length - 1 && !play.slice(0, k).some((x) => x.a === p || x.b === p)) c.appendChild(el("span", "bye", t("bBye")));
          grp.appendChild(c);
        });
        row.appendChild(grp);
      });
      pyr.appendChild(row);
    });
    const stage = el("div", "stage");
    stage.appendChild(pyr);
    const h = el("h3", "bsub", t("bPlayoffs"));
    body.appendChild(h);
    body.appendChild(stage);
    // Connectors: a winner's card in the lower match to the same player's card in the match above.
    const lines = () => {
      const svg = pyr.querySelector("svg"); svg.innerHTML = "";
      const R = pyr.getBoundingClientRect();
      const find = (k, p) => pyr.querySelector(`.pcard[data-k="${k}"][data-p="${p}"]`);
      const link = (lo, hi, hot) => {
        if (!lo || !hi) return;
        const a = lo.getBoundingClientRect(), b = hi.getBoundingClientRect();
        const x1 = a.left + a.width / 2 - R.left, y1 = a.top - R.top, x2 = b.left + b.width / 2 - R.left, y2 = b.bottom - R.top, my = (y1 + y2) / 2;
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", `M${x1} ${y1} C${x1} ${my} ${x2} ${my} ${x2} ${y2}`);
        if (hot) path.setAttribute("class", "hot");
        svg.appendChild(path);
      };
      link(find(final, champ), pyr.querySelector('.pcard[data-k="champ"]'), true);
      Object.keys(parentOf).forEach((f) => { const p = play[f].winner; link(find(f, p), find(parentOf[f], p), p === champ); });
    };
    requestAnimationFrame(lines);
    if (!drawBracket.bound) { window.addEventListener("resize", () => { if (drawBracket.redraw) drawBracket.redraw(); }); drawBracket.bound = true; }
    drawBracket.redraw = lines;
  }

  // --- Preliminary grid ---------------------------------------------------------------------------
  const rounds = Math.max(...prelim.map((m) => m.round));
  body.appendChild(el("h3", "bsub", t("bPrelims")));
  const tbl = el("table", "matrix");
  const hr = tbl.appendChild(el("tr"));
  hr.appendChild(el("th", null, ""));
  seeds.forEach((id) => hr.appendChild(el("th", null, name(id).slice(0, 5))));
  hr.appendChild(el("th", "n", t("bPoints")));
  seeds.forEach((a) => {
    const tr = tbl.appendChild(el("tr"));
    const first = el("td", "who");
    first.appendChild(el("span", "seed s" + seed[a], seed[a]));
    first.appendChild(document.createTextNode(name(a)));
    tr.appendChild(first);
    seeds.forEach((b) => {
      const td = el("td");
      if (a === b) { td.className = "me"; td.textContent = "·"; }
      else {
        const m = prelim.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
        if (m) {
          const mine = m.a === a ? m.pointsA : m.pointsB, his = m.a === a ? m.pointsB : m.pointsA;
          if (mine > his) td.className = "w";
          td.appendChild(document.createTextNode(mine + "–" + his));
          td.appendChild(el("small", null, t("bRound") + " " + m.round));
        } else td.textContent = "–";
      }
      tr.appendChild(td);
    });
    tr.appendChild(el("td", "n", pts[a]));
  });
  body.appendChild(tbl);
  // who rested in each round
  const rests = [];
  for (let r = 1; r <= rounds; r++) {
    const on = new Set(); prelim.filter((m) => m.round === r).forEach((m) => { on.add(m.a); on.add(m.b); });
    const out = ids.filter((i) => !on.has(i));
    if (out.length) rests.push(t("bRound") + " " + r + ": " + out.map(name).join(", ") + " " + t("bRests"));
  }
  if (rests.length) body.appendChild(el("p", "bnote", rests.join(" · ")));
}
