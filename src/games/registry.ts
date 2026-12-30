import type { GameModule } from '../engine/types';

const found = import.meta.glob<{ default: GameModule | GameModule[] }>('./*/index.tsx', { eager: true });
export const GAMES: GameModule[] = Object.values(found).flatMap(m => m.default)
  .sort((a, b) => (a.order ?? 50) - (b.order ?? 50) || a.def.name.localeCompare(b.def.name));
export const gameById = (id: string) => GAMES.find(g => g.def.id === id);
