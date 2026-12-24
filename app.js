import { GROUPS, CASES } from "./cases.js";
import { caseState, at, invert } from "./cube.js";

const LOCK = "96b8f7910bc938f679fc1cdb685088af8b1120c43e4551d9df51ba316b21ddd3"; // SHA-256 of the color code
const HEX = { W: "#f7f7f7", Y: "#ffd500", G: "#22b455", B: "#2563eb", R: "#e0312f", O: "#ff8a1f", "-": "#4a5361" };
const $ = id => document.getElementById(id);
const byId = id => CASES.find(c => c.id === id);

// ---------- Saved on this device only ----------
const KEY = "cube-lab";
let saved = { open: false, picks: ["line", "l", "dot"], times: {} };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* start fresh */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* storage is off */ } };

// ---------- Pictures: the top of the cube, plus the stickers around its sides ----------
function picture(c, turn = 0) {
  const s = caseState(c.alg);
  const color = (p, n) => {
    const k = at(s, p, n);
    if (c.group === "oll1" && p[0] && p[2]) return "-";       // corners don't matter yet
    if (c.group.startsWith("oll") && k !== "Y") return "-";
    return k;
  };
  let out = "";
  const box = (x, y, w, h, k) => out += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${HEX[k]}"/>`;
  for (const a of [-1, 0, 1]) {
    for (const z of [-1, 0, 1]) box(16 + (a + 1) * 24, 16 + (z + 1) * 24, 22, 22, color([a, 1, z], [0, 1, 0]));
    const i = 16 + (a + 1) * 24;
    box(i, 5, 22, 8, color([a, 1, -1], [0, 0, -1]));
    box(i, 89, 22, 8, color([a, 1, 1], [0, 0, 1]));
    box(5, i, 8, 22, color([-1, 1, a], [-1, 0, 0]));
    box(89, i, 8, 22, color([1, 1, a], [1, 0, 0]));
  }
  return `<svg viewBox="0 0 102 102" aria-hidden="true"><g transform="rotate(${turn * 90} 51 51)">${out}</g></svg>`;
}

// ---------- Lock ----------
const CYCLE = ["W", "Y", "G", "B", "R", "O"];
const NAMES = { W: "white", Y: "yellow", G: "green", B: "blue", R: "red", O: "orange", "-": "empty" };
const code = Array(9).fill("-");
code[4] = "W";
code.forEach((_, i) => {
  const b = document.createElement("button");
  const draw = () => { b.style.background = HEX[code[i]]; b.setAttribute("aria-label", `Square ${i + 1}: ${NAMES[code[i]]}`); };
  b.onclick = () => { if (i === 4) return; code[i] = CYCLE[(CYCLE.indexOf(code[i]) + 1) % 6]; draw(); };
  draw();
  $("keypad").append(b);
});

$("unlock").onclick = async () => {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code.join("")));
  const hex = [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");
  if (hex !== LOCK) {
    $("lock").classList.remove("wrong");
    void $("lock").offsetWidth;
    $("lock").classList.add("wrong");
    $("lockMsg").textContent = code.includes("-") ? "Some squares are still empty." : "Not quite. Solve your cube, do the moves again and check each square.";
    return;
  }
  saved.open = true;
  save();
  opening();
};

function opening() {
  $("lock").hidden = true;
  $("opening").hidden = false;
  for (let i = 0; i < 46; i++) {
    const p = document.createElement("i");
    const size = 14 + Math.random() * 26;
    Object.assign(p.style, {
      left: Math.random() * 100 + "%", width: size + "px", height: size + "px",
      background: HEX[CYCLE[i % 6]], animationDuration: 2.5 + Math.random() * 4 + "s", animationDelay: Math.random() * 2 + "s",
    });
    $("opening").prepend(p);
  }
  fanfare();
  $("enter").focus({ preventScroll: true });
}

function fanfare() {
  try {
    const ctx = new AudioContext();
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((hz, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.15;
      o.type = "triangle";
      o.frequency.value = hz;
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.5);
    });
  } catch { /* no sound is fine */ }
}
$("enter").onclick = () => { $("opening").hidden = true; $("app").hidden = false; view("learn"); };

// ---------- Views ----------
let current = "learn";
function view(name) {
  stop();
  if (phase === "running") idle();
  current = name;
  for (const v of ["learn", "case", "train"]) $(v).hidden = v !== name;
  for (const b of document.querySelectorAll("nav button"))
    b.setAttribute("aria-pressed", b.dataset.view === (name === "case" ? "learn" : name));
  if (name === "learn") drawList();
  if (name === "train") { drawPicks(); drawTimes(); }
  scrollTo(0, 0);
}
document.querySelector("nav").onclick = e => { if (e.target.dataset.view) view(e.target.dataset.view); };

