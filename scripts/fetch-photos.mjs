// Copies the logo and the Rooperi Jhumka photo from the current live site, once. Skips files you already have.
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";

const uploads = "https://wearstylingmanager.vercel.app/api/uploads/";
const files = {
  "logo.png": "https://wearstyling.vercel.app/assets/logo.png",
  "rooperi-1.jpg": `${uploads}6b349f49fb05ec1c047a256d`,
};
await mkdir("public/photos", { recursive: true });
for (const [name, url] of Object.entries(files)) {
  const path = `public/photos/${name}`;
  if (existsSync(path)) continue;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok || !res.headers.get("content-type")?.startsWith("image/")) throw new Error(`status ${res.status}`);
    await writeFile(path, Buffer.from(await res.arrayBuffer()));
    console.log(`Copied ${name}`);
  } catch (error) {
    console.warn(`Could not copy ${name} (${error.message}). The site still works; run "npm run photos" to try again.`);
  }
}
