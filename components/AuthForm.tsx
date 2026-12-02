"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function AuthForm({ next }: { next: string }) {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "info"; text: string } | null>(null);
  const router = useRouter();

  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    const email = String(f.get("email")).trim();
    const password = String(f.get("password"));
    setBusy(true); setMsg(null);
    const supabase = createClient();
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) { setBusy(false); return setMsg({ kind: "error", text: "That email and password don’t match an account." }); }
    } else {
      const { data, error } = await supabase.auth.signUp({
        email, password, options: {
          data: { display_name: String(f.get("name")).trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        },
      });
      if (error) { setBusy(false); return setMsg({ kind: "error", text: error.message }); }
      if (!data.session) { setBusy(false); return setMsg({ kind: "info", text: "Check your email for a link to confirm your account." }); }
    }
    router.push(next);
    router.refresh();
  }

  return (
    <>
      <div className="mt-6 grid grid-cols-2 rounded-lg bg-canvas p-1 text-sm font-semibold" role="tablist">
        {(["in", "up"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setMsg(null); }}
            className="rounded-md py-2 text-ink-muted aria-selected:bg-white aria-selected:text-ink aria-selected:shadow-card">
            {m === "in" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
        {mode === "up" && (
          <div><label className="label" htmlFor="name">Your name</label>
            <input id="name" name="name" required maxLength={40} className="input" placeholder="How hosts will see you" autoComplete="name" /></div>
        )}
        <div><label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required className="input" autoComplete="email" /></div>
        <div><label className="label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required minLength={8} className="input"
            autoComplete={mode === "in" ? "current-password" : "new-password"} />
          {mode === "up" && <p className="mt-1 text-xs text-ink-muted">At least 8 characters.</p>}</div>
        {msg && <p role="alert" className={`rounded-lg px-3 py-2 text-sm ${msg.kind === "error" ? "bg-live-50 text-live-700" : "bg-brand-50 text-brand-700"}`}>{msg.text}</p>}
        <button className="btn-primary" disabled={busy}>{busy ? "One moment…" : mode === "in" ? "Sign in" : "Create account"}</button>
      </form>
    </>
  );
}