const secs = ms => (ms / 1000).toFixed(1);
const elfTime = c => (c.alg.split(" ").length * 0.6 + 3) * 1000;
const beat = c => saved.times[c.id]?.best < elfTime(c);

function drawList() {
  $("groups").innerHTML = GROUPS.map(g => `<h2>${g.title}</h2><p>${g.note}</p><div class="grid">${
    CASES.filter(c => c.group === g.id).map(c =>
      `<button class="tile" data-case="${c.id}">${picture(c)}${c.name}<small>${
        saved.times[c.id] ? `Best ${secs(saved.times[c.id].best)}s${beat(c) ? " ⭐" : ""}` : `${c.alg.split(" ").length} moves`
      }</small></button>`).join("")}</div>`).join("");
}
$("groups").onclick = e => { const t = e.target.closest("[data-case]"); if (t) openCase(byId(t.dataset.case)); };

// ---------- Animated case ----------
let player, moves = [], times = [], buttons = [], position = 0, playing = false, run = 0, speed = 1, opened = 0;

async function openCase(c) {
  view("case");
  const mine = ++opened;
  $("caseName").textContent = c.name;
  $("caseTip").textContent = c.tip;
  moves = c.alg.split(" ");
  position = 0;
  times = [];
  $("moves").innerHTML = "";
  buttons = moves.map((m, i) => {
    const b = document.createElement("button");
    b.className = "move";
    b.textContent = m;
    b.onclick = () => { stop(); position = i; show(); };
    $("moves").append(b);
    return b;
  });
  paint(0);
  $("cube").innerHTML = "";
  try {
    const { TwistyPlayer } = await import("https://cdn.cubing.net/v0/js/cubing/twisty");
    if (mine !== opened) return;
    player = new TwistyPlayer({
      puzzle: "3x3x3", alg: c.alg, experimentalSetupAlg: "z2 " + invert(c.alg),
      controlPanel: "none", background: "none", hintFacelets: "floating", cameraLatitude: 35, cameraLongitude: 30,
    });
    $("cube").replaceChildren(player);
    const indexer = await player.experimentalModel.indexer.get();
    if (mine !== opened) return;
    times = [...moves.map((_, i) => indexer.indexToMoveStartTimestamp(i)), indexer.algDuration()];
    show();
  } catch {
    if (mine === opened) $("cube").innerHTML = picture(c);   // offline: still show the case
  }
}

function paint(active) {
  buttons.forEach((b, i) => {
    b.classList.toggle("now", i === active);
    b.classList.toggle("done", i < position && i !== active);
  });
  $("play").textContent = playing ? "⏸ Pause" : "▶ Play";
}
function show() {
  if (times.length) player.timestamp = times[position];
  paint(position < moves.length ? position : -1);
}
function stop() { run++; playing = false; }

function animate(dir, id) {
  const from = times[position], to = times[position + dir];
  const duration = Math.abs(to - from) * 0.7 / speed;
  paint(dir > 0 ? position : position - 1);
  return new Promise(resolve => {
    const start = performance.now();
    requestAnimationFrame(function frame(now) {
      if (id !== run) return resolve(false);
      const t = Math.max(0, Math.min(1, (now - start) / duration));
      player.timestamp = from + (to - from) * t;
      if (t < 1) return requestAnimationFrame(frame);
      position += dir;
      resolve(true);
    });
  });
}
async function step(dir) {
  stop();
  if (!times.length || position + dir < 0 || position + dir > moves.length) return;
  if (await animate(dir, run)) show();
}
async function play() {
  if (playing) { stop(); show(); return; }
  if (!times.length) return;
  if (position === moves.length) position = 0;
  stop();
  const id = run;
  playing = true;
  while (position < moves.length) if (!await animate(1, id)) return;
  playing = false;
  paint(-1);
}
$("play").onclick = play;
$("next").onclick = () => step(1);
$("back").onclick = () => step(-1);
$("restart").onclick = () => { stop(); position = 0; show(); };
$("speeds").onclick = e => {
  if (!e.target.dataset.speed) return;
  speed = Number(e.target.dataset.speed);
  for (const b of $("speeds").children) b.setAttribute("aria-pressed", b === e.target);
};

// ---------- Trainer ----------
let phase = "idle", quiz = null, started = 0, undo = null;

