import type { GpuStagePreferences } from '@/hooks/useAioSingleImageProcessor';
import type { AioStageSelection } from '@/types/aioModelPresets';
import { reportAioEvent } from '@/pages/dashboard/lib/aio-observability';
import {
  aioModelPresetStateV2Schema,
  type AioModelPresetStateV2,
} from '@/types/aioModelPresets';
import { loadPresetState } from '@/utils/aioModelPresets';

export const GPU_STAGES_STORAGE_KEY = 'koma-aio-gpu-stages';
export const AIO_STAGE_SELECTION_STORAGE_KEY = 'aian-aio-stage-selection-v1';

const AIO_STAGE_SELECTION_KEYS = [
  'detectText',
  'recognizeText',
  'getTranslations',
  'segmentText',
  'cleanImage',
] as const;

const GPU_STAGE_KEYS = [
  'detectText',
  'recognizeText',
  'segmentText',
  'cleanImage',
] as const;

const parseGpuStagePreferences = (
  value: unknown,
): GpuStagePreferences | null => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const preferences = {} as GpuStagePreferences;
  for (const key of GPU_STAGE_KEYS) {
    const entry = record[key];
    if (entry !== undefined && typeof entry !== 'boolean') {
      return null;
    }
    preferences[key] = typeof entry === 'boolean' ? entry : true;
  }
  return preferences;
};

export function readAioStorage(key: string): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return window.localStorage.getItem(key);
  } catch {
    reportAioEvent('storage-read-failed');
    return null;
  }
}

export function writeAioStorage(key: string, value: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(key, value);
  } catch {
    reportAioEvent('storage-write-failed');
  }
}

function parseStoredAioStageSelection(value: unknown): Partial<AioStageSelection> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const selection: Partial<AioStageSelection> = {};

  for (const key of AIO_STAGE_SELECTION_KEYS) {
    const modelKey = record[key];
    // Older app versions may have written only the stages that were
    // configured at the time. Ignore absent/invalid entries and retain every
    // valid saved choice; loadAioStageSelection fills missing stages from the
    // current defaults instead of discarding the whole preference record.
    if (typeof modelKey !== 'string' || modelKey.trim().length === 0) {
      continue;
    }
    selection[key] = modelKey.trim();
  }

  return Object.keys(selection).length > 0 ? selection : null;
}

export function hasSavedAioStageSelection(): boolean {
  const saved = readAioStorage(AIO_STAGE_SELECTION_STORAGE_KEY);
  if (saved === null) return false;

  try {
    return parseStoredAioStageSelection(JSON.parse(saved)) !== null;
  } catch {
    reportAioEvent('storage-validation-failed');
    return false;
  }
}

export function loadAioStageSelection(
  fallback: AioStageSelection,
): AioStageSelection {
  const saved = readAioStorage(AIO_STAGE_SELECTION_STORAGE_KEY);
  if (saved === null) return { ...fallback };

  try {
    const selection = parseStoredAioStageSelection(JSON.parse(saved));
    return selection === null ? { ...fallback } : { ...fallback, ...selection };
  } catch {
    reportAioEvent('storage-validation-failed');
    return { ...fallback };
  }
}

export function loadGpuStagePreferences(): GpuStagePreferences {
  const defaults = parseGpuStagePreferences({});
  if (defaults === null) {
    throw new Error('Unable to build the default GPU stage preferences.');
  }

  const saved = readAioStorage(GPU_STAGES_STORAGE_KEY);

  if (saved === null) {
    return defaults;
  }

  try {
    const preferences = parseGpuStagePreferences(JSON.parse(saved));
    if (preferences !== null) {
      return preferences;
    }
  } catch {
    reportAioEvent('storage-validation-failed');
    return defaults;
  }

  reportAioEvent('storage-validation-failed');
  return defaults;
}

export function loadValidatedPresetState(): AioModelPresetStateV2 {
  try {
    const result = aioModelPresetStateV2Schema.safeParse(loadPresetState());

    if (result.success) {
      return result.data;
    }
  } catch {
    reportAioEvent('storage-read-failed');
  }

  reportAioEvent('storage-validation-failed');

  return {
    version: 2,
    presets: [],
    activePresetBySourceLanguage: {},
  };
}
