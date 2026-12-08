import {
  Circle,
  Square,
  SquareDashed,
  ScanSearch,
  Copy,
  Trash2,
  Save,
  Library,
  Paintbrush,
  RotateCcw,
} from 'lucide-react';
import { useRef, type ChangeEvent } from 'react';
import { useI18n } from '../../i18n';
import { FontFamilySelect } from '../fonts/FontFamilySelect';
import type { RenderTextStyle } from '../../typography/renderStyle';
import { applyNativeTextEffectPreset, NATIVE_TEXT_EFFECT_PRESETS, type NativeTextEffectPresetId } from '../../typography/textEffects';

import type {
  TypographyRegion,
  TypographyShapeKind,
  TypographyStyleFolder,
  TypographyStylePreset,
  TypographySession,
} from '../../typography/types';

import { TypographerTextQueue } from './TypographerTextQueue';
import { TypographerPresetBrowser } from './TypographerPresetBrowser';
import { AioSection } from '@/pages/AioSection';

type TypographerSelectionTool = 'select' | 'draw-square' | 'draw-rounded' | 'marquee';

const EMPTY_MULTI_BUBBLE_REGIONS: Array<{ id: string; label: string }> = [];
const EMPTY_FOLDERS: TypographyStyleFolder[] = [];
const EMPTY_FONTS: string[] = [];
const LETTERING_FINISH_PRESET_IDS: readonly NativeTextEffectPresetId[] = [
  "none", "smiles_outline", "hwa_pastel", "hah_pop", "blam_impact", "neon_woah", "boom_comic",
];
const LETTERING_FINISH_PRESETS = NATIVE_TEXT_EFFECT_PRESETS.filter((preset) =>
  LETTERING_FINISH_PRESET_IDS.includes(preset.id),
);

interface TypographerToolboxProps {
  activeImageName: string | null;
  activeRegion: TypographyRegion | null;
  regionsCount: number;
  session: TypographySession | null;
  queueSelectedId: string | null;
  availablePresets: TypographyStylePreset[];
  selectedPresetId: string | null;
  selectedTool: TypographerSelectionTool;
  snapshotName: string;
  selectedSnapshotId: string | null;
  onSelectedToolChange: (tool: TypographerSelectionTool) => void;
  onPresetChange: (presetId: string | null) => void;
  onRefineShape: () => void;
  onConvertShape: (kind: TypographyShapeKind) => void;
  onDuplicateRegion: () => void;
  onDeleteRegion: () => void;
  onApplyPresetToSelection: (presetId: string | null, scope?: 'multi' | 'sfxApproved') => void;
  onApplyPresetToImage: () => void;
  onSnapshotNameChange: (value: string) => void;
  onSaveSnapshot: () => void;
  onSelectSnapshot: (snapshotId: string | null) => void;
  onRestoreSnapshot: () => void;
  onDraftTextChange: (value: string) => void;
  onBuildQueue: () => void;
  onClearQueue: () => void;
  onApplySelectedQueueItem: () => void;
  onApplyNextQueueItem: () => void;
  onSelectQueueItem: (queueItemId: string | null) => void;
  onToggleMultiBubble: () => void;
  onImportQueueText: (value: string) => void;
  multiBubbleRegions?: Array<{ id: string; label: string }>;
  onReorderMultiBubbleRegions?: (nextOrder: string[]) => void;
  availableFolders?: TypographyStyleFolder[];
  availableFonts?: string[];
  onUpdatePreset?: (presetId: string, patch: Partial<TypographyStylePreset>) => void;
  activeStyle?: RenderTextStyle | null;
  onUpdateActiveStyle?: (patch: Partial<RenderTextStyle>) => void;
  onMatchSourceStyle?: () => void;
  matchingSourceStyle?: boolean;
  onAutoContrast?: () => void;
  onMatchBubblePalette?: () => void;
  allTextUppercase?: boolean;
  onSetAllTextUppercase?: (uppercase: boolean) => void;
  onInstallRecommendedFontPack?: () => void;
  onRefreshFonts?: () => void;
  onImportFont?: (event: ChangeEvent<HTMLInputElement>, familyOverride?: string) => Promise<void>;
  fontImporting?: boolean;
  fontImportError?: string | null;
  fontPackInstalling?: boolean;
}

