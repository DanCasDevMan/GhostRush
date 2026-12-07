import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { GameSession } from '../core/session';

interface Target {
  id: number;
  x: number; // % of the field
  y: number;
  size: number; // px
  bornAt: number;
}

/** Hit each target before it vanishes. They shrink and speed up as your combo grows; missing breaks the combo. */
@Component({
  selector: 'gr-target-tap',
  template: `
    <div class="field" (pointerdown)="missClick()">
      @if (target(); as t) {
        <button
          class="target"
          [style.left.%]="t.x"
          [style.top.%]="t.y"
          [style.width.px]="t.size"
          [style.height.px]="t.size"
          [style.animation-duration.ms]="lifeMs(t)"
          (pointerdown)="hitTarget($event)"
          aria-label="Target"
        ></button>
      }
    </div>
  `,
  styles: `
    .field {
      position: relative; height: min(60vh, 480px); border-radius: 16px;
      background: repeating-radial-gradient(circle at center, #ffffff08 0 20px, transparent 20px 40px), #0f1630;
      overflow: hidden; touch-action: manipulation; cursor: crosshair;
    }
    .target {
      position: absolute; transform: translate(-50%, -50%); border-radius: 50%; padding: 0; border: 0;
      background: radial-gradient(circle, #fff 0 18%, #ff4d6d 19% 45%, #fff 46% 58%, #ff4d6d 59%);
      box-shadow: 0 0 20px #ff4d6d88; cursor: crosshair; animation: fade linear forwards;
    }
    @keyframes fade { from { opacity: 1; scale: 1; } to { opacity: .25; scale: .6; } }
  `,
})
export class TargetTap {
  private readonly session = inject(GameSession);
  protected readonly target = signal<Target | null>(null);
  private nextId = 0;

  constructor() {
    effect(() => {
      if (this.session.playing() && !this.target()) this.spawn();
    });
    // A target that times out counts as a miss.
    const timer = setInterval(() => {
      const t = this.target();
      if (t && this.session.playing() && performance.now() - t.bornAt > this.lifeMs(t)) {
        this.session.miss(25);
        this.spawn();
      }
    }, 50);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected lifeMs(_: Target) {
    return Math.max(650, 1600 - this.session.combo() * 40);
  }

  protected hitTarget(e: PointerEvent) {
    e.stopPropagation();
    const t = this.target();
    if (!t || !this.session.playing()) return;
    // Faster hits are worth more.
    const speed = 1 - (performance.now() - t.bornAt) / this.lifeMs(t);
    this.session.hit(60 + Math.round(60 * Math.max(0, speed)));
    this.spawn();
  }

  protected missClick() {
    this.session.miss(25);
  }

  private spawn() {
    const rng = this.session.rng;
    this.target.set({
      id: this.nextId++,
      x: rng.int(8, 92),
      y: rng.int(10, 90),
      size: Math.max(34, 80 - this.session.combo() * 2),
      bornAt: performance.now(),
    });
  }
}
