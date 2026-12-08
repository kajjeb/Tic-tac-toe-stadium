# Tic Tac Toe Stadium

The results site for Project 1 of [NeuroEvo](https://github.com/kajjeb/NeuroEvo): two ESP32-S3 player nodes, each running a small neural network that keeps evolving, play tic-tac-toe tournaments refereed by an ESP32-S3 gateway over ESP-NOW. After every tournament the gateway sends one JSON file here, and this site replays it in a stadium with a live crowd.

All art is drawn in code (`js/stadium.js`, HTML canvas). There are no image files and nothing taken from other games.

## How it works
1. The gateway finishes a tournament, joins the WiFi router and writes one file, `data/YYYY/MM/DD/HH.json`, through the GitHub Contents API.
2. (Coming next) a GitHub Action updates `data/index.json` and the RSS feed.
3. GitHub Pages serves the site; the page reads `data/index.json`, then the latest tournament file, and replays it.

There is no server and no database. The data format is in [doc/data-format.md](doc/data-format.md).

## Files
| Path | What it is |
|---|---|
| `index.html`, `style.css` | The page and its colours. |
| `js/stadium.js` | Draws the stands, crowd, pitch and board, and replays the games. |
| `js/lines.js` | Announcer and interview lines, written in advance; the results pick one. |
| `data/` | Tournament files from the gateway, plus `index.json`. The first file is a sample (`"sample": true`). |
| `doc/data-format.md` | Every field of a tournament file. |

## See it on your PC
The page loads JSON files, which browsers refuse from a plain file. Start a small web server in this folder:
```
python -m http.server 8000
```
then open http://localhost:8000.

## Turn on GitHub Pages (once)
Settings → Pages → Source: "Deploy from a branch", branch `main`, folder `/ (root)`. The site appears at https://kajjeb.github.io/Tic-tac-toe-stadium/.

## Security
The gateway writes here with a fine-grained GitHub token limited to this repo and "Contents: read and write". The token is typed into the gateway over serial and saved in its flash (NVS). It is never committed to any repo. If a gateway is lost, delete the token on GitHub.

## Licence
MIT, see [LICENSE](LICENSE).
