import { Component, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GameSession } from '../core/session';

const WORDS = [
  'coffee', 'deadline', 'meeting', 'printer', 'stapler', 'keyboard', 'monitor', 'standup', 'sprint', 'backlog',
  'release', 'hotfix', 'merge', 'branch', 'commit', 'deploy', 'rollback', 'feature', 'bug', 'ticket',
  'lunch', 'snack', 'calendar', 'invite', 'reply', 'inbox', 'slides', 'budget', 'review', 'feedback',
  'pixel', 'cursor', 'window', 'server', 'cloud', 'cache', 'query', 'syntax', 'compile', 'refactor',
  'whiteboard', 'marker', 'headphones', 'elevator', 'parking', 'badge', 'desk', 'chair', 'plant', 'window',
  'quarterly', 'synergy', 'bandwidth', 'roadmap', 'milestone', 'kanban', 'retro', 'demo', 'onboarding', 'wiki',
];

/** Type each word as fast as you can. Longer words are worth more; a typo breaks the combo. */
@Component({
  selector: 'gr-type-burst',
  imports: [FormsModule],
  template: `
    <div class="type">
      <p class="word" [class.shake]="wrong()">
        @for (ch of word().split(''); track $index) {
          <span [class.ok]="typed()[$index] === ch" [class.err]="typed()[$index] !== undefined && typed()[$index] !== ch">{{ ch }}</span>
        }
      </p>
      <p class="next">next: {{ next() }}</p>
      <input
        #box
        [ngModel]="typed()"
        (ngModelChange)="onType($event)"
        (keydown.enter)="submit()"
        (keydown.space)="$event.preventDefault(); submit()"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        placeholder="type here"
        aria-label="Type the word"
      />
    </div>
  `,
  styles: `
    .type { display: grid; gap: 1rem; text-align: center; max-width: 460px; margin: 0 auto; }
    .word { font: 800 clamp(2.2rem, 9vw, 3.5rem) ui-monospace, monospace; margin: 0; letter-spacing: .05em; }
    .word span { color: #8b93b8; }
    .word .ok { color: #3ddc97; }
    .word .err { color: #ff4d6d; text-decoration: underline; }
    .next { color: var(--muted); margin: 0; }
    input { font: 600 1.4rem ui-monospace, monospace; text-align: center; }
  `,
})
export class TypeBurst {
  private readonly session = inject(GameSession);
  private readonly box = viewChild<ElementRef<HTMLInputElement>>('box');
  protected readonly word = signal('');
  protected readonly next = signal('');
  protected readonly typed = signal('');
  protected readonly wrong = signal(false);

  constructor() {
    effect(() => {
      if (this.session.playing() && !this.word()) {
        this.word.set(this.pickWord());
        this.next.set(this.pickWord());
        setTimeout(() => this.box()?.nativeElement.focus());
      }
    });
  }

  protected onType(value: string) {
    if (!this.session.playing()) return;
    this.typed.set(value.trim().toLowerCase());
    // Finishing the word correctly moves on by itself: no need to press Enter.
    if (this.typed() === this.word()) this.submit();
  }

  protected submit() {
    if (!this.session.playing() || !this.typed()) return;
    if (this.typed() === this.word()) {
      this.session.hit(this.word().length * 12);
    } else {
      this.session.miss();
      this.wrong.set(true);
      setTimeout(() => this.wrong.set(false), 300);
    }
    this.word.set(this.next());
    this.next.set(this.pickWord());
    this.typed.set('');
    const box = this.box()?.nativeElement;
    if (box) box.value = '';
  }

  private pickWord() {
    return this.session.rng.pick(WORDS);
  }
}
