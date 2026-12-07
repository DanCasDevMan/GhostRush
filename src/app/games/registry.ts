import { Type } from '@angular/core';
import { AngleEye } from './angle-eye';
import { MemoryGrid } from './memory-grid';
import { QuickMath } from './quick-math';
import { TargetTap } from './target-tap';
import { TypeBurst } from './type-burst';

export interface GameDef {
  id: string;
  name: string;
  icon: string;
  blurb: string;
  controls: string;
  durationMs: number;
  component: Type<unknown>;
}

/** Every minigame. To add one: write a component that injects GameSession, then list it here. */
export const GAMES: GameDef[] = [
  {
    id: 'math',
    name: 'Quick Math',
    icon: '➗',
    blurb: 'Solve sums fast. They get harder as your combo grows.',
    controls: 'Click an answer or press 1–4',
    durationMs: 30_000,
    component: QuickMath,
  },
  {
    id: 'targets',
    name: 'Target Tap',
    icon: '🎯',
    blurb: 'Hit the targets before they fade. Faster hits score more.',
    controls: 'Click or tap the target',
    durationMs: 30_000,
    component: TargetTap,
  },
  {
    id: 'memory',
    name: 'Memory Grid',
    icon: '🧠',
    blurb: 'Remember the lit cells. Every pattern you get right makes the next one longer.',
    controls: 'Click the cells that lit up',
    durationMs: 45_000,
    component: MemoryGrid,
  },
  {
    id: 'angle',
    name: 'Angle Eye',
    icon: '📐',
    blurb: 'Guess the angle in degrees. Within 2° is a bullseye.',
    controls: 'Drag the slider (or ← →), then press Enter',
    durationMs: 30_000,
    component: AngleEye,
  },
  {
    id: 'type',
    name: 'Type Burst',
    icon: '⌨️',
    blurb: 'Type office words as fast as you can. Longer words score more.',
    controls: 'Just type',
    durationMs: 30_000,
    component: TypeBurst,
  },
];

export const gameById = (id: string) => GAMES.find((g) => g.id === id) ?? null;
