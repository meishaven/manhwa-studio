export type AioPanelSection = 'pipeline' | 'languages' | 'models' | 'issues';

export const AIO_PANEL_SECTION_ORDER_STORAGE_KEY = 'aian-aio-panel-section-order-v1';
export const AIO_PC_SPECS_HIDDEN_STORAGE_KEY = 'aian-pc-specs-hidden-v1';

export const DEFAULT_AIO_PANEL_SECTION_ORDER: readonly AioPanelSection[] = [
  'pipeline',
  'languages',
  'models',
  'issues',
] as const;

const SECTION_SET: ReadonlySet<string> = new Set(DEFAULT_AIO_PANEL_SECTION_ORDER);

export function normalizeAioPanelSectionOrder(value: unknown): AioPanelSection[] {
  if (!Array.isArray(value)) {
    return [...DEFAULT_AIO_PANEL_SECTION_ORDER];
  }

  const seen = new Set<AioPanelSection>();
  const normalized: AioPanelSection[] = [];

  for (const item of value) {
    if (typeof item !== 'string' || !SECTION_SET.has(item) || seen.has(item as AioPanelSection)) {
      continue;
    }
    const section = item as AioPanelSection;
    seen.add(section);
    normalized.push(section);
  }

  for (const section of DEFAULT_AIO_PANEL_SECTION_ORDER) {
    if (!seen.has(section)) normalized.push(section);
  }

  return normalized;
}

export function reorderAioPanelSections(
  order: readonly AioPanelSection[],
  source: AioPanelSection,
  target: AioPanelSection,
): AioPanelSection[] {
  if (source === target || !order.includes(source) || !order.includes(target)) {
    return [...order];
  }

  const next = [...order];
  const sourceIndex = next.indexOf(source);
  const targetIndex = next.indexOf(target);
  next.splice(sourceIndex, 1);
  next.splice(targetIndex, 0, source);
  return next;
}

export function moveAioPanelSection(
  order: readonly AioPanelSection[],
  section: AioPanelSection,
  delta: -1 | 1,
): AioPanelSection[] {
  const index = order.indexOf(section);
  const targetIndex = index + delta;
  if (index < 0 || targetIndex < 0 || targetIndex >= order.length) {
    return [...order];
  }
  const next = [...order];
  [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
  return next;
}

export function parseAioPcSpecsHidden(value: string | null): boolean {
  return value === 'true';
}
