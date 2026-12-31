// Creates .env.local with a login you choose. The password itself is never saved, only a hash of it.
import { randomBytes, randomInt, scryptSync } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";

const rl = createInterface({ input: process.stdin, output: process.stdout });
const now = existsSync(".env.local") ? readFileSync(".env.local", "utf8").match(/^ADMIN_USERNAME=(\S+)/m)?.[1] : "";
const usual = now || "admin";
const username = (await rl.question(`Manager username [${usual}]: `)).trim() || usual;
const typed = await rl.question("Password (10 characters or more), or press Enter and one is made for you: ");
rl.close();
const letters = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no look-alikes such as 0 and O
const made = Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => letters[randomInt(letters.length)]).join("")).join("-");
const password = typed || made;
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
console.log(`\nUsername: ${username}`);
if (!typed) console.log(`Password: ${made}\nWrite it down now. It is not saved anywhere and cannot be shown again.`);
console.log("\nSaved to .env.local. Start the site with: npm run dev\nThen sign in at http://localhost:3000/manager");
