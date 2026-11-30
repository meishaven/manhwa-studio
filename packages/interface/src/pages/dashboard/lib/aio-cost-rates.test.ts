import { afterEach, describe, expect, it } from 'vitest';

import {
  getAioSpendMonthKey,
  loadAioCostRates,
  loadMonthlyAioEstimatedSpend,
  recordMonthlyAioEstimatedSpend,
  saveAioCostRates,
} from './aio-cost-rates';

afterEach(() => {
  localStorage.clear();
});

describe('AIO cloud cost preferences', () => {
  it('loads older rate settings without a monthly budget', () => {
    localStorage.setItem('koma.aio.costRates', JSON.stringify({
      ocrPerImage: 0.01,
      translationPer1kTokens: 0.02,
      threshold: 1,
      maxOutputTokens: 2048,
    }));
    expect(loadAioCostRates().monthlyBudgetUsd).toBe(0);
  });

  it('persists the monthly budget alongside existing rates', () => {
    saveAioCostRates({
      ocrPerImage: 0.01,
      translationPer1kTokens: 0.02,
      threshold: 1,
      maxOutputTokens: 2048,
      monthlyBudgetUsd: 12,
    });
    expect(loadAioCostRates().monthlyBudgetUsd).toBe(12);
  });

  it('records estimated spend per local calendar month', () => {
    const date = new Date(2026, 10, 30);
    expect(getAioSpendMonthKey(date)).toBe('2026-11');
    expect(loadMonthlyAioEstimatedSpend(date)).toBe(0);
    expect(recordMonthlyAioEstimatedSpend(1.25, date)).toBe(1.25);
    expect(recordMonthlyAioEstimatedSpend(0.75, date)).toBe(2);
    expect(loadMonthlyAioEstimatedSpend(date)).toBe(2);
    expect(loadMonthlyAioEstimatedSpend(new Date(2026, 11, 1))).toBe(0);
  });
});
