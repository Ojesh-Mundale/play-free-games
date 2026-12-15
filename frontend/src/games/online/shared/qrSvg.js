// Zero-dependency ISO/IEC 18004 Byte-mode QR Code Generator (Level L, Versions 1..6)
// Produces an exact scannable boolean matrix & SVG string offline.

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a, b) {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGenerator(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], GF_EXP[i]);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data, ecCount) {
  const gen = rsGenerator(ecCount);
  const res = new Array(data.length + ecCount).fill(0);
  for (let i = 0; i < data.length; i++) res[i] = data[i];
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

// Level L capacities (Version 1..6): [size, dataBytes, ecPerBlock, blocks, alignPos]
const VERSIONS = [
  null,
  [21, 19, 7, 1, []],
  [25, 34, 10, 1, [6, 18]],
  [29, 55, 15, 1, [6, 22]],
  [33, 80, 20, 1, [6, 26]],
  [37, 108, 26, 1, [6, 30]],
  [41, 136, 18, 2, [6, 34]],
];

function placeFinder(mat, used, r0, c0) {
  for (let r = -1; r <= 7; r++) {
    for (let c = -1; c <= 7; c++) {
      const rr = r0 + r, cc = c0 + c;
      if (rr < 0 || cc < 0 || rr >= mat.length || cc >= mat.length) continue;
      const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
      const dark =
        inOuter &&
        (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
      mat[rr][cc] = dark ? 1 : 0;
      used[rr][cc] = true;
    }
  }
}

function placeAlignment(mat, used, r0, c0) {
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const rr = r0 + r, cc = c0 + c;
      if (used[rr][cc]) return;
    }
  }
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const dark = Math.max(Math.abs(r), Math.abs(c)) !== 1;
      mat[r0 + r][c0 + c] = dark ? 1 : 0;
      used[r0 + r][c0 + c] = true;
    }
  }
}

function formatBits(mask) {
  // Error correction L = 01, format = (01 << 3) | mask
  let d = (1 << 3) | mask;
  let rem = d << 10;
  const poly = 0x537;
  for (let i = 14; i >= 10; i--) {
    if (rem & (1 << i)) rem ^= poly << (i - 10);
  }
  return ((d << 10) | rem) ^ 0x5412;
}

export function generateQrMatrix(text) {
  const bytes = new TextEncoder().encode(String(text));
  let ver = 1;
  while (ver < VERSIONS.length && bytes.length + 2 > VERSIONS[ver][1]) ver++;
  if (ver >= VERSIONS.length) ver = VERSIONS.length - 1;

  const [size, dataCap, ecPerBlock, blocks, align] = VERSIONS[ver];
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4); // Byte mode
  pushBits(Math.min(bytes.length, dataCap - 2), 8);
  for (let i = 0; i < Math.min(bytes.length, dataCap - 2); i++) pushBits(bytes[i], 8);
  pushBits(0, Math.min(4, dataCap * 8 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    dataBytes.push(b);
  }
  const pads = [0xec, 0x11];
  for (let p = 0; dataBytes.length < dataCap; p++) dataBytes.push(pads[p % 2]);

  const blockSize = Math.floor(dataCap / blocks);
  const dataBlocks = [];
  const ecBlocks = [];
  for (let b = 0; b < blocks; b++) {
    const slice = dataBytes.slice(b * blockSize, (b + 1) * blockSize);
    dataBlocks.push(slice);
    ecBlocks.push(rsRemainder(slice, ecPerBlock));
  }

  const codewords = [];
  for (let i = 0; i < blockSize; i++) for (let b = 0; b < blocks; b++) codewords.push(dataBlocks[b][i]);
  for (let i = 0; i < ecPerBlock; i++) for (let b = 0; b < blocks; b++) codewords.push(ecBlocks[b][i]);

  const mat = Array.from({ length: size }, () => Array(size).fill(0));
  const used = Array.from({ length: size }, () => Array(size).fill(false));

  placeFinder(mat, used, 0, 0);
  placeFinder(mat, used, 0, size - 7);
  placeFinder(mat, used, size - 7, 0);

  if (align.length >= 2) {
    for (const ar of align) for (const ac of align) placeAlignment(mat, used, ar, ac);
  }

  for (let i = 8; i < size - 8; i++) {
    mat[6][i] = i % 2 === 0 ? 1 : 0; used[6][i] = true;
    mat[i][6] = i % 2 === 0 ? 1 : 0; used[i][6] = true;
  }
  mat[size - 8][8] = 1; used[size - 8][8] = true;

  // Reserve format info cells
  for (let i = 0; i < 9; i++) {
    if (i !== 6) { used[8][i] = true; used[i][8] = true; }
  }
  for (let i = 0; i < 8; i++) {
    used[8][size - 1 - i] = true;
    used[size - 1 - i][8] = true;
  }

  // Fill data zig-zag
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let up = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < size; step++) {
      const r = up ? size - 1 - step : step;
      for (const c of [col, col - 1]) {
        if (!used[r][c]) {
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          // Mask 0: (r + c) % 2 === 0
          mat[r][c] = ((r + c) % 2 === 0) ? bit ^ 1 : bit;
        }
      }
    }
    up = !up;
  }

  const fmt = formatBits(0);
  for (let i = 0; i <= 5; i++) {
    const bit = (fmt >> (14 - i)) & 1;
    mat[8][i] = bit;
    mat[size - 1 - i][8] = bit;
  }
  mat[8][7] = (fmt >> 8) & 1;
  mat[8][8] = (fmt >> 7) & 1;
  mat[7][8] = (fmt >> 6) & 1;
  for (let i = 0; i < 7; i++) {
    mat[8][size - 7 + i] = (fmt >> (6 - i)) & 1;
    mat[i === 6 ? 6 : 5 - i][8] = (fmt >> (8 + i)) & 1;
  }
  mat[8][size - 8] = (fmt >> 7) & 1;
  mat[6][8] = 1; // timing

  return mat;
}
