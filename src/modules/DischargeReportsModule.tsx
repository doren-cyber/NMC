import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { DEPARTMENTS, IPD_ADMISSIONS } from '../data/mockHospitalData';
import { FacilityName, IpdAdmission } from '../types/his';
import { inRange, matchesFacility } from '../utils/calculations';
import { ExportColumn, ExportContext } from '../utils/exportUtils';
import { MisColumn, MisDataTable } from '../components/MisDataTable';
import { ReportHeaderBanner } from '../components/ReportHeaderBanner';
import { ActiveExportHandler } from './DashboardModule';

interface DischargeReportsModuleProps {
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
  if (!discDate) return 0;
  const start = new Date(`${admDate}T00:00:00Z`).getTime();
  const end = new Date(`${discDate}T00:00:00Z`).getTime();
  return Math.max(1, Math.round((end - start) / 86400000));
}

export const DischargeReportsModule: React.FC<DischargeReportsModuleProps> = ({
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
  const [dischargeType, setDischargeType] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const dischargedList = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return IPD_ADMISSIONS.filter((a) => {
      if (!a.dischargeDate) return false;
      if (!inRange(a.dischargeDate, fromDate, toDate)) return false;
      if (!matchesFacility(a.facility, facility)) return false;
      if (department !== 'All' && a.department !== department) return false;
      if (dischargeType !== 'All' && a.dischargeType !== dischargeType) return false;
      if (q) {
        const hay = `${a.uhid} ${a.ipno} ${a.patientName} ${a.doctorName} ${a.wardName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [facility, fromDate, toDate, department, dischargeType, searchTerm]);

  const summary = useMemo(() => {
    const normal = dischargedList.filter((d) => d.dischargeType === 'Normal Discharge').length;
    const referred = dischargedList.filter((d) => d.dischargeType === 'Referred').length;
    const lama = dischargedList.filter((d) => d.dischargeType === 'LAMA').length;
    const expired = dischargedList.filter((d) => d.dischargeType === 'Expired').length;
    const avgLos =
      dischargedList.length > 0
        ? (
            dischargedList.reduce((s, d) => s + calcLosDays(d.admissionDate, d.dischargeDate), 0) /
            dischargedList.length
          ).toFixed(2)
        : '0.00';
    return { total: dischargedList.length, normal, referred, lama, expired, avgLos };
  }, [dischargedList]);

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
      key: 'age',
      header: 'Age / Sex',
      minWidth: '75px',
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
      header: 'Treating Consultant',
      minWidth: '185px',
      sortValue: (r) => r.doctorName,
      render: (r) => r.doctorName,
    },
    {
      key: 'wardName',
      header: 'Ward / Bed',
      minWidth: '175px',
      sortValue: (r) => r.wardName,
      render: (r) => `${r.wardName} (${r.bedNumber})`,
    },
    {
      key: 'admissionDate',
      header: 'Admission Date',
      minWidth: '110px',
      sortValue: (r) => r.admissionDate,
      render: (r) => <span className="font-mono-data">{r.admissionDate}</span>,
    },
    {
      key: 'dischargeDate',
      header: 'Discharge Date & Time',
      minWidth: '130px',
      sortValue: (r) => `${r.dischargeDate} ${r.dischargeTime}`,
      render: (r) => (
        <span className="font-mono-data">
          {r.dischargeDate} {r.dischargeTime}
        </span>
      ),
    },
    {
      key: 'los',
      header: 'Stay (Days)',
      align: 'right',
      minWidth: '80px',
      sortValue: (r) => calcLosDays(r.admissionDate, r.dischargeDate),
      render: (r) => calcLosDays(r.admissionDate, r.dischargeDate),
    },
    {
      key: 'dischargeType',
      header: 'Discharge Outcome',
      minWidth: '125px',
      sortValue: (r) => r.dischargeType || '',
      render: (r) => (
        <span
          className={
            r.dischargeType === 'Expired'
              ? 'text-rose-700 font-semibold'
              : r.dischargeType === 'Normal Discharge'
                ? 'text-emerald-700 font-medium'
                : 'text-amber-700 font-medium'
          }
        >
          {r.dischargeType}
        </span>
      ),
    },
    {
      key: 'billingCategory',
      header: 'Billing',
      minWidth: '85px',
      sortValue: (r) => r.billingCategory,
      render: (r) => r.billingCategory,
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
      { header: 'Admission Date', accessor: (r) => r.admissionDate },
      { header: 'Discharge Date', accessor: (r) => `${r.dischargeDate} ${r.dischargeTime}` },
      { header: 'LOS (Days)', accessor: (r) => calcLosDays(r.admissionDate, r.dischargeDate) },
      { header: 'Discharge Outcome', accessor: (r) => r.dischargeType || '' },
      { header: 'Billing Category', accessor: (r) => r.billingCategory },
    ];
    const ctx: ExportContext = {
      reportTitle: 'IPD Discharge Register',
      facility,
      dateRange: `${fromDate} to ${toDate}`,
      department: department === 'All' ? 'All Departments' : department,
      summaryLine: `Total Discharges: ${summary.total} | Normal: ${summary.normal} | Referred: ${summary.referred} | LAMA: ${summary.lama} | Expired: ${summary.expired} | ALOS: ${summary.avgLos} days`,
    };
    onRegisterExport({
      title: 'IPD Discharge Register',
      exportExcel: () => exportExcelFn(dischargedList, cols, ctx, 'HISTree_Discharge_Register'),
      exportPdf: () => exportPdfFn(dischargedList, cols, ctx, 'HISTree_Discharge_Register'),
    });
  }, [dischargedList, facility, fromDate, toDate, department, summary, onRegisterExport, exportExcelFn, exportPdfFn]);

  return (
    <div className="space-y-2.5">
      <ReportHeaderBanner
        reportTitle="Inpatient Department (IPD) Discharge Register"
        facility={facility}
        fromDate={fromDate}
        toDate={toDate}
        department={department === 'All' ? 'All Specialities' : department}
        generatedAt={generatedAt}
        screenshotMode={screenshotMode}
      />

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
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Discharge Type</label>
            <select
              value={dischargeType}
              onChange={(e) => setDischargeType(e.target.value)}
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
            >
              <option value="All">All Outcomes</option>
              <option value="Normal Discharge">Normal Discharge</option>
              <option value="Referred">Referred</option>
              <option value="LAMA">LAMA</option>
              <option value="Expired">Expired</option>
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
                placeholder="IPNO, UHID, Patient..."
                className="w-full border border-slate-300 bg-white pl-7 pr-2 py-1 text-[11.5px]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="flex flex-wrap items-center gap-6 border border-slate-300 bg-white px-3 py-2 text-[12px] tabular-nums">
        <span>Total Discharges: <strong className="font-mono-data text-[#25806d]">{summary.total}</strong></span>
        <span>Normal: <strong className="font-mono-data">{summary.normal}</strong></span>
        <span>Referred: <strong className="font-mono-data">{summary.referred}</strong></span>
        <span>LAMA: <strong className="font-mono-data">{summary.lama}</strong></span>
        <span>Expired: <strong className="font-mono-data text-rose-700">{summary.expired}</strong></span>
        <span>Average Length of Stay: <strong className="font-mono-data text-[#25806d]">{summary.avgLos} days</strong></span>
      </div>

      <MisDataTable
        data={dischargedList}
        columns={columns}
        rowKey={(r) => r.ipno}
        totalLabel="Total Discharges"
        totalValue={dischargedList.length}
        screenshotMode={screenshotMode}
      />
    </div>
  );
};
