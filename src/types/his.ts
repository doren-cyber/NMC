export type ModuleId =
  | 'dashboard'
  | 'opd'
  | 'ipd'
  | 'admission'
  | 'discharge'
  | 'bed-occupancy'
  | 'surgery'
  | 'delivery'
  | 'laboratory'
  | 'radiology'
  | 'blood-bank'
  | 'death'
  | 'nmc-workload';

export type FacilityName =
  | 'All Facilities'
  | 'SHRI Main Teaching Hospital (Langol)'
  | 'SHRI Maternal & Child Care Wing'
  | 'SHRI Super Speciality & Trauma Block';

export type PatientTypeFilter = 'All' | 'General' | 'Emergency' | 'VIP / Private' | 'Scheme (PMJAY/CMHT)';

export type AdmissionReportGrouping =
  | 'All Records'
  | 'Speciality Wise'
  | 'Doctor Wise'
  | 'Ward Wise'
  | 'Bed Wise'
  | 'Cash/Credit Wise'
  | 'Source of Admission'
  | 'City Wise'
  | 'Country Wise'
  | 'Package Wise'
  | 'Admission Type';

export type LabDepartment =
  | 'Haematology'
  | 'Biochemistry'
  | 'Microbiology'
  | 'Histopathology'
  | 'Cytopathology';

export type RadiologyModality = 'X-ray' | 'Ultrasound/USG' | 'CT Scan' | 'MRI';

export type BloodComponent =
  | 'Whole Blood'
  | 'Packed Red Blood Cells'
  | 'Fresh Frozen Plasma'
  | 'Platelets'
  | 'Other Blood Components';

export interface PatientMaster {
  uhid: string;
  patientName: string;
  age: number;
  gender: 'Male' | 'Female';
  mobile: string;
  fatherSpouseName: string;
  address: string;
  city: string; // District/town in Manipur
  district: string;
  state: string;
  country: string;
  nationality: string;
}

export interface OpdVisit {
  opdRegNo: string;
  uhid: string;
  registrationDate: string; // YYYY-MM-DD
  registrationTime: string; // HH:mm
  patientName: string;
  age: number;
  gender: 'Male' | 'Female';
  facility: Exclude<FacilityName, 'All Facilities'>;
  department: string;
  doctorName: string;
  consultationType: 'New' | 'Follow-up';
  patientType: Exclude<PatientTypeFilter, 'All'>;
  visitStatus: 'Completed' | 'In Consultation' | 'Checked-In' | 'Cancelled';
  billingCategory: 'Cash' | 'PMJAY' | 'CMHT' | 'CGHS' | 'Corporate';
}

export interface IpdAdmission {
  ipno: string;
  uhid: string;
  admissionType: string;
  caseCode: string;
  patientName: string;
  age: number;
  ageDisplay?: string;
  gender: 'Male' | 'Female';
  mobile: string;
  fatherSpouseName: string;
  address: string;
  city: string;
  district: string;
  state: string;
  country: string;
  nationality: string;
  facility: Exclude<FacilityName, 'All Facilities'>;
  department: string;
  doctorName: string;
  wardName: string;
  bedNumber: string;
  bedType: string;
  billingCategory: 'Cash' | 'Credit' | 'PMJAY' | 'CMHT' | 'CGHS' | 'Package';
  patientType: Exclude<PatientTypeFilter, 'All'>;
  sourceOfAdmission: 'OPD' | 'Emergency / Casualty' | 'Direct Referral' | 'Antenatal Clinic';
  packageName: string;
  admissionDate: string; // YYYY-MM-DD
  admissionTime: string;
  dischargeDate: string | null;
  dischargeTime: string | null;
  dischargeType: 'Normal Discharge' | 'Referred' | 'LAMA' | 'Expired' | null;
  status: 'Admitted' | 'Discharged';
}

export interface WardConfig {
  wardCode: string;
  wardName: string;
  facility: Exclude<FacilityName, 'All Facilities'>;
  department: string;
  bedCategory: 'General Ward' | 'ICU' | 'Private Room' | 'Other Speciality';
  totalBeds: number;
  baseOccupancyRate: number; // 0-1
}

