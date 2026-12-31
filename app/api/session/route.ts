import { authReady, checkLogin, createToken, sameOrigin, SESSION_COOKIE, SESSION_SECONDS } from "@/lib/auth";

// Slows down password guessing. Kept in memory, so each server counts for itself.
const tries = new Map<string, { n: number; until: number }>();
const LIMIT = 6;
const WINDOW = 10 * 60 * 1000;

const cookie = (value: string, age: number) =>
  `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIE !== "1" ? "; Secure" : ""}`;

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Request refused." }, { status: 403 });
  if (!authReady()) return Response.json({ error: 'No login has been set up yet. Run "npm run setup", then restart the site.' }, { status: 503 });

  const who = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const now = Date.now();
  if (tries.size > 5000) tries.clear();
  let entry = tries.get(who);
  if (!entry || entry.until < now) entry = { n: 0, until: now + WINDOW };
  if (entry.n >= LIMIT) return Response.json({ error: "Too many tries. Wait 10 minutes, then try again." }, { status: 429 });

  const body = await request.json().catch(() => null);
  const username = typeof body?.username === "string" ? body.username.slice(0, 200) : "";
  const password = typeof body?.password === "string" ? body.password.slice(0, 200) : "";
  if (!(await checkLogin(username, password))) {
    entry.n++;
    tries.set(who, entry);
    return Response.json({ error: "That username and password don't match." }, { status: 401 });
  }
  tries.delete(who);
  return Response.json({ ok: true }, { headers: { "Set-Cookie": cookie(createToken(), SESSION_SECONDS) } });
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Request refused." }, { status: 403 });
  return Response.json({ ok: true }, { headers: { "Set-Cookie": cookie("", 0) } });
}
