// The "Post-match interview" section, drawn as newspaper entries: one box per
// tournament, newest first. It has its own feed: it reads data/journal.json by
// itself every minute and never waits for the 3D replay above to finish.
// (journal.json is rebuilt by the GitHub Action each time the gateway adds a file.)

// Headlines by situation, EN and FR. Several variants each; the tournament number
// picks one, so a tournament always gets the same headline in any language.
// {w} = winner, {l} = the other fighter, {a}/{b} = their wins, {d} = draws, {n} = tournament.
const HEADLINES = {
  en: {
    tie:    ["Dead heat! Nobody blinks in tournament {n}", "Honours even: {a} wins each, the crowd wants more", "No king today: the throne stays empty"],
    streak: ["{w} does it AGAIN! {s} in a row", "Unstoppable {w} makes it {s} straight", "{w} refuses to lose: {s} titles on the trot"],
    rout:   ["{w} crushes {l}, {a} wins to {b}!", "Demolition! {w} flattens {l}", "{l} never saw it coming: {w} dominates"],
    draws:  ["Wall to wall: {d} draws and {w} edges it", "Nerves of steel: {d} stalemates, {w} breaks through", "{w} scrapes it in a sea of draws"],
    normal: ["{w} outsmarts {l}, {a} wins to {b}", "{w} takes the crown from {l}", "Victory for {w}: the brain that learned faster"],
  },
  fr: {
    tie:    ["Égalité parfaite ! Personne ne cligne dans le tournoi {n}", "Match nul d'honneur : {a} victoires chacun", "Pas de roi aujourd'hui : le trône reste vide"],
    streak: ["{w} récidive ! {s} de suite", "{w} est imparable : {s} d'affilée", "{w} refuse de perdre : {s} titres à la file"],
    rout:   ["{w} écrase {l}, {a} victoires à {b} !", "Démolition ! {w} aplatit {l}", "{l} ne l'a pas vu venir : {w} domine"],
    draws:  ["Mur contre mur : {d} nuls et {w} l'emporte de peu", "Nerfs d'acier : {d} impasses, {w} perce enfin", "{w} s'en sort dans une mer de nuls"],
    normal: ["{w} déjoue {l}, {a} victoires à {b}", "{w} prend la couronne à {l}", "Victoire de {w} : le cerveau qui a appris le plus vite"],
  },
};

function headlineFor(e) {
  const H = HEADLINES[lang] || HEADLINES.en;
  const [top, other] = e.standings;
  const total = e.gameCount || 1;
  let kind = "normal";
  if (!e.winner) kind = "tie";
  else if (e.interview && e.interview.streak >= 2) kind = "streak";
  else if (other && top.won >= 2 * Math.max(other.won, 1) && top.won - other.won >= 10) kind = "rout";
  else if (top.drawn / total >= 0.6) kind = "draws";
  const pool = H[kind];
  let s = pool[(e.tournament || 0) % pool.length];
  const v = { n: e.tournament, w: e.winner || "", l: other && e.winner ? other.name : "", a: top.won, b: other ? other.won : 0,
              d: top.drawn, s: e.interview ? e.interview.streak : "" };
  if (kind === "tie") v.a = top.won;
  for (const k in v) s = s.split("{" + k + "}").join(v[k]);
  return s;
}

// The winner's mood score (-100..100, from the gateway) as one of three words. The two
// limits are the same as the gateway's (lib/Journal: kBoastful 40, kHumble 10), so the word
// here always matches the sentence pool the gateway used. null = no mood (older files).
function moodWord(mood) {
  if (mood == null) return "";
  return t(mood >= 40 ? "moodBoastful" : mood <= 10 ? "moodHumble" : "moodCalm");
}

let newsEntries = [], newsShown = 10;

function articleFor(e) {
  const art = document.createElement("article");
  art.className = "paper";
  const kick = document.createElement("p"); kick.className = "kicker";
  kick.textContent = t("tourneyHash", { n: e.tournament });
  // Mood tag next to the edition number, only when the winner's interview carries one.
  const mw = e.interview ? moodWord(e.interview.mood) : "";
  if (mw) kick.textContent += " · " + t("moodWord", { m: mw });
  const h = document.createElement("h3"); h.textContent = headlineFor(e);
  const body = document.createElement("p"); body.className = "body";
  const said = e.interview && (e.interview.text[lang] || e.interview.text.en);
  // No interview text (a tie, or a file from before interviews): show the gateway's own words.
  body.textContent = said ? `“${said}”` : storyText(e.story) || t("noChampion");
  const by = document.createElement("p"); by.className = "byline";
  const when = e.start ? new Date(e.start).toLocaleString(lang) : t("timeUnknown");
  by.textContent = (said ? t("byWinner", { w: e.winner }) : t("byGateway")) + " · " + when;
  art.append(kick, h, body, by);
  return art;
}

// Redraws the feed from the saved entries (also called when the language changes).
function drawNews() {
  const box = document.getElementById("newsFeed"); box.innerHTML = "";
  if (!newsEntries.length) { box.textContent = t("waitMic"); return; }
  newsEntries.slice(0, newsShown).forEach((e) => box.appendChild(articleFor(e)));
  const more = document.getElementById("newsMore");
  more.hidden = newsShown >= newsEntries.length;
}

async function loadNews() {
  try {
    const j = await (await fetch("data/journal.json", { cache: "no-store" })).json();
    newsEntries = j.entries;
    drawNews();
  } catch (e) { /* no journal yet: keep the waiting line */ }
}

document.getElementById("newsMore").addEventListener("click", () => { newsShown += 10; drawNews(); });
loadNews();
setInterval(loadNews, 60000);
