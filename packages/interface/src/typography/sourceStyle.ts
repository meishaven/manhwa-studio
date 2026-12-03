import type { RenderTextStyle } from "./renderStyle";

export interface SourceFontCandidate {
  name?: string;
  probability?: number;
  language?: string | null;
  serif?: boolean;
}

export interface SourceFontStylePrediction {
  text_color?: [number, number, number];
  stroke_color?: [number, number, number];
  stroke_width_px?: number;
  font_size_px?: number;
  line_height?: number;
  angle_degrees?: number;
  direction?: "horizontal" | "vertical";
  font_candidates?: SourceFontCandidate[];
}

export const rgbToHex = (rgb: readonly number[] | undefined, fallback: string): string => {
  if (!rgb || rgb.length < 3 || !rgb.every((channel) => Number.isFinite(channel))) return fallback;
  return `#${rgb.slice(0, 3).map((channel) => Math.round(Math.max(0, Math.min(255, channel)))
    .toString(16).padStart(2, "0")).join("")}`;
};

const stripWeight = (value: string): string => value
  .replace(/\.(otf|ttf|woff2?)$/i, "")
  .replace(/\s+\d+(?:\.\d+)*$/i, "")
  .replace(/\b(extra\s*bold|semi\s*bold|demi\s*bold|bold|heavy|black|medium|regular|normal|light|thin|italic|oblique)\b|粗体|粗體|黑体|黑體|太字|굵게|두껍게|볼드|진하게|斜体|斜體|イタリック|기울임|이탤릭/giu, " ")
  .replace(/[-_]+/g, " ")
  .replace(/[^\p{L}\p{N}]+/gu, " ")
  .trim()
  .toLocaleLowerCase()
  .replace(/\s+/g, "");

const sourceWeight = (name: string): { bold?: boolean; italic?: boolean } => {
  const lower = name.toLowerCase();
  const bold = /\b(bold|heavy|black|demi|semi|extrabold)\b|粗体|粗體|黑体|黑體|太字|굵게|두껍게|볼드|진하게/.test(lower);
  const regular = /\b(regular|normal|light|thin|book)\b|常规|常規|보통|기본/.test(lower);
  const italic = /\b(italic|oblique)\b|斜体|斜體|イタリック|기울임|이탤릭/.test(lower);
  return {
    ...(bold ? { bold: true } : regular ? { bold: false } : {}),
    ...(italic ? { italic: true } : {}),
  };
};

const matchInstalledFamily = (
  candidateName: string | undefined,
  availableFonts: readonly string[],
): string | undefined => {
  if (!candidateName) return undefined;
  const leaf = candidateName.split(/[\\/]/).pop() ?? candidateName;
  const target = stripWeight(leaf);
  if (!target) return undefined;

  const ranked = availableFonts
    .map((family) => ({ family, normalized: stripWeight(family) }))
    .filter((entry) => entry.normalized.length > 0)
    .map((entry) => ({
      ...entry,
      score: entry.normalized === target
        ? 0
        : entry.normalized.includes(target) || target.includes(entry.normalized)
          ? Math.abs(entry.normalized.length - target.length) + 1
          : Number.POSITIVE_INFINITY,
    }))
    .sort((left, right) => left.score - right.score);
  return ranked[0] && Number.isFinite(ranked[0].score) ? ranked[0].family : undefined;
};

/**
 * Copy the detectable source lettering traits onto the translated overlay.
 * A font family is changed only when a matching face is actually installed.
 */
export const applySourceFontPrediction = (
  current: RenderTextStyle,
  prediction: SourceFontStylePrediction,
  availableFonts: readonly string[],
): RenderTextStyle => {
  const topCandidate = prediction.font_candidates?.[0];
  const inferredWeight = sourceWeight(topCandidate?.name ?? "");
  // Prefer the highest-ranked candidate that is actually installed. This
  // avoids leaving the user's current face in place when candidate #1 is
  // absent but candidate #2 is available on the machine.
  const matchedFamily = (prediction.font_candidates ?? [])
    .map((candidate) => matchInstalledFamily(candidate.name, availableFonts))
    .find((family): family is string => Boolean(family));
  const textColor = rgbToHex(prediction.text_color, current.color);
  const outlineColor = rgbToHex(prediction.stroke_color, current.outlineColor);
  const pageSize = Number(prediction.font_size_px);
  const strokeWidth = Number(prediction.stroke_width_px);
  const lineHeight = Number(prediction.line_height);
  const rotation = Number(prediction.angle_degrees);

  return {
    ...current,
    ...(matchedFamily ? { fontFamily: matchedFamily } : {}),
    ...(inferredWeight.bold !== undefined ? { bold: inferredWeight.bold } : {}),
    ...(inferredWeight.italic !== undefined ? { italic: inferredWeight.italic } : {}),
    ...(Number.isFinite(pageSize) && pageSize > 0
      ? { fontSize: Math.max(12, Math.min(420, Math.round(pageSize))) }
      : {}),
    ...(Number.isFinite(lineHeight) && lineHeight > 0
      ? { lineSpacing: Math.max(0.65, Math.min(2.5, lineHeight)) }
      : {}),
    ...(Number.isFinite(rotation)
      ? { rotation: Math.max(-180, Math.min(180, rotation)) }
      : {}),
    ...(prediction.direction
      ? { textOrientation: prediction.direction }
      : {}),
    color: textColor,
    fillCssValue: textColor,
    gradientEnabled: false,
    detectGradient: false,
    outlineColor,
    outlineOpacity: 1,
    ...(Number.isFinite(strokeWidth)
      ? { outlineWidth: Math.max(0, Math.min(20, strokeWidth)) }
      : {}),
  };
};

export const contrastPaletteForBackground = (
  rgb: readonly [number, number, number],
): { fill: string; outline: string; outlineWidth: number } => {
  const channels = rgb.map((value) => {
    const channel = Math.max(0, Math.min(255, value)) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  return luminance > 0.46
    ? { fill: "#17131a", outline: "#ffffff", outlineWidth: 3 }
    : { fill: "#ffffff", outline: "#17131a", outlineWidth: 3 };
};
