import { Injectable, signal } from '@angular/core';

/** A recorded run: what the score was at each moment, so it can be replayed next to a live run. */
export interface Ghost {
  gameId: string;
  name: string;
  seed: number;
  score: number;
  /** [elapsed ms, score after that moment], in time order. */
  timeline: [number, number][];
  date: string;
}

/** The ghost's score at a moment of the run. */
export function ghostScoreAt(ghost: Ghost, elapsedMs: number): number {
  let score = 0;
  for (const [t, s] of ghost.timeline) {
    if (t > elapsedMs) break;
    score = s;
  }
  return score;
}

const BEST_KEY = 'ghostrush.best';
const NAME_KEY = 'ghostrush.name';

/** Personal bests (one ghost per game) kept in this browser, and challenge links to share them. */
@Injectable({ providedIn: 'root' })
export class GhostStore {
  private readonly bests = signal<Record<string, Ghost>>(read(BEST_KEY) ?? {});
  readonly name = signal<string>(localStorage.getItem(NAME_KEY) ?? '');

  best(gameId: string): Ghost | null {
    return this.bests()[gameId] ?? null;
  }

  /** Keeps the run as the new personal best when it beats the old one. True if it did. */
  offer(run: Ghost): boolean {
    const old = this.best(run.gameId);
    if (old && old.score >= run.score) return false;
    this.bests.update((all) => ({ ...all, [run.gameId]: run }));
    localStorage.setItem(BEST_KEY, JSON.stringify(this.bests()));
    return true;
  }

  setName(name: string) {
    this.name.set(name.trim().slice(0, 16));
    localStorage.setItem(NAME_KEY, this.name());
  }

  /** A link that lets anyone race this ghost on the same seed. No server needed: the ghost lives in the link. */
  challengeLink(ghost: Ghost): string {
    return `${location.origin}/play/${ghost.gameId}?ghost=${encodeGhost(ghost)}`;
  }
}

/** Compact form for links: times in tenths of a second. */
export function encodeGhost(ghost: Ghost): string {
  const compact = {
    n: ghost.name,
    s: ghost.seed,
    p: ghost.score,
    t: ghost.timeline.map(([t, s]) => [Math.round(t / 100), s]),
    d: ghost.date,
  };
  return btoa(unescape(encodeURIComponent(JSON.stringify(compact))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export function decodeGhost(gameId: string, text: string): Ghost | null {
  try {
    const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
    const c = JSON.parse(decodeURIComponent(escape(atob(base64))));
    if (typeof c.s !== 'number' || typeof c.p !== 'number' || !Array.isArray(c.t)) return null;
    return {
      gameId,
      name: String(c.n ?? 'Someone').slice(0, 16),
      seed: c.s,
      score: c.p,
      timeline: c.t.map(([t, s]: [number, number]) => [t * 100, s]),
      date: String(c.d ?? ''),
    };
  } catch {
    return null;
  }
}

function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}
