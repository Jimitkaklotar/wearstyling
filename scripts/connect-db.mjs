// Asks for your database login, tests it, then saves the connection to .env.local. The password is typed here only, and never shown.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { MongoClient } from "mongodb";

if (!existsSync(".env.local")) {
  console.error('Run "npm run setup" first.');
  process.exit(1);
}
let text = readFileSync(".env.local", "utf8");
const old = text.match(/MONGODB_URI=mongodb(?:\+srv)?:\/\/([^:\s]+):[^\s]*@([\w.-]+)/);
const known = { host: text.match(/^# Cluster: ([\w.-]+)/m)?.[1] ?? old?.[2], user: old && decodeURIComponent(old[1]) };

/**
 * Atlas links (mongodb+srv) need a special lookup that many phone hotspots and routers block.
 * This does the lookup over normal web traffic and returns a direct link that never needs it.
 */
async function servers(host) {
  const find = async (name, type) => {
    for (const from of ["https://dns.google/resolve", "https://cloudflare-dns.com/dns-query"]) {
      try {
        const res = await fetch(`${from}?name=${name}&type=${type}`, { headers: { accept: "application/dns-json" }, signal: AbortSignal.timeout(8000) });
        const found = ((await res.json()).Answer ?? []).map((a) => String(a.data).replace(/"/g, ""));
        if (found.length) return found;
      } catch { /* try the next one */ }
    }
    return [];
  };
  const [srv, txt] = await Promise.all([find(`_mongodb._tcp.${host}`, "SRV"), find(host, "TXT")]);
  const list = srv.map((d) => d.trim().split(/\s+/)).filter((d) => d.length === 4 && d[3].replace(/\.$/, "").endsWith(host.slice(host.indexOf(".")))).map((d) => `${d[3].replace(/\.$/, "")}:${d[2]}`).sort();
  const extra = txt.find((t) => /^[\w=&.-]*replicaSet=[\w-]+[\w=&.-]*$/.test(t));
  return list.length && extra ? { list, extra } : null;
}

let hide = false;
const screen = new Writable({ write(chunk, _, done) { if (!hide) process.stdout.write(chunk); done(); } });
const rl = createInterface({ input: process.stdin, output: screen, terminal: process.stdin.isTTY });
const ask = async (question, usual) => (await rl.question(`${question}${usual ? ` [${usual}]` : ""}: `)).trim() || usual || "";

const host = await ask("Cluster address", known.host);
const user = await ask("Database username", known.user);
if (!/^[\w-]+(\.[\w-]+)+$/.test(host) || !user) {
  console.error("Nothing saved. The address and username are needed.");
  process.exit(1);
}
const direct = await servers(host);
const link = (password) => {
  const login = `${encodeURIComponent(user)}:${encodeURIComponent(password)}`;
  return direct ? `mongodb://${login}@${direct.list.join(",")}/?tls=true&${direct.extra}&retryWrites=true&w=majority` : `mongodb+srv://${login}@${host}/?retryWrites=true&w=majority`;
};

let uri = "";
for (let tries = 0; !uri; tries++) {
  process.stdout.write("Database password (it stays hidden, then press Enter): ");
  hide = true;
  const password = (await rl.question("")).trim();
  hide = false;
  console.log();
  if (password) {
    console.log("Testing the connection…");
    const client = new MongoClient(link(password), { serverSelectionTimeoutMS: 20000 });
    try {
      await client.connect();
      await client.db("wearstyling_next").command({ ping: 1 });
      uri = link(password);
      break;
    } catch (error) {
      const why = String(error?.message ?? error);
      if (!/auth/i.test(why)) {
        console.error(
          /querySrv|queryTxt|ENOTFOUND|EAI_AGAIN/i.test(why) ? "\nNot connected: the cluster address could not be found. Check your internet connection."
            : "\nNot connected: the database did not answer. Your internet may be blocking port 27017 (some phone hotspots and offices do). Try another Wi-Fi.",
        );
        console.error(`Details: ${error?.name ?? "Error"} ${why.replace(/mongodb(\+srv)?:\/\/\S+/g, "").slice(0, 160)}\nNothing was saved.`);
        process.exit(1);
      }
    } finally {
      await client.close().catch(() => {});
    }
  }
  if (tries === 2) {
    console.error("\nNothing was saved. Set a new password in Atlas under Database Users, wait a minute, then run this again.");
    process.exit(1);
  }
  console.log(password ? "\nThat password is wrong. Try again." : "\nNo password was entered. Try again.");
}
rl.close();

const line = `MONGODB_URI=${uri}`;
text = text.replace(/^# Cluster: .*\r?\n/m, "");
text = /^MONGODB_URI=.*$/m.test(text) ? text.replace(/^MONGODB_URI=.*$/m, () => `# Cluster: ${host}\n${line}`)
  : /^# MONGODB_URI=.*$/m.test(text) ? text.replace(/^# MONGODB_URI=.*$/m, () => `# Cluster: ${host}\n${line}`)
  : `${text.trimEnd()}\n${line}\n`;
writeFileSync(".env.local", text);
console.log("\nConnected and saved. Restart the site with: npm run dev");
