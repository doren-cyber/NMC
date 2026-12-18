import React, { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { ANAESTHETISTS, SURGERIES } from '../data/mockHospitalData';
import { FacilityName, SurgeryRecord } from '../types/his';
import { inRange, matchesFacility } from '../utils/calculations';
import { ExportColumn, ExportContext } from '../utils/exportUtils';
import { MisColumn, MisDataTable } from '../components/MisDataTable';
import { ReportHeaderBanner } from '../components/ReportHeaderBanner';
import { ActiveExportHandler } from './DashboardModule';

interface SurgeryReportsModuleProps {
  facility: FacilityName;
  onFacilityChange: (f: FacilityName) => void;
  department: string;
  onDepartmentChange: (d: string) => void;
  fromDate: string;
  toDate: string;
  onDateChange: (from: string, to: string) => void;
  generatedAt: string;
  screenshotMode?: boolean;
  initialMajorMinor?: 'All' | 'Major' | 'Minor';
  onRegisterExport: (handler: ActiveExportHandler) => void;
  exportExcelFn: <T>(rows: T[], cols: ExportColumn<T>[], ctx: ExportContext, prefix: string) => void;
  exportPdfFn: <T>(rows: T[], cols: ExportColumn<T>[], ctx: ExportContext, prefix: string) => void;
}

export const SurgeryReportsModule: React.FC<SurgeryReportsModuleProps> = ({
  facility,
  onFacilityChange,
  department,
  onDepartmentChange,
  fromDate,
  toDate,
  onDateChange,
  generatedAt,
  screenshotMode = false,
  initialMajorMinor = 'All',
  onRegisterExport,
  exportExcelFn,
  exportPdfFn,
}) => {
  const [majorMinor, setMajorMinor] = useState<'All' | 'Major' | 'Minor'>(initialMajorMinor);
  const [surgeon, setSurgeon] = useState<string>('All');
  const [anaesthetist, setAnaesthetist] = useState<string>('All');
  const [category, setCategory] = useState<string>('All');
  const [urgency, setUrgency] = useState<'All' | 'Emergency' | 'Elective'>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [subView, setSubView] = useState<'register' | 'dept-summary' | 'proc-summary'>('register');

  useEffect(() => {
    setMajorMinor(initialMajorMinor);
  }, [initialMajorMinor]);

  const surgicalDepts = useMemo(() => Array.from(new Set(SURGERIES.map((s) => s.department))).sort(), []);
  const allSurgeons = useMemo(() => Array.from(new Set(SURGERIES.map((s) => s.surgeon))).sort(), []);
  const allCategories = useMemo(() => Array.from(new Set(SURGERIES.map((s) => s.procedureCategory))).sort(), []);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return SURGERIES.filter((s) => {
      if (!inRange(s.operationDate, fromDate, toDate)) return false;
      if (!matchesFacility(s.facility, facility)) return false;
      if (majorMinor !== 'All' && s.majorMinor !== majorMinor) return false;
      if (department !== 'All' && s.department !== department) return false;
      if (surgeon !== 'All' && s.surgeon !== surgeon) return false;
      if (anaesthetist !== 'All' && s.anaesthetist !== anaesthetist) return false;
      if (category !== 'All' && s.procedureCategory !== category) return false;
      if (urgency !== 'All' && s.emergencyElective !== urgency) return false;
      if (q) {
        const hay = `${s.surgeryId} ${s.uhid} ${s.ipno} ${s.patientName} ${s.procedureName} ${s.surgeon}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [facility, fromDate, toDate, majorMinor, department, surgeon, anaesthetist, category, urgency, searchTerm]);

  const counts = useMemo(() => {
    const major = filtered.filter((s) => s.majorMinor === 'Major').length;
    const minor = filtered.filter((s) => s.majorMinor === 'Minor').length;
    const emerg = filtered.filter((s) => s.emergencyElective === 'Emergency').length;
    const elect = filtered.filter((s) => s.emergencyElective === 'Elective').length;
    return { total: filtered.length, major, minor, emerg, elect };
  }, [filtered]);

  const deptSummary = useMemo(() => {
    const map = new Map<string, { dept: string; major: number; minor: number; emergency: number; elective: number; total: number }>();
    for (const s of filtered) {
      const cur = map.get(s.department) ?? { dept: s.department, major: 0, minor: 0, emergency: 0, elective: 0, total: 0 };
      cur.total += 1;
      if (s.majorMinor === 'Major') cur.major += 1;
      else cur.minor += 1;
      if (s.emergencyElective === 'Emergency') cur.emergency += 1;
      else cur.elective += 1;
      map.set(s.department, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [filtered]);

  const procSummary = useMemo(() => {
    const map = new Map<string, { procedure: string; category: string; dept: string; majorMinor: string; total: number }>();
    for (const s of filtered) {
      const key = `${s.procedureName}__${s.majorMinor}`;
      const cur = map.get(key) ?? {
        procedure: s.procedureName,
        category: s.procedureCategory,
        dept: s.department,
        majorMinor: s.majorMinor,
        total: 0,
      };
      cur.total += 1;
      map.set(key, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [filtered]);

  const columns: MisColumn<SurgeryRecord>[] = [
    {
      key: 'surgeryId',
      header: 'Surgery ID',
      minWidth: '100px',
      sortValue: (r) => r.surgeryId,
      render: (r) => <span className="font-mono-data font-semibold text-[#25806d]">{r.surgeryId}</span>,
    },
    {
      key: 'uhid',
      header: 'Patient UHID',
      minWidth: '105px',
      sortValue: (r) => r.uhid,
      render: (r) => <span className="font-mono-data">{r.uhid}</span>,
    },
    {
      key: 'ipno',
      header: 'IPNO',
      minWidth: '95px',
      sortValue: (r) => r.ipno,
      render: (r) => <span className="font-mono-data">{r.ipno}</span>,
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
      key: 'department',
      header: 'Department',
      minWidth: '155px',
      sortValue: (r) => r.department,
      render: (r) => r.department,
    },
    {
      key: 'procedureName',
      header: 'Procedure Name',
      minWidth: '230px',
      sortValue: (r) => r.procedureName,
      render: (r) => <span className="font-medium text-slate-900">{r.procedureName}</span>,
    },
    {
      key: 'procedureCategory',
      header: 'Procedure Category',
      minWidth: '160px',
      sortValue: (r) => r.procedureCategory,
      render: (r) => r.procedureCategory,
    },
    {
      key: 'majorMinor',
      header: 'Major/Minor',
      minWidth: '95px',
      sortValue: (r) => r.majorMinor,
      render: (r) => (
        <span className={r.majorMinor === 'Major' ? 'font-bold text-[#25806d]' : 'text-slate-700'}>
          {r.majorMinor}
        </span>
      ),
    },
    {
      key: 'surgeon',
      header: 'Surgeon',
      minWidth: '180px',
      sortValue: (r) => r.surgeon,
      render: (r) => r.surgeon,
    },
    {
      key: 'anaesthetist',
      header: 'Anaesthetist',
      minWidth: '175px',
      sortValue: (r) => r.anaesthetist,
      render: (r) => r.anaesthetist,
    },
    {
      key: 'operationDate',
      header: 'Operation Date',
      minWidth: '125px',
      sortValue: (r) => `${r.operationDate} ${r.operationTime}`,
      render: (r) => (
        <span className="font-mono-data">
          {r.operationDate} {r.operationTime}
        </span>
      ),
    },
    {
      key: 'emergencyElective',
      header: 'Emergency/Elective',
      minWidth: '115px',
      sortValue: (r) => r.emergencyElective,
      render: (r) => (
        <span className={r.emergencyElective === 'Emergency' ? 'text-rose-700 font-semibold' : 'text-slate-700'}>
          {r.emergencyElective}
        </span>
      ),
    },
  ];

  useEffect(() => {
    const exportCols: ExportColumn<SurgeryRecord>[] = [
      { header: 'Surgery ID', accessor: (r) => r.surgeryId },
      { header: 'UHID', accessor: (r) => r.uhid },
      { header: 'IPNO', accessor: (r) => r.ipno },
      { header: 'Patient Name', accessor: (r) => r.patientName },
      { header: 'Age', accessor: (r) => r.age },
      { header: 'Gender', accessor: (r) => r.gender },
      { header: 'Department', accessor: (r) => r.department },
      { header: 'Procedure Name', accessor: (r) => r.procedureName },
      { header: 'Procedure Category', accessor: (r) => r.procedureCategory },
      { header: 'Major/Minor', accessor: (r) => r.majorMinor },
      { header: 'Surgeon', accessor: (r) => r.surgeon },
      { header: 'Anaesthetist', accessor: (r) => r.anaesthetist },
      { header: 'Operation Date', accessor: (r) => `${r.operationDate} ${r.operationTime}` },
      { header: 'Emergency/Elective', accessor: (r) => r.emergencyElective },
    ];
    const titleLabel =
      majorMinor === 'Major'
        ? 'Major Surgery Register'
        : majorMinor === 'Minor'
          ? 'Minor Surgery Register'
          : 'Major & Minor Surgery Procedure Register';
    const ctx: ExportContext = {
      reportTitle: titleLabel,
      facility,
      dateRange: `${fromDate} to ${toDate}`,
      department: department === 'All' ? 'All Surgical Departments' : department,
      summaryLine: `Total: ${counts.total} | Major: ${counts.major} | Minor: ${counts.minor} | Emergency: ${counts.emerg} | Elective: ${counts.elect}`,
    };
    onRegisterExport({
      title: titleLabel,
      exportExcel: () => exportExcelFn(filtered, exportCols, ctx, 'HISTree_Surgery_Report'),
      exportPdf: () => exportPdfFn(filtered, exportCols, ctx, 'HISTree_Surgery_Report'),
    });
  }, [filtered, majorMinor, facility, fromDate, toDate, department, counts, onRegisterExport, exportExcelFn, exportPdfFn]);

  return (
    <div className="space-y-2.5">
      <ReportHeaderBanner
        reportTitle={
          majorMinor === 'Major'
            ? 'Operation Theatre (OT) — Major Surgery Register'
            : majorMinor === 'Minor'
              ? 'Operation Theatre (OT) — Minor Surgery & Procedure Register'
              : 'Operation Theatre (OT) — Major & Minor Surgery Workload Register'
        }
        facility={facility}
        fromDate={fromDate}
        toDate={toDate}
        department={department === 'All' ? 'All Surgical Specialities' : department}
        generatedAt={generatedAt}
        screenshotMode={screenshotMode}
      />

      {/* Category Switch + Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border border-slate-300 bg-white px-3 py-2">
        <div className="flex items-center gap-1 no-print">
          {(['All', 'Major', 'Minor'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setMajorMinor(cat)}
              className={`px-3 py-1 text-[11.5px] font-medium border ${
                majorMinor === cat
                  ? 'bg-[#38a38d] text-white border-[#38a38d]'
                  : 'bg-[#f4f7f8] text-slate-700 border-slate-300 hover:bg-slate-200/70'
              }`}
            >
              {cat === 'All' ? 'All Surgeries' : `${cat} Surgeries`}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-5 text-[12px] tabular-nums">
          <span>Total Procedures: <strong className="font-mono-data text-slate-900">{counts.total}</strong></span>
          <span>Major: <strong className="font-mono-data text-[#25806d]">{counts.major}</strong></span>
          <span>Minor: <strong className="font-mono-data text-slate-800">{counts.minor}</strong></span>
          <span>Emergency: <strong className="font-mono-data text-rose-700">{counts.emerg}</strong></span>
          <span>Elective: <strong className="font-mono-data">{counts.elect}</strong></span>
        </div>

        <div className="flex items-center gap-1 text-[11px] no-print">
          <button
            type="button"
            onClick={() => setSubView('register')}
            className={`px-2.5 py-1 border font-medium ${
              subView === 'register' ? 'bg-[#3b4a62] text-white border-[#3b4a62]' : 'bg-white text-slate-700 border-slate-300'
            }`}
          >
            OT Register
          </button>
          <button
            type="button"
            onClick={() => setSubView('dept-summary')}
            className={`px-2.5 py-1 border font-medium ${
              subView === 'dept-summary' ? 'bg-[#3b4a62] text-white border-[#3b4a62]' : 'bg-white text-slate-700 border-slate-300'
            }`}
          >
            Department-Wise
          </button>
          <button
            type="button"
            onClick={() => setSubView('proc-summary')}
            className={`px-2.5 py-1 border font-medium ${
              subView === 'proc-summary' ? 'bg-[#3b4a62] text-white border-[#3b4a62]' : 'bg-white text-slate-700 border-slate-300'
            }`}
          >
            Procedure-Wise
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="border border-slate-300 bg-[#f8fafb] p-2.5 no-print">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-2 items-end text-[11.5px]">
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
              onChange={(e) => {
                onDepartmentChange(e.target.value);
                setSurgeon('All');
                setCategory('All');
              }}
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
            >
              <option value="All">All Departments</option>
              {surgicalDepts.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Surgeon</label>
            <select
              value={surgeon}
              onChange={(e) => setSurgeon(e.target.value)}
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
            >
              <option value="All">All Surgeons</option>
              {allSurgeons.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Anaesthetist</label>
            <select
              value={anaesthetist}
              onChange={(e) => setAnaesthetist(e.target.value)}
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
            >
              <option value="All">All Anaesthetists</option>
              {ANAESTHETISTS.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
              <option value="Local Anaesthesia (Surgeon)">Local Anaesthesia</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Procedure Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
            >
              <option value="All">All Categories</option>
              {allCategories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Emergency / Elective</label>
            <select
              value={urgency}
              onChange={(e) => setUrgency(e.target.value as 'All' | 'Emergency' | 'Elective')}
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
            >
              <option value="All">All</option>
              <option value="Emergency">Emergency</option>
              <option value="Elective">Elective</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Date Range</label>
            <div className="flex gap-1">
              <input
                type="date"
                value={fromDate}
                min="2026-01-01"
                max={toDate}
                onChange={(e) => onDateChange(e.target.value, toDate)}
                className="w-1/2 border border-slate-300 bg-white px-1 py-1 font-mono-data text-[10.5px]"
              />
              <input
                type="date"
                value={toDate}
                min={fromDate}
                max="2026-12-17"
                onChange={(e) => onDateChange(fromDate, e.target.value)}
                className="w-1/2 border border-slate-300 bg-white px-1 py-1 font-mono-data text-[10.5px]"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Search</label>
            <div className="flex gap-1">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1.5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="ID, UHID, Procedure..."
                  className="w-full border border-slate-300 bg-white pl-7 pr-2 py-1 text-[11.5px]"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setMajorMinor('All');
                  onDepartmentChange('Gynaecologist');
                  setSurgeon('All');
                  setAnaesthetist('All');
                  setCategory('All');
                  setUrgency('All');
                  setSearchTerm('');
                }}
                title="Reset"
                className="border border-slate-300 bg-white px-2 py-1 text-slate-600 hover:bg-slate-100"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {subView === 'register' && (
        <MisDataTable
          data={filtered}
          columns={columns}
          rowKey={(r) => r.surgeryId}
          totalLabel="Total Surgical Procedures"
          totalValue={filtered.length}
          screenshotMode={screenshotMode}
        />
      )}

      {subView === 'dept-summary' && (
        <div className="border border-slate-300 bg-white overflow-x-auto">
          <table className="w-full border-collapse text-[11.5px]">
            <thead className="bg-[#cceee5] text-[#1e293b]">
              <tr>
                <th className="px-3 py-2 text-left border-r border-[#a3d8ca]">Department</th>
                <th className="px-3 py-2 text-right border-r border-[#a3d8ca]">Major Surgeries</th>
                <th className="px-3 py-2 text-right border-r border-[#a3d8ca]">Minor Surgeries</th>
                <th className="px-3 py-2 text-right border-r border-[#a3d8ca]">Emergency</th>
                <th className="px-3 py-2 text-right border-r border-[#a3d8ca]">Elective</th>
                <th className="px-3 py-2 text-right">Total Procedures</th>
              </tr>
            </thead>
            <tbody>
              {deptSummary.map((d, idx) => (
                <tr key={d.dept} className={`border-b border-slate-200 ${idx % 2 === 0 ? 'bg-white' : 'bg-[#f7fafb]'}`}>
                  <td className="px-3 py-1.5 font-medium border-r border-slate-200">{d.dept}</td>
                  <td className="px-3 py-1.5 text-right font-mono-data border-r border-slate-200">{d.major}</td>
                  <td className="px-3 py-1.5 text-right font-mono-data border-r border-slate-200">{d.minor}</td>
                  <td className="px-3 py-1.5 text-right font-mono-data border-r border-slate-200">{d.emergency}</td>
                  <td className="px-3 py-1.5 text-right font-mono-data border-r border-slate-200">{d.elective}</td>
                  <td className="px-3 py-1.5 text-right font-mono-data font-bold text-[#25806d]">{d.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subView === 'proc-summary' && (
        <div className="border border-slate-300 bg-white overflow-x-auto">
          <table className="w-full border-collapse text-[11.5px]">
            <thead className="bg-[#cceee5] text-[#1e293b]">
              <tr>
                <th className="px-3 py-2 text-left border-r border-[#a3d8ca]">Procedure Name</th>
                <th className="px-3 py-2 text-left border-r border-[#a3d8ca]">Procedure Category</th>
                <th className="px-3 py-2 text-left border-r border-[#a3d8ca]">Department</th>
                <th className="px-3 py-2 text-center border-r border-[#a3d8ca]">Type</th>
                <th className="px-3 py-2 text-right">Count</th>
              </tr>
            </thead>
            <tbody>
              {procSummary.map((p, idx) => (
                <tr key={`${p.procedure}-${idx}`} className={`border-b border-slate-200 ${idx % 2 === 0 ? 'bg-white' : 'bg-[#f7fafb]'}`}>
                  <td className="px-3 py-1.5 font-medium border-r border-slate-200">{p.procedure}</td>
                  <td className="px-3 py-1.5 border-r border-slate-200">{p.category}</td>
                  <td className="px-3 py-1.5 border-r border-slate-200">{p.dept}</td>
                  <td className="px-3 py-1.5 text-center border-r border-slate-200 font-semibold">{p.majorMinor}</td>
                  <td className="px-3 py-1.5 text-right font-mono-data font-bold text-[#25806d]">{p.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
