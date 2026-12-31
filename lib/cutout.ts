export type Cut = { strength: number; gaps: boolean };

/** Finds the background of a photo and returns how solid each pixel is (0 or 255). */
export function findShape(img: ImageData, { strength, gaps }: Cut): Uint8ClampedArray {
  const { data: d, width: w, height: h } = img;
  const n = w * h;
  const out = new Uint8ClampedArray(n);
  let clear = 0;
  for (let i = 0; i < n; i++) if (d[i * 4 + 3] < 128) clear++;
  if (clear > n * 0.02) { // already cut out, for example a transparent PNG
    for (let i = 0; i < n; i++) out[i] = d[i * 4 + 3] >= 128 ? 255 : 0;
    return out;
  }
  // The most common colours along the photo's edge are the background
  const border: number[] = [];
  for (let x = 0; x < w; x += 2) border.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y += 2) border.push(y * w, y * w + w - 1);
  const bins = new Map<number, [number, number, number, number]>();
  for (const i of border) {
    const [r, g, b] = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]];
    const key = ((r >> 5) << 10) | ((g >> 5) << 5) | (b >> 5);
    const at = bins.get(key) ?? [0, 0, 0, 0];
    at[0] += r; at[1] += g; at[2] += b; at[3]++;
    bins.set(key, at);
  }
  const back = [...bins.values()].filter((b) => b[3] > border.length * 0.03).sort((a, b) => b[3] - a[3]).slice(0, 10).map((b) => [b[0] / b[3], b[1] / b[3], b[2] / b[3]]);
  const far = (i: number) => {
    let best = 1e9;
    for (const c of back) {
      const [r, g, b] = [d[i * 4] - c[0], d[i * 4 + 1] - c[1], d[i * 4 + 2] - c[2]];
      best = Math.min(best, r * r * 0.9 + g * g * 1.2 + b * b * 0.7 + ((r - g) ** 2 + (g - b) ** 2) * 0.8); // a colour change counts more than a shadow
    }
    return Math.sqrt(best);
  };
  const bg = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0, tail = 0;
  const add = (i: number) => { bg[i] = 1; queue[tail++] = i; };
  for (const i of border) if (!bg[i] && far(i) < strength) add(i);
  while (head < tail) {
    const i = queue[head++];
    const x = i % w;
    for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
      if (j < 0 || j >= n || bg[j]) continue;
      const step = Math.abs(d[i * 4] - d[j * 4]) + Math.abs(d[i * 4 + 1] - d[j * 4 + 1]) + Math.abs(d[i * 4 + 2] - d[j * 4 + 2]);
      const f = far(j);
      if (f < strength || (f < strength * 2 && step < 7)) add(j); // follows soft shadows
    }
  }
  if (gaps) for (let i = 0; i < n; i++) if (!bg[i] && far(i) < strength * 0.7) bg[i] = 1;

  for (let i = 0; i < n; i++) out[i] = bg[i] ? 0 : 255;
  return tidy(out, w, h, false);
}

/** Removes stray specks and, if asked, closes pinholes such as the shine on a bead. */
export function tidy(shape: Uint8ClampedArray, w: number, h: number, close: boolean): Uint8ClampedArray {
  const n = w * h;
  const queue = new Int32Array(n);
  /** Labels every separate piece whose value is `want`. */
  const pieces = (want: number) => {
    const label = new Int32Array(n);
    const sizes = [0];
    const boxes = [[0, 0, 0, 0]];
    for (let s = 0; s < n; s++) {
      if (shape[s] !== want || label[s]) continue;
      const id = sizes.length;
      let head = 0, tail = 0;
      queue[tail++] = s;
      label[s] = id;
      const box = [w, h, 0, 0];
      while (head < tail) {
        const i = queue[head++];
        const x = i % w, y = (i - x) / w;
        if (x < box[0]) box[0] = x;
        if (y < box[1]) box[1] = y;
        if (x > box[2]) box[2] = x;
        if (y > box[3]) box[3] = y;
        for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && shape[j] === want && !label[j]) { label[j] = id; queue[tail++] = j; }
      }
      sizes.push(tail);
      boxes.push(box);
    }
    return { label, sizes, boxes };
  };
  const solid = pieces(255);
  const most = solid.sizes.reduce((a, b) => Math.max(a, b), 0);
  const main = solid.boxes[solid.sizes.indexOf(most)];
  const reach = Math.max(main[2] - main[0], main[3] - main[1]) * 0.08;
  // Keep the biggest piece, and smaller ones only when they hang close to it or are large themselves
  const keep = solid.sizes.map((size, k) => {
    const b = solid.boxes[k];
    const near = b[2] > main[0] - reach && b[0] < main[2] + reach && b[3] > main[1] - reach && b[1] < main[3] + reach;
    return k > 0 && (size >= most * (close ? 0.05 : 0.25) || (near && size >= most * 0.002));
  });
  for (let i = 0; i < n; i++) if (shape[i] && !keep[solid.label[i]]) shape[i] = 0;
  if (close) {
    const holes = pieces(0);
    for (let i = 0; i < n; i++) if (holes.label[i] && holes.sizes[holes.label[i]] < most * 0.004) shape[i] = 255;
  }
  return shape;
}

/** Removes the connected area that has the colour at this point. */
export function eraseArea(img: ImageData, shape: Uint8ClampedArray, x: number, y: number) {
  const { data: d, width: w, height: h } = img;
  const s = Math.round(y) * w + Math.round(x);
  if (!shape[s]) return;
  const queue = [s];
  shape[s] = 0;
  while (queue.length) {
    const i = queue.pop()!;
    const c = i % w;
    for (const j of [c ? i - 1 : -1, c < w - 1 ? i + 1 : -1, i - w, i + w]) {
      if (j < 0 || j >= w * h || !shape[j]) continue;
      const step = Math.hypot(d[i * 4] - d[j * 4], d[i * 4 + 1] - d[j * 4 + 1], d[i * 4 + 2] - d[j * 4 + 2]);
      const far = Math.hypot(d[s * 4] - d[j * 4], d[s * 4 + 1] - d[j * 4 + 1], d[s * 4 + 2] - d[j * 4 + 2]);
      if (step < 14 && far < 48) { shape[j] = 0; queue.push(j); }
    }
  }
}

/** Softens the outline by about one pixel and pulls it in, so no background colour is left on the edge. */
export function soften(shape: Uint8ClampedArray, w: number, h: number) {
  const out = new Uint8ClampedArray(shape.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!shape[i]) continue;
    let sum = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) sum += shape[i + dy * w + dx];
    out[i] = Math.max(0, (sum / 9 - 90) * 1.55);
  }
  return out;
}