export interface DailyWardOccupancy {
  date: string; // YYYY-MM-DD
  wardCode: string;
  wardName: string;
  facility: Exclude<FacilityName, 'All Facilities'>;
  bedCategory: 'General Ward' | 'ICU' | 'Private Room' | 'Other Speciality';
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  occupancyPct: number;
}

export interface SurgeryRecord {
  surgeryId: string;
  uhid: string;
  ipno: string;
  patientName: string;
  age: number;
  gender: 'Male' | 'Female';
  facility: Exclude<FacilityName, 'All Facilities'>;
  department: string;
  procedureName: string;
  procedureCategory: string;
  majorMinor: 'Major' | 'Minor';
  surgeon: string;
  anaesthetist: string;
  operationDate: string;
  operationTime: string;
  emergencyElective: 'Emergency' | 'Elective';
}

export interface DeliveryRecord {
  deliveryId: string;
  uhid: string;
  ipno: string;
  patientName: string;
  age: number;
  facility: Exclude<FacilityName, 'All Facilities'>;
  deliveryType: 'Normal Vaginal Delivery' | 'Operative Vaginal Delivery' | 'Caesarean Section';
  gravidaPara: string;
  gestationalWeeks: number;
  babyGender: 'Male' | 'Female';
  birthWeightKg: number;
  obstetrician: string;
  deliveryDate: string;
  deliveryTime: string;
}

export interface RadiologyRecord {
  investigationId: string;
  uhid: string;
  patientName: string;
  age: number;
  gender: 'Male' | 'Female';
  facility: Exclude<FacilityName, 'All Facilities'>;
  modality: RadiologyModality;
  investigation: string;
  department: string;
  investigationDate: string;
  opdIpd: 'OPD' | 'IPD';
  referringDoctor: string;
  status: 'Reported' | 'Verified' | 'Film Issued';
}

export interface LabRecord {
  labRefNo: string;
  uhid: string;
  patientName: string;
  age: number;
  gender: 'Male' | 'Female';
  facility: Exclude<FacilityName, 'All Facilities'>;
  labDepartment: LabDepartment;
  investigationName: string;
  clinicalDepartment: string;
  opdIpd: 'OPD' | 'IPD';
  sampleCollectionDate: string;
  reportDate: string;
  referringDoctor: string;
  status: 'Authorized' | 'Verified' | 'Reported';
}

export interface BloodBankRecord {
  transactionId: string;
  date: string;
  facility: Exclude<FacilityName, 'All Facilities'>;
  component: BloodComponent;
  bloodGroup: 'O+' | 'A+' | 'B+' | 'AB+' | 'O-' | 'A-' | 'B-' | 'AB-';
  unitsCollected: number;
  unitsIssued: number;
  unitsConsumed: number;
  uhid: string | null;
  ipno: string | null;
  department: string;
  issueType: 'Patient Crossmatch' | 'Emergency Issue' | 'Stock Collection';
}

export interface DeathRecord {
  deathRegNo: string;
  dateOfDeath: string;
  timeOfDeath: string;
  uhid: string;
  patientName: string;
  age: number;
  gender: 'Male' | 'Female';
  facility: Exclude<FacilityName, 'All Facilities'>;
  department: string;
  setting: 'IPD' | 'OPD';
  admissionNumber: string; // IPNO or OPD-CAS ref
  causeOfDeath: string;
  mccdStatus: 'Issued' | 'Pending';
}

export interface NmcWorkingDaysConfig {
  opd: number;
  radiology: number;
  haematology: number;
  biochemistry: number;
  microbiology: number;
  histopathology: number;
  cytopathology: number;
}

export type ScreenshotReportKey =
  | 'opd-attendance'
  | 'ipd-admission'
  | 'ipd-discharge'
  | 'major-surgery'
  | 'minor-surgery'
  | 'delivery-register'
  | 'haematology-workload'
  | 'biochemistry-workload'
  | 'microbiology-workload'
  | 'radiology-workload'
  | 'histopathology-workload'
  | 'cytopathology-workload'
  | 'blood-bank-consumption'
  | 'death-register'
  | 'nmc-consolidated';
