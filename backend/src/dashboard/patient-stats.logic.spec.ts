import { classifyNewVsOld, PatientVisit } from './patient-stats.logic';

const DAYS = ['2025-05-25', '2025-05-26', '2025-05-27'];

describe('classifyNewVsOld', () => {
  it('counts a patient as new on the day of their first appointment ever', () => {
    const visits: PatientVisit[] = [{ patientId: 'p1', day: '2025-05-26', firstDay: '2025-05-26' }];
    const { days } = classifyNewVsOld(visits, DAYS);
    expect(days[1]).toEqual({ date: '2025-05-26', newPatients: 1, oldPatients: 0, total: 1 });
  });

  it('counts the same patient as old on later visits', () => {
    const visits: PatientVisit[] = [
      { patientId: 'p1', day: '2025-05-25', firstDay: '2025-05-25' },
      { patientId: 'p1', day: '2025-05-27', firstDay: '2025-05-25' },
    ];
    const { days } = classifyNewVsOld(visits, DAYS);
    expect(days[0]).toMatchObject({ newPatients: 1, oldPatients: 0 });
    expect(days[2]).toMatchObject({ newPatients: 0, oldPatients: 1 });
  });

  it('treats a first appointment before the selected range as old (uses all-time history)', () => {
    const visits: PatientVisit[] = [{ patientId: 'p2', day: '2025-05-25', firstDay: '2025-01-10' }];
    const { days, totals } = classifyNewVsOld(visits, DAYS);
    expect(days[0]).toMatchObject({ newPatients: 0, oldPatients: 1 });
    expect(totals.newPatients).toBe(0);
  });

  it('counts a patient only once per day even with several appointments that day', () => {
    const visits: PatientVisit[] = [
      { patientId: 'p1', day: '2025-05-25', firstDay: '2025-05-25' },
      { patientId: 'p1', day: '2025-05-25', firstDay: '2025-05-25' },
      { patientId: 'p3', day: '2025-05-25', firstDay: '2025-04-01' },
      { patientId: 'p3', day: '2025-05-25', firstDay: '2025-04-01' },
    ];
    const { days } = classifyNewVsOld(visits, DAYS);
    expect(days[0]).toEqual({ date: '2025-05-25', newPatients: 1, oldPatients: 1, total: 2 });
  });

  it('fills days with no visits with zeros, in date order', () => {
    const { days } = classifyNewVsOld([], DAYS);
    expect(days.map((d) => d.date)).toEqual(DAYS);
    expect(days.every((d) => d.total === 0)).toBe(true);
  });

  it('ignores visits outside the requested days', () => {
    const visits: PatientVisit[] = [{ patientId: 'p9', day: '2025-06-01', firstDay: '2025-06-01' }];
    const { totals } = classifyNewVsOld(visits, DAYS);
    expect(totals).toEqual({ newPatients: 0, oldPatients: 0, patientVisits: 0, uniquePatients: 0 });
  });

  it('returns totals across the range, including distinct patients', () => {
    const visits: PatientVisit[] = [
      { patientId: 'p1', day: '2025-05-25', firstDay: '2025-05-25' }, // new
      { patientId: 'p2', day: '2025-05-25', firstDay: '2025-03-02' }, // old
      { patientId: 'p1', day: '2025-05-26', firstDay: '2025-05-25' }, // old
      { patientId: 'p4', day: '2025-05-27', firstDay: '2025-05-27' }, // new
    ];
    const { totals } = classifyNewVsOld(visits, DAYS);
    expect(totals).toEqual({ newPatients: 2, oldPatients: 2, patientVisits: 4, uniquePatients: 3 });
  });
});
