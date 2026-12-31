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

// Keep the login in the database too, so the live site uses it straight away
let shared = "";
const uri = text.match(/^MONGODB_URI=(\S+)/m)?.[1] ?? "";
if (uri && !uri.includes("PASSWORD_HERE")) {
  const { MongoClient } = await import("mongodb");
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 20000 });
  try {
    await client.connect();
    const name = text.match(/^MONGODB_DB=(\S+)/m)?.[1] ?? "wearstyling_next";
    await client.db(name).collection("settings").updateOne({ _id: "login" }, { $set: { username, hash: values.ADMIN_PASSWORD_HASH } }, { upsert: true });
    shared = "yes";
  } catch {
    shared = "no";
  } finally {
    await client.close().catch(() => {});
  }
}
console.log(`\nUsername: ${username}`);
if (!typed) console.log(`Password: ${made}\nWrite it down now. It is not saved anywhere and cannot be shown again.`);
if (shared === "yes") console.log("\nSaved in the database: use this login on your computer AND on the live site.");
if (shared === "no") console.log("\nThe database did not answer, so the live site still has the old login. Check your internet, then run this again.");
console.log("\nSaved to .env.local. Start the site with: npm run dev\nThen sign in at http://localhost:3000/manager");
