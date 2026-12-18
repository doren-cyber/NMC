import React, { useEffect, useMemo, useState } from 'react';
import { ExternalLink, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { DEPARTMENTS } from '../data/mockHospitalData';
import { FacilityName, ModuleId, NmcWorkingDaysConfig } from '../types/his';
import {
  computeNmcWorkloadSummary,
  getDefaultWorkingDays,
  NmcParameterRow,
} from '../utils/calculations';
import { ExportColumn, ExportContext } from '../utils/exportUtils';
import { ReportHeaderBanner } from '../components/ReportHeaderBanner';
import { ActiveExportHandler } from './DashboardModule';

interface NmcWorkloadModuleProps {
  facility: FacilityName;
  onFacilityChange: (f: FacilityName) => void;
  department: string;
  onDepartmentChange: (d: string) => void;
  fromDate: string;
  toDate: string;
  onDateChange: (from: string, to: string) => void;
  generatedAt: string;
  screenshotMode?: boolean;
  onNavigate: (mod: ModuleId) => void;
  onRegisterExport: (handler: ActiveExportHandler) => void;
  exportExcelFn: <T>(rows: T[], cols: ExportColumn<T>[], ctx: ExportContext, prefix: string) => void;
  exportPdfFn: <T>(rows: T[], cols: ExportColumn<T>[], ctx: ExportContext, prefix: string) => void;
}

type PeriodPreset = 'annual' | 'q1' | 'q2' | 'q3' | 'q4' | 'monthly' | 'custom';

const MONTH_RANGES = [
  { label: 'January 2026', from: '2026-01-01', to: '2026-01-31' },
  { label: 'February 2026', from: '2026-02-01', to: '2026-02-28' },
  { label: 'March 2026', from: '2026-03-01', to: '2026-03-31' },
  { label: 'April 2026', from: '2026-04-01', to: '2026-04-30' },
  { label: 'May 2026', from: '2026-05-01', to: '2026-05-31' },
  { label: 'June 2026', from: '2026-06-01', to: '2026-06-30' },
  { label: 'July 2026', from: '2026-07-01', to: '2026-07-31' },
  { label: 'August 2026', from: '2026-08-01', to: '2026-08-31' },
  { label: 'September 2026', from: '2026-09-01', to: '2026-09-30' },
  { label: 'October 2026', from: '2026-10-01', to: '2026-10-31' },
  { label: 'November 2026', from: '2026-11-01', to: '2026-11-30' },
  { label: 'December 2026 (up to 17 Dec)', from: '2026-12-01', to: '2026-12-17' },
];

export const NmcWorkloadModule: React.FC<NmcWorkloadModuleProps> = ({
  facility,
  onFacilityChange,
  department,
  onDepartmentChange,
  fromDate,
  toDate,
  onDateChange,
  generatedAt,
  screenshotMode = false,
  onNavigate,
  onRegisterExport,
  exportExcelFn,
  exportPdfFn,
}) => {
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>(() =>
    fromDate === '2026-11-01' && toDate === '2026-11-30' ? 'monthly' : 'custom'
  );
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(10); // November 2026
  const [showWorkingDaysEditor, setShowWorkingDaysEditor] = useState<boolean>(true);
  const [workingDays, setWorkingDays] = useState<NmcWorkingDaysConfig>(() =>
    getDefaultWorkingDays(fromDate, toDate)
  );

  // Sync default working days whenever date range changes
  useEffect(() => {
    setWorkingDays(getDefaultWorkingDays(fromDate, toDate));
  }, [fromDate, toDate]);

  const applyPreset = (preset: PeriodPreset, monthIdx = selectedMonthIdx) => {
    setPeriodPreset(preset);
    if (preset === 'annual') onDateChange('2026-01-01', '2026-12-17');
    else if (preset === 'q1') onDateChange('2026-01-01', '2026-03-31');
    else if (preset === 'q2') onDateChange('2026-04-01', '2026-06-30');
    else if (preset === 'q3') onDateChange('2026-07-01', '2026-09-30');
    else if (preset === 'q4') onDateChange('2026-10-01', '2026-12-17');
    else if (preset === 'monthly') {
      const m = MONTH_RANGES[monthIdx] || MONTH_RANGES[10];
      onDateChange(m.from, m.to);
    }
  };

  const { rows, periodMetrics, bedStats } = useMemo(
    () => computeNmcWorkloadSummary(fromDate, toDate, facility, workingDays, department),
    [fromDate, toDate, facility, workingDays, department]
  );

  const handleWorkingDayChange = (key: keyof NmcWorkingDaysConfig, val: string) => {
    const parsed = Math.max(1, Math.min(366, Number(val) || 1));
    setWorkingDays((prev) => ({ ...prev, [key]: parsed }));
  };

  useEffect(() => {
    const cols: ExportColumn<NmcParameterRow>[] = [
      { header: 'Sl. No.', accessor: (r) => r.slNo },
      { header: 'Parameter', accessor: (r) => r.parameter },
      { header: 'Total', accessor: (r) => r.totalDisplay },
      { header: 'Column 3 (Breakdown / Count)', accessor: (r) => `${r.col3Label}: ${r.col3Value}` },
      { header: 'Column 4 (OPD/IPD / Basis)', accessor: (r) => `${r.col4Label}: ${r.col4Value}` },
      { header: 'Column 5 (Days / Avg Rate)', accessor: (r) => `${r.col5Label}: ${r.col5Value}` },
    ];
    const ctx: ExportContext = {
      reportTitle: 'NMC Medical College Assessment — Consolidated Workload Summary (30 Parameters)',
      facility,
      dateRange: `${fromDate} to ${toDate}`,
      department: 'All Clinical, Surgical & Diagnostic Departments',
      summaryLine: `Calendar Days: ${periodMetrics.calendarDays} | Weeks: ${periodMetrics.actualWeeks.toFixed(2)} | Bed Occupancy: ${bedStats.avgOccupancyPct.toFixed(2)}%`,
    };
    onRegisterExport({
      title: 'NMC Consolidated Workload Summary',
      exportExcel: () => exportExcelFn(rows, cols, ctx, 'HISTree_NMC_Workload_Summary'),
      exportPdf: () => exportPdfFn(rows, cols, ctx, 'HISTree_NMC_Workload_Summary'),
    });
  }, [rows, facility, fromDate, toDate, periodMetrics, bedStats, onRegisterExport, exportExcelFn, exportPdfFn]);

  return (
    <div className="space-y-2.5">
      <ReportHeaderBanner
        reportTitle="National Medical Commission (NMC) — Consolidated Hospital Workload Summary"
        facility={facility}
        fromDate={fromDate}
        toDate={toDate}
        department={
          department === 'All'
            ? 'All Clinical, Surgical, Obstetric & Diagnostic Departments'
            : `${department} (Obs & Gynae Speciality)`
        }
        generatedAt={generatedAt}
        screenshotMode={screenshotMode}
      />

      {/* Reporting Period Selector (Monthly / Quarterly / Annual / Custom) */}
      <div className="border border-slate-300 bg-[#f8fafb] p-2.5 space-y-2 no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
            <span className="font-semibold text-slate-700 mr-1">Reporting Period:</span>
            {(
              [
                { id: 'annual', label: 'Annual (2026)' },
                { id: 'q1', label: 'Q1 (Jan–Mar)' },
                { id: 'q2', label: 'Q2 (Apr–Jun)' },
                { id: 'q3', label: 'Q3 (Jul–Sep)' },
                { id: 'q4', label: 'Q4 (Oct–Dec)' },
                { id: 'monthly', label: 'Monthly' },
                { id: 'custom', label: 'Custom Range' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className={`px-2.5 py-1 border font-medium ${
                  periodPreset === p.id
                    ? 'bg-[#38a38d] text-white border-[#38a38d]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {p.label}
              </button>
            ))}

            {periodPreset === 'monthly' && (
              <select
                value={selectedMonthIdx}
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  setSelectedMonthIdx(idx);
                  applyPreset('monthly', idx);
                }}
                className="border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
              >
                {MONTH_RANGES.map((m, idx) => (
                  <option key={m.label} value={idx}>
                    {m.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
            <select
              value={department}
              onChange={(e) => onDepartmentChange(e.target.value)}
              className="border border-slate-300 bg-white px-2 py-1 text-[11.5px] font-medium text-[#25806d]"
            >
              <option value="Gynaecologist">Gynaecologist (Obs &amp; Gynae)</option>
              <option value="All">All Specialities (Hospital Total)</option>
              {DEPARTMENTS.filter((d) => d !== 'Gynaecologist').map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>

            <select
              value={facility}
              onChange={(e) => onFacilityChange(e.target.value as FacilityName)}
              className="border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
            >
              <option value="All Facilities">All Facilities</option>
              <option value="SHRI Main Teaching Hospital (Langol)">SHRI Main Teaching Hospital</option>
              <option value="SHRI Maternal & Child Care Wing">SHRI Maternal &amp; Child Wing</option>
              <option value="SHRI Super Speciality & Trauma Block">SHRI Super Speciality Block</option>
            </select>

            <input
              type="date"
              value={fromDate}
              min="2026-01-01"
              max={toDate}
              onChange={(e) => {
                setPeriodPreset('custom');
                onDateChange(e.target.value, toDate);
              }}
              className="border border-slate-300 bg-white px-2 py-1 font-mono-data text-[11.5px]"
            />
            <span className="text-slate-500">to</span>
            <input
              type="date"
              value={toDate}
              min={fromDate}
              max="2026-12-17"
              onChange={(e) => {
                setPeriodPreset('custom');
                onDateChange(fromDate, e.target.value);
              }}
              className="border border-slate-300 bg-white px-2 py-1 font-mono-data text-[11.5px]"
            />

            <button
              type="button"
              onClick={() => setShowWorkingDaysEditor((v) => !v)}
              className="inline-flex items-center gap-1 border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#25806d]" />
              {showWorkingDaysEditor ? 'Hide Working Days' : 'Configure Working Days'}
            </button>
          </div>
        </div>

        {/* Independent Working Days Per Department Configurator */}
        {showWorkingDaysEditor && (
          <div className="border-t border-slate-300 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <div className="text-[11px] text-slate-700">
                <strong>Department Working Days Configuration</strong> (Daily averages = Total Workload / Department Working Days; Weeks in Period ={' '}
                <strong className="font-mono-data text-[#25806d]">{periodMetrics.actualWeeks.toFixed(2)}</strong>)
              </div>
              <button
                type="button"
                onClick={() => setWorkingDays(getDefaultWorkingDays(fromDate, toDate))}
                className="inline-flex items-center gap-1 text-[11px] text-[#25806d] font-medium hover:underline"
              >
                <RotateCcw className="w-3 h-3" /> Reset Default Working Days
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-[11px]">
              {(
                [
                  { key: 'opd', label: 'OPD Working Days' },
                  { key: 'radiology', label: 'Radiology Days' },
                  { key: 'haematology', label: 'Haematology Days' },
                  { key: 'biochemistry', label: 'Biochemistry Days' },
                  { key: 'microbiology', label: 'Microbiology Days' },
                  { key: 'histopathology', label: 'Histopathology Days' },
                  { key: 'cytopathology', label: 'Cytopathology Days' },
                ] as const
              ).map((item) => (
                <div key={item.key} className="bg-white border border-slate-300 px-2 py-1">
                  <label className="block text-[10.5px] font-medium text-slate-600 truncate">
                    {item.label}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={366}
                    value={workingDays[item.key]}
                    onChange={(e) => handleWorkingDayChange(item.key, e.target.value)}
                    className="w-full font-mono-data font-semibold text-[12px] text-[#25806d] focus:outline-none mt-0.5"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Period Summary Metadata Strip (visible in Screenshot & Print modes too) */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-slate-300 bg-white px-3 py-1.5 text-[11.5px] tabular-nums">
        <div className="flex flex-wrap items-center gap-5">
          <span>
            Calendar Days: <strong className="font-mono-data">{periodMetrics.calendarDays}</strong>
          </span>
          <span>
            Non-Sunday Working Days: <strong className="font-mono-data">{periodMetrics.nonSundayDays}</strong>
          </span>
          <span>
            Actual Weeks (for LSCS/wk): <strong className="font-mono-data">{periodMetrics.actualWeeks.toFixed(2)}</strong>
          </span>
          <span>
            OPD Days Applied: <strong className="font-mono-data text-[#25806d]">{workingDays.opd}</strong>
          </span>
        </div>
        <div className="text-[11px] text-slate-600">
          All 30 parameters computed dynamically from underlying fictional hospital registers
        </div>
      </div>

      {/* Exact 5-Column NMC Workload Table */}
      <div className="border border-slate-300 bg-white overflow-x-auto mis-scroll">
        <table className="w-full border-collapse text-[11.5px] text-slate-800">
          <thead className="bg-[#cceee5] text-[#1e293b]">
            <tr>
              <th className="px-3 py-2 text-left border-r border-[#a3d8ca] min-w-[300px]">
                Parameter
              </th>
              <th className="px-3 py-2 text-right border-r border-[#a3d8ca] min-w-[120px]">
                Total
              </th>
              <th className="px-3 py-2 text-right border-r border-[#a3d8ca] min-w-[140px]">
                Column 3
              </th>
              <th className="px-3 py-2 text-right border-r border-[#a3d8ca] min-w-[145px]">
                Column 4
              </th>
              <th className="px-3 py-2 text-right border-r border-[#a3d8ca] min-w-[145px]">
                Column 5
              </th>
              {!screenshotMode && (
                <th className="px-2.5 py-2 text-center w-20 no-print">Source</th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr
                key={r.slNo}
                className={`border-b border-slate-200 hover:bg-[#eefaf7]/70 ${
                  idx % 2 === 0 ? 'bg-white' : 'bg-[#f7fafb]'
                }`}
              >
                <td className="px-3 py-1.5 border-r border-slate-200">
                  <span className="font-mono-data text-slate-500 mr-2">
                    {String(r.slNo).padStart(2, '0')}.
                  </span>
                  <span className="font-medium text-slate-900">{r.parameter}</span>
                </td>
                <td className="px-3 py-1.5 text-right font-mono-data font-bold text-[#25806d] border-r border-slate-200">
                  {r.totalDisplay}
                </td>
                <td className="px-3 py-1.5 text-right font-mono-data border-r border-slate-200">
                  <span className="text-[10.5px] text-slate-500 mr-1.5">{r.col3Label}:</span>
                  <span className="font-medium text-slate-800">{r.col3Value}</span>
                </td>
                <td className="px-3 py-1.5 text-right font-mono-data border-r border-slate-200">
                  <span className="text-[10.5px] text-slate-500 mr-1.5">{r.col4Label}:</span>
                  <span className="font-medium text-slate-800">{r.col4Value}</span>
                </td>
                <td className="px-3 py-1.5 text-right font-mono-data border-r border-slate-200">
                  <span className="text-[10.5px] text-slate-500 mr-1.5">{r.col5Label}:</span>
                  <span className="font-medium text-slate-800">{r.col5Value}</span>
                </td>
                {!screenshotMode && (
                  <td className="px-2.5 py-1.5 text-center no-print">
                    <button
                      type="button"
                      onClick={() => onNavigate(r.targetModule)}
                      title={`Open ${r.targetModule} register`}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#25806d] hover:underline"
                    >
                      Register <ExternalLink className="w-3 h-3" />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
