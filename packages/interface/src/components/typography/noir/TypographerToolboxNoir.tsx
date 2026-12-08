import { useRef, type ChangeEvent } from "react";
import { m } from "framer-motion";
import {
  Circle, Square, SquareDashed, ScanSearch, Copy, Trash2, Save, Library, Paintbrush, RotateCcw,
} from "lucide-react";
import { useI18n } from "../../../i18n";
import { FontFamilySelect } from "../../fonts/FontFamilySelect";
import type { RenderTextStyle } from "../../../typography/renderStyle";
import { applyNativeTextEffectPreset, NATIVE_TEXT_EFFECT_PRESETS, type NativeTextEffectPresetId } from "../../../typography/textEffects";
import type {
  TypographyRegion, TypographyShapeKind, TypographyStyleFolder,
  TypographyStylePreset, TypographySession,
} from "../../../typography/types";
import { TypographerTextQueueNoir } from "./TypographerTextQueueNoir";
import { TypographerPresetBrowserNoir } from "./TypographerPresetBrowserNoir";
import { AioSection } from "@/pages/AioSection";
import { btnGhost, btnPrimary, inputCls, selectCls } from "../../../pages/settings/noir/primitives";

type TypographerSelectionTool = "select" | "draw-square" | "draw-rounded" | "marquee";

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

const TOOLS = [
  { key: "select" as const, Icon: ScanSearch, labelKey: "typo.tools.select" },
  { key: "draw-square" as const, Icon: Square, labelKey: "typo.tools.rect" },
  { key: "draw-rounded" as const, Icon: Circle, labelKey: "typo.tools.ellipse" },
  { key: "marquee" as const, Icon: SquareDashed, labelKey: "typo.tools.marquee" },
];

