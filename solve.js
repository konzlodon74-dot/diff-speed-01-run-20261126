// Fast drop-in for makefun-diff 1.0.0: same greedy Myers script (deletion wins
// ties, no pruning, full snakes), computed on integer line ids with typed
// arrays. The V array of every edit distance is kept (compact slices) so the
// backtrack replays the exact furthest-reaching choices, snakes included.

const KEEP = 0;
const DEL = 1;
const INS = 2;

function tokenize(text, lines) {
  let start = 0;
  const len = text.length;
  while (start < len) {
    const idx = text.indexOf('\n', start);
    if (idx === -1) {
      lines.push(text.slice(start));
      break;
    }
    lines.push(text.slice(start, idx + 1));
    start = idx + 1;
  }
  return lines;
}

export function run(input) {
  if (input === null || typeof input !== 'object' || typeof input.old !== 'string' || typeof input.new !== 'string') {
    throw new TypeError('makefun-diff: the input is { old, new }, two strings');
  }
  const aLines = tokenize(input.old, []);
  const bLines = tokenize(input.new, []);
  const n = aLines.length;
  const m = bLines.length;

  // Map every distinct line to a small integer id shared by both texts.
  const ids = new Map();
  const a = new Int32Array(n);
  const b = new Int32Array(m);
  for (let i = 0; i < n; i++) {
    const s = aLines[i];
    let id = ids.get(s);
    if (id === undefined) { id = ids.size; ids.set(s, id); }
    a[i] = id;
  }
  for (let i = 0; i < m; i++) {
    const s = bLines[i];
    let id = ids.get(s);
    if (id === undefined) { id = ids.size; ids.set(s, id); }
    b[i] = id;
  }

  // Common prefix, then common suffix of what is left.
  let prefix = 0;
  const minNM = n < m ? n : m;
  while (prefix < minNM && a[prefix] === b[prefix]) prefix++;
  let suffix = 0;
  while (suffix < n - prefix && suffix < m - prefix && a[n - 1 - suffix] === b[m - 1 - suffix]) suffix++;

  const N = n - prefix - suffix;
  const M = m - prefix - suffix;
  const aOff = prefix;
  const bOff = prefix;

  // Middle edit script as ops in forward order.
  let midOps = null; // Uint8Array of KEEP/DEL/INS
  if (N === 0 && M === 0) {
    midOps = new Uint8Array(0);
  } else if (N === 0) {
    midOps = new Uint8Array(M).fill(INS);
  } else if (M === 0) {
    midOps = new Uint8Array(N).fill(DEL);
  } else {
    midOps = myers(a, aOff, N, b, bOff, M);
  }

  // Change runs between kept lines, over prefix + middle + suffix.
  const changes = [];
  let o = 0;
  let p = 0;
  let deleted = 0;
  let inserted = 0;
  const noteKeep = (count) => { o += count; p += count; };
  const noteChange = (kind, count) => {
    let c = changes.length ? changes[changes.length - 1] : undefined;
    if (c === undefined || c.o + c.dels !== o || c.p + c.ins !== p) {
      c = { o, p, dels: 0, ins: 0 };
      changes.push(c);
    }
    if (kind === DEL) { c.dels += count; o += count; deleted += count; }
    else { c.ins += count; p += count; inserted += count; }
  };
  if (prefix > 0) noteKeep(prefix);
  // Coalesce middle ops into runs on the fly.
  let i = 0;
  const midLen = midOps.length;
  while (i < midLen) {
    const kind = midOps[i];
    let j = i + 1;
    while (j < midLen && midOps[j] === kind) j++;
    if (kind === KEEP) noteKeep(j - i);
    else noteChange(kind, j - i);
    i = j;
  }
  if (suffix > 0) noteKeep(suffix);

  // Hunks: change runs at most 6 kept lines apart share one.
  const hunks = [];
  for (const c of changes) {
    const h = hunks.length ? hunks[hunks.length - 1] : undefined;
    const prev = h ? h[h.length - 1] : undefined;
    if (prev !== undefined && c.o - (prev.o + prev.dels) <= 6) h.push(c);
    else hunks.push([c]);
  }

  const out = [`makefun-diff/1 old=${n} new=${m} hunks=${hunks.length} deleted=${deleted} inserted=${inserted}\n`];
  for (const h of hunks) {
    const first = h[0];
    const last = h[h.length - 1];
    const oldStart = first.o > 3 ? first.o - 3 : 0;
    const newStart = first.p - (first.o - oldStart);
    const tail = n - (last.o + last.dels);
    const after = tail < 3 ? tail : 3;
    const oldEnd = last.o + last.dels + after;
    const newEnd = last.p + last.ins + after;
    out.push(`@ ${oldStart + 1} ${oldEnd - oldStart} ${newStart + 1} ${newEnd - newStart}\n`);
    let at = oldStart;
    for (const c of h) {
      for (; at < c.o; at++) out.push(written('=', aLines[at]));
      for (let t = 0; t < c.dels; t++) out.push(written('-', aLines[c.o + t]));
      for (let t = 0; t < c.ins; t++) out.push(written('+', bLines[c.p + t]));
      at = c.o + c.dels;
    }
    for (; at < oldEnd; at++) out.push(written('=', aLines[at]));
  }
  return out.join('');
}

