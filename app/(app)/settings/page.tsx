"use client";

import { useState, type FormEvent } from "react";
import { useStore } from "@/lib/store";
import type { Appearance } from "@/lib/types";

const TABLES = ["tasks", "notes", "links", "habits", "habit_logs", "focus_sessions", "diaries", "diary_entries"] as const;

export default function SettingsPage() {
  const { data, db, email, updateProfile, setToast } = useStore();
  const p = data.profile;
  const [f, setF] = useState({ name: p.name, focus_min: p.focus_min, short_min: p.short_min, long_min: p.long_min });
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    if (await updateProfile({ ...f, name: f.name.trim() })) setToast("Saved.");
  }
  async function changePassword(e: FormEvent) {
    e.preventDefault();
    const { error } = await db.auth.updateUser({ password });
    setToast(error ? error.message : "Password changed.");
    if (!error) setPassword("");
  }
  async function download() {
    try {
      const out: Record<string, unknown[]> = {};
      for (const table of TABLES) {
        const rows: unknown[] = [];
        for (;;) {
          const order = table === "habit_logs" ? ["day", "habit_id"] : ["id"];
          let q = db.from(table).select("*");
          for (const o of order) q = q.order(o);
          const r = await q.range(rows.length, rows.length + 999);
          if (r.error) throw r.error;
          rows.push(...r.data);
          if (r.data.length < 1000) break;
        }
        out[table] = rows;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: "application/json" }));
      a.download = "atria-export.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch {
      setToast("The download didn't work. Check your connection and try again.");
    }
  }
  async function deleteAccount(e: FormEvent) {
    e.preventDefault();
    const { error } = await db.rpc("delete_my_account");
    if (error) return setToast("Your account couldn't be deleted. Try again in a moment.");
    await db.auth.signOut({ scope: "local" });
    window.location.replace("/login");
  }

  const num = (key: "focus_min" | "short_min" | "long_min", label: string, max: number) => (
    <label>{label}<input type="number" required min={1} max={max} value={f[key] || ""} onChange={(e) => setF({ ...f, [key]: Number(e.target.value) })} /></label>
  );

  return (
    <>
      <header className="page-head"><h1>Settings</h1><button className="btn quiet" onClick={() => void db.auth.signOut({ scope: "local" })}>Log out</button></header>
      <div className="settings">
        <form className="panel form" onSubmit={saveProfile}>
          <h2>You and your timer</h2>
          <label>Name<input maxLength={60} autoComplete="given-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
          <div className="row">{num("focus_min", "Focus, minutes", 180)}{num("short_min", "Short break", 60)}{num("long_min", "Long break", 90)}</div>
          <footer><button className="btn">Save</button></footer>
        </form>
        <section className="panel form">
          <h2>Look and sound</h2>
          <div className="field">Colours
            <div className="segmented" role="radiogroup" aria-label="Colours">
              {([["auto", "Follow the day"], ["light", "Light"], ["dark", "Dark"]] as [Appearance, string][]).map(([v, l]) => (
                <label key={v}><input type="radio" name="look" checked={p.appearance === v} onChange={() => void updateProfile({ appearance: v })} />{l}</label>
              ))}
            </div>
          </div>
          <label className="check"><input type="checkbox" checked={p.sound} onChange={(e) => void updateProfile({ sound: e.target.checked })} />Play a chime when the timer ends</label>
        </section>
        <form className="panel form" onSubmit={changePassword}>
          <h2>Account</h2>
          <p>Logged in as {email}</p>
          <input type="hidden" autoComplete="username" value={email} readOnly />
          <label>New password<input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          <footer><button className="btn">Change password</button></footer>
        </form>
        <section className="panel form">
          <h2>Your data</h2>
          <p>Download everything you've written, or delete your account and all of it for good.</p>
          <div><button type="button" className="btn quiet" onClick={() => void download()}>Download my data</button></div>
          <details>
            <summary>Delete my account</summary>
            <form className="form" onSubmit={deleteAccount}>
              <label>Type DELETE to confirm. This can't be undone.<input autoComplete="off" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></label>
              <footer><button className="btn danger" disabled={confirm !== "DELETE"}>Delete my account</button></footer>
            </form>
          </details>
        </section>
      </div>
    </>
  );
}
