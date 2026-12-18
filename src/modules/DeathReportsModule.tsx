import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { DEATH_RECORDS, DEPARTMENTS } from '../data/mockHospitalData';
import { DeathRecord, FacilityName } from '../types/his';
import { inRange, matchesFacility } from '../utils/calculations';
import { ExportColumn, ExportContext } from '../utils/exportUtils';
import { MisColumn, MisDataTable } from '../components/MisDataTable';
import { ReportHeaderBanner } from '../components/ReportHeaderBanner';
import { ActiveExportHandler } from './DashboardModule';

interface DeathReportsModuleProps {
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

export const DeathReportsModule: React.FC<DeathReportsModuleProps> = ({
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
  const [settingFilter, setSettingFilter] = useState<'All' | 'IPD' | 'OPD'>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return DEATH_RECORDS.filter((d) => {
      if (!inRange(d.dateOfDeath, fromDate, toDate)) return false;
      if (!matchesFacility(d.facility, facility)) return false;
      if (settingFilter !== 'All' && d.setting !== settingFilter) return false;
      if (department !== 'All' && d.department !== department) return false;
      if (q) {
        const hay = `${d.deathRegNo} ${d.uhid} ${d.admissionNumber} ${d.patientName} ${d.causeOfDeath}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [facility, fromDate, toDate, settingFilter, department, searchTerm]);

  const summary = useMemo(() => {
    const all = DEATH_RECORDS.filter(
      (d) =>
        inRange(d.dateOfDeath, fromDate, toDate) &&
        matchesFacility(d.facility, facility) &&
        (department === 'All' || d.department === department)
    );
    const ipdDeaths = all.filter((d) => d.setting === 'IPD').length;
    const opdDeaths = all.filter((d) => d.setting === 'OPD').length;
    const byDept = new Map<string, { dept: string; ipd: number; opd: number; total: number }>();
    for (const d of all) {
      const cur = byDept.get(d.department) ?? { dept: d.department, ipd: 0, opd: 0, total: 0 };
      cur.total += 1;
      if (d.setting === 'IPD') cur.ipd += 1;
      else cur.opd += 1;
      byDept.set(d.department, cur);
    }
    return {
      total: all.length,
      ipdDeaths,
      opdDeaths,
      deptRows: Array.from(byDept.values()).sort((a, b) => b.total - a.total),
    };
  }, [facility, department, fromDate, toDate]);

  const columns: MisColumn<DeathRecord>[] = [
    {
      key: 'deathRegNo',
      header: 'MRD Death Reg No.',
      minWidth: '125px',
      sortValue: (r) => r.deathRegNo,
      render: (r) => <span className="font-mono-data font-semibold text-[#25806d]">{r.deathRegNo}</span>,
    },
    {
      key: 'dateOfDeath',
      header: 'Date of Death',
      minWidth: '125px',
      sortValue: (r) => `${r.dateOfDeath} ${r.timeOfDeath}`,
      render: (r) => (
        <span className="font-mono-data">
          {r.dateOfDeath} {r.timeOfDeath}
        </span>
      ),
    },
    {
      key: 'uhid',
      header: 'Patient UHID',
      minWidth: '105px',
      sortValue: (r) => r.uhid,
      render: (r) => <span className="font-mono-data">{r.uhid}</span>,
    },
    {
      key: 'patientName',
      header: 'Deceased Name',
      minWidth: '165px',
      sortValue: (r) => r.patientName,
      render: (r) => <span className="font-medium text-slate-900">{r.patientName}</span>,
    },
    {
      key: 'age',
      header: 'Patient Age',
      align: 'right',
      minWidth: '80px',
      sortValue: (r) => r.age,
      render: (r) => `${r.age} Y`,
    },
    {
      key: 'gender',
      header: 'Gender',
      minWidth: '70px',
      sortValue: (r) => r.gender,
      render: (r) => r.gender,
    },
    {
      key: 'department',
      header: 'Department',
      minWidth: '160px',
      sortValue: (r) => r.department,
      render: (r) => r.department,
    },
    {
      key: 'setting',
      header: 'IPD / OPD',
      align: 'center',
      minWidth: '80px',
      sortValue: (r) => r.setting,
      render: (r) => <span className="font-semibold">{r.setting}</span>,
    },
    {
      key: 'admissionNumber',
      header: 'Admission Number',
      minWidth: '120px',
      sortValue: (r) => r.admissionNumber,
      render: (r) => <span className="font-mono-data">{r.admissionNumber}</span>,
    },
    {
      key: 'causeOfDeath',
      header: 'Clinical Cause of Death (MCCD)',
      minWidth: '250px',
      sortValue: (r) => r.causeOfDeath,
      render: (r) => r.causeOfDeath,
    },
    {
      key: 'mccdStatus',
      header: 'MCCD Status',
      minWidth: '90px',
      sortValue: (r) => r.mccdStatus,
      render: (r) => <span className="text-emerald-700 font-medium">{r.mccdStatus}</span>,
    },
  ];

  useEffect(() => {
    const cols: ExportColumn<DeathRecord>[] = [
      { header: 'Death Reg No', accessor: (r) => r.deathRegNo },
      { header: 'Date of Death', accessor: (r) => `${r.dateOfDeath} ${r.timeOfDeath}` },
      { header: 'Patient UHID', accessor: (r) => r.uhid },
      { header: 'Patient Name', accessor: (r) => r.patientName },
      { header: 'Patient Age', accessor: (r) => r.age },
      { header: 'Gender', accessor: (r) => r.gender },
      { header: 'Department', accessor: (r) => r.department },
      { header: 'IPD/OPD', accessor: (r) => r.setting },
      { header: 'Admission Number', accessor: (r) => r.admissionNumber },
      { header: 'Cause of Death', accessor: (r) => r.causeOfDeath },
      { header: 'MCCD Status', accessor: (r) => r.mccdStatus },
    ];
    const ctx: ExportContext = {
      reportTitle: 'Hospital Mortality / Death Register',
      facility,
      dateRange: `${fromDate} to ${toDate}`,
      department: department === 'All' ? 'All Departments' : department,
      summaryLine: `Total Deaths: ${summary.total} | IPD Deaths: ${summary.ipdDeaths} | OPD Deaths: ${summary.opdDeaths}`,
    };
    onRegisterExport({
      title: 'Hospital Death Register',
      exportExcel: () => exportExcelFn(filtered, cols, ctx, 'HISTree_Death_Register'),
      exportPdf: () => exportPdfFn(filtered, cols, ctx, 'HISTree_Death_Register'),
    });
  }, [filtered, facility, fromDate, toDate, department, summary, onRegisterExport, exportExcelFn, exportPdfFn]);

  return (
    <div className="space-y-2.5">
      <ReportHeaderBanner
        reportTitle="Medical Records Department (MRD) — Hospital Mortality & Death Register"
        facility={facility}
        fromDate={fromDate}
        toDate={toDate}
        department={department === 'All' ? 'All Departments' : department}
        generatedAt={generatedAt}
        screenshotMode={screenshotMode}
      />

      {/* Mortality Summary + Department-wise Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
        <div className="grid grid-cols-3 gap-2">
          <div className="border border-[#38a38d] bg-[#eefaf7] px-3 py-2.5">
            <div className="text-[11px] font-medium text-slate-600">Total Deaths</div>
            <div className="text-[18px] font-bold font-mono-data text-[#25806d] mt-0.5">{summary.total}</div>
          </div>
          <div className="border border-slate-300 bg-white px-3 py-2.5">
            <div className="text-[11px] font-medium text-slate-600">IPD Deaths</div>
            <div className="text-[18px] font-bold font-mono-data text-slate-900 mt-0.5">{summary.ipdDeaths}</div>
          </div>
          <div className="border border-slate-300 bg-white px-3 py-2.5">
            <div className="text-[11px] font-medium text-slate-600">OPD / Casualty</div>
            <div className="text-[18px] font-bold font-mono-data text-slate-900 mt-0.5">{summary.opdDeaths}</div>
          </div>
        </div>

        <div className="lg:col-span-2 border border-slate-300 bg-white overflow-x-auto max-h-28 mis-scroll">
          <table className="w-full border-collapse text-[11px]">
            <thead className="sticky top-0 bg-[#cceee5] text-[#1e293b]">
              <tr>
                <th className="px-2.5 py-1 text-left border-r border-[#a3d8ca]">Department-Wise Deaths</th>
                <th className="px-2.5 py-1 text-right border-r border-[#a3d8ca]">IPD</th>
                <th className="px-2.5 py-1 text-right border-r border-[#a3d8ca]">OPD</th>
                <th className="px-2.5 py-1 text-right">Total Deaths</th>
              </tr>
            </thead>
            <tbody>
              {summary.deptRows.length === 0 ? (
                <tr className="border-b border-slate-200 bg-white">
                  <td className="px-2.5 py-2 border-r border-slate-200 font-medium text-slate-600">
                    {department === 'All' ? 'All Departments' : department}
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono-data border-r border-slate-200">0</td>
                  <td className="px-2.5 py-2 text-right font-mono-data border-r border-slate-200">0</td>
                  <td className="px-2.5 py-2 text-right font-mono-data font-bold text-[#25806d]">0</td>
                </tr>
              ) : (
                summary.deptRows.map((d, idx) => (
                  <tr key={d.dept} className={`border-b border-slate-200 ${idx % 2 === 0 ? 'bg-white' : 'bg-[#f7fafb]'}`}>
                    <td className="px-2.5 py-1 border-r border-slate-200 font-medium">{d.dept}</td>
                    <td className="px-2.5 py-1 text-right font-mono-data border-r border-slate-200">{d.ipd}</td>
                    <td className="px-2.5 py-1 text-right font-mono-data border-r border-slate-200">{d.opd}</td>
                    <td className="px-2.5 py-1 text-right font-mono-data font-bold text-[#25806d]">{d.total}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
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
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">IPD / OPD</label>
            <select
              value={settingFilter}
              onChange={(e) => setSettingFilter(e.target.value as 'All' | 'IPD' | 'OPD')}
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
            >
              <option value="All">All Settings</option>
              <option value="IPD">IPD Only</option>
              <option value="OPD">OPD / Casualty Only</option>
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
                <option key={d} value={d}>{d}</option>
              ))}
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
                placeholder="Reg No, UHID, IPNO..."
                className="w-full border border-slate-300 bg-white pl-7 pr-2 py-1 text-[11.5px]"
              />
            </div>
          </div>
        </div>
      </div>

      <MisDataTable
        data={filtered}
        columns={columns}
        rowKey={(r) => r.deathRegNo}
        totalLabel="Total Mortality Records"
        totalValue={filtered.length}
        screenshotMode={screenshotMode}
      />
    </div>
  );
};
