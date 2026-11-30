export function clampFallbackModelChain(value: unknown, maximum = 4): string[] {
  if (!Array.isArray(value)) return [];

  const result: string[] = [];
  for (const entry of value) {
    if (typeof entry !== 'string') continue;
    const key = entry.trim();
    if (!key || result.includes(key)) continue;
    result.push(key);
    if (result.length >= maximum) break;
  }
  return result;
}
