// The arena, in 3D: the warrior's view. The camera stands on the arena floor behind
// the red fighter and looks across the board and up at the stands, like a
// gladiator walking into the arena. Fighters and fans are "chibi" figures:
// big heads, small bodies, built from simple shapes (no image files).
// The fans are original sci-fi types: space knights, desert nomads,
// spiky-haired brawlers, caped heroes, robots, aliens and manga pilots.
// Built with three.js (MIT). World is modelled z-up inside a turned group.
// Build: "npm run build" bundles this file and the parts of three.js it uses
// into js/arena3d.bundle.js, which the page loads (see README).
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

export function buildArena(canvas) {
  const TEAM = ["#ff5a4f", "#3fa8ff"]; // first player red, second blue (same as style.css)
  const TEAMC = [new THREE.Color(TEAM[0]), new THREE.Color(TEAM[1])];
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.fog = new THREE.Fog("#1a1430", 90, 220);
  const root = new THREE.Group(); root.rotation.x = -Math.PI / 2; scene.add(root);
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.1, ...extra });
  const glowM = (color) => new THREE.MeshBasicMaterial({ color });
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---- Light: dusk sky, floodlights and torches on the arena wall ---------
  scene.add(new THREE.HemisphereLight("#9fa8ff", "#3a2410", 0.9));
  const sun = new THREE.DirectionalLight("#ffe2b0", 2.2);
  sun.position.set(-40, 70, -30); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 10, far: 200 });
  scene.add(sun);

  // ---- Arena floor: sand with a painted ring -------------------------------
  const ring = (a, b, t) => { const c = Math.cos(t), s = Math.sin(t), e = 0.55;
    return [a * Math.sign(c) * Math.abs(c) ** e, b * Math.sign(s) * Math.abs(s) ** e]; };
  const ringPts = (a, b, n = 140) => Array.from({ length: n }, (_, i) => new THREE.Vector2(...ring(a, b, i / n * Math.PI * 2)));
  const sandTex = new THREE.CanvasTexture(sandCanvas()); sandTex.colorSpace = THREE.SRGBColorSpace;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 64), std("#ffffff", { map: sandTex, roughness: 1 }));
  floor.receiveShadow = true; root.add(floor);

  // ---- Stands: a tall wall, then steep tiers like an old amphitheatre ------
  const TIERS = 12, WALL = 5;
  const tierZ = (k) => WALL + k * 1.55, tierA = (k) => [31 + k * 1.95, 23 + k * 1.95];
  for (let k = 0; k < TIERS; k++) {
    const sh = new THREE.Shape(ringPts(...tierA(k + 1)));
    sh.holes.push(new THREE.Path(ringPts(...tierA(k)).reverse()));
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: tierZ(k), bevelEnabled: false, curveSegments: 1 }),
      [std(k % 2 ? "#6b5a4a" : "#7d6a56"), std(k === 0 ? "#4a3b30" : "#3d3140")]);
    m.castShadow = m.receiveShadow = true; root.add(m);
  }
  // Team banners hanging on the wall, torches between them.
  const flameTex = new THREE.CanvasTexture(radial("255,170,60"));
  const torches = [];
  for (let i = 0; i < 28; i++) {
    const t = (i + 0.5) / 28 * Math.PI * 2, [x, y] = ring(30.6, 22.6, t);
    if (i % 2 === 0) {
      const side = x < 0 ? 0 : 1;
      const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.15, 3.6), std(TEAM[side], { emissive: TEAMC[side], emissiveIntensity: 0.25 }));
      b.rotation.z = Math.atan2(x, -y); b.position.set(x * 0.985, y * 0.985, 3.0); root.add(b);   // faces the centre
      const em = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), glowM("#ffd54a"));
      em.position.set(x * 0.975, y * 0.975, 3.2); root.add(em);
    } else {
      const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      f.position.set(x * 0.98, y * 0.98, 5.6); f.scale.setScalar(2.2); root.add(f); torches.push(f);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 1.2, 6), std("#2b2b2b"));
      post.rotation.x = Math.PI / 2; post.position.set(x * 0.98, y * 0.98, 4.9); root.add(post);
    }
  }
  for (const [x, y] of [[-48, 40], [48, 40], [-48, -40], [48, -40]]) {   // floodlights on top
    const sp = new THREE.SpotLight("#fff0d0", 2200, 160, 0.5, 0.6, 1.6);
    sp.position.set(x, y, 34); sp.target.position.set(0, 0, 0); root.add(sp, sp.target);
    const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(radial("255,245,220")), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    g.position.set(x * 0.9, y * 0.9, 33); g.scale.setScalar(6); root.add(g);
  }

  // ---- Chibi figures ---------------------------------------------------------
  // A type is a list of parts. Each part has a shape, a colour slot and a
  // place on the figure (local z up, the figure faces +y).
  // Colour slots: A main, B second, S skin, H hair, G glow (unlit).
  const G = {
    box: (w, d, h) => new THREE.BoxGeometry(w, d, h),
    ball: (r) => new THREE.SphereGeometry(r, 12, 10),
    cap: (r, h) => new THREE.CapsuleGeometry(r, h, 3, 10).rotateX(Math.PI / 2),
    cone: (r, h) => new THREE.ConeGeometry(r, h, 10).rotateX(Math.PI / 2),
    rod: (r, h) => new THREE.CylinderGeometry(r, r, h, 6).rotateX(Math.PI / 2),
  };
  const part = (geo, slot, pos, extra = {}) => ({ geo, slot, pos, ...extra });
  const spikes = (slot, n, r, h, z) => Array.from({ length: n }, (_, i) => {
    const a = i / n * Math.PI * 2;
    return part(G.cone(0.16, h), slot, [Math.cos(a) * r, Math.sin(a) * r - 0.05, z], { rot: [Math.sin(a) * -0.7, Math.cos(a) * 0.7, 0] });
  });
  const TYPES = {
    knight: { A: ["#4b5a78", "#7a2b2b", "#2f4f3a", "#8a7a3a"], G: ["#ff4040", "#40d0ff"], parts: [
      part(G.box(0.8, 0.6, 0.8), "A", [0, 0, 0.45]), part(G.ball(0.26), "A", [-0.45, 0, 0.82]), part(G.ball(0.26), "A", [0.45, 0, 0.82]),
      part(G.box(0.72, 0.72, 0.7), "A", [0, 0, 1.28]), part(G.box(0.5, 0.06, 0.12), "G", [0, 0.37, 1.3]),
      part(G.box(0.08, 0.4, 0.35), "B", [0, -0.05, 1.75])] , B: ["#c8c8c8", "#ffd54a"] },
    nomad: { A: ["#c9a46b", "#8c6b45", "#5b4a3a"], S: ["#a8754f", "#6e4a33"], G: ["#4fc3ff"], parts: [
      part(G.cone(0.5, 1.05), "A", [0, 0, 0.52]), part(G.ball(0.44), "A", [0, -0.04, 1.22]), part(G.ball(0.32), "S", [0, 0.16, 1.2]),
      part(G.ball(0.07), "G", [-0.12, 0.45, 1.26]), part(G.ball(0.07), "G", [0.12, 0.45, 1.26]), part(G.box(0.34, 0.08, 0.14), "B", [0, 0.46, 1.08])],
      B: ["#2f2a26", "#4a4038"] },
    brawler: { A: ["#ff8a1f", "#2d5bd8", "#e8e8e8", "#7a1f1f"], S: ["#f1c9a5", "#d9a77b"], H: ["#111111", "#ffd21f", "#6a3cff"], parts: [
      part(G.cap(0.36, 0.3), "A", [0, 0, 0.5]), part(G.ball(0.46), "S", [0, 0, 1.25]), ...spikes("H", 6, 0.3, 0.6, 1.6),
      part(G.box(0.8, 0.55, 0.12), "B", [0, 0, 0.4])], B: ["#1a1a1a", "#2d5bd8"] },
    hero: { A: ["#2050c0", "#222222", "#7b1fa2", "#0a7d3b"], B: ["#c62828", "#ffd54a", "#111111"], S: ["#f1c9a5", "#a8754f"], H: ["#222", "#5a3a1a"], parts: [
      part(G.cap(0.36, 0.3), "A", [0, 0, 0.5]), part(G.box(0.85, 0.07, 1.05), "B", [0, -0.36, 0.62], { rot: [0.15, 0, 0] }),
      part(G.ball(0.46), "S", [0, 0, 1.25]), part(G.ball(0.47), "H", [0, -0.06, 1.33], { scale: [1, 1, 0.8] }),
      part(G.box(0.7, 0.06, 0.16), "B", [0, 0.42, 1.3]), part(G.box(0.26, 0.06, 0.2), "G", [0, 0.37, 0.6])], G: ["#ffd54a", "#ffffff"] },
    robot: { A: ["#b0b8c8", "#d8b040", "#6a7a8a", "#e06a3a"], G: ["#3affd8", "#ff3a5a"], parts: [
      part(G.box(0.8, 0.6, 0.8), "A", [0, 0, 0.45]), part(G.box(0.68, 0.62, 0.62), "A", [0, 0, 1.25]),
      part(G.box(0.46, 0.06, 0.12), "G", [0, 0.32, 1.3]), part(G.rod(0.03, 0.4), "A", [0, 0, 1.75]), part(G.ball(0.09), "G", [0, 0, 1.98]),
      part(G.box(0.3, 0.06, 0.3), "B", [0, 0.31, 0.5])], B: ["#333333", "#555555"] },
    alien: { A: ["#5a3d7a", "#2d6b5a", "#444444"], S: ["#7dd35a", "#9ad0c2", "#b58cff"], parts: [
      part(G.cap(0.34, 0.3), "A", [0, 0, 0.5]), part(G.ball(0.5), "S", [0, 0, 1.3], { scale: [1, 0.9, 1.15] }),
      part(G.ball(0.15), "B", [-0.19, 0.38, 1.32], { scale: [1.3, 0.5, 1] }), part(G.ball(0.15), "B", [0.19, 0.38, 1.32], { scale: [1.3, 0.5, 1] }),
      part(G.rod(0.03, 0.5), "S", [-0.2, 0, 1.9], { rot: [0, -0.4, 0] }), part(G.rod(0.03, 0.5), "S", [0.2, 0, 1.9], { rot: [0, 0.4, 0] })],
      B: ["#0a0a0a"] },
    pilot: { A: ["#fafafa", "#e53935", "#1e88e5", "#222222"], S: ["#f1c9a5", "#d9a77b"], H: ["#ff4fa3", "#3ad1ff", "#ffd21f", "#7c4dff", "#ff7a1f"], parts: [
      part(G.cap(0.34, 0.3), "A", [0, 0, 0.5]), part(G.ball(0.46), "S", [0, 0, 1.25]),
      part(G.ball(0.5), "H", [0, -0.08, 1.34], { scale: [1.08, 1.05, 0.95] }), part(G.box(0.78, 0.16, 0.22), "H", [0, 0.36, 1.55]),
      part(G.box(0.13, 0.04, 0.2), "B", [-0.16, 0.45, 1.2]), part(G.box(0.13, 0.04, 0.2), "B", [0.16, 0.45, 1.2])], B: ["#1a1a40"] },
  };
  const TYPE_NAMES = Object.keys(TYPES);

  // Fans: random type, random colours from that type's lists, some wave a flag.
  const fans = [];
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  for (let k = 0; k < TIERS; k++) {
    const n = 120 + k * 10;
    for (let i = 0; i < n; i++) {
      if (Math.random() < 0.05) continue;
      const t = (i + 0.5) / n * Math.PI * 2, [ax, ay] = tierA(k), [bx, by] = tierA(k + 1);
      const [x, y] = ring((ax + bx) / 2 + 0.2, (ay + by) / 2 + 0.2, t);
      const type = TYPES[pick(TYPE_NAMES)], side = x < 0 ? 0 : 1;
      fans.push({ x, y, z: tierZ(k), t, type, side, yaw: Math.atan2(x, -y),
        flag: Math.random() < 0.18, phase: Math.random() * 6.28, speed: 4 + Math.random() * 4,
        col: { A: pick(type.A), B: pick(type.B || ["#222"]), S: pick(type.S || ["#f1c9a5"]), H: pick(type.H || ["#222"]), G: pick(type.G || ["#fff"]) } });
    }
  }
  // One instanced mesh per part of each type, so the whole crowd is ~50 draw calls.
  const SCALE = 1.25, groups = [], partMat = new THREE.Matrix4(), tmp = new THREE.Object3D();
  const localOf = (p) => { tmp.position.set(...p.pos); tmp.rotation.set(...(p.rot || [0, 0, 0])); tmp.scale.set(...(p.scale || [1, 1, 1])); tmp.updateMatrix(); return tmp.matrix.clone(); };
  const flagParts = [part(G.rod(0.04, 1.6), "P", [0.55, 0.1, 1.4]), part(G.box(0.06, 0.8, 0.5), "T", [0.55, 0.5, 1.95])];
  const addGroup = (owners, p) => {
    if (!owners.length) return;
    const m = new THREE.InstancedMesh(p.geo, p.slot === "G" ? glowM("#ffffff") : std("#ffffff"), owners.length);
    owners.forEach((f, i) => m.setColorAt(i, new THREE.Color(p.slot === "T" ? TEAM[f.side] : p.slot === "P" ? "#ddd" : f.col[p.slot])));
    m.castShadow = p.slot === "A"; root.add(m);
    groups.push({ mesh: m, owners, local: localOf(p), isFlag: p.slot === "T", slot: p.slot });
  };
  for (const type of Object.values(TYPES)) {
    const owners = fans.filter((f) => f.type === type);
    for (const p of type.parts) addGroup(owners, p);
  }
  for (const p of flagParts) addGroup(fans.filter((f) => f.flag), p);

  // ---- Fighters: two big chibis on the arena floor -------------------------
  function fighter(team) {
    const g = new THREE.Group(), c = TEAM[team], m = std(c, { metalness: 0.4, roughness: 0.45 });
    const dark = std("#2a2f3a", { metalness: 0.6, roughness: 0.4 }), skin = std(team ? "#d9a77b" : "#f1c9a5");
    const add = (geo, mat, x, y, z, rot) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); if (rot) o.rotation.set(...rot); o.castShadow = true; g.add(o); return o; };
    add(G.cap(0.42, 0.35), m, 0, 0, 0.62);                                  // armoured body
    add(G.box(0.95, 0.65, 0.18), dark, 0, 0, 0.48);                         // belt
    add(G.ball(0.3), m, -0.52, 0, 1.0); add(G.ball(0.3), m, 0.52, 0, 1.0);  // shoulder plates
    add(G.cap(0.14, 0.4), dark, -0.25, 0, 0.12); add(G.cap(0.14, 0.4), dark, 0.25, 0, 0.12); // legs
    add(G.ball(0.55), skin, 0, 0, 1.55);                                    // big chibi head
    if (team === 0) {    // red: crested helmet and a round shield
      add(new THREE.SphereGeometry(0.58, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), dark, 0, 0, 1.6);
      add(G.box(0.14, 0.95, 0.45), m, 0, -0.05, 2.25);
      add(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 18), m, -0.72, 0.25, 0.75, [0, 0, Math.PI / 2]).rotation.set(0, 0, 0.3);
    } else {             // blue: visor helmet and a cape
      add(G.box(1.1, 1.05, 0.55), dark, 0, -0.04, 1.85);
      add(G.box(0.85, 0.08, 0.2), glowM("#7ff3ff"), 0, 0.53, 1.7);
      add(G.box(1.0, 0.08, 1.2), m, 0, -0.46, 0.75, [0.18, 0, 0]);
    }
    const staff = add(G.rod(0.06, 2.4), glowM(team ? "#7ff3ff" : "#ffb070"), 0.7, 0.15, 1.0);
    g.userData.staff = staff;
    g.scale.setScalar(1.7); root.add(g);
    const label = nameSprite(); label.position.set(0, 0, 3.2); label.scale.set(3.2, 0.8, 1); label.visible = team === 1; g.add(label); // red needs no label: the camera stands behind red
    g.userData.label = label;
    return g;
  }
  const fighters = [fighter(0), fighter(1)];
  fighters[0].position.set(-4.5, -10.5, 0); fighters[0].rotation.z = 0;           // faces +y, towards the board
  fighters[1].position.set(3.5, 10.5, 0); fighters[1].rotation.z = Math.PI;
  const anim = [{ jump: 0, cheer: 0, slump: 0 }, { jump: 0, cheer: 0, slump: 0 }];


  // ---- Sculpted characters (models/*.glb, made with Meshy AI) ---------------
  // The simple shapes above show at once; these models replace them when they
  // have loaded. If a file is missing the simple shapes stay, so the page
  // never breaks. GLB = binary glTF, the standard 3D model file for the web.
  // The files are compressed with meshopt, so the loader needs its decoder.
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const loadModel = (name) => new Promise((ok) => loader.load(`models/${name}.glb`, ok, undefined, () => ok(null)));
  // glTF is y-up and faces +z; this stadium is z-up and figures face +y.
  const YUP_TO_ZUP = new THREE.Matrix4().makeRotationZ(Math.PI).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
  const CROWD_MODELS = ["space_knight", "desert_nomad", "spiky_brawler", "caped_hero", "robot_fan", "alien_fan", "manga_pilot"];
  const FIG_H = 2.0;   // height of a crowd figure before SCALE, same as the simple chibis

  // The shapes stay hidden while the models load (no flash of the old look),
  // and come back only for what fails to load. Flags wait for the crowd.
  const shapeGroups = groups.slice();
  for (const gr of shapeGroups) gr.mesh.visible = false;
  const fighterShapes = (g, on) => { for (const c of g.children) if (c !== g.userData.label) c.visible = on; };
  fighters.forEach((g) => fighterShapes(g, false));

  Promise.all(CROWD_MODELS.map((n) => loadModel("crowd_" + n))).then((models) => {
    const kinds = [];
    for (const gltf of models) {
      if (!gltf) continue;
      let mesh = null; gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse((o) => { if (o.isMesh && !mesh) mesh = o; });
      if (!mesh) continue;
      // Bake the model's own placement, turn it z-up, stand it on z = 0 at FIG_H tall.
      // The compressed files store positions as small integers; turn them back
      // into plain floats first, or moving the points would clip them.
      const geo = new THREE.BufferGeometry();
      for (const [key, a] of Object.entries(mesh.geometry.attributes)) {
        const f = new Float32Array(a.count * a.itemSize);
        for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = a.getComponent(i, c);
        geo.setAttribute(key, new THREE.BufferAttribute(f, a.itemSize));
      }
      geo.setIndex(mesh.geometry.index);
      geo.applyMatrix4(mesh.matrixWorld).applyMatrix4(YUP_TO_ZUP);
      geo.computeBoundingBox(); const b = geo.boundingBox, k = FIG_H / (b.max.z - b.min.z);
      geo.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -b.min.z).scale(k, k, k);
      kinds.push({ geo, mat: mesh.material });
    }
    for (const gr of shapeGroups) gr.mesh.visible = gr.slot === "P" || gr.slot === "T";   // flags
    if (!kinds.length) { for (const gr of shapeGroups) gr.mesh.visible = true; return; }   // no models: shapes
    // Only fans the camera can see get a model; the stand behind the camera stays empty.
    const seen = fans.filter((f) => f.y > -12);
    kinds.forEach((kd, n) => {
      const owners = seen.filter((f, i) => i % kinds.length === n);
      const m = new THREE.InstancedMesh(kd.geo, kd.mat, owners.length);
      root.add(m); groups.push({ mesh: m, owners, local: new THREE.Matrix4(), isFlag: false });
    });
  });

  // Fighters: rigged models with animation clips. Clips are picked by name;
  // Walking is used for a move, and Idle / Victory / Defeat when they exist.
  const mixers = [null, null], clips = [{}, {}], FIGHTER_TURN = [Math.PI, Math.PI];
  ["fighter_red", "fighter_blue"].forEach((name, s) => loadModel(name).then((gltf) => {
    if (!gltf) { fighterShapes(fighters[s], true); return; }
    const g = fighters[s], model = gltf.scene;
    const box = new THREE.Box3().setFromObject(model), k = (FIG_H * 1.15) / (box.max.y - box.min.y);
    model.scale.setScalar(k); model.position.y = -box.min.y * k;
    model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    const turn = new THREE.Group();
    // glTF figures face +z; once stood up they face -y, so turn them round.
    turn.rotation.z = FIGHTER_TURN[s];
    const up = new THREE.Group(); up.rotation.x = Math.PI / 2;       // y-up model in this z-up world
    up.add(model); turn.add(up);
    g.add(turn);
    const mixer = new THREE.AnimationMixer(model); mixers[s] = mixer;
    for (const clip of gltf.animations) clips[s][clip.name.toLowerCase()] = mixer.clipAction(clip);
    pose(s, "idle");
  }));
  // Plays one clip on fighter s; with no clip of that name, Walking stands still.
  function pose(s, name, speed = 1) {
    const c = clips[s]; if (!mixers[s]) return;
    const want = c[name] || (name === "victory" && c.running) || c.walking || Object.values(c)[0];
    if (!want) return;
    for (const a of Object.values(c)) if (a !== want) a.fadeOut(0.2);
    // A fall ("defeat") plays once and stays down; the others loop.
    want.setLoop(name === "defeat" ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    want.clampWhenFinished = name === "defeat";
    want.reset().fadeIn(0.2).play();
    want.timeScale = c[name] ? speed : name === "idle" || name === "defeat" ? 0 : speed;
  }

  // ---- Board on the floor between them --------------------------------------
  const CELL = 3.6, BH = 0.5;
  const plat = new THREE.Mesh(G.box(12, 12, BH), std("#1d2a45", { metalness: 0.3 })); plat.position.z = BH / 2;
  plat.receiveShadow = plat.castShadow = true; root.add(plat);
  const gridM = glowM("#e8ecff");
  for (let i = 1; i < 3; i++) {
    const o = -1.5 * CELL + i * CELL;
    const a = new THREE.Mesh(G.box(0.2, 3 * CELL - 0.6, 0.08), gridM); a.position.set(o, 0, BH + 0.04);
    const b = new THREE.Mesh(G.box(3 * CELL - 0.6, 0.2, 0.08), gridM); b.position.set(0, o, BH + 0.04); root.add(a, b);
  }
  const cellXY = (i) => [((i % 3) - 1) * CELL, (1 - Math.floor(i / 3)) * CELL];
  const pieceM = TEAMC.map((c) => std(c, { emissive: c, emissiveIntensity: 0.6 }));
  const pieces = [];
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1, 12), glowM("#ffd54a")); beam.visible = false; root.add(beam);

  // Flashes and confetti, as in option B.
  const flashTex = new THREE.CanvasTexture(radial("255,255,255"));
  const flashes = Array.from({ length: 24 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.visible = false; root.add(s); return { s, life: 0 }; });
  const CONF = 500, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.45, 0.28), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CONF);
  const confS = Array.from({ length: CONF }, () => ({ alive: false })); root.add(conf);
  for (let i = 0; i < CONF; i++) { tmp.position.set(0, 0, -50); tmp.rotation.set(0, 0, 0); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); conf.setMatrixAt(i, tmp.matrix); conf.setColorAt(i, TEAMC[0]); }

  // ---- Camera: over the red fighter's shoulder, looking around the stands ---
  const camera = new THREE.PerspectiveCamera(52, 1, 0.5, 600);
  let lookX = 0;
  canvas.addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); lookX = ((e.clientX - r.left) / r.width - 0.5) * 2; });
  canvas.addEventListener("pointerleave", () => { lookX = 0; });
  function resize() {
    const r = canvas.parentElement.getBoundingClientRect();
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
  }
  addEventListener("resize", resize); resize();
  const toWorld = (x, y, z) => new THREE.Vector3(x, z, -y);   // z-up model -> three.js y-up

  let excite = 0.2, wave = -1, waveLeft = 0, winCells = null;
  const clock = new THREE.Clock(), fanM = new THREE.Matrix4(), q = new THREE.Quaternion(), zAxis = V(0, 0, 1), sc = V(SCALE, SCALE, SCALE);
  function tick() {
    const dt = Math.min(0.1, clock.getDelta()), t = clock.elapsedTime;
    // Crowd: bounce with the excitement, stand up for the wave, flags swing.
    for (const f of fans) {
      let lift = Math.max(0, Math.sin(t * f.speed + f.phase)) * 0.6 * excite;
      if (wave >= 0) { const d = Math.abs(((f.t - wave + 9.42) % 6.283) - 3.14); if (d < 0.3) lift = Math.max(lift, 1.1 * (1 - d / 0.3)); }
      f.lift = lift;
    }
    for (const gr of groups) {
      gr.owners.forEach((f, i) => {
        // Flag fans turn a little from side to side as they wave.
        q.setFromAxisAngle(zAxis, f.yaw + (f.flag ? Math.sin(t * 3 + f.phase) * 0.3 : 0));
        fanM.compose(V(f.x, f.y, f.z + f.lift), q, sc).multiply(gr.local);
        gr.mesh.setMatrixAt(i, fanM);
      });
      gr.mesh.instanceMatrix.needsUpdate = true;
    }
    // Fighters: idle breathing, a hop when they play, cheering or slumping at the end.
    fighters.forEach((g, s) => {
      const a = anim[s];
      a.jump = Math.max(0, a.jump - dt * 2.2);
      // With real Victory / Defeat clips the model does the acting, so the
      // simple bounce and lean only run for the shape fighters.
      const acted = !!clips[s].victory;
      const hop = Math.sin(a.jump * Math.PI) * 1.4 + (a.cheer > 0 && !acted ? Math.abs(Math.sin(t * 7)) * 1.2 : 0);
      a.cheer = Math.max(0, a.cheer - dt);
      g.position.z = hop + Math.sin(t * 2 + s) * 0.05;
      g.rotation.x = a.slump > 0 && !acted ? -0.25 : 0; a.slump = Math.max(0, a.slump - dt);
      g.userData.staff.rotation.y = a.cheer > 0 ? Math.sin(t * 10) * 0.6 : 0.2;
      if (mixers[s]) mixers[s].update(dt);
      if (a.until && t > a.until) { a.until = 0; pose(s, "idle"); }   // back to idle after a clip
    });
    for (const p of pieces) {
      p.vz -= 40 * dt; p.z += p.vz * dt;
      if (p.z < 0) { p.z = 0; p.vz = Math.abs(p.vz) > 4 ? -p.vz * 0.35 : 0; }
      p.obj.position.z = BH + p.z; p.obj.rotation.z = p.spin * p.z;
    }
    if (winCells) beam.material.color.setHSL(0.13, 1, 0.55 + 0.15 * Math.sin(t * 10));
    for (const f of torches) f.scale.setScalar(2.0 + Math.random() * 0.5);
    if (Math.random() < excite * 0.9) {
      const fl = flashes.find((x) => x.life <= 0), f = fans[Math.floor(Math.random() * fans.length)];
      if (fl) { fl.life = 1; fl.s.position.set(f.x, f.y, f.z + 2.6); fl.s.visible = true; }
    }
    for (const fl of flashes) if (fl.life > 0) { fl.life -= dt * 8; fl.s.scale.setScalar(1 + 3 * fl.life); if (fl.life <= 0) fl.s.visible = false; }
    let used = false;
    confS.forEach((c, i) => {
      if (!c.alive) return; used = true;
      c.vz = Math.max(-3, c.vz - 9 * dt); c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.r += c.vr * dt;
      if (c.z < 0) c.alive = false;
      tmp.position.set(c.x, c.y, c.alive ? c.z : -50); tmp.rotation.set(c.r, c.r * 0.7, c.r * 0.3); tmp.updateMatrix(); conf.setMatrixAt(i, tmp.matrix);
    });
    if (used) conf.instanceMatrix.needsUpdate = true;
    excite = Math.max(0.2, excite * 0.992);
    if (wave >= 0) { wave += 3 * dt; if (wave > 6.283) { wave = 0; if (--waveLeft <= 0) wave = -1; } }
    // Over-the-shoulder camera; it slowly looks around the stands (or follows the mouse).
    const look = lookX || Math.sin(t * 0.13) * 0.8;
    camera.position.copy(toWorld(-11 + look * 2, -21, 8.5));
    camera.lookAt(toWorld(look * 15, 14, 5 + Math.sin(t * 0.21) * 1.2));
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  function confetti(team) {
    confS.forEach((c, i) => {
      Object.assign(c, { alive: true, x: (Math.random() - 0.5) * 30, y: (Math.random() - 0.5) * 30, z: 14 + Math.random() * 10,
        vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8, vz: 4 + Math.random() * 4, r: Math.random() * 6, vr: (Math.random() - 0.5) * 12 });
      conf.setColorAt(i, Math.random() < 0.75 ? TEAMC[team] : new THREE.Color("#ffd54a"));
    });
    conf.instanceColor.needsUpdate = true;
  }
  function makePiece(mark, team) {
    const g = new THREE.Group(), m = pieceM[team];
    if (mark === "x") for (const r of [Math.PI / 4, -Math.PI / 4]) {
      const bar = new THREE.Mesh(G.box(3.0, 0.65, 0.8), m); bar.rotation.z = r; bar.position.z = 0.4; bar.castShadow = true; g.add(bar);
    } else { const tor = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.34, 14, 32), m); tor.position.z = 0.4; tor.castShadow = true; g.add(tor); }
    return g;
  }

  // Hooks called by js/stadium.js while it replays a tournament.
  return {
    names(n) { n.forEach((text, s) => drawName(fighters[s].userData.label, text, TEAM[s])); },
    reset() { for (const p of pieces) root.remove(p.obj); pieces.length = 0; beam.visible = false; winCells = null; },
    move(cell, mark, team) {
      const obj = makePiece(mark, team), [x, y] = cellXY(cell); obj.position.set(x, y, 0); root.add(obj);
      pieces.push({ obj, z: 10, vz: 0, spin: (Math.random() - 0.5) * 0.6 }); anim[team].jump = 1;
      pose(team, "walking"); anim[team].until = clock.elapsedTime + 0.7; excite = Math.min(1, excite + 0.08);
    },
    win(cells, team) {
      excite = 1; winCells = cells; anim[team].cheer = 2.4; anim[1 - team].slump = 2.4;
      pose(team, "victory"); pose(1 - team, "defeat"); anim[team].until = anim[1 - team].until = clock.elapsedTime + 2.4;
      if (Math.random() < 0.4) { wave = 0; waveLeft = 1; }
      if (cells) {
        const a = V(...cellXY(cells[0]), BH + 1.4), b = V(...cellXY(cells[2]), BH + 1.4);
        beam.position.copy(a).add(b).multiplyScalar(0.5); beam.scale.set(1, a.distanceTo(b) + 2.4, 1);
        beam.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); beam.visible = true;
      }
      confetti(team);
    },
    draw() { excite = 0.45; },
    score() {},
    end(team) { excite = 1; if (team !== null) { wave = 0; waveLeft = 3; anim[team].cheer = 8; confetti(team); pose(team, "victory"); anim[team].until = clock.elapsedTime + 8; } },
  };

  function nameSprite() {
    const c = document.createElement("canvas"); c.width = 256; c.height = 64;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })); s.userData.c = c; return s;
  }
  function drawName(s, text, col) {
    const c = s.userData.c, g = c.getContext("2d");
    g.clearRect(0, 0, 256, 64); g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(28, 8, 200, 48);
    g.fillStyle = col; g.font = "bold 34px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(text.toUpperCase(), 128, 33); s.material.map.needsUpdate = true;
  }
  function sandCanvas() {
    const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d");
    g.fillStyle = "#c8a46e"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? "90,60,30" : "255,235,190"},${Math.random() * 0.25})`; g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); }
    g.strokeStyle = "rgba(120,70,30,0.55)"; g.lineWidth = 6;
    g.beginPath(); g.ellipse(256, 256, 150, 150 * 0.8, 0, 0, 6.283); g.stroke();
    g.beginPath(); g.ellipse(256, 256, 230, 230 * 0.8, 0, 0, 6.283); g.stroke();
    return c;
  }
  function skyTexture() {
    const c = document.createElement("canvas"); c.width = 16; c.height = 256; const g = c.getContext("2d");
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "#0b0a26"); gr.addColorStop(0.55, "#3b2a6a"); gr.addColorStop(0.8, "#c8587a"); gr.addColorStop(1, "#ffb26b");
    g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
  }
  function radial(rgb) {
    const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.35, `rgba(${rgb},0.5)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c;
  }
}
