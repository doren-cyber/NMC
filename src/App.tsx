import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Baby,
  BedDouble,
  ClipboardList,
  Droplets,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Microscope,
  Printer,
  RefreshCw,
  Scan,
  Scissors,
  ShieldAlert,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import { DATA_END_DATE, DATA_START_DATE, DEPARTMENTS } from './data/mockHospitalData';
import { FacilityName, ModuleId } from './types/his';
import { exportReportToExcel, exportReportToPdf } from './utils/exportUtils';
import { HistreeLogo } from './components/HistreeLogo';
import { HelpModal } from './components/HelpModal';
import { ActiveExportHandler, DashboardModule } from './modules/DashboardModule';
import { OpdReportsModule } from './modules/OpdReportsModule';
import { IpdReportsModule } from './modules/IpdReportsModule';
import { AdmissionReportsModule } from './modules/AdmissionReportsModule';
import { DischargeReportsModule } from './modules/DischargeReportsModule';
import { BedOccupancyModule } from './modules/BedOccupancyModule';
import { SurgeryReportsModule } from './modules/SurgeryReportsModule';
import { DeliveryReportsModule } from './modules/DeliveryReportsModule';
import { LaboratoryReportsModule } from './modules/LaboratoryReportsModule';
import { RadiologyReportsModule } from './modules/RadiologyReportsModule';
import { BloodBankModule } from './modules/BloodBankModule';
import { DeathReportsModule } from './modules/DeathReportsModule';
import { NmcWorkloadModule } from './modules/NmcWorkloadModule';

interface NavItem {
  id: ModuleId;
  code: string;
  label: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', code: 'A', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'opd', code: 'B', label: 'OPD Reports', icon: Stethoscope },
  { id: 'ipd', code: 'C', label: 'IPD Reports', icon: Activity },
  { id: 'admission', code: 'D', label: 'Admission Reports', icon: ClipboardList },
  { id: 'discharge', code: 'E', label: 'Discharge Reports', icon: UserCheck },
  { id: 'bed-occupancy', code: 'F', label: 'Bed Occupancy Reports', icon: BedDouble },
  { id: 'surgery', code: 'G', label: 'Surgery Reports', icon: Scissors },
  { id: 'delivery', code: 'H', label: 'Delivery Reports', icon: Baby },
  { id: 'laboratory', code: 'I', label: 'Laboratory Reports', icon: Microscope },
  { id: 'radiology', code: 'J', label: 'Radiology Reports', icon: Scan },
  { id: 'blood-bank', code: 'K', label: 'Blood Bank Reports', icon: Droplets },
  { id: 'death', code: 'L', label: 'Death Reports', icon: ShieldAlert },
  { id: 'nmc-workload', code: 'M', label: 'NMC Workload Reports', icon: FlaskConical },
];

