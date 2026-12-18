import React, { useEffect, useMemo } from 'react';
import {
  DELIVERIES,
  IPD_ADMISSIONS,
  LAB_RECORDS,
  OPD_VISITS,
  RADIOLOGY_RECORDS,
  SURGERIES,
  BLOOD_BANK_RECORDS,
  DEATH_RECORDS,
  DAILY_BED_OCCUPANCY,
} from '../data/mockHospitalData';
import { FacilityName, ModuleId } from '../types/his';
import { computeNmcWorkloadSummary, getDefaultWorkingDays, inRange, matchesFacility } from '../utils/calculations';
import { ExportColumn, ExportContext } from '../utils/exportUtils';
import { ReportHeaderBanner } from '../components/ReportHeaderBanner';

export interface ActiveExportHandler {
  exportExcel: () => void;
  exportPdf: () => void;
  title: string;
}

interface DashboardModuleProps {
  facility: FacilityName;
  department?: string;
  fromDate: string;
  toDate: string;
  generatedAt: string;
  onNavigate: (mod: ModuleId) => void;
  onRegisterExport: (handler: ActiveExportHandler) => void;
  exportExcelFn: <T>(rows: T[], cols: ExportColumn<T>[], ctx: ExportContext, prefix: string) => void;
  exportPdfFn: <T>(rows: T[], cols: ExportColumn<T>[], ctx: ExportContext, prefix: string) => void;
}

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const DashboardModule: React.FC<DashboardModuleProps> = ({
  facility,
  department = 'All',
  fromDate,
  toDate,
  generatedAt,
  onNavigate,
  onRegisterExport,
  exportExcelFn,
  exportPdfFn,
}) => {
  const workingDays = useMemo(() => getDefaultWorkingDays(fromDate, toDate), [fromDate, toDate]);

  const nmcSummary = useMemo(
    () => computeNmcWorkloadSummary(fromDate, toDate, facility, workingDays, department),
    [fromDate, toDate, facility, workingDays, department]
  );

  const stats = useMemo(() => {
    const matchesDept = (recDept: string) => department === 'All' || recDept === department;
    const opd = OPD_VISITS.filter(
      (v) =>
        inRange(v.registrationDate, fromDate, toDate) &&
        matchesFacility(v.facility, facility) &&
        matchesDept(v.department) &&
        v.visitStatus !== 'Cancelled'
    );
    const adm = IPD_ADMISSIONS.filter(
      (a) =>
        inRange(a.admissionDate, fromDate, toDate) &&
        matchesFacility(a.facility, facility) &&
        matchesDept(a.department)
    );
    const disc = IPD_ADMISSIONS.filter(
      (a) =>
        a.dischargeDate &&
        inRange(a.dischargeDate, fromDate, toDate) &&
        matchesFacility(a.facility, facility) &&
        matchesDept(a.department)
    );
    const surg = SURGERIES.filter(
      (s) =>
        inRange(s.operationDate, fromDate, toDate) &&
        matchesFacility(s.facility, facility) &&
        matchesDept(s.department)
    );
    const del =
      department === 'All' || department === 'Gynaecologist'
        ? DELIVERIES.filter(
            (d) => inRange(d.deliveryDate, fromDate, toDate) && matchesFacility(d.facility, facility)
          )
        : [];
    const rad = RADIOLOGY_RECORDS.filter(
      (r) =>
        inRange(r.investigationDate, fromDate, toDate) &&
        matchesFacility(r.facility, facility) &&
        matchesDept(r.department)
    );
    const lab = LAB_RECORDS.filter(
      (l) =>
        inRange(l.sampleCollectionDate, fromDate, toDate) &&
        matchesFacility(l.facility, facility) &&
        matchesDept(l.clinicalDepartment)
    );
    const bb = BLOOD_BANK_RECORDS.filter(
      (b) =>
        inRange(b.date, fromDate, toDate) &&
        matchesFacility(b.facility, facility) &&
        matchesDept(b.department)
    );
    const deaths = DEATH_RECORDS.filter(
      (d) =>
        inRange(d.dateOfDeath, fromDate, toDate) &&
        matchesFacility(d.facility, facility) &&
        matchesDept(d.department)
    );

    return {
      totalOpd: opd.length,
      newOpd: opd.filter((o) => o.consultationType === 'New').length,
      totalAdm: adm.length,
      totalDisc: disc.length,
      currentInpatients: IPD_ADMISSIONS.filter(
        (a) => a.status === 'Admitted' && matchesFacility(a.facility, facility) && matchesDept(a.department)
      ).length,
      majorSurg: surg.filter((s) => s.majorMinor === 'Major').length,
      minorSurg: surg.filter((s) => s.majorMinor === 'Minor').length,
      totalDel: del.length,
      lscs: del.filter((d) => d.deliveryType === 'Caesarean Section').length,
      radTotal: rad.length,
      labTotal: lab.length,
      bloodConsumed: bb.reduce((s, b) => s + b.unitsConsumed, 0),
      totalDeaths: deaths.length,
    };
  }, [facility, department, fromDate, toDate]);

  // Monthly trends for 2026
  const monthlySeries = useMemo(() => {
    const matchesDept = (recDept: string) => department === 'All' || recDept === department;
    return MONTH_LABELS.map((label, mIdx) => {
      const prefix = `2026-${String(mIdx + 1).padStart(2, '0')}`;
      const opdCount = OPD_VISITS.filter(
        (v) =>
          v.registrationDate.startsWith(prefix) &&
          matchesFacility(v.facility, facility) &&
          matchesDept(v.department) &&
          v.visitStatus !== 'Cancelled'
      ).length;
      const admCount = IPD_ADMISSIONS.filter(
        (a) => a.admissionDate.startsWith(prefix) && matchesFacility(a.facility, facility) && matchesDept(a.department)
      ).length;

      const occRows = DAILY_BED_OCCUPANCY.filter(
        (o) => o.date.startsWith(prefix) && matchesFacility(o.facility, facility)
      );
      const totalBedsSum = occRows.reduce((s, r) => s + r.totalBeds, 0);
      const occBedsSum = occRows.reduce((s, r) => s + r.occupiedBeds, 0);
      const occPct = totalBedsSum > 0 ? (occBedsSum / totalBedsSum) * 100 : 0;

      return { label, opdCount, admCount, occPct };
    });
  }, [facility, department]);

  const moduleDirectory: Array<{
    module: ModuleId;
    code: string;
    name: string;
    recordsCount: string;
    description: string;
  }> = [
    {
      module: 'nmc-workload',
      code: 'NMC-01',
      name: 'NMC Consolidated Workload Summary',
      recordsCount: '30 Parameters',
      description: 'Monthly, Quarterly & Annual NMC assessment matrix with editable working days',
    },
    {
      module: 'opd',
      code: 'OPD-02',
      name: 'OPD Attendance & Consultation Reports',
      recordsCount: `${stats.totalOpd} Visits`,
      description: 'Department, Doctor, New/Follow-up & Patient Type attendance register',
    },
    {
      module: 'admission',
      code: 'IPD-03',
      name: 'IPD Admission Register (HISTree Standard)',
      recordsCount: `${stats.totalAdm} Admissions`,
      description: '10 grouping views (Speciality, Doctor, Ward, Bed, Cash/Credit, City, Package)',
    },
    {
      module: 'bed-occupancy',
      code: 'BED-04',
      name: 'Bed Occupancy & >75% Compliance Report',
      recordsCount: `${nmcSummary.bedStats.avgOccupancyPct.toFixed(2)}% Avg`,
      description: 'Ward-wise bed census (ICU, General, Private, Speciality) & monthly >75% compliance',
    },
    {
      module: 'surgery',
      code: 'OT-05',
      name: 'Surgery & Operative Procedure Register',
      recordsCount: `${stats.majorSurg + stats.minorSurg} Procedures`,
      description: 'Major & Minor surgeries by surgeon, anaesthetist, category & emergency/elective',
    },
    {
      module: 'delivery',
      code: 'OBG-06',
      name: 'Obstetric Delivery & LSCS Weekly Register',
      recordsCount: `${stats.totalDel} Deliveries`,
      description: 'Normal, Operative Vaginal & Caesarean sections with annual LSCS/week calculation',
    },
    {
      module: 'laboratory',
      code: 'LAB-07',
      name: 'Laboratory Workload (5 Sections)',
      recordsCount: `${stats.labTotal} Tests`,
      description: 'Haematology, Biochemistry, Microbiology, Histopathology & Cytopathology (OPD/IPD)',
    },
    {
      module: 'radiology',
      code: 'RAD-08',
      name: 'Radiology & Imaging Workload',
      recordsCount: `${stats.radTotal} Studies`,
      description: 'X-Ray, Ultrasonography (USG), CT Scan & MRI with OPD/IPD bifurcation',
    },
    {
      module: 'blood-bank',
      code: 'BBK-09',
      name: 'Blood Bank Collection & Component Consumption',
      recordsCount: `${stats.bloodConsumed} Units`,
      description: 'Whole Blood, PRBC, FFP, Platelets & other component date-wise register',
    },
    {
      module: 'death',
      code: 'MRD-10',
      name: 'Hospital Mortality / Death Register',
      recordsCount: `${stats.totalDeaths} Records`,
      description: 'IPD & OPD/Casualty mortality register with department & MCCD status',
    },
  ];

  useEffect(() => {
    const cols: ExportColumn<(typeof nmcSummary.rows)[0]>[] = [
      { header: 'Sl. No', accessor: (r) => r.slNo },
      { header: 'NMC Workload Parameter', accessor: (r) => r.parameter },
      { header: 'Total / Value', accessor: (r) => r.totalDisplay },
      { header: 'Metric 3', accessor: (r) => `${r.col3Label}: ${r.col3Value}` },
      { header: 'Metric 4', accessor: (r) => `${r.col4Label}: ${r.col4Value}` },
      { header: 'Metric 5', accessor: (r) => `${r.col5Label}: ${r.col5Value}` },
    ];
    const ctx: ExportContext = {
      reportTitle: 'Executive Hospital MIS Overview & NMC Summary',
      facility,
      dateRange: `${fromDate} to ${toDate}`,
      summaryLine: `OPD: ${stats.totalOpd} | Admissions: ${stats.totalAdm} | Occupancy: ${nmcSummary.bedStats.avgOccupancyPct.toFixed(2)}%`,
    };
    onRegisterExport({
      title: 'Dashboard Overview',
      exportExcel: () => exportExcelFn(nmcSummary.rows, cols, ctx, 'HISTree_Executive_Summary'),
      exportPdf: () => exportPdfFn(nmcSummary.rows, cols, ctx, 'HISTree_Executive_Summary'),
    });
  }, [facility, fromDate, toDate, stats, nmcSummary, onRegisterExport, exportExcelFn, exportPdfFn]);

  const maxOpdMonth = Math.max(1, ...monthlySeries.map((m) => m.opdCount));

  return (
    <div className="space-y-3">
      <ReportHeaderBanner
        reportTitle="Hospital Operational Workload Overview — MIS Executive Console"
        facility={facility}
        fromDate={fromDate}
        toDate={toDate}
        department={department === 'All' ? 'All Departments (Consolidated)' : `${department} (Obs & Gynae Speciality)`}
        generatedAt={generatedAt}
      />

      {/* Primary KPI Grid — Crisp traditional MIS summary blocks */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-2">
        {[
          { label: 'Total OPD Visits', value: stats.totalOpd, sub: `${stats.newOpd} New`, mod: 'opd' as ModuleId },
          { label: 'IPD Admissions', value: stats.totalAdm, sub: `${stats.totalDisc} Discharged`, mod: 'admission' as ModuleId },
          { label: 'Current Inpatients', value: stats.currentInpatients, sub: 'Active Census', mod: 'ipd' as ModuleId },
          {
            label: 'Bed Occupancy',
            value: `${nmcSummary.bedStats.avgOccupancyPct.toFixed(1)}%`,
            sub: `${nmcSummary.bedStats.totalBeds} Total Beds`,
            mod: 'bed-occupancy' as ModuleId,
          },
          { label: 'Major / Minor OT', value: `${stats.majorSurg} / ${stats.minorSurg}`, sub: `${stats.majorSurg + stats.minorSurg} Total`, mod: 'surgery' as ModuleId },
          { label: 'Total Deliveries', value: stats.totalDel, sub: `${stats.lscs} LSCS`, mod: 'delivery' as ModuleId },
          { label: 'Lab & Radiology', value: stats.labTotal + stats.radTotal, sub: `${stats.labTotal} Lab · ${stats.radTotal} Rad`, mod: 'laboratory' as ModuleId },
          { label: 'Blood Consumed', value: stats.bloodConsumed, sub: `${stats.totalDeaths} Deaths`, mod: 'blood-bank' as ModuleId },
        ].map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => onNavigate(kpi.mod)}
            className="text-left border border-slate-300 bg-white px-2.5 py-2 hover:border-[#38a38d] hover:bg-[#eefaf7] transition-colors"
          >
            <div className="text-[10.5px] font-medium text-slate-500 truncate">{kpi.label}</div>
            <div className="text-[17px] font-bold text-slate-900 font-mono-data mt-0.5">{kpi.value}</div>
            <div className="text-[10.5px] text-[#25806d] font-medium mt-0.5 truncate">{kpi.sub}</div>
          </button>
        ))}
      </div>

      {/* Two concise visual analytics panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Monthly OPD & Admission Volume Bar Chart */}
        <div className="border border-slate-300 bg-white p-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-1.5 mb-2.5">
            <h3 className="text-[12.5px] font-semibold text-slate-900">
              Monthly OPD &amp; IPD Admission Workload (2026)
            </h3>
            <div className="flex items-center gap-3 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1">
                <span className="inline-block w-2.5 h-2.5 bg-[#38a38d]" /> OPD Visits
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block w-2.5 h-2.5 bg-[#3b4a62]" /> IPD Admissions
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 560 155" className="w-full h-[155px]">
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = 125 - t * 100;
                return (
                  <g key={t}>
                    <line x1="28" y1={y} x2="550" y2={y} stroke="#e2e8f0" strokeWidth="1" />
                    <text x="24" y={y + 3} textAnchor="end" fontSize="9" fill="#64748b" className="tabular-nums">
                      {Math.round(maxOpdMonth * t)}
                    </text>
                  </g>
                );
              })}
              {monthlySeries.map((m, idx) => {
                const x = 36 + idx * 43;
                const opdH = (m.opdCount / maxOpdMonth) * 100;
                const admH = (m.admCount / maxOpdMonth) * 100;
                return (
                  <g key={m.label}>
                    <rect x={x} y={125 - opdH} width="14" height={opdH} fill="#38a38d" />
                    <rect x={x + 16} y={125 - admH} width="12" height={admH} fill="#3b4a62" />
                    <text x={x + 14} y="140" textAnchor="middle" fontSize="9.5" fill="#475569">
                      {m.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Monthly Bed Occupancy % vs 75% NMC Threshold */}
        <div className="border border-slate-300 bg-white p-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-1.5 mb-2.5">
            <h3 className="text-[12.5px] font-semibold text-slate-900">
              Monthly Bed Occupancy % vs. 75% NMC Minimum Standard
            </h3>
            <span className="text-[11px] font-medium text-emerald-700 tabular-nums">
              Annual Mean: {nmcSummary.bedStats.avgOccupancyPct.toFixed(2)}%
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 560 155" className="w-full h-[155px]">
              {[50, 65, 75, 85, 100].map((val) => {
                const y = 125 - ((val - 40) / 60) * 100;
                const isThreshold = val === 75;
                return (
                  <g key={val}>
                    <line
                      x1="30"
                      y1={y}
                      x2="550"
                      y2={y}
                      stroke={isThreshold ? '#dc2626' : '#e2e8f0'}
                      strokeDasharray={isThreshold ? '4 3' : undefined}
                      strokeWidth={isThreshold ? '1.2' : '1'}
                    />
                    <text
                      x="26"
                      y={y + 3}
                      textAnchor="end"
                      fontSize="9"
                      fill={isThreshold ? '#dc2626' : '#64748b'}
                      fontWeight={isThreshold ? 'bold' : 'normal'}
                    >
                      {val}%
                    </text>
                  </g>
                );
              })}
              {monthlySeries.map((m, idx) => {
                const x = 38 + idx * 43;
                const clamped = Math.max(40, Math.min(100, m.occPct));
                const barH = ((clamped - 40) / 60) * 100;
                const color = m.occPct >= 75 ? '#0f766e' : '#d97706';
                return (
                  <g key={m.label}>
                    <rect x={x} y={125 - barH} width="24" height={barH} fill={color} opacity="0.88" />
                    <text x={x + 12} y={121 - barH} textAnchor="middle" fontSize="8" fill="#1e293b" className="tabular-nums">
                      {m.occPct.toFixed(0)}%
                    </text>
                    <text x={x + 12} y="140" textAnchor="middle" fontSize="9.5" fill="#475569">
                      {m.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* MIS Module Navigation Directory */}
      <div className="border border-slate-300 bg-white">
        <div className="bg-[#3b4a62] px-3 py-2 text-[12px] font-semibold text-white flex items-center justify-between">
          <span>HISTree Reporting Modules — Direct Assessment Access</span>
          <span className="text-[11px] font-normal text-slate-300">
            Click any module row to open detailed register
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[11.5px]">
            <thead>
              <tr className="bg-[#f1f5f7] border-b border-slate-300 text-slate-700">
                <th className="px-3 py-1.5 text-left font-semibold border-r border-slate-200 w-24">Code</th>
                <th className="px-3 py-1.5 text-left font-semibold border-r border-slate-200">Report Module</th>
                <th className="px-3 py-1.5 text-left font-semibold border-r border-slate-200">Scope &amp; Registers Included</th>
                <th className="px-3 py-1.5 text-right font-semibold border-r border-slate-200 w-36">Current Period Volume</th>
                <th className="px-3 py-1.5 text-center font-semibold w-24">Action</th>
              </tr>
            </thead>
            <tbody>
              {moduleDirectory.map((item, idx) => (
                <tr
                  key={item.code}
                  className={`border-b border-slate-200 hover:bg-[#eefaf7]/60 ${
                    idx % 2 === 0 ? 'bg-white' : 'bg-[#f8fafb]'
                  }`}
                >
                  <td className="px-3 py-1.5 font-mono-data text-slate-600 border-r border-slate-200">
                    {item.code}
                  </td>
                  <td className="px-3 py-1.5 font-semibold text-slate-900 border-r border-slate-200">
                    {item.name}
                  </td>
                  <td className="px-3 py-1.5 text-slate-600 border-r border-slate-200">
                    {item.description}
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono-data font-semibold text-[#25806d] border-r border-slate-200">
                    {item.recordsCount}
                  </td>
                  <td className="px-3 py-1.5 text-center">
                    <button
                      type="button"
                      onClick={() => onNavigate(item.module)}
                      className="border border-[#38a38d] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#25806d] hover:bg-[#38a38d] hover:text-white transition-colors"
                    >
                      Open Report
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
