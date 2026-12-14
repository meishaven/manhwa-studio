import { describe, expect, it } from "vitest";
import {
  applySourceFontPrediction,
  contrastPaletteForBackground,
  inferSourceLetterPalette,
  letteringPaletteForBackground,
  rgbToHex,
} from "./sourceStyle";
import type { RenderTextStyle } from "./renderStyle";

const style = {
  fontFamily: "Arial",
  fontSize: 160,
  minFontSize: 6,
  autoFontSize: true,
  lineSpacing: 1,
  textOrientation: "horizontal",
  textPathMode: "normal",
  circularRadiusScale: 0.78,
  circularStartAngle: -90,
  circularLetterSpacing: 1,
  rotation: 0,
  skewX: 0,
  skewY: 0,
  alignment: "center",
  bold: false,
  italic: false,
  uppercase: false,
  underline: false,
  opacity: 1,
  shadowEnabled: false,
  shadowColor: "#000000",
  shadowGradientEnabled: false,
  shadowGradientStartColor: "#000000",
  shadowGradientEndColor: "#000000",
  shadowGradientAngle: 90,
  shadowOpacity: 1,
  shadowBlur: 0,
  shadowOffsetX: 0,
  shadowOffsetY: 0,
  color: "#111111",
  fillCssValue: "#111111",
  gradientEnabled: false,
  gradientStartColor: "#111111",
  gradientEndColor: "#111111",
  gradientAngle: 90,
  detectGradient: true,
  hyphenationEnabled: false,
  outlineColor: "#ffffff",
  outlineOpacity: 1,
  outlineWidth: 2,
  textEffectPreset: "none",
  textEffectIntensity: 1,
} as RenderTextStyle;

