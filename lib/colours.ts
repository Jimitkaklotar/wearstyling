const toHex = (r: number, g: number, b: number) => `#${[r, g, b].map((n) => Math.round(n).toString(16).padStart(2, "0")).join("")}`;

/** Finds the main, clearly different colours in a picture. Prefers strong colour and the middle of the frame. */
export function mainColours(data: Uint8ClampedArray, width: number, height: number, max = 5): string[] {
  const bins = new Map<number, { w: number; r: number; g: number; b: number }>();
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (data[i + 3] < 128) continue;
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      const hi = Math.max(r, g, b);
      const sat = hi ? (hi - Math.min(r, g, b)) / hi : 0;
      const off = Math.hypot(x / width - 0.5, y / height - 0.5);
      const w = (0.12 + sat * sat * (hi / 255) * 2) * (1.25 - off);
      const key = ((r >> 5) << 10) | ((g >> 5) << 5) | (b >> 5);
      const bin = bins.get(key) ?? { w: 0, r: 0, g: 0, b: 0 };
      bin.w += w; bin.r += r * w; bin.g += g * w; bin.b += b * w;
      bins.set(key, bin);
    }
  }
  const picked: [number, number, number][] = [];
  for (const bin of [...bins.values()].sort((a, b) => b.w - a.w)) {
    const c: [number, number, number] = [bin.r / bin.w, bin.g / bin.w, bin.b / bin.w];
    if (picked.every((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) > 70)) picked.push(c);
    if (picked.length === max) break;
  }
  return picked.map((c) => toHex(...c));
}

/** Shrinks a photo on the visitor's own device. Nothing is sent anywhere. */
export async function drawSmall(file: Blob, size: number) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return { canvas, ctx };
}
