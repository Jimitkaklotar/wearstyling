import * as THREE from "three";
import type { Parts } from "./types";

type P = [number, number];
export type BeadSet = { kind: Parts["beads"][number]["kind"]; r: number; at: THREE.Vector3[]; out: THREE.Vector3[]; color: THREE.Color; wire: THREE.Vector3[]; closed: boolean };
export type Solid = { skin: THREE.BufferGeometry[]; mirrors: THREE.BufferGeometry[]; beads: BeadSet[] };

const unflat = (a: number[], k: number): P[] => Array.from({ length: a.length >> 1 }, (_, i) => [a[i * 2] * k, a[i * 2 + 1] * k]);

const within = (p: P, poly: P[]) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[j];
    if (ay > p[1] !== by > p[1] && p[0] < ((bx - ax) * (p[1] - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
};

/** Fewer points, same line. */
export function thin(line: P[], slack: number): P[] {
  if (line.length < 3) return line;
  const keep = new Uint8Array(line.length);
  keep[0] = keep[line.length - 1] = 1;
  const todo = [[0, line.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop()!;
    const [ax, ay] = line[a], dx = line[b][0] - ax, dy = line[b][1] - ay, len = Math.hypot(dx, dy);
    let far = 0, at = -1;
    for (let i = a + 1; i < b; i++) {
      const d = len < 1e-6 ? Math.hypot(line[i][0] - ax, line[i][1] - ay) : Math.abs((line[i][0] - ax) * dy - (line[i][1] - ay) * dx) / len;
      if (d > far) { far = d; at = i; }
    }
    if (far > slack) { keep[at] = 1; todo.push([a, at], [at, b]); }
  }
  return line.filter((_, i) => keep[i]);
}

/** Rounds off corners of a closed outline. */
const soft = (loop: P[]): P[] => loop.flatMap((p, i) => {
  const q = loop[(i + 1) % loop.length];
  return [[p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]] as P[];
});

const areaOf = (l: P[]) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

function blur(m: Float32Array, w: number, h: number) {
  const t = new Float32Array(m.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; t[i] = (m[i] * 2 + m[x ? i - 1 : i] + m[x < w - 1 ? i + 1 : i]) / 4; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; m[i] = (t[i] * 2 + t[y ? i - w : i] + t[y < h - 1 ? i + w : i]) / 4; }
}

/** Closed outlines where the mask crosses one half (marching squares). Solid areas wind one way, holes the other. */
function outlines(m: Float32Array, w: number, h: number): P[][] {
  const v = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : m[y * w + x]);
  const next = new Map<number, number>();
  const W = w + 3;
  const key = (x: number, y: number, down: number) => ((y + 1) * W + x + 1) * 2 + down; // an edge: from (x,y) to the right, or down
  for (let y = -1; y < h; y++) for (let x = -1; x < w; x++) {
    const a = v(x, y) > 0.5 ? 1 : 0, b = v(x + 1, y) > 0.5 ? 1 : 0, c = v(x + 1, y + 1) > 0.5 ? 1 : 0, d = v(x, y + 1) > 0.5 ? 1 : 0;
    const code = a * 8 + b * 4 + c * 2 + d;
    if (!code || code === 15) continue;
    const T = key(x, y, 0), R = key(x + 1, y, 1), B = key(x, y + 1, 0), L = key(x, y, 1);
    const link = (p: number, q: number) => next.set(p, q);
    if (code === 1) link(B, L); else if (code === 2) link(R, B); else if (code === 3) link(R, L); else if (code === 4) link(T, R);
    else if (code === 5) { link(T, L); link(B, R); } else if (code === 6) link(T, B); else if (code === 7) link(T, L); else if (code === 8) link(L, T);
    else if (code === 9) link(B, T); else if (code === 10) { link(L, B); link(R, T); } else if (code === 11) link(R, T); else if (code === 12) link(L, R);
    else if (code === 13) link(B, R); else link(L, B);
  }
  const spot = (k: number): P => {
    const down = k & 1, n = k >> 1, x = (n % W) - 1, y = Math.floor(n / W) - 1;
    const a = v(x, y), b = down ? v(x, y + 1) : v(x + 1, y), t = Math.min(1, Math.max(0, (0.5 - a) / (b - a || 1)));
    return down ? [x, y + t] : [x + t, y];
  };
  const loops: P[][] = [];
  while (next.size) {
    const first = next.keys().next().value as number;
    const loop: P[] = [];
    let k: number | undefined = first;
    while (k !== undefined && next.has(k)) { loop.push(spot(k)); const n: number = next.get(k)!; next.delete(k); k = n; }
    if (loop.length > 5) loops.push(loop);
  }
  return loops;
}

/** Makes a real solid from a cut-out photo. One unit is the height of the picture. */
export function solid(px: Uint8ClampedArray, w: number, h: number, depth: number, parts?: Parts): Solid {
  const X = (x: number) => (x - w / 2) / h;
  const Y = (y: number) => 0.5 - y / h;
  const T = depth * 0.075;
  const mask = new Float32Array(w * h);
  for (let i = 0; i < mask.length; i++) mask[i] = px[i * 4 + 3] / 255;
  const see = (x: number, y: number) => { const a = Math.round(x), b = Math.round(y); return a < 0 || b < 0 || a >= w || b >= h ? 0 : px[(b * w + a) * 4 + 3] / 255; };
  const wipe = (cx: number, cy: number, r: number) => {
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, cy + r); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, cx + r); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) mask[y * w + x] = 0;
  };
  const rounds = (parts?.rounds ?? []).map((r) => unflat(r, h));
  const middle = (poly: P[]): P => [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length];

  // 1. Beads: lay them along each drawn line. A line across the foot of a round part becomes a ring around it.
  const beads: BeadSet[] = [];
  const tilt = new Map<number, number>();
  const feet: { spots: P[]; r: number }[] = [];
  const hoops: { set: BeadSet; owner: number; r: number; R: number; cx: number; cy: number; angle: number; dip: number }[] = [];
  for (const b of parts?.beads ?? []) {
    const line = unflat(b.line, h), r = b.size * h;
    if (!line.length) continue;
    const start = line[0], end = line[line.length - 1];
    let length = 0;
    for (let i = 1; i < line.length; i++) length += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    const wire = b.kind === "wire" || b.kind === "silverwire";
    const n = length < r ? 1 : wire ? Math.max(3, Math.round(length / 9)) : Math.max(2, Math.round(length / (r * 2.04)) + 1);
    const spots: P[] = [];
    for (let i = 0, k = 1, gone = 0; i < n; i++) {
      const want = n === 1 ? 0 : (length * i) / (n - 1);
      let seg = k < line.length ? Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]) : 0;
      while (k < line.length - 1 && gone + seg < want) { gone += seg; k++; seg = Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]); }
      const t = seg ? Math.min(1, (want - gone) / seg) : 0;
      const a = line[Math.min(k, line.length - 1) - (line.length > 1 ? 1 : 0)], c = line[Math.min(k, line.length - 1)];
      spots.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]);
    }
    const tint = [0, 0, 0];
    for (const s of spots) { const i = (Math.min(h - 1, Math.max(0, Math.round(s[1]))) * w + Math.min(w - 1, Math.max(0, Math.round(s[0])))) * 4; for (let c = 0; c < 3; c++) tint[c] += px[i + c] / spots.length / 255; }
    const color = new THREE.Color().setRGB(tint[0], tint[1], tint[2], THREE.SRGBColorSpace).lerp(new THREE.Color("#fffaf2"), 0.22);
    color.multiplyScalar(0.8 / Math.max(color.r, color.g, color.b, 0.3));
    const set: BeadSet = { kind: b.kind, r: r / h, at: [], out: [], color, wire: [], closed: false };
    const across = Math.hypot(end[0] - start[0], end[1] - start[1]);
    const mid = spots[n >> 1];
    const owner = wire || n < 4 || length > across * 1.8 ? -1 : rounds.findIndex((poly) => {
      const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
      const wide = Math.max(...xs) - Math.min(...xs), c = middle(poly);
      return across > wide * 0.7 && Math.abs(mid[0] - c[0]) < wide * 0.35 && mid[1] > Math.min(...ys) && mid[1] < Math.max(...ys) + r * 3;
    });
    if (owner >= 0) {
      const angle = Math.atan2(end[1] - start[1], end[0] - start[0]) + (end[0] < start[0] ? Math.PI : 0);
      if (!tilt.has(owner)) tilt.set(owner, angle);
      const R = across / 2, cx = (start[0] + end[0]) / 2, cy = (start[1] + end[1]) / 2;
      feet.push({ spots, r });
      // How far the row dips in front shows how much the bell was seen from below
      const dip = Math.max(-0.7, Math.min(0.7, (-(mid[0] - cx) * Math.sin(angle) + (mid[1] - cy) * Math.cos(angle)) / R));
      hoops.push({ set, owner, r, R, cx, cy, angle, dip });
      for (let i = 0; i <= length / 2; i++) { const t = i / (length / 2); const s = spots[Math.round(t * (n - 1))]; wipe(s[0], s[1], r * 1.65); }
    } else {
      const free = spots.map((s) => { let air = 0; for (let i = 0; i < 16; i++) if (see(s[0] + Math.cos(i * 0.3927) * r * 1.7, s[1] + Math.sin(i * 0.3927) * r * 1.7) < 0.5) air++; return air >= 4; });
      const edge = wire || free.filter(Boolean).length > n * 0.4;
      spots.forEach((s, i) => {
        if (edge) { wipe(s[0], s[1], r * 1.08); if (i) for (let k = 1; k < 4; k++) wipe(s[0] + ((spots[i - 1][0] - s[0]) * k) / 4, s[1] + ((spots[i - 1][1] - s[1]) * k) / 4, r * 0.95); }
        set.at.push(new THREE.Vector3(X(s[0]), Y(s[1]), edge ? 0 : T / 2 + (r / h) * 0.3));
        set.out.push(new THREE.Vector3(0, 0, 1));
      });
      if (n > 1) {
        set.wire = set.at;
        set.closed = n > 6 && across < r * 3.2;
      }
    }
    beads.push(set);
  }

  const skin: THREE.BufferGeometry[] = [];
  // 2. Round parts: turned on a lathe around their own axis
  rounds.forEach((poly, index) => {
    const dots: P[] = [];
    const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(h - 1, Math.max(...ys)); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(w - 1, Math.max(...xs)); x++) {
      if (mask[y * w + x] > 0.5 && within([x, y], poly)) { dots.push([x, y]); mask[y * w + x] = 0; }
    }
    if (dots.length < 60) return;
    const [mx, my] = middle(dots);
    const rows = (angle: number) => {
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const lo = new Map<number, number>(), hi = new Map<number, number>();
      for (const [x, y] of dots) {
        const a = (x - mx) * cos + (y - my) * sin, b = Math.round((-(x - mx) * sin + (y - my) * cos) / 2);
        if (!(lo.get(b)! <= a)) lo.set(b, a);
        if (!(hi.get(b)! >= a)) hi.set(b, a);
      }
      const list = [...lo.keys()].sort((p, q) => p - q).map((b) => ({ b: b * 2, c: (lo.get(b)! + hi.get(b)!) / 2, r: (hi.get(b)! - lo.get(b)!) / 2 + 0.5 }));
      const total = list.reduce((s, l) => s + l.r, 0);
      const axis = list.reduce((s, l) => s + l.c * l.r, 0) / total;
      return { list, axis, off: list.reduce((s, l) => s + (l.c - axis) ** 2 * l.r, 0) / total };
    };
    let angle = tilt.get(index) ?? 0;
    if (!tilt.has(index)) { let best = Infinity; for (let d = -30; d <= 30; d += 3) { const o = rows((d * Math.PI) / 180).off + Math.abs(d) * 0.02; if (o < best) { best = o; angle = (d * Math.PI) / 180; } } }
    const { list, axis } = rows(angle);
    const smooth = list.map((l, i) => { let s = 0, n = 0; for (let k = -4; k <= 4; k++) { const q = list[i + k]; if (q) { const g = 5 - Math.abs(k); s += q.r * g; n += g; } } return { b: l.b, r: s / n }; });
    const mine = hoops.filter((o) => o.owner === index);
    if (mine.length) { // a bell seen from below: what shows under its widest line is its open foot
      let wide = 0;
      smooth.forEach((l, i) => { if (l.r > smooth[wide].r) wide = i; });
      if (wide > smooth.length * 0.35) smooth.length = wide + 1;
    }
    const top = smooth[0], foot = smooth[smooth.length - 1];
    const dip = mine.length ? mine[mine.length - 1].dip * 0.85 : 0;
    // A cut-off top is closed with a low dome
    const dome = [0, 0.3, 0.55, 0.78, 0.93].map((k) => ({ b: top.b - top.r * 0.42 * Math.sqrt(1 - k * k), r: Math.max(0.01, top.r * k) }));
    const ring = [...dome, ...smooth, { b: foot.b + 0.8, r: foot.r * 0.96 }, { b: foot.b - 1.5, r: foot.r * 0.86 }, { b: foot.b - 2, r: 0.01 }];
    const SEG = 72, cos = Math.cos(angle), sin = Math.sin(angle);
    const place: number[] = [], uv: number[] = [], index2: number[] = [];
    for (const { b, r } of ring) for (let i = 0; i <= SEG; i++) {
      const a = (i / SEG) * Math.PI * 2 - Math.PI, side = Math.abs(a), third = Math.PI / 3;
      // The photo covers the front; past 60 degrees it runs back, so nothing is stretched at the sides
      const look = Math.sign(a) * (side < third ? side : (Math.PI - side) / 2);
      const at = (along: number): P => [mx + (axis + along) * cos - b * sin, my + (axis + along) * sin + b * cos];
      const p = at(Math.sin(a) * r);
      const on = at(Math.sin(look) * r * 0.97), drop = Math.max(b, top.b + 1) - b + dip * r * Math.cos(look) * Math.min(1, (foot.b - b) / (foot.r * 0.5) + 0.35);
      const q: P = [on[0] - drop * sin, on[1] + drop * cos];
      place.push(X(p[0]), Y(p[1]), (Math.cos(a) * r) / h);
      uv.push(q[0] / w, 1 - q[1] / h);
    }
    for (let j = 0; j < ring.length - 1; j++) for (let i = 0; i < SEG; i++) { const a = j * (SEG + 1) + i, b = a + SEG + 1; index2.push(a, b, a + 1, a + 1, b, b + 1); }
    for (const o of mine) { // sit the lowest row on the foot of the bell
      const down = -(o.cx - mx) * sin + (o.cy - my) * cos;
      const b = Math.min(down, foot.b + o.r * 0.7), near = b > foot.b - o.r * 2.5;
      const row = near ? foot : smooth.reduce((p, q) => (Math.abs(q.b - b) < Math.abs(p.b - b) ? q : p));
      Object.assign(o, { R: row.r + o.r * (near ? 0.35 : 0.8), cx: mx + axis * cos - (near ? foot.b + o.r * 0.7 : b) * sin, cy: my + axis * sin + (near ? foot.b + o.r * 0.7 : b) * cos, angle });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(place, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index2);
    g.computeVertexNormals();
    const nr = g.attributes.normal; // close the seam at the back
    for (let j = 0; j < ring.length; j++) { const a = j * (SEG + 1), b = a + SEG; const v = new THREE.Vector3().fromBufferAttribute(nr, a).add(new THREE.Vector3().fromBufferAttribute(nr, b)).normalize(); nr.setXYZ(a, v.x, v.y, v.z); nr.setXYZ(b, v.x, v.y, v.z); }
    skin.push(g);
  });

  for (const { set, r, R, cx, cy, angle } of hoops) {
    const count = Math.max(6, Math.round((Math.PI * R) / r / 1.02));
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2, along = Math.sin(a) * R;
      set.at.push(new THREE.Vector3(X(cx + along * Math.cos(angle)), Y(cy + along * Math.sin(angle)), (Math.cos(a) * R) / h));
      set.out.push(new THREE.Vector3(Math.sin(a) * Math.cos(angle), -Math.sin(a) * Math.sin(angle), Math.cos(a)));
    }
    set.wire = set.at;
    set.closed = true;
  }

  // 3. Everything else: a flat plate with a soft edge, like the real coiled strips
  blur(mask, w, h);
  blur(mask, w, h);
  const loops = outlines(mask, w, h).map((l) => { const t = thin([...l, l[0]], 0.45); t.pop(); return t; }).filter((l) => l.length > 3 && Math.abs(areaOf(l)) > 14);
  const sorted = loops.map((l) => ({ l, a: areaOf(l) }));
  const sign = sorted.reduce((b, s) => (Math.abs(s.a) > Math.abs(b) ? s.a : b), 0) > 0 ? 1 : -1;
  // Crumbs of the photographed rim, now replaced by real beads
  const crumb = (l: P[], a: number) => { const c = middle(l); return feet.some((f) => a < (f.r * 5) ** 2 && f.spots.some((q) => Math.hypot(q[0] - c[0], q[1] - c[1]) < f.r * 3.4)); };
  const solids = sorted.filter((s) => s.a * sign > 0 && !crumb(s.l, Math.abs(s.a))).map((s) => ({ ...s, holes: [] as P[][] }));
  for (const s of sorted) if (s.a * sign < 0) {
    const own = solids.filter((o) => Math.abs(o.a) > Math.abs(s.a) && within(s.l[0], o.l)).sort((p, q) => Math.abs(p.a) - Math.abs(q.a))[0];
    if (own) own.holes.push(s.l);
  }
  const place: number[] = [], normal: number[] = [], uv: number[] = [], index: number[] = [];
  const full = T;
  const steps = 4;
  const add = (x: number, y: number, z: number, n: [number, number, number], ux = x, uy = y) => { place.push(X(x), Y(y), z); normal.push(...n); uv.push(ux / w, 1 - uy / h); return place.length / 3 - 1; };
  for (const s of solids) {
    const rings = [s.l, ...s.holes];
    // Thin pieces such as wire loops are thin in depth too
    const run = rings.reduce((n, l) => n + l.reduce((m, p, i) => m + Math.hypot(p[0] - l[(i + 1) % l.length][0], p[1] - l[(i + 1) % l.length][1]), 0), 0);
    const net = Math.abs(s.a) - s.holes.reduce((n, l) => n + Math.abs(areaOf(l)), 0);
    const T = Math.min(full, ((net * 2) / run / h) * 1.5);
    const bevel = Math.min((T / 2) * h * 0.7, 3.2);
    const inner: P[][] = [];
    for (const loop of rings) {
      const n = loop.length;
      const outward = loop.map((_, i): P => {
        const a = loop[(i + n - 1) % n], b = loop[(i + 1) % n];
        const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
        return [(dy / len) * sign, (-dx / len) * sign];
      });
      const reach = Math.min(bevel, Math.sqrt(Math.abs(areaOf(loop))) * 0.2);
      inner.push(loop.map((p, i) => [p[0] - outward[i][0] * reach, p[1] - outward[i][1] * reach]));
      const lines: number[][] = [];
      for (let k = 0; k <= steps * 2 + 1; k++) {
        const front = k <= steps, a = ((front ? k : k - 1) / (steps * 2)) * Math.PI; // 0 faces front, 180 faces back
        const inset = reach * (1 - Math.sin(a)), z = (front ? 1 : -1) * (T / 2 - (reach / h) * (1 - Math.abs(Math.cos(a))));
        lines.push(loop.map((p, i) => add(p[0] - outward[i][0] * inset, p[1] - outward[i][1] * inset, z, [outward[i][0] * Math.sin(a), -outward[i][1] * Math.sin(a), Math.cos(a)], p[0] - outward[i][0] * (inset + 1.6), p[1] - outward[i][1] * (inset + 1.6))));
      }
      for (let k = 0; k < lines.length - 1; k++) for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, [a, b, c, d] = [lines[k][i], lines[k][j], lines[k + 1][i], lines[k + 1][j]];
        if (sign > 0) index.push(a, b, c, b, d, c); else index.push(a, c, b, b, c, d);
      }
    }
    const flat = inner.map((r) => r.map((p) => new THREE.Vector2(p[0], -p[1])));
    const faces = THREE.ShapeUtils.triangulateShape(flat[0], flat.slice(1));
    const all = inner.flat();
    for (const face of [1, -1]) {
      const ids = all.map((p) => add(p[0], p[1], (face * T) / 2, [0, 0, face]));
      for (const [a, b, c] of faces) {
        const turn = (all[b][0] - all[a][0]) * (all[c][1] - all[a][1]) - (all[c][0] - all[a][0]) * (all[b][1] - all[a][1]);
        if ((turn < 0) === (face > 0)) index.push(ids[a], ids[b], ids[c]); else index.push(ids[a], ids[c], ids[b]);
      }
    }
  }
  if (index.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(place, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    skin.push(g);
  }

  // 4. Mirrors: smooth glass set into the front. Slightly curved shading lets each one catch the light.
  const mirrors = (parts?.mirrors ?? []).map((m) => unflat(m, h)).filter((m) => m.length > 2).map((poly) => {
    const [cx, cy] = middle(poly);
    const line = poly.map((p) => new THREE.Vector2(p[0], -p[1]));
    const g = new THREE.BufferGeometry();
    const wide = Math.max(...poly.map((p) => Math.hypot(p[0] - cx, p[1] - cy)));
    const at: number[] = [], nr: number[] = [], ix: number[] = [];
    const LAY = 8; // rings from the middle outward
    for (let k = 0; k <= LAY; k++) for (const p of line) {
      const x = cx + ((p.x - cx) * k) / LAY, y = -cy + ((p.y + cy) * k) / LAY;
      at.push(X(x), Y(-y), T / 2 + 0.0022);
      const v = new THREE.Vector3(((x - cx) / wide) * 0.42, ((y + cy) / wide) * 0.42, 1).normalize();
      nr.push(v.x, v.y, v.z);
    }
    const n = line.length, ccw = THREE.ShapeUtils.area(line) > 0;
    for (let k = 0; k < LAY; k++) for (let i = 0; i < n; i++) {
      const a = k * n + i, b = k * n + ((i + 1) % n), c = a + n, d = b + n;
      if (ccw) ix.push(a, c, b, b, c, d); else ix.push(a, b, c, b, d, c);
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nr, 3));
    g.setIndex(ix);
    return g;
  });
  return { skin, mirrors, beads };
}

