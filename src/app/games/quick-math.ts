import { Component, effect, inject, signal } from '@angular/core';
import { GameSession } from '../core/session';

interface Sum {
  text: string;
  options: number[];
  answer: number;
}

/** Solve sums by picking one of four answers (or keys 1–4). They get harder while your combo grows. */
@Component({
  selector: 'gr-quick-math',
  host: { '(window:keydown)': 'onKey($event)' },
  template: `
    @if (sum(); as s) {
      <div class="math">
        <p class="sum" [class.shake]="wrong()">{{ s.text }} = ?</p>
        <div class="options">
          @for (o of s.options; track $index) {
            <button class="option" (click)="answer(o)">
              <small>{{ $index + 1 }}</small>{{ o }}
            </button>
          }
        </div>
      </div>
    }
  `,
  styles: `
    .math { display: grid; gap: 1.5rem; text-align: center; }
    .sum { font-size: clamp(2.5rem, 10vw, 4rem); font-weight: 800; margin: 0; }
    .options { display: grid; grid-template-columns: 1fr 1fr; gap: .75rem; }
    .option { font-size: 1.8rem; padding: 1.2rem; position: relative; }
    .option small { position: absolute; top: .4rem; left: .6rem; font-size: .75rem; opacity: .5; }
  `,
})
export class QuickMath {
  private readonly session = inject(GameSession);
  protected readonly sum = signal<Sum | null>(null);
  protected readonly wrong = signal(false);

  constructor() {
    effect(() => {
      if (this.session.playing() && !this.sum()) this.sum.set(this.makeSum());
    });
  }

  protected answer(value: number) {
    const s = this.sum();
    if (!s || !this.session.playing()) return;
    if (value === s.answer) {
      this.session.hit(100);
    } else {
      this.session.miss(50);
      this.wrong.set(true);
      setTimeout(() => this.wrong.set(false), 300);
    }
    this.sum.set(this.makeSum());
  }

  protected onKey(e: KeyboardEvent) {
    const i = Number(e.key) - 1;
    const s = this.sum();
    if (s && i >= 0 && i < 4) this.answer(s.options[i]);
  }

  private makeSum(): Sum {
    const rng = this.session.rng;
    const level = Math.min(4, Math.floor(this.session.combo() / 4));
    const max = [10, 20, 50, 100, 200][level];
    const op = rng.pick(level === 0 ? ['+', '-'] : ['+', '-', '×', level >= 3 ? '÷' : '×']);
    let a = rng.int(1, max);
    let b = rng.int(1, max);
    let answer: number;
    switch (op) {
      case '+':
        answer = a + b;
        break;
      case '-':
        if (b > a) [a, b] = [b, a];
        answer = a - b;
        break;
      case '×':
        a = rng.int(2, 6 + level * 2);
        b = rng.int(2, 9 + level);
        answer = a * b;
        break;
      default: // ÷, always a whole answer
        b = rng.int(2, 12);
        answer = rng.int(2, 12);
        a = b * answer;
    }

    // Wrong options close to the answer, so you have to actually work it out.
    const options = new Set([answer]);
    while (options.size < 4) {
      const off = rng.int(1, Math.max(3, Math.round(answer * 0.15))) * (rng.next() < 0.5 ? -1 : 1);
      if (answer + off >= 0) options.add(answer + off);
    }
    const shuffled = [...options].sort(() => rng.next() - 0.5);
    return { text: `${a} ${op} ${b}`, options: shuffled, answer };
  }
}
