/**
 * QR code encoder — byte mode, error-correction level M, versions 1-6.
 *
 * Ported verbatim from the "Peace Staff — ID Cards Preview" artifact
 * (its qrMatrix chain: QR_M, qrUtf8, qrGfMul, qrRsDivisor,
 * qrRsRemainder, qrDataCodewords, qrFinalBits, qrMaskBit, qrBuild,
 * qrPenalty, qrMatrix). Best mask of 8 is picked by penalty score.
 *
 * Returns a 2D array of 0/1 modules, or null when the text needs a
 * version above 6.
 */

const QR_M = [
  null,
  { ec: 10, blocks: 1, data: 16, align: [] },
  { ec: 16, blocks: 1, data: 28, align: [6, 18] },
  { ec: 26, blocks: 1, data: 44, align: [6, 22] },
  { ec: 18, blocks: 2, data: 64, align: [6, 26] },
  { ec: 24, blocks: 2, data: 86, align: [6, 30] },
  { ec: 16, blocks: 4, data: 108, align: [6, 34] },
];

function qrUtf8(s) {
  const out = [];
  for (let i = 0; i < s.length; i++) {
    const c = s.codePointAt(i);
    if (c > 0xffff) i++;
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return out;
}

function qrGfMul(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ (((z >>> 7) & 1) * 0x11d);
    if (((y >>> i) & 1) !== 0) z ^= x;
  }
  return z;
}

function qrRsDivisor(deg) {
  const result = [];
  let root = 1;
  for (let i = 0; i < deg - 1; i++) result.push(0);
  result.push(1);
  for (let j = 0; j < deg; j++) {
    for (let k = 0; k < result.length; k++) {
      result[k] = qrGfMul(result[k], root);
      if (k + 1 < result.length) result[k] ^= result[k + 1];
    }
    root = qrGfMul(root, 0x02);
  }
  return result;
}

function qrRsRemainder(data, divisor) {
  const result = divisor.map(() => 0);
  data.forEach((b) => {
    const factor = b ^ result.shift();
    result.push(0);
    divisor.forEach((coef, i) => {
      result[i] ^= qrGfMul(coef, factor);
    });
  });
  return result;
}

function qrDataCodewords(bytes, version) {
  const capBits = QR_M[version].data * 8;
  const bits = [];
  function push(val, len) {
    for (let t = len - 1; t >= 0; t--) bits.push((val >>> t) & 1);
  }
  push(0x4, 4);
  push(bytes.length, 8);
  bytes.forEach((b) => push(b, 8));
  const term = Math.min(4, capBits - bits.length);
  for (let i = 0; i < term; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);
  for (let pad = 0xec; bits.length < capBits; pad ^= 0xec ^ 0x11) push(pad, 8);
  const out = [];
  for (let j = 0; j < bits.length; j += 8) {
    let byte = 0;
    for (let k = 0; k < 8; k++) byte = (byte << 1) | bits[j + k];
    out.push(byte);
  }
  return out;
}

function qrFinalBits(bytes, version) {
  const spec = QR_M[version];
  const data = qrDataCodewords(bytes, version);
  const perBlock = spec.data / spec.blocks;
  const divisor = qrRsDivisor(spec.ec);
  const blocks = [];
  const ecs = [];
  for (let i = 0; i < spec.blocks; i++) {
    const block = data.slice(i * perBlock, (i + 1) * perBlock);
    blocks.push(block);
    ecs.push(qrRsRemainder(block, divisor));
  }
  const out = [];
  function pushByte(b) {
    for (let t = 7; t >= 0; t--) out.push((b >>> t) & 1);
  }
  for (let j = 0; j < perBlock; j++) blocks.forEach((bl) => pushByte(bl[j]));
  for (let j = 0; j < spec.ec; j++) ecs.forEach((e) => pushByte(e[j]));
  const remainder = version === 1 ? 0 : 7;
  for (let j = 0; j < remainder; j++) out.push(0);
  return out;
}

function qrMaskBit(mask, x, y) {
  switch (mask) {
    case 0: return (x + y) % 2 === 0;
    case 1: return y % 2 === 0;
    case 2: return x % 3 === 0;
    case 3: return (x + y) % 3 === 0;
    case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
    case 5: return (x * y) % 2 + (x * y) % 3 === 0;
    case 6: return ((x * y) % 2 + (x * y) % 3) % 2 === 0;
    default: return ((x + y) % 2 + (x * y) % 3) % 2 === 0;
  }
}

