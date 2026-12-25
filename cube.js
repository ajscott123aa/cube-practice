// A tiny 3x3 model: 54 stickers, each with a position, a facing direction and a colour.
// Axes: x = right, y = up, z = toward you.
const FACES = { U: [0, 1, 0], D: [0, -1, 0], R: [1, 0, 0], L: [-1, 0, 0], F: [0, 0, 1], B: [0, 0, -1] };

// Each move: axis, which layers turn, and direction (-1 = clockwise seen from the + end).
const MOVES = {
  R: [0, [1], -1], L: [0, [-1], 1], U: [1, [1], -1], D: [1, [-1], 1], F: [2, [1], -1], B: [2, [-1], 1],
  r: [0, [0, 1], -1], l: [0, [-1, 0], 1], u: [1, [0, 1], -1], d: [1, [-1, 0], 1], f: [2, [0, 1], -1], b: [2, [-1, 0], 1],
  M: [0, [0], 1], x: [0, [-1, 0, 1], -1], y: [1, [-1, 0, 1], -1], z: [2, [-1, 0, 1], -1],
};

// Colours: by default white on top, green in front.
export function solved(scheme = { U: "W", D: "Y", F: "G", B: "B", R: "R", L: "O" }) {
  const stickers = [];
  for (const [face, n] of Object.entries(FACES)) {
    const axis = n.findIndex(v => v !== 0);
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) {
      const p = [a, b];
      p.splice(axis, 0, n[axis]);
      stickers.push({ p, n: [...n], c: scheme[face] });
    }
  }
  return stickers;
}

function quarter(v, axis, dir) {
  const [i, j] = [(axis + 1) % 3, (axis + 2) % 3];
  const out = [...v];
  out[i] = dir > 0 ? -v[j] : v[j];
  out[j] = dir > 0 ? v[i] : -v[i];
  return out.map(x => x + 0);
}

export function apply(stickers, alg) {
  let s = stickers;
  for (const move of alg.split(/\s+/).filter(Boolean)) {
    const [axis, layers, dir] = MOVES[move[0]];
    const turns = move.includes("2") ? 2 : 1;
    const d = move.includes("'") ? -dir : dir;
    for (let t = 0; t < turns; t++) {
      s = s.map(k => layers.includes(k.p[axis])
        ? { p: quarter(k.p, axis, d), n: quarter(k.n, axis, d), c: k.c } : k);
    }
  }
  return s;
}

export const invert = alg => alg.split(/\s+/).reverse()
  .map(m => m.endsWith("2") ? m : m.endsWith("'") ? m.slice(0, -1) : m + "'").join(" ");

export function at(s, p, n) {
  return s.find(k => k.p.every((v, i) => v === p[i]) && k.n.every((v, i) => v === n[i])).c;
}

// Top face as you look down on it: back row first, left to right.
export function topFace(s) {
  const out = [];
  for (const z of [-1, 0, 1]) for (const x of [-1, 0, 1]) out.push(at(s, [x, 1, z], FACES.U));
  return out;
}

// Yellow on top. The sides in the order they come to the front with each "y" turn.
const SIDES = ["G", "O", "B", "R"];
export function yellowTop(front = "G") {
  const i = SIDES.indexOf(front);
  const side = k => SIDES[(i + k) % 4];
  return { U: "Y", D: "W", F: side(0), R: side(1), B: side(2), L: side(3) };
}

// The position an algorithm fixes.
export const caseState = (alg, front) => apply(solved(yellowTop(front)), invert(alg));

// Where each top piece goes during an algorithm: [from, to] pairs, leaving out the ones that stay put.
export function journeys(alg) {
  const tagged = solved().map(k => ({ ...k, c: k.n[1] === 1 ? k.p : null }));
  return apply(tagged, alg).filter(k => k.c && String(k.c) !== String(k.p)).map(k => [k.c, k.p]);
}
