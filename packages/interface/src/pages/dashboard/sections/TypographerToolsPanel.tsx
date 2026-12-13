import { useCallback, useEffect, useMemo, useState } from 'react';

import { useI18n } from '../../../i18n';
import TypesetterToolsPanel from '../../../components/dashboard/TypesetterToolsPanel';
import RegionMultiSelectionActionBar from '../../../components/dashboard/RegionMultiSelectionActionBar';
import { useImageCollectionStore } from '../stores/image-collection-store';
import { useRegionEditorStore } from '../stores/region-editor-store';
import { useStatusStore } from '../stores/status-store';
import { useTypographerStore } from '../stores/typographer-store';
import type { useAioRegionSnapshotSync } from '../hooks/region-editor.snapshot';
import type { useTranslatorRetranslate } from '../hooks/translator.execution';
import type { useTypographerControls } from '../hooks/typographer';
import type { useRenderFontCatalog } from '../../../hooks/useRenderFontCatalog';
import {
  applyTypographyPresetToRegionIds,
  readSfxApprovedRegionIds,
  type useAioRegionEditing,
} from '../hooks/region-editor';
import { resolveTypographyPresetForMode } from '../../../typography/presets';
import { resolveRenderTextMode } from '../../../utils/renderModes';
import { EMPTY_SELECTED_REGION_IDS } from '../../../utils/dashboardRenderUtils';
import { getApiConfig } from '../../../config/api';
import { desktopBridge } from '@/lib/desktop-bridge';
import { localApiSessionHeader, desktopCommandChannels } from '@shared/desktop-api';
import { applySourceFontPrediction, contrastPaletteForBackground, inferSourceLetterPalette, letteringPaletteForBackground } from '../../../typography/sourceStyle';
import type { SourceFontStylePrediction } from '../../../typography/sourceStyle';

type AioRegionEditingApi = ReturnType<typeof useAioRegionEditing>;
type TypographerControlsApi = ReturnType<typeof useTypographerControls>;
type TranslatorRetranslateApi = ReturnType<typeof useTranslatorRetranslate>;
type AioSnapshotSyncApi = ReturnType<typeof useAioRegionSnapshotSync>;
type RenderFontCatalogApi = ReturnType<typeof useRenderFontCatalog>;

type SourceSampleBox = readonly [number, number, number, number];

/**
 * Sample the Korean glyph cores and their local edge/halo from the original
 * page. Segment boxes are preferred; otherwise sample the inner text area of
 * the selected bubble. This is intentionally local and lightweight (no model
 * download, no remote request).
 */
const sampleKoreanLetterPalette = (
  bitmap: ImageBitmap,
  region: {
    bbox: SourceSampleBox;
    segmentBoxes?: SourceSampleBox[];
    mergedSegmentBoxes?: SourceSampleBox[];
  },
): { palette: NonNullable<ReturnType<typeof inferSourceLetterPalette>> | ReturnType<typeof contrastPaletteForBackground>; sourceMatched: boolean } | null => {
  const [rx1, ry1, rx2, ry2] = region.bbox;
  const regionWidth = Math.max(1, rx2 - rx1);
  const regionHeight = Math.max(1, ry2 - ry1);
  const boxes = region.segmentBoxes?.length
    ? region.segmentBoxes
    : region.mergedSegmentBoxes?.length
      ? region.mergedSegmentBoxes
      : [[
          rx1 + regionWidth * 0.14,
          ry1 + regionHeight * 0.2,
          rx2 - regionWidth * 0.14,
          ry2 - regionHeight * 0.2,
        ] as const];

  const foreground: Array<[number, number, number]> = [];
  const background: Array<[number, number, number]> = [];

  for (const box of boxes) {
    const [x1, y1, x2, y2] = box;
    const sourceWidth = Math.max(1, x2 - x1);
    const sourceHeight = Math.max(1, y2 - y1);
    const marginX = Math.max(2, sourceWidth * 0.18);
    const marginY = Math.max(2, sourceHeight * 0.2);
    const left = Math.max(0, Math.floor(x1 - marginX));
    const top = Math.max(0, Math.floor(y1 - marginY));
    const right = Math.min(bitmap.width, Math.ceil(x2 + marginX));
    const bottom = Math.min(bitmap.height, Math.ceil(y2 + marginY));
    if (right <= left || bottom <= top) continue;

    const canvas = document.createElement("canvas");
    canvas.width = 96;
    canvas.height = 64;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) continue;
    context.drawImage(bitmap, left, top, right - left, bottom - top, 0, 0, canvas.width, canvas.height);
    const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const ring = 8;
    for (let y = 0; y < canvas.height; y += 1) {
      for (let x = 0; x < canvas.width; x += 1) {
        const index = (y * canvas.width + x) * 4;
        if (data[index + 3] < 96) continue;
        const sample: [number, number, number] = [data[index], data[index + 1], data[index + 2]];
        if (x < ring || x >= canvas.width - ring || y < ring || y >= canvas.height - ring) {
          background.push(sample);
        } else {
          foreground.push(sample);
        }
      }
    }
  }

  if (background.length === 0 || foreground.length === 0) return null;

  const sourcePalette = inferSourceLetterPalette(foreground, background);
  if (sourcePalette) {
    return { palette: sourcePalette, sourceMatched: true };
  }

  // Some pages have very thin glyphs, noisy OCR boxes or low-resolution text.
  // When the source glyph colour cannot be isolated safely, use the local
  // bubble ring to choose a high-contrast fill/outline instead of leaving the
  // old/default lettering colour unchanged.
  const channelMedian = (channel: number): number => {
    const values = background.map((sample) => sample[channel]).sort((a, b) => a - b);
    return values[Math.floor(values.length / 2)] ?? 128;
  };
  const averageBackground: [number, number, number] = [
    channelMedian(0),
    channelMedian(1),
    channelMedian(2),
  ];
  return {
    palette: contrastPaletteForBackground(averageBackground),
    sourceMatched: false,
  };
};