export default function App() {
  const [activeModule, setActiveModule] = useState<ModuleId>('admission');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [facility, setFacility] = useState<FacilityName>('All Facilities');
  const [department, setDepartment] = useState<string>('Gynaecologist');
  const [fromDate, setFromDate] = useState<string>(DATA_START_DATE);
  const [toDate, setToDate] = useState<string>(DATA_END_DATE);
  const [clockText, setClockText] = useState<string>(() =>
    new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    })
  );
  const [generatedAt, setGeneratedAt] = useState<string>(() =>
    new Date().toLocaleString('en-IN')
  );
  const [helpOpen, setHelpOpen] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const activeExportRef = useRef<ActiveExportHandler | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setClockText(
        new Date().toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 2800);
  }, []);

  const handleRegisterExport = useCallback((handler: ActiveExportHandler) => {
    activeExportRef.current = handler;
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setGeneratedAt(new Date().toLocaleString('en-IN'));
      setIsRefreshing(false);
      showToast('Report records refreshed and totals recalculated.');
    }, 320);
  };

  const handleExcelExport = () => {
    if (activeExportRef.current) {
      activeExportRef.current.exportExcel();
      showToast(`Exported Excel (.xlsx): ${activeExportRef.current.title}`);
    }
  };

  const handlePdfExport = () => {
    if (activeExportRef.current) {
      activeExportRef.current.exportPdf();
      showToast(`Downloaded PDF (.pdf): ${activeExportRef.current.title}`);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDateChange = (f: string, t: string) => {
    setFromDate(f);
    setToDate(t);
  };

  const currentModuleMeta = useMemo(
    () => NAV_ITEMS.find((n) => n.id === activeModule) || NAV_ITEMS[0],
    [activeModule]
  );

  const renderModule = () => {
    const commonProps = {
      facility,
      onFacilityChange: setFacility,
      department,
      onDepartmentChange: setDepartment,
      fromDate,
      toDate,
      onDateChange: handleDateChange,
      generatedAt,
      onRegisterExport: handleRegisterExport,
      exportExcelFn: exportReportToExcel,
      exportPdfFn: exportReportToPdf,
    };

    switch (activeModule) {
      case 'dashboard':
        return (
          <DashboardModule
            facility={facility}
            department={department}
            fromDate={fromDate}
            toDate={toDate}
            generatedAt={generatedAt}
            onNavigate={(mod) => setActiveModule(mod)}
            onRegisterExport={handleRegisterExport}
            exportExcelFn={exportReportToExcel}
            exportPdfFn={exportReportToPdf}
          />
        );
      case 'opd':
        return <OpdReportsModule {...commonProps} />;
      case 'ipd':
        return <IpdReportsModule {...commonProps} />;
      case 'admission':
        return <AdmissionReportsModule {...commonProps} />;
      case 'discharge':
        return <DischargeReportsModule {...commonProps} />;
      case 'bed-occupancy':
        return <BedOccupancyModule {...commonProps} />;
      case 'surgery':
        return <SurgeryReportsModule {...commonProps} />;
      case 'delivery':
        return <DeliveryReportsModule {...commonProps} />;
      case 'laboratory':
        return <LaboratoryReportsModule {...commonProps} />;
      case 'radiology':
        return <RadiologyReportsModule {...commonProps} />;
      case 'blood-bank':
        return <BloodBankModule {...commonProps} />;
      case 'death':
        return <DeathReportsModule {...commonProps} />;
      case 'nmc-workload':
        return <NmcWorkloadModule {...commonProps} onNavigate={(mod) => setActiveModule(mod)} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* PRIMARY HISTree SEA-GREEN HEADER (matched to uploaded reference screenshot) */}
      <header className="bg-gradient-to-r from-[#3da88e] via-[#38a18c] to-[#319788] text-white border-b border-[#288172] px-3 py-1.5 flex items-center justify-between gap-4 no-print">
        {/* Left: White HISTree Logo Box + Hamburger */}
        <div className="flex items-center gap-3 shrink-0">
          <HistreeLogo />
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="p-1.5 hover:bg-white/15 rounded-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            aria-label="Toggle Navigation Sidebar"
            title="Toggle Navigation Menu"
          >
            <Menu className="w-5 h-5 text-white" />
          </button>
          <div className="hidden xl:block border-l border-white/30 pl-3 leading-tight">
            <div className="text-[11.5px] font-semibold text-white whitespace-nowrap">
              Shija Hospitals &amp; Research Institute Pvt. Ltd.
            </div>
            <div className="text-[10px] text-white/85 whitespace-nowrap">
              Langol, Imphal, Manipur, India
            </div>
          </div>
        </div>

        {/* Center: Current Module / Report Name */}
        <div className="hidden md:flex flex-col items-center text-center min-w-0">
          <div className="text-[15px] font-bold tracking-wide text-white truncate">
            {currentModuleMeta.label}
          </div>
        </div>

        {/* Right: Yellow User Name, Station, Date/Time & Circular Avatar */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="text-right leading-tight">
            <div className="text-[11.5px] font-bold text-[#fde047] whitespace-nowrap">
              MIS Administrator
            </div>
            <div className="text-[10.5px] font-medium text-white whitespace-nowrap">
              Station: Information Technology Department
            </div>
            <div className="text-[9.5px] font-mono-data text-white/90 whitespace-nowrap">
              {clockText}
            </div>
          </div>

          <div
            className="w-8 h-8 rounded-full bg-[#fef3c7] border border-white/60 flex items-center justify-center text-[#1f6f5c] font-bold text-[13px] shrink-0 select-none"
            title="MIS Administrator"
          >
            M
          </div>
        </div>
      </header>

      {/* DARK SLATE-NAVY SECONDARY TOOLBAR (#3b4a62) with Action Icons on Right */}
      <div className="bg-[#3b4a62] text-white border-b border-[#2c384b] px-3 py-1 flex flex-wrap items-center justify-between gap-2 text-[11.5px] no-print">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-200 font-medium">Facility:</span>
            <select
              value={facility}
              onChange={(e) => setFacility(e.target.value as FacilityName)}
              className="bg-[#2c384b] border border-slate-500/70 text-white px-2 py-0.5 text-[11px] focus:outline-none focus:border-[#4ec3aa]"
            >
              <option value="All Facilities">All Facilities (SHRI Consolidated)</option>
              <option value="SHRI Main Teaching Hospital (Langol)">SHRI Main Teaching Hospital (Langol)</option>
              <option value="SHRI Maternal & Child Care Wing">SHRI Maternal &amp; Child Care Wing</option>
              <option value="SHRI Super Speciality & Trauma Block">SHRI Super Speciality &amp; Trauma Block</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-200 font-medium">Speciality:</span>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="bg-[#2c384b] border border-slate-500/70 text-white px-2 py-0.5 text-[11px] focus:outline-none focus:border-[#4ec3aa]"
            >
              <option value="Gynaecologist">Gynaecologist (Obs &amp; Gynae)</option>
              <option value="All">All Specialities (Hospital Consolidated)</option>
              {DEPARTMENTS.filter((d) => d !== 'Gynaecologist').map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="hidden md:flex items-center gap-1.5 text-[11px] text-slate-200">
            <span>Period:</span>
            <span className="font-mono-data text-white bg-[#2c384b] border border-slate-500/70 px-2 py-0.5">
              {fromDate} to {toDate}
            </span>
          </div>
        </div>

        {/* Right: Print | PDF | Excel | Help | Refresh Icons */}
        <div className="flex items-center divide-x divide-slate-500/60">
          <button
            type="button"
            onClick={handlePrint}
            title="Print Report"
            className="px-2 py-1 hover:bg-white/10 transition-colors"
          >
            <Printer className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handlePdfExport}
            title="Export PDF"
            className="px-2 py-1 hover:bg-white/10 transition-colors"
          >
            <FileText className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleExcelExport}
            title="Export Excel (.xlsx)"
            className="px-2 py-1 hover:bg-white/10 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            title="Help"
            className="px-2 py-1 hover:bg-white/10 transition-colors"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRefresh}
            title="Refresh"
            className="px-2 py-1 hover:bg-white/10 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* MAIN WORKSPACE: SIDEBAR + CLEAN WHITE REPORT VIEWPORT */}
      <div className="flex-1 flex min-h-0 relative bg-white">
        {sidebarOpen && (
          <aside className="w-[225px] shrink-0 bg-[#f5f8f8] border-r border-slate-300 flex flex-col justify-between no-print">
            <nav className="py-1.5 overflow-y-auto mis-scroll" aria-label="HISTree Modules">
              <div className="px-3 py-1 text-[10.5px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 mb-1">
                MIS Reporting Modules
              </div>
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveModule(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 text-left text-[12px] border-b border-slate-200/70 transition-colors ${
                      active
                        ? 'bg-[#38a38d] text-white font-semibold'
                        : 'text-slate-700 hover:bg-[#e5f6f1] hover:text-[#237a68]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-500'}`} />
                    <span className="truncate">
                      <span className={`font-mono-data text-[10.5px] mr-1.5 ${active ? 'text-white/85' : 'text-slate-400'}`}>
                        {item.code}.
                      </span>
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </nav>

            <div className="border-t border-slate-300 bg-[#edf3f2] p-2.5 text-[10.5px] text-slate-600 space-y-1">
              <div className="font-semibold text-slate-800">Session Information</div>
              <div>Org: Shija Hospitals (Imphal)</div>
              <div>User: MIS Administrator</div>
              <div className="flex items-center justify-between pt-1 border-t border-slate-300">
                <span>Role: NMC Assessment</span>
                <button
                  type="button"
                  onClick={() => setHelpOpen(true)}
                  className="inline-flex items-center gap-1 text-[#2d967f] font-semibold hover:underline"
                >
                  <LogOut className="w-3 h-3" /> Info
                </button>
              </div>
            </div>
          </aside>
        )}

        {/* Main Working Area */}
        <main className="flex-1 min-w-0 p-3 md:p-4 relative overflow-x-hidden bg-white print-only-full">
          {/* Visible DEMONSTRATION DATA Watermark Overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center overflow-hidden select-none"
          >
            <div className="-rotate-24 text-[44px] md:text-[62px] font-bold tracking-[0.22em] text-slate-900/[0.04] uppercase whitespace-nowrap">
              DEMONSTRATION DATA · FICTIONAL RECORDS
            </div>
          </div>

          <div className="relative z-10">
            {isRefreshing ? (
              <div className="border border-slate-300 bg-white p-10 text-center text-slate-600 text-xs">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#38a38d]" />
                Generating HISTree MIS report from hospital registers...
              </div>
            ) : (
              renderModule()
            )}
          </div>

          <footer className="mt-3 border-t border-slate-200 pt-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-500">
            <div>
              HISTree Hospital Information Management System — Shija Hospitals &amp; Research Institute Pvt. Ltd., Imphal, Manipur
            </div>
            <div className="font-semibold text-amber-800">
              DEMONSTRATION DATA · Entirely fictional dataset for NMC medical college workload presentation
            </div>
          </footer>
        </main>
      </div>

      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 bg-[#3b4a62] text-white border border-[#4ec3aa] px-3.5 py-2 text-[12px] shadow-md no-print"
        >
          {toastMsg}
        </div>
      )}

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
