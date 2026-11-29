import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import type {
  Appointment,
  AppointmentStatus,
  DateRange,
  Doctor,
  GenderSplitResponse,
  Paginated,
  PatientRecord,
  PatientReport,
  PatientStatsResponse,
  SummaryResponse,
  TopDepartmentsResponse,
} from '../lib/types';

/**
 * One hook per widget. The date range is part of every query key, so changing
 * it refetches every widget at once.
 */
const q = (range: DateRange) => ({ from: range.from, to: range.to });

export const useSummary = (range: DateRange) =>
  useQuery({
    queryKey: ['summary', range],
    queryFn: () => api<SummaryResponse>('/dashboard/summary', { query: q(range) }),
  });

export const usePatientStats = (range: DateRange) =>
  useQuery({
    queryKey: ['patient-stats', range],
    queryFn: () => api<PatientStatsResponse>('/dashboard/patient-stats', { query: q(range) }),
  });

export const useGenderSplit = (range: DateRange) =>
  useQuery({
    queryKey: ['gender-split', range],
    queryFn: () => api<GenderSplitResponse>('/dashboard/gender-split', { query: q(range) }),
  });

export const useTopDepartments = (range: DateRange) =>
  useQuery({
    queryKey: ['top-departments', range],
    queryFn: () => api<TopDepartmentsResponse>('/dashboard/top-departments', { query: { ...q(range), limit: 6 } }),
  });

export const useAppointments = (range: DateRange, page: number, status?: AppointmentStatus) =>
  useQuery({
    queryKey: ['appointments', range, page, status],
    queryFn: () =>
      api<Paginated<Appointment>>('/appointments', { query: { ...q(range), page, limit: 5, status } }),
    placeholderData: keepPreviousData,
  });

export const useAppointmentRequests = (range: DateRange) =>
  useQuery({
    queryKey: ['appointment-requests', range],
    queryFn: () => api<Paginated<Appointment>>('/appointments/requests', { query: { ...q(range), limit: 5 } }),
  });

export const useDoctors = (range: DateRange) =>
  useQuery({
    queryKey: ['doctors', range],
    queryFn: () => api<Paginated<Doctor>>('/doctors', { query: { ...q(range), limit: 5 } }),
  });

export const usePatientRecords = (range: DateRange) =>
  useQuery({
    queryKey: ['patients', range],
    queryFn: () => api<Paginated<PatientRecord>>('/patients', { query: { ...q(range), limit: 5 } }),
  });

export const usePatientReports = (range: DateRange) =>
  useQuery({
    queryKey: ['patient-reports', range],
    queryFn: () => api<Paginated<PatientReport>>('/patient-reports', { query: { ...q(range), limit: 5 } }),
  });
