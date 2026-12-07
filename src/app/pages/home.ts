import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GhostStore } from '../core/ghost';
import { GAMES } from '../games/registry';

@Component({
  selector: 'gr-home',
  imports: [RouterLink],
  template: `
    <main class="page">
      <header class="hero">
        <h1>Ghost<span>Rush</span></h1>
        <p>Short minigames. Race your best run, then send it to a coworker and dare them to beat it.</p>
      </header>

      <label class="name">
        Your name (shown on challenge links)
        <input [value]="ghosts.name()" (change)="ghosts.setName($any($event.target).value)" maxlength="16" placeholder="e.g. Daniel" />
      </label>

      <section class="games">
        @for (g of games; track g.id) {
          <a class="game card" [routerLink]="['/play', g.id]">
            <span class="icon">{{ g.icon }}</span>
            <div>
              <h2>{{ g.name }}</h2>
              <p>{{ g.blurb }}</p>
            </div>
            <span class="best">
              @if (ghosts.best(g.id); as best) {
                <small>Best</small>{{ best.score }}
              } @else {
                <small>New</small>▶
              }
            </span>
          </a>
        }
      </section>
    </main>
  `,
  styles: `
    .name { max-width: 320px; }
    .games { display: grid; gap: .75rem; }
    .game { display: flex; align-items: center; gap: 1rem; text-decoration: none; color: inherit; transition: transform .1s, border-color .2s; border: 2px solid transparent; }
    .game:hover { transform: translateY(-2px); border-color: var(--accent); }
    .game h2 { margin: 0; font-size: 1.15rem; }
    .game p { margin: .2rem 0 0; color: var(--muted); font-size: .9rem; }
    .icon { font-size: 2.2rem; width: 3rem; text-align: center; }
    .best { margin-left: auto; text-align: right; font-weight: 800; font-size: 1.3rem; display: grid; }
    .best small { font-size: .7rem; color: var(--muted); text-transform: uppercase; letter-spacing: .1em; }
  `,
})
export class Home {
  protected readonly ghosts = inject(GhostStore);
  protected readonly games = GAMES;
}
