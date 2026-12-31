"use client";
import { useState, type FormEvent } from "react";

export function Login({ ready, online }: { ready: boolean; online: boolean }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: form.get("username"), password: form.get("password") }),
      });
      if (res.ok) return location.reload();
      setError((await res.json()).error);
    } catch {
      setError("Could not reach the shop. Check your internet and try again.");
    }
    setBusy(false);
  }
  return (
    <main className="login">
      <form onSubmit={submit}>
        <h1>Shop manager</h1>
        {!ready && online && <p className="m-note">No login has been set up on this site yet. In Vercel, under Settings, Environment Variables, add <code>ADMIN_USERNAME</code>, <code>ADMIN_PASSWORD_HASH</code> and <code>SESSION_SECRET</code> from your <code>.env.local</code> file, then redeploy.</p>}
        {!ready && !online && <p className="m-note">No login has been set up yet. Run <code>npm run setup</code> in the project folder, then restart the site.</p>}
        <label className="field">Username<input name="username" autoComplete="username" required /></label>
        <label className="field">Password<input name="password" type="password" autoComplete="current-password" required /></label>
        <p className="error" role="alert">{error}</p>
        <button className="btn wide" disabled={busy || !ready}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </main>
  );
}
