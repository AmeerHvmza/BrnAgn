/** Level is always a derived value from total_xp, never stored independently (spec 3.4). */
export function computeLevel(totalXp: number): number {
  return Math.floor(Math.max(0, totalXp) / 100) + 1;
}

export function clampXp(xp: number): number {
  return Math.max(0, xp);
}
