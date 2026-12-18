import React, { useEffect, useMemo, useState } from 'react';
import { Search, RotateCcw } from 'lucide-react';
import { DEPARTMENTS, DOCTORS_BY_DEPT, OPD_VISITS } from '../data/mockHospitalData';
import { FacilityName, OpdVisit, PatientTypeFilter } from '../types/his';
import { getPeriodMetrics, inRange, matchesFacility } from '../utils/calculations';
import { ExportColumn, ExportContext } from '../utils/exportUtils';
import { MisColumn, MisDataTable } from '../components/MisDataTable';
import { ReportHeaderBanner } from '../components/ReportHeaderBanner';
import { ActiveExportHandler } from './DashboardModule';

interface OpdReportsModuleProps {
  facility: FacilityName;
  onFacilityChange: (f: FacilityName) => void;
  department: string;
  onDepartmentChange: (d: string) => void;
  fromDate: string;
  toDate: string;
  onDateChange: (from: string, to: string) => void;
  generatedAt: string;
  screenshotMode?: boolean;
  onRegisterExport: (handler: ActiveExportHandler) => void;
  exportExcelFn: <T>(rows: T[], cols: ExportColumn<T>[], ctx: ExportContext, prefix: string) => void;
  exportPdfFn: <T>(rows: T[], cols: ExportColumn<T>[], ctx: ExportContext, prefix: string) => void;
}

