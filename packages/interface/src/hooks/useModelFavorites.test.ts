// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { sortModelsWithFavoritesFirst, useModelFavorites } from "./useModelFavorites";

describe("model favorites", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("pins and unpins model IDs persistently", () => {
    const { result, unmount } = renderHook(() => useModelFavorites());

    act(() => result.current.toggleFavorite("qwen-2.5"));
    expect(result.current.isFavorite("qwen-2.5")).toBe(true);
    expect(JSON.parse(window.localStorage.getItem("aian-studio.model-favorites.v1") ?? "[]"))
      .toEqual(["qwen-2.5"]);

    unmount();
    const restored = renderHook(() => useModelFavorites());
    expect(restored.result.current.isFavorite("qwen-2.5")).toBe(true);

    act(() => restored.result.current.toggleFavorite("qwen-2.5"));
    expect(restored.result.current.isFavorite("qwen-2.5")).toBe(false);
  });

  it("keeps pinned models first without reordering other entries", () => {
    const entries = [
      { id: "ocr-a" },
      { id: "translate-b" },
      { id: "ocr-c" },
      { id: "translate-d" },
    ];
    const sorted = sortModelsWithFavoritesFirst(entries, (entry) => entry.id, ["translate-d", "ocr-c"]);
    expect(sorted.map((entry) => entry.id)).toEqual([
      "ocr-c",
      "translate-d",
      "ocr-a",
      "translate-b",
    ]);
  });

  it("ignores malformed storage and empty model IDs", () => {
    window.localStorage.setItem("aian-studio.model-favorites.v1", "{bad");
    const { result } = renderHook(() => useModelFavorites());
    expect(result.current.favorites).toEqual([]);

    act(() => result.current.toggleFavorite("  "));
    expect(result.current.favorites).toEqual([]);
  });
});
