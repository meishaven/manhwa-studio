import { memo } from 'react';
import type { AioStageOption } from '@/models/aioStageCatalog';
import { useShallow } from 'zustand/react/shallow';
import { useThemeStore } from '@koma/ui/stores/theme-store';

import KlSlider from '../../../components/dashboard/KlSlider';
import { useI18n } from '../../../i18n';
import { clampLlmRequestSettings } from '../../../utils/customLlm';
import { useLlmProvidersStore } from '../stores/llm-providers-store';
import { AioGlossaryEditor } from './AioGlossaryEditor';
import { AioChecklistOption } from './AioRightPanel.skin';
import TmHitCountBadge from './TmHitCountBadge';
import { WorkGlossaryEditor } from './WorkGlossaryEditor';

interface AioLlmSettingsPanelProps {
  supportSummary: string;
  fallbackOptions: AioStageOption[];
  selectedModelKey: string;
  ocrFallbackOptions: AioStageOption[];
  selectedOcrModelKey: string;
}

// Isolated island: owns the llm-providers-store subscription, so llm commits re-render it alone.
export default memo(function AioLlmSettingsPanel({
  supportSummary,
  fallbackOptions,
  selectedModelKey,
  ocrFallbackOptions,
  selectedOcrModelKey,
}: AioLlmSettingsPanelProps) {
  const { t } = useI18n();
  const noir = useThemeStore((s) => s.family === 'noir');
  const {
    llmExtraContext,
    llmTranslationNotesEnabled,
    llmNeighborContextEnabled,
    llmTranslationMemoryEnabled,
    llmAdultContentFidelity,
    llmImageInputEnabled,
    llmTemperature,
    llmTopP,
    llmMaxTokens,
    llmGlossary,
    llmTranslationFallbackChain,
    llmOcrFallbackChain,
  } = useLlmProvidersStore(
    useShallow((s) => ({
      llmExtraContext: s.llmSettings.extra_context,
      llmTranslationNotesEnabled: s.llmSettings.translation_notes_enabled,
      llmNeighborContextEnabled: s.llmSettings.neighbor_image_context_enabled,
      llmTranslationMemoryEnabled: s.llmSettings.translation_memory_enabled,
      llmAdultContentFidelity: s.llmSettings.adult_content_fidelity,
      llmImageInputEnabled: s.llmSettings.image_input_enabled,
      llmTemperature: s.llmSettings.temperature,
      llmTopP: s.llmSettings.top_p,
      llmMaxTokens: s.llmSettings.max_tokens,
      llmGlossary: s.llmSettings.glossary,
      llmTranslationFallbackChain: s.llmSettings.translation_fallback_chain,
      llmOcrFallbackChain: s.llmSettings.ocr_fallback_chain,
    })),
  );
  const setLlmSettings = useLlmProvidersStore((s) => s.setLlmSettings);

  return (
    <div className="koma-aio-translation-extras">
      <span className="koma-field__label">
        {t('dashboard.aio.customAi.title')}
      </span>
      <div className="koma-aio-llm-panel">
        <textarea
          value={llmExtraContext}
          onChange={(e) =>
            setLlmSettings((prev) =>
              clampLlmRequestSettings({
                ...prev,
                extra_context: e.target.value,
              }),
            )
          }
          className={
            noir
              ? "panel-cut-sm w-full border border-paper/12 bg-ink px-2.5 py-2 font-mono text-[11px] text-paper placeholder:text-paper/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-crimson"
              : "koma-input"
          }
          rows={3}
          placeholder={t("dashboard.dashboardLlm.extraContextPlaceholder")}
        />

        <div className="koma-aio-llm-toggles">
          <AioChecklistOption
            noir={noir}
            checked={llmTranslationNotesEnabled}
            label={t("dashboard.aio.translation.notesToggle")}
            onChange={(checked) =>
              setLlmSettings((prev) =>
                clampLlmRequestSettings({
                  ...prev,
                  translation_notes_enabled: checked,
                }),
              )
            }
          />
          <AioChecklistOption
            noir={noir}
            checked={llmNeighborContextEnabled}
            label={t("dashboard.aio.translation.neighborContextToggle")}
            onChange={(checked) =>
              setLlmSettings((prev) =>
                clampLlmRequestSettings({
                  ...prev,
                  neighbor_image_context_enabled: checked,
                }),
              )
            }
          />
          <AioChecklistOption
            noir={noir}
            checked={llmTranslationMemoryEnabled}
            label={t("dashboard.aio.translation.memoryToggle")}
            onChange={(checked) =>
              setLlmSettings((prev) =>
                clampLlmRequestSettings({
                  ...prev,
                  translation_memory_enabled: checked,
                }),
              )
            }
          />
          <AioChecklistOption
            noir={noir}
            checked={llmAdultContentFidelity}
            label={t('dashboard.aio.translation.adultContentFidelityToggle')}
            onChange={(checked) =>
              setLlmSettings((prev) =>
                clampLlmRequestSettings({
                  ...prev,
                  adult_content_fidelity: checked,
                }),
              )
            }
          />
          <TmHitCountBadge noir={noir} />
          <AioChecklistOption
            noir={noir}
            checked={llmImageInputEnabled}
            label={t("dashboard.aio.translation.multimodalToggle")}
            onChange={(checked) =>
              setLlmSettings((prev) =>
                clampLlmRequestSettings({
                  ...prev,
                  image_input_enabled: checked,
                }),
              )
            }
          />
        </div>

        <p className="koma-aio-hint">
          {t("dashboard.aio.translation.memory")}
        </p>
        <p className="koma-aio-hint">
          {t("dashboard.aio.translation.adultContentFidelityHint")}
        </p>

        <div className="koma-aio-llm-fallbacks">
          <label className="koma-field__label" htmlFor="aian-translation-fallback-add">
            Backup translation models (tried in order)
          </label>
          <select
            id="aian-translation-fallback-add"
            className={
              noir
                ? "panel-cut-sm w-full border border-paper/12 bg-ink px-2.5 py-2 font-mono text-[11px] text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-crimson"
                : "koma-select"
            }
            value=""
            disabled={llmTranslationFallbackChain.length >= 4}
            onChange={(event) => {
              const modelKey = event.target.value;
              if (!modelKey || llmTranslationFallbackChain.includes(modelKey)) return;
              setLlmSettings((prev) =>
                clampLlmRequestSettings({
                  ...prev,
                  translation_fallback_chain: [
                    ...prev.translation_fallback_chain,
                    modelKey,
                  ],
                }),
              );
            }}
          >
            <option value="">
              {llmTranslationFallbackChain.length >= 4
                ? 'Maximum of 4 backup models reached'
                : 'Add a backup model…'}
            </option>
            {fallbackOptions
              .filter((option) =>
                option.implemented &&
                option.available &&
                option.key !== selectedModelKey &&
                !option.key.startsWith('custom:') &&
                !llmTranslationFallbackChain.includes(option.key),
              )
              .map((option) => (
                <option key={option.key} value={option.key}>
                  {option.name} · {option.device}
                </option>
              ))}
          </select>
          {llmTranslationFallbackChain.length > 0 ? (
            <ol className="koma-aio-llm-fallback-list">
              {llmTranslationFallbackChain.map((modelKey, index) => {
                const option = fallbackOptions.find((item) => item.key === modelKey);
                return (
                  <li key={modelKey}>
                    <span>{index + 1}. {option?.name ?? modelKey}</span>
                    <div className="koma-aio-llm-fallback-actions">
                      <button
                        type="button"
                        disabled={index === 0}
                        aria-label={`Move ${option?.name ?? modelKey} up`}
                        onClick={() => setLlmSettings((prev) => {
                          const next = [...prev.translation_fallback_chain];
                          [next[index - 1], next[index]] = [next[index], next[index - 1]];
                          return clampLlmRequestSettings({ ...prev, translation_fallback_chain: next });
                        })}
                      >↑</button>
                      <button
                        type="button"
                        disabled={index === llmTranslationFallbackChain.length - 1}
                        aria-label={`Move ${option?.name ?? modelKey} down`}
                        onClick={() => setLlmSettings((prev) => {
                          const next = [...prev.translation_fallback_chain];
                          [next[index + 1], next[index]] = [next[index], next[index + 1]];
                          return clampLlmRequestSettings({ ...prev, translation_fallback_chain: next });
                        })}
                      >↓</button>
                      <button
                        type="button"
                        aria-label={`Remove ${option?.name ?? modelKey} fallback`}
                        onClick={() => setLlmSettings((prev) =>
                          clampLlmRequestSettings({
                            ...prev,
                            translation_fallback_chain: prev.translation_fallback_chain.filter((item) => item !== modelKey),
                          }),
                        )}
                      >×</button>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="koma-aio-hint">
              No backup models configured. AiAN will use only the selected translation model.
            </p>
          )}
          <p className="koma-aio-hint">
            Backups run only after retryable provider failures. Invalid credentials and unsupported model settings are reported instead of silently switching models.
          </p>
        </div>

        <div className="koma-aio-llm-fallbacks">
          <label className="koma-field__label" htmlFor="aian-ocr-fallback-add">
            Backup cloud OCR providers (tried in order)
          </label>
          <select
            id="aian-ocr-fallback-add"
            className={
              noir
                ? "panel-cut-sm w-full border border-paper/12 bg-ink px-2.5 py-2 font-mono text-[11px] text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-crimson"
                : "koma-select"
            }
            value=""
            disabled={llmOcrFallbackChain.length >= 4}
            onChange={(event) => {
              const modelKey = event.target.value;
              if (!modelKey || llmOcrFallbackChain.includes(modelKey)) return;
              setLlmSettings((prev) =>
                clampLlmRequestSettings({
                  ...prev,
                  ocr_fallback_chain: [...prev.ocr_fallback_chain, modelKey],
                }),
              );
            }}
          >
            <option value="">
              {llmOcrFallbackChain.length >= 4
                ? 'Maximum of 4 OCR backups reached'
                : 'Add a cloud OCR backup…'}
            </option>
            {ocrFallbackOptions
              .filter((option) =>
                option.device === 'cloud' &&
                option.implemented &&
                option.available &&
                option.key !== selectedOcrModelKey &&
                !option.key.startsWith('custom_ocr:') &&
                !llmOcrFallbackChain.includes(option.key),
              )
              .map((option) => (
                <option key={option.key} value={option.key}>
                  {option.name}
                </option>
              ))}
          </select>
          {llmOcrFallbackChain.length > 0 ? (
            <ol className="koma-aio-llm-fallback-list">
              {llmOcrFallbackChain.map((modelKey, index) => {
                const option = ocrFallbackOptions.find((item) => item.key === modelKey);
                return (
                  <li key={modelKey}>
                    <span>{index + 1}. {option?.name ?? modelKey}</span>
                    <div className="koma-aio-llm-fallback-actions">
                      <button
                        type="button"
                        disabled={index === 0}
                        aria-label={`Move ${option?.name ?? modelKey} OCR backup up`}
                        onClick={() => setLlmSettings((prev) => {
                          const next = [...prev.ocr_fallback_chain];
                          [next[index - 1], next[index]] = [next[index], next[index - 1]];
                          return clampLlmRequestSettings({ ...prev, ocr_fallback_chain: next });
                        })}
                      >↑</button>
                      <button
                        type="button"
                        disabled={index === llmOcrFallbackChain.length - 1}
                        aria-label={`Move ${option?.name ?? modelKey} OCR backup down`}
                        onClick={() => setLlmSettings((prev) => {
                          const next = [...prev.ocr_fallback_chain];
                          [next[index + 1], next[index]] = [next[index], next[index + 1]];
                          return clampLlmRequestSettings({ ...prev, ocr_fallback_chain: next });
                        })}
                      >↓</button>
                      <button
                        type="button"
                        aria-label={`Remove ${option?.name ?? modelKey} OCR backup`}
                        onClick={() => setLlmSettings((prev) =>
                          clampLlmRequestSettings({
                            ...prev,
                            ocr_fallback_chain: prev.ocr_fallback_chain.filter((item) => item !== modelKey),
                          }),
                        )}
                      >×</button>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="koma-aio-hint">
              No cloud OCR backups configured. AiAN will use only the selected OCR provider.
            </p>
          )}
          <p className="koma-aio-hint">
            OCR backups apply when a cloud OCR provider fails for a retryable transport or quota error. Local OCR selection is unchanged.
          </p>
        </div>

        <div className="koma-aio-llm-sliders">
          <KlSlider
            label={t("dashboard.dashboardLlm.temperature")}
            value={llmTemperature}
            min={0}
            max={2}
            step={0.05}
            onChange={(v) =>
              setLlmSettings((prev) =>
                clampLlmRequestSettings({
                  ...prev,
                  temperature: v,
                }),
              )
            }
            resetVal={0.2}
          />
          <KlSlider
            label={t("dashboard.dashboardLlm.topP")}
            value={llmTopP}
            min={0}
            max={1}
            step={0.01}
            onChange={(v) =>
              setLlmSettings((prev) =>
                clampLlmRequestSettings({
                  ...prev,
                  top_p: v,
                }),
              )
            }
            resetVal={0.95}
          />
          <KlSlider
            label={t("dashboard.dashboardLlm.maxTokens")}
            value={llmMaxTokens}
            min={128}
            max={8192}
            step={64}
            onChange={(v) =>
              setLlmSettings((prev) =>
                clampLlmRequestSettings({
                  ...prev,
                  max_tokens: v,
                }),
              )
            }
            resetVal={4096}
          />
        </div>

        <AioGlossaryEditor
          noir={noir}
          glossary={llmGlossary}
          onChange={(next) =>
            setLlmSettings((prev) =>
              clampLlmRequestSettings({ ...prev, glossary: next }),
            )
          }
        />

        <WorkGlossaryEditor noir={noir} />

        <p className="koma-aio-hint">
          {t("dashboard.aio.translation.activeConfigFor", {
            value: supportSummary,
          })}
        </p>
      </div>
    </div>
  );
});