function written(op, line) {
  return line.charCodeAt(line.length - 1) === 10 ? op + line : `${op}${line}\n%\n`;
}

// Greedy Myers furthest-reaching search on id arrays; returns ops forward.
function myers(a, aOff, N, b, bOff, M) {
  const maxD = N + M;
  const offset = maxD;
  const V = new Int32Array(2 * maxD + 1);
  V.fill(-1);
  const trace = [];

  // d = 0: the opening snake.
  let x = 0;
  while (x < N && x < M && a[aOff + x] === b[bOff + x]) x++;
  V[offset] = x;
  trace.push(Int32Array.of(x));
  let D = -1;
  if (x === N && x === M) D = 0;

  for (let d = 1; d <= maxD && D === -1; d++) {
    for (let k = -d; k <= d; k += 2) {
      const idx = offset + k;
      let xDel = -1;
      let xIns = -1;
      if (k > -d) {
        const prev = V[idx - 1];
        if (prev >= 0 && prev < N) xDel = prev + 1;
      }
      if (k < d) {
        const prev = V[idx + 1];
        if (prev >= 0 && prev - (k + 1) < M) xIns = prev;
      }
      if (xDel < 0 && xIns < 0) {
        V[idx] = -1;
        continue;
      }
      // Furthest into the old text; the deletion when both reach one point.
      let cx = xDel >= xIns ? xDel : xIns;
      let cy = cx - k;
      while (cx < N && cy < M && a[aOff + cx] === b[bOff + cy]) { cx++; cy++; }
      V[idx] = cx;
      if (cx === N && cy === M) { D = d; break; }
    }
    // Keep a compact copy of this distance's diagonals for the backtrack.
    const slice = new Int32Array(2 * d + 1);
    for (let k = -d; k <= d; k++) slice[k + d] = V[offset + k];
    trace.push(slice);
  }
  if (D === -1) throw new Error('makefun-diff: the search ended without reaching both ends');

  // Backtrack: at each distance, recompute the winning predecessor from the
  // stored previous V, emit the snake keeps, then the edit itself.
  const rev = new Uint8Array(N + M);
  let revLen = 0;
  let bx = N;
  let by = M;
  for (let d = D; d >= 1; d--) {
    const k = bx - by;
    const prev = trace[d - 1];
    const pd = d - 1;
    let xDel = -1;
    let xIns = -1;
    if (k > -d) {
      const pv = prev[k - 1 + pd];
      if (pv >= 0 && pv < N) xDel = pv + 1;
    }
    if (k < d) {
      const pv = prev[k + 1 + pd];
      if (pv >= 0 && pv - (k + 1) < M) xIns = pv;
    }
    const byDel = xDel >= xIns;
    const x0 = byDel ? xDel : xIns;
    const y0 = x0 - k;
    for (let s = bx - x0; s > 0; s--) rev[revLen++] = KEEP;
    if (byDel) { rev[revLen++] = DEL; bx = x0 - 1; by = y0; }
    else { rev[revLen++] = INS; bx = x0; by = y0 - 1; }
  }
  for (let s = bx; s > 0; s--) rev[revLen++] = KEEP;

  const ops = new Uint8Array(revLen);
  for (let t = 0; t < revLen; t++) ops[t] = rev[revLen - 1 - t];
  return ops;
}
