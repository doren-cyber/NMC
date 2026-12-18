import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { DEPARTMENTS, LAB_RECORDS } from '../data/mockHospitalData';
import { FacilityName, LabDepartment, LabRecord } from '../types/his';
import { getDefaultWorkingDays, inRange, matchesFacility } from '../utils/calculations';
import { ExportColumn, ExportContext } from '../utils/exportUtils';
import { MisColumn, MisDataTable } from '../components/MisDataTable';
import { ReportHeaderBanner } from '../components/ReportHeaderBanner';
import { ActiveExportHandler } from './DashboardModule';

interface LaboratoryReportsModuleProps {
  facility: FacilityName;
  onFacilityChange: (f: FacilityName) => void;
  department: string;
  onDepartmentChange: (d: string) => void;
  fromDate: string;
  toDate: string;
  onDateChange: (from: string, to: string) => void;
  generatedAt: string;
  screenshotMode?: boolean;
  initialLabSection?: 'All' | LabDepartment;
  onRegisterExport: (handler: ActiveExportHandler) => void;
  exportExcelFn: <T>(rows: T[], cols: ExportColumn<T>[], ctx: ExportContext, prefix: string) => void;
  exportPdfFn: <T>(rows: T[], cols: ExportColumn<T>[], ctx: ExportContext, prefix: string) => void;
}

const LAB_SECTIONS: LabDepartment[] = [
  'Haematology',
  'Biochemistry',
  'Microbiology',
  'Histopathology',
  'Cytopathology',
];

