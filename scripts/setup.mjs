// Creates .env.local with a login you choose. The password itself is never saved, only a hash of it.
import { randomBytes, scryptSync } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";

const rl = createInterface({ input: process.stdin, output: process.stdout });
const username = (await rl.question("Choose a manager username: ")).trim();
const password = await rl.question("Choose a password (10 characters or more): ");
rl.close();
if (!username || password.length < 10) {
  console.error("\nNothing saved. You need a username and a password of at least 10 characters.");
  process.exit(1);
}

const salt = randomBytes(16).toString("hex");
const values = {
  ADMIN_USERNAME: username,
  ADMIN_PASSWORD_HASH: `${salt}:${scryptSync(password, salt, 64).toString("hex")}`,
  SESSION_SECRET: randomBytes(32).toString("hex"),
};
let text = readFileSync(existsSync(".env.local") ? ".env.local" : ".env.example", "utf8");
for (const [key, value] of Object.entries(values)) {
  const line = `${key}=${value}`;
  text = new RegExp(`^${key}=.*$`, "m").test(text) ? text.replace(new RegExp(`^${key}=.*$`, "m"), () => line) : `${text}\n${line}`;
}
writeFileSync(".env.local", text);
console.log("\nSaved to .env.local. Start the site with: npm run dev\nThen sign in at http://localhost:3000/manager");
