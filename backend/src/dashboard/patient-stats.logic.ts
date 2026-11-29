/**
 * New vs old patient classification.
 *
 * Definition (from the brief): on a given day, a patient is NEW if their
 * first appointment ever (at this hospital, across all time, not just the
 * selected range) falls on that day. Every other patient seen that day is OLD.
 *
 * A patient is counted at most once per day, even with several appointments
 * that day. The same patient can be NEW on one day and OLD on later days.
 */
export interface PatientVisit {
  patientId: string;
  /** Day of an appointment inside the selected range, YYYY-MM-DD. */
  day: string;
  /** Day of the patient's first appointment ever, YYYY-MM-DD. */
  firstDay: string;
}

export interface DailyPatientStats {
  date: string;
  newPatients: number;
  oldPatients: number;
  total: number;
}

export interface PatientStatsResult {
  days: DailyPatientStats[];
  totals: {
    newPatients: number;
    oldPatients: number;
    /** Sum of daily totals (patient-days), as shown in the chart header. */
    patientVisits: number;
    /** Distinct patients seen in the range. */
    uniquePatients: number;
  };
}

export function classifyNewVsOld(visits: PatientVisit[], days: string[]): PatientStatsResult {
  const byDay = new Map<string, { new: Set<string>; old: Set<string> }>();
  for (const day of days) byDay.set(day, { new: new Set(), old: new Set() });

  const unique = new Set<string>();
  for (const v of visits) {
    const bucket = byDay.get(v.day);
    if (!bucket) continue; // outside the requested range
    unique.add(v.patientId);
    if (v.firstDay === v.day) bucket.new.add(v.patientId);
    else bucket.old.add(v.patientId);
  }

  const result = days.map((date) => {
    const b = byDay.get(date)!;
    // A patient can't be both on the same day; guard anyway against bad input.
    const oldOnly = [...b.old].filter((id) => !b.new.has(id)).length;
    return { date, newPatients: b.new.size, oldPatients: oldOnly, total: b.new.size + oldOnly };
  });

  return {
    days: result,
    totals: {
      newPatients: result.reduce((s, d) => s + d.newPatients, 0),
      oldPatients: result.reduce((s, d) => s + d.oldPatients, 0),
      patientVisits: result.reduce((s, d) => s + d.total, 0),
      uniquePatients: unique.size,
    },
  };
}
