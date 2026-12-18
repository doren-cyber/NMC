import React from 'react';
import { FacilityName } from '../types/his';

interface ReportHeaderBannerProps {
  reportTitle: string;
  facility: FacilityName;
  fromDate: string;
  toDate: string;
  department?: string;
  generatedAt: string;
  screenshotMode?: boolean;
}

export const ReportHeaderBanner: React.FC<ReportHeaderBannerProps> = ({
  reportTitle,
  facility,
  fromDate,
  toDate,
  department = 'All Departments',
  generatedAt,
  screenshotMode = false,
}) => {
  return (
    <div className="border border-slate-300 bg-white px-4 py-2.5 mb-2.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-[14px] font-bold text-[#25806d] tracking-tight">
              Shija Hospitals &amp; Research Institute Pvt. Ltd.
            </h2>
            <span className="text-[11px] text-slate-500">
              Langol, Imphal West, Manipur — 795004
            </span>
          </div>
          <div className="text-[13px] font-semibold text-slate-900 mt-0.5">
            {reportTitle}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600 mt-1 tabular-nums">
            <span>
              <strong className="font-semibold text-slate-700">Facility:</strong> {facility}
            </span>
            <span>
              <strong className="font-semibold text-slate-700">Report Period:</strong> {fromDate} to {toDate}
            </span>
            <span>
              <strong className="font-semibold text-slate-700">Department:</strong> {department}
            </span>
          </div>
        </div>

        <div className="text-right text-[11px] text-slate-600 tabular-nums shrink-0">
          <div className="inline-block border border-amber-500/70 bg-amber-50 px-2 py-0.5 text-[10.5px] font-bold tracking-wider text-amber-900 uppercase">
            DEMONSTRATION DATA
          </div>
          <div className="mt-1">
            <strong className="font-semibold text-slate-700">Generated:</strong> {generatedAt}
          </div>
          {screenshotMode && (
            <div className="text-[10.5px] text-[#2d967f] font-medium">
              NMC Assessment Print Format
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
