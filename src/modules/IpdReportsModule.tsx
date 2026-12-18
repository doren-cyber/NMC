import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { DEPARTMENTS, IPD_ADMISSIONS } from '../data/mockHospitalData';
import { FacilityName, IpdAdmission } from '../types/his';
import { computeNmcWorkloadSummary, getDefaultWorkingDays, getPeriodMetrics, inRange, matchesFacility } from '../utils/calculations';
import { ExportColumn, ExportContext } from '../utils/exportUtils';
import { MisColumn, MisDataTable } from '../components/MisDataTable';
import { ReportHeaderBanner } from '../components/ReportHeaderBanner';
import { ActiveExportHandler } from './DashboardModule';

interface IpdReportsModuleProps {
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

function calcLosDays(admDate: string, discDate: string | null): number {
  const start = new Date(`${admDate}T00:00:00Z`).getTime();
  const end = new Date(`${(discDate || '2026-11-30')}T00:00:00Z`).getTime();
  return Math.max(1, Math.round((end - start) / 86400000));
}

export const IpdReportsModule: React.FC<IpdReportsModuleProps> = ({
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
  const [statusFilter, setStatusFilter] = useState<'All' | 'Admitted' | 'Discharged'>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const periodMetrics = useMemo(() => getPeriodMetrics(fromDate, toDate), [fromDate, toDate]);
  const bedSummary = useMemo(
    () => computeNmcWorkloadSummary(fromDate, toDate, facility, getDefaultWorkingDays(fromDate, toDate)).bedStats,
    [fromDate, toDate, facility]
  );

  const filteredRecords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return IPD_ADMISSIONS.filter((a) => {
      if (!inRange(a.admissionDate, fromDate, toDate)) return false;
      if (!matchesFacility(a.facility, facility)) return false;
      if (department !== 'All' && a.department !== department) return false;
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      if (q) {
        const hay = `${a.uhid} ${a.ipno} ${a.patientName} ${a.wardName} ${a.doctorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [facility, fromDate, toDate, department, statusFilter, searchTerm]);

  const kpis = useMemo(() => {
    const allInScope = IPD_ADMISSIONS.filter(
      (a) =>
        inRange(a.admissionDate, fromDate, toDate) &&
        matchesFacility(a.facility, facility) &&
        (department === 'All' || a.department === department)
    );
    const discharges = IPD_ADMISSIONS.filter(
      (a) =>
        a.dischargeDate &&
        inRange(a.dischargeDate, fromDate, toDate) &&
        matchesFacility(a.facility, facility) &&
        (department === 'All' || a.department === department)
    );
    const currentInpatients = IPD_ADMISSIONS.filter(
      (a) =>
        a.status === 'Admitted' &&
        matchesFacility(a.facility, facility) &&
        (department === 'All' || a.department === department)
    );

    const totalLos = discharges.reduce((s, d) => s + calcLosDays(d.admissionDate, d.dischargeDate), 0);
    const avgLos = discharges.length > 0 ? totalLos / discharges.length : 0;

    return {
      totalAdmissions: allInScope.length,
      newIpdAdmissions: allInScope.filter((a) => a.admissionType !== 'Transfer-In').length,
      dischargesCount: discharges.length,
      avgDailyAdmissions: (allInScope.length / periodMetrics.calendarDays).toFixed(2),
      currentInpatients: currentInpatients.length,
      bedOccupancyPct: bedSummary.avgOccupancyPct.toFixed(2),
      avgLos: avgLos.toFixed(2),
    };
  }, [facility, fromDate, toDate, department, periodMetrics.calendarDays, bedSummary.avgOccupancyPct]);

  const columns: MisColumn<IpdAdmission>[] = [
    {
      key: 'ipno',
      header: 'IPNO',
      minWidth: '95px',
      sortValue: (r) => r.ipno,
      render: (r) => <span className="font-mono-data font-semibold text-[#25806d]">{r.ipno}</span>,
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
      minWidth: '170px',
      sortValue: (r) => r.patientName,
      render: (r) => <span className="font-medium text-slate-900">{r.patientName}</span>,
    },
    {
      key: 'ageGender',
      header: 'Age / Sex',
      minWidth: '80px',
      sortValue: (r) => r.age,
      render: (r) => `${r.age}Y / ${r.gender[0]}`,
    },
    {
      key: 'department',
      header: 'Department',
      minWidth: '160px',
      sortValue: (r) => r.department,
      render: (r) => r.department,
    },
    {
      key: 'doctorName',
      header: 'Admitting Consultant',
      minWidth: '185px',
      sortValue: (r) => r.doctorName,
      render: (r) => r.doctorName,
    },
    {
      key: 'wardBed',
      header: 'Ward / Bed No.',
      minWidth: '180px',
      sortValue: (r) => r.wardName,
      render: (r) => `${r.wardName} (${r.bedNumber})`,
    },
    {
      key: 'admissionDate',
      header: 'Admission Date',
      minWidth: '120px',
      sortValue: (r) => r.admissionDate,
      render: (r) => <span className="font-mono-data">{r.admissionDate}</span>,
    },
    {
      key: 'dischargeDate',
      header: 'Discharge Date',
      minWidth: '115px',
      sortValue: (r) => r.dischargeDate || '9999-99-99',
      render: (r) => <span className="font-mono-data">{r.dischargeDate || '— Active —'}</span>,
    },
    {
      key: 'los',
      header: 'ALOS (Days)',
      align: 'right',
      minWidth: '85px',
      sortValue: (r) => calcLosDays(r.admissionDate, r.dischargeDate),
      render: (r) => calcLosDays(r.admissionDate, r.dischargeDate),
    },
    {
      key: 'status',
      header: 'Status',
      minWidth: '90px',
      sortValue: (r) => r.status,
      render: (r) => (
        <span className={r.status === 'Admitted' ? 'font-semibold text-[#25806d]' : 'text-slate-700'}>
          {r.status}
        </span>
      ),
    },
  ];

  useEffect(() => {
    const cols: ExportColumn<IpdAdmission>[] = [
      { header: 'IPNO', accessor: (r) => r.ipno },
      { header: 'UHID', accessor: (r) => r.uhid },
      { header: 'Patient Name', accessor: (r) => r.patientName },
      { header: 'Age', accessor: (r) => r.age },
      { header: 'Gender', accessor: (r) => r.gender },
      { header: 'Department', accessor: (r) => r.department },
      { header: 'Consultant', accessor: (r) => r.doctorName },
      { header: 'Ward', accessor: (r) => r.wardName },
      { header: 'Bed Number', accessor: (r) => r.bedNumber },
      { header: 'Admission Date', accessor: (r) => r.admissionDate },
      { header: 'Discharge Date', accessor: (r) => r.dischargeDate || 'Active Inpatient' },
      { header: 'LOS (Days)', accessor: (r) => calcLosDays(r.admissionDate, r.dischargeDate) },
      { header: 'Status', accessor: (r) => r.status },
    ];
    const ctx: ExportContext = {
      reportTitle: 'IPD Census & Operational Statistics Report',
      facility,
      dateRange: `${fromDate} to ${toDate}`,
      department: department === 'All' ? 'All Departments' : department,
      summaryLine: `Admissions: ${kpis.totalAdmissions} | Discharges: ${kpis.dischargesCount} | Active: ${kpis.currentInpatients} | ALOS: ${kpis.avgLos} days`,
    };
    onRegisterExport({
      title: 'IPD Operational Report',
      exportExcel: () => exportExcelFn(filteredRecords, cols, ctx, 'HISTree_IPD_Statistics'),
      exportPdf: () => exportPdfFn(filteredRecords, cols, ctx, 'HISTree_IPD_Statistics'),
    });
  }, [filteredRecords, facility, fromDate, toDate, department, kpis, onRegisterExport, exportExcelFn, exportPdfFn]);

  return (
    <div className="space-y-2.5">
      <ReportHeaderBanner
        reportTitle="Inpatient Department (IPD) Operational Statistics & Census Register"
        facility={facility}
        fromDate={fromDate}
        toDate={toDate}
        department={department === 'All' ? 'All Specialities' : department}
        generatedAt={generatedAt}
        screenshotMode={screenshotMode}
      />

      {/* IPD KPI Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {[
          { label: 'Total Admissions', value: kpis.totalAdmissions },
          { label: 'New IPD Admissions', value: kpis.newIpdAdmissions },
          { label: 'Total Discharges', value: kpis.dischargesCount },
          { label: 'Avg Daily Admissions', value: kpis.avgDailyAdmissions },
          { label: 'Current Inpatients', value: kpis.currentInpatients },
          { label: 'Bed Occupancy %', value: `${kpis.bedOccupancyPct}%` },
          { label: 'Avg Length of Stay', value: `${kpis.avgLos} d` },
        ].map((item) => (
          <div key={item.label} className="border border-slate-300 bg-white px-2.5 py-2">
            <div className="text-[10.5px] font-medium text-slate-500">{item.label}</div>
            <div className="text-[16px] font-bold font-mono-data text-[#25806d] mt-0.5">{item.value}</div>
          </div>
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
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Department</label>
            <select
              value={department}
              onChange={(e) => onDepartmentChange(e.target.value)}
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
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
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Census Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | 'Admitted' | 'Discharged')}
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
            >
              <option value="All">All Inpatients &amp; Discharged</option>
              <option value="Admitted">Current Inpatients Only</option>
              <option value="Discharged">Discharged Only</option>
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
                placeholder="IPNO, UHID, Ward..."
                className="w-full border border-slate-300 bg-white pl-7 pr-2 py-1 text-[11.5px]"
              />
            </div>
          </div>
        </div>
      </div>

      <MisDataTable
        data={filteredRecords}
        columns={columns}
        rowKey={(r) => r.ipno}
        totalLabel="Total IPD Records"
        totalValue={filteredRecords.length}
        screenshotMode={screenshotMode}
      />
    </div>
  );
};
