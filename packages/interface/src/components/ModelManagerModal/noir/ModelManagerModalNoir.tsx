import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import { Layers, X, CheckCircle2, AlertTriangle, Sparkles, Plus, Cpu, MemoryStick, Monitor, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';
import { useI18n } from '../../../i18n';
import { useMiniBackendRuntimeStatus } from '../../../hooks/useMiniBackendRuntimeStatus';
import { isMiniBackendRuntimeServing, isMiniBackendRuntimeStarting } from '../../../utils/miniBackendRuntime';

import {
  computeRequiredBytesWithSlack,
  estimateModelRequiredDiskBytes,
  formatBytes,
} from '../../../models/model-storage';
import {
  listRegistryLanguages,
  modelStageLabel,
} from '../../../models/translation-models-registry';
import type {
  AioLocalModelStage,
  DiskSpaceInfo,
  ModelFilterState,
  ModelInstallState,
} from '../../../models/types';
import { DiskSpaceIndicator } from '../DiskSpaceIndicator';
import { InstallAllConfirmation } from '../InstallAllConfirmation';
import { ModelCard } from '../ModelCard';
import { ModelFilters } from '../ModelFilters';
import { ALL_AIO_LOCAL_STAGES, buildMultiStageInstallSummary } from '../recommendedInstall';
import { assessModelHardwareFit } from '../../../models/model-hardware-fit';
import { useModelHardwareProfile } from '../useModelHardwareProfile';
import { useModelFavorites } from '../../../models/useModelFavorites';

export interface ModelManagerModalProps {
  open: boolean;
  entries: Record<string, ModelInstallState>;
  diskSpace: DiskSpaceInfo | null;
  installedCount: number;
  totalCount: number;
  updatesCount: number;
  installedSizeBytes: number;
  checkingRemoteUpdates: boolean;
  lastRemoteCheckAt: number | null;
  defaultLanguageFilter: string;
  defaultTargetLanguage?: string;
  focusedModelId: string | null;
  selectedModelId: string;
  selectionStage: AioLocalModelStage;
  selectionStageLabel?: string;
  localStageFilter?: AioLocalModelStage | null;
  enableCloudCatalog?: boolean;
  initialSourceFilter?: ModelFilterState['source'];
  hideSourceToggle?: boolean;
  hideLanguageFilter?: boolean;
  hideStatusFilter?: boolean;
  hideFooter?: boolean;
  hideHeaderMeta?: boolean;
  freeProviderSection?: ReactNode;
  customProfilesSection?: ReactNode;
  batch: {
    active: boolean;
    total: number;
    completed: number;
    cancelled: boolean;
  };
  onClose: () => void;
  onSetLanguageFilter: (language: string) => void;
  onInstallModel: (modelId: string) => Promise<void>;
  onUpdateModel: (modelId: string) => Promise<void>;
  onUninstallModel: (modelId: string) => Promise<void>;
  onRetryModel: (modelId: string) => Promise<void>;
  onCancelModel: (modelId: string) => Promise<void>;
  onTestModel?: (modelId: string) => Promise<{ ok: boolean; message: string }>;
  onSelectModel: (modelKey: string) => void;
  onInstallAll: (modelIds?: string[]) => Promise<unknown>;
  onCancelAll: () => Promise<void>;
  onCheckUpdatesNow: () => Promise<void>;
}

const EASE = [0.22, 1, 0.36, 1] as const;

const statusMatchesFilter = (
  entry: ModelInstallState,
  status: ModelFilterState['status'],
) => {
  if (status === 'all') return true;
  if (status === 'installed')
    return entry.status === 'installed' || entry.status === 'update_available';
  if (status === 'update_available') return entry.status === 'update_available';
  return (
    entry.status === 'not_installed' ||
    entry.status === 'failed' ||
    entry.status === 'incomplete'
  );
};

const languageMatchesFilter = (entry: ModelInstallState, lang: string) => {
  if (lang === 'all') return true;
  return (
    entry.model.sourceLanguages.includes('*') ||
    entry.model.sourceLanguages
      .map((l) => l.toLowerCase())
      .includes(lang.toLowerCase())
  );
};

const CatalogHeader = ({ index, title, desc, children }: {
  index: string; title: ReactNode; desc: string; children?: ReactNode;
}) => (
  <header className="relative mb-4 flex items-end justify-between gap-3">
    <span aria-hidden className="text-outline pointer-events-none absolute -top-3 right-0 select-none font-display text-5xl font-black leading-none">
      {index}
    </span>
    <div>
      <h3 className="font-display text-base font-black uppercase tracking-tight text-paper">{title}</h3>
      <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-paper/40">{desc}</p>
    </div>
    {children && <div className="relative z-10">{children}</div>}
  </header>
);

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
};

