// Replays a tournament file for the preview arenas. Each arena only supplies
// drawing hooks; this file runs the clock, the scoreboard and the announcer.
// hooks: reset(), move(cell, mark, team), win(cells, team), draw(), end(team|null)
const WIN_LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const TEAM = ["#ff5a4f", "#3fa8ff"]; // first player red, second blue

async function startReplay(data, hooks) {
  const $ = (id) => document.getElementById(id);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const p = data.players, name = (id) => (p.find((q) => q.id === id) || { name: id }).name;
  const team = (id) => (id === p[0].id ? 0 : 1);
  $("nameX").textContent = p[0].name; $("nameO").textContent = p[1] ? p[1].name : "?";
  $("tourney").textContent = `Tournament ${data.tournament}`;
  for (;;) {
    const wins = [0, 0];
    $("scoreX").textContent = 0; $("scoreO").textContent = 0;
    for (let n = 0; n < data.games.length; n++) {
      const game = data.games[n];
      hooks.reset();
      $("gameNo").textContent = `Game ${n + 1} of ${data.games.length}`;
      $("announcer").textContent = line("start", { x: name(game.x), o: name(game.o), n: n + 1 });
      await sleep(1400);
      const cells = Array(9).fill(null);
      for (let i = 0; i < game.moves.length; i++) {
        const id = i % 2 === 0 ? game.x : game.o, mark = i % 2 === 0 ? "x" : "o";
        cells[game.moves[i]] = mark;
        hooks.move(game.moves[i], mark, team(id));
        await sleep(700);
      }
      if (game.winner) {
        const wm = game.winner === game.x ? "x" : "o";
        hooks.win(WIN_LINES.find((l) => l.every((c) => cells[c] === wm)) || null, team(game.winner));
        wins[team(game.winner)]++;
        const loser = game.winner === game.x ? game.o : game.x;
        $("announcer").textContent = line("win", { w: name(game.winner), l: name(loser), n: n + 1 });
      } else {
        hooks.draw();
        $("announcer").textContent = line("draw", { n: n + 1 });
      }
      $("scoreX").textContent = wins[0]; $("scoreO").textContent = wins[1];
      if (hooks.score) hooks.score(wins);
      await sleep(2600);
    }
    const top = data.standings[0], second = data.standings[1] || { won: 0 };
    $("announcer").textContent = data.winner
      ? line("end", { w: name(data.winner), ww: top.won, lw: second.won }) : line("endDraw", {});
    hooks.end(data.winner ? team(data.winner) : null);
    await sleep(9000);
  }
}
