import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { BLOOD_BANK_RECORDS, DEPARTMENTS } from '../data/mockHospitalData';
import { BloodBankRecord, BloodComponent, FacilityName } from '../types/his';
import { inRange, matchesFacility } from '../utils/calculations';
import { ExportColumn, ExportContext } from '../utils/exportUtils';
import { MisColumn, MisDataTable } from '../components/MisDataTable';
import { ReportHeaderBanner } from '../components/ReportHeaderBanner';
import { ActiveExportHandler } from './DashboardModule';

interface BloodBankModuleProps {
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

const COMPONENTS: BloodComponent[] = [
  'Whole Blood',
  'Packed Red Blood Cells',
  'Fresh Frozen Plasma',
  'Platelets',
  'Other Blood Components',
];

export const BloodBankModule: React.FC<BloodBankModuleProps> = ({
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
  const [componentFilter, setComponentFilter] = useState<'All' | BloodComponent>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return BLOOD_BANK_RECORDS.filter((b) => {
      if (!inRange(b.date, fromDate, toDate)) return false;
      if (!matchesFacility(b.facility, facility)) return false;
      if (department !== 'All' && b.department !== department) return false;
      if (componentFilter !== 'All' && b.component !== componentFilter) return false;
      if (q) {
        const hay = `${b.transactionId} ${b.uhid || ''} ${b.ipno || ''} ${b.component} ${b.department} ${b.bloodGroup}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [facility, department, fromDate, toDate, componentFilter, searchTerm]);

  const summary = useMemo(() => {
    const all = BLOOD_BANK_RECORDS.filter(
      (b) =>
        inRange(b.date, fromDate, toDate) &&
        matchesFacility(b.facility, facility) &&
        (department === 'All' || b.department === department)
    );
    const totalCollected = all.reduce((s, b) => s + b.unitsCollected, 0);
    const totalIssued = all.reduce((s, b) => s + b.unitsIssued, 0);
    const totalConsumed = all.reduce((s, b) => s + b.unitsConsumed, 0);
    const componentsConsumed = all
      .filter((b) => b.component !== 'Whole Blood')
      .reduce((s, b) => s + b.unitsConsumed, 0);

    const byComponent = COMPONENTS.map((comp) => {
      const items = all.filter((b) => b.component === comp);
      return {
        component: comp,
        collected: items.reduce((s, b) => s + b.unitsCollected, 0),
        issued: items.reduce((s, b) => s + b.unitsIssued, 0),
        consumed: items.reduce((s, b) => s + b.unitsConsumed, 0),
      };
    });

    return { totalCollected, totalIssued, totalConsumed, componentsConsumed, byComponent };
  }, [facility, department, fromDate, toDate]);

  const columns: MisColumn<BloodBankRecord>[] = [
    {
      key: 'transactionId',
      header: 'Transaction ID',
      minWidth: '105px',
      sortValue: (r) => r.transactionId,
      render: (r) => <span className="font-mono-data font-semibold text-[#25806d]">{r.transactionId}</span>,
    },
    {
      key: 'date',
      header: 'Date',
      minWidth: '100px',
      sortValue: (r) => r.date,
      render: (r) => <span className="font-mono-data">{r.date}</span>,
    },
    {
      key: 'component',
      header: 'Blood / Component Type',
      minWidth: '175px',
      sortValue: (r) => r.component,
      render: (r) => <span className="font-medium text-slate-900">{r.component}</span>,
    },
    {
      key: 'bloodGroup',
      header: 'Group',
      align: 'center',
      minWidth: '65px',
      sortValue: (r) => r.bloodGroup,
      render: (r) => <span className="font-mono-data font-bold text-rose-700">{r.bloodGroup}</span>,
    },
    {
      key: 'issueType',
      header: 'Transaction Type',
      minWidth: '140px',
      sortValue: (r) => r.issueType,
      render: (r) => r.issueType,
    },
    {
      key: 'uhid',
      header: 'Recipient UHID',
      minWidth: '105px',
      sortValue: (r) => r.uhid || '',
      render: (r) => <span className="font-mono-data">{r.uhid || '— Stock —'}</span>,
    },
    {
      key: 'ipno',
      header: 'IPNO',
      minWidth: '90px',
      sortValue: (r) => r.ipno || '',
      render: (r) => <span className="font-mono-data">{r.ipno || '—'}</span>,
    },
    {
      key: 'department',
      header: 'Department',
      minWidth: '165px',
      sortValue: (r) => r.department,
      render: (r) => r.department,
    },
    {
      key: 'unitsCollected',
      header: 'Collected',
      align: 'right',
      minWidth: '80px',
      sortValue: (r) => r.unitsCollected,
      render: (r) => <span className="font-mono-data">{r.unitsCollected}</span>,
    },
    {
      key: 'unitsIssued',
      header: 'Issued',
      align: 'right',
      minWidth: '75px',
      sortValue: (r) => r.unitsIssued,
      render: (r) => <span className="font-mono-data">{r.unitsIssued}</span>,
    },
    {
      key: 'unitsConsumed',
      header: 'Consumed',
      align: 'right',
      minWidth: '80px',
      sortValue: (r) => r.unitsConsumed,
      render: (r) => <span className="font-mono-data font-bold text-[#25806d]">{r.unitsConsumed}</span>,
    },
  ];

  useEffect(() => {
    const cols: ExportColumn<BloodBankRecord>[] = [
      { header: 'Transaction ID', accessor: (r) => r.transactionId },
      { header: 'Date', accessor: (r) => r.date },
      { header: 'Component', accessor: (r) => r.component },
      { header: 'Blood Group', accessor: (r) => r.bloodGroup },
      { header: 'Type', accessor: (r) => r.issueType },
      { header: 'UHID', accessor: (r) => r.uhid || 'Stock' },
      { header: 'IPNO', accessor: (r) => r.ipno || '-' },
      { header: 'Department', accessor: (r) => r.department },
      { header: 'Units Collected', accessor: (r) => r.unitsCollected },
      { header: 'Units Issued', accessor: (r) => r.unitsIssued },
      { header: 'Units Consumed', accessor: (r) => r.unitsConsumed },
    ];
    const ctx: ExportContext = {
      reportTitle: 'Blood Bank Collection, Issue & Component Consumption Report',
      facility,
      dateRange: `${fromDate} to ${toDate}`,
      department: 'Blood Centre & Transfusion Medicine',
      summaryLine: `Collected: ${summary.totalCollected} | Issued: ${summary.totalIssued} | Consumed (All): ${summary.totalConsumed}`,
    };
    onRegisterExport({
      title: 'Blood Bank Report',
      exportExcel: () => exportExcelFn(filtered, cols, ctx, 'HISTree_Blood_Bank_Report'),
      exportPdf: () => exportPdfFn(filtered, cols, ctx, 'HISTree_Blood_Bank_Report'),
    });
  }, [filtered, facility, fromDate, toDate, summary, onRegisterExport, exportExcelFn, exportPdfFn]);

  return (
    <div className="space-y-2.5">
      <ReportHeaderBanner
        reportTitle="Licensed Blood Centre — Collection, Issue & Component Consumption Register"
        facility={facility}
        fromDate={fromDate}
        toDate={toDate}
        department={department === 'All' ? 'Blood Bank & Transfusion Medicine' : `${department} · Blood Transfusions`}
        generatedAt={generatedAt}
        screenshotMode={screenshotMode}
      />

      {/* Primary Blood KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { label: 'Total Blood Units Collected', value: summary.totalCollected },
          { label: 'Total Blood Units Issued', value: summary.totalIssued },
          { label: 'Total Blood Units Consumed', value: summary.totalConsumed, highlight: true },
          { label: 'Blood Components Consumed (Excl. WB)', value: summary.componentsConsumed },
        ].map((k) => (
          <div
            key={k.label}
            className={`border px-3 py-2 ${
              k.highlight ? 'border-[#38a38d] bg-[#eefaf7]' : 'border-slate-300 bg-white'
            }`}
          >
            <div className="text-[11px] font-medium text-slate-600">{k.label}</div>
            <div className={`text-[17px] font-bold font-mono-data mt-0.5 ${k.highlight ? 'text-[#25806d]' : 'text-slate-900'}`}>
              {k.value} Units
            </div>
          </div>
        ))}
      </div>

      {/* Component-wise Breakdown Table */}
      <div className="border border-slate-300 bg-white overflow-x-auto">
        <div className="bg-[#f1f5f7] px-3 py-1.5 border-b border-slate-300 text-[11.5px] font-semibold text-slate-800">
          Component-Wise Summary (Click a component row to filter date-wise register)
        </div>
        <table className="w-full border-collapse text-[11.5px]">
          <thead className="bg-[#cceee5] text-[#1e293b]">
            <tr>
              <th className="px-3 py-1.5 text-left border-r border-[#a3d8ca]">Blood / Component Name</th>
              <th className="px-3 py-1.5 text-right border-r border-[#a3d8ca]">Units Collected</th>
              <th className="px-3 py-1.5 text-right border-r border-[#a3d8ca]">Units Issued</th>
              <th className="px-3 py-1.5 text-right">Units Consumed</th>
            </tr>
          </thead>
          <tbody>
            {summary.byComponent.map((c, idx) => {
              const active = componentFilter === c.component;
              return (
                <tr
                  key={c.component}
                  onClick={() => setComponentFilter(active ? 'All' : c.component)}
                  className={`border-b border-slate-200 cursor-pointer ${
                    active ? 'bg-[#38a38d]/15 font-semibold' : idx % 2 === 0 ? 'bg-white hover:bg-slate-50' : 'bg-[#f7fafb] hover:bg-slate-50'
                  }`}
                >
                  <td className="px-3 py-1.5 border-r border-slate-200 text-slate-900">{c.component}</td>
                  <td className="px-3 py-1.5 text-right font-mono-data border-r border-slate-200">{c.collected}</td>
                  <td className="px-3 py-1.5 text-right font-mono-data border-r border-slate-200">{c.issued}</td>
                  <td className="px-3 py-1.5 text-right font-mono-data font-bold text-[#25806d]">{c.consumed}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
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
              <option value="All">All Specialities (Incl. Stock)</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Blood Component</label>
            <select
              value={componentFilter}
              onChange={(e) => setComponentFilter(e.target.value as 'All' | BloodComponent)}
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
            >
              <option value="All">All Blood &amp; Components</option>
              {COMPONENTS.map((c) => (
                <option key={c} value={c}>{c}</option>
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
                placeholder="ID, UHID, Group..."
                className="w-full border border-slate-300 bg-white pl-7 pr-2 py-1 text-[11.5px]"
              />
            </div>
          </div>
        </div>
      </div>

      <MisDataTable
        data={filtered}
        columns={columns}
        rowKey={(r) => r.transactionId}
        totalLabel="Total Consumed Units (Filtered)"
        totalValue={filtered.reduce((s, r) => s + r.unitsConsumed, 0)}
        screenshotMode={screenshotMode}
      />
    </div>
  );
};
