/**
 * Seeds two hospitals with realistic, deterministic data.
 *
 * Per hospital:
 *  - 1 admin user
 *  - 7 departments
 *  - 15 doctors (3 of them joined within the last 60 days, so the
 *    "Total Doctors" KPI has a non-zero % change)
 *  - ~150 patients
 *  - 300 appointments over the last 60 days (every patient's first visit
 *    falls inside the window, then follow-ups) + a few upcoming requests
 *  - one transaction per completed appointment, patient reports for some
 *
 * Times are generated between 09:00 and 17:30 IST (03:30–12:00 UTC), so an
 * appointment never crosses a UTC day boundary.
 */
import { faker } from '@faker-js/faker';
import {
  AppointmentStatus,
  Gender,
  Prisma,
  PrismaClient,
  SessionType,
  TransactionStatus,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';

const prisma = new PrismaClient();

const DAY_MS = 24 * 60 * 60 * 1000;
const WINDOW_DAYS = 60;
const APPOINTMENTS_PER_HOSPITAL = 300;
const DOCTORS_PER_HOSPITAL = 15;

interface HospitalSpec {
  name: string;
  city: string;
  adminEmail: string;
  adminName: string;
  patients: number;
  fakerSeed: number;
  /** Which doctor photo this hospital's first doctor gets, so the hospitals look different. */
  photoOffset: number;
}

/**
 * Doctor photos served by the frontend from /public/doctors, with the gender
 * shown in each photo so seeded names match.
 */
const DOCTOR_PHOTOS: { url: string; sex: 'male' | 'female' }[] = (
  ['male', 'female', 'male', 'male', 'female', 'male', 'male', 'male', 'female', 'male', 'female', 'male', 'female', 'male', 'female'] as const
).map((sex, i) => ({ url: `/doctors/doc${i + 1}.webp`, sex }));

const HOSPITALS: HospitalSpec[] = [
  {
    name: 'CityCare Hospital',
    city: 'Mumbai',
    adminEmail: 'admin@citycare.test',
    adminName: 'CityCare Admin',
    patients: 150,
    fakerSeed: 101,
    photoOffset: 0,
  },
  {
    name: 'GreenValley Medical Center',
    city: 'Pune',
    adminEmail: 'admin@greenvalley.test',
    adminName: 'GreenValley Admin',
    patients: 145,
    fakerSeed: 202,
    photoOffset: 7,
  },
];

// Shared demo password for both seeded admins (documented in the README).
const ADMIN_PASSWORD = 'Admin@123';

const DEPARTMENTS: Record<
  string,
  { fee: [number, number]; diagnoses: string[]; reports: string[] }
> = {
  Cardiology: {
    fee: [180, 420],
    diagnoses: ['Hypertension', 'Arrhythmia', 'Angina', 'Heart murmur'],
    reports: ['ECG', 'Echocardiogram', 'Lipid profile'],
  },
  Neurology: {
    fee: [160, 380],
    diagnoses: ['Migraine', 'Epilepsy', 'Neuropathy', 'Vertigo'],
    reports: ['MRI Scan', 'EEG', 'CT Scan'],
  },
  Dermatology: {
    fee: [60, 180],
    diagnoses: ['Eczema', 'Psoriasis', 'Acne', 'Fungal infection'],
    reports: ['Skin biopsy', 'Allergy panel'],
  },
  Orthopedics: {
    fee: [120, 320],
    diagnoses: ['Fracture', 'Arthritis', 'Back pain', 'Ligament tear'],
    reports: ['X-Ray', 'MRI Scan', 'Bone density'],
  },
  Urology: {
    fee: [110, 280],
    diagnoses: ['Kidney stones', 'UTI', 'Prostatitis'],
    reports: ['Urine test', 'Ultrasound', 'CT Scan'],
  },
  Radiology: {
    fee: [90, 260],
    diagnoses: ['Imaging review', 'Follow-up scan'],
    reports: ['X-Ray', 'CT Scan', 'Ultrasound'],
  },
  'ENT Surgery': {
    fee: [100, 300],
    diagnoses: ['Sinusitis', 'Tonsillitis', 'Hearing loss'],
    reports: ['Audiometry', 'Blood test', 'Hemoglobin'],
  },
};

function startOfUtcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/** A random appointment slot on the given UTC day, between 03:30 and 11:30 UTC. */
function slotOn(day: Date): { start: Date; end: Date } {
  const slot = faker.number.int({ min: 0, max: 16 }); // 17 half-hour slots
  const start = new Date(day.getTime() + (3 * 60 + 30 + slot * 30) * 60 * 1000);
  const minutes = faker.helpers.arrayElement([30, 30, 60]);
  return { start, end: new Date(start.getTime() + minutes * 60 * 1000) };
}

function money(min: number, max: number): Prisma.Decimal {
  return new Prisma.Decimal(faker.number.float({ min, max, fractionDigits: 2 }).toFixed(2));
}

async function clearDatabase() {
  // Children first; cascades would also work but this is explicit.
  await prisma.transaction.deleteMany();
  await prisma.patientReport.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.doctor.deleteMany();
  await prisma.department.deleteMany();
  await prisma.user.deleteMany();
  await prisma.hospital.deleteMany();
}

async function seedHospital(spec: HospitalSpec, passwordHash: string) {
  faker.seed(spec.fakerSeed);
  const now = new Date();
  const today = startOfUtcDay(now);
  const windowStart = new Date(today.getTime() - (WINDOW_DAYS - 1) * DAY_MS);

  const hospital = await prisma.hospital.create({
    data: { name: spec.name, city: spec.city },
  });

  await prisma.user.create({
    data: {
      hospitalId: hospital.id,
      email: spec.adminEmail,
      name: spec.adminName,
      passwordHash,
    },
  });

  // Departments
  const departments = Object.keys(DEPARTMENTS).map((name) => ({
    id: randomUUID(),
    hospitalId: hospital.id,
    name,
  }));
  await prisma.department.createMany({ data: departments });

  // Doctors: round-robin over departments so each has at least one.
  const doctors = Array.from({ length: DOCTORS_PER_HOSPITAL }, (_, i) => {
    const dept = departments[i % departments.length];
    const recentJoiner = i >= DOCTORS_PER_HOSPITAL - 3;
    const joinedAt = recentJoiner
      ? new Date(windowStart.getTime() + faker.number.int({ min: 5, max: WINDOW_DAYS - 5 }) * DAY_MS)
      : faker.date.past({ years: 6, refDate: windowStart });
    // Each hospital starts at a different photo, and the name matches the photo's gender.
    const photo = DOCTOR_PHOTOS[(i + spec.photoOffset) % DOCTOR_PHOTOS.length];
    const first = faker.person.firstName(photo.sex);
    const last = faker.person.lastName();
    return {
      id: randomUUID(),
      hospitalId: hospital.id,
      departmentId: dept.id,
      name: `Dr. ${first} ${last}`,
      avatarUrl: photo.url,
      email: `${first}.${last}@${spec.adminEmail.split('@')[1]}`.toLowerCase(),
      phone: faker.phone.number({ style: 'international' }),
      isAvailable: faker.datatype.boolean({ probability: 0.8 }),
      joinedAt,
    };
  });
  await prisma.doctor.createMany({ data: doctors });

  // Patients
  const patients = Array.from({ length: spec.patients }, (_, i) => {
    const gender = faker.datatype.boolean({ probability: 0.54 }) ? Gender.MALE : Gender.FEMALE;
    return {
      id: randomUUID(),
      hospitalId: hospital.id,
      code: `PT${String(i + 1).padStart(4, '0')}`,
      // first + last only: fullName() can add prefixes like "Dr." or "Mrs.".
      name: `${faker.person.firstName(gender === Gender.MALE ? 'male' : 'female')} ${faker.person.lastName()}`,
      gender,
      dateOfBirth: faker.date.birthdate({ min: 1, max: 85, mode: 'age' }),
      phone: faker.phone.number({ style: 'international' }),
      createdAt: new Date(windowStart.getTime() - DAY_MS),
    };
  });

  // Appointments. Each patient gets a first visit somewhere in the window;
  // the remaining slots are follow-ups on or after that patient's first visit.
  type Appt = Prisma.AppointmentCreateManyInput & { id: string; patientId: string; scheduledAt: Date; endsAt: Date };
  const appointments: Appt[] = [];
  const firstVisitDay = new Map<string, Date>();

  const pickDoctor = () => faker.helpers.arrayElement(doctors);

  const makeAppointment = (patientId: string, day: Date): Appt => {
    const doctor = pickDoctor();
    const { start, end } = slotOn(day);
    return {
      id: randomUUID(),
      hospitalId: hospital.id,
      patientId,
      doctorId: doctor.id,
      departmentId: doctor.departmentId,
      scheduledAt: start,
      endsAt: end,
      sessionType: faker.helpers.arrayElement([SessionType.VISIT, SessionType.CONSULTATION]),
      status: AppointmentStatus.COMPLETED, // finalised below
      // When the appointment was requested: 1–7 days before the slot, never in the future.
      createdAt: new Date(
        Math.min(now.getTime(), start.getTime() - faker.number.int({ min: 1, max: 7 * 24 }) * 60 * 60 * 1000),
      ),
    };
  };

  for (const p of patients) {
    const offset = faker.number.int({ min: 0, max: WINDOW_DAYS - 1 });
    const day = new Date(windowStart.getTime() + offset * DAY_MS);
    firstVisitDay.set(p.id, day);
    appointments.push(makeAppointment(p.id, day));
  }

  while (appointments.length < APPOINTMENTS_PER_HOSPITAL) {
    const p = faker.helpers.arrayElement(patients);
    const first = firstVisitDay.get(p.id)!;
    const daysLeft = Math.round((today.getTime() - first.getTime()) / DAY_MS);
    if (daysLeft < 1) continue; // first visit is today; no room for a follow-up
    const day = new Date(first.getTime() + faker.number.int({ min: 1, max: daysLeft }) * DAY_MS);
    appointments.push(makeAppointment(p.id, day));
  }

  // Statuses: past -> completed (some cancelled), today -> in progress / pending.
  for (const a of appointments) {
    const isToday = startOfUtcDay(a.scheduledAt).getTime() === today.getTime();
    if (isToday) {
      a.status = a.scheduledAt <= now ? AppointmentStatus.IN_PROGRESS : AppointmentStatus.PENDING;
    } else {
      a.status = faker.datatype.boolean({ probability: 0.92 })
        ? AppointmentStatus.COMPLETED
        : AppointmentStatus.CANCELLED;
    }
    // A handful of recent appointments still in progress, so the table shows mixed statuses.
    const ageDays = (today.getTime() - startOfUtcDay(a.scheduledAt).getTime()) / DAY_MS;
    if (ageDays > 0 && ageDays <= 2 && faker.datatype.boolean({ probability: 0.25 })) {
      a.status = AppointmentStatus.IN_PROGRESS;
    }
    if (a.status === AppointmentStatus.COMPLETED || a.status === AppointmentStatus.IN_PROGRESS) {
      const dept = departments.find((d) => d.id === a.departmentId)!;
      a.diagnosis = faker.helpers.arrayElement(DEPARTMENTS[dept.name].diagnoses);
    }
  }

  // Upcoming appointment requests (next 1–7 days) from existing patients.
  const upcoming: Appt[] = Array.from({ length: 12 }, () => {
    const p = faker.helpers.arrayElement(patients);
    const day = new Date(today.getTime() + faker.number.int({ min: 1, max: 7 }) * DAY_MS);
    return {
      ...makeAppointment(p.id, day),
      status: AppointmentStatus.PENDING,
      // Requested within the last 5 days.
      createdAt: new Date(now.getTime() - faker.number.int({ min: 1, max: 5 * 24 }) * 60 * 60 * 1000),
    };
  });

  await prisma.patient.createMany({ data: patients });
  await prisma.appointment.createMany({ data: [...appointments, ...upcoming] });

  // Transactions: one per completed appointment, dated when it ended.
  const deptById = new Map<string, string>(departments.map((d) => [d.id, d.name]));
  const transactions: Prisma.TransactionCreateManyInput[] = [];
  const reports: Prisma.PatientReportCreateManyInput[] = [];

  for (const a of appointments) {
    if (a.status !== AppointmentStatus.COMPLETED) continue;
    const deptName = deptById.get(a.departmentId)!;
    const [min, max] = DEPARTMENTS[deptName].fee;
    const roll = faker.number.float({ min: 0, max: 1 });
    transactions.push({
      id: randomUUID(),
      hospitalId: hospital.id,
      patientId: a.patientId,
      appointmentId: a.id,
      amount: money(min, max),
      status: roll < 0.9 ? TransactionStatus.PAID : roll < 0.97 ? TransactionStatus.PENDING : TransactionStatus.REFUNDED,
      createdAt: a.endsAt,
    });

    if (faker.datatype.boolean({ probability: 0.4 })) {
      reports.push({
        id: randomUUID(),
        hospitalId: hospital.id,
        patientId: a.patientId,
        appointmentId: a.id,
        type: faker.helpers.arrayElement(DEPARTMENTS[deptName].reports),
        createdAt: new Date(a.endsAt.getTime() + 30 * 60 * 1000),
      });
    }
  }

  await prisma.transaction.createMany({ data: transactions });
  await prisma.patientReport.createMany({ data: reports });

  console.log(
    `  ${spec.name}: ${doctors.length} doctors, ${patients.length} patients, ` +
      `${appointments.length} appointments (+${upcoming.length} upcoming), ` +
      `${transactions.length} transactions, ${reports.length} reports`,
  );
}

async function main() {
  console.log('Clearing existing data...');
  await clearDatabase();
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  console.log('Seeding hospitals...');
  for (const spec of HOSPITALS) {
    await seedHospital(spec, passwordHash);
  }
  console.log('\nAdmin logins (password for both: ' + ADMIN_PASSWORD + ')');
  HOSPITALS.forEach((h) => console.log(`  ${h.name}: ${h.adminEmail}`));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
