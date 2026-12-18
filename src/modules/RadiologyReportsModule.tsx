import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { DEPARTMENTS, RADIOLOGY_RECORDS } from '../data/mockHospitalData';
import { FacilityName, RadiologyModality, RadiologyRecord } from '../types/his';
import { getDefaultWorkingDays, inRange, matchesFacility } from '../utils/calculations';
import { ExportColumn, ExportContext } from '../utils/exportUtils';
import { MisColumn, MisDataTable } from '../components/MisDataTable';
import { ReportHeaderBanner } from '../components/ReportHeaderBanner';
import { ActiveExportHandler } from './DashboardModule';

interface RadiologyReportsModuleProps {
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

const MODALITIES: RadiologyModality[] = ['X-ray', 'Ultrasound/USG', 'CT Scan', 'MRI'];

export const RadiologyReportsModule: React.FC<RadiologyReportsModuleProps> = ({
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
  const [modality, setModality] = useState<'All' | RadiologyModality>('All');
  const [opdIpdFilter, setOpdIpdFilter] = useState<'All' | 'OPD' | 'IPD'>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const defaultDays = useMemo(() => getDefaultWorkingDays(fromDate, toDate), [fromDate, toDate]);

  const modalitySummary = useMemo(() => {
    return MODALITIES.map((mod) => {
      const items = RADIOLOGY_RECORDS.filter(
        (r) =>
          r.modality === mod &&
          inRange(r.investigationDate, fromDate, toDate) &&
          matchesFacility(r.facility, facility) &&
          (department === 'All' || r.department === department)
      );
      const opd = items.filter((i) => i.opdIpd === 'OPD').length;
      const ipd = items.filter((i) => i.opdIpd === 'IPD').length;
      return {
        mod,
        total: items.length,
        opd,
        ipd,
        perDay: (items.length / Math.max(1, defaultDays.radiology)).toFixed(2),
      };
    });
  }, [facility, department, fromDate, toDate, defaultDays.radiology]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return RADIOLOGY_RECORDS.filter((r) => {
      if (!inRange(r.investigationDate, fromDate, toDate)) return false;
      if (!matchesFacility(r.facility, facility)) return false;
      if (department !== 'All' && r.department !== department) return false;
      if (modality !== 'All' && r.modality !== modality) return false;
      if (opdIpdFilter !== 'All' && r.opdIpd !== opdIpdFilter) return false;
      if (q) {
        const hay = `${r.investigationId} ${r.uhid} ${r.patientName} ${r.investigation} ${r.referringDoctor}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [facility, department, fromDate, toDate, modality, opdIpdFilter, searchTerm]);

  const columns: MisColumn<RadiologyRecord>[] = [
    {
      key: 'investigationId',
      header: 'Investigation ID',
      minWidth: '115px',
      sortValue: (r) => r.investigationId,
      render: (r) => <span className="font-mono-data font-semibold text-[#25806d]">{r.investigationId}</span>,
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
      key: 'age',
      header: 'Age',
      align: 'right',
      minWidth: '50px',
      sortValue: (r) => r.age,
      render: (r) => `${r.age}Y`,
    },
    {
      key: 'gender',
      header: 'Gender',
      minWidth: '65px',
      sortValue: (r) => r.gender,
      render: (r) => r.gender,
    },
    {
      key: 'modality',
      header: 'Modality',
      minWidth: '115px',
      sortValue: (r) => r.modality,
      render: (r) => <span className="font-medium">{r.modality}</span>,
    },
    {
      key: 'investigation',
      header: 'Investigation',
      minWidth: '215px',
      sortValue: (r) => r.investigation,
      render: (r) => r.investigation,
    },
    {
      key: 'department',
      header: 'Department',
      minWidth: '155px',
      sortValue: (r) => r.department,
      render: (r) => r.department,
    },
    {
      key: 'investigationDate',
      header: 'Investigation Date',
      minWidth: '115px',
      sortValue: (r) => r.investigationDate,
      render: (r) => <span className="font-mono-data">{r.investigationDate}</span>,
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
    const cols: ExportColumn<RadiologyRecord>[] = [
      { header: 'Investigation ID', accessor: (r) => r.investigationId },
      { header: 'UHID', accessor: (r) => r.uhid },
      { header: 'Patient Name', accessor: (r) => r.patientName },
      { header: 'Age', accessor: (r) => r.age },
      { header: 'Gender', accessor: (r) => r.gender },
      { header: 'Modality', accessor: (r) => r.modality },
      { header: 'Investigation', accessor: (r) => r.investigation },
      { header: 'Department', accessor: (r) => r.department },
      { header: 'Investigation Date', accessor: (r) => r.investigationDate },
      { header: 'OPD/IPD', accessor: (r) => r.opdIpd },
      { header: 'Referring Doctor', accessor: (r) => r.referringDoctor },
      { header: 'Status', accessor: (r) => r.status },
    ];
    const ctx: ExportContext = {
      reportTitle: `Radiology & Imaging Workload Report (${modality})`,
      facility,
      dateRange: `${fromDate} to ${toDate}`,
      department: modality === 'All' ? 'All Imaging Modalities' : modality,
      summaryLine: `Total Studies: ${filtered.length} | Daily Avg (${defaultDays.radiology}d): ${(filtered.length / Math.max(1, defaultDays.radiology)).toFixed(2)}`,
    };
    onRegisterExport({
      title: 'Radiology Workload Report',
      exportExcel: () => exportExcelFn(filtered, cols, ctx, 'HISTree_Radiology_Workload'),
      exportPdf: () => exportPdfFn(filtered, cols, ctx, 'HISTree_Radiology_Workload'),
    });
  }, [filtered, modality, facility, fromDate, toDate, defaultDays.radiology, onRegisterExport, exportExcelFn, exportPdfFn]);

  return (
    <div className="space-y-2.5">
      <ReportHeaderBanner
        reportTitle="Department of Radio-Diagnosis & Imaging — Workload Register"
        facility={facility}
        fromDate={fromDate}
        toDate={toDate}
        department={
          `${department === 'All' ? 'All Specialities' : department} · ${modality === 'All' ? 'X-Ray, USG, CT Scan & MRI' : modality}`
        }
        generatedAt={generatedAt}
        screenshotMode={screenshotMode}
      />

      {/* Modality Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <button
          type="button"
          onClick={() => setModality('All')}
          className={`text-left border px-3 py-2 ${
            modality === 'All' ? 'border-[#38a38d] bg-[#eefaf7]' : 'border-slate-300 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="text-[11px] font-semibold text-slate-700">All Modalities</div>
          <div className="text-[16px] font-bold font-mono-data text-[#25806d]">
            {modalitySummary.reduce((s, m) => s + m.total, 0)}
          </div>
          <div className="text-[10.5px] text-slate-500">Total Studies ({defaultDays.radiology} d)</div>
        </button>

        {modalitySummary.map((m) => (
          <button
            key={m.mod}
            type="button"
            onClick={() => setModality(m.mod)}
            className={`text-left border px-3 py-2 ${
              modality === m.mod ? 'border-[#38a38d] bg-[#eefaf7]' : 'border-slate-300 bg-white hover:bg-slate-50'
            }`}
          >
            <div className="text-[11px] font-semibold text-slate-800">{m.mod}</div>
            <div className="text-[16px] font-bold font-mono-data text-slate-900">
              {m.total}{' '}
              <span className="text-[11px] font-normal text-[#25806d]">({m.perDay}/d)</span>
            </div>
            <div className="text-[10.5px] text-slate-500 tabular-nums">
              OPD: {m.opd} · IPD: {m.ipd}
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
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">OPD / IPD</label>
            <select
              value={opdIpdFilter}
              onChange={(e) => setOpdIpdFilter(e.target.value as 'All' | 'OPD' | 'IPD')}
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
            >
              <option value="All">All (OPD + IPD)</option>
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
                placeholder="ID, UHID, Investigation..."
                className="w-full border border-slate-300 bg-white pl-7 pr-2 py-1 text-[11.5px]"
              />
            </div>
          </div>
        </div>
      </div>

      <MisDataTable
        data={filtered}
        columns={columns}
        rowKey={(r) => r.investigationId}
        totalLabel="Total Imaging Investigations"
        totalValue={`${filtered.length} (Avg: ${(filtered.length / Math.max(1, defaultDays.radiology)).toFixed(2)}/day)`}
        screenshotMode={screenshotMode}
      />
    </div>
  );
};
