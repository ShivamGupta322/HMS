export interface DateRange {
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  hospital: { id: string; name: string };
}

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

export interface Metric {
  value: number;
  previous: number;
  changePct: number | null;
  trend: number[];
}

export interface SummaryResponse {
  range: { from: string; to: string; days: number };
  previousRange: { from: string; to: string; days: number };
  patients: Metric;
  appointments: Metric;
  doctors: Metric;
  transactions: Metric;
}

export interface PatientStatsResponse {
  days: { date: string; newPatients: number; oldPatients: number; total: number }[];
  totals: { newPatients: number; oldPatients: number; patientVisits: number; uniquePatients: number };
}

export interface GenderSlice {
  count: number;
  percentage: number;
  previous: number;
  changePct: number | null;
}

export interface GenderSplitResponse {
  total: number;
  male: GenderSlice;
  female: GenderSlice;
}

export interface DepartmentStat {
  id: string;
  name: string;
  appointments: number;
  revenue: number;
  share: number;
}

export interface TopDepartmentsResponse {
  totalAppointments: number;
  totalRevenue: number;
  previousPeriodAppointments: number;
  appointmentsChangePct: number | null;
  departments: DepartmentStat[];
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PageMeta;
}

export type AppointmentStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface Appointment {
  id: string;
  patient: { id: string; name: string; code: string; gender: 'MALE' | 'FEMALE' };
  doctor: { id: string; name: string; avatarUrl: string | null };
  department: { id: string; name: string };
  sessionType: 'VISIT' | 'CONSULTATION';
  status: AppointmentStatus;
  scheduledAt: string;
  endsAt: string;
  requestedAt: string;
  diagnosis: string | null;
}

export interface Doctor {
  id: string;
  name: string;
  department: { id: string; name: string };
  avatarUrl: string | null;
  isAvailable: boolean;
  availability: 'AVAILABLE' | 'UNAVAILABLE';
  appointmentsInRange: number;
}

export interface PatientRecord {
  id: string;
  code: string;
  name: string;
  gender: 'MALE' | 'FEMALE';
  lastVisit: string;
  diagnosis: string | null;
  department: { id: string; name: string };
}

export interface PatientReport {
  id: string;
  type: string;
  createdAt: string;
  patient: { id: string; name: string; code: string };
}
