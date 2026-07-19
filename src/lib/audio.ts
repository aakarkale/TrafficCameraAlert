"use client";

let ctx: AudioContext | null = null;

/**
 * Browsers only allow audio after a user gesture — call this from an early
 * interaction (App wires it to the first pointer/key event) so alert tones
 * can play later while driving.
 */
export function unlockAudio(): void {
  if (typeof window === "undefined") return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
  } catch {
    ctx = null;
  }
}

function beep(frequency: number, startAt: number, duration: number): void {
  if (!ctx || ctx.state !== "running") return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = frequency;
  const t = ctx.currentTime + startAt;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}

/** Single mid tone — approaching a camera (~800m). */
export function playWarningTone(): void {
  unlockAudio();
  beep(880, 0, 0.3);
}

/** Urgent double tone — camera imminent (~300m). */
export function playDangerTone(): void {
  unlockAudio();
  beep(1175, 0, 0.18);
  beep(1175, 0.26, 0.18);
}
