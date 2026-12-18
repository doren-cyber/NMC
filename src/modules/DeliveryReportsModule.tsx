import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { DELIVERIES } from '../data/mockHospitalData';
import { DeliveryRecord, FacilityName } from '../types/his';
import { getPeriodMetrics, inRange, matchesFacility } from '../utils/calculations';
import { ExportColumn, ExportContext } from '../utils/exportUtils';
import { MisColumn, MisDataTable } from '../components/MisDataTable';
import { ReportHeaderBanner } from '../components/ReportHeaderBanner';
import { ActiveExportHandler } from './DashboardModule';

interface DeliveryReportsModuleProps {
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

export const DeliveryReportsModule: React.FC<DeliveryReportsModuleProps> = ({
  facility,
  onFacilityChange,
  fromDate,
  toDate,
  onDateChange,
  generatedAt,
  screenshotMode = false,
  onRegisterExport,
  exportExcelFn,
  exportPdfFn,
}) => {
  const [deliveryType, setDeliveryType] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const periodMetrics = useMemo(() => getPeriodMetrics(fromDate, toDate), [fromDate, toDate]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return DELIVERIES.filter((d) => {
      if (!inRange(d.deliveryDate, fromDate, toDate)) return false;
      if (!matchesFacility(d.facility, facility)) return false;
      if (deliveryType !== 'All' && d.deliveryType !== deliveryType) return false;
      if (q) {
        const hay = `${d.deliveryId} ${d.uhid} ${d.ipno} ${d.patientName} ${d.obstetrician}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [facility, fromDate, toDate, deliveryType, searchTerm]);

  const summary = useMemo(() => {
    const allInPeriod = DELIVERIES.filter(
      (d) => inRange(d.deliveryDate, fromDate, toDate) && matchesFacility(d.facility, facility)
    );
    const normal = allInPeriod.filter((d) => d.deliveryType === 'Normal Vaginal Delivery').length;
    const operative = allInPeriod.filter((d) => d.deliveryType === 'Operative Vaginal Delivery').length;
    const lscs = allInPeriod.filter((d) => d.deliveryType === 'Caesarean Section').length;
    const total = allInPeriod.length;
    const lscsPerWeek = lscs / periodMetrics.actualWeeks;
    const totalPerWeek = total / periodMetrics.actualWeeks;
    return {
      total,
      normal,
      operative,
      lscs,
      actualWeeks: periodMetrics.actualWeeks.toFixed(2),
      lscsPerWeek: lscsPerWeek.toFixed(2),
      totalPerWeek: totalPerWeek.toFixed(2),
    };
  }, [facility, fromDate, toDate, periodMetrics.actualWeeks]);

  const columns: MisColumn<DeliveryRecord>[] = [
    {
      key: 'deliveryId',
      header: 'Delivery ID',
      minWidth: '100px',
      sortValue: (r) => r.deliveryId,
      render: (r) => <span className="font-mono-data font-semibold text-[#25806d]">{r.deliveryId}</span>,
    },
    {
      key: 'uhid',
      header: 'Mother UHID',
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
      header: 'Mother Name',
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
      key: 'gravidaPara',
      header: 'Gravida / Para',
      minWidth: '90px',
      sortValue: (r) => r.gravidaPara,
      render: (r) => <span className="font-mono-data">{r.gravidaPara}</span>,
    },
    {
      key: 'deliveryType',
      header: 'Delivery Mode',
      minWidth: '175px',
      sortValue: (r) => r.deliveryType,
      render: (r) => (
        <span className={r.deliveryType === 'Caesarean Section' ? 'font-semibold text-[#25806d]' : 'text-slate-800'}>
          {r.deliveryType}
        </span>
      ),
    },
    {
      key: 'gestationalWeeks',
      header: 'Gestation',
      align: 'right',
      minWidth: '80px',
      sortValue: (r) => r.gestationalWeeks,
      render: (r) => `${r.gestationalWeeks} Wks`,
    },
    {
      key: 'babyGender',
      header: 'Baby Sex',
      minWidth: '75px',
      sortValue: (r) => r.babyGender,
      render: (r) => r.babyGender,
    },
    {
      key: 'birthWeightKg',
      header: 'Birth Wt (kg)',
      align: 'right',
      minWidth: '90px',
      sortValue: (r) => r.birthWeightKg,
      render: (r) => <span className="font-mono-data">{r.birthWeightKg.toFixed(2)}</span>,
    },
    {
      key: 'obstetrician',
      header: 'Conducted By (Obstetrician)',
      minWidth: '190px',
      sortValue: (r) => r.obstetrician,
      render: (r) => r.obstetrician,
    },
    {
      key: 'deliveryDate',
      header: 'Delivery Date & Time',
      minWidth: '130px',
      sortValue: (r) => `${r.deliveryDate} ${r.deliveryTime}`,
      render: (r) => (
        <span className="font-mono-data">
          {r.deliveryDate} {r.deliveryTime}
        </span>
      ),
    },
  ];

  useEffect(() => {
    const cols: ExportColumn<DeliveryRecord>[] = [
      { header: 'Delivery ID', accessor: (r) => r.deliveryId },
      { header: 'UHID', accessor: (r) => r.uhid },
      { header: 'IPNO', accessor: (r) => r.ipno },
      { header: 'Mother Name', accessor: (r) => r.patientName },
      { header: 'Age', accessor: (r) => r.age },
      { header: 'Gravida/Para', accessor: (r) => r.gravidaPara },
      { header: 'Delivery Type', accessor: (r) => r.deliveryType },
      { header: 'Gestational Weeks', accessor: (r) => r.gestationalWeeks },
      { header: 'Baby Sex', accessor: (r) => r.babyGender },
      { header: 'Birth Weight (kg)', accessor: (r) => r.birthWeightKg.toFixed(2) },
      { header: 'Obstetrician', accessor: (r) => r.obstetrician },
      { header: 'Delivery Date', accessor: (r) => `${r.deliveryDate} ${r.deliveryTime}` },
    ];
    const ctx: ExportContext = {
      reportTitle: 'Obstetric Delivery & LSCS Register',
      facility,
      dateRange: `${fromDate} to ${toDate}`,
      department: 'Obstetrics & Gynaecology',
      summaryLine: `Total: ${summary.total} | Normal: ${summary.normal} | Operative: ${summary.operative} | LSCS: ${summary.lscs} | LSCS/Week: ${summary.lscsPerWeek}`,
    };
    onRegisterExport({
      title: 'Obstetric Delivery Register',
      exportExcel: () => exportExcelFn(filtered, cols, ctx, 'HISTree_Delivery_Register'),
      exportPdf: () => exportPdfFn(filtered, cols, ctx, 'HISTree_Delivery_Register'),
    });
  }, [filtered, facility, fromDate, toDate, summary, onRegisterExport, exportExcelFn, exportPdfFn]);

  return (
    <div className="space-y-2.5">
      <ReportHeaderBanner
        reportTitle="Department of Obstetrics & Gynaecology — Labour Room & Delivery Register"
        facility={facility}
        fromDate={fromDate}
        toDate={toDate}
        department="Obstetrics & Gynaecology"
        generatedAt={generatedAt}
        screenshotMode={screenshotMode}
      />

      {/* Delivery Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {[
          { label: 'Total Deliveries', value: summary.total },
          { label: 'Normal Vaginal Delivery', value: summary.normal },
          { label: 'Operative Vaginal Delivery', value: summary.operative },
          { label: 'Caesarean Section (LSCS)', value: summary.lscs },
          { label: `Period Weeks`, value: summary.actualWeeks },
          { label: 'LSCS Deliveries / Week', value: summary.lscsPerWeek, highlight: true },
        ].map((item) => (
          <div
            key={item.label}
            className={`border px-2.5 py-2 ${
              item.highlight ? 'border-[#38a38d] bg-[#eefaf7]' : 'border-slate-300 bg-white'
            }`}
          >
            <div className="text-[10.5px] font-medium text-slate-600">{item.label}</div>
            <div className={`text-[16px] font-bold font-mono-data mt-0.5 ${item.highlight ? 'text-[#25806d]' : 'text-slate-900'}`}>
              {item.value}
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="border border-slate-300 bg-[#f8fafb] p-2.5 no-print">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 items-end text-[11.5px]">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Facility</label>
            <select
              value={facility}
              onChange={(e) => onFacilityChange(e.target.value as FacilityName)}
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
            >
              <option value="All Facilities">All Facilities</option>
              <option value="SHRI Maternal & Child Care Wing">SHRI Maternal &amp; Child Wing</option>
              <option value="SHRI Main Teaching Hospital (Langol)">SHRI Main Teaching Hospital</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-0.5">Delivery Type</label>
            <select
              value={deliveryType}
              onChange={(e) => setDeliveryType(e.target.value)}
              className="w-full border border-slate-300 bg-white px-2 py-1 text-[11.5px]"
            >
              <option value="All">All Delivery Types</option>
              <option value="Normal Vaginal Delivery">Normal Vaginal Delivery</option>
              <option value="Operative Vaginal Delivery">Operative Vaginal Delivery</option>
              <option value="Caesarean Section">Caesarean Section (LSCS)</option>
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
                placeholder="Delivery ID, UHID, Mother..."
                className="w-full border border-slate-300 bg-white pl-7 pr-2 py-1 text-[11.5px]"
              />
            </div>
          </div>
        </div>
      </div>

      <MisDataTable
        data={filtered}
        columns={columns}
        rowKey={(r) => r.deliveryId}
        totalLabel="Total Deliveries"
        totalValue={filtered.length}
        screenshotMode={screenshotMode}
      />
    </div>
  );
};
