/**
 * Cuts one object out of a busy photo. Everything outside the box is background; the colours there and
 * inside the box are learned, then the cheapest outline between the two is found (the "GrabCut" method).
 */
export type Box = { x: number; y: number; w: number; h: number };
type Rgb = Uint8ClampedArray;
const K = 5;

/** A blend of five colour clouds. */
function learn(px: Rgb, picks: Int32Array) {
  const n = picks.length;
  const mean = new Float64Array(K * 3);
  const of = new Uint8Array(n);
  // Spread the starting colours: each next one is far from those already chosen
  const best = new Float64Array(n).fill(1e12);
  let next = picks[n >> 1];
  for (let k = 0; k < K; k++) {
    for (let c = 0; c < 3; c++) mean[k * 3 + c] = px[next * 4 + c];
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const p = picks[i] * 4;
      const d = (px[p] - mean[k * 3]) ** 2 + (px[p + 1] - mean[k * 3 + 1]) ** 2 + (px[p + 2] - mean[k * 3 + 2]) ** 2;
      if (d < best[i]) best[i] = d;
      sum += best[i];
    }
    let aim = sum * ((k * 0.37 + 0.41) % 1);
    for (let i = 0; i < n; i++) { aim -= best[i]; if (aim <= 0) { next = picks[i]; break; } }
  }
  const count = new Float64Array(K);
  for (let round = 0; round < 8; round++) {
    const sum = new Float64Array(K * 3);
    count.fill(0);
    for (let i = 0; i < n; i++) {
      const p = picks[i] * 4;
      let low = 1e12, at = 0;
      for (let k = 0; k < K; k++) {
        const d = (px[p] - mean[k * 3]) ** 2 + (px[p + 1] - mean[k * 3 + 1]) ** 2 + (px[p + 2] - mean[k * 3 + 2]) ** 2;
        if (d < low) { low = d; at = k; }
      }
      of[i] = at;
      count[at]++;
      for (let c = 0; c < 3; c++) sum[at * 3 + c] += px[p + c];
    }
    for (let k = 0; k < K; k++) if (count[k]) for (let c = 0; c < 3; c++) mean[k * 3 + c] = sum[k * 3 + c] / count[k];
  }
  const cov = new Float64Array(K * 6);
  for (let i = 0; i < n; i++) {
    const p = picks[i] * 4, k = of[i];
    const a = px[p] - mean[k * 3], b = px[p + 1] - mean[k * 3 + 1], c = px[p + 2] - mean[k * 3 + 2];
    cov[k * 6] += a * a; cov[k * 6 + 1] += a * b; cov[k * 6 + 2] += a * c; cov[k * 6 + 3] += b * b; cov[k * 6 + 4] += b * c; cov[k * 6 + 5] += c * c;
  }
  const inv = new Float64Array(K * 6);
  const scale = new Float64Array(K);
  for (let k = 0; k < K; k++) {
    if (!count[k]) continue;
    const [a, b, c, d, e, f] = [0, 1, 2, 3, 4, 5].map((j) => cov[k * 6 + j] / count[k] + (j === 0 || j === 3 || j === 5 ? 6 : 0));
    const det = a * (d * f - e * e) - b * (b * f - c * e) + c * (b * e - c * d);
    [d * f - e * e, c * e - b * f, b * e - c * d, a * f - c * c, b * c - a * e, a * d - b * b].forEach((v, j) => { inv[k * 6 + j] = v / det; });
    scale[k] = count[k] / n / Math.sqrt(det);
  }
  /** How unlikely this pixel's colour is. */
  return (i: number) => {
    const p = i * 4;
    let sum = 0;
    for (let k = 0; k < K; k++) {
      if (!scale[k]) continue;
      const a = px[p] - mean[k * 3], b = px[p + 1] - mean[k * 3 + 1], c = px[p + 2] - mean[k * 3 + 2], j = k * 6;
      sum += scale[k] * Math.exp(-0.5 * (a * a * inv[j] + b * b * inv[j + 3] + c * c * inv[j + 5] + 2 * (a * b * inv[j + 1] + a * c * inv[j + 2] + b * c * inv[j + 4])));
    }
    return -Math.log(sum + 1e-12);
  };
}

