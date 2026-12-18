import {
  BloodBankRecord,
  BloodComponent,
  DailyWardOccupancy,
  DeathRecord,
  DeliveryRecord,
  FacilityName,
  IpdAdmission,
  LabDepartment,
  LabRecord,
  OpdVisit,
  PatientMaster,
  PatientTypeFilter,
  RadiologyModality,
  RadiologyRecord,
  SurgeryRecord,
  WardConfig,
} from '../types/his';
import { GYNAE_CSV_ADMISSIONS } from './gynaeAdmissionsCsv';

// Deterministic Mulberry32 PRNG so all demonstration data is stable across renders & exports
function createSeededRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = createSeededRng(20261130);

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function randInt(min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pad(n: number, len = 2): string {
  return String(n).padStart(len, '0');
}

// Active reporting period matching the submitted November 2026 workload & CSV dataset
export const DATA_START_DATE = '2026-11-01';
export const DATA_END_DATE = '2026-11-30';

function buildDateList(startIso: string, endIso: string): string[] {
  const dates: string[] = [];
  const cur = new Date(`${startIso}T00:00:00Z`);
  const end = new Date(`${endIso}T00:00:00Z`);
  while (cur <= end) {
    dates.push(cur.toISOString().slice(0, 10));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return dates;
}

export const ALL_2026_DATES = buildDateList('2026-01-01', '2026-12-17');
export const NOV_2026_DATES = buildDateList('2026-11-01', '2026-11-30');

function addDays(isoDate: string, days: number, maxIso = '2026-12-05'): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  const res = d.toISOString().slice(0, 10);
  return res > maxIso ? maxIso : res;
}

function randomTime(startHour = 8, endHour = 17): string {
  const h = randInt(startHour, endHour);
  const m = randInt(0, 59);
  return `${pad(h)}:${pad(m)}`;
}

export const FACILITIES: Exclude<FacilityName, 'All Facilities'>[] = [
  'SHRI Main Teaching Hospital (Langol)',
  'SHRI Maternal & Child Care Wing',
  'SHRI Super Speciality & Trauma Block',
];

export const DEPARTMENTS = [
  'Obs & Gynae',
  'General Medicine',
  'General Surgery',
  'Paediatrics',
  'Orthopaedics',
  'Ophthalmology',
  'ENT (Otorhinolaryngology)',
  'Dermatology & Venereology',
  'Psychiatry',
  'Respiratory Medicine',
  'Cardiology',
  'Neurology & Neurosurgery',
  'Urology',
  'Oncology',
  'Emergency & Casualty',
] as const;

export const DEPARTMENT_FACILITY_MAP: Record<string, Exclude<FacilityName, 'All Facilities'>> = {
  'Obs & Gynae': 'SHRI Maternal & Child Care Wing',
  'General Medicine': 'SHRI Main Teaching Hospital (Langol)',
  'General Surgery': 'SHRI Main Teaching Hospital (Langol)',
  Paediatrics: 'SHRI Maternal & Child Care Wing',
  Orthopaedics: 'SHRI Super Speciality & Trauma Block',
  Ophthalmology: 'SHRI Main Teaching Hospital (Langol)',
  'ENT (Otorhinolaryngology)': 'SHRI Main Teaching Hospital (Langol)',
  'Dermatology & Venereology': 'SHRI Main Teaching Hospital (Langol)',
  Psychiatry: 'SHRI Main Teaching Hospital (Langol)',
  'Respiratory Medicine': 'SHRI Main Teaching Hospital (Langol)',
  Cardiology: 'SHRI Super Speciality & Trauma Block',
  'Neurology & Neurosurgery': 'SHRI Super Speciality & Trauma Block',
  Urology: 'SHRI Super Speciality & Trauma Block',
  Oncology: 'SHRI Super Speciality & Trauma Block',
  'Emergency & Casualty': 'SHRI Main Teaching Hospital (Langol)',
};

export const DOCTORS_BY_DEPT: Record<string, string[]> = {
  'Obs & Gynae': [
    'Subodha Ningthoukhongjam',
    'Dhaneshwor Phijam',
    'L. Dipenty',
    'GYANESHOWRI LAISHRAM',
    'B AYESHA SHAINAAZ',
  ],
  'General Medicine': [
    'Dr. Nongthombam Ibohal Singh',
    'Dr. Khuraijam Sunita Devi',
    'Dr. Mutum Bijaya Devi',
  ],
  'General Surgery': [
    'Dr. Thangjam Bimolchand Singh',
    'Dr. Chingangbam Brojen Singh',
    'Dr. Akoijam Joykumar Meitei',
  ],
  Paediatrics: [
    'Dr. Lisham Sanjoy Singh',
    'Dr. Ningombam Priyadarshini',
    'Dr. Maibam Shanti Devi',
  ],
  Orthopaedics: [
    'Dr. Potsangbam Romen Singh',
    'Dr. Chongtham Premchand Singh',
  ],
  Ophthalmology: ['Dr. Yengkhom Gunindro Singh', 'Dr. Laishram Robindro'],
  'ENT (Otorhinolaryngology)': ['Dr. Karam Tomchou Singh', 'Dr. Sorokhaibam Renu'],
  'Dermatology & Venereology': ['Dr. Haorokcham Sarat Singh'],
  Psychiatry: ['Dr. Keisham Nabakumar Singh'],
  'Respiratory Medicine': ['Dr. Takhellambam Shashikumar'],
  Cardiology: ['Dr. Waikhom Hemanta Singh', 'Dr. Khangembam Rajesh'],
  'Neurology & Neurosurgery': ['Dr. Oinam Priyokumar Singh', 'Dr. Konsam Jiten'],
  Urology: ['Dr. Lourembam Shyamkumar Singh'],
  Oncology: ['Dr. Sapam Debendra Singh', 'Dr. Leimapokpam Rashi'],
  'Emergency & Casualty': ['Dr. Phurailatpam Somorjit', 'Dr. Chabungbam Kiran'],
};

export const ANAESTHETISTS = [
  'Dr. Naorem Ibempishak Devi',
  'Dr. Sagolsem Ratan Singh',
  'Dr. Pukhrambam Nivedita',
  'Dr. Hijam Ibomcha Singh',
  'Dr. Ngangom Binodini Devi',
];

export const WARDS: WardConfig[] = [
  {
    wardCode: 'MMW-01',
    wardName: 'Male Medical Ward',
    facility: 'SHRI Main Teaching Hospital (Langol)',
    department: 'General Medicine',
    bedCategory: 'General Ward',
    totalBeds: 60,
    baseOccupancyRate: 0.84,
  },
  {
    wardCode: 'FMW-02',
    wardName: 'Female Medical Ward',
    facility: 'SHRI Main Teaching Hospital (Langol)',
    department: 'General Medicine',
    bedCategory: 'General Ward',
    totalBeds: 60,
    baseOccupancyRate: 0.82,
  },
  {
    wardCode: 'MSW-03',
    wardName: 'Male Surgical Ward',
    facility: 'SHRI Main Teaching Hospital (Langol)',
    department: 'General Surgery',
    bedCategory: 'General Ward',
    totalBeds: 60,
    baseOccupancyRate: 0.81,
  },
  {
    wardCode: 'FSW-04',
    wardName: 'Female Surgical Ward',
    facility: 'SHRI Main Teaching Hospital (Langol)',
    department: 'General Surgery',
    bedCategory: 'General Ward',
    totalBeds: 50,
    baseOccupancyRate: 0.79,
  },
  {
    wardCode: 'ORT-05',
    wardName: 'Orthopaedics & Trauma Ward',
    facility: 'SHRI Super Speciality & Trauma Block',
    department: 'Orthopaedics',
    bedCategory: 'General Ward',
    totalBeds: 45,
    baseOccupancyRate: 0.83,
  },
  {
    wardCode: 'OBS-06',
    wardName: 'General Surgery Ward/Gynae Ward',
    facility: 'SHRI Maternal & Child Care Wing',
    department: 'Obs & Gynae',
    bedCategory: 'General Ward',
    totalBeds: 55,
    baseOccupancyRate: 0.86,
  },
  {
    wardCode: 'GYN-07',
    wardName: 'Gynae Ward',
    facility: 'SHRI Maternal & Child Care Wing',
    department: 'Obs & Gynae',
    bedCategory: 'General Ward',
    totalBeds: 30,
    baseOccupancyRate: 0.81,
  },
  {
    wardCode: 'PED-08',
    wardName: 'Paediatrics General Ward',
    facility: 'SHRI Maternal & Child Care Wing',
    department: 'Paediatrics',
    bedCategory: 'General Ward',
    totalBeds: 45,
    baseOccupancyRate: 0.80,
  },
  {
    wardCode: 'EOP-09',
    wardName: 'ENT & Ophthalmology Ward',
    facility: 'SHRI Main Teaching Hospital (Langol)',
    department: 'ENT (Otorhinolaryngology)',
    bedCategory: 'General Ward',
    totalBeds: 30,
    baseOccupancyRate: 0.76,
  },
  {
    wardCode: 'ICU-10',
    wardName: 'E - ICU-2',
    facility: 'SHRI Super Speciality & Trauma Block',
    department: 'General Medicine',
    bedCategory: 'ICU',
    totalBeds: 24,
    baseOccupancyRate: 0.88,
  },
  {
    wardCode: 'NIC-11',
    wardName: 'NICU & PICU Intensive Unit',
    facility: 'SHRI Maternal & Child Care Wing',
    department: 'Paediatrics',
    bedCategory: 'ICU',
    totalBeds: 16,
    baseOccupancyRate: 0.85,
  },
  {
    wardCode: 'HDU-12',
    wardName: 'High Dependency Unit (HDU)',
    facility: 'SHRI Super Speciality & Trauma Block',
    department: 'Cardiology',
    bedCategory: 'Other Speciality',
    totalBeds: 15,
    baseOccupancyRate: 0.81,
  },
  {
    wardCode: 'PVT-13',
    wardName: 'Private & Deluxe Suites',
    facility: 'SHRI Main Teaching Hospital (Langol)',
    department: 'General Medicine',
    bedCategory: 'Private Room',
    totalBeds: 30,
    baseOccupancyRate: 0.77,
  },
  {
    wardCode: 'ONC-14',
    wardName: 'Oncology & Cardiology Speciality Ward',
    facility: 'SHRI Super Speciality & Trauma Block',
    department: 'Oncology',
    bedCategory: 'Other Speciality',
    totalBeds: 20,
    baseOccupancyRate: 0.82,
  },
];

const MALE_FIRST_NAMES = [
  'Rajesh', 'Biren', 'Surajkumar', 'Amarjit', 'Dinesh', 'Nganba', 'Kennedy', 'Johnson',
  'Herojit', 'Sanatomba', 'Tomba', 'Chinglemba', 'Robinson', 'Bishorjit', 'Pritam',
  'Shantikumar', 'Inaocha', 'Devendra', 'Romen', 'Gopen', 'Thangminlen', 'Paukhomang',
  'Wungnaoshang', 'Phungreishang', 'Boishi', 'Sushilkumar', 'Bikramjit', 'Somorendro',
  'Naoba', 'Manglemba', 'Chingkhei', 'Rishikanta', 'Manimohon', 'Ibochou', 'Nanao',
];

const FEMALE_FIRST_NAMES = [
  'Monika', 'Sandhya', 'Anita', 'Linthoi', 'Ibemhal', 'Roshni', 'Ranjita', 'Rebika',
  'Priya', 'Memcha', 'Victoria', 'Surbala', 'Bidyaluxmi', 'Sunita', 'Lalneihkim',
  'Chonmila', 'Mercy', 'Kimneilam', 'Devika', 'Hoinu', 'Bina', 'Thoibi', 'Nganthoi',
  'Premila', 'Sophia', 'Tamphasana', 'Subadani', 'Anjali', 'Radharani', 'Mangalleibi',
  'Leishembi', 'Kshama', 'Prabha', 'Sanahal', 'Rasheswori',
];

const SURNAMES = [
  'Thokchom', 'Kshetrimayum', 'Laishram', 'Yumnam', 'Moirangthem', 'Ningthoujam',
  'Haobijam', 'Pheiroijam', 'Chingtham', 'Naorem', 'Laimayum', 'Khumanthem',
  'Salam', 'Oinam', 'Wahengbam', 'Thounaojam', 'Lourembam', 'Sanasam',
  'Tongbram', 'Aheibam', 'Paonam', 'Kangujam', 'Longjam', 'Ngaseppam',
  'Huidrom', 'Takhellambam', 'Elangbam', 'Mairembam', 'Haokip', 'Kipgen',
  'Tangkhul', 'Horam', 'Zimik', 'Zou', 'Vaiphei', 'Guite', 'Khwairakpam',
];

const MANIPUR_LOCATIONS: Array<{ locality: string; city: string; district: string }> = [
  { locality: 'Uripok Khoisnam Leikai', city: 'Imphal', district: 'Imphal West' },
  { locality: 'Lamphelpat Quarter Lane', city: 'Imphal', district: 'Imphal West' },
  { locality: 'Sagolband Tera Bazar', city: 'Imphal', district: 'Imphal West' },
  { locality: 'Langol Tarung Road', city: 'Imphal', district: 'Imphal West' },
  { locality: 'Singjamei Chingamakha', city: 'Imphal', district: 'Imphal West' },
  { locality: 'Keishampat Leimajam Leikai', city: 'Imphal', district: 'Imphal West' },
  { locality: 'Porompat Soibam Leikai', city: 'Imphal', district: 'Imphal East' },
  { locality: 'Khurai Lamlong Bazar', city: 'Imphal', district: 'Imphal East' },
  { locality: 'Kongba Uchekon', city: 'Imphal', district: 'Imphal East' },
  { locality: 'Wangkhei Ningthem Pukhri', city: 'Imphal', district: 'Imphal East' },
  { locality: 'Sawombung Kabui', city: 'Sawombung', district: 'Imphal East' },
  { locality: 'Thoubal Melaground', city: 'Thoubal', district: 'Thoubal' },
  { locality: 'Lilong Bazar Ward 4', city: 'Lilong', district: 'Thoubal' },
  { locality: 'Wangjing Heitupokpi', city: 'Wangjing', district: 'Thoubal' },
  { locality: 'Nambol Phoijing', city: 'Nambol', district: 'Bishnupur' },
  { locality: 'Moirang Konjengbam Leikai', city: 'Moirang', district: 'Bishnupur' },
  { locality: 'Ningthoukhong Kha Bazar', city: 'Ningthoukhong', district: 'Bishnupur' },
  { locality: 'New Lamka Vengnuam', city: 'Churachandpur', district: 'Churachandpur' },
  { locality: 'Tuibong Peace Ground', city: 'Churachandpur', district: 'Churachandpur' },
  { locality: 'Kakching Chumnang Leikai', city: 'Kakching', district: 'Kakching' },
  { locality: 'Phungreitang West', city: 'Ukhrul', district: 'Ukhrul' },
  { locality: 'Tadubi Bazar Road', city: 'Senapati', district: 'Senapati' },
  { locality: 'Motbung Market Lane', city: 'Kangpokpi', district: 'Kangpokpi' },
];

// General Patient Master pool (360 consistent records for non-Gynae departments)
export const PATIENTS: PatientMaster[] = Array.from({ length: 360 }, (_, idx) => {
  const gender: 'Male' | 'Female' = idx % 2 === 0 ? 'Female' : 'Male';
  const surname = SURNAMES[(idx * 7 + randInt(0, 5)) % SURNAMES.length];
  const first =
    gender === 'Male'
      ? MALE_FIRST_NAMES[(idx * 3 + randInt(0, 4)) % MALE_FIRST_NAMES.length]
      : FEMALE_FIRST_NAMES[(idx * 3 + randInt(0, 4)) % FEMALE_FIRST_NAMES.length];
  const middle =
    gender === 'Female' && idx % 3 === 0 ? 'Devi' : gender === 'Male' && idx % 3 === 0 ? 'Singh' : '';
  const patientName = middle ? `${surname} ${first} ${middle}` : `${surname} ${first}`;
  const loc = MANIPUR_LOCATIONS[idx % MANIPUR_LOCATIONS.length];
  const fatherFirst = MALE_FIRST_NAMES[(idx * 5 + 3) % MALE_FIRST_NAMES.length];
  const age =
    idx % 12 === 0
      ? randInt(1, 12)
      : idx % 7 === 0
        ? randInt(60, 82)
        : randInt(18, 59);

  return {
    uhid: `SHRI.${342000 + idx}`,
    patientName,
    age,
    gender,
    mobile: `90000${pad(10000 + idx * 37, 5)}`,
    fatherSpouseName: `${surname} ${fatherFirst} Singh`,
    address: `H.No ${10 + (idx % 90)}, ${loc.locality}`,
    city: loc.city,
    district: loc.district,
    state: 'Manipur',
    country: idx === 348 || idx === 355 ? 'Myanmar' : 'India',
    nationality: idx === 348 || idx === 355 ? 'Myanmar' : 'Indian',
  };
});

// Dedicated Adult Female Patient Pool for Gynaecologist (Obs & Gynae)
export const GYNAE_FEMALE_PATIENTS: PatientMaster[] = Array.from({ length: 280 }, (_, idx) => {
  const surname = SURNAMES[(idx * 5 + 2) % SURNAMES.length];
  const first = FEMALE_FIRST_NAMES[(idx * 7 + 1) % FEMALE_FIRST_NAMES.length];
  const prefix = idx % 5 === 0 ? 'Miss' : 'Mrs.';
  const suffix = idx % 2 === 0 ? ' DEVI' : '';
  const patientName = `${prefix} ${surname.toUpperCase()} ${first.toUpperCase()}${suffix}`;
  const loc = MANIPUR_LOCATIONS[idx % MANIPUR_LOCATIONS.length];
  const spouseSurname = SURNAMES[(idx * 3 + 4) % SURNAMES.length];
  const spouseFirst = MALE_FIRST_NAMES[(idx * 5 + 1) % MALE_FIRST_NAMES.length];
  const age = idx % 8 === 0 ? randInt(44, 60) : randInt(20, 42);

  return {
    uhid: `SHRI.${350100 + idx}`,
    patientName,
    age,
    gender: 'Female',
    mobile: `98620${pad(10000 + idx * 41, 5)}`,
    fatherSpouseName: `${spouseSurname.toUpperCase()} ${spouseFirst.toUpperCase()}`,
    address: `${loc.locality}, H.No ${12 + (idx % 85)}`,
    city: loc.city,
    district: loc.district,
    state: 'Manipur',
    country: 'India',
    nationality: 'Indian',
  };
});

// 1. OPD VISITS in Nov 2026:
//    - Gynaecologist (Obs & Gynae): EXACTLY 1,770 OPD patients (PDF Item #1)
//    - Other clinical departments: 1,980 realistic hospital OPD visits
const OTHER_OPD_DEPTS = DEPARTMENTS.filter((d) => d !== 'Obs & Gynae');

function makeOpdVisit(
  idx: number,
  dept: string,
  patient: PatientMaster,
  regDate: string
): OpdVisit {
  const facility = DEPARTMENT_FACILITY_MAP[dept];
  const doctorName = pick(DOCTORS_BY_DEPT[dept]);
  const consultationType: 'New' | 'Follow-up' = rng() < 0.61 ? 'New' : 'Follow-up';
  const patientTypes: Exclude<PatientTypeFilter, 'All'>[] = [
    'General',
    'General',
    'Scheme (PMJAY/CMHT)',
    'Emergency',
    'VIP / Private',
  ];
  const patientType = dept === 'Emergency & Casualty' ? 'Emergency' : pick(patientTypes);
  const billingCategory: OpdVisit['billingCategory'] =
    patientType === 'Scheme (PMJAY/CMHT)'
      ? rng() < 0.55
        ? 'PMJAY'
        : 'CMHT'
      : rng() < 0.78
        ? 'Cash'
        : rng() < 0.5
          ? 'CGHS'
          : 'Corporate';

  return {
    opdRegNo: `OPD-26-${pad(idx + 1, 5)}`,
    uhid: patient.uhid,
    registrationDate: regDate,
    registrationTime: randomTime(8, 16),
    patientName: patient.patientName,
    age: patient.age,
    gender: patient.gender,
    facility,
    department: dept,
    doctorName,
    consultationType,
    patientType,
    visitStatus: 'Completed',
    billingCategory,
  };
}

export const OPD_VISITS: OpdVisit[] = [
  // Exact 1,770 Obs & Gynae OPD visits
  ...Array.from({ length: 1770 }, (_, idx) => {
    const patient = GYNAE_FEMALE_PATIENTS[(idx * 13 + randInt(0, 7)) % GYNAE_FEMALE_PATIENTS.length];
    const regDate = NOV_2026_DATES[Math.floor((idx / 1770) * NOV_2026_DATES.length)];
    return makeOpdVisit(idx, 'Obs & Gynae', patient, regDate);
  }),
  // Realistic OPD visits for remaining 14 departments
  ...Array.from({ length: 1980 }, (_, idx) => {
    const patient = PATIENTS[(idx * 11 + randInt(0, 5)) % PATIENTS.length];
    const dept =
      patient.age <= 14 && rng() < 0.65
        ? 'Paediatrics'
        : OTHER_OPD_DEPTS[idx % OTHER_OPD_DEPTS.length];
    const regDate = NOV_2026_DATES[Math.floor((idx / 1980) * NOV_2026_DATES.length)];
    return makeOpdVisit(1770 + idx, dept, patient, regDate);
  }),
];

// 2. IPD ADMISSIONS in Nov 2026:
//    - Obs & Gynae: EXACTLY 1,705 IPD patients (PDF Item #2)
//      = 63 exact CSV records (GYNAE_CSV_ADMISSIONS) + 1,642 additional Obs & Gynae IPD records
//    - Other clinical departments: 960 realistic IPD admissions across remaining departments
const OTHER_IPD_DEPTS = DEPARTMENTS.filter(
  (d) => d !== 'Obs & Gynae' && d !== 'Dermatology & Venereology'
);
const GYNAE_WARDS = WARDS.filter((w) => w.department === 'Obs & Gynae');
const OTHER_WARDS = WARDS.filter((w) => w.department !== 'Obs & Gynae');
const GYNAE_PACKAGES = [
  'Normal Delivery Package',
  'Caesarean Section (LSCS) Package',
  'CMHT Maternity Package',
  'PMJAY Obs & Gynae Package',
  'Laparoscopic Gynae Package',
  'Standard Cash',
];
const OTHER_PACKAGES = [
  'General Ward Package',
  'PMJAY Medical Package',
  'CMHT Surgical Package',
  'Laparoscopic Surgery Package',
  'Orthopaedic Trauma Package',
  'Cardiac Care Package',
  'Standard Cash',
];
const ADMISSION_TYPES = ['Planned', 'Emergency', 'Normal', 'Pregnancy', 'Planned'];
const BILLING_CATEGORIES: IpdAdmission['billingCategory'][] = [
  'Cash',
  'Cash',
  'PMJAY',
  'CMHT',
  'Credit',
  'CGHS',
  'Package',
];

const EXTRA_GYNAE_IPD_ADMISSIONS: IpdAdmission[] = Array.from({ length: 1642 }, (_, idx) => {
  const patient = GYNAE_FEMALE_PATIENTS[(idx * 9 + 3) % GYNAE_FEMALE_PATIENTS.length];
  const dept = 'Obs & Gynae';
  const facility: Exclude<FacilityName, 'All Facilities'> = 'SHRI Maternal & Child Care Wing';
  const doctorName = DOCTORS_BY_DEPT['Obs & Gynae'][idx % DOCTORS_BY_DEPT['Obs & Gynae'].length];
  const ward = GYNAE_WARDS[idx % GYNAE_WARDS.length];
  const admissionDate = NOV_2026_DATES[Math.floor((idx / 1642) * NOV_2026_DATES.length)];
  const losDays = randInt(1, 5);
  const isCurrentInpatient = idx >= 1598; // ~44 late-Nov active Gynae inpatients
  const dischargeDate = isCurrentInpatient ? null : addDays(admissionDate, losDays, '2026-11-30');

  const billingCategory = pick(BILLING_CATEGORIES);
  const patientType: Exclude<PatientTypeFilter, 'All'> =
    billingCategory === 'PMJAY' || billingCategory === 'CMHT'
      ? 'Scheme (PMJAY/CMHT)'
      : idx % 9 === 0
        ? 'VIP / Private'
        : idx % 4 === 0
          ? 'Emergency'
          : 'General';

  const admissionType =
    patientType === 'Emergency'
      ? 'Emergency'
      : idx % 3 === 0
        ? 'Pregnancy'
        : pick(['Planned', 'Normal', 'Planned']);

  const bedTypes = ['General', 'Special Non AC', 'Shared Cabin', 'Deluxe AC'];
  const bedType =
    ward.wardCode === 'GYN-07'
      ? idx % 5 === 0
        ? 'Special Non AC'
        : 'General'
      : bedTypes[idx % bedTypes.length];

  return {
    ipno: String(194500 + idx + 1),
    uhid: patient.uhid,
    admissionType,
    caseCode: `OBG-${pad(randInt(101, 999), 3)}`,
    patientName: patient.patientName,
    age: patient.age,
    ageDisplay: `${patient.age} Year(s)*`,
    gender: 'Female',
    mobile: patient.mobile,
    fatherSpouseName: patient.fatherSpouseName,
    address: patient.address,
    city: patient.city,
    district: patient.district,
    state: patient.state,
    country: patient.country,
    nationality: patient.nationality,
    facility,
    department: dept,
    doctorName,
    wardName: ward.wardName,
    bedNumber: `${bedType === 'Shared Cabin' ? 'CB' : bedType === 'Special Non AC' ? 'SP' : 'GY'}-${1201 + (idx % 30)}`,
    bedType,
    billingCategory,
    patientType,
    sourceOfAdmission:
      admissionType === 'Emergency' ? 'Emergency / Casualty' : rng() < 0.85 ? 'OPD' : 'Direct Referral',
    packageName:
      billingCategory === 'PMJAY'
        ? 'PMJAY Obs & Gynae Package'
        : billingCategory === 'CMHT'
          ? 'CMHT Maternity Package'
          : pick(GYNAE_PACKAGES),
    admissionDate,
    admissionTime: randomTime(0, 23),
    dischargeDate,
    dischargeTime: dischargeDate ? randomTime(9, 18) : null,
    dischargeType: dischargeDate
      ? rng() < 0.96
        ? 'Normal Discharge'
        : rng() < 0.65
          ? 'Referred'
          : 'LAMA'
      : null,
    status: isCurrentInpatient ? 'Admitted' : 'Discharged',
  };
});

const OTHER_IPD_ADMISSIONS: IpdAdmission[] = Array.from({ length: 960 }, (_, idx) => {
  const patient = PATIENTS[(idx * 11 + 5) % PATIENTS.length];
  const dept = patient.age <= 14 ? 'Paediatrics' : OTHER_IPD_DEPTS[idx % OTHER_IPD_DEPTS.length];
  const facility = DEPARTMENT_FACILITY_MAP[dept];
  const doctorName = pick(DOCTORS_BY_DEPT[dept]);
  const matchingWards = OTHER_WARDS.filter((w) => w.department === dept);
  const ward = matchingWards.length > 0 ? pick(matchingWards) : pick(OTHER_WARDS);

  const bedTypeMap: Record<WardConfig['bedCategory'], string> = {
    'General Ward': 'General',
    ICU: ward.wardCode === 'NIC-11' ? 'NICU/PICU' : 'GICU',
    'Private Room': 'Shared Cabin',
    'Other Speciality': ward.wardCode === 'HDU-12' ? 'Special Non AC' : 'Speciality Bed',
  };

  const admissionDate = NOV_2026_DATES[Math.floor((idx / 960) * NOV_2026_DATES.length)];
  const losDays = randInt(1, 7);
  const isCurrentInpatient = idx >= 925;
  const dischargeDate = isCurrentInpatient ? null : addDays(admissionDate, losDays, '2026-11-30');

  const billingCategory = pick(BILLING_CATEGORIES);
  const patientType: Exclude<PatientTypeFilter, 'All'> =
    billingCategory === 'PMJAY' || billingCategory === 'CMHT'
      ? 'Scheme (PMJAY/CMHT)'
      : ward.bedCategory === 'Private Room'
        ? 'VIP / Private'
        : idx % 4 === 0
          ? 'Emergency'
          : 'General';

  const admissionType = patientType === 'Emergency' ? 'Emergency' : pick(ADMISSION_TYPES);

  return {
    ipno: String(197000 + idx + 1),
    uhid: patient.uhid,
    admissionType,
    caseCode: `CC-${ward.wardCode.slice(0, 3)}-${pad(randInt(101, 999), 3)}`,
    patientName: patient.patientName,
    age: patient.age,
    ageDisplay: `${patient.age} Year(s)*`,
    gender: patient.gender,
    mobile: patient.mobile,
    fatherSpouseName: patient.fatherSpouseName,
    address: patient.address,
    city: patient.city,
    district: patient.district,
    state: patient.state,
    country: patient.country,
    nationality: patient.nationality,
    facility,
    department: dept,
    doctorName,
    wardName: ward.wardName,
    bedNumber: `${ward.wardCode.slice(0, 2)}-${1200 + randInt(1, ward.totalBeds)}`,
    bedType: bedTypeMap[ward.bedCategory],
    billingCategory,
    patientType,
    sourceOfAdmission:
      admissionType === 'Emergency'
        ? 'Emergency / Casualty'
        : rng() < 0.8
          ? 'OPD'
          : 'Direct Referral',
    packageName:
      billingCategory === 'PMJAY'
        ? 'PMJAY Medical Package'
        : billingCategory === 'CMHT'
          ? 'CMHT Surgical Package'
          : pick(OTHER_PACKAGES),
    admissionDate,
    admissionTime: randomTime(0, 23),
    dischargeDate,
    dischargeTime: dischargeDate ? randomTime(9, 18) : null,
    dischargeType: dischargeDate
      ? rng() < 0.93
        ? 'Normal Discharge'
        : rng() < 0.6
          ? 'Referred'
          : 'LAMA'
      : null,
    status: isCurrentInpatient ? 'Admitted' : 'Discharged',
  };
});

export const GYNAE_ALL_ADMISSIONS: IpdAdmission[] = [
  ...GYNAE_CSV_ADMISSIONS,
  ...EXTRA_GYNAE_IPD_ADMISSIONS,
];

// Put the 63 exact CSV Gynaecology admissions first, followed by the remaining 1,642 Gynae IPD + 960 other depts
export const IPD_ADMISSIONS: IpdAdmission[] = [
  ...GYNAE_ALL_ADMISSIONS,
  ...OTHER_IPD_ADMISSIONS,
];

// 3. Daily Bed Occupancy Records across all dates of 2026 & 14 wards
export const DAILY_BED_OCCUPANCY: DailyWardOccupancy[] = ALL_2026_DATES.flatMap((date, dayIdx) => {
  const dt = new Date(`${date}T00:00:00Z`);
  const dayOfWeek = dt.getUTCDay();
  const monthIdx = dt.getUTCMonth();
  const seasonalOffset =
    monthIdx >= 6 && monthIdx <= 9 ? 0.035 : monthIdx >= 10 ? 0.025 : monthIdx <= 1 ? -0.025 : 0.005;
  const sundayDip = dayOfWeek === 0 ? -0.055 : 0;

  return WARDS.map((ward, wIdx) => {
    const wave = Math.sin((dayIdx + wIdx * 5) * 0.17) * 0.045;
    const jitter = (rng() - 0.5) * 0.04;
    const rate = Math.max(
      0.62,
      Math.min(0.97, ward.baseOccupancyRate + seasonalOffset + sundayDip + wave + jitter)
    );
    const occupiedBeds = Math.round(ward.totalBeds * rate);
    const availableBeds = Math.max(0, ward.totalBeds - occupiedBeds);
    const occupancyPct = Number(((occupiedBeds / ward.totalBeds) * 100).toFixed(2));
    return {
      date,
      wardCode: ward.wardCode,
      wardName: ward.wardName,
      facility: ward.facility,
      bedCategory: ward.bedCategory,
      totalBeds: ward.totalBeds,
      occupiedBeds,
      availableBeds,
      occupancyPct,
    };
  });
});

// 4. SURGERIES in Nov 2026:
//    - Gynaecologist (Obs & Gynae): EXACTLY 116 Major + 228 Minor = 344 Procedures (PDF Items #20 & #21)
//    - Other surgical departments: 140 Major + 185 Minor procedures
const GYNAE_MAJOR_PROCEDURES: Array<{ category: string; name: string }> = [
  { category: 'Obstetric Surgery', name: 'Lower Segment Caesarean Section (LSCS)' },
  { category: 'Gynaecological Surgery', name: 'Total Abdominal Hysterectomy (TAH)' },
  { category: 'Gynaecological Surgery', name: 'Non-Descent Vaginal Hysterectomy (NDVH)' },
  { category: 'Laparoscopic Gynae', name: 'Total Laparoscopic Hysterectomy (TLH)' },
  { category: 'Laparoscopic Gynae', name: 'Laparoscopic Ovarian Cystectomy' },
  { category: 'Gynaecological Surgery', name: 'Abdominal Myomectomy' },
  { category: 'Obstetric Emergency', name: 'Exploratory Laparotomy for Ectopic Pregnancy' },
  { category: 'Pelvic Floor Surgery', name: 'Anterior & Posterior Colporrhaphy' },
];

const GYNAE_MINOR_PROCEDURES: Array<{ category: string; name: string }> = [
  { category: 'Minor Gynae Procedure', name: 'Dilatation & Curettage (D&C)' },
  { category: 'Minor Gynae Procedure', name: 'Suction & Evacuation (MVA / S&E)' },
  { category: 'Minor Gynae Procedure', name: 'Cervical Punch Biopsy & Endocervical Curettage' },
  { category: 'Endoscopy / Hysteroscopy', name: 'Diagnostic & Operative Hysteroscopy' },
  { category: 'Family Planning OT', name: 'Postpartum Tubal Ligation / Laparoscopic Sterilization' },
  { category: 'Minor Gynae Procedure', name: 'Fractional Curettage' },
  { category: 'Minor Gynae Procedure', name: 'Bartholin Cyst Marsupialization' },
  { category: 'Obstetric Procedure', name: 'Cervical Cerclage (McDonald Stitch)' },
  { category: 'Minor Gynae Procedure', name: 'Cervical Polypectomy & LEEP' },
];

const OTHER_MAJOR_PROCEDURES: Array<{ dept: string; category: string; name: string }> = [
  { dept: 'General Surgery', category: 'Gastrointestinal Surgery', name: 'Laparoscopic Cholecystectomy' },
  { dept: 'General Surgery', category: 'Hernia Repair', name: 'Inguinal Mesh Hernioplasty (Lichtenstein)' },
  { dept: 'General Surgery', category: 'Gastrointestinal Surgery', name: 'Emergency Appendicectomy' },
  { dept: 'Orthopaedics', category: 'Trauma & Fracture Fixation', name: 'ORIF with Locking Compression Plate' },
  { dept: 'Orthopaedics', category: 'Arthroplasty', name: 'Total Knee Replacement (TKR)' },
  { dept: 'Ophthalmology', category: 'Cataract & Anterior Segment', name: 'Phacoemulsification with Foldable IOL' },
  { dept: 'ENT (Otorhinolaryngology)', category: 'Otology & Sinus', name: 'Functional Endoscopic Sinus Surgery (FESS)' },
  { dept: 'Urology', category: 'Endourology', name: 'Percutaneous Nephrolithotomy (PCNL)' },
  { dept: 'Neurology & Neurosurgery', category: 'Cranial & Spine', name: 'Lumbar Microdiscectomy' },
  { dept: 'Oncology', category: 'Surgical Oncology', name: 'Modified Radical Mastectomy (MRM)' },
];

const OTHER_MINOR_PROCEDURES: Array<{ dept: string; category: string; name: string }> = [
  { dept: 'General Surgery', category: 'Minor OT Procedure', name: 'Excision of Lipoma / Sebaceous Cyst' },
  { dept: 'General Surgery', category: 'Minor OT Procedure', name: 'Incision & Drainage of Abscess' },
  { dept: 'General Surgery', category: 'Endoscopy', name: 'Upper GI Diagnostic Endoscopy' },
  { dept: 'Orthopaedics', category: 'Plaster & Manipulation', name: 'Closed Reduction & POP Cast Application' },
  { dept: 'Ophthalmology', category: 'Minor Ophthalmic OT', name: 'Chalazion Incision & Curettage' },
  { dept: 'ENT (Otorhinolaryngology)', category: 'Minor ENT Procedure', name: 'Nasal Packing & Foreign Body Removal' },
  { dept: 'Urology', category: 'Minor Urology', name: 'DJ Stent Removal (Cystoscopic)' },
  { dept: 'Dermatology & Venereology', category: 'Dermatosurgery', name: 'Punch Skin Biopsy & Electrocautery' },
];

const GYNAE_ADULT_ADMISSIONS = GYNAE_ALL_ADMISSIONS.filter(
  (a) => a.gender === 'Female' && a.age >= 18 && !a.patientName.startsWith('Baby')
);

export const SURGERIES: SurgeryRecord[] = [
  // Exact 116 Major Gynaecologist Surgeries
  ...Array.from({ length: 116 }, (_, idx) => {
    const template = GYNAE_MAJOR_PROCEDURES[idx % GYNAE_MAJOR_PROCEDURES.length];
    const linkedAdm = GYNAE_ADULT_ADMISSIONS[idx % GYNAE_ADULT_ADMISSIONS.length];
    const opDate = NOV_2026_DATES[Math.floor((idx / 116) * NOV_2026_DATES.length)];
    return {
      surgeryId: `SUR-26-${pad(idx + 1, 4)}`,
      uhid: linkedAdm.uhid,
      ipno: linkedAdm.ipno,
      patientName: linkedAdm.patientName,
      age: linkedAdm.age,
      gender: 'Female' as const,
      facility: 'SHRI Maternal & Child Care Wing' as const,
      department: 'Obs & Gynae',
      procedureName: template.name,
      procedureCategory: template.category,
      majorMinor: 'Major' as const,
      surgeon: linkedAdm.doctorName || pick(DOCTORS_BY_DEPT['Obs & Gynae']),
      anaesthetist: pick(ANAESTHETISTS),
      operationDate: opDate,
      operationTime: randomTime(8, 17),
      emergencyElective: rng() < 0.28 ? ('Emergency' as const) : ('Elective' as const),
    };
  }),
  // Exact 228 Minor Obs & Gynae Surgeries
  ...Array.from({ length: 228 }, (_, idx) => {
    const template = GYNAE_MINOR_PROCEDURES[idx % GYNAE_MINOR_PROCEDURES.length];
    const linkedAdm = GYNAE_ADULT_ADMISSIONS[(idx * 5 + 3) % GYNAE_ADULT_ADMISSIONS.length];
    const opDate = NOV_2026_DATES[Math.floor((idx / 228) * NOV_2026_DATES.length)];
    return {
      surgeryId: `SUR-26-${pad(116 + idx + 1, 4)}`,
      uhid: linkedAdm.uhid,
      ipno: linkedAdm.ipno,
      patientName: linkedAdm.patientName,
      age: linkedAdm.age,
      gender: 'Female' as const,
      facility: 'SHRI Maternal & Child Care Wing' as const,
      department: 'Obs & Gynae',
      procedureName: template.name,
      procedureCategory: template.category,
      majorMinor: 'Minor' as const,
      surgeon: linkedAdm.doctorName || pick(DOCTORS_BY_DEPT['Obs & Gynae']),
      anaesthetist: rng() < 0.4 ? pick(ANAESTHETISTS) : 'Local / Sedation (Surgeon)',
      operationDate: opDate,
      operationTime: randomTime(8, 18),
      emergencyElective: rng() < 0.22 ? ('Emergency' as const) : ('Elective' as const),
    };
  }),
  // Other Departments: 140 Major + 185 Minor
  ...Array.from({ length: 140 }, (_, idx) => {
    const template = OTHER_MAJOR_PROCEDURES[idx % OTHER_MAJOR_PROCEDURES.length];
    const deptIpd = OTHER_IPD_ADMISSIONS.filter((a) => a.department === template.dept);
    const linkedAdm = deptIpd.length > 0 ? deptIpd[idx % deptIpd.length] : OTHER_IPD_ADMISSIONS[idx % OTHER_IPD_ADMISSIONS.length];
    const opDate = NOV_2026_DATES[Math.floor((idx / 140) * NOV_2026_DATES.length)];
    return {
      surgeryId: `SUR-26-${pad(344 + idx + 1, 4)}`,
      uhid: linkedAdm.uhid,
      ipno: linkedAdm.ipno,
      patientName: linkedAdm.patientName,
      age: linkedAdm.age,
      gender: linkedAdm.gender,
      facility: DEPARTMENT_FACILITY_MAP[template.dept],
      department: template.dept,
      procedureName: template.name,
      procedureCategory: template.category,
      majorMinor: 'Major' as const,
      surgeon: pick(DOCTORS_BY_DEPT[template.dept]),
      anaesthetist: pick(ANAESTHETISTS),
      operationDate: opDate,
      operationTime: randomTime(8, 17),
      emergencyElective: rng() < 0.24 ? ('Emergency' as const) : ('Elective' as const),
    };
  }),
  ...Array.from({ length: 185 }, (_, idx) => {
    const template = OTHER_MINOR_PROCEDURES[idx % OTHER_MINOR_PROCEDURES.length];
    const deptIpd = OTHER_IPD_ADMISSIONS.filter((a) => a.department === template.dept);
    const linkedAdm = deptIpd.length > 0 ? deptIpd[idx % deptIpd.length] : OTHER_IPD_ADMISSIONS[(idx + 40) % OTHER_IPD_ADMISSIONS.length];
    const opDate = NOV_2026_DATES[Math.floor((idx / 185) * NOV_2026_DATES.length)];
    return {
      surgeryId: `SUR-26-${pad(484 + idx + 1, 4)}`,
      uhid: linkedAdm.uhid,
      ipno: linkedAdm.ipno,
      patientName: linkedAdm.patientName,
      age: linkedAdm.age,
      gender: linkedAdm.gender,
      facility: DEPARTMENT_FACILITY_MAP[template.dept],
      department: template.dept,
      procedureName: template.name,
      procedureCategory: template.category,
      majorMinor: 'Minor' as const,
      surgeon: pick(DOCTORS_BY_DEPT[template.dept]),
      anaesthetist: rng() < 0.3 ? pick(ANAESTHETISTS) : 'Local Anaesthesia (Surgeon)',
      operationDate: opDate,
      operationTime: randomTime(8, 18),
      emergencyElective: rng() < 0.2 ? ('Emergency' as const) : ('Elective' as const),
    };
  }),
];

// 5. DELIVERIES in Nov 2026 (Gynaecologist / Obs & Gynae):
//    EXACTLY 112 Deliveries: 66 Normal Vaginal, 10 Operative Vaginal, 36 Caesarean (LSCS)
const DELIVERY_QUOTA: DeliveryRecord['deliveryType'][] = [
  ...Array(66).fill('Normal Vaginal Delivery'),
  ...Array(10).fill('Operative Vaginal Delivery'),
  ...Array(36).fill('Caesarean Section'),
];

export const DELIVERIES: DeliveryRecord[] = DELIVERY_QUOTA.map((deliveryType, idx) => {
  const adm = GYNAE_ADULT_ADMISSIONS[idx % GYNAE_ADULT_ADMISSIONS.length];
  const delDate = NOV_2026_DATES[Math.floor((idx / DELIVERY_QUOTA.length) * NOV_2026_DATES.length)];
  return {
    deliveryId: `DEL-26-${pad(idx + 1, 4)}`,
    uhid: adm.uhid,
    ipno: adm.ipno,
    patientName: adm.patientName,
    age: adm.age,
    facility: 'SHRI Maternal & Child Care Wing',
    deliveryType,
    gravidaPara: `G${randInt(1, 3)}P${randInt(0, 2)}`,
    gestationalWeeks: randInt(37, 41),
    babyGender: rng() < 0.52 ? 'Male' : 'Female',
    birthWeightKg: Number((2.5 + rng() * 1.2).toFixed(2)),
    obstetrician: adm.doctorName || pick(DOCTORS_BY_DEPT['Obs & Gynae']),
    deliveryDate: delDate,
    deliveryTime: randomTime(0, 23),
  };
});

// 6. RADIOLOGY RECORDS in Nov 2026:
//    - Gynaecologist (Obs & Gynae) EXACT PDF counts:
//        X-ray: 49 IPD + 76 OPD = 125
//        Ultrasound/USG: 37 IPD + 91 OPD = 128
//        CT Scan: 5 IPD + 10 OPD = 15
//        MRI: 3 IPD + 7 OPD = 10
//    - Other departments: realistic imaging studies across hospital departments
const GYNAE_RADIOLOGY_TESTS: Record<RadiologyModality, string[]> = {
  'X-ray': [
    'Chest X-Ray PA View (Pre-Op Fitness)',
    'X-Ray Pelvis / KUB Plain',
    'Hysterosalpingography (HSG)',
    'X-Ray Erect Abdomen (Post-Op Ileus)',
  ],
  'Ultrasound/USG': [
    'USG Lower Abdomen & Pelvis (Gynae TVS/TAS)',
    'USG Obstetric TIFFA / Anomaly Scan',
    'USG Obstetric Growth & Color Doppler',
    'USG Early Pregnancy Viability Scan',
    'USG Follicular Monitoring Study',
  ],
  'CT Scan': [
    'CECT Abdomen & Pelvis (Ovarian / Uterine Mass)',
    'CT Pelvimetry & Urogram',
    'HRCT Thorax (Pre-Op Evaluation)',
  ],
  MRI: [
    'MRI Pelvis with Contrast (Fibroid / Endometriosis)',
    'MRI Placenta Accreta Spectrum Protocol',
    'MRI Brain (Postpartum / Eclampsia Workup)',
  ],
};

const OTHER_RADIOLOGY_TESTS: Record<RadiologyModality, string[]> = {
  'X-ray': [
    'Chest X-Ray PA View',
    'X-Ray Lumbosacral Spine AP/Lat',
    'X-Ray Knee Joint AP/Lat',
    'X-Ray Abdomen Erect',
  ],
  'Ultrasound/USG': [
    'USG Whole Abdomen & KUB',
    'Color Doppler Lower Limb Venous',
    'USG Thyroid & Neck',
  ],
  'CT Scan': ['NCCT Brain / Head', 'CECT Abdomen & Pelvis', 'HRCT Thorax'],
  MRI: ['MRI Brain with Stroke Protocol', 'MRI Lumbosacral Spine', 'MRI Knee Joint'],
};

const GYNAE_RAD_SPEC: Array<{ modality: RadiologyModality; opdIpd: 'OPD' | 'IPD'; count: number }> = [
  { modality: 'X-ray', opdIpd: 'IPD', count: 49 },
  { modality: 'X-ray', opdIpd: 'OPD', count: 76 },
  { modality: 'Ultrasound/USG', opdIpd: 'IPD', count: 37 },
  { modality: 'Ultrasound/USG', opdIpd: 'OPD', count: 91 },
  { modality: 'CT Scan', opdIpd: 'IPD', count: 5 },
  { modality: 'CT Scan', opdIpd: 'OPD', count: 10 },
  { modality: 'MRI', opdIpd: 'IPD', count: 3 },
  { modality: 'MRI', opdIpd: 'OPD', count: 7 },
];

const OTHER_RAD_SPEC: Array<{ modality: RadiologyModality; opdIpd: 'OPD' | 'IPD'; count: number }> = [
  { modality: 'X-ray', opdIpd: 'IPD', count: 110 },
  { modality: 'X-ray', opdIpd: 'OPD', count: 195 },
  { modality: 'Ultrasound/USG', opdIpd: 'IPD', count: 65 },
  { modality: 'Ultrasound/USG', opdIpd: 'OPD', count: 130 },
  { modality: 'CT Scan', opdIpd: 'IPD', count: 22 },
  { modality: 'CT Scan', opdIpd: 'OPD', count: 34 },
  { modality: 'MRI', opdIpd: 'IPD', count: 12 },
  { modality: 'MRI', opdIpd: 'OPD', count: 20 },
];

export const RADIOLOGY_RECORDS: RadiologyRecord[] = (() => {
  const list: RadiologyRecord[] = [];
  let seq = 1;
  // Exact Gynaecologist Radiology counts
  for (const spec of GYNAE_RAD_SPEC) {
    for (let i = 0; i < spec.count; i++) {
      const patient = GYNAE_FEMALE_PATIENTS[(seq * 9 + 2) % GYNAE_FEMALE_PATIENTS.length];
      const invDate = NOV_2026_DATES[Math.floor((i / spec.count) * NOV_2026_DATES.length)];
      list.push({
        investigationId: `RAD-26-${pad(seq, 5)}`,
        uhid: patient.uhid,
        patientName: patient.patientName,
        age: patient.age,
        gender: 'Female',
        facility: 'SHRI Maternal & Child Care Wing',
        modality: spec.modality,
        investigation: pick(GYNAE_RADIOLOGY_TESTS[spec.modality]),
        department: 'Obs & Gynae',
        investigationDate: invDate,
        opdIpd: spec.opdIpd,
        referringDoctor: pick(DOCTORS_BY_DEPT['Obs & Gynae']),
        status: rng() < 0.85 ? 'Verified' : 'Reported',
      });
      seq++;
    }
  }
  // Other Departments
  for (const spec of OTHER_RAD_SPEC) {
    for (let i = 0; i < spec.count; i++) {
      const patient = PATIENTS[(seq * 7 + 3) % PATIENTS.length];
      const dept = OTHER_IPD_DEPTS[(seq * 3) % OTHER_IPD_DEPTS.length];
      const invDate = NOV_2026_DATES[Math.floor((i / spec.count) * NOV_2026_DATES.length)];
      list.push({
        investigationId: `RAD-26-${pad(seq, 5)}`,
        uhid: patient.uhid,
        patientName: patient.patientName,
        age: patient.age,
        gender: patient.gender,
        facility: DEPARTMENT_FACILITY_MAP[dept],
        modality: spec.modality,
        investigation: pick(OTHER_RADIOLOGY_TESTS[spec.modality]),
        department: dept,
        investigationDate: invDate,
        opdIpd: spec.opdIpd,
        referringDoctor: pick(DOCTORS_BY_DEPT[dept]),
        status: rng() < 0.85 ? 'Verified' : 'Reported',
      });
      seq++;
    }
  }
  return list;
})();

// 7. LABORATORY RECORDS in Nov 2026:
//    - Gynaecologist (Obs & Gynae) EXACT PDF counts:
//        Histopathology: 25 (15 IPD + 10 OPD)
//        Cytopathology: 32 IPD + 91 OPD = 123
//        Haematology: 114 IPD + 164 OPD = 278
//        Biochemistry: 361 IPD + 570 OPD = 931
//        Microbiology: 14 IPD + 49 OPD = 63
//    - Other departments: realistic lab workload across hospital departments
const GYNAE_LAB_TESTS: Record<LabDepartment, string[]> = {
  Haematology: [
    'Complete Blood Count (CBC) & Haemoglobin (ANC)',
    'Coagulation Profile (PT / INR / APTT)',
    'Blood Grouping, Rh Typing & Crossmatch Workup',
    'Peripheral Blood Smear & Reticulocyte Count',
  ],
  Biochemistry: [
    'OGTT / Fasting & Postprandial Glucose (GDM Screen)',
    'Liver & Renal Function Tests (Pre-Eclampsia Profile)',
    'Serum Beta-hCG & Thyroid Profile (TSH)',
    'Serum CA-125, LDH & Uric Acid',
    'Serum Electrolytes & Serum Ferritin',
  ],
  Microbiology: [
    'High Vaginal Swab (HVS) Culture & Sensitivity',
    'Urine Culture & Antibiotic Susceptibility (ANC)',
    'Blood Culture & Sensitivity (Automated)',
    'Antenatal Serology (HBsAg / VDRL / TORCH)',
    'LSCS / Surgical Wound Swab Culture',
  ],
  Histopathology: [
    'Endometrial Curettings Histopathology',
    'Total Abdominal Hysterectomy Specimen Histopathology',
    'Cervical Biopsy Histopathology',
    'Ovarian Cystectomy Specimen Histopathology',
    'Products of Conception (POC) Histopathology',
  ],
  Cytopathology: [
    'Liquid-Based Cervical Cytology (LBC / Pap Smear)',
    'Conventional Cervical Pap Smear',
    'Ascitic / Peritoneal Washing Cytology',
    'FNAC Breast / Pelvic Lymph Node',
  ],
};

const OTHER_LAB_TESTS: Record<LabDepartment, string[]> = {
  Haematology: [
    'Complete Blood Count (CBC) with ESR',
    'Coagulation Profile (PT / INR / APTT)',
    'Peripheral Blood Smear Examination',
  ],
  Biochemistry: [
    'Liver Function Test (LFT)',
    'Kidney Function Test (KFT) & Electrolytes',
    'Lipid Profile & HbA1c',
    'Serum Amylase & Cardiac Troponin-I',
  ],
  Microbiology: [
    'Blood Culture & Sensitivity (Automated)',
    'Sputum AFB & CBNAAT Screening',
    'Urine Culture & Sensitivity',
  ],
  Histopathology: [
    'Excision Biopsy — Histopathology (Small)',
    'Resection Specimen Histopathology (Large)',
  ],
  Cytopathology: [
    'FNAC Thyroid / Lymph Node',
    'Body Fluid Cytology (Pleural / Ascitic)',
  ],
};

const GYNAE_LAB_SPEC: Array<{ dept: LabDepartment; opdIpd: 'OPD' | 'IPD'; count: number }> = [
  { dept: 'Histopathology', opdIpd: 'IPD', count: 15 },
  { dept: 'Histopathology', opdIpd: 'OPD', count: 10 },
  { dept: 'Cytopathology', opdIpd: 'IPD', count: 32 },
  { dept: 'Cytopathology', opdIpd: 'OPD', count: 91 },
  { dept: 'Haematology', opdIpd: 'IPD', count: 114 },
  { dept: 'Haematology', opdIpd: 'OPD', count: 164 },
  { dept: 'Biochemistry', opdIpd: 'IPD', count: 361 },
  { dept: 'Biochemistry', opdIpd: 'OPD', count: 570 },
  { dept: 'Microbiology', opdIpd: 'IPD', count: 14 },
  { dept: 'Microbiology', opdIpd: 'OPD', count: 49 },
];

const OTHER_LAB_SPEC: Array<{ dept: LabDepartment; opdIpd: 'OPD' | 'IPD'; count: number }> = [
  { dept: 'Histopathology', opdIpd: 'IPD', count: 24 },
  { dept: 'Histopathology', opdIpd: 'OPD', count: 16 },
  { dept: 'Cytopathology', opdIpd: 'IPD', count: 28 },
  { dept: 'Cytopathology', opdIpd: 'OPD', count: 62 },
  { dept: 'Haematology', opdIpd: 'IPD', count: 185 },
  { dept: 'Haematology', opdIpd: 'OPD', count: 260 },
  { dept: 'Biochemistry', opdIpd: 'IPD', count: 420 },
  { dept: 'Biochemistry', opdIpd: 'OPD', count: 610 },
  { dept: 'Microbiology', opdIpd: 'IPD', count: 32 },
  { dept: 'Microbiology', opdIpd: 'OPD', count: 68 },
];

export const LAB_RECORDS: LabRecord[] = (() => {
  const list: LabRecord[] = [];
  let seq = 1;
  // Exact Gynaecologist Laboratory counts
  for (const spec of GYNAE_LAB_SPEC) {
    for (let i = 0; i < spec.count; i++) {
      const patient = GYNAE_FEMALE_PATIENTS[(seq * 7 + 4) % GYNAE_FEMALE_PATIENTS.length];
      const sampleDate = NOV_2026_DATES[Math.floor((i / spec.count) * NOV_2026_DATES.length)];
      const turnaroundDays =
        spec.dept === 'Histopathology' ? randInt(2, 3) : spec.dept === 'Microbiology' ? randInt(1, 2) : 0;
      const reportDate = addDays(sampleDate, turnaroundDays, '2026-11-30');
      list.push({
        labRefNo: `LAB-${spec.dept.slice(0, 3).toUpperCase()}-26-${pad(seq, 4)}`,
        uhid: patient.uhid,
        patientName: patient.patientName,
        age: patient.age,
        gender: 'Female',
        facility: 'SHRI Maternal & Child Care Wing',
        labDepartment: spec.dept,
        investigationName: pick(GYNAE_LAB_TESTS[spec.dept]),
        clinicalDepartment: 'Obs & Gynae',
        opdIpd: spec.opdIpd,
        sampleCollectionDate: sampleDate,
        reportDate,
        referringDoctor: pick(DOCTORS_BY_DEPT['Obs & Gynae']),
        status: rng() < 0.88 ? 'Authorized' : 'Verified',
      });
      seq++;
    }
  }
  // Other Departments
  for (const spec of OTHER_LAB_SPEC) {
    for (let i = 0; i < spec.count; i++) {
      const patient = PATIENTS[(seq * 5 + 1) % PATIENTS.length];
      const clinDept = OTHER_IPD_DEPTS[(seq * 5) % OTHER_IPD_DEPTS.length];
      const sampleDate = NOV_2026_DATES[Math.floor((i / spec.count) * NOV_2026_DATES.length)];
      const turnaroundDays =
        spec.dept === 'Histopathology' ? randInt(2, 3) : spec.dept === 'Microbiology' ? randInt(1, 2) : 0;
      const reportDate = addDays(sampleDate, turnaroundDays, '2026-11-30');
      list.push({
        labRefNo: `LAB-${spec.dept.slice(0, 3).toUpperCase()}-26-${pad(seq, 4)}`,
        uhid: patient.uhid,
        patientName: patient.patientName,
        age: patient.age,
        gender: patient.gender,
        facility: DEPARTMENT_FACILITY_MAP[clinDept],
        labDepartment: spec.dept,
        investigationName: pick(OTHER_LAB_TESTS[spec.dept]),
        clinicalDepartment: clinDept,
        opdIpd: spec.opdIpd,
        sampleCollectionDate: sampleDate,
        reportDate,
        referringDoctor: pick(DOCTORS_BY_DEPT[clinDept]),
        status: rng() < 0.88 ? 'Authorized' : 'Verified',
      });
      seq++;
    }
  }
  return list;
})();

// 8. Blood Bank Records in Nov 2026 (74 units consumed in Obs & Gynae + other department & stock records)
const BLOOD_COMPONENTS: BloodComponent[] = [
  'Packed Red Blood Cells',
  'Packed Red Blood Cells',
  'Whole Blood',
  'Fresh Frozen Plasma',
  'Platelets',
  'Other Blood Components',
];

const BLOOD_GROUPS: BloodBankRecord['bloodGroup'][] = [
  'O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-',
];

export const BLOOD_BANK_RECORDS: BloodBankRecord[] = (() => {
  const list: BloodBankRecord[] = [];
  let seq = 1;

  // Exact 74 Obs & Gynae blood unit transfusions (74 units consumed incl. components)
  for (let i = 0; i < 74; i++) {
    const component = BLOOD_COMPONENTS[i % BLOOD_COMPONENTS.length];
    const date = NOV_2026_DATES[Math.floor((i / 74) * NOV_2026_DATES.length)];
    const adm = GYNAE_ADULT_ADMISSIONS[(i * 7 + 3) % GYNAE_ADULT_ADMISSIONS.length];
    list.push({
      transactionId: `BB-26-${pad(seq, 4)}`,
      date,
      facility: adm.facility,
      component,
      bloodGroup: pick(BLOOD_GROUPS),
      unitsCollected: 1,
      unitsIssued: 1,
      unitsConsumed: 1,
      uhid: adm.uhid,
      ipno: adm.ipno,
      department: 'Obs & Gynae',
      issueType: adm.admissionType === 'Emergency' ? 'Emergency Issue' : 'Patient Crossmatch',
    });
    seq++;
  }

  // Additional stock collections & other hospital department transfusions
  for (let i = 0; i < 48; i++) {
    const component = BLOOD_COMPONENTS[i % BLOOD_COMPONENTS.length];
    const date = NOV_2026_DATES[Math.floor((i / 48) * NOV_2026_DATES.length)];
    const isCollectionOnly = i % 4 === 0;
    const adm = OTHER_IPD_ADMISSIONS[(i * 9 + 2) % OTHER_IPD_ADMISSIONS.length];
    list.push({
      transactionId: `BB-26-${pad(seq, 4)}`,
      date,
      facility: isCollectionOnly ? 'SHRI Main Teaching Hospital (Langol)' : adm.facility,
      component,
      bloodGroup: pick(BLOOD_GROUPS),
      unitsCollected: isCollectionOnly ? randInt(3, 6) : 1,
      unitsIssued: isCollectionOnly ? 0 : 1,
      unitsConsumed: isCollectionOnly ? 0 : 1,
      uhid: isCollectionOnly ? null : adm.uhid,
      ipno: isCollectionOnly ? null : adm.ipno,
      department: isCollectionOnly ? 'Blood Bank & Transfusion Medicine' : adm.department,
      issueType: isCollectionOnly
        ? 'Stock Collection'
        : adm.admissionType === 'Emergency'
          ? 'Emergency Issue'
          : 'Patient Crossmatch',
    });
    seq++;
  }

  return list;
})();

// 9. Mortality Records in Nov 2026 (0 deaths in Obs & Gynae; 17 cases across other hospital departments)
const CAUSES_OF_DEATH = [
  'Acute Myocardial Infarction with Cardiogenic Shock',
  'Septic Shock Secondary to Severe Community-Acquired Pneumonia',
  'Cerebrovascular Accident (Intracerebral Haemorrhage)',
  'Decompensated Chronic Liver Disease with Hepatic Encephalopathy',
  'End-Stage Renal Disease with Multi-Organ Dysfunction',
  'Severe Polytrauma following Road Traffic Accident',
  'Advanced Carcinoma Lung with Respiratory Failure',
  'Acute Respiratory Distress Syndrome (ARDS)',
];

export const DEATH_RECORDS: DeathRecord[] = Array.from({ length: 17 }, (_, idx) => {
  const isIpd = idx < 13;
  const adm = OTHER_IPD_ADMISSIONS[(idx * 55 + 10) % OTHER_IPD_ADMISSIONS.length];
  const dateOfDeath = isIpd
    ? adm.dischargeDate || adm.admissionDate
    : NOV_2026_DATES[Math.min(NOV_2026_DATES.length - 1, 3 + idx)];

  if (isIpd) {
    adm.dischargeType = 'Expired';
    adm.dischargeDate = dateOfDeath;
    adm.status = 'Discharged';
  }

  return {
    deathRegNo: `MRD-DTH-26-${pad(idx + 1, 3)}`,
    dateOfDeath,
    timeOfDeath: randomTime(0, 23),
    uhid: adm.uhid,
    patientName: adm.patientName,
    age: Math.max(32, adm.age),
    gender: adm.gender,
    facility: adm.facility,
    department: isIpd ? adm.department : 'Emergency & Casualty',
    setting: isIpd ? 'IPD' : 'OPD',
    admissionNumber: isIpd ? adm.ipno : `OPD-CAS-26-${pad(idx + 1, 3)}`,
    causeOfDeath: CAUSES_OF_DEATH[idx % CAUSES_OF_DEATH.length],
    mccdStatus: 'Issued',
  };
});
