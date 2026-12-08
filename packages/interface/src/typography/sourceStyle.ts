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

const normalizeFontTokens = (value: string): string => value
  .replace(/\.(otf|ttf|woff2?)$/i, "")
  .replace(/([a-z])([A-Z])/g, "$1 $2")
  .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2")
  .replace(/[._-]+/g, " ")
  .toLocaleLowerCase();

const stripWeight = (value: string): string => normalizeFontTokens(value)
  .replace(/\.(otf|ttf|woff2?)\b/gi, " ")
  .replace(/\b(?:extra|semi|demi|ultra)\s*bold\b|\b(?:bold|heavy|black|medium|regular|normal|light|thin|italic|oblique|book)\b|粗体|粗體|太字|굵게|두껍게|볼드|진하게|斜体|斜體|イタリック|기울임|이탤릭/giu, " ")
  .replace(/[^\p{L}\p{N}]+/gu, " ")
  .trim()
  .replace(/\s+/g, "");

const sourceWeight = (candidateNames: readonly string[]): { bold?: boolean; italic?: boolean } => {
  for (const name of candidateNames) {
    const normalized = normalizeFontTokens(name);
    const bold = /\b(?:bold|heavy|black|demi|semi|extra\s*bold|ultra\s*bold)\b|粗体|粗體|太字|굵게|두껍게|볼드|진하게/.test(normalized);
    const regular = /\b(?:regular|normal|light|thin|book|medium|roman|upright)\b|常规|常規|보통|기본/.test(normalized);
    const italic = /\b(?:italic|oblique)\b|斜体|斜體|イタリック|기울임|이탤릭/.test(normalized);
    const upright = /\b(?:regular|normal|roman|upright)\b|常规|常規|보통|기본/.test(normalized);
    if (bold || regular || italic || upright) {
      return {
        ...(bold ? { bold: true } : regular ? { bold: false } : {}),
        ...(italic ? { italic: true } : bold || regular || upright ? { italic: false } : {}),
      };
    }
  }
  return {};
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
  const rankedCandidates = prediction.font_candidates ?? [];
  const inferredWeight = sourceWeight(
    rankedCandidates.slice(0, 5).map((candidate) => candidate.name ?? ""),
  );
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
  const hasDistinctStroke =
    Number.isFinite(strokeWidth) &&
    strokeWidth > 0.6 &&
    outlineColor.toLowerCase() !== textColor.toLowerCase();
  // Many webtoon faces (including the pink/white lettering in the supplied
  // example) use a soft halo around the hard outline. The classifier returns
  // the source stroke colour and width, so reuse that as a subtle zero-offset
  // glow rather than leaving the translated text with a plain dark outline.
  const sourceGlow = hasDistinctStroke
    ? {
        shadowEnabled: true,
        shadowColor: outlineColor,
        shadowFillCssValue: outlineColor,
        shadowGradientEnabled: false,
        shadowOpacity: 0.58,
        shadowBlur: Math.max(2, Math.min(12, strokeWidth * 1.35)),
        shadowOffsetX: 0,
        shadowOffsetY: 0,
      }
    : {
        shadowEnabled: false,
        shadowOpacity: 0,
        shadowBlur: 0,
        shadowOffsetX: 0,
        shadowOffsetY: 0,
      };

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
    ...sourceGlow,
  };
};

export const letteringPaletteForBackground = (
  rgb: readonly [number, number, number],
): Partial<RenderTextStyle> => {
  const channels = rgb.map((value) => {
    const channel = Math.max(0, Math.min(255, value)) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];

  const [red, green, blue] = rgb.map((value) => Math.max(0, Math.min(255, value)) / 255);
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  let hue = 0;
  if (delta > 0) {
    if (max === red) hue = 60 * (((green - blue) / delta) % 6);
    else if (max === green) hue = 60 * ((blue - red) / delta + 2);
    else hue = 60 * ((red - green) / delta + 4);
  }
  hue = (hue + 360) % 360;
  const saturation = max === 0 ? 0 : delta / (1 - Math.abs(2 * ((max + min) / 2) - 1));
  const hueSaturation = Math.max(18, Math.min(72, Math.round(saturation * 72 + 16)));
  const hsl = (h: number, s: number, l: number): string =>
    `hsl(${Math.round((h + 360) % 360)} ${Math.round(s)}% ${Math.round(l)}%)`;

  // Use the bubble's hue for a restrained highlight/gradient, but move the
  // fill far away from the sampled luminance so the lettering stays readable.
  const lightBubble = luminance >= 0.42;
  const gradientStart = hsl(
    hue,
    lightBubble ? Math.min(48, hueSaturation * 0.55) : Math.min(38, hueSaturation * 0.42),
    98,
  );
  const gradientEnd = hsl(
    hue,
    lightBubble ? hueSaturation : Math.min(58, hueSaturation),
    lightBubble ? 86 : 88,
  );
  const outline = lightBubble
    ? hsl(hue, Math.min(90, hueSaturation + 18), 18)
    : hsl(hue + 8, Math.min(90, hueSaturation + 18), 62);
  const shadow = lightBubble
    ? hsl(hue, Math.min(88, hueSaturation + 10), 10)
    : hsl(hue, Math.min(90, hueSaturation + 12), 6);

  return {
    color: gradientStart,
    fillCssValue: `linear-gradient(180deg, ${gradientStart} 0%, ${gradientEnd} 100%)`,
    gradientEnabled: true,
    gradientStartColor: gradientStart,
    gradientEndColor: gradientEnd,
    gradientAngle: 180,
    detectGradient: false,
    outlineColor: outline,
    outlineOpacity: 1,
    outlineWidth: lightBubble ? 3.2 : 2.4,
    shadowEnabled: true,
    shadowColor: shadow,
    shadowFillCssValue: shadow,
    shadowGradientEnabled: false,
    shadowOpacity: 0.3,
    shadowBlur: 2,
    shadowOffsetX: 0,
    shadowOffsetY: 1,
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
  const darkContrast = (luminance + 0.05) / (0.007 + 0.05);
  const lightContrast = 1.05 / (luminance + 0.05);
  return darkContrast >= lightContrast
    ? { fill: "#17131a", outline: "#ffffff", outlineWidth: 2 }
    : { fill: "#ffffff", outline: "#17131a", outlineWidth: 2 };
};
