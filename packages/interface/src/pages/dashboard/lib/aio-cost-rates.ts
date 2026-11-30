
const RATES_STORAGE_KEY = 'koma.aio.costRates';
const MONTHLY_USAGE_STORAGE_PREFIX = 'aian.aio.estimated-cloud-spend.';

export interface AioCostRateSettings {
  ocrPerImage: number;
  translationPer1kTokens: number;
  threshold: number;
  maxOutputTokens: number;
  /** Estimated monthly cloud spend ceiling in USD; zero disables the guard. */
  monthlyBudgetUsd: number;
}

export const DEFAULT_AIO_COST_RATES: AioCostRateSettings = {
  ocrPerImage: 0,
  translationPer1kTokens: 0,
  threshold: 0,
  maxOutputTokens: 4096,
  monthlyBudgetUsd: 0,
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const asNonNegativeNumber = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? value
    : fallback;

export function loadAioCostRates(): AioCostRateSettings {
  if (typeof window === 'undefined') {
    return DEFAULT_AIO_COST_RATES;
  }
  const raw = localStorage.getItem(RATES_STORAGE_KEY);
  if (raw === null) {
    return DEFAULT_AIO_COST_RATES;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      return DEFAULT_AIO_COST_RATES;
    }
    return {
      ocrPerImage: asNonNegativeNumber(
        parsed['ocrPerImage'],
        DEFAULT_AIO_COST_RATES.ocrPerImage,
      ),
      translationPer1kTokens: asNonNegativeNumber(
        parsed['translationPer1kTokens'],
        DEFAULT_AIO_COST_RATES.translationPer1kTokens,
      ),
      threshold: asNonNegativeNumber(
        parsed['threshold'],
        DEFAULT_AIO_COST_RATES.threshold,
      ),
      maxOutputTokens: asNonNegativeNumber(
        parsed['maxOutputTokens'],
        DEFAULT_AIO_COST_RATES.maxOutputTokens,
      ),
      monthlyBudgetUsd: asNonNegativeNumber(
        parsed['monthlyBudgetUsd'],
        DEFAULT_AIO_COST_RATES.monthlyBudgetUsd,
      ),
    };
  } catch (error) {
    console.error('[aio-cost-rates] stored settings unreadable', error);
    return DEFAULT_AIO_COST_RATES;
  }
}

export function saveAioCostRates(settings: AioCostRateSettings): void {
  if (typeof window === 'undefined') {
    return;
  }
  localStorage.setItem(RATES_STORAGE_KEY, JSON.stringify(settings));
}

export function getAioSpendMonthKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function loadMonthlyAioEstimatedSpend(date: Date = new Date()): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(
      `${MONTHLY_USAGE_STORAGE_PREFIX}${getAioSpendMonthKey(date)}`,
    );
    if (raw === null) return 0;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : 0;
  } catch {
    return 0;
  }
}

/** Records the run's estimate at confirmation time; this is not provider billing data. */
export function recordMonthlyAioEstimatedSpend(
  amountUsd: number,
  date: Date = new Date(),
): number {
  const amount = asNonNegativeNumber(amountUsd, 0);
  const next = loadMonthlyAioEstimatedSpend(date) + amount;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        `${MONTHLY_USAGE_STORAGE_PREFIX}${getAioSpendMonthKey(date)}`,
        String(next),
      );
    } catch {
      // Never block a translation run if local usage storage is unavailable.
    }
  }
  return next;
}
