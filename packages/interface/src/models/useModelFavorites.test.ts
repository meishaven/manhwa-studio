import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useModelFavorites } from "./useModelFavorites";

describe("useModelFavorites", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("persists favorites across hook mounts and toggles them off", () => {
    const first = renderHook(() => useModelFavorites());
    expect(first.result.current.isFavorite("got_ocr2")).toBe(false);

    act(() => first.result.current.toggleFavorite("got_ocr2"));
    expect(first.result.current.isFavorite("got_ocr2")).toBe(true);
    expect(JSON.parse(window.localStorage.getItem("aian-studio.model-favorites.v1") ?? "[]"))
      .toEqual(["got_ocr2"]);

    first.unmount();
    const second = renderHook(() => useModelFavorites());
    expect(second.result.current.isFavorite("got_ocr2")).toBe(true);

    act(() => second.result.current.toggleFavorite("got_ocr2"));
    expect(second.result.current.isFavorite("got_ocr2")).toBe(false);
  });

  it("deduplicates stored IDs and ignores invalid values", () => {
    window.localStorage.setItem(
      "aian-studio.model-favorites.v1",
      JSON.stringify(["got_ocr2", "got_ocr2", null, 7, "  qwen2_5_vl_3b  "]),
    );
    const { result } = renderHook(() => useModelFavorites());
    expect(result.current.favoriteModelIds).toEqual(["got_ocr2", "qwen2_5_vl_3b"]);
  });
});
