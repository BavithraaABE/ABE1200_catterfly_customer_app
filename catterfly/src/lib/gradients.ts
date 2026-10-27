import { C } from '../theme';

const TOKENS: Record<string, string> = {
  blush: C.blush,
  'blush-light': C.blushLight,
  royal: C.royal,
  'royal-light': C.royalLight,
  'royal-dark': C.royalDark,
  gold: C.gold,
  'gold-light': C.goldLight,
  'gold-dark': C.goldDark,
};

/** Converts the web data's Tailwind gradient string ("from-blush to-royal") into two colours. */
export function gradientColors(tw: string): [string, string] {
  const from = /from-([a-z-]+)/.exec(tw)?.[1] ?? 'blush';
  const to = /to-([a-z-]+)/.exec(tw)?.[1] ?? 'royal';
  return [TOKENS[from] ?? C.blush, TOKENS[to] ?? C.royal];
}