export const OpdReportsModule: React.FC<OpdReportsModuleProps> = ({
  facility,
  onFacilityChange,
  department,
  onDepartmentChange,
  fromDate,
  toDate,
  onDateChange,
  generatedAt,
  screenshotMode = false,
  onRegisterExport,
  exportExcelFn,
  exportPdfFn,
}) => {
  const [doctor, setDoctor] = useState<string>('All');
  const [patientType, setPatientType] = useState<PatientTypeFilter>('All');
  const [consultType, setConsultType] = useState<'All' | 'New' | 'Follow-up'>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [viewMode, setViewMode] = useState<'register' | 'dept-summary'>('register');

  const availableDoctors = useMemo(() => {
    if (department !== 'All') {
      return DOCTORS_BY_DEPT[department] || [];
    }
    return Object.values(DOCTORS_BY_DEPT).flat();
  }, [department]);

  const filteredVisits = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return OPD_VISITS.filter((v) => {
      if (!inRange(v.registrationDate, fromDate, toDate)) return false;
      if (!matchesFacility(v.facility, facility)) return false;
      if (department !== 'All' && v.department !== department) return false;
      if (doctor !== 'All' && v.doctorName !== doctor) return false;
      if (patientType !== 'All' && v.patientType !== patientType) return false;
      if (consultType !== 'All' && v.consultationType !== consultType) return false;
      if (q) {
        const hay = `${v.uhid} ${v.opdRegNo} ${v.patientName} ${v.doctorName} ${v.department}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [facility, fromDate, toDate, department, doctor, patientType, consultType, searchTerm]);

  const summary = useMemo(() => {
    const active = filteredVisits.filter((v) => v.visitStatus !== 'Cancelled');
    const newCount = active.filter((v) => v.consultationType === 'New').length;
    const followCount = active.filter((v) => v.consultationType === 'Follow-up').length;
    const { nonSundayDays } = getPeriodMetrics(fromDate, toDate);
    const avgDaily = active.length / Math.max(1, nonSundayDays);
    return {
      totalOpd: active.length,
      newOpd: newCount,
      followUpOpd: followCount,
      avgDailyOpd: avgDaily.toFixed(2),
      workingDays: nonSundayDays,
    };
  }, [filteredVisits, fromDate, toDate]);

  const deptSummaryRows = useMemo(() => {
    const map = new Map<string, { dept: string; total: number; newV: number; followV: number; male: number; female: number }>();
    for (const v of filteredVisits) {
      if (v.visitStatus === 'Cancelled') continue;
      const cur = map.get(v.department) ?? {
        dept: v.department,
        total: 0,
        newV: 0,
        followV: 0,
        male: 0,
        female: 0,
      };
      cur.total += 1;
      if (v.consultationType === 'New') cur.newV += 1;
      else cur.followV += 1;
      if (v.gender === 'Male') cur.male += 1;
      else cur.female += 1;
      map.set(v.department, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [filteredVisits]);

  const columns: MisColumn<OpdVisit>[] = [
    {
      key: 'uhid',
      header: 'UHID',
      minWidth: '105px',
      sortValue: (r) => r.uhid,
      render: (r) => <span className="font-mono-data text-slate-900 font-medium">{r.uhid}</span>,
    },
    {
      key: 'opdRegNo',
      header: 'OPD Registration No.',
      minWidth: '125px',
      sortValue: (r) => r.opdRegNo,
      render: (r) => <span className="font-mono-data text-[#25806d] font-medium">{r.opdRegNo}</span>,
    },
    {
      key: 'registrationDate',
      header: 'Registration Date',
      minWidth: '120px',
      sortValue: (r) => `${r.registrationDate} ${r.registrationTime}`,
      render: (r) => (
        <span className="font-mono-data">
          {r.registrationDate} {r.registrationTime}
        </span>
      ),
    },
    {
      key: 'patientName',
      header: 'Patient Name',
      minWidth: '175px',
      sortValue: (r) => r.patientName,
      render: (r) => <span className="font-medium text-slate-900">{r.patientName}</span>,
    },
    {
      key: 'age',
      header: 'Age',
      align: 'right',
      minWidth: '55px',
      sortValue: (r) => r.age,
      render: (r) => `${r.age} Y`,
    },
    {
      key: 'gender',
      header: 'Gender',
      minWidth: '65px',
      sortValue: (r) => r.gender,
      render: (r) => r.gender,
    },
    {
      key: 'department',
      header: 'Department',
      minWidth: '165px',
      sortValue: (r) => r.department,
      render: (r) => r.department,
    },
    {
      key: 'doctorName',
      header: 'Doctor Name',
      minWidth: '190px',
      sortValue: (r) => r.doctorName,
      render: (r) => r.doctorName,
    },
    {
      key: 'consultationType',
      header: 'Consultation Type',
      minWidth: '115px',
      sortValue: (r) => r.consultationType,
      render: (r) => (
        <span className={r.consultationType === 'New' ? 'font-semibold text-[#25806d]' : 'text-slate-700'}>
          {r.consultationType}
        </span>
      ),
    },
    {
      key: 'patientType',
      header: 'Patient Type',
      minWidth: '125px',
      sortValue: (r) => r.patientType,
      render: (r) => r.patientType,
    },
    {
      key: 'visitStatus',
      header: 'Visit Status',
      minWidth: '100px',
      sortValue: (r) => r.visitStatus,
      render: (r) => (
        <span
          className={
            r.visitStatus === 'Completed'
              ? 'text-emerald-700 font-medium'
              : r.visitStatus === 'Cancelled'
                ? 'text-rose-700 font-medium'
                : 'text-amber-700 font-medium'
          }
        >
          {r.visitStatus}
        </span>
      ),
    },
  ];

  useEffect(() => {
    const exportCols: ExportColumn<OpdVisit>[] = [
      { header: 'UHID', accessor: (r) => r.uhid },
      { header: 'OPD Registration No', accessor: (r) => r.opdRegNo },
      { header: 'Registration Date', accessor: (r) => `${r.registrationDate} ${r.registrationTime}` },
      { header: 'Patient Name', accessor: (r) => r.patientName },
      { header: 'Age', accessor: (r) => r.age },
      { header: 'Gender', accessor: (r) => r.gender },
      { header: 'Department', accessor: (r) => r.department },
      { header: 'Doctor Name', accessor: (r) => r.doctorName },
      { header: 'Consultation Type', accessor: (r) => r.consultationType },
      { header: 'Patient Type', accessor: (r) => r.patientType },
      { header: 'Visit Status', accessor: (r) => r.visitStatus },
    ];
    const ctx: ExportContext = {
      reportTitle: 'OPD Attendance & Consultation Register',
      facility,
      dateRange: `${fromDate} to ${toDate}`,
      department: department === 'All' ? 'All Departments' : department,
      summaryLine: `Total OPD: ${summary.totalOpd} | New: ${summary.newOpd} | Follow-up: ${summary.followUpOpd} | Daily Avg: ${summary.avgDailyOpd}`,
    };
    onRegisterExport({
      title: 'OPD Attendance Report',
      exportExcel: () => exportExcelFn(filteredVisits, exportCols, ctx, 'HISTree_OPD_Report'),
      exportPdf: () => exportPdfFn(filteredVisits, exportCols, ctx, 'HISTree_OPD_Report'),
    });
  }, [filteredVisits, facility, fromDate, toDate, department, summary, onRegisterExport, exportExcelFn, exportPdfFn]);

  return (
    <div className="space-y-2.5">
      <ReportHeaderBanner
        reportTitle="Outpatient Department (OPD) Attendance & Consultation Register"
        facility={facility}
        fromDate={fromDate}
        toDate={toDate}
        department={department === 'All' ? 'All Specialities / Departments' : department}
        generatedAt={generatedAt}
        screenshotMode={screenshotMode}
      />

      {/* Selection Criteria Toolbar */}
      <div className="border border-slate-300 bg-[#f8fafb] p-2.5 no-print">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2 items-end text-[11.5px]">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Facility</label>
            <select
              value={facility}
              onChange={(e) => onFacilityChange(e.target.value as FacilityName)}
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px] focus:outline-none focus:border-[#38a38d]"
            >
              <option value="All Facilities">All Facilities</option>
              <option value="SHRI Main Teaching Hospital (Langol)">SHRI Main Teaching Hospital</option>
              <option value="SHRI Maternal & Child Care Wing">SHRI Maternal &amp; Child Wing</option>
              <option value="SHRI Super Speciality & Trauma Block">SHRI Super Speciality Block</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Department / Speciality</label>
            <select
              value={department}
              onChange={(e) => {
                onDepartmentChange(e.target.value);
                setDoctor('All');
              }}
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px] focus:outline-none focus:border-[#38a38d]"
            >
              <option value="All">All Departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Consulting Doctor</label>
            <select
              value={doctor}
              onChange={(e) => setDoctor(e.target.value)}
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px] focus:outline-none focus:border-[#38a38d]"
            >
              <option value="All">All Doctors</option>
              {availableDoctors.map((doc) => (
                <option key={doc} value={doc}>
                  {doc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Patient Type</label>
            <select
              value={patientType}
              onChange={(e) => setPatientType(e.target.value as PatientTypeFilter)}
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px] focus:outline-none focus:border-[#38a38d]"
            >
              <option value="All">All Patient Types</option>
              <option value="General">General</option>
              <option value="Emergency">Emergency</option>
              <option value="VIP / Private">VIP / Private</option>
              <option value="Scheme (PMJAY/CMHT)">Scheme (PMJAY/CMHT)</option>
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
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px] font-mono-data focus:outline-none focus:border-[#38a38d]"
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
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px] font-mono-data focus:outline-none focus:border-[#38a38d]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Search UHID / Name</label>
            <div className="flex gap-1">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1.5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="UHID, OPD No, Name..."
                  className="w-full border border-slate-300 bg-white pl-7 pr-2 py-1 text-[11.5px] focus:outline-none focus:border-[#38a38d]"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  onDepartmentChange('Gynaecologist');
                  setDoctor('All');
                  setPatientType('All');
                  setConsultType('All');
                  setSearchTerm('');
                }}
                title="Reset Filters"
                className="border border-slate-300 bg-white px-2 py-1 text-slate-600 hover:bg-slate-100"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Summary Strip + View Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border border-slate-300 bg-white px-3 py-2">
        <div className="flex flex-wrap items-center gap-5 text-[12px] tabular-nums">
          <div>
            <span className="text-slate-500">Total OPD Patients: </span>
            <strong className="font-mono-data text-[13px] text-slate-900">{summary.totalOpd}</strong>
          </div>
          <div>
            <span className="text-slate-500">New OPD Patients: </span>
            <strong className="font-mono-data text-[13px] text-[#25806d]">{summary.newOpd}</strong>
          </div>
          <div>
            <span className="text-slate-500">Follow-up Patients: </span>
            <strong className="font-mono-data text-[13px] text-slate-800">{summary.followUpOpd}</strong>
          </div>
          <div>
            <span className="text-slate-500">Avg Daily Attendance ({summary.workingDays} working days): </span>
            <strong className="font-mono-data text-[13px] text-[#25806d]">{summary.avgDailyOpd}</strong>
          </div>
        </div>

        <div className="flex items-center gap-1 text-[11px] no-print">
          <select
            value={consultType}
            onChange={(e) => setConsultType(e.target.value as 'All' | 'New' | 'Follow-up')}
            className="border border-slate-300 bg-white px-2 py-1 text-[11px]"
          >
            <option value="All">All Consultations</option>
            <option value="New">New Only</option>
            <option value="Follow-up">Follow-up Only</option>
          </select>
          <button
            type="button"
            onClick={() => setViewMode('register')}
            className={`px-2.5 py-1 border font-medium ${
              viewMode === 'register'
                ? 'bg-[#38a38d] text-white border-[#38a38d]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Patient Register
          </button>
          <button
            type="button"
            onClick={() => setViewMode('dept-summary')}
            className={`px-2.5 py-1 border font-medium ${
              viewMode === 'dept-summary'
                ? 'bg-[#38a38d] text-white border-[#38a38d]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Department Summary
          </button>
        </div>
      </div>

      {viewMode === 'register' ? (
        <MisDataTable
          data={filteredVisits}
          columns={columns}
          rowKey={(r) => r.opdRegNo}
          totalLabel="Total OPD Visits"
          totalValue={filteredVisits.length}
          screenshotMode={screenshotMode}
        />
      ) : (
        <div className="border border-slate-300 bg-white">
          <table className="w-full border-collapse text-[11.5px]">
            <thead className="bg-[#cceee5] text-[#1e293b]">
              <tr>
                <th className="px-3 py-2 text-left border-r border-[#a3d8ca]">Sl.</th>
                <th className="px-3 py-2 text-left border-r border-[#a3d8ca]">Department / Speciality</th>
                <th className="px-3 py-2 text-right border-r border-[#a3d8ca]">New OPD</th>
                <th className="px-3 py-2 text-right border-r border-[#a3d8ca]">Follow-up OPD</th>
                <th className="px-3 py-2 text-right border-r border-[#a3d8ca]">Male</th>
                <th className="px-3 py-2 text-right border-r border-[#a3d8ca]">Female</th>
                <th className="px-3 py-2 text-right border-r border-[#a3d8ca]">Total OPD</th>
                <th className="px-3 py-2 text-right">Daily Avg ({summary.workingDays}d)</th>
              </tr>
            </thead>
            <tbody>
              {deptSummaryRows.map((row, idx) => (
                <tr
                  key={row.dept}
                  onClick={() => {
                    onDepartmentChange(row.dept);
                    setViewMode('register');
                  }}
                  className={`border-b border-slate-200 cursor-pointer hover:bg-[#eefaf7]/70 ${
                    idx % 2 === 0 ? 'bg-white' : 'bg-[#f7fafb]'
                  }`}
                >
                  <td className="px-3 py-1.5 font-mono-data border-r border-slate-200">{idx + 1}</td>
                  <td className="px-3 py-1.5 font-medium text-[#25806d] border-r border-slate-200">{row.dept}</td>
                  <td className="px-3 py-1.5 text-right font-mono-data border-r border-slate-200">{row.newV}</td>
                  <td className="px-3 py-1.5 text-right font-mono-data border-r border-slate-200">{row.followV}</td>
                  <td className="px-3 py-1.5 text-right font-mono-data border-r border-slate-200">{row.male}</td>
                  <td className="px-3 py-1.5 text-right font-mono-data border-r border-slate-200">{row.female}</td>
                  <td className="px-3 py-1.5 text-right font-mono-data font-bold border-r border-slate-200">{row.total}</td>
                  <td className="px-3 py-1.5 text-right font-mono-data">
                    {(row.total / Math.max(1, summary.workingDays)).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
