// The 16 cases of 2-look OLL and 2-look PLL, in learning order.
export const GROUPS = [
  { id: "oll1", title: "Step 1: Yellow cross", note: "Only look at the yellow edges. Ignore the corners." },
  { id: "oll2", title: "Step 2: Yellow top", note: "The cross is done. Now turn the corners yellow." },
  { id: "pll1", title: "Step 3: Move the corners", note: "The top is all yellow. Look at the corner colors on the sides." },
  { id: "pll2", title: "Step 4: Move the edges", note: "The corners are right. Only edges are left." },
];

export const CASES = [
  { id: "line", group: "oll1", name: "Line", alg: "F R U R' U' F'", tip: "A yellow line across the middle. Hold it going left to right." },
  { id: "l", group: "oll1", name: "L shape", alg: "f R U R' U' f'", tip: "Two yellow edges make a corner. Hold them at the front and the right." },
  { id: "dot", group: "oll1", name: "Dot", alg: "F R U R' U' F' f R U R' U' f'", tip: "Only the center is yellow. It is the Line moves, then the L moves." },

  { id: "sune", group: "oll2", name: "Sune", alg: "R U R' U R U2 R'", tip: "One yellow corner. Hold it at the front left. You will see yellow on the front, at the right." },
  { id: "antisune", group: "oll2", name: "Antisune", alg: "R U2 R' U' R U' R'", tip: "One yellow corner. Hold it at the back right. You will see yellow on the front, at the left." },
  { id: "h", group: "oll2", name: "H", alg: "R U R' U R U' R' U R U2 R'", tip: "No yellow corners. Two sides each have a pair of yellows. Hold them left and right." },
  { id: "pi", group: "oll2", name: "Pi", alg: "R U2 R2 U' R2 U' R2 U2 R", tip: "No yellow corners. Only one side has a pair of yellows. Hold it on the left." },
  { id: "headlights", group: "oll2", name: "Headlights", alg: "R2 D' R U2 R' D R U2 R", tip: "Two yellow corners side by side. The other two yellows both face the same way. Hold those at the back." },
  { id: "t", group: "oll2", name: "T", alg: "r U R' U' r' F R F'", tip: "Two yellow corners side by side. Hold them on the right. The other yellows face front and back." },
  { id: "bowtie", group: "oll2", name: "Bowtie", alg: "F' r U R' U' r' F R", tip: "Two yellow corners across from each other. Hold it so the front shows yellow on the right." },

  { id: "tperm", group: "pll1", name: "Matching corners", alg: "R U R' U' R' F R2 U' R' U' R U R' F'", tip: "One side has two corners that match. Hold that side on the left." },
  { id: "yperm", group: "pll1", name: "No matching corners", alg: "F R U' R' U' R U R' F' R U R' U' R' F R F'", tip: "No side has two corners that match. Hold it any way you like." },

  { id: "ua", group: "pll2", name: "Ua", alg: "R U' R U R U R U' R' U' R2", tip: "One side is all one color. Hold it at the back. The front edge belongs on the right." },
  { id: "ub", group: "pll2", name: "Ub", alg: "R2 U R U R' U' R' U' R' U R'", tip: "One side is all one color. Hold it at the back. The front edge belongs on the left." },
  { id: "hperm", group: "pll2", name: "H", alg: "M2 U M2 U2 M2 U M2", tip: "Every edge belongs on the opposite side. Hold it any way you like." },
  { id: "zperm", group: "pll2", name: "Z", alg: "M' U M2 U M2 U M' U2 M2", tip: "Every edge swaps with the one next to it. Hold it so the front and left edges swap." },
];
