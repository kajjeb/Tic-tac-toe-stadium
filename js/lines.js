// Announcer and interview lines, written in advance (no AI service).
// The results pick a line; {w} = winner, {l} = loser, {n} = game number.
// Later the gateway sends its own story in the tournament file ("story"),
// and the page shows that instead. French comes after English (kajjeb's plan).
const LINES = {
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

// Pick one line at random and fill in the {names}.
function line(kind, vars) {
  const list = LINES[kind];
  let s = list[Math.floor(Math.random() * list.length)];
  for (const k in vars) s = s.split("{" + k + "}").join(vars[k]);
  return s;
}
