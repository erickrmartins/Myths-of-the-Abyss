const revealedMythKeys = new Set<string>();

export function hasRevealedMyth(key: string): boolean {
  return revealedMythKeys.has(key);
}

export function markRevealedMyth(key: string): void {
  revealedMythKeys.add(key);
}

export function clearRevealedMyths(): void {
  revealedMythKeys.clear();
}
