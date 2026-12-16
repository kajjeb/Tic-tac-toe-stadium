# Tournament file format (format 1)

One file per tournament, written by the gateway once and never changed afterwards: `data/YYYY/MM/DD/HH.json` (UTC time of the tournament's start). Missing values are `null`, never 0, so a lost packet stays visible. When fields are added, `format` goes up; old files keep their number.

## Top level
| Field | Type | Meaning |
|---|---|---|
| `format` | number | Version of this format. Now 1. |
| `sample` | true or absent | Only in hand-made test files. The page then says it shows a sample. |
| `firmware` | text | Gateway firmware version (`FW_VERSION`, e.g. `1.7.0`). |
| `tournament` | number | Tournament counter kept by the gateway. With `firmware`, lets a retried upload be spotted as a duplicate. |
| `start`, `end` | text | UTC times, ISO 8601 (`2026-12-08T14:00:00Z`). `null` if the gateway had no clock yet. |
| `kind` | text | `round-robin` (two players, one match) or `bracket` (a "Tournament of Power": three to five players, prelim rounds then a playoff bracket; gateway 1.8.1 and later). |
| `players` | list | Every node that took part (below). Any number of players. |
| `gameCount` | number | Games played in all. Added by gateway 1.7.0; older files lack it (use the length of `games`). |
| `games` | list | Games move by move, in order (below). The gateway keeps only the first 20 so a file stays about 3 KB; `standings` count every game. |
| `standings` | list | One row per player, best first (below). |
| `winner` | text or null | Id of the tournament winner; `null` for a tie at the top. |
| `reports` | list | What each node said about itself after the tournament (below). Filled in step 1f. |
| `story` | object | The gateway's own words: `{"en": "...", "fr": "..."}`; `null` until written. Facts above, story here, never mixed. |
| `notes` | list of text | Things that explain gaps: restarts, lost WiFi, failed uploads. |

## A player
| Field | Meaning |
|---|---|
| `id` | Last 4 hex digits of the node's MAC address, e.g. `1b88`. Stays the same across reboots. |
| `name` | Display name, e.g. `vegeta`. |
| `fw` | Node firmware version. |
| `generation` | Generations its network has evolved so far. |
| `vary` | Percent chance it plays its second-best move (node setting). |

## A game
| Field | Meaning |
|---|---|
| `round` | Round number (always 1 in a round-robin). In a `bracket` file: the match number, counted from 1, see `matches`. |
| `stage` | Only in a `bracket` file: `prelim` or `playoff`. |
| `x`, `o` | Ids of the players with X (moves first) and O. |
| `moves` | Cells played in order, 0 to 8, row by row from the top left. |
| `winner` | Id of the game's winner, or `null` for a draw. |

## A bracket file (kind `bracket`)
Same format 1; fields added, none removed.
- `players`: 3 to 5 entries. `standings` has one row per player in place order, with `rank` (1 = champion; null if the tournament was cut short), `points` (win 2, draw 1) and `withdrawn` (true if the node stopped answering) next to the usual fields. `winner` is the champion.
- `matches`: `n` (match number), `stage` (`prelim` or `playoff`), `round` (prelim round 1 to 5, null in the playoffs), `a`, `b` (player ids), `games` (played), `pointsA`, `pointsB`, `winner` (the player who went through, playoffs only; null in the prelims).
- `games`: the first two games of each match move by move (at most 32 in all); `round` is the match number.
- `reports`: one row per player with `mood` and `streak`; only the champion's `text` is filled.
- The page replays each game with the X player in red and the O player in blue and keeps the score per match. Below the arena `js/bracket.js` draws the bracket from `matches` and `standings`: a vertical pyramid of the playoffs (champion on top, bye badges, the champion's path in gold) and the preliminary grid (seeds by prelim points, score and round per pairing, who rests each round). Two-player files do not show it.

## A standings row
`id`, `won`, `drawn`, `lost`, `missed` (games lost because the node did not answer).

## A report
`id`, `mood` (-100 to 100: the player's mood after the tournament, written by gateway 1.7.10 and later; `null` in older files and in a tournament cut short; the page names it boastful at 15 or more, humble at -5 or less, calm between), `streak` (tournaments won in a row, this one included; 0 if it did not win), `text` (`{"en": "...", "fr": "..."}`, the winner's interview, `null` for the other player and for a tie). Written by gateway 1.7.9 and later; older files have `reports: []`. Mood model (gateway 1.7.11): the win margin counts decisive games only (draws left out); gateway 1.7.12 has 8 openers and 8 closers per mood. Details: NeuroEvo `doc/gateway-journal.md`.

## data/index.json
`{"format": 1, "latest": "2026/12/08/14.json", "files": [...]}`. Written by the GitHub Action (`.github/workflows/index.yml`, `tools/build-index.mjs`), so the gateway only ever adds one file.

## data/journal.json
`{"format": 1, "entries": [...]}`: the last 50 tournaments, newest first, without the games: `file`, `tournament`, `start`, `end`, `winner` (name), `gameCount`, `standings` (names), `story`, `interview` (`{name, streak, mood, text: {en, fr}}` taken from the winner's report; `null` for a tie or an older file). Written by the same Action. The page's Journal list and the newspaper-style interview feed (`js/news.js`, polls every minute, independent of the 3D replay) both read it.

## Licence
The tournament files, `data/index.json` and `data/journal.json` are licensed CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/): reuse them freely, credit "kajjeb" and link to this repository. The code stays MIT.
