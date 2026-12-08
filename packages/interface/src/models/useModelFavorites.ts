import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const MODEL_FAVORITES_STORAGE_KEY = "aian-studio.model-favorites.v1";

const readStoredModelFavorites = (): string[] => {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(MODEL_FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(new Set(parsed.filter((value): value is string =>
      typeof value === "string" && value.trim().length > 0,
    ).map((value) => value.trim())));
  } catch {
    return [];
  }
};

export interface UseModelFavoritesResult {
  favoriteModelIds: readonly string[];
  isFavorite: (modelId: string) => boolean;
  toggleFavorite: (modelId: string) => void;
}

export const useModelFavorites = (): UseModelFavoritesResult => {
  const [favoriteModelIds, setFavoriteModelIds] = useState<string[]>(readStoredModelFavorites);
  const favoriteIdsRef = useRef(favoriteModelIds);

  useEffect(() => {
    favoriteIdsRef.current = favoriteModelIds;
  }, [favoriteModelIds]);

  const isFavorite = useCallback((modelId: string): boolean =>
    favoriteModelIds.includes(modelId), [favoriteModelIds]);

  const toggleFavorite = useCallback((modelId: string): void => {
    const normalized = modelId.trim();
    if (!normalized) return;
    const current = favoriteIdsRef.current;
    const next = current.includes(normalized)
      ? current.filter((value) => value !== normalized)
      : [...current, normalized];
    favoriteIdsRef.current = next;
    setFavoriteModelIds(next);
    try {
      window.localStorage.setItem(MODEL_FAVORITES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // The current session still keeps the favorite when storage is unavailable.
    }
  }, []);

  return useMemo(() => ({
    favoriteModelIds,
    isFavorite,
    toggleFavorite,
  }), [favoriteModelIds, isFavorite, toggleFavorite]);
};
