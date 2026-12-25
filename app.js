import { GROUPS, CASES } from "./cases.js?v=3";
import { caseState, journeys, at, invert } from "./cube.js?v=3";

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
// Gray means "ignore this for now". Arrows show where pieces go in steps 3 and 4.
function picture(c, { turn = 0, front = "G", arrows = true } = {}) {
  const s = caseState(c.alg, front);
  const color = (p, n) => {
    const k = at(s, p, n);
    if (c.group === "oll1" && p[0] && p[2]) return "-";       // corners don't matter yet
    if (c.group.startsWith("oll") && k !== "Y") return "-";
    if (c.group === "pll1" && !(p[0] && p[2]) && k !== "Y") return "-"; // edges don't matter yet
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
  if (arrows && c.group.startsWith("pll")) {
    for (const [from, to] of journeys(c.alg)) {
      if ((from[0] && from[2] ? "pll1" : "pll2") !== c.group) continue;
      const [x1, y1, x2, y2] = [from[0], from[2], to[0], to[2]].map(v => 51 + v * 24);
      const len = Math.hypot(x2 - x1, y2 - y1), dx = (x2 - x1) / len, dy = (y2 - y1) / len;
      const tip = [x2 - dx * 3, y2 - dy * 3], back = [x2 - dx * 11, y2 - dy * 11];
      out += `<path d="M${x1 + dx * 5} ${y1 + dy * 5}L${back}" stroke="#111" stroke-width="2.5"/>` +
        `<path d="M${tip}L${back[0] - dy * 4.5} ${back[1] + dx * 4.5}L${back[0] + dy * 4.5} ${back[1] - dx * 4.5}Z" fill="#111"/>`;
    }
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
function enter() {
  $("opening").hidden = true;
  $("app").hidden = false;
  view(saved.note === NOTE ? "learn" : "note");
}
$("enter").onclick = enter;

// ---------- The elves' upgrade note: opens by itself once, then stays on the Learn page ----------
const NOTE = 1;
function closeNote(next) {
  saved.note = NOTE;
  save();
  if (next === "solve") guide(-1); else view("learn");
}
$("noteSolve").onclick = () => closeNote("solve");
$("noteClose").onclick = () => closeNote("learn");
$("readNote").onclick = () => view("note");

// ---------- Views ----------
let current = "learn", tab = "learn";
function view(name) {
  stop();
  if (phase === "running") idle();
  current = name;
  if (name !== "case") tab = name;
  for (const v of ["learn", "case", "solve", "train", "note"]) $(v).hidden = v !== name;
  for (const b of document.querySelectorAll("nav button"))
    b.setAttribute("aria-pressed", b.dataset.view === tab);
  if (name === "learn") drawList();
  if (name === "train") { drawPicks(); drawTimes(); }
  scrollTo(0, 0);
}
document.querySelector("nav").onclick = e => { 
  const v = e.target.dataset.view;
  if (v === "solve") guide(-1); else if (v) view(v);
};

const secs = ms => (ms / 1000).toFixed(1);
const elfTime = c => (c.alg.split(" ").length * 0.6 + 3) * 1000;
const beat = c => saved.times[c.id]?.best < elfTime(c);

const tiles = g => CASES.filter(c => c.group === g.id).map(c =>
  `<button class="tile" data-case="${c.id}">${picture(c, { front })}${c.name}<small>${
    saved.times[c.id] ? `Best ${secs(saved.times[c.id].best)}s${beat(c) ? " ⭐" : ""}` : `${c.alg.split(" ").length} moves`
  }</small></button>`).join("");
function drawList() {
  $("groups").innerHTML = GROUPS.map(g => `<h2>${g.title}</h2><p>${g.note}</p><div class="grid">${tiles(g)}</div>`).join("");
}
const pickTile = e => { const t = e.target.closest("[data-case]"); if (t) openCase(byId(t.dataset.case)); };
$("groups").onclick = pickTile;

// ---------- Front color: turns the cube on the screen to match the one in your hands ----------
let front = "G";
const FRONTS = ["G", "O", "B", "R"];   // each is one "y" turn after the last, with yellow on top
function drawFronts(box, changed) {
  box.innerHTML = "<span>Which color center is facing you?</span>" + FRONTS.map(k =>
    `<button data-front="${k}" style="background:${HEX[k]}" aria-label="${NAMES[k]}" aria-pressed="${k === front}"></button>`).join("");
  box.onclick = e => {
    if (!e.target.dataset.front) return;
    front = e.target.dataset.front;
    changed();
  };
}

// ---------- Solve with me: -1 is the start, 0 to 3 are the steps, 4 is solved ----------
let stage = -1;
function guide(n) {
  stage = n;
  view("solve");
  drawGuide();
  if (n === GROUPS.length) fanfare();
}
function drawGuide() {
  const g = GROUPS[stage], main = $("solveMain");
  $("solveSteps").innerHTML = GROUPS.map((x, i) =>
    `<li class="${i < stage ? "done" : i === stage ? "now" : ""}">${i < stage ? "✓ " : ""}${x.short}</li>`).join("");
  $("solveFront").hidden = !g?.id.startsWith("pll");
  if (stage < 0) {
    main.innerHTML = `<p class="big">Grab a mixed-up cube and solve the bottom two layers. Then hold it with <b>yellow on top</b>.</p>
      <p>We'll do the rest together, one step at a time.</p>
      <div class="row"><button class="primary" data-go="0">My bottom two layers are done</button></div>`;
  } else if (g) {
    main.innerHTML = `<h2>${g.title}</h2><p>${g.look}</p><p class="big"><b>Which one looks like yours?</b></p>
      <div class="grid">${tiles(g)}<button class="tile skip" data-go="${stage + 1}"><span>✅</span>${g.already}<small>Skip this step</small></button></div>`;
    drawFronts($("solveFront"), drawGuide);
  } else {
    main.innerHTML = `<p class="huge">🎉</p><h1>You solved it!</h1><p class="big">The elves are throwing cookies again.</p>
      <div class="row"><button class="primary" data-go="-1">Solve another one</button></div>`;
  }
}
$("solveMain").onclick = e => {
  const go = e.target.closest("[data-go]");
  if (go) guide(Number(go.dataset.go)); else pickTile(e);
};

// ---------- Animated case ----------
let player, moves = [], times = [], buttons = [], position = 0, playing = false, run = 0, speed = 1, opened = 0;

// Which stickers have color. Bottom two layers always do. Pieces go U then D then middle; yellow starts as D.
// "O" shows only the yellow sticker, "I" is all gray, "-" is full color.
const MASKS = {
  oll1: "EDGES:----OOOO----,CORNERS:----IIII,CENTERS:------",
  oll2: "EDGES:----OOOO----,CORNERS:----OOOO,CENTERS:------",
  pll1: "EDGES:----OOOO----,CORNERS:--------,CENTERS:------",
  pll2: "EDGES:------------,CORNERS:--------,CENTERS:------",
};
const FACE = { R: "right side", L: "left side", U: "top", D: "bottom", F: "front", B: "back" };
function explain(m) {
  const k = m[0], name = k === "M" ? "the middle slice, between left and right"
    : k === "r" ? "the right side and the middle slice together"
    : k === "f" ? "the front and the slice behind it together" : `the ${FACE[k]}`;
  if (k === "M") return `Turn ${name}, ${m.includes("2") ? "halfway around" : m.includes("'") ? "so its front goes up" : "so its front goes down"}.`;
  return `Turn ${name}, ${m.includes("2") ? "halfway around" : m.includes("'") ? "counterclockwise" : "clockwise"}.`;
}

async function openCase(c) {
  view("case");
  const mine = ++opened;
  const n = GROUPS.findIndex(g => g.id === c.group), g = GROUPS[n];
  $("caseStep").textContent = `Step ${n + 1} of 4`;
  $("caseName").textContent = c.name;
  $("caseTip").textContent = c.tip;
  $("caseMatch").textContent = g.match;
  $("after4").innerHTML = `<b>When you finish:</b> ${g.after}`;
  $("nextStep").textContent = n < 3 ? `Mine looks like that. Go to step ${n + 2}` : "Mine is solved!";
  $("nextStep").onclick = () => guide(n + 1);
  $("sameStep").onclick = () => guide(n);
  $("stuck").open = $("setup").open = $("letters").open = false;
  $("setupMoves").textContent = invert(c.alg);
  $("letterList").innerHTML = [...new Set(c.alg.split(" "))].map(m => `<li><b class="alg">${m}</b> ${explain(m)}</li>`).join("");
  drawFronts($("caseFront"), () => openCase(c));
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
  let trick = false;
  moves.forEach((_, i) => {
    if (moves.slice(i, i + 4).join(" ") !== "R U R' U'") return;
    trick = true;
    for (const b of buttons.slice(i, i + 4)) b.classList.add("trick");
  });
  $("trick").hidden = !trick;
  paint(0);
  $("cube").innerHTML = "";
  try {
    const { TwistyPlayer } = await import("https://cdn.cubing.net/v0/js/cubing/twisty");
    if (mine !== opened) return;
    player = new TwistyPlayer({
      puzzle: "3x3x3", alg: c.alg, experimentalSetupAlg: `z2 ${"y ".repeat(FRONTS.indexOf(front))}${invert(c.alg)}`,
      experimentalStickeringMaskOrbits: MASKS[c.group],
      controlPanel: "none", background: "none", hintFacelets: "floating", cameraLatitude: 35, cameraLongitude: 30,
    });
    $("cube").replaceChildren(player);
    const indexer = await player.experimentalModel.indexer.get();
    if (mine !== opened) return;
    times = [...moves.map((_, i) => indexer.indexToMoveStartTimestamp(i)), indexer.algDuration()];
    show();
  } catch {
    if (mine === opened) $("cube").innerHTML = picture(c, { front });   // offline: still show the case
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
  $("stage").innerHTML = picture(quiz, { turn: Math.floor(Math.random() * 4), arrows: false }) + '<div id="clock">0.0</div><p>Press space or tap to stop.</p>';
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
    if (e.code === "Space" && e.target.tagName !== "SUMMARY") { e.preventDefault(); play(); }
    if (e.code === "ArrowRight") step(1);
    if (e.code === "ArrowLeft") step(-1);
  }
  if (current === "train" && e.code === "Space" && e.target.type !== "checkbox") { e.preventDefault(); press(); }
});

// Grown-ups: open the page with #lock on the end to lock it again after a rehearsal.
if (location.hash === "#lock") {
  saved = { ...saved, open: false, times: {}, note: 0 };
  save();
  history.replaceState(null, "", location.pathname);
}

idle();
if (saved.open) enter(); else $("lock").hidden = false;
