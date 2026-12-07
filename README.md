# Ghost Rush 👻

Short minigames you can play alone. Each game remembers your best run as a **ghost** that races you next time. Send a coworker a **challenge link** and they race your ghost on exactly the same puzzles.

| Game        | Time | Idea                                                     |
| ----------- | ---- | -------------------------------------------------------- |
| Quick Math  | 30s  | Pick the right answer (or press 1–4); sums get harder     |
| Target Tap  | 30s  | Hit targets before they fade; faster hits score more     |
| Memory Grid | 45s  | Repeat the lit cells; patterns grow                      |
| Angle Eye   | 30s  | Guess the angle in degrees; within 2° is a bullseye      |
| Type Burst  | 30s  | Type office words as fast as you can                     |

Correct answers in a row build a combo worth up to double points. A mistake breaks it.

## How it works

Angular 21 (standalone components, signals, zoneless). There is no server.

```
core/session.ts   one run: clock, score, combo, the score timeline, and the ghost being raced
core/ghost.ts     best runs in localStorage, and challenge links (the ghost is base64 in the URL)
core/rng.ts       seeded random numbers: a challenge replays the same seed, so the puzzles match
games/*.ts        the minigames; each injects GameSession and calls hit / miss / add
games/registry.ts the list of games
pages/            home and play screens
```

To add a minigame, write a component that injects `GameSession`, takes its randomness from `session.rng`, and reports points. Then add it to `GAMES` in `games/registry.ts`.

## Run it

```powershell
npx ng serve --port 4400
```

## Deploy

`render.yaml` describes a free Render **static site**. In Render, choose **New > Blueprint** and pick this repo. Render builds it with `ng build` and serves `dist/ghost-rush/browser`. Every path is rewritten to `index.html` so challenge links work.
