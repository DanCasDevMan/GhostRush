import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GameSession } from '../core/session';

/** Guess the size of an angle in degrees. The closer, the more points; within 2° is a bullseye. */
@Component({
  selector: 'gr-angle-eye',
  imports: [FormsModule],
  host: { '(window:keydown)': 'onKey($event)' },
  template: `
    <div class="angle">
      <svg viewBox="-110 -110 220 130" aria-label="An angle to estimate">
        <line x1="0" y1="0" x2="100" y2="0" />
        <line x1="0" y1="0" [attr.x2]="end().x" [attr.y2]="end().y" />
        <path [attr.d]="arc()" />
        @if (result(); as r) {
          <line class="guess" x1="0" y1="0" [attr.x2]="r.x" [attr.y2]="r.y" />
        }
      </svg>

      @if (result(); as r) {
        <p class="feedback" [class.great]="r.error <= 2">
          It was {{ target() }}°, you said {{ r.guess }}° → {{ r.points > 0 ? '+' + r.points : 'no points' }}
        </p>
      } @else {
        <p class="value">{{ guess }}°</p>
      }

      <input type="range" min="0" max="180" [(ngModel)]="guess" [disabled]="!!result()" aria-label="Your guess in degrees" />
      <button class="primary" [disabled]="!!result()" (click)="submit()">Lock in (Enter)</button>
    </div>
  `,
  styles: `
    .angle { display: grid; gap: 1rem; text-align: center; max-width: 420px; margin: 0 auto; }
    svg { width: 100%; overflow: visible; }
    line { stroke: #f4f1ff; stroke-width: 4; stroke-linecap: round; }
    line.guess { stroke: #ffcc33; stroke-dasharray: 6 6; }
    path { fill: #5ad1ff33; stroke: #5ad1ff; stroke-width: 2; }
    .value { font-size: 2.5rem; font-weight: 800; margin: 0; }
    .feedback { font-weight: 700; margin: 0; min-height: 3rem; }
    .feedback.great { color: #3ddc97; }
    input[type='range'] { width: 100%; accent-color: #ffcc33; }
  `,
})
export class AngleEye {
  private readonly session = inject(GameSession);
  protected readonly target = signal(0);
  protected readonly result = signal<{ guess: number; error: number; points: number; x: number; y: number } | null>(null);
  protected guess = 90;
  private started = false;

  protected readonly end = computed(() => point(this.target()));
  protected readonly arc = computed(() => {
    const e = point(this.target(), 30);
    return `M 0 0 L 30 0 A 30 30 0 0 0 ${e.x} ${e.y} Z`;
  });

  constructor() {
    effect(() => {
      if (this.session.playing() && !this.started) {
        this.started = true;
        this.nextAngle();
      }
    });
  }

  protected submit() {
    if (this.result() || !this.session.playing()) return;
    const guess = Number(this.guess);
    const error = Math.abs(guess - this.target());
    const points = Math.max(0, 100 - error * 5);
    if (error <= 2) this.session.hit(points + 50);
    else if (points > 0) this.session.add(points);
    else this.session.miss();
    this.result.set({ guess, error, points: error <= 2 ? points + 50 : points, ...point(guess) });
    setTimeout(() => this.nextAngle(), 1100);
  }

  protected onKey(e: KeyboardEvent) {
    if (e.key === 'Enter') this.submit();
    if (this.result()) return;
    if (e.key === 'ArrowLeft') this.guess = Math.max(0, Number(this.guess) - (e.shiftKey ? 10 : 1));
    if (e.key === 'ArrowRight') this.guess = Math.min(180, Number(this.guess) + (e.shiftKey ? 10 : 1));
  }

  private nextAngle() {
    this.result.set(null);
    this.guess = 90;
    this.target.set(this.session.rng.int(5, 175));
  }
}

/** Point on a circle, angle measured counter-clockwise from the right (SVG's y axis points down). */
function point(degrees: number, radius = 100) {
  const rad = (degrees * Math.PI) / 180;
  return { x: Math.round(Math.cos(rad) * radius * 10) / 10, y: Math.round(-Math.sin(rad) * radius * 10) / 10 };
}
