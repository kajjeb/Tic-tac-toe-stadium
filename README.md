# Tic Tac Toe Stadium

The results site for Project 1 of [NeuroEvo](https://github.com/kajjeb/NeuroEvo): up to five ESP32-S3 player nodes, each running a small neural network that keeps evolving, play tic-tac-toe tournaments refereed by an ESP32-S3 gateway over ESP-NOW. With two nodes it is one match; with three to five it is a "Tournament of Power" (prelim rounds, then a playoff bracket). The first full five-node tournament ran on 2026-12-16: 3000 games in 8 min 28 s, with each node's firmware shown on the page. After every tournament the gateway sends one JSON file here, and this site replays it in a stadium with a live crowd.

The arena is 3D, seen from the sand behind the red fighter: the board, the blue rival, and steep stands full of chibi fans (original sci-fi types: space knights, desert nomads, spiky-haired brawlers, caped heroes, robots, aliens, manga pilots). The fighters and fans are original characters kajjeb made with [Meshy AI](https://www.meshy.ai) (Pro plan, so the models are his) from prompts written for this site; nothing is taken from other games or films. The stadium itself is built in code with [three.js](https://threejs.org) (MIT). If a model can't load, simple shapes drawn in code stand in.

## How it works
1. The gateway finishes a tournament, joins the WiFi router and writes one file, `data/YYYY/MM/DD/HH.json`, through the GitHub Contents API.
2. A GitHub Action updates `data/index.json`, `data/journal.json` and the RSS feeds.
3. GitHub Pages serves the site; the page reads `data/index.json`, then the latest tournament file, and replays it in 3D. Apart from that, the winner's post-match interviews show as newspaper-style boxes read from `data/journal.json` (newest first, polled every minute), each with a mood tag (boastful, calm, humble) in its kicker line, the small line above the headline.

There is no server and no database. The data format is in [doc/data-format.md](doc/data-format.md).

## Files
| Path | What it is |
|---|---|
| `index.html`, `style.css` | The page and its colours. |
| `js/stadium.js` | Loads the latest tournament, replays the games, fills the scoreboard, cards and interview. |
| `js/bracket.js` | Draws the Tournament of Power bracket (playoff pyramid and preliminary grid) for `kind: bracket` files; two-player files do not show it. |
| `js/arena3d.js` | The 3D arena: fighters, crowd, board, lights. Readable source. |
| `js/arena3d.bundle.js` | `arena3d.js` plus the parts of three.js it uses, minified. This is what the page loads. Rebuild it after changing `arena3d.js` (below). |
| `models/` | The characters as GLB files (binary glTF): `fighter_red`, `fighter_blue` (rigged, with Walking, Running, Idle, Victory, Defeat clips) and seven `crowd_*` fan types. 2 MB in all. |
| `tools/merge-clips.mjs` | Adds Meshy animation exports to a fighter file. |
| `package.json` | Pins three.js and esbuild (the bundler) for the rebuild. |
| `js/news.js` | Post-match interviews as newspaper entries, fed by data/journal.json on its own timer. |
| `js/lines.js` | Announcer and interview lines, written in advance; the results pick one. |
| `data/` | Tournament files from the gateway, plus `index.json` and `journal.json`. |
| `doc/data-format.md` | Every field of a tournament file. |

## See it on your PC
The page loads JSON files, which browsers refuse from a plain file. Start a small web server in this folder:
```
python -m http.server 8000
```
then open http://localhost:8000.

## Change the 3D arena
The page itself needs no build. Only after editing `js/arena3d.js`, rebuild the bundle with Node.js installed:
```
npm install
npm run build
```
and commit `js/arena3d.bundle.js` with your change.

## Add or replace a character
Meshy exports are huge (50 to 100 MB, millions of triangles, 4K textures). Shrink them with [glTF-Transform](https://gltf-transform.dev) (MIT) before adding them to `models/`:
```
npx @gltf-transform/cli optimize in.glb models/crowd_NAME.glb --compress meshopt --texture-compress webp --texture-size 256 --simplify-ratio 0.0007 --simplify-error 0.03
```
For a fighter use `--texture-size 1024` and no simplify options. Then bump `?v=` in `index.html`.

## Turn on GitHub Pages (once)
Settings → Pages → Source: "Deploy from a branch", branch `main`, folder `/ (root)`. The site appears at https://kajjeb.github.io/Tic-tac-toe-stadium/.

## Security
The gateway writes here with a fine-grained GitHub token limited to this repo and "Contents: read and write". The token is typed into the gateway over serial and saved in its flash (NVS). It is never committed to any repo. If a gateway is lost, delete the token on GitHub.

## Licence
Code: MIT, see [LICENSE](LICENSE).
Data (everything in `data/`, the tournament files, `index.json` and `journal.json`): [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Use it freely, even commercially, and credit "kajjeb" with a link to this repository.
