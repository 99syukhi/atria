"use client";

import { useCallback, useEffect, useState } from "react";
import { useStore } from "./store";
import type { Profile, Space, Timer, TimerMode } from "./types";
import { newId } from "./util";

const minutesFor = (p: Profile, mode: TimerMode) =>
  mode === "focus" ? p.focus_min : mode === "short" ? p.short_min : p.long_min;

const fresh = (p: Profile, mode: TimerMode, from?: Timer | null): Timer => {
  const total = minutesFor(p, mode) * 60000;
  return { id: newId(), mode, status: "idle", total, left: total, endsAt: null, round: from?.round ?? 1, label: from?.label ?? "", space: from?.space ?? "general" };
};

export const timeLeft = (t: Timer, now = Date.now()) =>
  t.status === "running" && t.endsAt ? Math.max(0, t.endsAt - now) : t.left;

/** The timer lives in your account, so one started on your laptop also shows on your phone. */
export function useTimer() {
  const { data, updateProfile, finishTimer } = useStore();
  const { profile } = data;
  const [blank] = useState(() => fresh(profile, "focus"));
  const saved = profile.timer;
  // An untouched timer always follows the lengths in Settings.
  const base = saved ?? blank;
  const length = minutesFor(profile, base.mode) * 60000;
  const timer: Timer = base.status === "idle" ? { ...base, total: length, left: length } : base;

  const put = (t: Timer) => updateProfile({ timer: t });

  const next = useCallback((t: Timer, endedAt: number, minutes: number) => {
    const wasFocus = t.mode === "focus";
    const mode: TimerMode = wasFocus ? (t.round % 4 === 0 ? "long" : "short") : "focus";
    const following = { ...fresh(profile, mode, t), round: wasFocus ? t.round : (t.round % 4) + 1 };
    const session = wasFocus && minutes >= 1
      ? { id: t.id, minutes: Math.min(180, minutes), label: t.label, space: t.space, ended_at: new Date(endedAt).toISOString() }
      : null;
    return finishTimer(t.id, following, session);
  }, [finishTimer, profile]);

  return {
    timer,
    start: () => put({ ...timer, status: "running", endsAt: Date.now() + timer.left }),
    pause: () => put({ ...timer, status: "paused", left: timeLeft(timer), endsAt: null }),
    reset: () => put(fresh(profile, timer.mode, timer)),
    setMode: (mode: TimerMode) => put(fresh(profile, mode, timer)),
    setLabel: (label: string, space: Space) => put({ ...timer, label, space }),
    /** Finish early. Focus time so far still counts. */
    finish: () => next(timer, Date.now(), Math.floor((timer.total - timeLeft(timer)) / 60000)),
    complete: () => next(timer, timer.endsAt ?? Date.now(), Math.round(timer.total / 60000)),
  };
}

/** Re-renders while a timer is running so the countdown moves. */
export function useTick(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

let audio: AudioContext | null = null;
/** Browsers only allow sound after a click, so this is called when you press Start. */
export function readySound() {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch {}
}
export function chime() {
  if (!audio) return;
  [523.25, 659.25, 783.99].forEach((hz, i) => {
    const at = audio!.currentTime + i * 0.28;
    const osc = audio!.createOscillator();
    const gain = audio!.createGain();
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.22, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 1.6);
    osc.connect(gain).connect(audio!.destination);
    osc.start(at);
    osc.stop(at + 1.7);
  });
}
