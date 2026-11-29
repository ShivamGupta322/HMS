import { percentChange, percentOf } from './percent-change';

describe('percentChange', () => {
  it('computes increases and decreases vs the previous period', () => {
    expect(percentChange(120, 100)).toBe(20);
    expect(percentChange(85, 100)).toBe(-15);
    expect(percentChange(0, 50)).toBe(-100);
  });

  it('rounds to one decimal place', () => {
    expect(percentChange(73, 63)).toBe(15.9); // 15.873...
    expect(percentChange(50, 52)).toBe(-3.8); // -3.846...
    expect(percentChange(1, 3)).toBe(-66.7);
  });

  it('returns 0 when both periods are 0', () => {
    expect(percentChange(0, 0)).toBe(0);
  });

  it('returns null (not Infinity or 100) when the previous period is 0', () => {
    expect(percentChange(10, 0)).toBeNull();
    expect(percentChange(0.01, 0)).toBeNull();
  });

  it('returns 0 when nothing changed', () => {
    expect(percentChange(42, 42)).toBe(0);
  });

  it('works with decimal money values', () => {
    expect(percentChange(8687.41, 13138.53)).toBe(-33.9);
  });

  it('returns null for non-finite input', () => {
    expect(percentChange(NaN, 10)).toBeNull();
    expect(percentChange(10, Infinity)).toBeNull();
  });
});

describe('percentOf', () => {
  it('returns the share rounded to one decimal, and 0 for an empty total', () => {
    expect(percentOf(31, 50)).toBe(62);
    expect(percentOf(1, 3)).toBe(33.3);
    expect(percentOf(5, 0)).toBe(0);
  });
});
