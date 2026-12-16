// English / French text for the page. The choice is saved in localStorage so it
// survives a reload. Static text uses data-i18n="key" in index.html; text built
// by stadium.js calls t("key", {vars}). Names and numbers are never translated.
const STR = {
  en: {
    tag: "Two ESP32 boards. Two evolving brains. One arena.",
    hint: "Move the mouse over the arena to look around the stands.",
    noWebgl: "This browser can't draw 3D (WebGL), so only the scoreboard runs.",
    fighters: "Fighters", results: "Results", interviewH: "Post-match interviews", journalH: "Journal",
    bracketH: "Tournament of Power", bPlayoffs: "Playoffs", bPrelims: "Preliminaries", bChampion: "Champion", bBye: "bye", bRound: "Round", bRests: "rests", bPoints: "Points",
    colFighter: "Fighter", colWon: "Won", colDrawn: "Drawn", colLost: "Lost", colMissed: "Missed",
    seats: "The crowd is finding its seats...",
    tourney: "Tournament {n}", gameNo: "Game {n} of {m}",
    resultsMeta: "Tournament {n}, {when}: {total} games", replayFirst: " (the replay shows the first {m})",
    timeUnknown: "time unknown",
    waitMic: "Waiting for the winner to reach the microphone.",
    tourneyHash: "Tournament #{n}", moodBoastful: "boastful", moodCalm: "calm", moodHumble: "humble", moodWord: "mood: {m}", byWinner: "By {w} (the champion)", byGateway: "By the gateway", showOlder: "Show older editions",
    noChampion: "No champion, no microphone. Both fighters went straight back to training.",
    noTourneys: "No tournaments yet.", wins: "{w} wins", level: "level",
    journalLine: "{when}, tournament {n}: {score}, {res}. ",
    cWdl: "Won / drawn / lost", cStreak: "Streak", cMood: "Mood", cGen: "Generation", cFw: "Firmware", cBoard: "Board",
    thousands: "thousands of",
    skip: "Skip replay",
    backTraining: "The fighters are back in training. The next tournament starts within the hour.",
    lost: "The scoreboard lost its signal ({e}). Open the site through a web server, not as a file.",
    sample: "Showing a sample tournament until the gateway sends real ones.",
    footer: "Results come straight from the tournament gateway after every tournament.",
    rawData: "Raw data", feed: "RSS feed", engine: "Engine", made: "3D characters made with",
  },
  fr: {
    tag: "Deux cartes ESP32. Deux cerveaux qui évoluent. Une arène.",
    hint: "Bougez la souris sur l'arène pour regarder les gradins.",
    noWebgl: "Ce navigateur ne sait pas dessiner en 3D (WebGL) : seul le tableau d'affichage fonctionne.",
    fighters: "Combattants", results: "Résultats", interviewH: "Interviews d'après-match", journalH: "Journal",
    bracketH: "Tournoi de la Puissance", bPlayoffs: "Séries", bPrelims: "Préliminaires", bChampion: "Champion", bBye: "exempt", bRound: "Ronde", bRests: "se repose", bPoints: "Points",
    colFighter: "Combattant", colWon: "Victoires", colDrawn: "Nuls", colLost: "Défaites", colMissed: "Ratés",
    seats: "La foule cherche sa place...",
    tourney: "Tournoi {n}", gameNo: "Partie {n} sur {m}",
    resultsMeta: "Tournoi {n}, {when} : {total} parties", replayFirst: " (le replay montre les {m} premières)",
    timeUnknown: "heure inconnue",
    waitMic: "On attend que le vainqueur arrive au micro.",
    tourneyHash: "Tournoi n° {n}", moodBoastful: "fanfaron", moodCalm: "serein", moodHumble: "humble", moodWord: "humeur : {m}", byWinner: "Par {w} (le champion)", byGateway: "Par la passerelle", showOlder: "Éditions précédentes",
    noChampion: "Pas de champion, pas de micro. Les deux combattants sont retournés directement à l'entraînement.",
    noTourneys: "Aucun tournoi pour l'instant.", wins: "{w} gagne", level: "égalité",
    journalLine: "{when}, tournoi {n} : {score}, {res}. ",
    cWdl: "Gagnées / nulles / perdues", cStreak: "Série", cMood: "Humeur", cGen: "Génération", cFw: "Firmware", cBoard: "Carte",
    thousands: "des milliers de",
    skip: "Passer le replay",
    backTraining: "Les combattants sont retournés à l'entraînement. Le prochain tournoi commence dans l'heure.",
    lost: "Le tableau d'affichage a perdu le signal ({e}). Ouvrez le site via un serveur web, pas comme un fichier.",
    sample: "Tournoi d'exemple affiché en attendant les vrais envoyés par la passerelle.",
    footer: "Les résultats viennent directement de la passerelle après chaque tournoi.",
    rawData: "Données brutes", feed: "Flux RSS", engine: "Moteur", made: "Personnages 3D créés avec",
  },
};

let lang = "en";
try { lang = localStorage.getItem("lang") || (navigator.language || "").slice(0, 2); } catch (e) { /* storage blocked */ }
if (!STR[lang]) lang = "en";

function t(key, vars) {
  let s = (STR[lang] && STR[lang][key]) ?? STR.en[key] ?? key;
  for (const k in vars || {}) s = s.split("{" + k + "}").join(vars[k]);
  return s;
}

// Fill every [data-i18n] element and mark the active button. Dynamic parts are
// redrawn by the callback stadium.js registers in onLangChange.
let onLangChange = () => {};
function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("#langSwitch button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
  const rss = document.getElementById("rssLink");
  if (rss) rss.href = lang === "fr" ? "feed-fr.xml" : "feed.xml";
}
function setLang(l) {
  lang = l;
  try { localStorage.setItem("lang", l); } catch (e) { /* ignore */ }
  applyLang(); onLangChange();
}
document.querySelectorAll("#langSwitch button").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
applyLang();
