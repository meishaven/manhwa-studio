import { TranslationModelManagerModal } from '../ModelManagerModal/TranslationModelManagerModal';
import { DetectTextModelManagerModal } from '../ModelManagerModal/DetectTextModelManagerModal';
import { RecognizeTextModelManagerModal } from '../ModelManagerModal/RecognizeTextModelManagerModal';
import { SegmentTextModelManagerModal } from '../ModelManagerModal/SegmentTextModelManagerModal';
import { CleanImageModelManagerModal } from '../ModelManagerModal/CleanImageModelManagerModal';
import { EnhanceImageModelManagerModal } from '../ModelManagerModal/EnhanceImageModelManagerModal';
import { useCallback, useMemo, useRef } from 'react';
import { useI18n } from '../../i18n';
import { buildUrl } from '../../config/api';
import { fetchWithTimeoutAndRetry } from '../../utils/http';
import { materializePageForProcessing, releasePage } from '../../utils/page-source';
import { useImageCollectionStore } from '../../pages/dashboard/stores/image-collection-store';
import { useLlmProvidersStore } from '../../pages/dashboard/stores/llm-providers-store';
import { getAioStageLabels } from '../../constants/dashboard.constants';
import {
  useModelManagerGatedState,
  useModelManagerStatusSnapshot,
} from '../../hooks/useModelManager';
import { summarizeInstalledModels } from '../../models/model-storage';
import { useAioPipelineStore } from '../../pages/dashboard/stores/aio-pipeline-store';
import { computeBatchProgress } from '../../models/model-install-reconciliation';

import type { AioStageKey, AioStageSelection } from '../../types/aioModelPresets';
import type { AioStageOption, AioStageOptionMap } from '../../models/aioStageCatalog';

interface DashboardModelManagersProps {
  activeModelManagerStage: AioStageKey;
  aioSrcLang: string;
  aioStageSelection: AioStageSelection;
  aioStageOptions: AioStageOptionMap;
  aioOcrStageOptions: readonly AioStageOption[];
  translationFreeProviderManagerSection: React.ReactNode;
  ocrFreeProviderManagerSection: React.ReactNode;
  translationCustomProfilesManagerSection: React.ReactNode;
  ocrCustomProfilesManagerSection: React.ReactNode;
  closeModelManagerForStage: () => void;
  setModelModalLanguageFilter: (language: string) => void;
  installTranslationModel: (modelId: string) => Promise<unknown> | void;
  updateTranslationModel: (modelId: string) => Promise<unknown> | void;
  uninstallTranslationModel: (modelId: string) => Promise<unknown> | void;
  retryTranslationModel: (modelId: string) => Promise<unknown> | void;
  cancelTranslationModel: (modelId: string) => Promise<unknown> | void;
  installAllTranslationModels: (modelIds?: string[]) => Promise<unknown> | void;
  cancelAllTranslationModels: () => Promise<unknown> | void;
  checkModelUpdatesNow: () => Promise<unknown> | void;
  setAioStageSelection: React.Dispatch<React.SetStateAction<AioStageSelection>>;
  selectAioRecognizeTextModel: (modelKey: string) => void;
  setStatusMessage: (message: string) => void;
  enhanceModelManagerOpen: boolean;
  setEnhanceModelManagerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  enhanceModelId: string;
  setEnhanceModelId: React.Dispatch<React.SetStateAction<string>>;
  importOnnxModelFromStorage: (model: any) => Promise<unknown>;
  refreshModelState: () => Promise<unknown>;
}

const useModelManagerSummaries = (enhanceModelManagerOpen: boolean) => {
  // Status snapshot drives the summaries and the closed-modal render; the
  // gated subscription goes live (progress ticks) only while a modal is open.
  const snapshotState = useModelManagerStatusSnapshot();
  const modelManagerState = useModelManagerGatedState(
    snapshotState.modalOpen || enhanceModelManagerOpen,
  );
  const modelSummary = useMemo(
    () => summarizeInstalledModels(snapshotState.entries),
    [snapshotState.entries],
  );
  const batchProgress = useMemo(
    () => computeBatchProgress(modelManagerState.batch, modelManagerState.entries),
    [modelManagerState.batch, modelManagerState.entries],
  );
  return { modelManagerState, modelSummary, batchProgress };
};

