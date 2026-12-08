import { useCallback, useMemo, useState } from "react";

const MODEL_FAVORITES_STORAGE_KEY = "aian-studio.model-favorites.v1";
const EMPTY_FAVORITES: readonly string[] = [];

const readFavorites = (): readonly string[] => {
  if (typeof window === "undefined") return EMPTY_FAVORITES;
  try {
    const raw = window.localStorage.getItem(MODEL_FAVORITES_STORAGE_KEY);
    if (!raw) return EMPTY_FAVORITES;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY_FAVORITES;
    return Array.from(new Set(parsed.filter((value): value is string =>
      typeof value === "string" && value.trim().length > 0,
    )));
  } catch {
    return EMPTY_FAVORITES;
  }
};

/** Local per-install model pins. These never alter model configuration or downloads. */
export const useModelFavorites = () => {
  const [favorites, setFavorites] = useState<readonly string[]>(readFavorites);

  const isFavorite = useCallback(
    (modelId: string): boolean => favorites.includes(modelId),
    [favorites],
  );

  const toggleFavorite = useCallback((modelId: string): void => {
    const normalized = modelId.trim();
    if (!normalized) return;
    const next = favorites.includes(normalized)
      ? favorites.filter((id) => id !== normalized)
      : [...favorites, normalized];
    setFavorites(next);
    try {
      window.localStorage.setItem(MODEL_FAVORITES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // The current session still retains the pinned model if storage is unavailable.
    }
  }, [favorites]);

  return useMemo(
    () => ({ favorites, isFavorite, toggleFavorite }),
    [favorites, isFavorite, toggleFavorite],
  );
};

export const sortModelsWithFavoritesFirst = <T,>(
  entries: readonly T[],
  getModelId: (entry: T) => string,
  favorites: readonly string[],
): T[] => {
  const favoriteIds = new Set(favorites);
  return entries
    .map((entry, index) => ({ entry, index, favorite: favoriteIds.has(getModelId(entry)) }))
    .sort((left, right) => Number(right.favorite) - Number(left.favorite) || left.index - right.index)
    .map(({ entry }) => entry);
};
