import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useI18n } from '../i18n';
import type { IDesktopFontEntry } from '../types';
import type { RenderFontCatalog } from '../types/dashboard.types';
import { buildFontCatalog, getFontCatalogFallbackFamilies } from '../utils/font-catalog';
import {
  arrayBufferToBase64,
  resetLoadedCanvasFontCache,
  setRegisteredCustomCanvasFontFamilies,
} from '../utils/dashboard.utils';

import { desktopBridge } from "@/lib/desktop-bridge";
import { publishFontCatalog } from "@/lib/font-catalog-cache";
interface UseRenderFontCatalogArgs {
  onImportSuccess: (message: string) => void;
}

export function useRenderFontCatalog({ onImportSuccess }: UseRenderFontCatalogArgs) {
  const { t } = useI18n();
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);
  const [renderFontCatalog, setRenderFontCatalog] = useState<RenderFontCatalog>({ system: [], custom: [] });
  const [fontCatalogLoading, setFontCatalogLoading] = useState(false);
  const [fontCatalogImporting, setFontCatalogImporting] = useState(false);
  const [fontCatalogError, setFontCatalogError] = useState<string | null>(null);
  const [renderFontRefreshToken, setRenderFontRefreshToken] = useState(0);

  // Custom faces stay registered-but-unloaded (no fontFace.load() here);
  // ensureCanvasFontLoaded loads each face from its dataUrl on first render use.
  const registeredFacesRef = useRef<Map<string, { family: string; signature: string; face: FontFace }>>(new Map());
  const mountedRef = useRef(true);
  const loadRequestIdRef = useRef(0);

  const syncRegisteredCustomFamilies = useCallback(() => {
    setRegisteredCustomCanvasFontFamilies(
      Array.from(registeredFacesRef.current.values(), (tracked) => tracked.family),
    );
  }, []);

  const clearRegisteredCustomFontFaces = useCallback(() => {
    if (typeof document !== 'undefined' && 'fonts' in document) {
      for (const tracked of registeredFacesRef.current.values()) {
        document.fonts.delete(tracked.face);
      }
    }
    registeredFacesRef.current.clear();
    setRegisteredCustomCanvasFontFamilies([]);
  }, []);

  const registerCustomFontFace = useCallback((entry: IDesktopFontEntry) => {
    if (typeof window === 'undefined') return;
    if (typeof FontFace === 'undefined') return;
    if (!('fonts' in document)) return;
    const signature = `${entry.family}\0${entry.dataUrl}`;
    const tracked = registeredFacesRef.current.get(entry.id);
    if (tracked && tracked.signature === signature) return;
    if (tracked) {
      document.fonts.delete(tracked.face);
      registeredFacesRef.current.delete(entry.id);
    }
    const fontFace = new FontFace(entry.family, `url(${entry.dataUrl})`);
    document.fonts.add(fontFace);
    registeredFacesRef.current.set(entry.id, {
      family: entry.family,
      signature,
      face: fontFace,
    });
  }, []);

  const loadRenderFontCatalog = useCallback(async () => {
    const requestId = loadRequestIdRef.current + 1;
    loadRequestIdRef.current = requestId;
    const desktopFontsApi = desktopBridge.desktop?.api?.fonts;
    if (!desktopFontsApi) {
      clearRegisteredCustomFontFaces();
      setRenderFontCatalog({ system: [], custom: [] });
      setFontCatalogError(null);
      resetLoadedCanvasFontCache();
      return;
    }

    setFontCatalogLoading(true);
    setFontCatalogError(null);
    try {
      const payload = await desktopFontsApi.list();
      if (!mountedRef.current || loadRequestIdRef.current !== requestId) {
        return;
      }
      const normalizedCatalog: RenderFontCatalog = {
        system: Array.isArray(payload?.system) ? payload.system.filter((item): item is string => typeof item === 'string') : [],
        custom: Array.isArray(payload?.custom) ? payload.custom.filter((item): item is IDesktopFontEntry => (
          Boolean(item)
          && typeof item.id === 'string'
          && typeof item.family === 'string'
          && typeof item.fileName === 'string'
          && typeof item.dataUrl === 'string'
        )) : [],
      };

      const catalogFontIds = new Set(normalizedCatalog.custom.map((fontEntry) => fontEntry.id));
      for (const [entryId, tracked] of registeredFacesRef.current) {
        if (catalogFontIds.has(entryId)) continue;
        document.fonts.delete(tracked.face);
        registeredFacesRef.current.delete(entryId);
      }
      for (const fontEntry of normalizedCatalog.custom) {
        try {
          registerCustomFontFace(fontEntry);
        } catch (error) {
          console.warn(
            '[render-font-catalog] failed to register custom font face',
            { id: fontEntry.id, family: fontEntry.family },
            error,
          );
        }
      }
      syncRegisteredCustomFamilies();

      resetLoadedCanvasFontCache();
      setRenderFontCatalog(normalizedCatalog);
      setRenderFontRefreshToken((prev) => prev + 1);
    } catch (error) {
      if (!mountedRef.current || loadRequestIdRef.current !== requestId) {
        return;
      }
      setFontCatalogError(error instanceof Error ? error.message : tRef.current('renderFontCatalog.loadFailed'));
    } finally {
      if (mountedRef.current && loadRequestIdRef.current === requestId) {
        setFontCatalogLoading(false);
      }
    }
  }, [clearRegisteredCustomFontFaces, registerCustomFontFace, syncRegisteredCustomFamilies]);


  const handleRenderFontImport = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const desktopFontsApi = desktopBridge.desktop?.api?.fonts;
    const files = Array.from(event.currentTarget.files ?? []);
    const requestedFamily = event.currentTarget.dataset.fontFamily?.trim() ?? "";
    event.currentTarget.value = '';
    if (files.length === 0 || !desktopFontsApi) return;

    setFontCatalogImporting(true);
    setFontCatalogError(null);
    try {
      const supportedExtensions = new Set([".ttf", ".otf", ".woff", ".woff2"]);
      const importedNames: string[] = [];
      const failures: string[] = [];

      for (const file of files) {
        const extension = file.name.match(/\\.[^.]+$/)?.[0]?.toLowerCase() ?? "";
        if (!supportedExtensions.has(extension)) {
          failures.push(`${file.name}: unsupported format.`);
          continue;
        }
        if (file.size < 256 || file.size > 12 * 1024 * 1024) {
          failures.push(`${file.name}: file size must be between 256 bytes and 12 MB.`);
          continue;
        }

        try {
          const arrayBuffer = await file.arrayBuffer();
          const base64 = arrayBufferToBase64(arrayBuffer);
          await desktopFontsApi.import({
            fileName: file.name,
            contentBase64: base64,
            // When importing a pack, preserve each filename as its own picker family
            // so Regular, Outline and Rough variants do not overwrite one another.
            family: requestedFamily || file.name.replace(/\\.[^.]+$/, ''),
          });
          importedNames.push(file.name);
        } catch (error) {
          failures.push(`${file.name}: ${error instanceof Error ? error.message : "import failed"}`);
        }
      }

      if (importedNames.length > 0) {
        await loadRenderFontCatalog();
        onImportSuccess(
          importedNames.length === 1
            ? `Font "${importedNames[0]}" imported successfully.`
            : `${importedNames.length} font files imported successfully.`,
        );
      }

      if (failures.length > 0) {
        const summary = importedNames.length > 0
          ? `Imported ${importedNames.length} font file(s); some files could not be imported. `
          : "No font files were imported. ";
        setFontCatalogError(summary + failures.join(" "));
      }
    } finally {
      setFontCatalogImporting(false);
    }
  }, [loadRenderFontCatalog, onImportSuccess]);

  useEffect(() => {
    void loadRenderFontCatalog();
  }, [loadRenderFontCatalog]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      loadRequestIdRef.current += 1;
      clearRegisteredCustomFontFaces();
    };
  }, [clearRegisteredCustomFontFaces]);

  const availableRenderFonts = useMemo(() => buildFontCatalog({
    osFamilies: renderFontCatalog.system,
    customFamilies: renderFontCatalog.custom.map((fontEntry) => fontEntry.family),
    fallbackFamilies: getFontCatalogFallbackFamilies(),
  }), [renderFontCatalog.custom, renderFontCatalog.system]);

  useEffect(() => {
    publishFontCatalog(availableRenderFonts);
  }, [availableRenderFonts]);

  return {
    availableRenderFonts,
    renderFontCatalog,
    fontCatalogLoading,
    fontCatalogImporting,
    fontCatalogError,
    renderFontRefreshToken,
    loadRenderFontCatalog,
    handleRenderFontImport,
  };
}
