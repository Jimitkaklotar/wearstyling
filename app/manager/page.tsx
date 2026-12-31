import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Login } from "@/components/manager/Login";
import { Manager } from "@/components/manager/Manager";
import { authReady, checkToken, SESSION_COOKIE } from "@/lib/auth";
import { getCatalog, storage } from "@/lib/store";
import "./manager.css";

export const metadata: Metadata = { title: "Shop manager", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// The manager and its data are only sent after the login has been checked here, on the server.
export default async function ManagerPage() {
  const signedIn = checkToken((await cookies()).get(SESSION_COOKIE)?.value);
  return signedIn ? <Manager initial={await getCatalog()} storage={storage()} /> : <Login ready={authReady()} online={!!process.env.VERCEL} />;
}
