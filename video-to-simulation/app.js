// The 3D view: background splats, robot and objects, real films on the same clock. page.js calls open().
import * as THREE from "three";
import { startCamera } from "./page.js";
import { OrbitControls } from "three/addons/OrbitControls.js";
import { SparkRenderer, SplatMesh } from "@sparkjsdev/spark";

const $ = (id) => document.getElementById(id), box = $("view");
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.shadowMap.enabled = true; box.prepend(renderer.domElement);
const world = new THREE.Scene(); world.background = new THREE.Color(0xcfd5da);
const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.02, 60); camera.up.set(0, 0, 1);
world.add(new SparkRenderer({ renderer }));
world.add(new THREE.HemisphereLight(0xffffff, 0x9a9a9a, 2.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(0.1, -0.6, 2.2); sun.target.position.set(0.5, 0, 0); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1, near: 0.2, far: 4 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 6; sun.shadow.bias = -0.0015; world.add(sun, sun.target);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.ShadowMaterial({ opacity: 0.28 })); floor.position.set(0.5, 0, 0.0015); floor.receiveShadow = true; floor.renderOrder = 5; world.add(floor);
const control = new OrbitControls(camera, renderer.domElement); control.enableDamping = true; control.maxDistance = 4; control.enableZoom = false; renderer.domElement.style.touchAction = "pan-y";
// scrolling the page must not zoom: small pictures zoom with a pinch only (ctrl + wheel), a big one with the wheel too
box.addEventListener("wheel", (e) => { control.enableZoom = !!bigOne() || e.ctrlKey; }, { capture: true }); box.addEventListener("pointerdown", () => { control.enableZoom = true; }, { capture: true });

let last_cam = null, cosmos = null, choice = { model: "nano", length: "whole" }, S = null, act = null, now = 0, playing = false, bodies = [], splat = {}, cam = null, bg = "clean", ticket = 0, ready = false;
const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u + " " + r.status); return r; };
const say = (x) => { $("busy").style.display = x ? "grid" : "none"; if (x) $("busy").firstElementChild.textContent = x; };

