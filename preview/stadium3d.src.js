// Options B and C: a real 3D stadium built with three.js (MIT licence).
// One scene, two looks: "hd" (B) is a smooth night match with shadows and an
// orbiting camera; "retro" (C) renders the same scene at low resolution with
// flat colours and a fixed isometric camera, like a 1990s console arena.
// The stadium is modelled with z up (like option A) inside a group that is
// turned to three.js's y-up world.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export function buildStadium(canvas, style) {
  const retro = style === "retro";
  const TEAMC = [new THREE.Color(TEAM[0]), new THREE.Color(TEAM[1])];
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !retro });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = retro ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
  if (!retro) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; }
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(retro ? "#2a1b4a" : "#060a1a");
  scene.fog = new THREE.Fog(scene.background, 140, 260);
  const root = new THREE.Group(); root.rotation.x = -Math.PI / 2; scene.add(root);

  // Materials: standard (lit, smooth) for B, Lambert with flat shading for C.
  const mat = (color, extra = {}) => retro
    ? new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra })
    : new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, ...extra });

  // ---- Lights ----------------------------------------------------------------
  scene.add(new THREE.HemisphereLight(retro ? "#c9b8ff" : "#8ea2ff", "#20130a", retro ? 1.4 : 0.7));
  const sun = new THREE.DirectionalLight("#fff2d0", retro ? 2.2 : 2.4);
  sun.position.set(-50, 90, 40); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 250 });
  scene.add(sun);

  // ---- Ground and pitch ---------------------------------------------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat("#10162a"));
  ground.receiveShadow = true; root.add(ground);
  const pitchTex = new THREE.CanvasTexture(drawPitchTexture());
  pitchTex.colorSpace = THREE.SRGBColorSpace; pitchTex.anisotropy = 8;
  if (retro) pitchTex.magFilter = pitchTex.minFilter = THREE.NearestFilter;
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(52, 34), mat("#ffffff", { map: pitchTex }));
  pitch.position.z = 0.02; pitch.receiveShadow = true; root.add(pitch);

  // ---- Stands: stacked rings, each a step higher than the last ------------
  const TIERS = 9;
  const tierZ = (k) => 1.4 + k * 1.15;
  const tierA = (k) => [27 + k * 1.7, 18.5 + k * 1.7];
  const ring = (a, b, t) => {
    const c = Math.cos(t), s = Math.sin(t), e = 0.45;
    return [a * Math.sign(c) * Math.abs(c) ** e, b * Math.sign(s) * Math.abs(s) ** e];
  };
  const ringShape = (a, b, n = 120) => Array.from({ length: n }, (_, i) => new THREE.Vector2(...ring(a, b, i / n * Math.PI * 2)));
  for (let k = 0; k < TIERS; k++) {
    const shape = new THREE.Shape(ringShape(...tierA(k + 1)));
    shape.holes.push(new THREE.Path(ringShape(...tierA(k)).reverse()));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: tierZ(k), bevelEnabled: false, curveSegments: 1 });
    const m = new THREE.Mesh(geo, [mat(k % 2 ? "#3a4775" : "#44528a"), mat(retro ? "#241f45" : "#1b2240")]);
    m.castShadow = m.receiveShadow = true; root.add(m);
  }
  // Roof edge: a thin coloured band around the top of the bowl, half red, half blue.
  for (let s = 0; s < 2; s++) {
    const [a, b] = tierA(TIERS), pts = [];
    for (let i = 0; i <= 60; i++) { const t = Math.PI / 2 + s * Math.PI + i / 60 * Math.PI; pts.push(new THREE.Vector3(...ring(a, b, t), 0)); }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.45, 6),
      mat(TEAM[s], { emissive: TEAMC[s], emissiveIntensity: 0.35 }));
    tube.position.z = tierZ(TIERS - 1) + 0.6; root.add(tube);
  }

  // ---- Crowd: two instanced meshes (bodies and heads), one entry per fan ----
  const fans = [];
  const extra = ["#f2f2f2", "#ffd54a", "#7ddc6b", "#c58cff"], skins = ["#f1c9a5", "#d9a77b", "#a8754f", "#6e4a33"];
  for (let k = 0; k < TIERS; k++) {
    const n = 150 + k * 14;
    for (let i = 0; i < n; i++) {
      if (Math.random() < 0.07) continue;
      const t = (i + 0.5) / n * Math.PI * 2, [ax, ay] = tierA(k), [bx, by] = tierA(k + 1);
      const [x, y] = ring((ax + bx) / 2 + 0.2, (ay + by) / 2 + 0.2, t), side = x < 0 ? 0 : 1;
      fans.push({ x, y, z: tierZ(k), t, phase: Math.random() * 6.28, speed: 4 + Math.random() * 4,
        shirt: Math.random() < 0.72 ? TEAM[side] : extra[Math.floor(Math.random() * 4)],
        skin: skins[Math.floor(Math.random() * 4)] });
    }
  }
  const bodyGeo = retro ? new THREE.BoxGeometry(0.7, 0.5, 0.9) : new THREE.CapsuleGeometry(0.3, 0.45, 3, 8);
  if (!retro) bodyGeo.rotateX(Math.PI / 2);
  const headGeo = retro ? new THREE.BoxGeometry(0.42, 0.42, 0.42) : new THREE.SphereGeometry(0.23, 10, 8);
  const bodies = new THREE.InstancedMesh(bodyGeo, mat("#ffffff"), fans.length);
  const heads = new THREE.InstancedMesh(headGeo, mat("#ffffff"), fans.length);
  fans.forEach((f, i) => { bodies.setColorAt(i, new THREE.Color(f.shirt)); heads.setColorAt(i, new THREE.Color(f.skin)); });
  bodies.castShadow = true; root.add(bodies, heads);
  const tmp = new THREE.Object3D();

  // ---- Board in the middle: a raised platform with pieces that drop in -----
  const CELL = 4.4, BOARD_H = 1.5;
  const plat = new THREE.Mesh(new THREE.BoxGeometry(15.4, 15.4, BOARD_H), mat("#1d2a45"));
  plat.position.z = BOARD_H / 2; plat.castShadow = plat.receiveShadow = true; root.add(plat);
  const gridMat = mat("#e8ecff", { emissive: new THREE.Color("#e8ecff"), emissiveIntensity: 0.4 });
  for (let i = 1; i < 3; i++) {
    const o = -1.5 * CELL + i * CELL;
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3 * CELL - 0.8, 0.12), gridMat); a.position.set(o, 0, BOARD_H + 0.06);
    const b = new THREE.Mesh(new THREE.BoxGeometry(3 * CELL - 0.8, 0.28, 0.12), gridMat); b.position.set(0, o, BOARD_H + 0.06);
    root.add(a, b);
  }
  const cellXY = (i) => [((i % 3) - 1) * CELL, (1 - Math.floor(i / 3)) * CELL];
  const pieceMat = TEAMC.map((c) => mat(c, { emissive: c, emissiveIntensity: retro ? 0.25 : 0.45 }));
  const pieces = [];
  function makePiece(mark, team) {
    const grp = new THREE.Group(), m = pieceMat[team];
    if (mark === "x") {
      for (const r of [Math.PI / 4, -Math.PI / 4]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.75, 0.9), m); bar.rotation.z = r; bar.position.z = 0.35;
        bar.castShadow = true; grp.add(bar);
      }
    } else {
      const tor = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.38, retro ? 6 : 14, retro ? 12 : 32), m);
      tor.position.z = 0.35; tor.castShadow = true; grp.add(tor);
    }
    return grp;
  }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1, 12),
    new THREE.MeshBasicMaterial({ color: "#ffd54a" }));
  beam.visible = false; root.add(beam);

  // ---- Floodlight towers, light glow and the big screen ---------------------
  const glowTex = new THREE.CanvasTexture(radial());
  // Retro uses a diagonal camera, so its towers stand mid-side instead of in
  // the corners, where the nearest one would hide the pitch.
  const towerXY = retro ? [[-53, 0], [53, 0], [0, -45]] : [[-45, -36], [45, -36], [45, 36], [-45, 36]];
  for (const [x, y] of towerXY) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.7, 26, 8), mat("#59607d"));
    pole.rotation.x = Math.PI / 2; pole.position.set(x, y, 13); pole.castShadow = true; root.add(pole);
    const head = new THREE.Mesh(new THREE.BoxGeometry(6, 1, 3.5), mat("#fff6d8", { emissive: new THREE.Color("#fff3c0"), emissiveIntensity: 1.5 }));
    head.position.set(x, y, 27); head.lookAt(new THREE.Vector3(0, 0, 0).applyMatrix4(root.matrixWorld)); root.add(head);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: "#fff0c0", blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    glow.scale.setScalar(retro ? 9 : 13); glow.position.set(x, y, 27); root.add(glow);
    const spot = new THREE.SpotLight("#fff2cc", retro ? 600 : 900, 150, 0.45, 0.6, 1.6);
    spot.position.set(x, y, 27); spot.target.position.set(0, 0, 0); root.add(spot, spot.target);
  }
  const screenCv = document.createElement("canvas"); screenCv.width = 512; screenCv.height = 160;
  const screenTex = new THREE.CanvasTexture(screenCv); screenTex.colorSpace = THREE.SRGBColorSpace;
  if (retro) screenTex.magFilter = THREE.NearestFilter;
  const yS = tierA(TIERS)[1] + 2, zS = tierZ(TIERS - 1) + 6;
  const frameM = new THREE.Mesh(new THREE.BoxGeometry(23, 1, 8), mat("#2b3152")); frameM.position.set(0, yS + 0.5, zS); root.add(frameM);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(21.5, 6.7), new THREE.MeshBasicMaterial({ map: screenTex }));
  screen.rotation.x = Math.PI / 2; screen.position.set(0, yS - 0.05, zS); root.add(screen); // faces the pitch
  for (const lx of [-7, 7]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, zS), mat("#3a4260")); leg.position.set(lx, yS + 0.8, zS / 2); root.add(leg); }
  const score = [0, 0];
  function drawScreen() {
    const c = screenCv.getContext("2d"), n = [document.getElementById("nameX").textContent, document.getElementById("nameO").textContent];
    c.fillStyle = "#000"; c.fillRect(0, 0, 512, 160);
    c.textAlign = "center"; c.textBaseline = "middle"; c.font = "bold 40px Courier New, monospace";
    c.fillStyle = TEAM[0]; c.fillText(n[0].toUpperCase(), 128, 50);
    c.fillStyle = TEAM[1]; c.fillText(n[1].toUpperCase(), 384, 50);
    c.fillStyle = "#ffd54a"; c.font = "bold 64px Courier New, monospace"; c.fillText(`${score[0]} - ${score[1]}`, 256, 115);
    screenTex.needsUpdate = true;
  }
  drawScreen();

  // Camera flashes: a pool of additive sprites that pop up over random fans.
  const flashes = Array.from({ length: 24 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    s.visible = false; root.add(s); return { s, life: 0 };
  });
  // Confetti for wins: small team-coloured squares that flutter down.
  const CONF = 400, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.5, 0.3), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CONF);
  const confState = Array.from({ length: CONF }, () => ({ alive: false }));
  conf.count = CONF; root.add(conf);
  for (let i = 0; i < CONF; i++) { tmp.position.set(0, 0, -50); tmp.updateMatrix(); conf.setMatrixAt(i, tmp.matrix); conf.setColorAt(i, TEAMC[0]); }

  // ---- Camera --------------------------------------------------------------
  let camera, controls;
  if (retro) {
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 600);
    camera.position.set(-110, 95, 110); camera.lookAt(0, 4, 0);
  } else {
    camera = new THREE.PerspectiveCamera(38, 1, 1, 800);
    camera.position.set(0, 60, 82);
    controls = new OrbitControls(camera, canvas);
    Object.assign(controls, { enableDamping: true, autoRotate: true, autoRotateSpeed: 0.35, maxPolarAngle: 1.25, minDistance: 40, maxDistance: 200 });
    controls.target.set(0, 2, 0);
  }
  function resize() {
    const r = canvas.parentElement.getBoundingClientRect();
    // Retro: draw at about a third of the size, then let CSS scale it up with hard pixels.
    renderer.setPixelRatio(retro ? 0.34 : Math.min(2, devicePixelRatio || 1));
    renderer.setSize(r.width, r.height, false);
    if (retro) {
      const h = 41, w = h * r.width / r.height;
      Object.assign(camera, { left: -w, right: w, top: h, bottom: -h }); camera.updateProjectionMatrix();
    } else { camera.aspect = r.width / r.height; camera.updateProjectionMatrix(); }
  }
  addEventListener("resize", resize); resize();

  // ---- Animation -------------------------------------------------------------
  let excite = 0.15, wave = -1, waveLeft = 0, winCells = null;
  const clock = new THREE.Clock();
  function tick() {
    const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
    fans.forEach((f, i) => {
      let lift = Math.max(0, Math.sin(t * f.speed + f.phase)) * 0.55 * excite;
      if (wave >= 0) { const d = Math.abs(((f.t - wave + 9.42) % 6.283) - 3.14); if (d < 0.3) lift = Math.max(lift, 1.0 * (1 - d / 0.3)); }
      if (retro) lift = Math.round(lift * 3) / 3;     // jumpier, frame-by-frame bounce
      tmp.position.set(f.x, f.y, f.z + 0.55 + lift); tmp.rotation.set(0, 0, 0); tmp.updateMatrix(); bodies.setMatrixAt(i, tmp.matrix);
      tmp.position.z += 0.65; tmp.updateMatrix(); heads.setMatrixAt(i, tmp.matrix);
    });
    bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
    for (const p of pieces) {
      p.vz -= 40 * dt; p.z += p.vz * dt;
      if (p.z < 0) { p.z = 0; p.vz = Math.abs(p.vz) > 4 ? -p.vz * 0.35 : 0; }
      p.obj.position.z = BOARD_H + p.z; p.obj.rotation.z = p.spin * p.z;
    }
    if (winCells) beam.material.color.setHSL(0.13, 1, 0.55 + 0.15 * Math.sin(t * 10));
    if (Math.random() < excite * 0.8) {
      const fl = flashes.find((q) => q.life <= 0), f = fans[Math.floor(Math.random() * fans.length)];
      if (fl) { fl.life = 1; fl.s.position.set(f.x, f.y, f.z + 2); fl.s.visible = true; }
    }
    for (const fl of flashes) if (fl.life > 0) { fl.life -= dt * 8; fl.s.scale.setScalar(1 + 3 * fl.life); if (fl.life <= 0) fl.s.visible = false; }
    let confUsed = false;
    confState.forEach((c, i) => {
      if (!c.alive) return; confUsed = true;
      c.vz = Math.max(-3, c.vz - 9 * dt); c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.r += c.vr * dt;
      if (c.z < 0) c.alive = false;
      tmp.position.set(c.x, c.y, c.alive ? c.z : -50); tmp.rotation.set(c.r, c.r * 0.7, c.r * 0.3); tmp.updateMatrix(); conf.setMatrixAt(i, tmp.matrix);
    });
    if (confUsed) conf.instanceMatrix.needsUpdate = true;
    excite = Math.max(0.15, excite * 0.992);
    if (wave >= 0) { wave += 3 * dt; if (wave > 6.283) { wave = 0; if (--waveLeft <= 0) wave = -1; } }
    if (controls) controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  function confetti(team) {
    confState.forEach((c, i) => {
      Object.assign(c, { alive: true, x: (Math.random() - 0.5) * 20, y: (Math.random() - 0.5) * 20, z: 14 + Math.random() * 8,
        vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8, vz: 6 + Math.random() * 4, r: Math.random() * 6, vr: (Math.random() - 0.5) * 12 });
      conf.setColorAt(i, Math.random() < 0.75 ? TEAMC[team] : new THREE.Color("#ffd54a"));
    });
    conf.instanceColor.needsUpdate = true;
  }

  // Hooks used by the shared replay (preview/shared/replay.js).
  return {
    reset() { for (const p of pieces) root.remove(p.obj); pieces.length = 0; beam.visible = false; winCells = null; },
    move(cell, mark, team) {
      const obj = makePiece(mark, team), [x, y] = cellXY(cell);
      obj.position.set(x, y, 0); root.add(obj);
      pieces.push({ obj, z: 9, vz: 0, spin: (Math.random() - 0.5) * 0.6 }); excite = Math.min(1, excite + 0.08);
    },
    win(cells, team) {
      excite = 1; winCells = cells; if (Math.random() < 0.4) { wave = 0; waveLeft = 1; }
      if (cells) {
        const a = new THREE.Vector3(...cellXY(cells[0]), BOARD_H + 1.4), b = new THREE.Vector3(...cellXY(cells[2]), BOARD_H + 1.4);
        beam.position.copy(a).add(b).multiplyScalar(0.5); beam.scale.set(1, a.distanceTo(b) + 2.4, 1);
        beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); beam.visible = true;
      }
      confetti(team);
    },
    draw() { excite = 0.45; },
    score(w) { score[0] = w[0]; score[1] = w[1]; drawScreen(); },
    end(team) { excite = 1; if (team !== null) { wave = 0; waveLeft = 3; confetti(team); } },
  };

  function drawPitchTexture() {
    const c = document.createElement("canvas"); c.width = 1040; c.height = 680;
    const g = c.getContext("2d");
    g.fillStyle = "#1f6b2c"; g.fillRect(0, 0, 1040, 680);
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? "#2f8f3a" : "#38a446"; g.fillRect(40 + i * 80, 40, 80, 600); }
    g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = 6;
    g.strokeRect(60, 60, 920, 560); g.beginPath(); g.arc(520, 340, 180, 0, 6.283); g.stroke();
    g.fillStyle = TEAM[0]; g.fillRect(90, 120, 80, 440); g.fillStyle = TEAM[1]; g.fillRect(870, 120, 80, 440);
    return c;
  }
  function radial() {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c;
  }
}