interface TypographerToolsPanelProps {
  /* ── Render font catalog (not yet migrated) ── */
  availableRenderFonts: string[];

  /* ── Typographer controls hook (not yet migrated) ── */
  handleTypographerPresetChange: TypographerControlsApi['handleTypographerPresetChange'];
  refineActiveTypographerShape: TypographerControlsApi['refineActiveTypographerShape'];
  handleTypographerSaveSnapshot: TypographerControlsApi['handleTypographerSaveSnapshot'];
  handleTypographerRestoreSnapshot: TypographerControlsApi['handleTypographerRestoreSnapshot'];
  handleTypographerDraftChange: TypographerControlsApi['handleTypographerDraftChange'];
  handleTypographerBuildQueue: TypographerControlsApi['handleTypographerBuildQueue'];
  handleTypographerClearQueue: TypographerControlsApi['handleTypographerClearQueue'];
  applySelectedTypographerQueueItem: TypographerControlsApi['applySelectedTypographerQueueItem'];
  applyNextTypographerQueueItem: TypographerControlsApi['applyNextTypographerQueueItem'];
  handleTypographerToggleMultiBubble: TypographerControlsApi['handleTypographerToggleMultiBubble'];
  handleTypographerImportQueueText: TypographerControlsApi['handleTypographerImportQueueText'];

  /* ── Region editor hook (not yet migrated) ── */
  convertActiveTypographerShape: AioRegionEditingApi['convertActiveTypographerShape'];
  duplicateSelectedTypographerRegion: AioRegionEditingApi['duplicateSelectedTypographerRegion'];
  removeSelectedAioRegion: AioRegionEditingApi['removeSelectedAioRegion'];
  applyActiveTypographyPresetToSelection: AioRegionEditingApi['applyActiveTypographyPresetToSelection'];
  applyActiveTypographyPresetToImage: AioRegionEditingApi['applyActiveTypographyPresetToImage'];
  handleUpdateTypographyPreset: AioRegionEditingApi['handleUpdateTypographyPreset'];

  retranslateTranslatorRegions: TranslatorRetranslateApi;
  updateAioRegionsForImage: AioSnapshotSyncApi['updateAioRegionsForImage'];
  loadRenderFontCatalog?: RenderFontCatalogApi['loadRenderFontCatalog'];
  handleRenderFontImport?: RenderFontCatalogApi['handleRenderFontImport'];
  fontCatalogImporting?: boolean;
}

/**
 * Typesetter tools panel view (the `{mode === 'typesetter'}` block).
 * Reads the typographer store slots + the shared catalogs and derives the
 * same memos the page computes (sources cannot diverge — same stores).
 * The session/preset/multi-selection slices are auto-subscribed here
 * instead of flowing from the page.
 */
