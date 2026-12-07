import { Injectable, computed, signal } from '@angular/core';
import { Ghost, ghostScoreAt } from './ghost';
import { Rng } from './rng';

export type SessionState = 'ready' | 'countdown' | 'playing' | 'done';

/**
 * One run of one minigame. Provided by the play page, so each run gets a fresh one. Minigames inject it to read
 * the random numbers and the clock, and to report points; the page shows the timer, the score and the ghost.
 */
@Injectable()
export class GameSession {
  readonly state = signal<SessionState>('ready');
  readonly elapsed = signal(0);
  readonly score = signal(0);
  readonly combo = signal(0);
  readonly ghost = signal<Ghost | null>(null);

  durationMs = 30_000;
  seed = 0;
  rng = new Rng(0);

  private startedAt = 0;
  private timer?: ReturnType<typeof setInterval>;
  private timeline: [number, number][] = [];

  readonly playing = computed(() => this.state() === 'playing');
  readonly remainingMs = computed(() => Math.max(0, this.durationMs - this.elapsed()));
  readonly ghostScore = computed(() => {
    const ghost = this.ghost();
    if (!ghost) return null;
    return this.state() === 'done' ? ghost.score : ghostScoreAt(ghost, this.elapsed());
  });

  setUp(seed: number, durationMs: number, ghost: Ghost | null) {
    this.stop();
    this.seed = seed;
    this.rng = new Rng(seed);
    this.durationMs = durationMs;
    this.ghost.set(ghost);
    this.score.set(0);
    this.combo.set(0);
    this.elapsed.set(0);
    this.timeline = [];
    this.state.set('ready');
  }

  /** 3, 2, 1, go. */
  async start() {
    this.state.set('countdown');
    for (let n = 3; n > 0; n--) {
      this.elapsed.set(-n * 1000);
      await new Promise((r) => setTimeout(r, 1000));
      if (this.state() !== 'countdown') return;
    }
    this.startedAt = performance.now();
    this.elapsed.set(0);
    this.state.set('playing');
    this.timer = setInterval(() => {
      this.elapsed.set(performance.now() - this.startedAt);
      if (this.elapsed() >= this.durationMs) this.finish();
    }, 50);
  }

  /** Correct answer or hit: points grow with the combo, up to double. */
  hit(basePoints: number) {
    if (!this.playing()) return;
    const combo = this.combo() + 1;
    this.combo.set(combo);
    this.add(Math.round(basePoints * Math.min(2, 1 + (combo - 1) * 0.1)));
  }

  /** Wrong answer or miss: lose the combo and maybe a few points. */
  miss(penalty = 0) {
    if (!this.playing()) return;
    this.combo.set(0);
    if (penalty) this.add(-penalty);
  }

  /** Points without touching the combo (used by games that score by accuracy). */
  add(points: number) {
    if (!this.playing() || points === 0) return;
    this.score.update((s) => Math.max(0, s + points));
    this.timeline.push([Math.round(performance.now() - this.startedAt), this.score()]);
  }

  run(gameId: string, name: string): Ghost {
    return {
      gameId,
      name: name || 'You',
      seed: this.seed,
      score: this.score(),
      timeline: this.timeline,
      date: new Date().toISOString().slice(0, 10),
    };
  }

  finish() {
    this.stop();
    this.elapsed.set(this.durationMs);
    this.state.set('done');
  }

  stop() {
    clearInterval(this.timer);
    this.timer = undefined;
  }
}
