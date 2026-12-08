# Tic Tac Toe Stadium

The results site for Project 1 of [NeuroEvo](https://github.com/kajjeb/NeuroEvo): two ESP32-S3 player nodes, each running a small neural network that keeps evolving, play tic-tac-toe tournaments refereed by an ESP32-S3 gateway over ESP-NOW. After every tournament the gateway sends one JSON file here, and this site replays it in a stadium with a live crowd.

The arena is 3D, seen from the sand behind the red fighter: the board, the blue rival, and steep stands full of chibi fans (original sci-fi types: space knights, desert nomads, spiky-haired brawlers, caped heroes, robots, aliens, manga pilots). All art is built in code from simple shapes with [three.js](https://threejs.org) (MIT). There are no image files and nothing taken from other games or films.

## How it works
1. The gateway finishes a tournament, joins the WiFi router and writes one file, `data/YYYY/MM/DD/HH.json`, through the GitHub Contents API.
2. (Coming next) a GitHub Action updates `data/index.json` and the RSS feed.
3. GitHub Pages serves the site; the page reads `data/index.json`, then the latest tournament file, and replays it.

There is no server and no database. The data format is in [doc/data-format.md](doc/data-format.md).

## Files
| Path | What it is |
|---|---|
| `index.html`, `style.css` | The page and its colours. |
| `js/stadium.js` | Loads the latest tournament, replays the games, fills the scoreboard, cards and interview. |
| `js/arena3d.js` | The 3D arena: fighters, crowd, board, lights. Readable source. |
| `js/arena3d.bundle.js` | `arena3d.js` plus the parts of three.js it uses, minified. This is what the page loads. Rebuild it after changing `arena3d.js` (below). |
| `package.json` | Pins three.js and esbuild (the bundler) for the rebuild. |
| `js/lines.js` | Announcer and interview lines, written in advance; the results pick one. |
| `data/` | Tournament files from the gateway, plus `index.json`. The first file is a sample (`"sample": true`). |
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

## Turn on GitHub Pages (once)
Settings → Pages → Source: "Deploy from a branch", branch `main`, folder `/ (root)`. The site appears at https://kajjeb.github.io/Tic-tac-toe-stadium/.

## Security
The gateway writes here with a fine-grained GitHub token limited to this repo and "Contents: read and write". The token is typed into the gateway over serial and saved in its flash (NVS). It is never committed to any repo. If a gateway is lost, delete the token on GitHub.

## Licence
MIT, see [LICENSE](LICENSE).
