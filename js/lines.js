// Announcer and interview lines, written in advance (no AI service).
// The results pick a line; {w} = winner, {l} = loser, {n} = game number.
// Later the gateway sends its own story in the tournament file ("story"),
// and the page shows that instead. FR holds the French version of each pool.
const LINES_EN = {
  start: [
    "Welcome to Tic Tac Toe Stadium! {x} takes X, {o} takes O. Game {n}!",
    "The floodlights are on. {x} versus {o}, game {n}. Here we go!",
  ],
  win: [
    "{w} completes the line! The stands erupt!",
    "Three in a row for {w}! {l} can only watch.",
    "What a finish! {w} takes game {n}!",
  ],
  draw: [
    "A draw! Neither brain gives an inch.",
    "Board full, no winner. The crowd groans, then applauds.",
    "Stalemate in game {n}. These two know each other too well.",
  ],
  end: [
    "Tournament over! {w} is your champion, {ww} wins to {lw}!",
  ],
  endDraw: [
    "Tournament over, and it ends level! Nobody leaves this stadium a champion tonight.",
  ],
  // Interview lines by mood: hot after a streak, calm otherwise.
  interviewHot: [
    "“Did you see that? {ww} wins! My weights are on fire tonight. {l}, go back to training.”",
    "“I have evolved for {gen} generations for nights like this. Champions are not born, they are mutated.”",
  ],
  interviewCalm: [
    "“A solid night. {l} made me work for it. I'll be back after a few thousand more generations.”",
  ],
};

const LINES_FR = {
  start: [
    "Bienvenue au Tic Tac Toe Stadium ! {x} prend les X, {o} prend les O. Partie {n} !",
    "Les projecteurs sont allumés. {x} contre {o}, partie {n}. C'est parti !",
  ],
  win: [
    "{w} complète la ligne ! Les gradins explosent !",
    "Trois d'affilée pour {w} ! {l} ne peut que regarder.",
    "Quelle fin ! {w} remporte la partie {n} !",
  ],
  draw: [
    "Match nul ! Aucun des deux cerveaux ne cède un pouce.",
    "Grille pleine, pas de vainqueur. La foule soupire, puis applaudit.",
    "Impasse à la partie {n}. Ces deux-là se connaissent trop bien.",
  ],
  end: [
    "Tournoi terminé ! {w} est votre champion, {ww} victoires contre {lw} !",
  ],
  endDraw: [
    "Tournoi terminé, et il finit à égalité ! Personne ne quitte ce stade en champion ce soir.",
  ],
  interviewHot: [
    "« Vous avez vu ça ? {ww} victoires ! Mes poids sont en feu ce soir. {l}, retourne t'entraîner. »",
    "« J'ai évolué pendant {gen} générations pour des soirs comme celui-ci. Les champions ne naissent pas, ils mutent. »",
  ],
  interviewCalm: [
    "« Une soirée solide. {l} m'a fait travailler. Je reviens après quelques milliers de générations de plus. »",
  ],
};

// Pick one line at random in the page language and fill in the {names}.
function line(kind, vars) {
  const list = (lang === "fr" ? LINES_FR : LINES_EN)[kind];
  let s = list[Math.floor(Math.random() * list.length)];
  for (const k in vars) s = s.split("{" + k + "}").join(vars[k]);
  return s;
}