/** Closes a hand-drawn outline and takes the shake out of it. */
export const tidyOutline = (line: P[]): P[] => { const t = thin(line, 2); return t.length > 6 ? thin(soft(t), 0.6) : t; };

/** Spreads the edge colours outward, so no dark line shows around the outline. */
export function bleed(px: Uint8ClampedArray, w: number, h: number) {
  let edge: number[] = [];
  const done = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (px[i * 4 + 3] > 200) { done[i] = 1; edge.push(i); }
  for (let k = 0; k < 8; k++) {
    const next: number[] = [];
    for (const i of edge) {
      const x = i % w;
      for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j < 0 || j >= w * h || done[j]) continue;
        done[j] = 1;
        px[j * 4] = px[i * 4]; px[j * 4 + 1] = px[i * 4 + 1]; px[j * 4 + 2] = px[i * 4 + 2];
        next.push(j);
      }
    }
    edge = next;
  }
}

/** Fine surface detail: light parts of the photo stand slightly higher. */
export function relief(px: Uint8ClampedArray, w: number, h: number) {
  const m = new Float32Array(w * h);
  for (let i = 0; i < m.length; i++) m[i] = (px[i * 4] * 0.35 + px[i * 4 + 1] * 0.45 + px[i * 4 + 2] * 0.2) / 255;
  blur(m, w, h);
  blur(m, w, h);
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    const dx = (m[x < w - 1 ? i + 1 : i] - m[x ? i - 1 : i]) * 3.2, dy = (m[y ? i - w : i] - m[y < h - 1 ? i + w : i]) * 3.2;
    const len = Math.hypot(dx, dy, 1), j = ((h - 1 - y) * w + x) * 4;
    out[j] = ((-dx / len) * 0.5 + 0.5) * 255; out[j + 1] = ((-dy / len) * 0.5 + 0.5) * 255; out[j + 2] = ((1 / len) * 0.5 + 0.5) * 255; out[j + 3] = 255;
  }
  return out;
}