export default function TypographerToolsPanel({
  availableRenderFonts,
  handleTypographerPresetChange,
  refineActiveTypographerShape,
  convertActiveTypographerShape,
  duplicateSelectedTypographerRegion,
  removeSelectedAioRegion,
  applyActiveTypographyPresetToSelection,
  applyActiveTypographyPresetToImage,
  handleTypographerSaveSnapshot,
  handleTypographerRestoreSnapshot,
  handleTypographerDraftChange,
  handleTypographerBuildQueue,
  handleTypographerClearQueue,
  applySelectedTypographerQueueItem,
  applyNextTypographerQueueItem,
  handleTypographerToggleMultiBubble,
  handleTypographerImportQueueText,
  handleUpdateTypographyPreset,
  retranslateTranslatorRegions,
  updateAioRegionsForImage,
  loadRenderFontCatalog,
  handleRenderFontImport,
  fontCatalogImporting = false,
}: TypographerToolsPanelProps) {
  const images = useImageCollectionStore((s) => s.images);
  const activeId = useImageCollectionStore((s) => s.activeId);
  const typographyPresetState = useRegionEditorStore(
    (s) => s.typographyPresetState,
  );
  const typographerSelectionTool = useTypographerStore(
    (s) => s.typographerSelectionTool,
  );
  const setTypographerSelectionTool = useTypographerStore(
    (s) => s.setTypographerSelectionTool,
  );
  const typographerQueueSelectedId = useTypographerStore(
    (s) => s.typographerQueueSelectedId,
  );
  const setTypographerQueueSelectedId = useTypographerStore(
    (s) => s.setTypographerQueueSelectedId,
  );
  const typographerSnapshotName = useTypographerStore(
    (s) => s.typographerSnapshotName,
  );
  const setTypographerSnapshotName = useTypographerStore(
    (s) => s.setTypographerSnapshotName,
  );
  const typographerSelectedSnapshotId = useTypographerStore(
    (s) => s.typographerSelectedSnapshotId,
  );
  const setTypographerSelectedSnapshotId = useTypographerStore(
    (s) => s.setTypographerSelectedSnapshotId,
  );
  const setTypographerMultiSelectedByImage = useTypographerStore(
    (s) => s.setTypographerMultiSelectedByImage,
  );
  const setTonedStatus = useStatusStore((s) => s.setTonedStatus);
  const { t } = useI18n();
  const [matchingSourceStyle, setMatchingSourceStyle] = useState(false);
  const [fontPackInstalling, setFontPackInstalling] = useState(false);
  const handleInstallRecommendedFontPack = useCallback(async () => {
    const fontsApi = desktopBridge.desktop?.api?.fonts;
    if (!fontsApi?.installRecommendedPack) {
      setTonedStatus("The recommended lettering font pack is unavailable in this desktop shell.", "warning");
      return;
    }
    setFontPackInstalling(true);
    try {
      const result = await fontsApi.installRecommendedPack();
      await loadRenderFontCatalog?.();
      const failed = result.failures.length;
      setTonedStatus(
        `Lettering fonts ready: ${result.installedFamilies.length} installed, ${result.existingFamilies.length} already present${failed ? `; ${failed} failed — see font catalog for details` : ""}.`,
        failed ? "warning" : "success",
      );
    } catch (error) {
      setTonedStatus(
        error instanceof Error ? error.message : "Could not install the webtoon/manhwa lettering pack.",
        "error",
      );
    } finally {
      setFontPackInstalling(false);
    }
  }, [loadRenderFontCatalog, setTonedStatus]);

  // Same derivations the page computes (duplicate expression, single source
  // stores — consolidation candidate in T12).
  const activeImage = useMemo(
    () =>
      images.find((img) => img.id === activeId) ??
      images[0] ??
      null,
    [images, activeId],
  );
  const resolvedActiveId = activeImage?.id ?? null;

  const activeTypographerSession = useTypographerStore((s) =>
    resolvedActiveId
      ? (s.typographerSessionsByImage[resolvedActiveId] ?? null)
      : null,
  );
  const activeTypographerMultiSelectedIds = useTypographerStore((s) =>
    resolvedActiveId
      ? (s.typographerMultiSelectedByImage[resolvedActiveId] ?? EMPTY_SELECTED_REGION_IDS)
      : EMPTY_SELECTED_REGION_IDS,
  );
  const activeImageDetectionsEntry = useRegionEditorStore((s) =>
    resolvedActiveId
      ? (s.aioDetectionsByImage[resolvedActiveId] ?? null)
      : null,
  );
  const activeImageDetections = useMemo(
    () => activeImageDetectionsEntry ?? [],
    [activeImageDetectionsEntry],
  );
  const activeSelectedRegionId = useRegionEditorStore((s) =>
    resolvedActiveId
      ? (s.aioSelectedRegionByImage[resolvedActiveId] ?? null)
      : null,
  );
  const activeSelectedRegion = useMemo(
    () =>
      activeImageDetections.find(
        (region) => region.id === activeSelectedRegionId,
      ) ?? null,
    [activeImageDetections, activeSelectedRegionId],
  );
  const activeSelectedResolvedRenderMode = useMemo(
    () =>
      resolveRenderTextMode({
        renderMode: activeSelectedRegion?.renderMode ?? 'auto',
        detectedRenderMode: activeSelectedRegion?.detectedRenderMode ?? 'text_bubble',
      }),
    [activeSelectedRegion?.detectedRenderMode, activeSelectedRegion?.renderMode],
  );
  const activeTypographerPreset = useMemo(() => {
    const sessionPreset = activeTypographerSession?.activePresetId
      ? (typographyPresetState.presets.find(
        (preset) => preset.id === activeTypographerSession.activePresetId,
      ) ?? null)
      : null;
    if (sessionPreset) return sessionPreset;
    return resolveTypographyPresetForMode(
      activeSelectedResolvedRenderMode,
      typographyPresetState,
    );
  }, [
    activeSelectedResolvedRenderMode,
    activeTypographerSession?.activePresetId,
    typographyPresetState,
  ]);
  const activeRegionStyle = useMemo(
    () => activeSelectedRegion?.renderStyle ?? activeTypographerPreset?.style ?? null,
    [activeSelectedRegion?.renderStyle, activeTypographerPreset?.style],
  );

  const updateSelectedRegionStyle = useCallback((patch: Partial<import('../../../typography/renderStyle').RenderTextStyle>) => {
    if (!activeImage || !activeSelectedRegion) return;
    if (activeSelectedRegion.locked || activeSelectedRegion.lockedFields?.style) {
      setTonedStatus("This bubble's lettering style is locked.", "warning");
      return;
    }
    const baseStyle = activeSelectedRegion.renderStyle ?? activeTypographerPreset?.style;
    if (!baseStyle) return;
    const nextRegions = activeImageDetections.map((region) => region.id === activeSelectedRegion.id
      ? { ...region, renderStyle: { ...baseStyle, ...patch } }
      : region);
    updateAioRegionsForImage(activeImage.id, nextRegions, activeSelectedRegion.id);
  }, [
    activeImage,
    activeSelectedRegion,
    activeTypographerPreset?.style,
    activeImageDetections,
    setTonedStatus,
    updateAioRegionsForImage,
  ]);

  const handleAutoContrast = useCallback(async () => {
    if (!activeImage || !activeSelectedRegion) return;
    try {
      const [x1, y1, x2, y2] = activeSelectedRegion.bbox;
      const left = Math.max(0, Math.floor(Math.min(x1, x2)));
      const top = Math.max(0, Math.floor(Math.min(y1, y2)));
      const right = Math.max(left + 1, Math.ceil(Math.max(x1, x2)));
      const bottom = Math.max(top + 1, Math.ceil(Math.max(y1, y2)));
      const bitmap = await createImageBitmap(await activeImage.file.toBlob());
      try {
        const sample = document.createElement("canvas");
        sample.width = 32;
        sample.height = 32;
        const context = sample.getContext("2d", { willReadFrequently: true });
        if (!context) throw new Error("Could not read the bubble background.");
        context.drawImage(bitmap, left, top, right - left, bottom - top, 0, 0, 32, 32);
        const pixels = context.getImageData(0, 0, 32, 32).data;
        const channels: number[][] = [[], [], []];
        for (let y = 0; y < 32; y += 1) {
          for (let x = 0; x < 32; x += 1) {
            if (x > 5 && x < 26 && y > 5 && y < 26) continue;
            const index = (y * 32 + x) * 4;
            if (pixels[index + 3] < 96) continue;
            channels[0].push(pixels[index]);
            channels[1].push(pixels[index + 1]);
            channels[2].push(pixels[index + 2]);
          }
        }
        const average = channels.map((values) => values.length
          ? values.reduce((sum, value) => sum + value, 0) / values.length
          : 128) as [number, number, number];
        const palette = contrastPaletteForBackground(average);
        updateSelectedRegionStyle({
          color: palette.fill,
          fillCssValue: palette.fill,
          gradientEnabled: false,
          detectGradient: false,
          outlineColor: palette.outline,
          outlineOpacity: 1,
          outlineWidth: palette.outlineWidth,
        });
        setTonedStatus("Text and outline colors adjusted for the bubble background.", "success");
      } finally {
        bitmap.close();
      }
    } catch (error) {
      setTonedStatus(error instanceof Error ? error.message : "Could not sample the bubble background.", "error");
    }
  }, [activeImage, activeSelectedRegion, setTonedStatus, updateSelectedRegionStyle]);

  const handleMatchBubblePalette = useCallback(async () => {
    if (!activeImage || !activeSelectedRegion) return;
    try {
      const [x1, y1, x2, y2] = activeSelectedRegion.bbox;
      const left = Math.max(0, Math.floor(Math.min(x1, x2)));
      const top = Math.max(0, Math.floor(Math.min(y1, y2)));
      const right = Math.max(left + 1, Math.ceil(Math.max(x1, x2)));
      const bottom = Math.max(top + 1, Math.ceil(Math.max(y1, y2)));
      const bitmap = await createImageBitmap(await activeImage.file.toBlob());
      try {
        const sample = document.createElement("canvas");
        sample.width = 32;
        sample.height = 32;
        const context = sample.getContext("2d", { willReadFrequently: true });
        if (!context) throw new Error("Could not read the bubble background.");
        context.drawImage(bitmap, left, top, right - left, bottom - top, 0, 0, 32, 32);
        const pixels = context.getImageData(0, 0, 32, 32).data;
        const channels: number[][] = [[], [], []];
        for (let y = 0; y < 32; y += 1) {
          for (let x = 0; x < 32; x += 1) {
            if (x > 5 && x < 26 && y > 5 && y < 26) continue;
            const index = (y * 32 + x) * 4;
            if (pixels[index + 3] < 96) continue;
            channels[0].push(pixels[index]);
            channels[1].push(pixels[index + 1]);
            channels[2].push(pixels[index + 2]);
          }
        }
        const average = channels.map((values) => values.length
          ? values.reduce((sum, value) => sum + value, 0) / values.length
          : 128) as [number, number, number];
        updateSelectedRegionStyle(letteringPaletteForBackground(average));
        setTonedStatus("Letter fill, gradient, outline and soft shadow adapted to the bubble palette.", "success");
      } finally {
        bitmap.close();
      }
    } catch (error) {
      setTonedStatus(error instanceof Error ? error.message : "Could not match the bubble palette.", "error");
    }
  }, [activeImage, activeSelectedRegion, setTonedStatus, updateSelectedRegionStyle]);

  const translatedPageRegions = useMemo(
    () => activeImageDetections.filter((region) =>
      Boolean((region.translatedText || region.renderText || "").trim()),
    ),
    [activeImageDetections],
  );
  const resolvePageRegionStyle = useCallback((region: (typeof activeImageDetections)[number]) => {
    if (region.renderStyle) return region.renderStyle;
    const mode = resolveRenderTextMode({
      renderMode: region.renderMode ?? "auto",
      detectedRenderMode: region.detectedRenderMode ?? "text_bubble",
    });
    return resolveTypographyPresetForMode(mode, typographyPresetState)?.style ?? null;
  }, [typographyPresetState]);
  const allTextUppercase = translatedPageRegions.length > 0 && translatedPageRegions.every((region) =>
    resolvePageRegionStyle(region)?.uppercase === true,
  );
  const handleMatchKoreanLettering = useCallback(async () => {
    if (!activeImage || translatedPageRegions.length === 0) return;
    const editableRegions = translatedPageRegions.filter((region) =>
      !region.locked && !region.lockedFields?.style,
    );
    if (editableRegions.length === 0) {
      setTonedStatus("All translated bubbles on this page have their lettering style locked.", "warning");
      return;
    }

    setTonedStatus("Sampling Korean letter fill, outline and glow from the original page…", "info");
    try {
      const bitmap = await createImageBitmap(await activeImage.file.toBlob());
      try {
        let applied = 0;
        let sourceMatched = 0;
        let contrastFallback = 0;
        const translatedIds = new Set(editableRegions.map((region) => region.id));
        const nextRegions = activeImageDetections.map((region) => {
          if (!translatedIds.has(region.id)) return region;
          const sampled = sampleKoreanLetterPalette(bitmap, region);
          const baseStyle = resolvePageRegionStyle(region);
          if (!sampled || !baseStyle) return region;
          const palette = sampled.palette;
          applied += 1;
          if (sampled.sourceMatched) sourceMatched += 1;
          else contrastFallback += 1;
          return {
            ...region,
            renderStyle: {
              ...baseStyle,
              color: palette.fill,
              fillCssValue: palette.fill,
              gradientEnabled: false,
              detectGradient: false,
              gradientStartColor: palette.fill,
              gradientEndColor: palette.fill,
              outlineColor: palette.outline,
              outlineOpacity: 1,
              outlineWidth: palette.outlineWidth,
              shadowEnabled: Boolean(palette.shadow) || palette.outlineWidth > 0,
              shadowColor: palette.shadow ?? palette.outline,
              shadowFillCssValue: palette.shadow ?? palette.outline,
              shadowGradientEnabled: false,
              shadowOpacity: palette.shadow ? 0.34 : palette.outlineWidth > 0 ? 0.34 : 0,
              shadowBlur: palette.shadow ? 2.5 : palette.outlineWidth > 0 ? 2.5 : 0,
              shadowOffsetX: 0,
              shadowOffsetY: 0,
            },
          };
        });
        if (applied > 0) {
          updateAioRegionsForImage(activeImage.id, nextRegions, activeSelectedRegion?.id ?? null);
          const details = [
            sourceMatched > 0 ? `source colours on ${sourceMatched}` : "",
            contrastFallback > 0 ? `contrast-safe colours on ${contrastFallback}` : "",
          ].filter(Boolean).join(" and ");
          setTonedStatus(
            `Applied readable lettering to ${applied} bubble(s): ${details}.`,
            "success",
          );
        } else {
          setTonedStatus(
            "Could not isolate source lettering pixels. Make sure the original Korean page is loaded and OCR text boxes are available.",
            "warning",
          );
        }
      } finally {
        bitmap.close();
      }
    } catch (error) {
      setTonedStatus(error instanceof Error ? error.message : "Could not sample Korean lettering.", "error");
    }
  }, [activeImage, activeImageDetections, activeSelectedRegion?.id, resolvePageRegionStyle, setTonedStatus, translatedPageRegions, updateAioRegionsForImage]);


  const handleSetAllTextUppercase = useCallback((uppercase: boolean) => {
    if (!activeImage || translatedPageRegions.length === 0) return;
    const editableRegions = translatedPageRegions.filter((region) =>
      !region.locked && !region.lockedFields?.style,
    );
    if (editableRegions.length === 0) {
      setTonedStatus("All translated bubbles on this page have their lettering style locked.", "warning");
      return;
    }
    const translatedIds = new Set(editableRegions.map((region) => region.id));
    const nextRegions = activeImageDetections.map((region) => {
      if (!translatedIds.has(region.id)) return region;
      const baseStyle = resolvePageRegionStyle(region);
      return baseStyle ? { ...region, renderStyle: { ...baseStyle, uppercase } } : region;
    });
    updateAioRegionsForImage(activeImage.id, nextRegions, activeSelectedRegion?.id ?? null);
    const lockedCount = translatedPageRegions.length - editableRegions.length;
    setTonedStatus(
      `${uppercase ? "Uppercase applied" : "Original letter casing restored"} to ${editableRegions.length} translated bubbles${lockedCount ? `; skipped ${lockedCount} locked` : ""}.`,
      lockedCount ? "warning" : "success",
    );
  }, [activeImage, activeImageDetections, activeSelectedRegion?.id, resolvePageRegionStyle, setTonedStatus, translatedPageRegions, updateAioRegionsForImage]);

  const handleRefreshInstalledFonts = useCallback(async () => {
    if (!loadRenderFontCatalog) {
      setTonedStatus("Font catalog refresh is unavailable in this panel.", "warning");
      return;
    }
    try {
      await loadRenderFontCatalog();
      setTonedStatus("Installed font list refreshed. Bobby Jones Soft will appear here when it is installed on Windows and your licence permits this use.", "success");
    } catch (error) {
      setTonedStatus(error instanceof Error ? error.message : "Could not refresh installed fonts.", "error");
    }
  }, [loadRenderFontCatalog, setTonedStatus]);

  const handleMatchSourceStyle = useCallback(async () => {
    if (!activeImage) return;
    const regionsToMatch = activeImageDetections.filter((region) =>
      Boolean((region.translatedText ?? region.renderText ?? "").trim()),
    );
    if (regionsToMatch.length === 0) {
      setTonedStatus("Translate or add text to at least one bubble before matching source lettering.", "warning");
      return;
    }

    setMatchingSourceStyle(true);
    setTonedStatus("Loading source lettering matcher on first use can download about 145 MB.", "info");
    try {
      const sessionSecret = await desktopBridge.invokeCommand<string>(
        desktopCommandChannels.localBackend.getSessionSecret,
      );
      if (!sessionSecret || !sessionSecret.trim()) {
        throw new Error("Could not access the local desktop session.");
      }
      const form = new FormData();
      form.append("file", await activeImage.file.toBlob(), activeImage.file.name);
      form.append("top_k", "5");
      form.append("regions_json", JSON.stringify(regionsToMatch.map((region) => {
        const [x1, y1, x2, y2] = region.bbox;
        const textBoxes = region.segmentBoxes?.length
          ? region.segmentBoxes
          : region.mergedSegmentBoxes ?? [];
        const crop = textBoxes.length > 0
          ? [
              Math.min(...textBoxes.map((box) => Math.min(box[0], box[2]))),
              Math.min(...textBoxes.map((box) => Math.min(box[1], box[3]))),
              Math.max(...textBoxes.map((box) => Math.max(box[0], box[2]))),
              Math.max(...textBoxes.map((box) => Math.max(box[1], box[3]))),
            ] as const
          : [
              Math.min(x1, x2) + Math.abs(x2 - x1) * 0.14,
              Math.min(y1, y2) + Math.abs(y2 - y1) * 0.2,
              Math.max(x1, x2) - Math.abs(x2 - x1) * 0.14,
              Math.max(y1, y2) - Math.abs(y2 - y1) * 0.2,
            ] as const;
        const [left, top, right, bottom] = crop;
        return {
          id: region.id,
          x: Math.max(0, Math.round(left)),
          y: Math.max(0, Math.round(top)),
          w: Math.max(1, Math.round(right - left)),
          h: Math.max(1, Math.round(bottom - top)),
        };
      })));
      const response = await fetch(`${getApiConfig().localUrl}/font-style/detect`, {
        method: "POST",
        headers: { [localApiSessionHeader]: sessionSecret },
        body: form,
      });
      const payload = await response.json().catch(() => ({})) as {
        detail?: string;
        predictions?: Array<{ region_id: string } & SourceFontStylePrediction>;
      };
      if (!response.ok) {
        throw new Error(payload.detail ?? `Source style matching failed (${response.status}).`);
      }
      const predictions = new Map((payload.predictions ?? []).map((item) => [item.region_id, item]));
      let applied = 0;
      const nextRegions = activeImageDetections.map((region) => {
        const prediction = predictions.get(region.id);
        if (!prediction || region.locked || region.lockedFields?.style) return region;
        const baseStyle = resolvePageRegionStyle(region);
        if (!baseStyle) return region;
        applied += 1;
        return {
          ...region,
          renderStyle: applySourceFontPrediction(baseStyle, prediction, availableRenderFonts),
        };
      });
      if (applied > 0) {
        updateAioRegionsForImage(activeImage.id, nextRegions, activeSelectedRegionId);
        setTonedStatus(`Source lettering suggestions applied to ${applied} translated bubble(s). Review font matches where needed.`, "success");
      } else {
        setTonedStatus("No editable translated bubbles were matched. Locked styles were left unchanged.", "warning");
      }
    } catch (error) {
      setTonedStatus(error instanceof Error ? error.message : "Source lettering match failed.", "error");
    } finally {
      setMatchingSourceStyle(false);
    }
  }, [
    activeImage,
    activeImageDetections,
    activeSelectedRegionId,
    resolvePageRegionStyle,
    availableRenderFonts,
    setTonedStatus,
    updateAioRegionsForImage,
  ]);

  const handleTypographerMultiSelectReorder = useMemo(
    () => (nextOrder: string[]) => {
      if (!resolvedActiveId) return;
      setTypographerMultiSelectedByImage((prev) => ({
        ...prev,
        [resolvedActiveId]: nextOrder,
      }));
    },
    [resolvedActiveId, setTypographerMultiSelectedByImage],
  );

  useEffect(() => {
    if (!resolvedActiveId || !activeTypographerSession) return;
    if (activeTypographerSession.activePresetId) return;
    if (!activeTypographerPreset?.id) return;
    useTypographerStore
      .getState()
      .setTypographerSessionsByImage((prev) => {
        const current = prev[resolvedActiveId];
        if (!current || current.activePresetId) return prev;
        return {
          ...prev,
          [resolvedActiveId]: {
            ...current,
            activePresetId: activeTypographerPreset.id,
            updatedAt: Date.now(),
          },
        };
      });
  }, [
    activeTypographerPreset?.id,
    activeTypographerSession,
    resolvedActiveId,
  ]);
  useEffect(() => {
    if (!activeTypographerSession) {
      setTypographerQueueSelectedId(null);
      setTypographerSelectedSnapshotId(null);
      return;
    }
    if (
      !typographerQueueSelectedId ||
      !activeTypographerSession.queue.some(
        (item) => item.id === typographerQueueSelectedId,
      )
    ) {
      setTypographerQueueSelectedId(
        activeTypographerSession.queue[0]?.id ?? null,
      );
    }
    if (
      !typographerSelectedSnapshotId ||
      !activeTypographerSession.snapshots.some(
        (item) => item.id === typographerSelectedSnapshotId,
      )
    ) {
      setTypographerSelectedSnapshotId(
        activeTypographerSession.snapshots[0]?.id ?? null,
      );
    }
  }, [
    activeTypographerSession,
    setTypographerQueueSelectedId,
    setTypographerSelectedSnapshotId,
    typographerQueueSelectedId,
    typographerSelectedSnapshotId,
  ]);
  const typographyPresetList = useMemo(
    () =>
      [...typographyPresetState.presets].sort((left, right) =>
        left.name.localeCompare(right.name, 'pt-BR'),
      ),
    [typographyPresetState.presets],
  );
  const typographyFolderList = useMemo(
    () => [...typographyPresetState.folders].sort((left, right) => left.order - right.order || left.name.localeCompare(right.name, 'pt-BR')),
    [typographyPresetState.folders],
  );

  return (
    <>
      <TypesetterToolsPanel
      activeImageName={activeImage?.file.name ?? images[0]?.file.name ?? null}
      activeRegion={activeSelectedRegion}
      activeStyle={activeRegionStyle}
      onUpdateActiveStyle={updateSelectedRegionStyle}
      onMatchSourceStyle={() => void handleMatchSourceStyle()}
      matchingSourceStyle={matchingSourceStyle}
      onAutoContrast={() => void handleAutoContrast()}
      onMatchBubblePalette={() => void handleMatchBubblePalette()}
      onMatchKoreanLettering={() => void handleMatchKoreanLettering()}
      allTextUppercase={allTextUppercase}
      onSetAllTextUppercase={translatedPageRegions.length > 0 ? handleSetAllTextUppercase : undefined}
      onInstallRecommendedFontPack={() => void handleInstallRecommendedFontPack()}
      onRefreshFonts={() => void handleRefreshInstalledFonts()}
      onImportFont={handleRenderFontImport}
      fontImporting={fontCatalogImporting}
      fontPackInstalling={fontPackInstalling}
      regionsCount={activeImageDetections.length}
      session={activeTypographerSession}
      queueSelectedId={typographerQueueSelectedId}
      availablePresets={typographyPresetList}
      selectedPresetId={
        activeTypographerSession?.activePresetId ??
        activeTypographerPreset?.id ??
        null
      }
      selectedTool={typographerSelectionTool}
      snapshotName={typographerSnapshotName}
      selectedSnapshotId={typographerSelectedSnapshotId}
      onSelectedToolChange={setTypographerSelectionTool}
      onPresetChange={handleTypographerPresetChange}
      onRefineShape={() => void refineActiveTypographerShape()}
      onConvertShape={convertActiveTypographerShape}
      onDuplicateRegion={duplicateSelectedTypographerRegion}
      onDeleteRegion={removeSelectedAioRegion}
      onApplyPresetToSelection={(presetId, scope) => {
        if (!presetId || activeId === null) return applyActiveTypographyPresetToSelection();
        const ids = scope === 'sfxApproved'
          ? readSfxApprovedRegionIds(activeId)
          : (activeTypographerMultiSelectedIds.length > 0
            ? activeTypographerMultiSelectedIds
            : (activeSelectedRegionId !== null ? [activeSelectedRegionId] : []));
        const result = applyTypographyPresetToRegionIds(activeId, ids, updateAioRegionsForImage, presetId);
        if (result.kind === 'applied') {
          setTonedStatus(t('dashboard.status.presetAppliedToSelection', { name: result.presetName }), 'success');
        } else if (result.kind === 'no-preset') {
          setTonedStatus(t('typo.multiSelect.noPreset'), 'warning');
        } else {
          setTonedStatus(t('dashboard.status.selectBoxInPreview'), 'warning');
        }
      }}
      onApplyPresetToImage={applyActiveTypographyPresetToImage}
      onSnapshotNameChange={setTypographerSnapshotName}
      onSaveSnapshot={handleTypographerSaveSnapshot}
      onSelectSnapshot={setTypographerSelectedSnapshotId}
      onRestoreSnapshot={handleTypographerRestoreSnapshot}
      onDraftTextChange={handleTypographerDraftChange}
      onBuildQueue={handleTypographerBuildQueue}
      onClearQueue={handleTypographerClearQueue}
      onApplySelectedQueueItem={applySelectedTypographerQueueItem}
      onApplyNextQueueItem={applyNextTypographerQueueItem}
      onSelectQueueItem={setTypographerQueueSelectedId}
      onToggleMultiBubble={handleTypographerToggleMultiBubble}
      onImportQueueText={handleTypographerImportQueueText}
      multiBubbleRegions={activeTypographerMultiSelectedIds.map(
        (id, i) => {
          const region = activeImageDetections.find((r) => r.id === id);
          const text = (region?.renderText ?? '').trim();
          return {
            id,
            label: text.length > 0 ? text.slice(0, 28) : `Bubble ${i + 1}`,
          };
        },
      )}
      onReorderMultiBubbleRegions={handleTypographerMultiSelectReorder}
      availableFolders={typographyFolderList}
      availableFonts={availableRenderFonts}
      onUpdatePreset={handleUpdateTypographyPreset}
      />
      {/* I4 group actions: counter + apply/retranslate/deselect/delete. The
          bar self-hides while no region is multi-selected. */}
      <RegionMultiSelectionActionBar
        retranslateTranslatorRegions={retranslateTranslatorRegions}
        updateAioRegionsForImage={updateAioRegionsForImage}
      />
    </>
  );
}
