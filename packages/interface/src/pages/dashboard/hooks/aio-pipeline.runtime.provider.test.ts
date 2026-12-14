import { describe, expect, it } from 'vitest';

import { selectInitialTranslationProvider } from '@/pages/dashboard/hooks/aio-pipeline.runtime';
import type { AioStageSelection } from '@/types/aioModelPresets';

const googleSelection: AioStageSelection = {
  detectText: 'font_rtdetr_v2',
  recognizeText: 'manga_ocr',
  getTranslations: 'google_translate',
  segmentText: 'baka_content_cc',
  cleanImage: 'aot',
};

describe('selectInitialTranslationProvider', () => {
  it('selects configured DeepL when there is no remembered selection', () => {
    expect(
      selectInitialTranslationProvider(
        googleSelection,
        { deepl_translate: true },
        false,
      ).getTranslations,
    ).toBe('deepl_translate');
  });

  it('preserves a remembered Google choice even when DeepL is configured', () => {
    expect(
      selectInitialTranslationProvider(
        googleSelection,
        { deepl_translate: true },
        true,
      ),
    ).toBe(googleSelection);
  });

  it('does not select unavailable DeepL', () => {
    expect(
      selectInitialTranslationProvider(
        googleSelection,
        { deepl_translate: false },
        false,
      ),
    ).toBe(googleSelection);
  });

  it('does not overwrite a non-default translator selection', () => {
    const remembered = { ...googleSelection, getTranslations: 'libre_translate' };
    expect(
      selectInitialTranslationProvider(
        remembered,
        { deepl_translate: true },
        false,
      ),
    ).toBe(remembered);
  });
});
