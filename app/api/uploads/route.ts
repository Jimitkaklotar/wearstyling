import { guard } from "@/lib/auth";
import { saveUpload } from "@/lib/store";

const MAX = 4 * 1024 * 1024; // Vercel refuses larger requests

/** Looks at the first bytes, because a file's name and type can lie. */
function kind(b: Buffer): "jpg" | "png" | "webp" | null {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length > 12 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "png";
  if (b.length > 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "webp";
  return null;
}

export async function POST(request: Request) {
  const refused = guard(request);
  if (refused) return refused;
  if (Number(request.headers.get("content-length") ?? 0) > MAX) return Response.json({ error: "That photo is over 4 MB." }, { status: 413 });
  const data = Buffer.from(await request.arrayBuffer());
  if (data.length > MAX) return Response.json({ error: "That photo is over 4 MB." }, { status: 413 });
  const ext = kind(data);
  if (!ext) return Response.json({ error: "Use a JPG, PNG or WebP photo." }, { status: 415 });
  try {
    return Response.json({ url: await saveUpload(ext, data) });
  } catch (error) {
    console.error("Could not save the photo:", error);
    return Response.json({ error: "The photo was not saved. Check the database connection." }, { status: 500 });
  }
}
