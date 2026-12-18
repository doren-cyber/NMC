import React, { useEffect, useMemo, useState } from 'react';
import { DAILY_BED_OCCUPANCY, WARDS } from '../data/mockHospitalData';
import { FacilityName } from '../types/his';
import { matchesFacility, inRange } from '../utils/calculations';
import { ExportColumn, ExportContext } from '../utils/exportUtils';
import { ReportHeaderBanner } from '../components/ReportHeaderBanner';
import { ActiveExportHandler } from './DashboardModule';

interface BedOccupancyModuleProps {
  facility: FacilityName;
  onFacilityChange: (f: FacilityName) => void;
  department?: string;
  onDepartmentChange?: (d: string) => void;
  fromDate: string;
  toDate: string;
  onDateChange: (from: string, to: string) => void;
  generatedAt: string;
  screenshotMode?: boolean;
  onRegisterExport: (handler: ActiveExportHandler) => void;
  exportExcelFn: <T>(rows: T[], cols: ExportColumn<T>[], ctx: ExportContext, prefix: string) => void;
  exportPdfFn: <T>(rows: T[], cols: ExportColumn<T>[], ctx: ExportContext, prefix: string) => void;
}

const MONTH_NAMES = [
  'January 2026',
  'February 2026',
  'March 2026',
  'April 2026',
  'May 2026',
  'June 2026',
  'July 2026',
  'August 2026',
  'September 2026',
  'October 2026',
  'November 2026',
  'December 2026',
];

