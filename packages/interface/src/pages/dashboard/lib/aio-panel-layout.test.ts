import { describe, expect, it } from 'vitest';

import {
  DEFAULT_AIO_PANEL_SECTION_ORDER,
  moveAioPanelSection,
  normalizeAioPanelSectionOrder,
  parseAioPcSpecsHidden,
  reorderAioPanelSections,
} from './aio-panel-layout';

describe('AIO panel layout preferences', () => {
  it('normalizes invalid and incomplete saved section orders', () => {
    expect(normalizeAioPanelSectionOrder(['models', 'models', 'unknown']))
      .toEqual(['models', 'pipeline', 'languages', 'issues']);
    expect(normalizeAioPanelSectionOrder(null)).toEqual([...DEFAULT_AIO_PANEL_SECTION_ORDER]);
  });

  it('moves a dropped section to the target position', () => {
    expect(reorderAioPanelSections(
      DEFAULT_AIO_PANEL_SECTION_ORDER,
      'models',
      'pipeline',
    )).toEqual(['models', 'pipeline', 'languages', 'issues']);
  });

  it('supports keyboard movement without crossing the ends', () => {
    expect(moveAioPanelSection(DEFAULT_AIO_PANEL_SECTION_ORDER, 'languages', -1))
      .toEqual(['languages', 'pipeline', 'models', 'issues']);
    expect(moveAioPanelSection(DEFAULT_AIO_PANEL_SECTION_ORDER, 'pipeline', -1))
      .toEqual([...DEFAULT_AIO_PANEL_SECTION_ORDER]);
  });

  it('restores the Hide Specs toggle only for a saved true value', () => {
    expect(parseAioPcSpecsHidden('true')).toBe(true);
    expect(parseAioPcSpecsHidden('false')).toBe(false);
    expect(parseAioPcSpecsHidden(null)).toBe(false);
  });
});