export const ModelManagerModalNoir = ({
  open,
  entries,
  diskSpace,
  installedCount,
  totalCount,
  updatesCount,
  installedSizeBytes,
  checkingRemoteUpdates,
  lastRemoteCheckAt,
  defaultLanguageFilter,
  defaultTargetLanguage,
  focusedModelId,
  selectedModelId,
  selectionStage,
  selectionStageLabel,
  localStageFilter = null,
  enableCloudCatalog = true,
  initialSourceFilter,
  hideSourceToggle = false,
  hideLanguageFilter = false,
  hideStatusFilter = false,
  hideFooter = false,
  hideHeaderMeta = false,
  freeProviderSection,
  customProfilesSection,
  batch,
  onClose,
  onSetLanguageFilter,
  onInstallModel,
  onUpdateModel,
  onUninstallModel,
  onRetryModel,
  onCancelModel,
  onTestModel,
  onSelectModel,
  onInstallAll,
  onCancelAll,
  onCheckUpdatesNow,
}: ModelManagerModalProps) => {
  const { t } = useI18n();
  const { isFavorite, toggleFavorite, favoriteModelIds } = useModelFavorites();
  const {
    deviceInfo,
    loading: hardwareLoading,
    failed: hardwareFailed,
    refresh: refreshHardware,
  } = useModelHardwareProfile(open);
  const [showConfirm, setShowConfirm] = useState(false);
  // Keep the catalogue focused on models by default; hardware details remain one click away.
  const [hardwarePanelExpanded, setHardwarePanelExpanded] = useState(false);
  const [sourceFilter, setSourceFilter] = useState<ModelFilterState['source']>(
    initialSourceFilter ?? 'local',
  );
  const [showRecommendedOnly, setShowRecommendedOnly] = useState(false);
  const [statusFilter, setStatusFilter] =
    useState<ModelFilterState['status']>('all');
  const [showCustom, setShowCustom] = useState(false);

  const languageFilter = defaultLanguageFilter || 'all';
  const effectiveSource = enableCloudCatalog ? sourceFilter : 'local';
  const languageOptions = useMemo(() => listRegistryLanguages(), []);
  const filters = useMemo(
    () => ({ source: effectiveSource, language: languageFilter, status: statusFilter }),
    [effectiveSource, languageFilter, statusFilter],
  );

  useEffect(() => {
    if (!enableCloudCatalog && sourceFilter !== 'local') setSourceFilter('local');
  }, [enableCloudCatalog, sourceFilter]);
  useEffect(() => {
    if (!open || !customProfilesSection) setShowCustom(false);
  }, [customProfilesSection, open]);

  const filteredLocal = useMemo(() => {
    if (effectiveSource === 'cloud') return [];
    return Object.values(entries).filter((e) => {
      if (localStageFilter && e.model.stage !== localStageFilter) return false;
      if (!statusMatchesFilter(e, statusFilter)) return false;
      if (!languageMatchesFilter(e, languageFilter)) return false;
      if (
        showRecommendedOnly &&
        assessModelHardwareFit(e.model, deviceInfo).status !== 'recommended'
      ) return false;
      return true;
    });
  }, [
    effectiveSource,
    entries,
    languageFilter,
    localStageFilter,
    statusFilter,
    deviceInfo,
    showRecommendedOnly,
  ]);

  const orderedLocal = useMemo(() => {
    const favoriteSet = new Set(favoriteModelIds);
    return [...filteredLocal].sort((left, right) =>
      Number(favoriteSet.has(right.model.id)) - Number(favoriteSet.has(left.model.id)),
    );
  }, [favoriteModelIds, filteredLocal]);

  const hasLocal = filteredLocal.length > 0;

  const hardwareFitCounts = useMemo(() => {
    const counts = { recommended: 0, caution: 0, avoid: 0 };
    if (!deviceInfo) return counts;

    Object.values(entries).forEach((entry) => {
      if (localStageFilter && entry.model.stage !== localStageFilter) return;
      if (!languageMatchesFilter(entry, languageFilter)) return;
      const fit = assessModelHardwareFit(entry.model, deviceInfo);
      if (fit.status === 'recommended') counts.recommended += 1;
      if (fit.status === 'caution') counts.caution += 1;
      if (fit.status === 'avoid') counts.avoid += 1;
    });
    return counts;
  }, [deviceInfo, entries, languageFilter, localStageFilter]);

  const multiStageSummary = useMemo(() => {
    const summary = buildMultiStageInstallSummary(
      entries,
      ALL_AIO_LOCAL_STAGES,
      languageFilter,
      defaultTargetLanguage,
      estimateModelRequiredDiskBytes,
    );
    if (!deviceInfo) return summary;

    // Keep the existing catalogue and language recommendations intact, but
    // omit clearly unsafe models from bulk installation on this PC.
    const eligibleModelIds = summary.eligibleModelIds.filter((id) => {
      const model = entries[id]?.model;
      return model && assessModelHardwareFit(model, deviceInfo).status !== 'avoid';
    });
    const totalBytes = eligibleModelIds.reduce((total, id) => {
      const model = entries[id]?.model;
      return total + (model ? estimateModelRequiredDiskBytes(model) : 0);
    }, 0);
    return { ...summary, eligibleModelIds, totalBytes, requiredBytes: totalBytes };
  }, [defaultTargetLanguage, deviceInfo, entries, languageFilter]);

  const eligibleStages = useMemo(
    () =>
      ALL_AIO_LOCAL_STAGES.filter((stage) =>
        multiStageSummary.eligibleModelIds.some(
          (id) => entries[id]?.model.stage === stage,
        ),
      ),
    [entries, multiStageSummary.eligibleModelIds],
  );

  const blockedReason = useMemo(() => {
    if (!multiStageSummary.eligibleModelIds.length)
      return t('modelManager.modal.noEligible');
    const requiredBytes = computeRequiredBytesWithSlack(multiStageSummary.requiredBytes);
    if (diskSpace && diskSpace.freeBytes < requiredBytes)
      return t('modelManager.modal.notEnoughSpace', { space: formatBytes(requiredBytes) });
    return null;
  }, [diskSpace, multiStageSummary, t]);

  const cardProps = {
    onInstall: onInstallModel,
    onUpdate: onUpdateModel,
    onUninstall: onUninstallModel,
    onRetry: onRetryModel,
    onCancel: onCancelModel,
    onTest: (selectionStage === 'translation' || selectionStage === 'recognizeText') ? onTestModel : undefined,
    onSelect: onSelectModel,
  };

  const runtimeState = useMiniBackendRuntimeStatus();
  const runtimeOffline =
    runtimeState !== null && !isMiniBackendRuntimeServing(runtimeState.status);
  const runtimeStarting =
    runtimeState !== null && isMiniBackendRuntimeStarting(runtimeState.status);

  const ghostBtn =
    'panel-cut-sm hard-hover border border-paper/20 px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-paper/70 hover:text-paper disabled:opacity-40 disabled:cursor-not-allowed';

  return (
    <AnimatePresence>
      {open && (
        <m.div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-ink/85 p-3 backdrop-blur-md sm:p-6"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onClose}
        >
          <m.div
            role="dialog" aria-modal="true" aria-labelledby="mm-title"
            className="glass panel-cut halftone relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden"
            initial={{ opacity: 0, y: 32, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.45, ease: EASE }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* ── Decorações ── */}
            <span aria-hidden className="absolute left-0 top-0 z-10 h-[3px] w-full bg-gradient-to-r from-crimson via-crimson/50 to-transparent" />
            <span aria-hidden className="v-text pointer-events-none absolute bottom-6 right-2 z-0 select-none font-display text-xl font-black tracking-widest text-paper/[0.06]">
              モデル管理 — KOMA
            </span>

            {/* ═══ HEADER ═══ */}
            <header className="relative flex items-start justify-between gap-4 px-5 pb-4 pt-5 sm:px-6">
              <div className="flex items-start gap-3.5">
                <m.span
                  aria-hidden
                  initial={{ rotate: -8, scale: 0.8, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 18, delay: 0.15 }}
                  className="panel-cut-sm flex h-11 w-11 items-center justify-center border-2 border-crimson bg-crimson/10 text-crimson"
                >
                  <Layers size={18} strokeWidth={2.5} />
                </m.span>

                <div>
                  <p className="kicker">// MODEL VAULT</p>
                  <h2 id="mm-title" className="font-display text-xl font-black uppercase leading-tight tracking-tight text-paper sm:text-2xl">
                    {t('modelManager.modal.title').split(' ').map((word, i, arr) =>
                      i === arr.length - 1
                        ? <em key={i} className="font-accent font-normal normal-case italic text-crimson"> {word}</em>
                        : <span key={i}>{word} </span>
                    )}
                  </h2>
                  <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-paper/40">
                    {selectionStageLabel ?? 'AIO'}
                    {lastRemoteCheckAt && (
                      <> <span aria-hidden className="text-crimson/60">/</span> {t('modelManager.modal.verified')}{' '}
                        {new Date(lastRemoteCheckAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </>
                    )}
                  </p>

                  {!hideHeaderMeta && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 border border-mint/40 bg-mint/10 px-2 py-0.5 font-mono text-[9px] tracking-wider text-mint">
                        <CheckCircle2 size={9} /> {installedCount}/{totalCount}
                      </span>
                      {updatesCount > 0 ? (
                        <span className="blink inline-flex items-center gap-1 border border-gold/50 bg-gold/10 px-2 py-0.5 font-mono text-[9px] tracking-wider text-gold">
                          <AlertTriangle size={9} /> {t('toolbar.modelSelect.updates_other', { count: updatesCount })}
                        </span>
                      ) : (
                        <span className="border border-paper/15 px-2 py-0.5 font-mono text-[9px] tracking-wider text-paper/40">
                          {t('modelManager.modal.upToDate')}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <button type="button" onClick={onClose} aria-label={t('modelManager.modal.closeAria')}
                className="panel-cut-sm hard-hover mr-3 border border-paper/15 p-2 text-paper/50 hover:border-crimson/50 hover:text-crimson focus-visible:outline focus-visible:outline-2 focus-visible:outline-crimson">
                <X size={15} />
              </button>
            </header>

            {runtimeOffline && (
              <div
                className="mx-5 mb-3 flex items-start gap-2.5 border border-gold/50 bg-gold/10 p-3 sm:mx-6"
                role="status"
              >
                <AlertTriangle size={13} className="mt-0.5 shrink-0 text-gold" />
                <div className="font-mono text-[10px] leading-relaxed text-paper/80">
                  <p className="font-bold uppercase tracking-[0.16em] text-gold">
                    {t(runtimeStarting ? 'modelManager.runtimeBanner.startingTitle' : 'modelManager.runtimeBanner.offlineTitle')}
                  </p>
                  <p className="mt-1 text-paper/60">
                    {t(runtimeStarting ? 'modelManager.runtimeBanner.startingBody' : 'modelManager.runtimeBanner.offlineBody')}
                  </p>
                </div>
              </div>
            )}

            {/* ═══ LOCAL HARDWARE PROFILE ═══ */}
            <section
              aria-label={t('modelHardware.title')}
              className={`mx-5 border border-paper/10 bg-ink/55 transition-[margin,padding] sm:mx-6 ${
                hardwarePanelExpanded ? 'mt-4 p-4' : 'mt-2 px-3 py-2'
              }`}
            >
              <div className={`flex items-center justify-between ${
                hardwarePanelExpanded ? 'flex-wrap gap-3' : 'gap-2'
              }`}>
                <div className="flex min-w-0 items-center gap-2">
                  <span className={`flex shrink-0 items-center justify-center border border-mint/30 bg-mint/10 text-mint ${hardwarePanelExpanded ? "h-8 w-8" : "h-6 w-6"}`}>
                    <Cpu size={hardwarePanelExpanded ? 15 : 12} />
                  </span>
                  <div className="min-w-0">
                    <h3 className={`font-display font-bold uppercase tracking-wide text-paper ${
                      hardwarePanelExpanded ? 'text-sm' : 'text-[10px]'
                    }`}>
                      {hardwarePanelExpanded ? t('modelHardware.title') : 'PC SPECS'}
                    </h3>
                    <p className={`font-mono text-[9px] uppercase tracking-wider text-paper/40 ${
                      hardwarePanelExpanded ? '' : 'sr-only'
                    }`}>
                      {t('modelHardware.subtitle')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setHardwarePanelExpanded((value) => !value)}
                    aria-expanded={hardwarePanelExpanded}
                    aria-label={t(hardwarePanelExpanded ? 'modelHardware.hideDetails' : 'modelHardware.showDetails')}
                    className="inline-flex items-center gap-1 border border-paper/15 px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-wider text-paper/65 transition-colors hover:border-mint/40 hover:text-paper"
                  >
                    {t(hardwarePanelExpanded ? 'modelHardware.hideDetails' : 'modelHardware.showDetails')}
                    {hardwarePanelExpanded ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void refreshHardware()}
                    disabled={hardwareLoading}
                    className="inline-flex items-center gap-1.5 border border-paper/15 px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-wider text-paper/65 hover:text-paper disabled:opacity-40"
                  >
                    <RefreshCw size={11} className={hardwareLoading ? 'animate-spin' : ''} />
                    {t(hardwareLoading ? 'modelHardware.status.refreshing' : 'modelHardware.refresh')}
                  </button>
                </div>
              </div>

              {hardwarePanelExpanded && (deviceInfo ? (
                <>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="min-w-0 border border-paper/8 bg-ink/60 p-2.5">
                      <div className="mb-1 flex items-center gap-1.5 text-paper/40">
                        <Cpu size={11} />
                        <span className="font-mono text-[9px] uppercase tracking-wider">{t('modelHardware.processor')}</span>
                      </div>
                      <p className="truncate text-xs font-semibold text-paper" title={deviceInfo.cpu_name ?? deviceInfo.name}>
                        {deviceInfo.cpu_name || deviceInfo.name}
                      </p>
                      <p className="mt-0.5 font-mono text-[9px] text-paper/45">
                        {t('modelHardware.cores', {
                          cores: deviceInfo.cpu_cores ?? '—',
                          threads: deviceInfo.cpu_threads ?? '—',
                        })}
                      </p>
                    </div>
                    <div className="min-w-0 border border-paper/8 bg-ink/60 p-2.5">
                      <div className="mb-1 flex items-center gap-1.5 text-paper/40">
                        <MemoryStick size={11} />
                        <span className="font-mono text-[9px] uppercase tracking-wider">{t('modelHardware.ram')}</span>
                      </div>
                      <p className="text-xs font-semibold text-paper">
                        {t('modelHardware.ramSummary', {
                          available: deviceInfo.ram_available_gb?.toFixed(1) ?? '—',
                          total: deviceInfo.ram_total_gb?.toFixed(1) ?? '—',
                        })}
                      </p>
                    </div>
                    <div className="min-w-0 border border-paper/8 bg-ink/60 p-2.5">
                      <div className="mb-1 flex items-center gap-1.5 text-paper/40">
                        <Monitor size={11} />
                        <span className="font-mono text-[9px] uppercase tracking-wider">{t('modelHardware.acceleration')}</span>
                      </div>
                      <p className="truncate text-xs font-semibold text-paper" title={deviceInfo.profile ?? deviceInfo.provider}>
                        {deviceInfo.nvidia_cuda_available
                          ? 'NVIDIA CUDA'
                          : deviceInfo.amd_rocm_available
                            ? 'AMD ROCm'
                            : deviceInfo.intel_openvino_available
                              ? 'Intel OpenVINO'
                              : deviceInfo.profile || deviceInfo.provider}
                      </p>
                      {!deviceInfo.has_gpu && (
                        <p className="mt-0.5 font-mono text-[9px] text-paper/45">
                          {t('modelHardware.cpuFirst')}
                        </p>
                      )}
                    </div>
                    <div className="min-w-0 border border-paper/8 bg-ink/60 p-2.5">
                      <div className="mb-1 font-mono text-[9px] uppercase tracking-wider text-paper/40">
                        {t('modelHardware.fit.recommended')}
                      </div>
                      <p className="text-xs font-semibold text-mint">{hardwareFitCounts.recommended}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-[9px] text-paper/40">
                      {t('modelHardware.summary', hardwareFitCounts)}
                    </p>
                    <button
                      type="button"
                      aria-pressed={showRecommendedOnly}
                      onClick={() => setShowRecommendedOnly((value) => !value)}
                      className={`border px-3 py-1.5 font-mono text-[9px] font-bold uppercase tracking-wider transition-colors ${
                        showRecommendedOnly
                          ? 'border-mint/50 bg-mint/10 text-mint'
                          : 'border-paper/15 text-paper/60 hover:text-paper'
                      }`}
                    >
                      {t(showRecommendedOnly ? 'modelHardware.showAll' : 'modelHardware.showFits')}
                    </button>
                  </div>
                  <p className="mt-2 font-mono text-[9px] leading-relaxed text-paper/35">
                    {t('modelHardware.estimateNote')}
                  </p>
                </>
              ) : (
                <p className="mt-3 border border-dashed border-paper/15 p-3 font-mono text-[10px] text-paper/50">
                  {t(hardwareLoading ? 'modelHardware.loading' : 'modelHardware.unavailable')}
                  {hardwareFailed ? ' ' : ''}
                </p>
              ))}
            </section>

            {/* ═══ FILTERS ═══ */}
            <ModelFilters
              filters={filters}
              languages={languageOptions}
              allowCloud={enableCloudCatalog}
              hideSourceToggle={hideSourceToggle}
              hideLanguageFilter={hideLanguageFilter}
              hideStatusFilter={hideStatusFilter}
              onSourceChange={setSourceFilter}
              onLanguageChange={onSetLanguageFilter}
              onStatusChange={setStatusFilter}
            />

            {/* ═══ BODY ═══ */}
            <div className="relative flex-1 space-y-8 overflow-y-auto px-5 py-5 sm:px-6">
              {/* ── LOCAL ── */}
              {effectiveSource !== 'cloud' && (
                <section>
                  <CatalogHeader index="01"
                    title={<>{t('modelManager.modal.localModels')}</>}
                    desc={t('modelManager.modal.localDesc')} />

                  <m.div variants={stagger} initial="hidden" animate="show"
                    className="grid gap-3 md:grid-cols-2">
                    {orderedLocal.map((entry) => (
                      <ModelCard key={entry.model.id} entry={entry}
                        focused={focusedModelId === entry.model.id || selectedModelId === entry.model.id}
                        selected={selectedModelId === entry.model.id}
                        selectable={entry.model.stage === selectionStage}
                        {...cardProps}
                        isFavorite={isFavorite(entry.model.id)}
                        onToggleFavorite={() => toggleFavorite(entry.model.id)} />
                    ))}
                  </m.div>

                  {!hasLocal && (
                    <div className="panel-cut-sm border border-dashed border-paper/15 p-8 text-center font-mono text-[11px] uppercase tracking-wider text-paper/35">
                      {t('modelManager.modal.noLocal')}
                    </div>
                  )}
                </section>
              )}

              {/* ── CLOUD ── */}
              {enableCloudCatalog && effectiveSource !== 'local' && (
                <section>
                  <CatalogHeader index="02"
                    title={<>{t('modelManager.modal.cloudModels')}</>}
                    desc={t('modelManager.modal.cloudDesc')}>
                    {customProfilesSection && (
                      <button type="button" onClick={() => setShowCustom((p) => !p)}
                        className="panel-cut-sm hard-hover inline-flex items-center gap-1.5 border border-azure/40 bg-azure/10 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-azure">
                        <Plus size={11} />
                        {showCustom ? t('modelManager.modal.hideCustom') : t('modelManager.modal.addCustom')}
                      </button>
                    )}
                  </CatalogHeader>

                  <AnimatePresence>
                    {showCustom && customProfilesSection && (
                      <m.div
                        initial={{ opacity: 0, scaleY: 0.96 }}
                        animate={{ opacity: 1, scaleY: 1 }}
                        exit={{ opacity: 0, scaleY: 0.96 }}
                        transition={{ duration: 0.35, ease: EASE }}
                        style={{ transformOrigin: 'top' }}
                        className="mb-4 overflow-hidden">
                        {customProfilesSection}
                      </m.div>
                    )}
                  </AnimatePresence>

                  {freeProviderSection && (
                    <div className="mb-5">
                      <div className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-mint">
                        <Sparkles size={11} />
                        <span>Cloud Providers / BYOK</span>
                        <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-mint/25 to-transparent" />
                      </div>
                      {freeProviderSection}
                    </div>
                  )}

                  {!freeProviderSection && (
                    <div className="panel-cut-sm border border-dashed border-paper/15 p-8 text-center font-mono text-[11px] uppercase tracking-wider text-paper/35">
                      {t('modelManager.modal.noCloud')}
                    </div>
                  )}
                </section>
              )}
            </div>

            {/* ═══ FOOTER ═══ */}
            {!hideFooter && (
              <footer className="relative flex flex-wrap items-center gap-4 border-t border-paper/10 bg-ink/70 px-5 py-4 sm:px-6">
                <DiskSpaceIndicator diskSpace={diskSpace} installedCount={installedCount}
                  totalCount={totalCount} installedSizeBytes={installedSizeBytes} />

                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" className={ghostBtn}
                    onClick={() => void onCheckUpdatesNow()} disabled={checkingRemoteUpdates}>
                    {checkingRemoteUpdates
                      ? <span className="blink">{t('modelManager.modal.checking')}</span>
                      : t('modelManager.modal.checkUpdates')}
                  </button>

                  <button
                    type="button"
                    disabled={batch.active || multiStageSummary.eligibleModelIds.length === 0}
                    onClick={() => setShowConfirm(true)}
                    className="panel-cut-sm hard-hover bg-crimson px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink disabled:cursor-not-allowed disabled:opacity-40">
                    {eligibleStages.length > 1
                      ? t('modelManager.installAll.multiStage.label')
                      : t('modelManager.modal.installAll')}
                  </button>

                  {batch.active && (
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-[10px] font-bold text-crimson">
                        {batch.completed}<span className="text-paper/40">/{batch.total}</span>
                      </span>
                      <div className="panel-cut-sm h-1.5 w-24 overflow-hidden border border-paper/10 bg-ink" aria-hidden>
                        <m.div
                          className="stripes-anim h-full w-full origin-left bg-crimson bg-[repeating-linear-gradient(-45deg,rgba(7,7,12,0.3)_0_6px,transparent_6px_12px)] bg-[length:17px_17px]"
                          animate={{
                            scaleX:
                              batch.total > 0
                                ? Math.max(0, Math.min(1, batch.completed / batch.total))
                                : 0,
                          }}
                          transition={{ type: 'spring', stiffness: 90, damping: 22 }} />
                      </div>
                      <button type="button" className={ghostBtn} onClick={() => void onCancelAll()}>
                        {t('modelManager.modal.cancel')}
                      </button>
                    </div>
                  )}
                </div>
              </footer>
            )}
          </m.div>

          {!hideFooter && (
            <InstallAllConfirmation
              open={showConfirm}
              totalBytes={multiStageSummary.totalBytes}
              diskSpace={diskSpace}
              blockedReason={blockedReason}
              stageLabels={eligibleStages.map(modelStageLabel)}
              onCancel={() => setShowConfirm(false)}
              onConfirm={() => { setShowConfirm(false); void onInstallAll(multiStageSummary.eligibleModelIds); }}
            />
          )}
        </m.div>
      )}
    </AnimatePresence>
  );
};

export default ModelManagerModalNoir;