function idle() {
  phase = "idle";
  $("after").hidden = true;
  $("stage").innerHTML = saved.picks.length ? "<p>Hold your cube, then press <b>space</b> or tap here.</p>" : "<p>Tick at least one case below.</p>";
}
function startQuiz() {
  if (!saved.picks.length) return;
  let pool = saved.picks.filter(id => id !== quiz?.id);
  if (!pool.length) pool = saved.picks;
  quiz = byId(pool[Math.floor(Math.random() * pool.length)]);
  phase = "running";
  $("after").hidden = true;
  $("stage").innerHTML = picture(quiz, Math.floor(Math.random() * 4)) + '<div id="clock">0.0</div><p>Press space or tap to stop.</p>';
  started = performance.now();
  requestAnimationFrame(function tick() {
    if (phase !== "running") return;
    $("clock").textContent = secs(performance.now() - started);
    requestAnimationFrame(tick);
  });
}
function stopQuiz() {
  const ms = performance.now() - started;
  phase = "done";
  undo = saved.times[quiz.id] ? structuredClone(saved.times[quiz.id]) : null;
  const old = saved.times[quiz.id] || { best: Infinity, last: [] };
  saved.times[quiz.id] = { best: Math.min(old.best, ms), last: [...old.last, ms].slice(-5) };
  save();
  const won = ms < elfTime(quiz);
  $("stage").innerHTML = `${picture(quiz)}<div id="clock">${secs(ms)}s${won ? " ⭐" : ""}</div><b>${quiz.name}</b>
    <div class="alg">${quiz.alg}</div><p>${won ? "You beat the elves!" : "Elf time to beat:"} ${secs(elfTime(quiz))}s</p>`;
  $("after").hidden = false;
  $("toss").hidden = false;
  drawTimes();
}
const press = () => phase === "running" ? stopQuiz() : startQuiz();
$("stage").onclick = press;
$("again").onclick = startQuiz;
$("watch").onclick = () => openCase(quiz);
$("toss").onclick = () => {
  if (undo) saved.times[quiz.id] = undo; else delete saved.times[quiz.id];
  save();
  $("toss").hidden = true;
  drawTimes();
};

function drawPicks() {
  $("picks").innerHTML = GROUPS.map(g => {
    const list = CASES.filter(c => c.group === g.id);
    const all = list.every(c => saved.picks.includes(c.id));
    return `<label class="group"><input type="checkbox" data-group="${g.id}" ${all ? "checked" : ""}>${g.title}</label>` +
      list.map(c => `<label><input type="checkbox" data-pick="${c.id}" ${saved.picks.includes(c.id) ? "checked" : ""}>${c.name}</label>`).join("");
  }).join("");
}
$("picks").onchange = e => {
  const { pick, group } = e.target.dataset;
  const ids = pick ? [pick] : CASES.filter(c => c.group === group).map(c => c.id);
  saved.picks = saved.picks.filter(id => !ids.includes(id));
  if (e.target.checked) saved.picks.push(...ids);
  save();
  drawPicks();
  if (phase !== "running") idle();
};
function drawTimes() {
  const rows = CASES.filter(c => saved.times[c.id]);
  $("reset").hidden = !rows.length;
  $("times").innerHTML = rows.length ? "<tr><th>Case</th><th>Best</th><th>Last 5 average</th><th>Elf time</th></tr>" + rows.map(c => {
    const t = saved.times[c.id];
    return `<tr><td>${c.name}${beat(c) ? " ⭐" : ""}</td><td>${secs(t.best)}s</td><td>${secs(t.last.reduce((a, b) => a + b) / t.last.length)}s</td><td>${secs(elfTime(c))}s</td></tr>`;
  }).join("") : "<tr><td>No times yet.</td></tr>";
}
$("reset").onclick = () => { if (confirm("Erase all your times?")) { saved.times = {}; save(); drawTimes(); idle(); } };

addEventListener("keydown", e => {
  if ($("app").hidden || e.repeat) return;
  if (current === "case") {
    if (e.code === "Space") { e.preventDefault(); play(); }
    if (e.code === "ArrowRight") step(1);
    if (e.code === "ArrowLeft") step(-1);
  }
  if (current === "train" && e.code === "Space" && e.target.type !== "checkbox") { e.preventDefault(); press(); }
});

// Grown-ups: open the page with #lock on the end to lock it again after a rehearsal.
if (location.hash === "#lock") {
  saved = { ...saved, open: false, times: {} };
  save();
  history.replaceState(null, "", location.pathname);
}

idle();
if (saved.open) { $("app").hidden = false; view("learn"); } else $("lock").hidden = false;
