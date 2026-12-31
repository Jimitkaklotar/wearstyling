// Copies the live site's settings to the clipboard, ready to paste into Vercel. Shows only their names.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const text = existsSync(".env.local") ? readFileSync(".env.local", "utf8") : "";
const get = (key) => (text.match(new RegExp(`^${key}=(.*)$`, "m"))?.[1] ?? "").trim();
const site = (process.argv[2] || "https://wearstyling-nine.vercel.app").replace(/\/$/, "");
const problems = [];
if (!get("ADMIN_USERNAME") || !/^[0-9a-f]{32}:[0-9a-f]{128}$/.test(get("ADMIN_PASSWORD_HASH")) || get("SESSION_SECRET").length < 32) problems.push('The manager login is not ready. Run "npm run setup".');
if (!/^mongodb(\+srv)?:\/\//.test(get("MONGODB_URI")) || /PASSWORD_HERE|<db_password>/.test(get("MONGODB_URI"))) problems.push('The database is not connected. Run "npm run db".');
if (problems.length) {
  console.error(`\nNothing was copied.\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
const values = { ADMIN_USERNAME: get("ADMIN_USERNAME"), ADMIN_PASSWORD_HASH: get("ADMIN_PASSWORD_HASH"), SESSION_SECRET: get("SESSION_SECRET"), MONGODB_URI: get("MONGODB_URI"), NEXT_PUBLIC_SITE_URL: site };
const tool = { win32: ["clip"], darwin: ["pbcopy"] }[process.platform] ?? ["xclip", "-selection", "clipboard"];
const done = spawnSync(tool[0], tool.slice(1), { input: Object.entries(values).map(([k, v]) => `${k}=${v}`).join("\n") });
if (done.error || done.status) {
  console.error("\nThe clipboard could not be used. Copy the values from .env.local by hand.");
  process.exit(1);
}
console.log(`\nCopied ${Object.keys(values).length} settings: ${Object.keys(values).join(", ")}`);
console.log("In Vercel, open Settings > Environment Variables, click the first Key box, press Ctrl+V, then Save and redeploy.");
console.log("They are private, so do not paste them anywhere else.");