export const LaboratoryReportsModule: React.FC<LaboratoryReportsModuleProps> = ({
  facility,
  onFacilityChange,
  department,
  onDepartmentChange,
  fromDate,
  toDate,
  onDateChange,
  generatedAt,
  screenshotMode = false,
  initialLabSection = 'All',
  onRegisterExport,
  exportExcelFn,
  exportPdfFn,
}) => {
  const [labSection, setLabSection] = useState<'All' | LabDepartment>(initialLabSection);
  const [opdIpdFilter, setOpdIpdFilter] = useState<'All' | 'OPD' | 'IPD'>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');

  useEffect(() => {
    setLabSection(initialLabSection);
  }, [initialLabSection]);

  const defaultWorking = useMemo(() => getDefaultWorkingDays(fromDate, toDate), [fromDate, toDate]);

  const getSectionDays = (sec: LabDepartment): number => {
    switch (sec) {
      case 'Haematology':
        return defaultWorking.haematology;
      case 'Biochemistry':
        return defaultWorking.biochemistry;
      case 'Microbiology':
        return defaultWorking.microbiology;
      case 'Histopathology':
        return defaultWorking.histopathology;
      case 'Cytopathology':
        return defaultWorking.cytopathology;
    }
  };

  const sectionSummary = useMemo(() => {
    return LAB_SECTIONS.map((sec) => {
      const items = LAB_RECORDS.filter(
        (l) =>
          l.labDepartment === sec &&
          inRange(l.sampleCollectionDate, fromDate, toDate) &&
          matchesFacility(l.facility, facility) &&
          (department === 'All' || l.clinicalDepartment === department)
      );
      const opd = items.filter((i) => i.opdIpd === 'OPD').length;
      const ipd = items.filter((i) => i.opdIpd === 'IPD').length;
      const days = getSectionDays(sec);
      return {
        section: sec,
        total: items.length,
        opd,
        ipd,
        workingDays: days,
        dailyAvg: (items.length / Math.max(1, days)).toFixed(2),
        opdDailyAvg: (opd / Math.max(1, days)).toFixed(2),
      };
    });
  }, [facility, department, fromDate, toDate, defaultWorking]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return LAB_RECORDS.filter((l) => {
      if (!inRange(l.sampleCollectionDate, fromDate, toDate)) return false;
      if (!matchesFacility(l.facility, facility)) return false;
      if (department !== 'All' && l.clinicalDepartment !== department) return false;
      if (labSection !== 'All' && l.labDepartment !== labSection) return false;
      if (opdIpdFilter !== 'All' && l.opdIpd !== opdIpdFilter) return false;
      if (q) {
        const hay = `${l.labRefNo} ${l.uhid} ${l.patientName} ${l.investigationName} ${l.referringDoctor}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [facility, department, fromDate, toDate, labSection, opdIpdFilter, searchTerm]);

  const activeStats = useMemo(() => {
    const total = filtered.length;
    const opd = filtered.filter((f) => f.opdIpd === 'OPD').length;
    const ipd = filtered.filter((f) => f.opdIpd === 'IPD').length;
    const days = labSection === 'All' ? defaultWorking.haematology : getSectionDays(labSection);
    return {
      total,
      opd,
      ipd,
      days,
      dailyAvg: (total / Math.max(1, days)).toFixed(2),
      opdDailyAvg: (opd / Math.max(1, days)).toFixed(2),
    };
  }, [filtered, labSection, defaultWorking]);

  const columns: MisColumn<LabRecord>[] = [
    {
      key: 'labRefNo',
      header: 'Lab Reference No.',
      minWidth: '130px',
      sortValue: (r) => r.labRefNo,
      render: (r) => <span className="font-mono-data font-semibold text-[#25806d]">{r.labRefNo}</span>,
    },
    {
      key: 'uhid',
      header: 'UHID',
      minWidth: '105px',
      sortValue: (r) => r.uhid,
      render: (r) => <span className="font-mono-data">{r.uhid}</span>,
    },
    {
      key: 'patientName',
      header: 'Patient Name',
      minWidth: '165px',
      sortValue: (r) => r.patientName,
      render: (r) => <span className="font-medium text-slate-900">{r.patientName}</span>,
    },
    {
      key: 'investigationName',
      header: 'Investigation Name',
      minWidth: '235px',
      sortValue: (r) => r.investigationName,
      render: (r) => r.investigationName,
    },
    {
      key: 'labDepartment',
      header: 'Lab Section',
      minWidth: '115px',
      sortValue: (r) => r.labDepartment,
      render: (r) => <span className="font-medium text-slate-800">{r.labDepartment}</span>,
    },
    {
      key: 'clinicalDepartment',
      header: 'Department',
      minWidth: '150px',
      sortValue: (r) => r.clinicalDepartment,
      render: (r) => r.clinicalDepartment,
    },
    {
      key: 'opdIpd',
      header: 'OPD/IPD',
      align: 'center',
      minWidth: '75px',
      sortValue: (r) => r.opdIpd,
      render: (r) => (
        <span className={r.opdIpd === 'IPD' ? 'font-semibold text-[#25806d]' : 'text-slate-700'}>
          {r.opdIpd}
        </span>
      ),
    },
    {
      key: 'sampleCollectionDate',
      header: 'Sample Collection Date',
      minWidth: '125px',
      sortValue: (r) => r.sampleCollectionDate,
      render: (r) => <span className="font-mono-data">{r.sampleCollectionDate}</span>,
    },
    {
      key: 'reportDate',
      header: 'Report Date',
      minWidth: '105px',
      sortValue: (r) => r.reportDate,
      render: (r) => <span className="font-mono-data">{r.reportDate}</span>,
    },
    {
      key: 'referringDoctor',
      header: 'Referring Doctor',
      minWidth: '180px',
      sortValue: (r) => r.referringDoctor,
      render: (r) => r.referringDoctor,
    },
    {
      key: 'status',
      header: 'Status',
      minWidth: '90px',
      sortValue: (r) => r.status,
      render: (r) => <span className="text-emerald-700 font-medium">{r.status}</span>,
    },
  ];

  useEffect(() => {
    const cols: ExportColumn<LabRecord>[] = [
      { header: 'Lab Reference Number', accessor: (r) => r.labRefNo },
      { header: 'UHID', accessor: (r) => r.uhid },
      { header: 'Patient Name', accessor: (r) => r.patientName },
      { header: 'Investigation Name', accessor: (r) => r.investigationName },
      { header: 'Lab Section', accessor: (r) => r.labDepartment },
      { header: 'Clinical Department', accessor: (r) => r.clinicalDepartment },
      { header: 'OPD/IPD', accessor: (r) => r.opdIpd },
      { header: 'Sample Collection Date', accessor: (r) => r.sampleCollectionDate },
      { header: 'Report Date', accessor: (r) => r.reportDate },
      { header: 'Referring Doctor', accessor: (r) => r.referringDoctor },
      { header: 'Status', accessor: (r) => r.status },
    ];
    const title = labSection === 'All' ? 'Central Laboratory Workload Report' : `${labSection} Workload Report`;
    const ctx: ExportContext = {
      reportTitle: title,
      facility,
      dateRange: `${fromDate} to ${toDate}`,
      department: labSection === 'All' ? 'All Lab Sections' : labSection,
      summaryLine: `Total: ${activeStats.total} | OPD: ${activeStats.opd} | IPD: ${activeStats.ipd} | Daily Avg: ${activeStats.dailyAvg}`,
    };
    onRegisterExport({
      title,
      exportExcel: () => exportExcelFn(filtered, cols, ctx, `HISTree_Lab_${labSection}`),
      exportPdf: () => exportPdfFn(filtered, cols, ctx, `HISTree_Lab_${labSection}`),
    });
  }, [filtered, labSection, facility, fromDate, toDate, activeStats, onRegisterExport, exportExcelFn, exportPdfFn]);

  return (
    <div className="space-y-2.5">
      <ReportHeaderBanner
        reportTitle={
          labSection === 'All'
            ? 'Central Laboratory & Pathology — Consolidated Investigation Workload Register'
            : `Department of Laboratory Services — ${labSection} Workload Register`
        }
        facility={facility}
        fromDate={fromDate}
        toDate={toDate}
        department={
          `${department === 'All' ? 'All Specialities' : department} · ${labSection === 'All' ? 'All Lab Sections' : labSection}`
        }
        generatedAt={generatedAt}
        screenshotMode={screenshotMode}
      />

      {/* 5 Lab Section Tabs + Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        <button
          type="button"
          onClick={() => setLabSection('All')}
          className={`text-left border px-2.5 py-2 transition-colors ${
            labSection === 'All' ? 'border-[#38a38d] bg-[#eefaf7]' : 'border-slate-300 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="text-[11px] font-semibold text-slate-700">All Lab Sections</div>
          <div className="text-[15px] font-bold font-mono-data text-[#25806d]">
            {sectionSummary.reduce((s, r) => s + r.total, 0)}
          </div>
          <div className="text-[10.5px] text-slate-500">Combined Investigations</div>
        </button>

        {sectionSummary.map((s) => (
          <button
            key={s.section}
            type="button"
            onClick={() => setLabSection(s.section)}
            className={`text-left border px-2.5 py-2 transition-colors ${
              labSection === s.section ? 'border-[#38a38d] bg-[#eefaf7]' : 'border-slate-300 bg-white hover:bg-slate-50'
            }`}
          >
            <div className="text-[11px] font-semibold text-slate-800 truncate">{s.section}</div>
            <div className="text-[15px] font-bold font-mono-data text-slate-900">
              {s.total}{' '}
              <span className="text-[11px] font-normal text-[#25806d]">({s.dailyAvg}/d)</span>
            </div>
            <div className="text-[10.5px] text-slate-500 tabular-nums">
              OPD: {s.opd} ({s.opdDailyAvg}/d) · IPD: {s.ipd}
            </div>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="border border-slate-300 bg-[#f8fafb] p-2.5 no-print">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 items-end text-[11.5px]">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Facility</label>
            <select
              value={facility}
              onChange={(e) => onFacilityChange(e.target.value as FacilityName)}
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
            >
              <option value="All Facilities">All Facilities</option>
              <option value="SHRI Main Teaching Hospital (Langol)">SHRI Main Teaching Hospital</option>
              <option value="SHRI Maternal & Child Care Wing">SHRI Maternal &amp; Child Wing</option>
              <option value="SHRI Super Speciality & Trauma Block">SHRI Super Speciality Block</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Speciality / Dept</label>
            <select
              value={department}
              onChange={(e) => onDepartmentChange(e.target.value)}
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
            >
              <option value="All">All Specialities</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">OPD / IPD Bifurcation</label>
            <select
              value={opdIpdFilter}
              onChange={(e) => setOpdIpdFilter(e.target.value as 'All' | 'OPD' | 'IPD')}
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
            >
              <option value="All">Both OPD &amp; IPD</option>
              <option value="OPD">OPD Only</option>
              <option value="IPD">IPD Only</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">From Date</label>
            <input
              type="date"
              value={fromDate}
              min="2026-01-01"
              max={toDate}
              onChange={(e) => onDateChange(e.target.value, toDate)}
              className="w-full border border-slate-300 bg-white px-2 py-1 font-mono-data text-[11.5px]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">To Date</label>
            <input
              type="date"
              value={toDate}
              min={fromDate}
              max="2026-12-17"
              onChange={(e) => onDateChange(fromDate, e.target.value)}
              className="w-full border border-slate-300 bg-white px-2 py-1 font-mono-data text-[11.5px]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Search</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Lab Ref, UHID, Test..."
                className="w-full border border-slate-300 bg-white pl-7 pr-2 py-1 text-[11.5px]"
              />
            </div>
          </div>
        </div>
      </div>

      <MisDataTable
        data={filtered}
        columns={columns}
        rowKey={(r) => r.labRefNo}
        totalLabel={`Total ${labSection === 'All' ? 'Laboratory' : labSection} Investigations`}
        totalValue={`${filtered.length} (Daily Avg: ${activeStats.dailyAvg})`}
        screenshotMode={screenshotMode}
      />
    </div>
  );
};