/** Largest flow through a pixel grid (Boykov and Kolmogorov). `tie` above 0 pulls to the object, below 0 to the background. Returns 1 where the object is. */
function split(w: number, h: number, tie: Float32Array, links: Float32Array[]) {
  const n = w * h;
  const step = [1, w, w + 1, w - 1, -1, -w, -w - 1, -w + 1];
  const cap = new Float32Array(n * 8); // what is left on the link from a pixel to each neighbour
  for (let i = 0; i < n; i++) for (let d = 0; d < 4; d++) {
    const v = links[d][i];
    if (!v) continue;
    cap[i * 8 + d] = v;
    cap[(i + step[d]) * 8 + d + 4] = v;
  }
  const left = Float32Array.from(tie);
  const tree = new Int8Array(n); // 1 object, -1 background
  const parent = new Int8Array(n).fill(-1); // direction to the parent, 8 = root, 9 = orphan
  const stamp = new Int32Array(n), dist = new Int32Array(n);
  const inLine = new Uint8Array(n);
  let line = new Int32Array(n + 1), head = 0, size = 0;
  const push = (i: number) => { if (inLine[i]) return; inLine[i] = 1; line[(head + size++) % (n + 1)] = i; };
  for (let i = 0; i < n; i++) if (left[i]) { tree[i] = left[i] > 0 ? 1 : -1; parent[i] = 8; dist[i] = 1; push(i); }
  const back = (d: number) => (d + 4) % 8;
  const orphans: number[] = [];
  let time = 0;
  while (size) {
    const i = line[head];
    // Grow until the two trees touch
    let from = -1, dir = 0;
    if (tree[i]) for (let d = 0; d < 8; d++) {
      const has = tree[i] > 0 ? cap[i * 8 + d] : 0;
      const j = i + step[d];
      if (tree[i] < 0 && (j < 0 || j >= n || !cap[j * 8 + back(d)])) continue;
      if (tree[i] > 0 && !has) continue;
      if (!tree[j]) { tree[j] = tree[i]; parent[j] = back(d); stamp[j] = stamp[i]; dist[j] = dist[i] + 1; push(j); }
      else if (tree[j] !== tree[i]) { if (tree[i] > 0) { from = i; dir = d; } else { from = j; dir = back(d); } break; }
      else if (stamp[j] <= stamp[i] && dist[j] > dist[i] + 1 && parent[j] < 8) { parent[j] = back(d); stamp[j] = stamp[i]; dist[j] = dist[i] + 1; }
    }
    if (from < 0) { head = (head + 1) % (n + 1); size--; inLine[i] = 0; continue; }
    // Push flow along the path just found
    time++;
    const to = from + step[dir];
    let most = cap[from * 8 + dir];
    let v = from;
    while (parent[v] !== 8) { const d = parent[v], u = v + step[d]; most = Math.min(most, cap[u * 8 + back(d)]); v = u; }
    most = Math.min(most, left[v]);
    v = to;
    while (parent[v] !== 8) { const d = parent[v]; most = Math.min(most, cap[v * 8 + d]); v += step[d]; }
    most = Math.min(most, -left[v]);
    cap[from * 8 + dir] -= most;
    cap[to * 8 + back(dir)] += most;
    v = from;
    while (parent[v] !== 8) {
      const d = parent[v], u = v + step[d];
      cap[v * 8 + d] += most;
      if (!(cap[u * 8 + back(d)] -= most)) { orphans.push(v); parent[v] = 9; }
      v = u;
    }
    if (!(left[v] -= most)) { orphans.push(v); parent[v] = 9; }
    v = to;
    while (parent[v] !== 8) {
      const d = parent[v], u = v + step[d];
      cap[u * 8 + back(d)] += most;
      if (!(cap[v * 8 + d] -= most)) { orphans.push(v); parent[v] = 9; }
      v = u;
    }
    if (!(left[v] += most)) { orphans.push(v); parent[v] = 9; }
    // Find new parents for the pixels that were cut off
    while (orphans.length) {
      const o = orphans.pop()!;
      const side = tree[o];
      let low = 1e9, pick = -1;
      for (let d = 0; d < 8; d++) {
        const j = o + step[d];
        if (j < 0 || j >= n || tree[j] !== side || !(side > 0 ? cap[j * 8 + back(d)] : cap[o * 8 + d])) continue;
        let u = j, far = 0;
        for (;;) {
          if (stamp[u] === time) { far += dist[u]; break; }
          const p = parent[u];
          far++;
          if (p === 8) { stamp[u] = time; dist[u] = 1; break; }
          if (p === 9 || p < 0) { far = 1e9; break; }
          u += step[p];
        }
        if (far >= 1e9) continue;
        if (far < low) { low = far; pick = d; }
        for (u = j; stamp[u] !== time; u += step[parent[u]]) { stamp[u] = time; dist[u] = far--; }
      }
      if (pick >= 0) { parent[o] = pick; stamp[o] = time; dist[o] = low + 1; continue; }
      for (let d = 0; d < 8; d++) {
        const j = o + step[d];
        if (j < 0 || j >= n || tree[j] !== side) continue;
        if (side > 0 ? cap[j * 8 + back(d)] : cap[o * 8 + d]) push(j);
        if (parent[j] < 8 && parent[j] === back(d)) { orphans.push(j); parent[j] = 9; }
      }
      tree[o] = 0;
      parent[o] = -1;
    }
  }
  return tree;
}

