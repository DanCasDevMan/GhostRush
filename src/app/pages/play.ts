import { NgComponentOutlet } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Ghost, GhostStore, decodeGhost } from '../core/ghost';
import { randomSeed } from '../core/rng';
import { GameSession } from '../core/session';
import { gameById } from '../games/registry';

/** /play/:id(?ghost=…) — the HUD (timer, score, ghost race), the minigame itself, then the results. */
@Component({
  selector: 'gr-play',
  imports: [NgComponentOutlet, RouterLink],
  providers: [GameSession],
  template: `
    @if (game(); as g) {
      <main class="page">
        <header class="hud">
          <a routerLink="/" class="back">← Games</a>
          <span class="title">{{ g.icon }} {{ g.name }}</span>
          <span class="time" [class.hurry]="session.playing() && session.remainingMs() < 5000">
            {{ (session.playing() || session.state() === 'done' ? session.remainingMs() / 1000 : g.durationMs / 1000).toFixed(1) }}s
          </span>
        </header>

        <section class="race" aria-label="Race against the ghost">
          <div class="lane you">
            <span class="who">You</span>
            <div class="bar"><div class="fill" [style.width.%]="percent(session.score())"></div></div>
            <b>{{ session.score() }}</b>
          </div>
          @if (session.ghost(); as ghost) {
            <div class="lane ghost">
              <span class="who">👻 {{ ghost.name }}</span>
              <div class="bar"><div class="fill" [style.width.%]="percent(session.ghostScore() ?? 0)"></div></div>
              <b>{{ session.ghostScore() }}</b>
            </div>
          }
          @if (session.combo() >= 3 && session.playing()) {
            <p class="combo">🔥 {{ session.combo() }} combo</p>
          }
        </section>

        @switch (session.state()) {
          @case ('ready') {
            <section class="card intro">
              <span class="big-icon">{{ g.icon }}</span>
              <p>{{ g.blurb }}</p>
              <p class="muted">{{ g.controls }} · {{ g.durationMs / 1000 }} seconds</p>
              @if (session.ghost(); as ghost) {
                <p>Racing <b>{{ ghost.name }}</b>'s ghost: <b>{{ ghost.score }}</b> points{{ challenged() ? ', same puzzles as they had' : '' }}.</p>
              } @else {
                <p class="muted">First run: set a score, and your ghost races you next time.</p>
              }
              <button class="primary big" (click)="session.start()">Start</button>
            </section>
          }
          @case ('countdown') {
            <p class="countdown">{{ -session.elapsed() / 1000 }}</p>
          }
          @case ('done') {
            <section class="card results">
              <p class="final">{{ session.score() }}</p>
              @if (session.ghost(); as ghost) {
                @if (session.score() > ghost.score) {
                  <p class="win">You beat {{ ghost.name }}'s ghost by {{ session.score() - ghost.score }}! 🎉</p>
                } @else if (session.score() === ghost.score) {
                  <p>A perfect tie with {{ ghost.name }}'s ghost.</p>
                } @else {
                  <p class="lose">{{ ghost.name }}'s ghost wins by {{ ghost.score - session.score() }}.</p>
                }
              }
              @if (newBest()) {
                <p class="win">New personal best: this run is your new ghost.</p>
              }

              <div class="actions">
                <button class="primary" (click)="again()">Race my best again</button>
                @if (challenged()) {
                  <button class="secondary" (click)="rematch()">Rematch {{ session.ghost()?.name }}</button>
                }
                @if (ghosts.best(g.id); as best) {
                  <button class="secondary" (click)="share(best)">{{ copied() ? 'Link copied!' : 'Copy challenge link' }}</button>
                }
              </div>
              <a routerLink="/" class="muted">Back to all games</a>
            </section>
          }
          @default {
            <section class="arena">
              <ng-container *ngComponentOutlet="g.component" />
            </section>
          }
        }
      </main>
    } @else {
      <main class="page"><p>Unknown game. <a routerLink="/">See all games</a></p></main>
    }
  `,
  styles: `
    .hud { display: flex; align-items: center; gap: 1rem; }
    .back { color: var(--accent); text-decoration: none; font-weight: 600; }
    .title { font-weight: 800; }
    .time { margin-left: auto; font: 800 1.4rem ui-monospace, monospace; }
    .time.hurry { color: var(--pink); }
    .race { display: grid; gap: .4rem; }
    .lane { display: grid; grid-template-columns: 7rem 1fr 4rem; align-items: center; gap: .6rem; }
    .lane b { text-align: right; font-variant-numeric: tabular-nums; }
    .who { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted); }
    .bar { height: 12px; border-radius: 99px; background: #ffffff14; overflow: hidden; }
    .fill { height: 100%; border-radius: 99px; transition: width .2s; }
    .you .fill { background: var(--accent); }
    .ghost .fill { background: #b8c4ff; opacity: .7; }
    .combo { margin: 0; text-align: center; font-weight: 800; color: #ff9f43; animation: pop .3s; }
    .intro, .results { display: grid; gap: .75rem; text-align: center; justify-items: center; }
    .intro p, .results p { margin: 0; }
    .big-icon { font-size: 3.5rem; }
    .countdown { font-size: 6rem; font-weight: 900; text-align: center; margin: 2rem 0; animation: pop .5s; }
    .final { font-size: 4rem; font-weight: 900; color: var(--accent); }
    .win { color: var(--green); font-weight: 700; }
    .lose { color: var(--pink); font-weight: 700; }
    .actions { display: flex; flex-wrap: wrap; gap: .6rem; justify-content: center; }
    .arena { min-height: 300px; }
  `,
})
export class Play {
  protected readonly session = inject(GameSession);
  protected readonly ghosts = inject(GhostStore);
  private readonly router = inject(Router);

  readonly id = input.required<string>();
  /** A challenge link's ghost. */
  readonly ghost = input<string>();

  protected readonly game = computed(() => gameById(this.id()));
  protected readonly challenge = computed(() => {
    const text = this.ghost();
    return text ? decodeGhost(this.id(), text) : null;
  });
  protected readonly challenged = computed(() => !!this.challenge());
  protected readonly newBest = signal(false);
  protected readonly copied = signal(false);

  constructor() {
    // Only the game and the challenge link start a new run. Untracked: saving a best must not reset the results.
    effect(() => {
      if (this.game()) {
        this.challenge();
        untracked(() => this.prepare());
      }
    });
    // Save the run when it ends.
    effect(() => {
      if (this.session.state() !== 'done') return;
      untracked(() => {
        const g = this.game()!;
        this.newBest.set(this.ghosts.offer(this.session.run(g.id, this.ghosts.name())));
      });
    });
  }

  /** The bars fill relative to whichever score is higher, so the race stays readable. */
  protected percent(score: number) {
    const top = Math.max(this.session.score(), this.session.ghost()?.score ?? 0, 1);
    return (score / top) * 100;
  }

  protected again() {
    if (this.challenged()) {
      // Leave the challenge behind: race your own best from now on.
      this.router.navigate(['/play', this.id()]);
      return;
    }
    this.prepare();
  }

  protected rematch() {
    this.prepare();
  }

  protected async share(best: Ghost) {
    await navigator.clipboard.writeText(this.ghosts.challengeLink(best));
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }

  private prepare() {
    const g = this.game()!;
    const challenge = this.challenge();
    this.newBest.set(false);
    // A challenge replays the exact same puzzles; your own ghost gets fresh ones, so you can't memorise them.
    this.session.setUp(challenge?.seed ?? randomSeed(), g.durationMs, challenge ?? this.ghosts.best(g.id));
  }
}