export const BedOccupancyModule: React.FC<BedOccupancyModuleProps> = ({
  facility,
  onFacilityChange,
  department = 'All',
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
  const [activeTab, setActiveTab] = useState<'ward-wise' | 'above-75'>('ward-wise');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const activeWards = useMemo(() => {
    const deptWards = WARDS.filter(
      (w) => matchesFacility(w.facility, facility) && (department === 'All' || w.department === department)
    );
    return deptWards.length > 0 ? deptWards : WARDS.filter((w) => matchesFacility(w.facility, facility));
  }, [facility, department]);

  const activeWardCodes = useMemo(() => new Set(activeWards.map((w) => w.wardCode)), [activeWards]);

  const filteredDaily = useMemo(() => {
    return DAILY_BED_OCCUPANCY.filter(
      (d) =>
        inRange(d.date, fromDate, toDate) &&
        matchesFacility(d.facility, facility) &&
        activeWardCodes.has(d.wardCode) &&
        (categoryFilter === 'All' || d.bedCategory === categoryFilter)
    );
  }, [facility, fromDate, toDate, categoryFilter, activeWardCodes]);

  // Overall bed inventory & occupancy figures
  const bedInventorySummary = useMemo(() => {
    const totalHospitalBeds = activeWards.reduce((s, w) => s + w.totalBeds, 0);
    const icuBeds = activeWards.filter((w) => w.bedCategory === 'ICU').reduce((s, w) => s + w.totalBeds, 0);
    const generalBeds = activeWards.filter((w) => w.bedCategory === 'General Ward').reduce((s, w) => s + w.totalBeds, 0);
    const privateBeds = activeWards.filter((w) => w.bedCategory === 'Private Room').reduce((s, w) => s + w.totalBeds, 0);
    const otherSpecialityBeds = activeWards.filter((w) => w.bedCategory === 'Other Speciality').reduce((s, w) => s + w.totalBeds, 0);

    // Average across selected date range
    const dateMap = new Map<string, { total: number; occ: number }>();
    for (const d of DAILY_BED_OCCUPANCY.filter(
      (r) => inRange(r.date, fromDate, toDate) && matchesFacility(r.facility, facility) && activeWardCodes.has(r.wardCode)
    )) {
      const cur = dateMap.get(d.date) ?? { total: 0, occ: 0 };
      cur.total += d.totalBeds;
      cur.occ += d.occupiedBeds;
      dateMap.set(d.date, cur);
    }
    const dayVals = Array.from(dateMap.values());
    const avgOccupied = dayVals.length > 0 ? dayVals.reduce((s, v) => s + v.occ, 0) / dayVals.length : 0;
    const avgAvailable = Math.max(0, totalHospitalBeds - avgOccupied);
    const occupancyPct = totalHospitalBeds > 0 ? (avgOccupied / totalHospitalBeds) * 100 : 0;

    return {
      totalHospitalBeds,
      icuBeds,
      generalBeds,
      privateBeds,
      otherSpecialityBeds,
      avgOccupied: avgOccupied.toFixed(1),
      avgAvailable: avgAvailable.toFixed(1),
      occupancyPct: occupancyPct.toFixed(2),
    };
  }, [activeWards, activeWardCodes, facility, fromDate, toDate]);

  // Ward-wise aggregated rows
  const wardWiseRows = useMemo(() => {
    const map = new Map<
      string,
      {
        wardCode: string;
        wardName: string;
        facility: string;
        department: string;
        bedCategory: string;
        totalBeds: number;
        occSum: number;
        daysCount: number;
        daysAbove75: number;
      }
    >();

    const wardLookup = new Map(WARDS.map((w) => [w.wardCode, w]));

    for (const r of filteredDaily) {
      const wMeta = wardLookup.get(r.wardCode);
      const cur = map.get(r.wardCode) ?? {
        wardCode: r.wardCode,
        wardName: r.wardName,
        facility: r.facility,
        department: wMeta?.department || 'General',
        bedCategory: r.bedCategory,
        totalBeds: r.totalBeds,
        occSum: 0,
        daysCount: 0,
        daysAbove75: 0,
      };
      cur.occSum += r.occupiedBeds;
      cur.daysCount += 1;
      if (r.occupancyPct >= 75) cur.daysAbove75 += 1;
      map.set(r.wardCode, cur);
    }

    return Array.from(map.values()).map((w) => {
      const avgOcc = w.daysCount > 0 ? w.occSum / w.daysCount : 0;
      const avgAvail = Math.max(0, w.totalBeds - avgOcc);
      const pct = w.totalBeds > 0 ? (avgOcc / w.totalBeds) * 100 : 0;
      return {
        ...w,
        avgOccupied: Number(avgOcc.toFixed(1)),
        avgAvailable: Number(avgAvail.toFixed(1)),
        occupancyPct: Number(pct.toFixed(2)),
      };
    });
  }, [filteredDaily]);

  // Monthly & Period >75% Occupancy Report
  const periodAbove75Rows = useMemo(() => {
    return MONTH_NAMES.map((monthLabel, idx) => {
      const prefix = `2026-${String(idx + 1).padStart(2, '0')}`;
      const rows = filteredDaily.filter((r) => r.date.startsWith(prefix));
      const byDate = new Map<string, { total: number; occ: number }>();
      for (const r of rows) {
        const cur = byDate.get(r.date) ?? { total: 0, occ: 0 };
        cur.total += r.totalBeds;
        cur.occ += r.occupiedBeds;
        byDate.set(r.date, cur);
      }
      const dailyList = Array.from(byDate.entries()).map(([date, val]) => ({
        date,
        pct: val.total > 0 ? (val.occ / val.total) * 100 : 0,
        occ: val.occ,
        total: val.total,
      }));
      const daysEvaluated = dailyList.length;
      const daysAbove75 = dailyList.filter((d) => d.pct >= 75).length;
      const meanPct = daysEvaluated > 0 ? dailyList.reduce((s, d) => s + d.pct, 0) / daysEvaluated : 0;
      const peakPct = daysEvaluated > 0 ? Math.max(...dailyList.map((d) => d.pct)) : 0;
      const minPct = daysEvaluated > 0 ? Math.min(...dailyList.map((d) => d.pct)) : 0;
      const avgOccBeds = daysEvaluated > 0 ? dailyList.reduce((s, d) => s + d.occ, 0) / daysEvaluated : 0;

      return {
        monthLabel,
        daysEvaluated,
        daysAbove75,
        avgOccupiedBeds: Number(avgOccBeds.toFixed(1)),
        meanPct: Number(meanPct.toFixed(2)),
        peakPct: Number(peakPct.toFixed(2)),
        minPct: Number(minPct.toFixed(2)),
        compliant: meanPct >= 75,
      };
    }).filter((m) => m.daysEvaluated > 0);
  }, [filteredDaily]);

  useEffect(() => {
    if (activeTab === 'ward-wise') {
      const cols: ExportColumn<(typeof wardWiseRows)[0]>[] = [
        { header: 'Ward Code', accessor: (r) => r.wardCode },
        { header: 'Ward Name', accessor: (r) => r.wardName },
        { header: 'Facility', accessor: (r) => r.facility },
        { header: 'Category', accessor: (r) => r.bedCategory },
        { header: 'Total Beds', accessor: (r) => r.totalBeds },
        { header: 'Avg Occupied', accessor: (r) => r.avgOccupied },
        { header: 'Avg Available', accessor: (r) => r.avgAvailable },
        { header: 'Occupancy %', accessor: (r) => `${r.occupancyPct.toFixed(2)}%` },
        { header: 'Days >= 75%', accessor: (r) => `${r.daysAbove75} / ${r.daysCount}` },
      ];
      const ctx: ExportContext = {
        reportTitle: 'Ward-Wise Bed Occupancy Report',
        facility,
        dateRange: `${fromDate} to ${toDate}`,
        summaryLine: `Total Beds: ${bedInventorySummary.totalHospitalBeds} | Avg Occupied: ${bedInventorySummary.avgOccupied} | Occupancy: ${bedInventorySummary.occupancyPct}%`,
      };
      onRegisterExport({
        title: 'Bed Occupancy Report',
        exportExcel: () => exportExcelFn(wardWiseRows, cols, ctx, 'HISTree_Bed_Occupancy_WardWise'),
        exportPdf: () => exportPdfFn(wardWiseRows, cols, ctx, 'HISTree_Bed_Occupancy_WardWise'),
      });
    } else {
      const cols: ExportColumn<(typeof periodAbove75Rows)[0]>[] = [
        { header: 'Period / Month', accessor: (r) => r.monthLabel },
        { header: 'Days Evaluated', accessor: (r) => r.daysEvaluated },
        { header: 'Days >= 75% Occupancy', accessor: (r) => r.daysAbove75 },
        { header: 'Avg Occupied Beds', accessor: (r) => r.avgOccupiedBeds },
        { header: 'Monthly Mean Occupancy %', accessor: (r) => `${r.meanPct.toFixed(2)}%` },
        { header: 'Peak Occupancy %', accessor: (r) => `${r.peakPct.toFixed(2)}%` },
        { header: 'Lowest Occupancy %', accessor: (r) => `${r.minPct.toFixed(2)}%` },
        { header: 'NMC >= 75% Status', accessor: (r) => (r.compliant ? 'Above 75% Compliant' : 'Below 75%') },
      ];
      const ctx: ExportContext = {
        reportTitle: 'Bed Occupancy > 75% Compliance Period Report',
        facility,
        dateRange: `${fromDate} to ${toDate}`,
        summaryLine: `Mean Occupancy: ${bedInventorySummary.occupancyPct}%`,
      };
      onRegisterExport({
        title: 'Bed Occupancy >75% Compliance',
        exportExcel: () => exportExcelFn(periodAbove75Rows, cols, ctx, 'HISTree_Bed_Occupancy_Above75'),
        exportPdf: () => exportPdfFn(periodAbove75Rows, cols, ctx, 'HISTree_Bed_Occupancy_Above75'),
      });
    }
  }, [activeTab, wardWiseRows, periodAbove75Rows, facility, fromDate, toDate, bedInventorySummary, onRegisterExport, exportExcelFn, exportPdfFn]);

  return (
    <div className="space-y-2.5">
      <ReportHeaderBanner
        reportTitle="Hospital Bed Capacity, Ward-Wise Census & >75% Bed Occupancy Report"
        facility={facility}
        fromDate={fromDate}
        toDate={toDate}
        department={department === 'All' ? 'All Hospital Wards' : `${department} Wards`}
        generatedAt={generatedAt}
        screenshotMode={screenshotMode}
      />

      {/* Bed Inventory & Occupancy KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {[
          { label: 'Total Hospital Beds', value: bedInventorySummary.totalHospitalBeds },
          { label: 'Avg Occupied Beds', value: bedInventorySummary.avgOccupied },
          { label: 'Avg Available Beds', value: bedInventorySummary.avgAvailable },
          { label: 'ICU / NICU Beds', value: bedInventorySummary.icuBeds },
          { label: 'General Ward Beds', value: bedInventorySummary.generalBeds },
          { label: 'Private Rooms', value: bedInventorySummary.privateBeds },
          { label: 'Other Speciality Beds', value: bedInventorySummary.otherSpecialityBeds },
          { label: 'Bed Occupancy %', value: `${bedInventorySummary.occupancyPct}%`, highlight: true },
        ].map((b) => (
          <div
            key={b.label}
            className={`border px-2.5 py-2 ${
              b.highlight ? 'border-[#38a38d] bg-[#eefaf7]' : 'border-slate-300 bg-white'
            }`}
          >
            <div className="text-[10.5px] font-medium text-slate-600 truncate">{b.label}</div>
            <div className={`text-[16px] font-bold font-mono-data mt-0.5 ${b.highlight ? 'text-[#25806d]' : 'text-slate-900'}`}>
              {b.value}
            </div>
          </div>
        ))}
      </div>

      {/* Filters & Report Sub-Tab */}
      <div className="border border-slate-300 bg-[#f8fafb] p-2.5 flex flex-wrap items-end justify-between gap-2 no-print">
        <div className="flex flex-wrap items-end gap-2 text-[11.5px]">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Facility</label>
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
          </div>
          {onDepartmentChange && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Ward Scope</label>
              <select
                value={department === 'Gynaecologist' ? 'Gynaecologist' : 'All'}
                onChange={(e) => onDepartmentChange(e.target.value)}
                className="border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
              >
                <option value="Gynaecologist">Gynaecologist Wards (85 Beds)</option>
                <option value="All">All Hospital Wards (540 Beds)</option>
              </select>
            </div>
          )}
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Bed Category</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
            >
              <option value="All">All Bed Categories</option>
              <option value="General Ward">General Ward</option>
              <option value="ICU">ICU / NICU / PICU</option>
              <option value="Private Room">Private Rooms</option>
              <option value="Other Speciality">Other Speciality Beds</option>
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
              className="border border-slate-300 bg-white px-2 py-1 font-mono-data text-[11.5px]"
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
              className="border border-slate-300 bg-white px-2 py-1 font-mono-data text-[11.5px]"
            />
          </div>
        </div>

        <div className="flex items-center gap-1 text-[11.5px]">
          <button
            type="button"
            onClick={() => setActiveTab('ward-wise')}
            className={`px-3 py-1.5 border font-medium ${
              activeTab === 'ward-wise'
                ? 'bg-[#38a38d] text-white border-[#38a38d]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Ward-Wise Occupancy Report
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('above-75')}
            className={`px-3 py-1.5 border font-medium ${
              activeTab === 'above-75'
                ? 'bg-[#38a38d] text-white border-[#38a38d]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Periods Exceeding 75% Occupancy
          </button>
        </div>
      </div>

      {activeTab === 'ward-wise' ? (
        <div className="border border-slate-300 bg-white overflow-x-auto mis-scroll">
          <table className="w-full border-collapse text-[11.5px]">
            <thead className="bg-[#cceee5] text-[#1e293b]">
              <tr>
                <th className="px-2.5 py-2 text-left border-r border-[#a3d8ca]">Ward Code</th>
                <th className="px-2.5 py-2 text-left border-r border-[#a3d8ca]">Ward Name</th>
                <th className="px-2.5 py-2 text-left border-r border-[#a3d8ca]">Facility</th>
                <th className="px-2.5 py-2 text-left border-r border-[#a3d8ca]">Bed Category</th>
                <th className="px-2.5 py-2 text-right border-r border-[#a3d8ca]">Total Beds</th>
                <th className="px-2.5 py-2 text-right border-r border-[#a3d8ca]">Avg Occupied</th>
                <th className="px-2.5 py-2 text-right border-r border-[#a3d8ca]">Avg Available</th>
                <th className="px-2.5 py-2 text-right border-r border-[#a3d8ca]">Occupancy %</th>
                <th className="px-2.5 py-2 text-right">Days &ge; 75%</th>
              </tr>
            </thead>
            <tbody>
              {wardWiseRows.map((w, idx) => (
                <tr
                  key={w.wardCode}
                  className={`border-b border-slate-200 hover:bg-[#eefaf7]/70 ${
                    idx % 2 === 0 ? 'bg-white' : 'bg-[#f7fafb]'
                  }`}
                >
                  <td className="px-2.5 py-1.5 font-mono-data font-medium border-r border-slate-200">{w.wardCode}</td>
                  <td className="px-2.5 py-1.5 font-medium text-slate-900 border-r border-slate-200">{w.wardName}</td>
                  <td className="px-2.5 py-1.5 text-slate-600 border-r border-slate-200">{w.facility}</td>
                  <td className="px-2.5 py-1.5 border-r border-slate-200">{w.bedCategory}</td>
                  <td className="px-2.5 py-1.5 text-right font-mono-data border-r border-slate-200">{w.totalBeds}</td>
                  <td className="px-2.5 py-1.5 text-right font-mono-data border-r border-slate-200">{w.avgOccupied.toFixed(1)}</td>
                  <td className="px-2.5 py-1.5 text-right font-mono-data border-r border-slate-200">{w.avgAvailable.toFixed(1)}</td>
                  <td
                    className={`px-2.5 py-1.5 text-right font-mono-data font-semibold border-r border-slate-200 ${
                      w.occupancyPct >= 75 ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {w.occupancyPct.toFixed(2)}%
                  </td>
                  <td className="px-2.5 py-1.5 text-right font-mono-data">
                    {w.daysAbove75} / {w.daysCount}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-[#f1f5f7] border-t border-slate-300 font-semibold text-slate-900">
                <td colSpan={4} className="px-2.5 py-2 text-right border-r border-slate-300">
                  Total / Overall Weighted Average:
                </td>
                <td className="px-2.5 py-2 text-right font-mono-data border-r border-slate-300">
                  {wardWiseRows.reduce((s, w) => s + w.totalBeds, 0)}
                </td>
                <td className="px-2.5 py-2 text-right font-mono-data border-r border-slate-300">
                  {wardWiseRows.reduce((s, w) => s + w.avgOccupied, 0).toFixed(1)}
                </td>
                <td className="px-2.5 py-2 text-right font-mono-data border-r border-slate-300">
                  {wardWiseRows.reduce((s, w) => s + w.avgAvailable, 0).toFixed(1)}
                </td>
                <td className="px-2.5 py-2 text-right font-mono-data text-[#25806d] border-r border-slate-300">
                  {(() => {
                    const tot = wardWiseRows.reduce((s, w) => s + w.totalBeds, 0);
                    const occ = wardWiseRows.reduce((s, w) => s + w.avgOccupied, 0);
                    return tot > 0 ? `${((occ / tot) * 100).toFixed(2)}%` : '0.00%';
                  })()}
                </td>
                <td className="px-2.5 py-2 text-right font-mono-data">—</td>
              </tr>
            </tfoot>
          </table>
        </div>
      ) : (
        <div className="border border-slate-300 bg-white overflow-x-auto mis-scroll">
          <div className="bg-[#f1f5f7] px-3 py-2 border-b border-slate-300 text-[12px] font-semibold text-slate-800">
            NMC Compliance Verification — Periods When Hospital Bed Occupancy Exceeded 75%
          </div>
          <table className="w-full border-collapse text-[11.5px]">
            <thead className="bg-[#cceee5] text-[#1e293b]">
              <tr>
                <th className="px-3 py-2 text-left border-r border-[#a3d8ca]">Reporting Month / Period</th>
                <th className="px-3 py-2 text-right border-r border-[#a3d8ca]">Calendar Days Evaluated</th>
                <th className="px-3 py-2 text-right border-r border-[#a3d8ca]">Days &ge; 75% Occupancy</th>
                <th className="px-3 py-2 text-right border-r border-[#a3d8ca]">Avg Occupied Beds</th>
                <th className="px-3 py-2 text-right border-r border-[#a3d8ca]">Monthly Mean Occupancy %</th>
                <th className="px-3 py-2 text-right border-r border-[#a3d8ca]">Peak Day %</th>
                <th className="px-3 py-2 text-right border-r border-[#a3d8ca]">Lowest Day %</th>
                <th className="px-3 py-2 text-left">NMC Threshold Status (&ge; 75%)</th>
              </tr>
            </thead>
            <tbody>
              {periodAbove75Rows.map((m, idx) => (
                <tr
                  key={m.monthLabel}
                  className={`border-b border-slate-200 ${idx % 2 === 0 ? 'bg-white' : 'bg-[#f7fafb]'}`}
                >
                  <td className="px-3 py-1.5 font-medium text-slate-900 border-r border-slate-200">{m.monthLabel}</td>
                  <td className="px-3 py-1.5 text-right font-mono-data border-r border-slate-200">{m.daysEvaluated}</td>
                  <td className="px-3 py-1.5 text-right font-mono-data border-r border-slate-200">
                    {m.daysAbove75} ({((m.daysAbove75 / m.daysEvaluated) * 100).toFixed(1)}%)
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono-data border-r border-slate-200">{m.avgOccupiedBeds.toFixed(1)}</td>
                  <td className="px-3 py-1.5 text-right font-mono-data font-bold text-[#25806d] border-r border-slate-200">
                    {m.meanPct.toFixed(2)}%
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono-data border-r border-slate-200">{m.peakPct.toFixed(2)}%</td>
                  <td className="px-3 py-1.5 text-right font-mono-data border-r border-slate-200">{m.minPct.toFixed(2)}%</td>
                  <td className="px-3 py-1.5 font-semibold">
                    <span className={m.compliant ? 'text-emerald-700' : 'text-amber-700'}>
                      {m.compliant ? 'Compliant (Exceeded 75%)' : 'Below 75% Mean'}
                    </span>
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
