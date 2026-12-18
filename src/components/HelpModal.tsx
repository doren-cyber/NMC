import React from 'react';
import { X } from 'lucide-react';

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
    >
      <div className="w-full max-w-2xl border border-slate-400 bg-white shadow-lg">
        <div className="flex items-center justify-between bg-[#38a38d] px-4 py-2.5 text-white">
          <h3 id="help-modal-title" className="text-sm font-semibold">
            HISTree NMC Workload Reporting — System Guide
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-white/15 rounded-xs"
            aria-label="Close help dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 text-[12.5px] text-slate-700 leading-relaxed">
          <div className="border border-amber-300 bg-amber-50 p-2.5 text-amber-900 text-[12px]">
            <strong>Demonstration Notice:</strong> This application is an interactive Hospital Information Management System (HISTree) prototype using 100% fictional patient records generated for National Medical Commission (NMC) workload assessment demonstration. It is not connected to any live hospital database.
          </div>

          <div>
            <h4 className="font-semibold text-slate-900 mb-1">1. Generating &amp; Filtering Reports</h4>
            <p>
              Use the secondary toolbar facility selector and module filters (Date Range, Department/Speciality, Patient Type, and Search) in any module. All totals, summary cards, and NMC workload parameters reconcile directly from the underlying fictional records.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-slate-900 mb-1">2. NMC Workload Summary &amp; Working Days</h4>
            <p>
              In the <strong>NMC Workload Reports</strong> module, you can select Monthly, Quarterly, Annual, or Custom Date Ranges and configure independent working days per department (OPD, Radiology, Haematology, Biochemistry, Microbiology, Histopathology, Cytopathology). Daily averages recalculate automatically to two decimal places.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-slate-900 mb-1">3. Printing &amp; Exporting Reports</h4>
            <p>
              Use the Print, PDF, and Excel icons in the secondary toolbar to generate print-ready layouts, downloadable PDF files, or formatted Excel workbooks for any report view.
            </p>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-4 py-2">
          <button
            type="button"
            onClick={onClose}
            className="bg-[#38a38d] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#2a8572]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