describe("source lettering style", () => {
  it("copies weight, direction, color, outline and a matching installed face", () => {
    const result = applySourceFontPrediction(style, {
      text_color: [22, 23, 24],
      stroke_color: [250, 249, 248],
      stroke_width_px: 4.5,
      font_size_px: 72,
      line_height: 1.18,
      angle_degrees: -3,
      direction: "horizontal",
      font_candidates: [{ name: "Adobe/CJK/SourceHanSans-Bold.otf", probability: 0.7 }],
    }, ["Arial", "Source Han Sans"]);

    expect(result.fontFamily).toBe("Source Han Sans");
    expect(result.bold).toBe(true);
    expect(result.color).toBe("#161718");
    expect(result.outlineColor).toBe("#faf9f8");
    expect(result.outlineWidth).toBe(4.5);
    expect(result.shadowEnabled).toBe(true);
    expect(result.shadowColor).toBe("#faf9f8");
    expect(result.fontSize).toBe(72);
    expect(result.rotation).toBe(-3);
  });

  it("matches Korean family names and Korean bold cues", () => {
    const result = applySourceFontPrediction(style, {
      font_candidates: [{ name: "Microsoft/맑은 고딕 굵게.otf", probability: 0.9 }],
    }, ["맑은 고딕", "Arial"]);
    expect(result.fontFamily).toBe("맑은 고딕");
    expect(result.bold).toBe(true);
  });

  it("recognizes compact and combined font-weight labels", () => {
    const semiBold = applySourceFontPrediction(style, {
      font_candidates: [{ name: "fonts/SourceHanSansKR-SemiBold.otf", probability: 0.9 }],
    }, ["Source Han Sans KR"]);
    expect(semiBold.bold).toBe(true);
    expect(semiBold.fontFamily).toBe("Source Han Sans KR");

    const boldItalic = applySourceFontPrediction(style, {
      font_candidates: [{ name: "comic/BobbyJones-BoldItalic.ttf", probability: 0.9 }],
    }, ["Arial"]);
    expect(boldItalic.bold).toBe(true);
    expect(boldItalic.italic).toBe(true);
  });

  it("uses the next source candidate when the top candidate is not installed", () => {
    const result = applySourceFontPrediction(style, {
      font_candidates: [
        { name: "Unknown/ComicTypeface-Bold.otf", probability: 0.8 },
        { name: "Adobe/CJK/SourceHanSans.otf", probability: 0.2 },
      ],
    }, ["Arial", "Source Han Sans"]);
    expect(result.fontFamily).toBe("Source Han Sans");
  });

  it("keeps the selected family when no matching source font is installed", () => {
    const result = applySourceFontPrediction(style, {
      font_candidates: [{ name: "Unknown/ComicTypeface-Bold.otf" }],
    }, ["Arial", "Verdana"]);
    expect(result.fontFamily).toBe("Arial");
    expect(result.bold).toBe(true);
  });

  it("chooses dark text on a light bubble and light text on a dark background", () => {
    expect(contrastPaletteForBackground([250, 240, 235]).fill).toBe("#17131a");
    expect(contrastPaletteForBackground([18, 20, 24]).fill).toBe("#ffffff");
  });

  it("uses the strongest black-or-white contrast on mid-tone backgrounds", () => {
    expect(contrastPaletteForBackground([128, 128, 128]).fill).toBe("#17131a");
    expect(contrastPaletteForBackground([96, 96, 96]).fill).toBe("#ffffff");
  });

  it("builds a readable hue-matched gradient finish for light and dark bubbles", () => {
    const light = letteringPaletteForBackground([247, 190, 208]);
    expect(light.gradientEnabled).toBe(true);
    expect(light.fillCssValue).toContain("linear-gradient(180deg");
    expect(light.gradientStartColor).toContain("hsl(");
    expect(light.outlineOpacity).toBe(1);
    expect(light.outlineWidth).toBeGreaterThan(2);
    expect(light.shadowEnabled).toBe(true);

    const dark = letteringPaletteForBackground([24, 35, 58]);
    expect(dark.gradientEnabled).toBe(true);
    expect(dark.fillCssValue).toContain("linear-gradient(180deg");
    expect(dark.outlineColor).toContain("hsl(");
    expect(dark.shadowEnabled).toBe(true);
  });

  it("recovers a pale source-letter fill and coloured outline from the glyph pixels", () => {
    const foreground = [
      ...Array.from({ length: 40 }, () => [250, 245, 248] as const),
      ...Array.from({ length: 24 }, () => [222, 112, 150] as const),
    ];
    const background = Array.from({ length: 40 }, () => [247, 211, 224] as const);
    const palette = inferSourceLetterPalette(foreground, background);

    expect(palette).not.toBeNull();
    expect(palette?.fill).toBe("#faf5f8");
    expect(palette?.outline).toBe("#de7096");
    expect(palette?.outlineWidth).toBeGreaterThan(0);
  });

  it("rejects colours already present in a patterned bubble background", () => {
    const background = [
      ...Array.from({ length: 18 }, () => [247, 211, 224] as const),
      ...Array.from({ length: 18 }, () => [238, 196, 211] as const),
      ...Array.from({ length: 18 }, () => [225, 180, 200] as const),
      ...Array.from({ length: 18 }, () => [210, 160, 185] as const),
    ];
    const foreground = [
      ...Array.from({ length: 80 }, () => [210, 160, 185] as const),
      ...Array.from({ length: 46 }, () => [250, 245, 248] as const),
      ...Array.from({ length: 26 }, () => [222, 112, 150] as const),
    ];

    const palette = inferSourceLetterPalette(foreground, background);

    expect(palette?.fill).toBe("#faf5f8");
    expect(palette?.outline).toBe("#de7096");
    expect(palette?.outlineWidth).toBeGreaterThan(0);
  });

  it("keeps a separately supported shadow colour distinct from the outline", () => {
    const foreground = [
      ...Array.from({ length: 90 }, () => [20, 20, 22] as const),
      ...Array.from({ length: 32 }, () => [230, 90, 140] as const),
      ...Array.from({ length: 18 }, () => [120, 60, 100] as const),
    ];
    const background = Array.from({ length: 40 }, () => [247, 190, 208] as const);
    const palette = inferSourceLetterPalette(foreground, background);
    expect(palette?.fill).toBe("#141416");
    expect(palette?.outline).toBe("#e65a8c");
    expect(palette?.shadow).toBe("#783c64");
  });

  it("does not mistake sparse high-contrast noise for a letter outline", () => {
    const foreground = [
      ...Array.from({ length: 60 }, () => [250, 245, 248] as const),
      ...Array.from({ length: 2 }, () => [20, 220, 30] as const),
    ];
    const background = Array.from({ length: 24 }, () => [247, 211, 224] as const);

    const palette = inferSourceLetterPalette(foreground, background);

    expect(palette?.fill).toBe("#faf5f8");
    expect(palette?.outlineWidth).toBe(0);
  });

  it("returns no source palette when the crop has no useful foreground contrast", () => {
    const sameColour = Array.from({ length: 30 }, () => [242, 220, 228] as const);
    expect(inferSourceLetterPalette(sameColour, sameColour)).toBeNull();
  });

  it("normalizes RGB values to hex safely", () => {
    expect(rgbToHex([255, 12, 0], "#000000")).toBe("#ff0c00");
    expect(rgbToHex(undefined, "#123456")).toBe("#123456");
  });
});