function qrBuild(bytes, version, mask) {
  const size = 17 + 4 * version;
  const m = [];
  const fn = [];
  for (let y = 0; y < size; y++) {
    m.push(new Array(size).fill(0));
    fn.push(new Array(size).fill(false));
  }
  function setFn(fx, fy, dark) {
    if (fx >= 0 && fx < size && fy >= 0 && fy < size) {
      m[fy][fx] = dark ? 1 : 0;
      fn[fy][fx] = true;
    }
  }
  for (let i = 0; i < size; i++) {
    setFn(6, i, i % 2 === 0);
    setFn(i, 6, i % 2 === 0);
  }
  [[0, 0], [size - 7, 0], [0, size - 7]].forEach((c) => {
    for (let dy = -1; dy <= 7; dy++) {
      for (let dx = -1; dx <= 7; dx++) {
        const dist = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
        setFn(c[0] + dx, c[1] + dy, dist !== 2 && dist !== 4);
      }
    }
  });
  const align = QR_M[version].align;
  align.forEach((cy) => {
    align.forEach((cx) => {
      const corner =
        (cx === align[0] && cy === align[0]) ||
        (cx === align[0] && cy === align[align.length - 1]) ||
        (cx === align[align.length - 1] && cy === align[0]);
      if (corner) return;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          setFn(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    });
  });
  for (let i = 0; i < 6; i++) { setFn(8, i, true); setFn(i, 8, true); }
  setFn(8, 7, true); setFn(8, 8, true); setFn(7, 8, true);
  for (let i = 9; i < 15; i++) setFn(14 - i, 8, true);
  for (let i = 0; i < 8; i++) setFn(size - 1 - i, 8, true);
  for (let i = 8; i < 15; i++) setFn(8, size - 15 + i, true);
  setFn(8, size - 8, true);
  const bits = qrFinalBits(bytes, version);
  let idx = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (!fn[y][x]) {
          let bit = idx < bits.length ? bits[idx] : 0;
          idx++;
          if (qrMaskBit(mask, x, y)) bit ^= 1;
          m[y][x] = bit;
        }
      }
    }
  }
  // Format info — ECL M is 00, so fmtData is just the mask.
  const fmtData = mask;
  let rem = fmtData;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ (((rem >>> 9) & 1) * 0x537);
  const fmt = ((fmtData << 10) | rem) ^ 0x5412;
  function fmtBit(k) {
    return ((fmt >>> k) & 1) !== 0;
  }
  for (let i = 0; i < 6; i++) setFn(8, i, fmtBit(i));
  setFn(8, 7, fmtBit(6));
  setFn(8, 8, fmtBit(7));
  setFn(7, 8, fmtBit(8));
  for (let i = 9; i < 15; i++) setFn(14 - i, 8, fmtBit(i));
  for (let i = 0; i < 8; i++) setFn(size - 1 - i, 8, fmtBit(i));
  for (let i = 8; i < 15; i++) setFn(8, size - 15 + i, fmtBit(i));
  setFn(8, size - 8, true);
  return { size, m };
}

function qrPenalty(m, size) {
  let score = 0;
  function runScore(line) {
    let s = 0;
    let r = 1;
    for (let i = 1; i <= line.length; i++) {
      if (i < line.length && line[i] === line[i - 1]) r++;
      else {
        if (r >= 5) s += 3 + (r - 5);
        r = 1;
      }
    }
    return s;
  }
  for (let y = 0; y < size; y++) score += runScore(m[y]);
  for (let x = 0; x < size; x++) {
    const col = [];
    for (let y = 0; y < size; y++) col.push(m[y][x]);
    score += runScore(col);
  }
  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < size - 1; x++) {
      if (m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) score += 3;
    }
  }
  let dark = 0;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) dark += m[y][x];
  const total = size * size;
  score += Math.floor(Math.abs((dark * 20 - total * 10) / total)) * 10;
  return score;
}

function qrMatrix(text) {
  const bytes = qrUtf8(text);
  let version = 0;
  for (let v = 1; v <= 6; v++) {
    if (bytes.length <= QR_M[v].data - 2) {
      version = v;
      break;
    }
  }
  if (!version) return null;
  let best = null;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const cand = qrBuild(bytes, version, mask);
    const s = qrPenalty(cand.m, cand.size);
    if (s < bestScore) {
      bestScore = s;
      best = cand;
    }
  }
  return best;
}

/**
 * QR modules for `text` — 2D array of 0/1, or null when the text
 * needs a version above 6.
 */
export function qrModulesFor(text) {
  const q = qrMatrix(text);
  return q ? q.m : null;
}