export default function DashboardModelManagers({
  activeModelManagerStage,
  aioSrcLang,
  aioStageSelection,
  aioStageOptions,
  aioOcrStageOptions,
  translationFreeProviderManagerSection,
  ocrFreeProviderManagerSection,
  translationCustomProfilesManagerSection,
  ocrCustomProfilesManagerSection,
  closeModelManagerForStage,
  setModelModalLanguageFilter,
  installTranslationModel,
  updateTranslationModel,
  uninstallTranslationModel,
  retryTranslationModel,
  cancelTranslationModel,
  installAllTranslationModels,
  cancelAllTranslationModels,
  checkModelUpdatesNow,
  setAioStageSelection,
  selectAioRecognizeTextModel,
  setStatusMessage,
  enhanceModelManagerOpen,
  setEnhanceModelManagerOpen,
  enhanceModelId,
  setEnhanceModelId,
  importOnnxModelFromStorage,
  refreshModelState,
}: DashboardModelManagersProps) {
  const { t } = useI18n();
  const { modelManagerState, modelSummary, batchProgress } =
    useModelManagerSummaries(enhanceModelManagerOpen);
  const aioTgtLang = useAioPipelineStore((s) => s.aioTgtLang);
  const aioDeviceInfo = useAioPipelineStore((s) => s.aioDeviceInfo);
  const aioStageLabels = useMemo(() => getAioStageLabels(t), [t]);

  const testModel = useCallback(
    async (modelKey: string): Promise<{ ok: boolean; message: string }> => {
      const startedAt = Date.now();
      const stage = activeModelManagerStage;
      const errorMessage = async (response: Response): Promise<string> => {
        const payload: unknown = await response.json().catch(() => null);
        if (
          typeof payload === 'object' &&
          payload !== null &&
          'detail' in payload
        ) {
          const detail = payload.detail;
          if (typeof detail === 'string') return detail;
          if (detail && typeof detail === 'object') {
            const record = detail as Record<string, unknown>;
            if (typeof record.error === 'string') return record.error;
            if (typeof record.message === 'string') return record.message;
          }
        }
        return `HTTP ${response.status} ${response.statusText}`.trim();
      };

      try {
        if (stage === 'getTranslations') {
          const samples: Record<string, string> = {
            ko: '안녕하세요. 잘 지냈어요? 진단 번호 {nonce}입니다.',
            ja: 'こんにちは。元気でしたか？診断番号は {nonce} です。',
            zh: '你好，最近怎么样？诊断编号是 {nonce}。',
            'zh-cn': '你好，最近怎么样？诊断编号是 {nonce}。',
            en: 'Hello. How have you been? Diagnostic reference {nonce}.',
          };
          const sampleTemplate = samples[aioSrcLang.toLowerCase()];
          if (!sampleTemplate) {
            return {
              ok: false,
              message: `No built-in diagnostic sample is available for ${aioSrcLang.toUpperCase()} yet.`,
            };
          }
          const sample = sampleTemplate.replace('{nonce}', String(Date.now()));
          const form = new FormData();
          form.append('model_key', modelKey);
          form.append('source_language', aioSrcLang);
          form.append('target_language', aioTgtLang);
          form.append(
            'regions',
            JSON.stringify([{ id: `aian-model-diagnostic-${Date.now()}`, text: sample, source: 'manual' }]),
          );
          // Skip translation-memory hits so this probe exercises the selected engine.
          const diagnosticSettings = {
            ...useLlmProvidersStore.getState().llmSettings,
            translation_memory_enabled: false,
            translation_fallback_chain: [],
            ocr_fallback_chain: [],
          };
          form.append('llm_settings', JSON.stringify(diagnosticSettings));
          const response = await fetchWithTimeoutAndRetry(
            buildUrl('localUrl', '/translate'),
            { method: 'POST', body: form },
            { timeoutMs: 120_000, retryCount: 0 },
          );
          if (!response.ok) {
            return { ok: false, message: await errorMessage(response) };
          }
          const payload: unknown = await response.json();
          const regions =
            typeof payload === 'object' &&
            payload !== null &&
            'regions' in payload &&
            Array.isArray(payload.regions)
              ? payload.regions
              : [];
          const translated =
            regions.length > 0 &&
            typeof regions[0] === 'object' &&
            regions[0] !== null &&
            'translated_text' in regions[0] &&
            typeof regions[0].translated_text === 'string'
              ? regions[0].translated_text.trim()
              : '';
          if (!translated) {
            return { ok: false, message: 'The model returned no translated text.' };
          }
          const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
          return {
            ok: true,
            message: `Translation test passed · ${elapsed}s · “${translated.slice(0, 100)}”`,
          };
        }

        if (stage === 'recognizeText') {
          const pageState = useImageCollectionStore.getState();
          const activeImage = pageState.images.find((image) => image.id === pageState.activeId);
          if (!activeImage) {
            return { ok: false, message: 'Open a page first to test an OCR model.' };
          }
          const materialized = await materializePageForProcessing(activeImage);
          try {
            const form = new FormData();
            form.append('file', materialized.file);
            form.append('model_key', modelKey);
            form.append('language', aioSrcLang);
            // No regions are supplied: the backend runs its normal detector,
            // then passes those crops through the exact OCR model under test.
            form.append('use_gpu', String(aioDeviceInfo?.has_gpu === true));
            const response = await fetchWithTimeoutAndRetry(
              buildUrl('localUrl', '/ocr'),
              { method: 'POST', body: form },
              { timeoutMs: 480_000, retryCount: 0 },
            );
            if (!response.ok) {
              return { ok: false, message: await errorMessage(response) };
            }
            const payload: unknown = await response.json();
            const regions =
              typeof payload === 'object' &&
              payload !== null &&
              'regions' in payload &&
              Array.isArray(payload.regions)
                ? payload.regions
                : [];
            const recognized = regions
              .filter(
                (region): region is Record<string, unknown> =>
                  typeof region === 'object' && region !== null,
              )
              .map((region) => region.text)
              .filter((value): value is string => typeof value === 'string' && value.trim().length > 0);
            const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
            const preview = recognized.slice(0, 3).join(' / ').slice(0, 110);
            const device =
              typeof payload === 'object' && payload !== null && 'device' in payload &&
              typeof payload.device === 'string' ? payload.device : 'unknown device';
            return {
              ok: recognized.length > 0,
              message: recognized.length > 0
                ? `OCR test passed · ${recognized.length} regions · ${device} · ${elapsed}s · “${preview}”`
                : `OCR diagnostic failed · runtime responded on ${device} in ${elapsed}s, but no text was recognized on the active page. Check detection, crop selection, source language and model compatibility.`,
            };
          } finally {
            releasePage(activeImage);
          }
        }

        return { ok: false, message: 'Diagnostics are not available for this stage yet.' };
      } catch (error) {
        return {
          ok: false,
          message: error instanceof Error ? error.message : 'Model diagnostic failed unexpectedly.',
        };
      }
    },
    [activeModelManagerStage, aioSrcLang, aioTgtLang],
  );

  const openedOnceRef = useRef({
    getTranslations: false,
    detectText: false,
    recognizeText: false,
    segmentText: false,
    cleanImage: false,
    enhance: false,
  });
  if (modelManagerState.modalOpen) {
    openedOnceRef.current[activeModelManagerStage] = true;
  }
  if (enhanceModelManagerOpen) {
    openedOnceRef.current.enhance = true;
  }
  const openedOnce = openedOnceRef.current;

  // Resolve the catalog option for a (stage, modelKey) pair so the status
  // message shows the human-readable model name (e.g. "GLM-OCR ONNX") instead
  // of the technical id (e.g. "glm_ocr_onnx").
  const getAioStageOption = useCallback(
    (stage: AioStageKey, modelKey: string): AioStageOption | null => {
      if (stage === 'recognizeText') {
        return (
          aioOcrStageOptions.find((option) => option.key === modelKey) ??
          aioStageOptions.recognizeText.find((option) => option.key === modelKey) ??
          null
        );
      }
      return aioStageOptions[stage].find((option) => option.key === modelKey) ?? null;
    },
    [aioOcrStageOptions, aioStageOptions],
  );
  const modelLabelFor = useCallback(
    (stage: AioStageKey, modelKey: string): string => {
      return getAioStageOption(stage, modelKey)?.name ?? modelKey;
    },
    [getAioStageOption],
  );

  // Stable modal handlers: memoized cards must see identical callback props
  // across download-progress re-renders to bail out.
  const handleInstallModel = useCallback(
    async (modelId: string) => { await installTranslationModel(modelId); },
    [installTranslationModel],
  );
  const handleUpdateModel = useCallback(
    async (modelId: string) => { await updateTranslationModel(modelId); },
    [updateTranslationModel],
  );
  const handleUninstallModel = useCallback(
    async (modelId: string) => { await uninstallTranslationModel(modelId); },
    [uninstallTranslationModel],
  );
  const handleRetryModel = useCallback(
    async (modelId: string) => { await retryTranslationModel(modelId); },
    [retryTranslationModel],
  );
  const handleCancelModel = useCallback(
    async (modelId: string) => { await cancelTranslationModel(modelId); },
    [cancelTranslationModel],
  );
  const handleInstallAll = useCallback(
    async (modelIds?: string[]) => { await installAllTranslationModels(modelIds); },
    [installAllTranslationModels],
  );
  const handleCancelAll = useCallback(
    async () => { await cancelAllTranslationModels(); },
    [cancelAllTranslationModels],
  );
  const handleCheckUpdatesNow = useCallback(
    async () => { await checkModelUpdatesNow(); },
    [checkModelUpdatesNow],
  );
  // One stable applier for all five stages: recognizeText keeps its dedicated
  // selector (it resolves OCR variants), the others write the selection store.
  const applyStageSelection = useCallback(
    (stage: AioStageKey, modelKey: string) => {
      if (stage === 'recognizeText') {
        selectAioRecognizeTextModel(modelKey);
        return;
      }
      setAioStageSelection((prev) => ({ ...prev, [stage]: modelKey }));
    },
    [selectAioRecognizeTextModel, setAioStageSelection],
  );
  const useStageModelSelectHandler = (
    stage: AioStageKey,
  ): ((modelKey: string) => void) =>
    useCallback(
      (modelKey) => {
        applyStageSelection(stage, modelKey);
        setStatusMessage(
          t('dashboard.status.modelSelected', {
            stage: aioStageLabels[stage],
            model: modelLabelFor(stage, modelKey),
          }),
        );
      },
      [applyStageSelection, stage, setStatusMessage, t, aioStageLabels, modelLabelFor],
    );
  const handleSelectTranslationModel = useStageModelSelectHandler('getTranslations');
  const handleSelectDetectModel = useStageModelSelectHandler('detectText');
  const handleSelectRecognizeModel = useStageModelSelectHandler('recognizeText');
  const handleSelectSegmentModel = useStageModelSelectHandler('segmentText');
  const handleSelectCleanModel = useStageModelSelectHandler('cleanImage');
  const handleEnhanceClose = useCallback(
    () => { setEnhanceModelManagerOpen(false); },
    [setEnhanceModelManagerOpen],
  );
  const handleEnhanceSelect = useCallback(
    (modelId: string) => {
      setEnhanceModelId(modelId);
      setEnhanceModelManagerOpen(false);
    },
    [setEnhanceModelId, setEnhanceModelManagerOpen],
  );
  const handleEnhanceImport = useCallback(
    async (model: Parameters<typeof importOnnxModelFromStorage>[0]) => {
      await importOnnxModelFromStorage(model);
      await refreshModelState();
    },
    [importOnnxModelFromStorage, refreshModelState],
  );
  return (
    <>
      {openedOnce.getTranslations && (
        <TranslationModelManagerModal
          open={modelManagerState.modalOpen && activeModelManagerStage === 'getTranslations'}
          entries={modelManagerState.entries}
          freeProviderSection={translationFreeProviderManagerSection}
          customProfilesSection={translationCustomProfilesManagerSection}
          diskSpace={modelManagerState.diskSpace}
          installedCount={modelSummary.installedCount}
          totalCount={modelSummary.totalCount}
          updatesCount={modelSummary.updateCount}
          installedSizeBytes={modelManagerState.installedSizeBytes}
          checkingRemoteUpdates={modelManagerState.checkingRemoteUpdates}
          lastRemoteCheckAt={modelManagerState.lastRemoteCheckAt}
          defaultLanguageFilter={modelManagerState.modalLanguageFilter || aioSrcLang}
          defaultTargetLanguage={aioTgtLang}
          focusedModelId={modelManagerState.focusedModelId}
          selectedModelId={aioStageSelection.getTranslations}
          batch={batchProgress}
          onClose={closeModelManagerForStage}
          onSetLanguageFilter={setModelModalLanguageFilter}
          onInstallModel={handleInstallModel}
          onUpdateModel={handleUpdateModel}
          onUninstallModel={handleUninstallModel}
          onRetryModel={handleRetryModel}
          onCancelModel={handleCancelModel}
          onTestModel={testModel}
          onSelectModel={handleSelectTranslationModel}
          onInstallAll={handleInstallAll}
          onCancelAll={handleCancelAll}
          onCheckUpdatesNow={handleCheckUpdatesNow}
        />
      )}

      {openedOnce.detectText && (
        <DetectTextModelManagerModal
          open={modelManagerState.modalOpen && activeModelManagerStage === 'detectText'}
          entries={modelManagerState.entries}
          diskSpace={modelManagerState.diskSpace}
          installedCount={modelSummary.installedCount}
          totalCount={modelSummary.totalCount}
          updatesCount={modelSummary.updateCount}
          installedSizeBytes={modelManagerState.installedSizeBytes}
          checkingRemoteUpdates={modelManagerState.checkingRemoteUpdates}
          lastRemoteCheckAt={modelManagerState.lastRemoteCheckAt}
          defaultLanguageFilter={modelManagerState.modalLanguageFilter || aioSrcLang}
          focusedModelId={modelManagerState.focusedModelId}
          selectedModelId={aioStageSelection.detectText}
          batch={batchProgress}
          onClose={closeModelManagerForStage}
          onSetLanguageFilter={setModelModalLanguageFilter}
          onInstallModel={handleInstallModel}
          onUpdateModel={handleUpdateModel}
          onUninstallModel={handleUninstallModel}
          onRetryModel={handleRetryModel}
          onCancelModel={handleCancelModel}
          onSelectModel={handleSelectDetectModel}
          onInstallAll={handleInstallAll}
          onCancelAll={handleCancelAll}
          onCheckUpdatesNow={handleCheckUpdatesNow}
        />
      )}

      {openedOnce.recognizeText && (
        <RecognizeTextModelManagerModal
          open={modelManagerState.modalOpen && activeModelManagerStage === 'recognizeText'}
          entries={modelManagerState.entries}
          freeProviderSection={ocrFreeProviderManagerSection}
          customProfilesSection={ocrCustomProfilesManagerSection}
          diskSpace={modelManagerState.diskSpace}
          installedCount={modelSummary.installedCount}
          totalCount={modelSummary.totalCount}
          updatesCount={modelSummary.updateCount}
          installedSizeBytes={modelManagerState.installedSizeBytes}
          checkingRemoteUpdates={modelManagerState.checkingRemoteUpdates}
          lastRemoteCheckAt={modelManagerState.lastRemoteCheckAt}
          defaultLanguageFilter={modelManagerState.modalLanguageFilter || aioSrcLang}
          focusedModelId={modelManagerState.focusedModelId}
          selectedModelId={aioStageSelection.recognizeText}
          batch={batchProgress}
          onClose={closeModelManagerForStage}
          onSetLanguageFilter={setModelModalLanguageFilter}
          onInstallModel={handleInstallModel}
          onUpdateModel={handleUpdateModel}
          onUninstallModel={handleUninstallModel}
          onRetryModel={handleRetryModel}
          onCancelModel={handleCancelModel}
          onTestModel={testModel}
          onSelectModel={handleSelectRecognizeModel}
          onInstallAll={handleInstallAll}
          onCancelAll={handleCancelAll}
          onCheckUpdatesNow={handleCheckUpdatesNow}
        />
      )}

      {openedOnce.segmentText && (
        <SegmentTextModelManagerModal
          open={modelManagerState.modalOpen && activeModelManagerStage === 'segmentText'}
          entries={modelManagerState.entries}
          diskSpace={modelManagerState.diskSpace}
          installedCount={modelSummary.installedCount}
          totalCount={modelSummary.totalCount}
          updatesCount={modelSummary.updateCount}
          installedSizeBytes={modelManagerState.installedSizeBytes}
          checkingRemoteUpdates={modelManagerState.checkingRemoteUpdates}
          lastRemoteCheckAt={modelManagerState.lastRemoteCheckAt}
          defaultLanguageFilter={modelManagerState.modalLanguageFilter || aioSrcLang}
          focusedModelId={modelManagerState.focusedModelId}
          selectedModelId={aioStageSelection.segmentText}
          batch={batchProgress}
          onClose={closeModelManagerForStage}
          onSetLanguageFilter={setModelModalLanguageFilter}
          onInstallModel={handleInstallModel}
          onUpdateModel={handleUpdateModel}
          onUninstallModel={handleUninstallModel}
          onRetryModel={handleRetryModel}
          onCancelModel={handleCancelModel}
          onSelectModel={handleSelectSegmentModel}
          onInstallAll={handleInstallAll}
          onCancelAll={handleCancelAll}
          onCheckUpdatesNow={handleCheckUpdatesNow}
        />
      )}

      {openedOnce.cleanImage && (
        <CleanImageModelManagerModal
          open={modelManagerState.modalOpen && activeModelManagerStage === 'cleanImage'}
          entries={modelManagerState.entries}
          diskSpace={modelManagerState.diskSpace}
          installedCount={modelSummary.installedCount}
          totalCount={modelSummary.totalCount}
          updatesCount={modelSummary.updateCount}
          installedSizeBytes={modelManagerState.installedSizeBytes}
          checkingRemoteUpdates={modelManagerState.checkingRemoteUpdates}
          lastRemoteCheckAt={modelManagerState.lastRemoteCheckAt}
          defaultLanguageFilter={modelManagerState.modalLanguageFilter || aioSrcLang}
          focusedModelId={modelManagerState.focusedModelId}
          selectedModelId={aioStageSelection.cleanImage}
          batch={batchProgress}
          onClose={closeModelManagerForStage}
          onSetLanguageFilter={setModelModalLanguageFilter}
          onInstallModel={handleInstallModel}
          onUpdateModel={handleUpdateModel}
          onUninstallModel={handleUninstallModel}
          onRetryModel={handleRetryModel}
          onCancelModel={handleCancelModel}
          onSelectModel={handleSelectCleanModel}
          onInstallAll={handleInstallAll}
          onCancelAll={handleCancelAll}
          onCheckUpdatesNow={handleCheckUpdatesNow}
        />
      )}

      {openedOnce.enhance && (
        <EnhanceImageModelManagerModal
          open={enhanceModelManagerOpen}
          diskSpace={modelManagerState.diskSpace}
          entries={modelManagerState.entries}
          selectedModelId={enhanceModelId}
          onClose={handleEnhanceClose}
          onSelectModel={handleEnhanceSelect}
          onInstallModel={handleInstallModel}
          onUpdateModel={handleUpdateModel}
          onUninstallModel={handleUninstallModel}
          onRetryModel={handleRetryModel}
          onCancelModel={handleCancelModel}
          onImportModel={handleEnhanceImport}
        />
      )}
    </>
  );
}
