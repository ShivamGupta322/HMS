import { eachDay, parseIsoDay, resolveRange } from './date-range';

describe('date range helpers', () => {
  it('rejects malformed and impossible dates', () => {
    expect(parseIsoDay('2025-02-30')).toBeNull();
    expect(parseIsoDay('2025-13-01')).toBeNull();
    expect(parseIsoDay('25-05-2025')).toBeNull();
    expect(parseIsoDay('2025-05-25T10:00')).toBeNull();
    expect(parseIsoDay('2024-02-29')).not.toBeNull(); // leap day
  });

  it('builds an inclusive range and the previous period of the same length', () => {
    const r = resolveRange('2025-05-25', '2025-05-31');
    expect(r.days).toBe(7);
    expect(r.start.toISOString()).toBe('2025-05-25T00:00:00.000Z');
    expect(r.end.toISOString()).toBe('2025-06-01T00:00:00.000Z'); // exclusive
    expect(r.previous).toMatchObject({ from: '2025-05-18', to: '2025-05-24', days: 7 });
    expect(eachDay(r)).toHaveLength(7);
  });

  it('handles a single-day range', () => {
    const r = resolveRange('2025-05-25', '2025-05-25');
    expect(r.days).toBe(1);
    expect(r.previous).toMatchObject({ from: '2025-05-24', to: '2025-05-24' });
  });

  it('defaults to the last 7 days ending today', () => {
    const r = resolveRange(undefined, undefined, new Date('2025-05-31T15:00:00Z'));
    expect(r).toMatchObject({ from: '2025-05-25', to: '2025-05-31', days: 7 });
  });

  it('throws when from is after to', () => {
    expect(() => resolveRange('2025-06-01', '2025-05-01')).toThrow();
  });
});
