import {
  BLOOD_BANK_RECORDS,
  DAILY_BED_OCCUPANCY,
  DEATH_RECORDS,
  DELIVERIES,
  IPD_ADMISSIONS,
  LAB_RECORDS,
  OPD_VISITS,
  RADIOLOGY_RECORDS,
  SURGERIES,
  WARDS,
} from '../data/mockHospitalData';
import { FacilityName, NmcWorkingDaysConfig } from '../types/his';

export interface DatePeriodMetrics {
  calendarDays: number;
  nonSundayDays: number;
  actualWeeks: number;
}

export function getPeriodMetrics(fromDate: string, toDate: string): DatePeriodMetrics {
  const start = new Date(`${fromDate}T00:00:00Z`);
  const end = new Date(`${toDate}T00:00:00Z`);
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) {
    return { calendarDays: 1, nonSundayDays: 1, actualWeeks: 1 };
  }
  let calendarDays = 0;
  let nonSundayDays = 0;
  const cursor = new Date(start);
  while (cursor <= end) {
    calendarDays += 1;
    if (cursor.getUTCDay() !== 0) {
      nonSundayDays += 1;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  const actualWeeks = Math.max(1 / 7, calendarDays / 7);
  return {
    calendarDays: Math.max(1, calendarDays),
    nonSundayDays: Math.max(1, nonSundayDays),
    actualWeeks,
  };
}

export function getDefaultWorkingDays(fromDate: string, toDate: string): NmcWorkingDaysConfig {
  const { calendarDays, nonSundayDays } = getPeriodMetrics(fromDate, toDate);
  // Realistic teaching hospital schedule: OPD & Path/Cyto run Mon-Sat (non-Sunday minus gazetted holidays ~2% or exact non-Sunday),
  // whereas 24x7 emergency labs & radiology run all calendar days (or configurable per department).
  const opdDays = Math.max(1, nonSundayDays);
  const fullDays = Math.max(1, calendarDays);
  return {
    opd: opdDays,
    radiology: fullDays,
    haematology: fullDays,
    biochemistry: fullDays,
    microbiology: opdDays,
    histopathology: opdDays,
    cytopathology: opdDays,
  };
}

export function formatFixed2(val: number): string {
  return Number.isFinite(val) ? val.toFixed(2) : '0.00';
}

export function inRange(date: string, fromDate: string, toDate: string): boolean {
  return date >= fromDate && date <= toDate;
}

export function matchesFacility(
  recordFacility: string,
  selectedFacility: FacilityName
): boolean {
  return selectedFacility === 'All Facilities' || recordFacility === selectedFacility;
}

export interface NmcParameterRow {
  slNo: number;
  parameter: string;
  totalDisplay: string;
  col3Label: string;
  col3Value: string;
  col4Label: string;
  col4Value: string;
  col5Label: string;
  col5Value: string;
  targetModule:
    | 'opd'
    | 'ipd'
    | 'admission'
    | 'bed-occupancy'
    | 'surgery'
    | 'delivery'
    | 'laboratory'
    | 'radiology'
    | 'blood-bank'
    | 'death';
  rawTotal: number;
}

export function computeNmcWorkloadSummary(
  fromDate: string,
  toDate: string,
  facility: FacilityName,
  workingDays: NmcWorkingDaysConfig,
  department: string = 'All'
): {
  rows: NmcParameterRow[];
  periodMetrics: DatePeriodMetrics;
  bedStats: {
    totalBeds: number;
    avgOccupiedBeds: number;
    avgAvailableBeds: number;
    avgOccupancyPct: number;
    daysAbove75: number;
    totalDaysEvaluated: number;
    pctDaysAbove75: number;
  };
} {
  const periodMetrics = getPeriodMetrics(fromDate, toDate);
  const matchesDept = (recDept: string) => department === 'All' || recDept === department;

  // 1-4. OPD metrics
  const opdFiltered = OPD_VISITS.filter(
    (v) =>
      inRange(v.registrationDate, fromDate, toDate) &&
      matchesFacility(v.facility, facility) &&
      matchesDept(v.department) &&
      v.visitStatus !== 'Cancelled'
  );
  const totalOpd = opdFiltered.length;
  const newOpd = opdFiltered.filter((v) => v.consultationType === 'New').length;
  const followUpOpd = totalOpd - newOpd;
  const avgDailyOpd = totalOpd / Math.max(1, workingDays.opd);
  const avgDailyNewOpd = newOpd / Math.max(1, workingDays.opd);

  // 5-7. IPD Admissions & Bed Occupancy
  const admFiltered = IPD_ADMISSIONS.filter(
    (a) =>
      inRange(a.admissionDate, fromDate, toDate) &&
      matchesFacility(a.facility, facility) &&
      matchesDept(a.department)
  );
  const totalAdmissions = admFiltered.length;
  const emergencyAdm = admFiltered.filter((a) => a.admissionType === 'Emergency').length;
  const electiveAdm = totalAdmissions - emergencyAdm;

  const deptWards = WARDS.filter(
    (w) => matchesFacility(w.facility, facility) && (department === 'All' || w.department === department)
  );
  const activeWards =
    deptWards.length > 0 ? deptWards : WARDS.filter((w) => matchesFacility(w.facility, facility));
  const activeWardCodes = new Set(activeWards.map((w) => w.wardCode));

  const occFiltered = DAILY_BED_OCCUPANCY.filter(
    (d) =>
      inRange(d.date, fromDate, toDate) &&
      matchesFacility(d.facility, facility) &&
      activeWardCodes.has(d.wardCode)
  );

  // Aggregate by date across filtered wards
  const byDateMap = new Map<string, { total: number; occupied: number }>();
  for (const row of occFiltered) {
    const cur = byDateMap.get(row.date) ?? { total: 0, occupied: 0 };
    cur.total += row.totalBeds;
    cur.occupied += row.occupiedBeds;
    byDateMap.set(row.date, cur);
  }
  const dailyTotals = Array.from(byDateMap.values());
  const totalDaysEvaluated = dailyTotals.length;
  const daysAbove75 = dailyTotals.filter((d) => d.total > 0 && (d.occupied / d.total) * 100 >= 75).length;
  const totalBeds = activeWards.reduce((s, w) => s + w.totalBeds, 0);
  const avgOccupiedBeds =
    totalDaysEvaluated > 0
      ? dailyTotals.reduce((s, d) => s + d.occupied, 0) / totalDaysEvaluated
      : 0;
  const avgAvailableBeds = Math.max(0, totalBeds - avgOccupiedBeds);
  const avgOccupancyPct = totalBeds > 0 ? (avgOccupiedBeds / totalBeds) * 100 : 0;
  const pctDaysAbove75 = totalDaysEvaluated > 0 ? (daysAbove75 / totalDaysEvaluated) * 100 : 0;

  // 8, 22, 23. Surgeries & Procedures
  const surgFiltered = SURGERIES.filter(
    (s) =>
      inRange(s.operationDate, fromDate, toDate) &&
      matchesFacility(s.facility, facility) &&
      matchesDept(s.department)
  );
  const totalProcedures = surgFiltered.length;
  const majorSurgeries = surgFiltered.filter((s) => s.majorMinor === 'Major').length;
  const minorSurgeries = surgFiltered.filter((s) => s.majorMinor === 'Minor').length;

  // 10-13. Radiology
  const radFiltered = RADIOLOGY_RECORDS.filter(
    (r) =>
      inRange(r.investigationDate, fromDate, toDate) &&
      matchesFacility(r.facility, facility) &&
      matchesDept(r.department)
  );
  const countRad = (mod: 'X-ray' | 'Ultrasound/USG' | 'CT Scan' | 'MRI') => {
    const items = radFiltered.filter((r) => r.modality === mod);
    const opd = items.filter((r) => r.opdIpd === 'OPD').length;
    const ipd = items.filter((r) => r.opdIpd === 'IPD').length;
    return { total: items.length, opd, ipd, perDay: items.length / Math.max(1, workingDays.radiology) };
  };
  const xray = countRad('X-ray');
  const usg = countRad('Ultrasound/USG');
  const ct = countRad('CT Scan');
  const mri = countRad('MRI');

  // 9, 14-21. Laboratory
  const labFiltered = LAB_RECORDS.filter(
    (l) =>
      inRange(l.sampleCollectionDate, fromDate, toDate) &&
      matchesFacility(l.facility, facility) &&
      matchesDept(l.clinicalDepartment)
  );
  const countLab = (
    dept: 'Histopathology' | 'Cytopathology' | 'Haematology' | 'Biochemistry' | 'Microbiology',
    days: number
  ) => {
    const items = labFiltered.filter((l) => l.labDepartment === dept);
    const opd = items.filter((l) => l.opdIpd === 'OPD').length;
    const ipd = items.filter((l) => l.opdIpd === 'IPD').length;
    return {
      total: items.length,
      opd,
      ipd,
      perDay: items.length / Math.max(1, days),
      opdPerDay: opd / Math.max(1, days),
    };
  };
  const histo = countLab('Histopathology', workingDays.histopathology);
  const cyto = countLab('Cytopathology', workingDays.cytopathology);
  const haem = countLab('Haematology', workingDays.haematology);
  const biochem = countLab('Biochemistry', workingDays.biochemistry);
  const micro = countLab('Microbiology', workingDays.microbiology);

  // 24-28. Deliveries (Obs & Gynae / Gynaecologist)
  const delFiltered =
    department === 'All' || department === 'Gynaecologist'
      ? DELIVERIES.filter(
          (d) => inRange(d.deliveryDate, fromDate, toDate) && matchesFacility(d.facility, facility)
        )
      : [];
  const totalDeliveries = delFiltered.length;
  const normalDeliveries = delFiltered.filter((d) => d.deliveryType === 'Normal Vaginal Delivery').length;
  const operativeDeliveries = delFiltered.filter((d) => d.deliveryType === 'Operative Vaginal Delivery').length;
  const lscsDeliveries = delFiltered.filter((d) => d.deliveryType === 'Caesarean Section').length;
  const lscsPerWeek = lscsDeliveries / periodMetrics.actualWeeks;

  // 29. Deaths
  const deathFiltered = DEATH_RECORDS.filter(
    (d) =>
      inRange(d.dateOfDeath, fromDate, toDate) &&
      matchesFacility(d.facility, facility) &&
      matchesDept(d.department)
  );
  const totalDeaths = deathFiltered.length;
  const ipdDeaths = deathFiltered.filter((d) => d.setting === 'IPD').length;
  const opdDeaths = deathFiltered.filter((d) => d.setting === 'OPD').length;

  // 30. Blood Bank Units Consumed
  const bbFiltered = BLOOD_BANK_RECORDS.filter(
    (b) =>
      inRange(b.date, fromDate, toDate) &&
      matchesFacility(b.facility, facility) &&
      matchesDept(b.department)
  );
  const totalBloodConsumed = bbFiltered.reduce((s, b) => s + b.unitsConsumed, 0);
  const totalBloodIssued = bbFiltered.reduce((s, b) => s + b.unitsIssued, 0);
  const totalBloodCollected = bbFiltered.reduce((s, b) => s + b.unitsCollected, 0);

  const rows: NmcParameterRow[] = [
    {
      slNo: 1,
      parameter: 'Total number of outpatients',
      totalDisplay: String(totalOpd),
      col3Label: 'New OPD',
      col3Value: String(newOpd),
      col4Label: 'Follow-up OPD',
      col4Value: String(followUpOpd),
      col5Label: 'Working Days',
      col5Value: `${workingDays.opd} d`,
      targetModule: 'opd',
      rawTotal: totalOpd,
    },
    {
      slNo: 2,
      parameter: 'Average daily outpatient attendance',
      totalDisplay: formatFixed2(avgDailyOpd),
      col3Label: 'Total Visits',
      col3Value: String(totalOpd),
      col4Label: 'Working Days',
      col4Value: String(workingDays.opd),
      col5Label: 'Daily Avg',
      col5Value: `${formatFixed2(avgDailyOpd)} / day`,
      targetModule: 'opd',
      rawTotal: Number(formatFixed2(avgDailyOpd)),
    },
    {
      slNo: 3,
      parameter: 'Total number of new outpatients',
      totalDisplay: String(newOpd),
      col3Label: 'New Share',
      col3Value: totalOpd > 0 ? `${((newOpd / totalOpd) * 100).toFixed(1)}%` : '0.0%',
      col4Label: 'Follow-up',
      col4Value: String(followUpOpd),
      col5Label: 'Working Days',
      col5Value: `${workingDays.opd} d`,
      targetModule: 'opd',
      rawTotal: newOpd,
    },
    {
      slNo: 4,
      parameter: 'Average daily new outpatient attendance',
      totalDisplay: formatFixed2(avgDailyNewOpd),
      col3Label: 'New Visits',
      col3Value: String(newOpd),
      col4Label: 'Working Days',
      col4Value: String(workingDays.opd),
      col5Label: 'Daily Avg',
      col5Value: `${formatFixed2(avgDailyNewOpd)} / day`,
      targetModule: 'opd',
      rawTotal: Number(formatFixed2(avgDailyNewOpd)),
    },
    {
      slNo: 5,
      parameter: 'Total admissions',
      totalDisplay: String(totalAdmissions),
      col3Label: 'Emergency',
      col3Value: String(emergencyAdm),
      col4Label: 'Elective / Other',
      col4Value: String(electiveAdm),
      col5Label: 'Daily Avg',
      col5Value: `${formatFixed2(totalAdmissions / periodMetrics.calendarDays)} / day`,
      targetModule: 'admission',
      rawTotal: totalAdmissions,
    },
    {
      slNo: 6,
      parameter: 'Bed occupancy',
      totalDisplay: `${formatFixed2(avgOccupancyPct)}%`,
      col3Label: 'Total Beds',
      col3Value: String(totalBeds),
      col4Label: 'Avg Occupied',
      col4Value: formatFixed2(avgOccupiedBeds),
      col5Label: 'Avg Available',
      col5Value: formatFixed2(avgAvailableBeds),
      targetModule: 'bed-occupancy',
      rawTotal: Number(formatFixed2(avgOccupancyPct)),
    },
    {
      slNo: 7,
      parameter: 'Bed occupancy for the whole year above 75%',
      totalDisplay: avgOccupancyPct >= 75 ? 'Yes (> 75%)' : 'No (< 75%)',
      col3Label: 'Days >= 75%',
      col3Value: `${daysAbove75} / ${totalDaysEvaluated}`,
      col4Label: 'Compliance Rate',
      col4Value: `${formatFixed2(pctDaysAbove75)}%`,
      col5Label: 'Period Mean',
      col5Value: `${formatFixed2(avgOccupancyPct)}%`,
      targetModule: 'bed-occupancy',
      rawTotal: daysAbove75,
    },
    {
      slNo: 8,
      parameter: 'Procedures performed',
      totalDisplay: String(totalProcedures),
      col3Label: 'Major OT',
      col3Value: String(majorSurgeries),
      col4Label: 'Minor OT',
      col4Value: String(minorSurgeries),
      col5Label: 'Emergency',
      col5Value: String(surgFiltered.filter((s) => s.emergencyElective === 'Emergency').length),
      targetModule: 'surgery',
      rawTotal: totalProcedures,
    },
    {
      slNo: 9,
      parameter: 'Histopathology workload per day',
      totalDisplay: formatFixed2(histo.perDay),
      col3Label: 'Total Tests',
      col3Value: String(histo.total),
      col4Label: 'OPD / IPD',
      col4Value: `${histo.opd} / ${histo.ipd}`,
      col5Label: 'Working Days',
      col5Value: `${workingDays.histopathology} d`,
      targetModule: 'laboratory',
      rawTotal: Number(formatFixed2(histo.perDay)),
    },
    {
      slNo: 10,
      parameter: 'X-rays per day (OPD + IPD)',
      totalDisplay: formatFixed2(xray.perDay),
      col3Label: 'Total X-rays',
      col3Value: String(xray.total),
      col4Label: 'OPD / IPD',
      col4Value: `${xray.opd} / ${xray.ipd}`,
      col5Label: 'Working Days',
      col5Value: `${workingDays.radiology} d`,
      targetModule: 'radiology',
      rawTotal: Number(formatFixed2(xray.perDay)),
    },
    {
      slNo: 11,
      parameter: 'Ultrasonography per day (OPD + IPD)',
      totalDisplay: formatFixed2(usg.perDay),
      col3Label: 'Total USG',
      col3Value: String(usg.total),
      col4Label: 'OPD / IPD',
      col4Value: `${usg.opd} / ${usg.ipd}`,
      col5Label: 'Working Days',
      col5Value: `${workingDays.radiology} d`,
      targetModule: 'radiology',
      rawTotal: Number(formatFixed2(usg.perDay)),
    },
    {
      slNo: 12,
      parameter: 'CT scans per day (OPD + IPD)',
      totalDisplay: formatFixed2(ct.perDay),
      col3Label: 'Total CT',
      col3Value: String(ct.total),
      col4Label: 'OPD / IPD',
      col4Value: `${ct.opd} / ${ct.ipd}`,
      col5Label: 'Working Days',
      col5Value: `${workingDays.radiology} d`,
      targetModule: 'radiology',
      rawTotal: Number(formatFixed2(ct.perDay)),
    },
    {
      slNo: 13,
      parameter: 'MRI per day (OPD + IPD)',
      totalDisplay: formatFixed2(mri.perDay),
      col3Label: 'Total MRI',
      col3Value: String(mri.total),
      col4Label: 'OPD / IPD',
      col4Value: `${mri.opd} / ${mri.ipd}`,
      col5Label: 'Working Days',
      col5Value: `${workingDays.radiology} d`,
      targetModule: 'radiology',
      rawTotal: Number(formatFixed2(mri.perDay)),
    },
    {
      slNo: 14,
      parameter: 'Cytopathology workload per day (OPD + IPD)',
      totalDisplay: formatFixed2(cyto.perDay),
      col3Label: 'Total Tests',
      col3Value: String(cyto.total),
      col4Label: 'OPD / IPD',
      col4Value: `${cyto.opd} / ${cyto.ipd}`,
      col5Label: 'Working Days',
      col5Value: `${workingDays.cytopathology} d`,
      targetModule: 'laboratory',
      rawTotal: Number(formatFixed2(cyto.perDay)),
    },
    {
      slNo: 15,
      parameter: 'OPD Cytopathology workload per day',
      totalDisplay: formatFixed2(cyto.opdPerDay),
      col3Label: 'OPD Tests',
      col3Value: String(cyto.opd),
      col4Label: 'Share of Total',
      col4Value: cyto.total > 0 ? `${((cyto.opd / cyto.total) * 100).toFixed(1)}%` : '0.0%',
      col5Label: 'Working Days',
      col5Value: `${workingDays.cytopathology} d`,
      targetModule: 'laboratory',
      rawTotal: Number(formatFixed2(cyto.opdPerDay)),
    },
    {
      slNo: 16,
      parameter: 'Haematology workload per day (OPD + IPD)',
      totalDisplay: formatFixed2(haem.perDay),
      col3Label: 'Total Tests',
      col3Value: String(haem.total),
      col4Label: 'OPD / IPD',
      col4Value: `${haem.opd} / ${haem.ipd}`,
      col5Label: 'Working Days',
      col5Value: `${workingDays.haematology} d`,
      targetModule: 'laboratory',
      rawTotal: Number(formatFixed2(haem.perDay)),
    },
    {
      slNo: 17,
      parameter: 'OPD Haematology workload per day',
      totalDisplay: formatFixed2(haem.opdPerDay),
      col3Label: 'OPD Tests',
      col3Value: String(haem.opd),
      col4Label: 'Share of Total',
      col4Value: haem.total > 0 ? `${((haem.opd / haem.total) * 100).toFixed(1)}%` : '0.0%',
      col5Label: 'Working Days',
      col5Value: `${workingDays.haematology} d`,
      targetModule: 'laboratory',
      rawTotal: Number(formatFixed2(haem.opdPerDay)),
    },
    {
      slNo: 18,
      parameter: 'Biochemistry workload per day (OPD + IPD)',
      totalDisplay: formatFixed2(biochem.perDay),
      col3Label: 'Total Tests',
      col3Value: String(biochem.total),
      col4Label: 'OPD / IPD',
      col4Value: `${biochem.opd} / ${biochem.ipd}`,
      col5Label: 'Working Days',
      col5Value: `${workingDays.biochemistry} d`,
      targetModule: 'laboratory',
      rawTotal: Number(formatFixed2(biochem.perDay)),
    },
    {
      slNo: 19,
      parameter: 'OPD Biochemistry workload per day',
      totalDisplay: formatFixed2(biochem.opdPerDay),
      col3Label: 'OPD Tests',
      col3Value: String(biochem.opd),
      col4Label: 'Share of Total',
      col4Value: biochem.total > 0 ? `${((biochem.opd / biochem.total) * 100).toFixed(1)}%` : '0.0%',
      col5Label: 'Working Days',
      col5Value: `${workingDays.biochemistry} d`,
      targetModule: 'laboratory',
      rawTotal: Number(formatFixed2(biochem.opdPerDay)),
    },
    {
      slNo: 20,
      parameter: 'Microbiology workload per day (OPD + IPD)',
      totalDisplay: formatFixed2(micro.perDay),
      col3Label: 'Total Tests',
      col3Value: String(micro.total),
      col4Label: 'OPD / IPD',
      col4Value: `${micro.opd} / ${micro.ipd}`,
      col5Label: 'Working Days',
      col5Value: `${workingDays.microbiology} d`,
      targetModule: 'laboratory',
      rawTotal: Number(formatFixed2(micro.perDay)),
    },
    {
      slNo: 21,
      parameter: 'OPD Microbiology workload per day',
      totalDisplay: formatFixed2(micro.opdPerDay),
      col3Label: 'OPD Tests',
      col3Value: String(micro.opd),
      col4Label: 'Share of Total',
      col4Value: micro.total > 0 ? `${((micro.opd / micro.total) * 100).toFixed(1)}%` : '0.0%',
      col5Label: 'Working Days',
      col5Value: `${workingDays.microbiology} d`,
      targetModule: 'laboratory',
      rawTotal: Number(formatFixed2(micro.opdPerDay)),
    },
    {
      slNo: 22,
      parameter: 'Total major surgeries',
      totalDisplay: String(majorSurgeries),
      col3Label: 'Emergency',
      col3Value: String(surgFiltered.filter((s) => s.majorMinor === 'Major' && s.emergencyElective === 'Emergency').length),
      col4Label: 'Elective',
      col4Value: String(surgFiltered.filter((s) => s.majorMinor === 'Major' && s.emergencyElective === 'Elective').length),
      col5Label: '% of OT',
      col5Value: totalProcedures > 0 ? `${((majorSurgeries / totalProcedures) * 100).toFixed(1)}%` : '0.0%',
      targetModule: 'surgery',
      rawTotal: majorSurgeries,
    },
    {
      slNo: 23,
      parameter: 'Total minor surgeries',
      totalDisplay: String(minorSurgeries),
      col3Label: 'Emergency',
      col3Value: String(surgFiltered.filter((s) => s.majorMinor === 'Minor' && s.emergencyElective === 'Emergency').length),
      col4Label: 'Elective',
      col4Value: String(surgFiltered.filter((s) => s.majorMinor === 'Minor' && s.emergencyElective === 'Elective').length),
      col5Label: '% of OT',
      col5Value: totalProcedures > 0 ? `${((minorSurgeries / totalProcedures) * 100).toFixed(1)}%` : '0.0%',
      targetModule: 'surgery',
      rawTotal: minorSurgeries,
    },
    {
      slNo: 24,
      parameter: 'Total deliveries',
      totalDisplay: String(totalDeliveries),
      col3Label: 'Normal',
      col3Value: String(normalDeliveries),
      col4Label: 'Operative',
      col4Value: String(operativeDeliveries),
      col5Label: 'LSCS',
      col5Value: String(lscsDeliveries),
      targetModule: 'delivery',
      rawTotal: totalDeliveries,
    },
    {
      slNo: 25,
      parameter: 'Normal vaginal deliveries',
      totalDisplay: String(normalDeliveries),
      col3Label: '% of Deliveries',
      col3Value: totalDeliveries > 0 ? `${((normalDeliveries / totalDeliveries) * 100).toFixed(1)}%` : '0.0%',
      col4Label: 'Weekly Avg',
      col4Value: formatFixed2(normalDeliveries / periodMetrics.actualWeeks),
      col5Label: 'Period Weeks',
      col5Value: formatFixed2(periodMetrics.actualWeeks),
      targetModule: 'delivery',
      rawTotal: normalDeliveries,
    },
    {
      slNo: 26,
      parameter: 'Operative vaginal deliveries',
      totalDisplay: String(operativeDeliveries),
      col3Label: '% of Deliveries',
      col3Value: totalDeliveries > 0 ? `${((operativeDeliveries / totalDeliveries) * 100).toFixed(1)}%` : '0.0%',
      col4Label: 'Weekly Avg',
      col4Value: formatFixed2(operativeDeliveries / periodMetrics.actualWeeks),
      col5Label: 'Period Weeks',
      col5Value: formatFixed2(periodMetrics.actualWeeks),
      targetModule: 'delivery',
      rawTotal: operativeDeliveries,
    },
    {
      slNo: 27,
      parameter: 'Caesarean deliveries',
      totalDisplay: String(lscsDeliveries),
      col3Label: 'LSCS Rate',
      col3Value: totalDeliveries > 0 ? `${((lscsDeliveries / totalDeliveries) * 100).toFixed(1)}%` : '0.0%',
      col4Label: 'Total Del.',
      col4Value: String(totalDeliveries),
      col5Label: 'Period Weeks',
      col5Value: formatFixed2(periodMetrics.actualWeeks),
      targetModule: 'delivery',
      rawTotal: lscsDeliveries,
    },
    {
      slNo: 28,
      parameter: 'LSCS deliveries per week',
      totalDisplay: formatFixed2(lscsPerWeek),
      col3Label: 'Total LSCS',
      col3Value: String(lscsDeliveries),
      col4Label: 'Actual Weeks',
      col4Value: formatFixed2(periodMetrics.actualWeeks),
      col5Label: 'Weekly Avg',
      col5Value: `${formatFixed2(lscsPerWeek)} / wk`,
      targetModule: 'delivery',
      rawTotal: Number(formatFixed2(lscsPerWeek)),
    },
    {
      slNo: 29,
      parameter: 'Total deaths',
      totalDisplay: String(totalDeaths),
      col3Label: 'IPD Deaths',
      col3Value: String(ipdDeaths),
      col4Label: 'OPD Deaths',
      col4Value: String(opdDeaths),
      col5Label: 'Mortality %',
      col5Value: totalAdmissions > 0 ? `${((ipdDeaths / totalAdmissions) * 100).toFixed(2)}%` : '0.00%',
      targetModule: 'death',
      rawTotal: totalDeaths,
    },
    {
      slNo: 30,
      parameter: 'Total blood units consumed, including components',
      totalDisplay: String(totalBloodConsumed),
      col3Label: 'Collected',
      col3Value: String(totalBloodCollected),
      col4Label: 'Issued',
      col4Value: String(totalBloodIssued),
      col5Label: 'Consumed',
      col5Value: String(totalBloodConsumed),
      targetModule: 'blood-bank',
      rawTotal: totalBloodConsumed,
    },
  ];

  return {
    rows,
    periodMetrics,
    bedStats: {
      totalBeds,
      avgOccupiedBeds,
      avgAvailableBeds,
      avgOccupancyPct,
      daysAbove75,
      totalDaysEvaluated,
      pctDaysAbove75,
    },
  };
}
