"use client";

import { useState, type FormEvent } from "react";
import { AuthFrame } from "@/components/auth-frame";
import { createClient } from "@/lib/supabase/client";

export default function ResetPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    const { error } = await createClient().auth.updateUser({ password });
    if (!error) return window.location.assign("/");
    setError(error.name === "AuthSessionMissingError" ? "This reset link isn't active any more. Ask for a new one from the log in page." : error.message);
  }
  return (
    <AuthFrame>
      <h1>Choose a new password</h1>
      <form className="form" onSubmit={submit}>
        <label>New password<small>At least 8 characters</small><input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn large">Save and continue</button>
      </form>
      <div className="auth-links"><a className="btn quiet large" href="/login">Back to log in</a></div>
    </AuthFrame>
  );
}