function size() { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
new ResizeObserver(size).observe(box);

function free() { if (!cam) return; cam = null; camera.clearViewOffset(); document.querySelectorAll("#films figure").forEach((f) => f.classList.remove("on")); $("back").style.display = last_cam ? "" : "none"; }
let held = null; // a click must not leave the real camera, only a drag or the wheel
box.addEventListener("pointerdown", (e) => { held = [e.clientX, e.clientY]; }, { capture: true }); addEventListener("pointermove", (e) => { if (held && Math.hypot(e.clientX - held[0], e.clientY - held[1]) > 5) free(); }); addEventListener("pointerup", () => { held = null; }); addEventListener("pointercancel", () => { held = null; });
control.addEventListener("start", () => { if (!held) free(); });

// ---- one picture big, and zoom inside the two videos (both show the same part) ----
const TILES = ["t3d", "treal", "tcos"], flat = [$("realv"), $("realp"), $("cosv")]; let zoom = { k: 1, x: 0, y: 0 };
function bigOne() { return $("show").classList.contains("big") ? $("show").dataset.big : null; }
function setZoom(k, px = 0.5, py = 0.5) { k = Math.min(8, Math.max(1, k)); const lim = (v) => Math.min(0, Math.max(1 - k, v)), r = k / zoom.k; zoom = { k, x: lim(px - (px - zoom.x) * r), y: lim(py - (py - zoom.y) * r) }; flat.forEach((v) => { v.style.transform = k > 1 ? `translate(${zoom.x * 100}%,${zoom.y * 100}%) scale(${k})` : ""; }); document.querySelectorAll("#treal .screen,#tcos .screen").forEach((s) => s.classList.toggle("in", k > 1)); }
function big(id) {
  const s = $("show"); s.classList.toggle("big", !!id); s.dataset.big = id || ""; document.body.classList.toggle("bigon", !!id); TILES.forEach((t) => $(t).classList.toggle("now", t === id)); document.querySelectorAll("#which button").forEach((b) => b.classList.toggle("on", b.dataset.big === id));
  if (!id) { setZoom(1); if (document.fullscreenElement) document.exitFullscreen(); }
}
TILES.forEach((id) => {
  const s = $(id).querySelector(".screen"); let from0 = null, moved = false; const at = (e) => { const r = s.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  s.addEventListener("pointerdown", (e) => { from0 = { p: [e.clientX, e.clientY], at: at(e), z: { ...zoom } }; moved = false; }, { capture: true });
  addEventListener("pointermove", (e) => { if (!from0) return; if (Math.hypot(e.clientX - from0.p[0], e.clientY - from0.p[1]) > 5) moved = true; if (moved && id !== "t3d" && zoom.k > 1) { const [x, y] = at(e); zoom.x = from0.z.x + x - from0.at[0]; zoom.y = from0.z.y + y - from0.at[1]; setZoom(zoom.k); } });
  addEventListener("pointerup", () => { from0 = null; }); addEventListener("pointercancel", () => { from0 = null; });
  s.addEventListener("click", (e) => { if (moved || e.target.closest("button")) return; if (bigOne() !== id) return big(id); if (id !== "t3d") setZoom(zoom.k > 1 ? 1 : 2.5, ...at(e)); });
  if (id !== "t3d") s.addEventListener("wheel", (e) => { if (!bigOne() && !e.ctrlKey) return; e.preventDefault(); setZoom(zoom.k * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), ...at(e)); }, { passive: false });
});
document.querySelectorAll("#which button").forEach((b) => { b.onclick = () => big(b.dataset.big); }); $("shut").onclick = () => big(null); $("fulls").style.display = document.fullscreenEnabled ? "" : "none";
$("fulls").onclick = () => (document.fullscreenElement ? document.exitFullscreen() : $("show").requestFullscreen()); document.addEventListener("fullscreenchange", () => { $("fulls").textContent = document.fullscreenElement ? "Leave full screen" : "Full screen"; });
addEventListener("keydown", (e) => { const b = bigOne(); if (!b) return; if (e.key === "Escape") big(null); if (/^Arrow(Left|Right)$/.test(e.key) && e.target.type !== "range") { e.preventDefault(); const T = TILES.filter((x) => x !== "tcos" || cosmosFilms().length), n = T.length; big(T[(T.indexOf(b) + (e.key === "ArrowRight" ? 1 : n - 1)) % n]); } });

function from(p, el) {
  document.querySelectorAll("#films figure").forEach((f) => f.classList.remove("on")); if (el) el.classList.add("on");
  const c = p.c2w, x = new THREE.Vector3(c[0][3], c[1][3], c[2][3]), d = new THREE.Vector3(c[0][2], c[1][2], c[2][2]);
  camera.position.copy(x); camera.fov = (2 * Math.atan(p.size[1] / 2 / p.f) * 180) / Math.PI;
  const far = d.z < -0.05 ? Math.min(-x.z / d.z, 3) : 1; control.target.copy(x).addScaledVector(d, far); control.update();
  // the photo's own camera can be rolled a little: copy its full rotation
  const m = new THREE.Matrix4().set(c[0][0], -c[0][1], -c[0][2], 0, c[1][0], -c[1][1], -c[1][2], 0, c[2][0], -c[2][1], -c[2][2], 0, 0, 0, 0, 1);
  cam = { name: p.name, q: new THREE.Quaternion().setFromRotationMatrix(m), x };
  camera.setViewOffset(p.size[0], p.size[1], p.size[0] / 2 - p.c[0], p.size[1] / 2 - p.c[1], p.size[0], p.size[1]);
  if (last_cam !== p) setZoom(1); last_cam = p; $("back").style.display = "none"; beside(); seek(now);
}
$("back").onclick = () => last_cam && lookFrom(last_cam.name);
const lookFrom = (name) => { const i = S.photos.findIndex((p) => p.name === name); if (i >= 0) from(S.photos[i], $("films").children[i]); };

// ---- real video and Cosmos 3 for the camera that was chosen last, on the clock of the 3D view ----
// Two choices: model (Edge, Nano) and length (whole video, key moment). All three pictures show the time span of the chosen Cosmos video.
const cosmosFilms = () => S?.compare?.cosmos?.films || [], has = (c) => cosmosFilms().find((f) => f.model === c.model && f.length === c.length);
function beside() {
  if (!last_cam || !act) return; const p = last_cam, all = cosmosFilms(), any = has(choice), v = $("realv"), film = onClock(), put = (x, src) => { if (x.dataset.src !== src) { x.dataset.src = src; src ? (x.src = src) : x.removeAttribute("src"); if (!src) x.load(); } };
  v.style.display = film ? "" : "none"; $("realp").style.display = film ? "none" : ""; if (film) put(v, `${S.film.folder}/film_${p.name}.mp4`); else { put(v, ""); $("realp").src = `${S.folder}/${p.file}`; }
  cosmos = all.find((f) => f.model === choice.model && f.length === choice.length && f.cam === p.name) || null; put($("cosv"), cosmos ? `${S.folder}/${cosmos.file}` : ""); $("cosv").style.display = cosmos ? "" : "none";
  $("choices").style.display = all.length ? "" : "none"; for (const k of ["model", "length"]) $(k).querySelectorAll("button").forEach((b) => { b.classList.toggle("on", choice[k] === b.dataset.pick); b.disabled = !has({ ...choice, [k]: b.dataset.pick }); });
  $("cosmsg").replaceChildren(); if (!cosmos) note(any ? "Not this camera" : "No video", any && (() => lookFrom(any.cam)));
}
function note(text, go) { const s = document.createElement("span"), b = document.createElement("button"); s.textContent = text; b.textContent = "Show"; b.onclick = go; $("cosmsg").replaceChildren(s, ...(go ? [b] : [])); }
for (const k of ["model", "length"]) $(k).querySelectorAll("button").forEach((b) => { b.onclick = () => { if (choice[k] === b.dataset.pick) return; const on = playing; play(false); choice[k] = b.dataset.pick; beside(); seek(k === "length" ? span()[0] : now); if (on) play(true); }; });
function cosmosFrame() {
  const v = $("cosv"), f = cosmos; if (!f || !v.readyState || v.seeking) return; const x = now - f.start_s, to = Math.min(Math.max(x, 0), f.seconds - 0.03);
  if (playing && x < f.seconds - 0.05) { v.playbackRate = +$("speed").value; if (Math.abs(v.currentTime - to) > 0.2) v.currentTime = to; if (v.paused) v.play().catch(() => {}); } else { if (!v.paused) v.pause(); if (Math.abs(v.currentTime - to) > 0.03) v.currentTime = to; }
}

// The background is sorted in a worker and appears some frames after it is loaded. Until its pixels are really there,
// the photo (or the last picture, when only the background changes) covers the view.
let probe = null;
function drawn(mine) {
  if (bg === "none") return Promise.resolve(); return new Promise((done) => { probe = { mine, good: 0, done }; });
}
function probeFrame() {  // robot, objects and floor stay hidden in these covered frames, so only the background can colour the picture
  const p = probe, all = [...bodies, floor], was = all.map((m) => m.visible); all.forEach((m) => { m.visible = false; }); renderer.render(world, camera); all.forEach((m, i) => { m.visible = was[i]; });
  const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, x = new Uint8Array(4), [r, g, b] = [207, 213, 218]; let n = 0;
  for (let i = 0; i < 48; i++) { gl.readPixels(Math.floor(((i % 8) + 0.5) * w / 8), Math.floor((Math.floor(i / 8) + 0.5) * h / 6), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, x); if (Math.abs(x[0] - r) + Math.abs(x[1] - g) + Math.abs(x[2] - b) > 12) n++; }
  p.good = n >= 24 ? p.good + 1 : 0; if (p.good >= 2 || p.mine !== ticket || bg === "none" || (p.until && performance.now() > p.until)) { probe = null; p.done(); }
}
async function setSplat() {
  const mine = ticket, file = S.splats?.[bg], key = `${S.folder}/${file}`; 
  if (file && !splat[key]) {
    if (!ready) say("Loading…"); const s = new SplatMesh({ url: key }); splat[key] = s; world.add(s); await s.initialized; if (mine !== ticket) { world.remove(s); s.dispose(); delete splat[key]; return; }
  }
  for (const [k, s] of Object.entries(splat)) s.visible = !!S.splats?.[bg] && k === `${S.folder}/${S.splats[bg]}`;
}

function pose(t) {
  if (!act) return; const T = act.t, n = bodies.length; let i = 0; if (t >= T[T.length - 1]) i = T.length - 2; else if (t > T[0]) { let a = 0, b = T.length - 1; while (b - a > 1) { const c = (a + b) >> 1; T[c] <= t ? (a = c) : (b = c); } i = a; }
  const u = Math.min(1, Math.max(0, (t - T[i]) / (T[i + 1] - T[i]))), P = act.pose, q = new THREE.Quaternion();
  bodies.forEach((m, k) => { const a = (i * n + k) * 7, b = a + n * 7; m.position.set(P[a] + (P[b] - P[a]) * u, P[a + 1] + (P[b + 1] - P[a + 1]) * u, P[a + 2] + (P[b + 2] - P[a + 2]) * u); m.quaternion.set(P[a + 3], P[a + 4], P[a + 5], P[a + 6]).slerp(q.set(P[b + 3], P[b + 4], P[b + 5], P[b + 6]), u); });
}
const onClock = () => act?.kind === "real" && S.film;  // the replay shares the clock of the real video
const span = () => { const f = onClock() && has(choice); return f ? [f.start_s, f.start_s + f.seconds] : act ? [act.t[0], act.t[act.t.length - 1]] : [0, 1]; };
const videos = () => (onClock() ? [$("realv"), ...document.querySelectorAll("#films video")] : []);
function seek(t) { const [a, b] = span(); now = Math.min(b, Math.max(a, t)); videos().forEach((v) => { if (v.readyState > 0) v.currentTime = now - S.film.first; else v.addEventListener("loadedmetadata", () => { v.currentTime = now - S.film.first; }, { once: true }); }); show(); }
function show() { const [a, b] = span(); $("time").value = (now - a) / (b - a || 1); pose(now);
  cosmosFrame(); }
function play(on) { playing = on; $("play").textContent = on ? "Pause" : "Play"; const r = +$("speed").value; videos().forEach((v) => { v.playbackRate = r; if (on) return v.play().catch(() => {}); v.pause(); if (v.readyState > 0 && Math.abs(now - S.film.first - v.currentTime) > 0.03) v.currentTime = now - S.film.first; }); if (!on) { $("cosv").pause(); cosmosFrame(); } }  // paused: all on the same moment

async function setAct(a) {
  play(false); if (!a.pose) a.pose = new Float32Array(await (await get(`${S.folder}/${a.file}`)).arrayBuffer()); act = a;
  films(); beside(); seek(span()[0]);
}
function films() {
  const real = onClock(), mode = real ? "v" : "p", f = $("films"); if (f.dataset.is === S.id + mode && f.children.length) return; f.dataset.is = S.id + mode; f.innerHTML = "";
  S.photos.forEach((p, i) => { const g = document.createElement("figure"); g.innerHTML = (real ? `<video muted playsinline preload="${ready ? "auto" : "none"}" poster="${S.folder}/${p.file}" src="${S.film.folder}/small_${p.name}.mp4"></video>` : `<img src="${S.folder}/${p.file}" alt="">`); g.tabIndex = 0; g.setAttribute("role", "button"); g.setAttribute("aria-label", `Camera ${i + 1}`); g.onclick = () => from(p, g); g.onkeydown = (e) => { if (e.key === "Enter") from(p, g); }; if (cam?.name === p.name) g.classList.add("on"); f.append(g); });
}

export async function open(s, first) {
  const mine = ++ticket; ready = false; play(false); last_cam = cosmos = null; free(); bodies.forEach((m) => { world.remove(m); m.geometry.dispose(); m.material.dispose(); m.userData.own?.dispose(); m.userData.mark?.dispose(); }); bodies = []; act = null; for (const k in splat) { world.remove(splat[k]); splat[k].dispose(); delete splat[k]; }
  S = { photos: [], actions: [], ...s }; const L = cosmosFilms(); if (L.length && !has(choice)) choice = { model: L[0].model, length: L[0].length }; $("show").classList.toggle("nocos", !L.length); if (!L.length && bigOne() === "tcos") big(null);  // no Cosmos video: no empty panel
  for (const id of ["realv", "cosv"]) { const v = $(id); v.dataset.src = ""; v.removeAttribute("src"); v.load(); } $("realp").removeAttribute("src"); $("cosmsg").innerHTML = ""; $("choices").style.display = "none"; $("films").innerHTML = ""; $("play").disabled = $("time").disabled = !S.actions.length;
  const bin = await (await get(`${S.folder}/bodies.bin`)).arrayBuffer(); if (mine !== ticket) return;
  const c = new THREE.Color();
  for (const h of S.bodies) {
    const g = new THREE.BufferGeometry(); let at = h.at; g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(new Int16Array(bin, at, h.v * 3), (x) => x / 2e4), 3)); at += h.v * 6; g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, at, h.f * 3), 1)); at += h.f * 6;
    const raw = new Uint8Array(bin, at, h.v * 3), col = new Float32Array(h.v * 3); for (let i = 0; i < col.length; i += 3) { c.setRGB(raw[i] / 255, raw[i + 1] / 255, raw[i + 2] / 255, THREE.SRGBColorSpace); col[i] = c.r; col[i + 1] = c.g; col[i + 2] = c.b; }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3)); let mat;
    if (h.object) mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); else { g.computeVertexNormals(); mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide, flatShading: true }); }
    const m = new THREE.Mesh(g, mat); m.castShadow = true; m.userData = { ...h }; world.add(m); bodies.push(m);
  }
  if (!S.splats?.[bg] && bg !== "none") bg = S.splats?.clean ? "clean" : "none"; layers();
  camera.fov = 42; camera.position.set(1.55, -0.95, 0.85); control.target.set(0.5, 0.02, 0.06); control.update(); films();
  const best = startCamera(S); if (S.photos.length) from(S.photos[best], $("films").children[best]);  // start where a real camera stood: the background is sharp there
  await Promise.all([setSplat(), S.actions.length && setAct(S.actions[0])]); if (mine !== ticket) return;
  await drawn(mine); if (mine !== ticket) return;
  ready = true; say(""); document.querySelectorAll("#films video").forEach((v) => { v.preload = "auto"; v.load(); }); seek(now); if (first && !matchMedia("(prefers-reduced-motion: reduce)").matches) play(true);
}
// three ways to look at the rebuild: as it is; robot in one colour and every object in its own; background only
const MODES = { normal: "Normal", marked: "Highlighted", empty: "Background only" }, ROBOT = 0x2f7bff, COLOURS = [0xff8a00, 0x18b85a, 0xe0218a, 0xffd400, 0x8b3ff0, 0x00c2c7, 0xe5352b, 0x9bd60a, 0xff8fc7, 0x9a5a1f]; let mode = "normal";
function layers() {
  let k = 0; bodies.forEach((m) => {
    const own = (m.userData.own ??= m.material), c = m.userData.object ? new THREE.Color(k < COLOURS.length ? COLOURS[k] : new THREE.Color().setHSL((k * 0.382) % 1, 0.85, 0.5)) : new THREE.Color(ROBOT); if (m.userData.object) k++;
    if (mode === "marked") { if (!m.geometry.attributes.normal) m.geometry.computeVertexNormals(); m.userData.mark ??= new THREE.MeshLambertMaterial({ color: c.clone().multiplyScalar(m.userData.object ? 0.12 : 0.5), emissive: c, emissiveIntensity: m.userData.object ? 0.8 : 0.35, side: THREE.DoubleSide, flatShading: !m.userData.object }); }
    m.material = mode === "marked" ? m.userData.mark : own; m.visible = mode !== "empty";
  });
  floor.visible = mode !== "empty"; $("mode").textContent = MODES[mode]; $("mode").classList.toggle("on", mode !== "normal");
}
$("mode").onclick = () => { const n = Object.keys(MODES); mode = n[(n.indexOf(mode) + 1) % 3]; layers(); };
$("play").onclick = () => { if (playing) return play(false); const [a, b] = span(); if (now >= b - 0.05) seek(a); play(true); };
$("time").oninput = (e) => { play(false); const [a, b] = span(); seek(a + (b - a) * +e.target.value); };
$("speed").onchange = () => playing && play(true);
addEventListener("keydown", (e) => { if (e.code === "Space" && !/BUTTON|INPUT|SELECT/.test(e.target.tagName)) { e.preventDefault(); $("play").click(); } });

let last = performance.now();
renderer.setAnimationLoop((t) => {
  const dt = Math.min(0.5, (t - last) / 1000); last = t;
  if (playing && act) { const [a, b] = span(), v = videos()[0]; now += dt * +$("speed").value; const off = (x) => now - S.film.first - x.currentTime; if (v && !v.paused && v.readyState > 2 && !v.seeking && Math.abs(off(v)) < 0.5) now -= off(v) * 0.2;  // follow the film, unless it is still jumping
    videos().forEach((x) => { if (x.readyState > 1 && !x.seeking && Math.abs(off(x)) > (x === v ? 0.5 : 0.25)) x.currentTime = now - S.film.first; }); if (now >= b) { seek(b); play(false); } show(); }
  if (cam) { camera.position.copy(cam.x); camera.quaternion.copy(cam.q); } else control.update();
  if (probe) probeFrame(); else renderer.render(world, camera);
});
window.demo = { world, camera, control, renderer, get S() { return S; }, get now() { return now; }, span, get bodies() { return bodies; }, splat, seek, from };
const fail = (e) => { say("Could not load: " + (e?.message || e)); console.error(e); };
addEventListener("unhandledrejection", (e) => fail(e.reason));
