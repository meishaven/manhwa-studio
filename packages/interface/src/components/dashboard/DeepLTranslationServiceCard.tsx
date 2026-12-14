import { useState } from 'react';
import { CheckCircle2, Languages, Play, Save } from 'lucide-react';

import { buildUrl } from '@/config/api';
import { useI18n } from '@/i18n';
import { useAioPipelineStore } from '@/pages/dashboard/stores/aio-pipeline-store';
import { useSettingsTranslationProviders } from '@/pages/settings/hooks/use-settings-translation-providers';
import { useThemeStore } from '@koma/ui/stores/theme-store';

type TestResult = { ok: boolean; message: string };

const readErrorMessage = (payload: unknown): string => {
  if (
    typeof payload === 'object' &&
    payload !== null &&
    'detail' in payload &&
    typeof payload.detail === 'string'
  ) {
    return payload.detail;
  }
  return 'DeepL test failed. Check the API key and service availability.';
};

export default function DeepLTranslationServiceCard() {
  const { t } = useI18n();
  const noir = useThemeStore((state) => state.family === 'noir');
  const {
    providers,
    providersSaved,
    providersLoaded,
    providersFeedback,
    updateTranslationProvider,
    saveTranslationProviders,
  } = useSettingsTranslationProviders({ t });
  const selectedModelKey = useAioPipelineStore((state) => state.aioStageSelection.getTranslations);
  const serviceAvailable = useAioPipelineStore(
    (state) => state.aioTranslationServiceAvailability.deepl_translate === true,
  );
  const setAioStageSelection = useAioPipelineStore((state) => state.setAioStageSelection);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<TestResult | null>(null);

  const inputClass = noir
    ? 'min-w-0 flex-1 border border-paper/15 bg-ink px-3 py-2 font-mono text-xs text-paper placeholder:text-paper/35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-crimson'
    : 'koma-input min-w-0 flex-1';

  const save = async (): Promise<void> => {
    setTestResult(null);
    await saveTranslationProviders();
  };

  const test = async (): Promise<void> => {
    setTesting(true);
    setTestResult(null);
    try {
      await saveTranslationProviders();
      const form = new FormData();
      form.append('model_key', 'deepl');
      form.append('source_language', 'ko');
      form.append('target_language', 'en');
      form.append(
        'regions',
        JSON.stringify([{ id: 'deepl-connection-test', text: '안녕하세요', source: 'manual' }]),
      );
      const response = await fetch(buildUrl('localUrl', '/translate'), {
        method: 'POST',
        body: form,
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(readErrorMessage(payload));
      }
      const translated =
        typeof payload === 'object' &&
        payload !== null &&
        'regions' in payload &&
        Array.isArray(payload.regions) &&
        typeof payload.regions[0] === 'object' &&
        payload.regions[0] !== null &&
        'translated_text' in payload.regions[0] &&
        typeof payload.regions[0].translated_text === 'string'
          ? payload.regions[0].translated_text
          : '';
      if (!translated.trim()) {
        throw new Error('DeepL responded without a translation.');
      }
      setTestResult({ ok: true, message: `Connection successful · “${translated.trim()}”` });
    } catch (error) {
      setTestResult({
        ok: false,
        message: error instanceof Error ? error.message : 'DeepL connection test failed.',
      });
    } finally {
      setTesting(false);
    }
  };

  const useDeepL = (): void => {
    setAioStageSelection((previous) => ({
      ...previous,
      getTranslations: 'deepl_translate',
    }));
  };

  return (
    <section
      className={
        noir
          ? 'border border-paper/12 bg-ink-2 p-3'
          : 'rounded-md border border-gray-200 bg-white p-3'
      }
      aria-label="DeepL API"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className={noir ? 'flex h-8 w-8 items-center justify-center border border-mint/30 bg-mint/10 text-mint' : 'flex h-8 w-8 items-center justify-center rounded bg-gray-100 text-gray-700'}>
            <Languages size={15} />
          </span>
          <div className="min-w-0">
            <h4 className={noir ? 'text-xs font-bold uppercase tracking-wide text-paper' : 'text-sm font-semibold text-gray-900'}>
              DeepL API
            </h4>
            <p className={noir ? 'font-mono text-[9px] text-paper/45' : 'text-xs text-gray-500'}>
              {t('deepL.manager.description')}
            </p>
          </div>
        </div>
        <span
          className={
            serviceAvailable
              ? 'border border-mint/40 bg-mint/10 px-2 py-1 font-mono text-[9px] text-mint'
              : noir
                ? 'border border-paper/15 px-2 py-1 font-mono text-[9px] text-paper/50'
                : 'border border-gray-200 px-2 py-1 text-[9px] text-gray-500'
          }
        >
          {serviceAvailable ? t('deepL.manager.connected') : t('deepL.manager.needsSetup')}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <input
          className={inputClass}
          type="password"
          autoComplete="new-password"
          value={providers.deeplApiKey}
          onChange={(event) => updateTranslationProvider('deeplApiKey', event.target.value)}
          placeholder={t('deepL.manager.apiKeyPlaceholder')}
          aria-label={t('deepL.manager.apiKeyPlaceholder')}
        />
        <button
          type="button"
          className={noir
            ? 'inline-flex items-center gap-1 border border-paper/20 px-3 py-2 font-mono text-[10px] text-paper/75 hover:border-mint/40'
            : 'inline-flex items-center gap-1 rounded border border-gray-300 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50'}
          onClick={() => void save()}
          disabled={!providers.deeplApiKey.trim()}
        >
          <Save size={12} /> {providersSaved ? t('deepL.manager.saved') : t('deepL.manager.save')}
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={noir
            ? 'inline-flex items-center gap-1 border border-paper/20 px-3 py-2 font-mono text-[10px] text-paper/75 hover:border-mint/40 disabled:opacity-40'
            : 'inline-flex items-center gap-1 rounded border border-gray-300 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-40'}
          onClick={() => void test()}
          disabled={testing || !providers.deeplApiKey.trim()}
        >
          <Play size={11} /> {testing ? t('deepL.manager.testing') : t('deepL.manager.test')}
        </button>
        <button
          type="button"
          className={noir
            ? 'inline-flex items-center gap-1 border border-crimson/40 bg-crimson/10 px-3 py-2 font-mono text-[10px] text-paper hover:bg-crimson/20 disabled:opacity-40'
            : 'inline-flex items-center gap-1 rounded bg-gray-900 px-3 py-2 text-xs text-white hover:bg-gray-700 disabled:opacity-40'}
          onClick={useDeepL}
          disabled={!serviceAvailable}
        >
          <CheckCircle2 size={12} /> {selectedModelKey === 'deepl_translate' ? t('deepL.manager.active') : t('deepL.manager.use')}
        </button>
      </div>

      {providersLoaded && selectedModelKey === 'deepl_translate' && !serviceAvailable && (
        <p className="mt-2 text-xs text-amber-600" role="alert">
          DeepL is still your selected translator, but it is currently unavailable. Check the saved API key and connection. AiAN Studio will not silently switch to Google Translate.
        </p>
      )}
      {providersFeedback && (
        <p className={providersFeedback.type === 'error' ? 'mt-2 text-xs text-red-500' : 'mt-2 text-xs text-emerald-500'} role={providersFeedback.type === 'error' ? 'alert' : 'status'}>
          {providersFeedback.message}
        </p>
      )}
      {testResult && (
        <p className={testResult.ok ? 'mt-2 text-xs text-emerald-500' : 'mt-2 text-xs text-red-500'} role={testResult.ok ? 'status' : 'alert'}>
          {testResult.message}
        </p>
      )}
      <p className={noir ? 'mt-2 font-mono text-[9px] leading-relaxed text-paper/40' : 'mt-2 text-xs text-gray-500'}>
        {t('deepL.manager.note')}
      </p>
    </section>
  );
}