export const TypographerToolboxNoir = (props: TypographerToolboxProps) => {
  const { t } = useI18n();
  const bobbyFontInputRef = useRef<HTMLInputElement | null>(null);
  const {
    activeImageName, activeRegion, regionsCount, session, selectedTool,
    snapshotName, selectedSnapshotId,
  } = props;
  const activeStyle = props.activeStyle ?? activeRegion?.renderStyle ?? null;

  const badge = (n: number) => (
    <span className="border border-crimson/40 bg-crimson/10 px-1.5 font-mono text-[9px] font-bold text-crimson">{n}</span>
  );

  return (
    <div className="relative space-y-3">
      {/* Mode stamp */}
      <span className="stamp inline-flex items-center gap-1.5" aria-hidden>
        <span className="blink h-1.5 w-1.5 bg-crimson" /> {t("typo.tag")}
      </span>
      <span aria-hidden className="v-text pointer-events-none absolute -right-1 top-8 select-none font-display text-xs font-black tracking-widest text-paper/[0.06]">
        文字職人
      </span>

      {/* ═══ Session ═══ */}
      <AioSection icon={Paintbrush} title={t("typo.session.title")} badge={badge(regionsCount)}>
        {/* Context ticker */}
        <p className="mb-3 font-mono text-[9px] uppercase tracking-wider text-paper/40">
          {t("typo.session.image")}{" "}
          <strong className="text-paper">{activeImageName ?? "—"}</strong>
          <span aria-hidden className="mx-1.5 text-crimson/60">/</span>
          {t("typo.session.selection")}{" "}
          <strong className={activeRegion ? "text-gold" : "text-paper/30"}>
            {activeRegion?.id ?? t("typo.session.none")}
          </strong>
        </p>

        {/* Tool strip — ink slide */}
        <div role="group" aria-label={t("typo.tools.aria")}
          className="panel-cut-sm mb-3 flex gap-0.5 border border-paper/12 bg-ink p-1">
          {TOOLS.map(({ key, Icon, labelKey }) => {
            const active = selectedTool === key;
            return (
              <button key={key} type="button" aria-pressed={active}
                aria-label={t(labelKey as any)}
                onClick={() => props.onSelectedToolChange(key)}
                className={`relative flex-1 panel-cut-sm px-2 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] transition-colors ${active ? "text-ink" : "text-paper/45 hover:text-paper"
                  }`}>
                {active && (
                  <m.span layoutId="koma-typo-tool-ink" aria-hidden
                    className="panel-cut-sm absolute inset-0 bg-crimson"
                    transition={{ type: "spring", stiffness: 520, damping: 38 }} />
                )}
                <span className="relative z-10 inline-flex items-center justify-center gap-1">
                  <Icon size={12} /> {t(labelKey as any)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Shape actions */}
        <div className="grid grid-cols-2 gap-1.5">
          <button type="button" className={btnGhost} onClick={props.onRefineShape} disabled={!activeRegion}>
            <ScanSearch size={11} /> {t("typo.actions.refine")}
          </button>
          <button type="button" className={btnGhost} onClick={props.onDuplicateRegion} disabled={!activeRegion}>
            <Copy size={11} /> {t("typo.actions.duplicate")}
          </button>
          <button type="button" className={btnGhost} onClick={() => props.onConvertShape("square")} disabled={!activeRegion}>
            <Square size={11} /> {t("typo.actions.toRect")}
          </button>
          <button type="button" className={btnGhost} onClick={() => props.onConvertShape("rounded")} disabled={!activeRegion}>
            <Circle size={11} /> {t("typo.actions.toEllipse")}
          </button>
        </div>

        <button type="button" onClick={props.onDeleteRegion} disabled={!activeRegion}
          className="panel-cut-sm mt-1.5 inline-flex w-full items-center justify-center gap-1.5 border border-crimson/40 bg-crimson/8 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-crimson transition-all hover:-translate-x-0.5 hover:-translate-y-0.5 hover:[filter:drop-shadow(3px_3px_0_rgba(255,46,99,0.5))] disabled:opacity-30 disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:[filter:none]">
          <Trash2 size={11} /> {t("typo.actions.delete")}
        </button>
      </AioSection>

      {/* Source lettering style and direct per-bubble edits */}
      <AioSection icon={Paintbrush} title="Lettering Style" defaultOpen={false}>
        {activeRegion && activeStyle ? (
          <div className="space-y-3">
            <label className="block space-y-1">
              <span className="font-mono text-[9px] uppercase tracking-wider text-paper/45">Font family</span>
              <FontFamilySelect
                value={activeStyle.fontFamily}
                families={props.availableFonts ?? []}
                ariaLabel="Overlay font family"
                previewText={activeRegion.renderText ?? activeRegion.translatedText ?? "Aa Bb 123"}
                className="w-full"
                onChange={(fontFamily) => props.onUpdateActiveStyle?.({ fontFamily })}
              />
            </label>
            <label className="block space-y-1">
              <span className="font-mono text-[9px] uppercase tracking-wider text-paper/45">Lettering finish</span>
              <select
                className={selectCls + " w-full"}
                value={activeStyle.textEffectPreset ?? "none"}
                onChange={(event) => {
                  const preset = LETTERING_FINISH_PRESETS.find((item) => item.id === event.target.value);
                  if (preset) props.onUpdateActiveStyle?.(applyNativeTextEffectPreset(activeStyle, preset.id));
                }}
              >
                {LETTERING_FINISH_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>{t(preset.label as any)}</option>
                ))}
              </select>
              <span className="font-mono text-[9px] text-paper/35">Apply a dialogue, pastel, glow or impact finish.</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={btnGhost} aria-pressed={activeStyle.bold}
                onClick={() => props.onUpdateActiveStyle?.({ bold: !activeStyle.bold })}>Bold</button>
              <button type="button" className={btnGhost} aria-pressed={activeStyle.italic}
                onClick={() => props.onUpdateActiveStyle?.({ italic: !activeStyle.italic })}>Italic</button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={btnGhost} aria-pressed={activeStyle.uppercase}
                onClick={() => props.onUpdateActiveStyle?.({ uppercase: !activeStyle.uppercase })}>ALL CAPS</button>
              <label className={`${inputCls} flex items-center gap-2 text-[10px]`}>
                <input type="checkbox" checked={props.allTextUppercase ?? false}
                  disabled={!props.onSetAllTextUppercase}
                  onChange={(event) => props.onSetAllTextUppercase?.(event.target.checked)} />
                <span>Uppercase all translated bubbles on this page</span>
              </label>
            </div>
            <label className="block space-y-1 font-mono text-[9px] uppercase tracking-wider text-paper/45">
              <span className="flex justify-between"><span>Font size</span><strong>{Math.round(activeStyle.fontSize)} px</strong></span>
              <input className="w-full" type="range" min="12" max="320" step="1"
                value={activeStyle.fontSize}
                onChange={(event) => props.onUpdateActiveStyle?.({ fontSize: Number(event.target.value), autoFontSize: false })} />
            </label>
            <label className="block space-y-1 font-mono text-[9px] uppercase tracking-wider text-paper/45">
              <span className="flex justify-between"><span>Line spacing</span><strong>{activeStyle.lineSpacing.toFixed(2)}×</strong></span>
              <input className="w-full" type="range" min="0.65" max="2.5" step="0.05"
                value={activeStyle.lineSpacing}
                onChange={(event) => props.onUpdateActiveStyle?.({ lineSpacing: Number(event.target.value) })} />
            </label>
            <label className="block space-y-1 font-mono text-[9px] uppercase tracking-wider text-paper/45">
              <span className="flex justify-between"><span>Rotation</span><strong>{Math.round(activeStyle.rotation)}°</strong></span>
              <input className="w-full" type="range" min="-45" max="45" step="1"
                value={activeStyle.rotation}
                onChange={(event) => props.onUpdateActiveStyle?.({ rotation: Number(event.target.value) })} />
            </label>
            <button type="button" className={btnGhost} aria-pressed={activeStyle.underline}
              onClick={() => props.onUpdateActiveStyle?.({ underline: !activeStyle.underline })}>Underline</button>
            <div className="grid grid-cols-2 gap-2">
              <label className={`${inputCls} flex items-center justify-between gap-2`}>
                <span>Text color</span>
                <input type="color" aria-label="Text color" value={activeStyle.color}
                  onChange={(event) => props.onUpdateActiveStyle?.({
                    color: event.target.value, fillCssValue: event.target.value,
                    gradientEnabled: false, detectGradient: false,
                  })} />
              </label>
              <label className={`${inputCls} flex items-center justify-between gap-2`}>
                <span>Outline</span>
                <input type="color" aria-label="Outline color" value={activeStyle.outlineColor}
                  onChange={(event) => props.onUpdateActiveStyle?.({ outlineColor: event.target.value, outlineOpacity: 1 })} />
              </label>
            </div>
            <label className="block space-y-1 font-mono text-[9px] uppercase tracking-wider text-paper/45">
              <span className="flex justify-between"><span>Outline width</span><strong>{activeStyle.outlineWidth.toFixed(1)} px</strong></span>
              <input className="w-full" type="range" min="0" max="12" step="0.5"
                value={activeStyle.outlineWidth}
                onChange={(event) => props.onUpdateActiveStyle?.({ outlineWidth: Number(event.target.value) })} />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={btnPrimary} disabled={!props.onMatchSourceStyle || props.matchingSourceStyle}
                onClick={props.onMatchSourceStyle}>{props.matchingSourceStyle ? "Matching…" : "Match Korean Lettering"}</button>
              <button type="button" className={btnGhost} disabled={!props.onAutoContrast}
                onClick={props.onAutoContrast}>Auto Contrast</button>
              <button type="button" className={btnGhost + " w-full"} disabled={!props.onMatchBubblePalette}
                onClick={props.onMatchBubblePalette}>Match Bubble Background</button>
            </div>
            <p className="font-mono text-[9px] leading-relaxed text-paper/40">Analyzes translated bubbles on the current page and applies the closest installed source font, weight, fill and outline to each overlay. First use downloads an optional 145 MB model; its hosted weight mirror has no explicit license metadata, so this is experimental.</p>
          </div>
        ) : (
          <p className="font-mono text-[9px] leading-relaxed text-paper/40">Select a translated bubble in the preview to edit its lettering style.</p>
        )}
        <div className="mt-3 border-t border-paper/10 pt-3 space-y-2">
          <button type="button" className={btnGhost + " w-full"} disabled={!props.onInstallRecommendedFontPack || props.fontPackInstalling}
            onClick={props.onInstallRecommendedFontPack}>{props.fontPackInstalling ? "Installing font pack…" : "Install Webtoon / Manhwa Font Pack"}</button>
          <button type="button" className={btnGhost + " w-full"} disabled={!props.onRefreshFonts}
            onClick={props.onRefreshFonts}>Refresh Installed Fonts</button>
          <input
            ref={bobbyFontInputRef}
            type="file"
            accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2"
            className="sr-only"
            aria-label="Choose Bobby Jones Soft font file"
            onChange={(event) => { if (props.onImportFont) void props.onImportFont(event, "Bobby Jones Soft"); }}
          />
          <button type="button" className={btnGhost + " w-full"}
            disabled={!props.onImportFont || props.fontImporting}
            onClick={() => bobbyFontInputRef.current?.click()}>
            {props.fontImporting ? "Importing Bobby Jones Soft…" : "Import Bobby Jones Soft Font File"}
          </button>
          {props.fontImportError && <p className="font-mono text-[9px] text-crimson" role="alert">{props.fontImportError}</p>}
          <p className="mt-2 font-mono text-[9px] leading-relaxed text-paper/40">
            {props.availableFonts?.some((font) => /bobby/i.test(font) && /jones/i.test(font) && /soft/i.test(font))
              ? "Bobby Jones Soft detected. Select it from Font family above."
              : "Bobby Jones Soft is not installed yet. Use Import Bobby Jones Soft Font File to load a copy you already have into this PC's local AiAN font library."}
            {" "}The imported file stays in your local AiAN user data and is not included in the installer or uploaded.{" "}
            <a href="https://www.myfonts.com/products/soft-regular-bobby-jones-618905/licenses" target="_blank" rel="noreferrer" className="text-gold underline">View licence options</a>.
          </p>
        </div>
      </AioSection>

      {/* ═══ Presets ═══ */}
      <AioSection icon={Library} title={t("typo.presets.title")} defaultOpen={false}>
        <TypographerPresetBrowserNoir
          presets={props.availablePresets}
          folders={props.availableFolders ?? []}
          selectedPresetId={props.selectedPresetId}
          availableFonts={props.availableFonts ?? []}
          onSelectPreset={props.onPresetChange}
          onApplyToSelection={props.onApplyPresetToSelection}
          onApplyToImage={props.onApplyPresetToImage}
          onUpdatePreset={props.onUpdatePreset}
          hasActiveRegion={!!activeRegion}
          regionsCount={regionsCount}
        />
      </AioSection>

      {/* ═══ Snapshots ═══ */}
      <AioSection icon={Save} title={t("typo.snapshots.title")} defaultOpen={false}
        badge={session?.snapshots.length ? badge(session.snapshots.length) : undefined}>
        <p className="mb-3 font-mono text-[9px] text-paper/40">{t("typo.snapshots.hint")}</p>

        <div className="flex gap-1.5">
          <input type="text" className={inputCls} value={snapshotName}
            onChange={(e) => props.onSnapshotNameChange(e.target.value)}
            placeholder={t("typo.snapshots.placeholder")} />
          <button type="button" className={btnPrimary} aria-label={t("typo.snapshots.save")}
            onClick={props.onSaveSnapshot} disabled={!snapshotName.trim()}>
            <Save size={12} />
          </button>
        </div>

        {(session?.snapshots.length ?? 0) > 0 && (
          <div className="mt-2 flex gap-1.5">
            <select className={selectCls} value={selectedSnapshotId ?? ""}
              onChange={(e) => props.onSelectSnapshot(e.target.value || null)}>
              <option value="">{t("typo.snapshots.select")}</option>
              {(session?.snapshots ?? []).map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <button type="button" className={btnGhost} disabled={!selectedSnapshotId}
              onClick={props.onRestoreSnapshot}>
              <RotateCcw size={11} /> {t("typo.snapshots.restore")}
            </button>
          </div>
        )}
      </AioSection>

      {/* ═══ Text Queue ═══ */}
      <TypographerTextQueueNoir
        draftText={session?.draftText ?? ""}
        queue={session?.queue ?? []}
        selectedQueueItemId={props.queueSelectedId}
        multiBubbleEnabled={session?.multiBubbleEnabled ?? false}
        onDraftTextChange={props.onDraftTextChange}
        onBuildQueue={props.onBuildQueue}
        onClearQueue={props.onClearQueue}
        onApplySelected={props.onApplySelectedQueueItem}
        onApplyNext={props.onApplyNextQueueItem}
        onSelectQueueItem={props.onSelectQueueItem}
        onToggleMultiBubble={props.onToggleMultiBubble}
        onImportText={props.onImportQueueText}
        multiBubbleRegions={props.multiBubbleRegions}
        onReorderMultiBubbleRegions={props.onReorderMultiBubbleRegions}
      />
    </div>
  );
};