export const TypographerToolboxClassic = ({
  activeImageName,
  activeRegion,
  regionsCount,
  session,
  queueSelectedId,
  availablePresets,
  selectedPresetId,
  selectedTool,
  snapshotName,
  selectedSnapshotId,
  onSelectedToolChange,
  onPresetChange,
  onRefineShape,
  onConvertShape,
  onDuplicateRegion,
  onDeleteRegion,
  onApplyPresetToSelection,
  onApplyPresetToImage,
  onSnapshotNameChange,
  onSaveSnapshot,
  onSelectSnapshot,
  onRestoreSnapshot,
  onDraftTextChange,
  onBuildQueue,
  onClearQueue,
  onApplySelectedQueueItem,
  onApplyNextQueueItem,
  onSelectQueueItem,
  onToggleMultiBubble,
  onImportQueueText,
  multiBubbleRegions = EMPTY_MULTI_BUBBLE_REGIONS,
  onReorderMultiBubbleRegions,
  availableFolders = EMPTY_FOLDERS,
  availableFonts = EMPTY_FONTS,
  onUpdatePreset,
  activeStyle,
  onUpdateActiveStyle,
  onMatchSourceStyle,
  matchingSourceStyle = false,
  onAutoContrast,
  onMatchBubblePalette,
  allTextUppercase = false,
  onSetAllTextUppercase,
  onInstallRecommendedFontPack,
  onRefreshFonts,
  onImportFont,
  fontImporting = false,
  fontImportError = null,
  fontPackInstalling = false,
}: TypographerToolboxProps) => {
  const { t } = useI18n();
  const bobbyFontInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="koma-mode-tools">
      {/* Mode Tag */}
      <span className="koma-mode-tag" aria-hidden="true">
        <span className="koma-mode-tag__dot" />
        {t("typo.tag")}
      </span>

      {/* ═══ Session Tools ═══ */}
      <AioSection
        icon={Paintbrush}
        title={t("typo.session.title")}
        badge={<span className="koma-aio-section__badge">{regionsCount}</span>}
      >
        <p className="koma-tools-hint">
          {t("typo.session.image")} <strong>{activeImageName ?? '—'}</strong>
          {' · '}{t("typo.session.selection")} <strong>{activeRegion?.id ?? t("typo.session.none")}</strong>
        </p>

        {/* Tool Strip */}
        <div
          className="koma-typo-strip"
          role="group"
          aria-label={t("typo.tools.aria")}
        >
          <button
            type="button"
            className={`koma-typo-strip__btn${selectedTool === 'select' ? ' koma-typo-strip__btn--active' : ''}`}
            onClick={() => onSelectedToolChange('select')}
            aria-label={t("typo.tools.select")}
          >
            <ScanSearch size={13} /> {t("typo.tools.select")}
          </button>
          <button
            type="button"
            className={`koma-typo-strip__btn${selectedTool === 'draw-square' ? ' koma-typo-strip__btn--active' : ''}`}
            onClick={() => onSelectedToolChange('draw-square')}
            aria-label={t("typo.tools.rect")}
          >
            <Square size={13} /> {t("typo.tools.rect")}
          </button>
          <button
            type="button"
            className={`koma-typo-strip__btn${selectedTool === 'draw-rounded' ? ' koma-typo-strip__btn--active' : ''}`}
            onClick={() => onSelectedToolChange('draw-rounded')}
            aria-label={t("typo.tools.ellipse")}
          >
            <Circle size={13} /> {t("typo.tools.ellipse")}
          </button>
          <button
            type="button"
            className={`koma-typo-strip__btn${selectedTool === 'marquee' ? ' koma-typo-strip__btn--active' : ''}`}
            onClick={() => onSelectedToolChange('marquee')}
            aria-label={t("typo.tools.marquee")}
          >
            <SquareDashed size={13} /> {t("typo.tools.marquee")}
          </button>
        </div>

        {/* Shape Actions */}
        <div className="koma-typo-actions">
          <button
            type="button"
            className="koma-btn koma-btn--ghost"
            onClick={onRefineShape}
            disabled={!activeRegion}
          >
            <ScanSearch size={12} /> {t("typo.actions.refine")}
          </button>
          <button
            type="button"
            className="koma-btn koma-btn--ghost"
            onClick={() => onConvertShape('square')}
            disabled={!activeRegion}
          >
            <Square size={12} /> {t("typo.actions.toRect")}
          </button>
          <button
            type="button"
            className="koma-btn koma-btn--ghost"
            onClick={() => onConvertShape('rounded')}
            disabled={!activeRegion}
          >
            <Circle size={12} /> {t("typo.actions.toEllipse")}
          </button>
          <button
            type="button"
            className="koma-btn koma-btn--ghost"
            onClick={onDuplicateRegion}
            disabled={!activeRegion}
          >
            <Copy size={12} /> {t("typo.actions.duplicate")}
          </button>
        </div>

        {/* Delete */}
        <button
          type="button"
          className="koma-btn koma-btn--ghost koma-btn--full"
          onClick={onDeleteRegion}
          disabled={!activeRegion}
          style={{ color: activeRegion ? 'rgba(244, 63, 94, 0.8)' : undefined }}
        >
          <Trash2 size={12} /> {t("typo.actions.delete")}
        </button>
      </AioSection>

      {/* Source lettering style and direct per-bubble edits */}
      <AioSection icon={Paintbrush} title="Lettering Style" defaultOpen={false}>
        {activeRegion && activeStyle ? (
          <div className="space-y-3">
            <label className="block space-y-1">
              <span className="koma-tools-hint">Font family</span>
              <FontFamilySelect
                value={activeStyle.fontFamily}
                families={availableFonts}
                ariaLabel="Overlay font family"
                previewText={activeRegion.renderText ?? activeRegion.translatedText ?? "Aa Bb 123"}
                className="w-full"
                onChange={(fontFamily) => onUpdateActiveStyle?.({ fontFamily })}
              />
            </label>
            <label className="block space-y-1">
              <span className="koma-tools-hint">Lettering finish</span>
              <select
                className="koma-select w-full"
                value={activeStyle.textEffectPreset ?? "none"}
                onChange={(event) => {
                  const preset = LETTERING_FINISH_PRESETS.find((item) => item.id === event.target.value);
                  if (preset) onUpdateActiveStyle?.(applyNativeTextEffectPreset(activeStyle, preset.id));
                }}
              >
                {LETTERING_FINISH_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>{t(preset.label as any)}</option>
                ))}
              </select>
              <span className="koma-tools-hint">Apply a dialogue, pastel, glow or impact finish with coordinated fill, outline and shadow.</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={`koma-btn koma-btn--ghost ${activeStyle.bold ? "is-active" : ""}`}
                aria-pressed={activeStyle.bold}
                onClick={() => onUpdateActiveStyle?.({ bold: !activeStyle.bold })}>Bold</button>
              <button type="button" className={`koma-btn koma-btn--ghost ${activeStyle.italic ? "is-active" : ""}`}
                aria-pressed={activeStyle.italic}
                onClick={() => onUpdateActiveStyle?.({ italic: !activeStyle.italic })}>Italic</button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={`koma-btn koma-btn--ghost ${activeStyle.uppercase ? "is-active" : ""}`}
                aria-pressed={activeStyle.uppercase}
                onClick={() => onUpdateActiveStyle?.({ uppercase: !activeStyle.uppercase })}>ALL CAPS</button>
              <label className="koma-checklist__item">
                <input type="checkbox" checked={allTextUppercase}
                  disabled={!onSetAllTextUppercase}
                  onChange={(event) => onSetAllTextUppercase?.(event.target.checked)} />
                <span>Uppercase all translated bubbles on this page</span>
              </label>
            </div>
            <label className="block space-y-1 text-xs">
              <span className="flex justify-between"><span>Font size</span><strong>{Math.round(activeStyle.fontSize)} px</strong></span>
              <input className="w-full" type="range" min="12" max="320" step="1"
                value={activeStyle.fontSize}
                onChange={(event) => onUpdateActiveStyle?.({ fontSize: Number(event.target.value), autoFontSize: false })} />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="flex justify-between"><span>Line spacing</span><strong>{activeStyle.lineSpacing.toFixed(2)}×</strong></span>
              <input className="w-full" type="range" min="0.65" max="2.5" step="0.05"
                value={activeStyle.lineSpacing}
                onChange={(event) => onUpdateActiveStyle?.({ lineSpacing: Number(event.target.value) })} />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="flex justify-between"><span>Rotation</span><strong>{Math.round(activeStyle.rotation)}°</strong></span>
              <input className="w-full" type="range" min="-45" max="45" step="1"
                value={activeStyle.rotation}
                onChange={(event) => onUpdateActiveStyle?.({ rotation: Number(event.target.value) })} />
            </label>
            <button type="button" className={`koma-btn koma-btn--ghost w-full ${activeStyle.underline ? "is-active" : ""}`}
              aria-pressed={activeStyle.underline}
              onClick={() => onUpdateActiveStyle?.({ underline: !activeStyle.underline })}>Underline</button>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] px-2 py-1.5 text-xs">
                <span>Text color</span>
                <input type="color" aria-label="Text color" value={activeStyle.color}
                  onChange={(event) => onUpdateActiveStyle?.({
                    color: event.target.value, fillCssValue: event.target.value,
                    gradientEnabled: false, detectGradient: false,
                  })} />
              </label>
              <label className="flex items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] px-2 py-1.5 text-xs">
                <span>Outline</span>
                <input type="color" aria-label="Outline color" value={activeStyle.outlineColor}
                  onChange={(event) => onUpdateActiveStyle?.({ outlineColor: event.target.value, outlineOpacity: 1 })} />
              </label>
            </div>
            <label className="block space-y-1 text-xs">
              <span className="flex justify-between"><span>Outline width</span><strong>{activeStyle.outlineWidth.toFixed(1)} px</strong></span>
              <input className="w-full" type="range" min="0" max="12" step="0.5"
                value={activeStyle.outlineWidth}
                onChange={(event) => onUpdateActiveStyle?.({ outlineWidth: Number(event.target.value) })} />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="koma-btn koma-btn--ghost" disabled={!onMatchSourceStyle || matchingSourceStyle}
                onClick={onMatchSourceStyle}>{matchingSourceStyle ? "Matching…" : "Match Korean Lettering"}</button>
              <button type="button" className="koma-btn koma-btn--ghost" disabled={!onAutoContrast}
                onClick={onAutoContrast}>Auto Contrast</button>
              <button type="button" className="koma-btn koma-btn--ghost w-full" disabled={!onMatchBubblePalette}
                onClick={onMatchBubblePalette}>Match Bubble Background</button>
            </div>
            <p className="koma-tools-hint">Match Korean Lettering analyzes the source text and applies its closest installed font, weight, fill, outline and soft glow to each translated overlay. It downloads an optional 145 MB model only when you click it; your other page styles remain unchanged.</p>
          </div>
        ) : (
          <p className="koma-tools-hint">Select a translated bubble in the preview to edit its lettering style.</p>
        )}
        <div className="mt-3 border-t border-[var(--border-subtle)] pt-3 space-y-2">
          <button type="button" className="koma-btn koma-btn--ghost w-full" disabled={!onInstallRecommendedFontPack || fontPackInstalling}
            onClick={onInstallRecommendedFontPack}>{fontPackInstalling ? "Installing font pack…" : "Install Webtoon / Manhwa Font Pack"}</button>
          <button type="button" className="koma-btn koma-btn--ghost w-full" disabled={!onRefreshFonts}
            onClick={onRefreshFonts}>Refresh Installed Fonts</button>
          <input
            ref={bobbyFontInputRef}
            type="file"
            accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2"
            className="sr-only"
            aria-label="Choose Bobby Jones Soft font file"
            onChange={(event) => { if (onImportFont) void onImportFont(event, "Bobby Jones Soft"); }}
          />
          <button type="button" className="koma-btn koma-btn--ghost w-full"
            disabled={!onImportFont || fontImporting}
            onClick={() => bobbyFontInputRef.current?.click()}>
            {fontImporting ? "Importing Bobby Jones Soft…" : "Import Bobby Jones Soft Font File"}
          </button>
          {fontImportError && <p className="koma-tools-hint text-rose-400" role="alert">{fontImportError}</p>}
          <p className="koma-tools-hint mt-2">
            {availableFonts.some((font) => /bobby/i.test(font) && /jones/i.test(font) && /soft/i.test(font))
              ? "Bobby Jones Soft detected. Select it from Font family above."
              : "Bobby Jones Soft is not installed yet. Use Import Bobby Jones Soft Font File to load a copy you already have into this PC's local AiAN font library."}
            {" "}The imported file stays in your local AiAN user data and is not included in the installer or uploaded.{" "}
            <a href="https://www.myfonts.com/products/soft-regular-bobby-jones-618905/licenses" target="_blank" rel="noreferrer" className="underline">View licence options</a>.
          </p>
        </div>
      </AioSection>

      {/* ═══ Presets ═══ */}
      <AioSection icon={Library} title={t("typo.presets.title")} defaultOpen={false}>
        <TypographerPresetBrowser
          presets={availablePresets}
          folders={availableFolders}
          selectedPresetId={selectedPresetId}
          availableFonts={availableFonts}
          onSelectPreset={onPresetChange}
          onApplyToSelection={onApplyPresetToSelection}
          onApplyToImage={onApplyPresetToImage}
          onUpdatePreset={onUpdatePreset}
          hasActiveRegion={!!activeRegion}
          regionsCount={regionsCount}
        />
      </AioSection>

      {/* ═══ Snapshots ═══ */}
      <AioSection
        icon={Save}
        title={t("typo.snapshots.title")}
        defaultOpen={false}
        badge={
          session?.snapshots.length ? (
            <span className="koma-aio-section__badge">
              {session.snapshots.length}
            </span>
          ) : undefined
        }
      >
        <p className="koma-tools-hint">
          {t("typo.snapshots.hint")}
        </p>

        <div className="koma-snapshot-row">
          <input
            type="text"
            className="koma-input"
            value={snapshotName}
            onChange={(e) => onSnapshotNameChange(e.target.value)}
            placeholder={t("typo.snapshots.placeholder")}
          />
          <button
            type="button"
            className="koma-btn koma-btn--primary"
            onClick={onSaveSnapshot}
            disabled={!snapshotName.trim()}
            aria-label={t("typo.snapshots.save")}
          >
            <Save size={12} />
          </button>
        </div>

        {(session?.snapshots.length ?? 0) > 0 && (
          <div className="koma-snapshot-restore">
            <select
              className="koma-select"
              value={selectedSnapshotId ?? ''}
              onChange={(e) => onSelectSnapshot(e.target.value || null)}
            >
              <option value="">{t("typo.snapshots.select")}</option>
              {(session?.snapshots ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="koma-btn koma-btn--ghost"
              disabled={!selectedSnapshotId}
              onClick={onRestoreSnapshot}
            >
              <RotateCcw size={12} /> {t("typo.snapshots.restore")}
            </button>
          </div>
        )}
      </AioSection>

      {/* ═══ Text Queue ═══ */}
      <TypographerTextQueue
        draftText={session?.draftText ?? ''}
        queue={session?.queue ?? []}
        selectedQueueItemId={queueSelectedId}
        multiBubbleEnabled={session?.multiBubbleEnabled ?? false}
        onDraftTextChange={onDraftTextChange}
        onBuildQueue={onBuildQueue}
        onClearQueue={onClearQueue}
        onApplySelected={onApplySelectedQueueItem}
        onApplyNext={onApplyNextQueueItem}
        onSelectQueueItem={onSelectQueueItem}
        onToggleMultiBubble={onToggleMultiBubble}
        onImportText={onImportQueueText}
        multiBubbleRegions={multiBubbleRegions}
        onReorderMultiBubbleRegions={onReorderMultiBubbleRegions}
      />
    </div>
  );
};