/** Returns how solid each pixel is (0 or 255). `bias` above 0 keeps more, below 0 removes more. */
export function grabCut(img: ImageData, box: Box, bias = 0): Uint8ClampedArray {
  const { width: w, height: h, data: px } = img;
  const n = w * h;
  const inside = new Uint8Array(n);
  for (let y = Math.max(1, Math.ceil(box.y)); y < Math.min(h - 1, box.y + box.h); y++) for (let x = Math.max(1, Math.ceil(box.x)); x < Math.min(w - 1, box.x + box.w); x++) inside[y * w + x] = 1;
  let shape = Uint8Array.from(inside);
  // Neighbours with alike colours want to stay together
  const steps: [number, number][] = [[1, 0], [0, 1], [1, 1], [-1, 1]];
  const diff = (i: number, j: number) => (px[i * 4] - px[j * 4]) ** 2 + (px[i * 4 + 1] - px[j * 4 + 1]) ** 2 + (px[i * 4 + 2] - px[j * 4 + 2]) ** 2;
  let sum = 0, pairs = 0;
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const i = y * w + x; sum += diff(i, i + 1) + diff(i, i + w); pairs += 2; }
  const beta = 1 / Math.max(1e-6, (2 * sum) / pairs);
  const links = steps.map(([dx, dy]) => {
    const out = new Float32Array(n);
    const g = 28 / Math.hypot(dx, dy);
    for (let y = 0; y < h - dy; y++) for (let x = dx < 0 ? 1 : 0; x < w - Math.max(0, dx); x++) { const i = y * w + x; out[i] = g * Math.exp(-beta * diff(i, i + dy * w + dx)); }
    return out;
  });
  const tie = new Float32Array(n);
  for (let round = 0; round < 5; round++) {
    const every = Math.max(1, Math.floor(n / 60000));
    const picks = (want: number) => { const list: number[] = []; for (let i = 0; i < n; i += every) if (shape[i] === want) list.push(i); return Int32Array.from(list); };
    const [a, b] = [picks(1), picks(0)];
    if (a.length < 50 || b.length < 50) break;
    const [object, back] = [learn(px, a), learn(px, b)];
    for (let i = 0; i < n; i++) tie[i] = inside[i] ? back(i) - object(i) : -400;
    const tree = split(w, h, tie, links);
    const now = new Uint8Array(n);
    let moved = 0;
    for (let i = 0; i < n; i++) { now[i] = tree[i] > 0 ? 1 : 0; if (now[i] !== shape[i]) moved++; }
    shape = now;
    if (moved < n * 0.0005) break;
  }
  // The slider acts once, after the colours are learned; earlier it would feed on itself and wipe everything
  if (bias) {
    for (let i = 0; i < n; i++) if (inside[i]) tie[i] += bias;
    shape = Uint8Array.from(split(w, h, tie, links), (v) => (v > 0 ? 1 : 0));
  }
  const out = new Uint8ClampedArray(n);
  for (let i = 0; i < n; i++) out[i] = shape[i] ? 255 : 0;
  return out;
}
