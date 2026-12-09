# Preview: four 3D looks for the stadium

Prototypes to choose from (step 1g). They replay the sample tournament with a
smaller page frame (scoreboard, arena, announcer); the chosen one then moves
into the real page. Open `index.html` through a web server or directly as a file.

| File | What it is |
|---|---|
| `a-canvas.html`, `a-canvas.js` | Option A: perspective drawing on a 2D canvas, no library. |
| `b-three.html`, `c-three.html` | Options B and C: same 3D scene, two looks. |
| `stadium3d.src.js` | Source of B and C (readable). |
| `stadium3d.bundle.js` | `stadium3d.src.js` plus the parts of three.js it uses (r187, MIT), built with esbuild: `esbuild stadium3d.src.js --bundle --minify --format=iife --global-name=Stadium3D`. |
| `d-floor.html`, `floor.src.js`, `floor.bundle.js` | Option D: floor-level view with chibi figures; bundle built the same way with `--global-name=FloorView`. |
| `shared/` | Replay clock, page frame, copies of `js/lines.js` and the sample data. |
| `img/` | Screenshots for the chooser page. |
