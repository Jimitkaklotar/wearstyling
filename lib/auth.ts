import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { getLogin } from "./store";

export const SESSION_COOKIE = "ws_session";
export const SESSION_SECONDS = 60 * 60 * 12;

export const authReady = () =>
  ((!!process.env.ADMIN_USERNAME && !!process.env.ADMIN_PASSWORD_HASH) || !!process.env.MONGODB_URI) && (process.env.SESSION_SECRET ?? "").length >= 32;

const same = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);
const sign = (value: string) => createHmac("sha256", process.env.SESSION_SECRET!).update(value).digest();

/** The login in the database wins; the one in the settings is used only when the database has none. */
export async function checkLogin(username: string, password: string) {
  const login = (await getLogin().catch(() => null)) ?? { username: process.env.ADMIN_USERNAME ?? "", hash: process.env.ADMIN_PASSWORD_HASH ?? "" };
  if (!login.username) return false;
  const [salt, hash] = login.hash.trim().split(":");
  if (!salt || !hash) return false;
  // Both checks always run, so timing does not reveal which one failed.
  const passwordOk = same(scryptSync(password, salt, 64), Buffer.from(hash, "hex"));
  const nameOk = same(sign(username), sign(login.username.trim()));
  return passwordOk && nameOk;
}

export function createToken() {
  const expires = String(Date.now() + SESSION_SECONDS * 1000);
  return `${expires}.${sign(expires).toString("hex")}`;
}

export function checkToken(token: string | undefined) {
  if (!token || !authReady()) return false;
  const [expires, mac] = token.split(".");
  if (!expires || !mac || !same(sign(expires), Buffer.from(mac, "hex"))) return false;
  return Number(expires) > Date.now();
}

export function cookieFrom(request: Request) {
  const pair = (request.headers.get("cookie") ?? "").split(/;\s*/).find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  return pair?.slice(SESSION_COOKIE.length + 1);
}

/** Refuses a write that comes from another website. */
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

/** Returns an error response if this request may not change the shop, otherwise null. */
export function guard(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Request refused." }, { status: 403 });
  if (!checkToken(cookieFrom(request))) return Response.json({ error: "Please sign in again." }, { status: 401 });
  return null;
}
