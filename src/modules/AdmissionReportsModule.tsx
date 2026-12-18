import React, { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { DEPARTMENTS, IPD_ADMISSIONS } from '../data/mockHospitalData';
import { AdmissionReportGrouping, FacilityName, IpdAdmission, PatientTypeFilter } from '../types/his';
import { inRange, matchesFacility } from '../utils/calculations';
import { ExportColumn, ExportContext } from '../utils/exportUtils';
import { MisColumn, MisDataTable } from '../components/MisDataTable';
import { ReportHeaderBanner } from '../components/ReportHeaderBanner';
import { ActiveExportHandler } from './DashboardModule';

interface AdmissionReportsModuleProps {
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

const REPORT_SELECTION_OPTIONS: AdmissionReportGrouping[] = [
  'All Records',
  'Speciality Wise',
  'Doctor Wise',
  'Ward Wise',
  'Bed Wise',
  'Cash/Credit Wise',
  'Source of Admission',
  'City Wise',
  'Country Wise',
  'Package Wise',
  'Admission Type',
];

export const AdmissionReportsModule: React.FC<AdmissionReportsModuleProps> = ({
  facility,
  onFacilityChange,
  department: speciality,
  onDepartmentChange: setSpeciality,
  fromDate,
  toDate,
  onDateChange,
  generatedAt,
  screenshotMode = false,
  onRegisterExport,
  exportExcelFn,
  exportPdfFn,
}) => {
  const [grouping, setGrouping] = useState<AdmissionReportGrouping>('Speciality Wise');
  const [patientType, setPatientType] = useState<PatientTypeFilter>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>('All');

  const baseFiltered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return IPD_ADMISSIONS.filter((a) => {
      if (!inRange(a.admissionDate, fromDate, toDate)) return false;
      if (!matchesFacility(a.facility, facility)) return false;
      if (patientType !== 'All' && a.patientType !== patientType) return false;
      if (speciality !== 'All' && a.department !== speciality) return false;
      if (q) {
        const hay = `${a.uhid} ${a.ipno} ${a.patientName} ${a.doctorName} ${a.wardName} ${a.city} ${a.caseCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [facility, fromDate, toDate, patientType, speciality, searchTerm]);

  const getGroupKey = (a: IpdAdmission, mode: AdmissionReportGrouping): string => {
    switch (mode) {
      case 'Speciality Wise':
        return a.department;
      case 'Doctor Wise':
        return a.doctorName;
      case 'Ward Wise':
        return a.wardName;
      case 'Bed Wise':
        return a.bedType;
      case 'Cash/Credit Wise':
        return a.billingCategory;
      case 'Source of Admission':
        return a.sourceOfAdmission;
      case 'City Wise':
        return `${a.city} (${a.district})`;
      case 'Country Wise':
        return a.country;
      case 'Package Wise':
        return a.packageName;
      case 'Admission Type':
        return a.admissionType;
      default:
        return 'All Admissions';
    }
  };

  const groupSummary = useMemo(() => {
    if (grouping === 'All Records') return [];
    const map = new Map<string, { key: string; total: number; emergency: number; elective: number; cash: number; scheme: number }>();
    for (const a of baseFiltered) {
      const k = getGroupKey(a, grouping);
      const cur = map.get(k) ?? { key: k, total: 0, emergency: 0, elective: 0, cash: 0, scheme: 0 };
      cur.total += 1;
      if (a.admissionType === 'Emergency') cur.emergency += 1;
      else cur.elective += 1;
      if (a.billingCategory === 'Cash') cur.cash += 1;
      else cur.scheme += 1;
      map.set(k, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [baseFiltered, grouping]);

  const displayedAdmissions = useMemo(() => {
    if (grouping === 'All Records' || selectedGroupFilter === 'All') return baseFiltered;
    return baseFiltered.filter((a) => getGroupKey(a, grouping) === selectedGroupFilter);
  }, [baseFiltered, grouping, selectedGroupFilter]);

  const columns: MisColumn<IpdAdmission>[] = [
    {
      key: 'uhid',
      header: 'UHID',
      minWidth: '105px',
      sortValue: (r) => r.uhid,
      render: (r) => <span className="font-mono-data font-medium text-slate-900">{r.uhid}</span>,
    },
    {
      key: 'ipno',
      header: 'IPNO',
      minWidth: '95px',
      sortValue: (r) => r.ipno,
      render: (r) => <span className="font-mono-data font-medium text-[#25806d]">{r.ipno}</span>,
    },
    {
      key: 'admissionType',
      header: 'Admission Type',
      minWidth: '105px',
      sortValue: (r) => r.admissionType,
      render: (r) => r.admissionType,
    },
    {
      key: 'caseCode',
      header: 'Case Code',
      minWidth: '95px',
      sortValue: (r) => r.caseCode,
      render: (r) => <span className="font-mono-data">{r.caseCode}</span>,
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
      header: 'Age',
      align: 'left',
      minWidth: '115px',
      sortValue: (r) => r.age,
      render: (r) => r.ageDisplay || `${r.age}Y`,
    },
    {
      key: 'gender',
      header: 'Gender',
      minWidth: '65px',
      sortValue: (r) => r.gender,
      render: (r) => r.gender,
    },
    {
      key: 'mobile',
      header: 'Mobile Number',
      minWidth: '105px',
      sortValue: (r) => r.mobile,
      render: (r) => <span className="font-mono-data">{r.mobile}</span>,
    },
    {
      key: 'fatherSpouseName',
      header: 'Father/Spouse Name',
      minWidth: '165px',
      sortValue: (r) => r.fatherSpouseName,
      render: (r) => r.fatherSpouseName,
    },
    {
      key: 'address',
      header: 'Address',
      minWidth: '185px',
      sortValue: (r) => r.address,
      render: (r) => r.address,
    },
    {
      key: 'city',
      header: 'City',
      minWidth: '100px',
      sortValue: (r) => r.city,
      render: (r) => r.city,
    },
    {
      key: 'state',
      header: 'State',
      minWidth: '80px',
      sortValue: (r) => r.state,
      render: (r) => r.state,
    },
    {
      key: 'country',
      header: 'Country',
      minWidth: '90px',
      sortValue: (r) => r.country,
      render: (r) => r.country,
    },
    {
      key: 'nationality',
      header: 'Nationality',
      minWidth: '85px',
      sortValue: (r) => r.nationality,
      render: (r) => r.nationality,
    },
    {
      key: 'bedNumber',
      header: 'Bed Number',
      minWidth: '95px',
      sortValue: (r) => r.bedNumber,
      render: (r) => <span className="font-mono-data">{r.bedNumber}</span>,
    },
    {
      key: 'bedType',
      header: 'Bed Type',
      minWidth: '105px',
      sortValue: (r) => r.bedType,
      render: (r) => r.bedType,
    },
    {
      key: 'billingCategory',
      header: 'Billing Category',
      minWidth: '105px',
      sortValue: (r) => r.billingCategory,
      render: (r) => r.billingCategory,
    },
    {
      key: 'admissionDate',
      header: 'Admission Date',
      minWidth: '125px',
      sortValue: (r) => `${r.admissionDate} ${r.admissionTime}`,
      render: (r) => (
        <span className="font-mono-data">
          {r.admissionDate} {r.admissionTime}
        </span>
      ),
    },
  ];

  useEffect(() => {
    const exportCols: ExportColumn<IpdAdmission>[] = columns.map((c) => ({
      header: c.header,
      accessor: (r) => {
        switch (c.key) {
          case 'uhid':
            return r.uhid;
          case 'ipno':
            return r.ipno;
          case 'admissionType':
            return r.admissionType;
          case 'caseCode':
            return r.caseCode;
          case 'patientName':
            return r.patientName;
          case 'age':
            return r.ageDisplay || `${r.age}Y`;
          case 'gender':
            return r.gender;
          case 'mobile':
            return r.mobile;
          case 'fatherSpouseName':
            return r.fatherSpouseName;
          case 'address':
            return r.address;
          case 'city':
            return r.city;
          case 'state':
            return r.state;
          case 'country':
            return r.country;
          case 'nationality':
            return r.nationality;
          case 'bedNumber':
            return r.bedNumber;
          case 'bedType':
            return r.bedType;
          case 'billingCategory':
            return r.billingCategory;
          case 'admissionDate':
            return `${r.admissionDate} ${r.admissionTime}`;
          default:
            return '';
        }
      },
    }));

    const ctx: ExportContext = {
      reportTitle: `IPD Admission Reports (${grouping})`,
      facility,
      dateRange: `${fromDate} to ${toDate}`,
      department: speciality === 'All' ? 'All Specialities' : speciality,
      summaryLine: `Total Admissions: ${displayedAdmissions.length}`,
    };

    onRegisterExport({
      title: 'IPD Admission Report',
      exportExcel: () => exportExcelFn(displayedAdmissions, exportCols, ctx, 'HISTree_Admission_Report'),
      exportPdf: () => exportPdfFn(displayedAdmissions, exportCols, ctx, 'HISTree_Admission_Report'),
    });
  }, [displayedAdmissions, grouping, facility, fromDate, toDate, speciality, onRegisterExport, exportExcelFn, exportPdfFn]);

  return (
    <div className="space-y-2.5">
      <ReportHeaderBanner
        reportTitle={`Admission Reports — ${grouping}`}
        facility={facility}
        fromDate={fromDate}
        toDate={toDate}
        department={speciality === 'All' ? 'All Specialities' : speciality}
        generatedAt={generatedAt}
        screenshotMode={screenshotMode}
      />

      {/* Classic HISTree Report Selection Options (Radio Row + Lime Search Icon) + Selection Criteria */}
      <div className="bg-white border-b border-slate-200 pb-3 space-y-2.5 no-print">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px]">
          {REPORT_SELECTION_OPTIONS.map((opt) => {
            const active = grouping === opt;
            return (
              <label
                key={opt}
                className="inline-flex items-center gap-1.5 cursor-pointer select-none text-slate-800"
              >
                <input
                  type="radio"
                  name="admission-grouping"
                  checked={active}
                  onChange={() => {
                    setGrouping(opt);
                    setSelectedGroupFilter('All');
                  }}
                  className="accent-[#2563eb] w-3.5 h-3.5 cursor-pointer"
                />
                <span className={active ? 'font-semibold text-slate-900' : 'text-slate-700'}>
                  {opt}
                </span>
              </label>
            );
          })}
          <button
            type="button"
            onClick={() => setSelectedGroupFilter('All')}
            title="Apply Report Selection Criteria"
            className="inline-flex items-center justify-center p-1 text-[#84cc16] hover:text-[#65a30d] transition-colors"
          >
            <Search className="w-4.5 h-4.5 stroke-[2.5]" />
          </button>
        </div>

        <div className="pt-1">
          <div className="text-[11.5px] font-semibold text-slate-500 mb-1.5">
            Selection Criteria
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end text-[11.5px]">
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
              <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Patient Type</label>
              <select
                value={patientType}
                onChange={(e) => setPatientType(e.target.value as PatientTypeFilter)}
                className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px] focus:outline-none focus:border-[#38a38d]"
              >
                <option value="All">All</option>
                <option value="General">General</option>
                <option value="Emergency">Emergency</option>
                <option value="VIP / Private">VIP / Private</option>
                <option value="Scheme (PMJAY/CMHT)">Scheme (PMJAY/CMHT)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">From</label>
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
              <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">To</label>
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
              <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Speciality</label>
              <select
                value={speciality}
                onChange={(e) => setSpeciality(e.target.value)}
                className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px] focus:outline-none focus:border-[#38a38d]"
              >
                <option value="All">All Specialities</option>
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Search Register</label>
              <div className="flex gap-1">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1.5" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="UHID, IPNO, Name..."
                    className="w-full border border-slate-300 bg-white pl-7 pr-2 py-1 text-[11.5px] focus:outline-none focus:border-[#38a38d]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPatientType('All');
                    setSpeciality('Gynaecologist');
                    setSearchTerm('');
                    setSelectedGroupFilter('All');
                  }}
                  title="Reset Criteria"
                  className="border border-slate-300 bg-white px-2 py-1 text-slate-600 hover:bg-slate-100"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Grouped Breakdown Strip when a grouping mode is active */}
      {grouping !== 'All Records' && groupSummary.length > 0 && (
        <div className="border border-slate-300 bg-white">
          <div className="flex items-center justify-between bg-[#f8fbfa] px-3 py-1.5 border-b border-slate-300 text-[11.5px]">
            <span className="font-semibold text-slate-800">
              {grouping} Summary (click row to filter detailed register below)
            </span>
            {selectedGroupFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setSelectedGroupFilter('All')}
                className="text-[#2d967f] font-semibold hover:underline"
              >
                Clear Filter ({selectedGroupFilter})
              </button>
            )}
          </div>
          <div className="max-h-40 overflow-y-auto mis-scroll">
            <table className="w-full border-collapse text-[11px]">
              <thead className="sticky top-0 bg-[#cceee5] border-b border-[#a3d8ca] text-[#1e293b]">
                <tr>
                  <th className="px-2.5 py-1 text-left border-r border-[#a3d8ca]">{grouping.replace(' Wise', '')}</th>
                  <th className="px-2.5 py-1 text-right border-r border-[#a3d8ca]">Emergency</th>
                  <th className="px-2.5 py-1 text-right border-r border-[#a3d8ca]">Elective / Other</th>
                  <th className="px-2.5 py-1 text-right border-r border-[#a3d8ca]">Cash</th>
                  <th className="px-2.5 py-1 text-right border-r border-[#a3d8ca]">Credit / Scheme</th>
                  <th className="px-2.5 py-1 text-right">Admissions</th>
                </tr>
              </thead>
              <tbody>
                {groupSummary.map((g) => {
                  const isSelected = selectedGroupFilter === g.key;
                  return (
                    <tr
                      key={g.key}
                      onClick={() => setSelectedGroupFilter(isSelected ? 'All' : g.key)}
                      className={`border-b border-slate-200 cursor-pointer ${
                        isSelected ? 'bg-[#38a38d]/15 font-semibold' : 'hover:bg-[#eefaf7]'
                      }`}
                    >
                      <td className="px-2.5 py-1 border-r border-slate-200 text-slate-900">{g.key}</td>
                      <td className="px-2.5 py-1 text-right font-mono-data border-r border-slate-200">{g.emergency}</td>
                      <td className="px-2.5 py-1 text-right font-mono-data border-r border-slate-200">{g.elective}</td>
                      <td className="px-2.5 py-1 text-right font-mono-data border-r border-slate-200">{g.cash}</td>
                      <td className="px-2.5 py-1 text-right font-mono-data border-r border-slate-200">{g.scheme}</td>
                      <td className="px-2.5 py-1 text-right font-mono-data font-bold text-[#25806d]">{g.total}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detailed 18-column Admission Table matching HISTree layout */}
      <MisDataTable
        data={displayedAdmissions}
        columns={columns}
        rowKey={(r) => r.ipno}
        totalLabel="Total No. of Admission"
        totalValue={displayedAdmissions.length}
        screenshotMode={screenshotMode}
      />
    </div>
  );
};
