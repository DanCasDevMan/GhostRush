import { Component, effect, inject, signal } from '@angular/core';
import { GameSession } from '../core/session';

const SIZE = 4;

type Phase = 'show' | 'recall';

/** Cells light up for a moment; click the same cells. Each full pattern makes the next one longer. */
@Component({
  selector: 'gr-memory-grid',
  template: `
    <p class="hint">{{ phase() === 'show' ? 'Remember the cells…' : 'Your turn: ' + found().size + '/' + pattern().length }}</p>
    <div class="grid" [class.locked]="phase() === 'show'">
      @for (i of cells; track i) {
        <button
          class="cell"
          [class.lit]="phase() === 'show' && pattern().includes(i)"
          [class.found]="found().has(i)"
          [class.bad]="bad() === i"
          (click)="pick(i)"
          [attr.aria-label]="'Cell ' + (i + 1)"
        ></button>
      }
    </div>
  `,
  styles: `
    .hint { text-align: center; color: var(--muted); margin: 0 0 1rem; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: .6rem; max-width: 380px; margin: 0 auto; }
    .grid.locked { pointer-events: none; }
    .cell { aspect-ratio: 1; padding: 0; border-radius: 12px; background: #1d2a52; transition: background .15s, transform .1s; }
    .cell.lit { background: #5ad1ff; box-shadow: 0 0 18px #5ad1ff; }
    .cell.found { background: #3ddc97; }
    .cell.bad { background: #ff4d6d; }
  `,
})
export class MemoryGrid {
  private readonly session = inject(GameSession);
  protected readonly cells = Array.from({ length: SIZE * SIZE }, (_, i) => i);
  protected readonly pattern = signal<number[]>([]);
  protected readonly found = signal(new Set<number>());
  protected readonly phase = signal<Phase>('show');
  protected readonly bad = signal<number | null>(null);
  private length = 3;
  private started = false;

  constructor() {
    effect(() => {
      if (this.session.playing() && !this.started) {
        this.started = true;
        this.newPattern();
      }
    });
  }

  protected pick(i: number) {
    if (this.phase() !== 'recall' || !this.session.playing() || this.found().has(i)) return;
    if (this.pattern().includes(i)) {
      this.found.update((f) => new Set(f).add(i));
      this.session.add(20);
      if (this.found().size === this.pattern().length) {
        this.session.hit(40 * this.length);
        this.length = Math.min(10, this.length + 1);
        setTimeout(() => this.newPattern(), 300);
      }
    } else {
      this.session.miss();
      this.bad.set(i);
      this.length = Math.max(3, this.length - 1);
      setTimeout(() => {
        this.bad.set(null);
        this.newPattern();
      }, 500);
      this.phase.set('show');
      this.pattern.set([]);
    }
  }

  private newPattern() {
    if (!this.session.playing()) return;
    const rng = this.session.rng;
    const picked = new Set<number>();
    while (picked.size < this.length) picked.add(rng.int(0, SIZE * SIZE - 1));
    this.pattern.set([...picked]);
    this.found.set(new Set());
    this.phase.set('show');
    setTimeout(() => this.phase.set('recall'), 600 + this.length * 150);
  }
}
