"use client";

import { useState, type FormEvent } from "react";
import { AuthFrame } from "@/components/auth-frame";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "signup" | "forgot";
const COPY: Record<Mode, { title: string; text: string; button: string }> = {
  login: { title: "Welcome back", text: "Log in and everything is where you left it, on any device.", button: "Log in" },
  signup: { title: "Make your space", text: "Planner, notes, links, focus timer and habits for work and school, in one place.", button: "Create account" },
  forgot: { title: "Reset your password", text: "We'll email you a link. Open it in this same browser.", button: "Send the link" },
};
const NOTICE: Record<string, string> = {
  confirmed: "If your email was just confirmed, you can log in now.",
  expired: "That link has expired or was already used. Log in, or ask for a new one.",
  "same-browser": "Open the reset link in the same browser you asked for it in, or ask for a new one here.",
};

function friendly(error: { code?: string; message: string; status?: number }) {
  switch (error.code) {
    case "invalid_credentials": return "That email and password don't match.";
    case "email_not_confirmed": return "Confirm your email first. The link is in your inbox.";
    case "user_already_exists": case "email_exists": return "There's already an account with that email. Log in instead.";
    case "over_email_send_rate_limit": case "over_request_rate_limit": return "Too many tries for now. Wait a while and try again.";
    case "email_address_not_authorized": return "Atria can't send email to that address yet. The README explains how to turn that on.";
    case "signup_disabled": return "New accounts are closed at the moment.";
    case "weak_password": return error.message;
  }
  return !error.status ? "Atria can't connect right now. Check your internet and try again." : error.message;
}

export function LoginForm({ notice }: { notice?: string }) {
  const [mode, setMode] = useState<Mode>("login");
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [info, setInfo] = useState(NOTICE[notice ?? ""] ?? "");
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [key]: e.target.value });
  const swap = (m: Mode) => { setMode(m); setError(""); setInfo(""); };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(""); setInfo("");
    const { auth } = createClient();
    const email = f.email.trim();
    const back = `${window.location.origin}/auth/callback`;
    try {
      if (mode === "forgot") {
        const { error } = await auth.resetPasswordForEmail(email, { redirectTo: `${back}?next=/reset` });
        if (error) return setError(friendly(error));
        return setInfo("If there's an account with that email, the link is on its way.");
      }
      if (mode === "signup") {
        const { data, error } = await auth.signUp({ email, password: f.password, options: { data: { name: f.name.trim() }, emailRedirectTo: back } });
        if (error) return setError(friendly(error));
        if (!data.session) return setInfo("Check your email for a link to confirm your account. Already have one? Log in instead.");
      } else {
        const { error } = await auth.signInWithPassword({ email, password: f.password });
        if (error) return setError(friendly(error));
      }
      window.location.assign("/");
    } catch {
      setError("Atria can't connect right now. Check your internet and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthFrame>
      <h1>{COPY[mode].title}</h1>
      <p>{COPY[mode].text}</p>
      <form className="form" onSubmit={submit}>
        {mode === "signup" && <label>First name<input required maxLength={60} autoComplete="given-name" value={f.name} onChange={set("name")} /></label>}
        <label>Email<input type="email" required autoComplete="email" value={f.email} onChange={set("email")} /></label>
        {mode !== "forgot" && (
          <label>Password{mode === "signup" && <small>At least 8 characters</small>}
            <input type="password" required minLength={mode === "signup" ? 8 : undefined} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={f.password} onChange={set("password")} />
          </label>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        {info && <p className="info" role="status">{info}</p>}
        <button className="btn large" disabled={busy}>{busy ? "One moment…" : COPY[mode].button}</button>
      </form>
      <div className="auth-links">
        {mode === "login" && <button className="plain-btn" onClick={() => swap("forgot")}>Forgot password?</button>}
        <button className="btn quiet large" onClick={() => swap(mode === "login" ? "signup" : "login")}>
          {mode === "login" ? "Create an account" : "Log in instead"}
        </button>
      </div>
    </AuthFrame>
  );
}
