import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface ExportColumn<T> {
  header: string;
  accessor: (row: T) => string | number;
}

export interface ExportContext {
  reportTitle: string;
  facility: string;
  dateRange: string;
  department?: string;
  summaryLine?: string;
}

export function exportReportToExcel<T>(
  rows: T[],
  columns: ExportColumn<T>[],
  ctx: ExportContext,
  filePrefix: string
) {
  const headerBlock = [
    ['Shija Hospitals & Research Institute Pvt. Ltd., Langol, Imphal, Manipur'],
    [`HISTree MIS Report: ${ctx.reportTitle} [DEMONSTRATION DATA]`],
    [`Facility: ${ctx.facility}`, `Period: ${ctx.dateRange}`, `Department: ${ctx.department || 'All Departments'}`],
    [`Generated On: ${new Date().toLocaleString('en-IN')}`, ctx.summaryLine || ''],
    [],
    columns.map((c) => c.header),
  ];

  const dataRows = rows.map((row) => columns.map((c) => c.accessor(row)));
  const ws = XLSX.utils.aoa_to_sheet([...headerBlock, ...dataRows]);

  // Reasonable column widths
  ws['!cols'] = columns.map((c) => ({ wch: Math.max(14, Math.min(34, c.header.length + 6)) }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'HISTree Report');
  const safeDate = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `${filePrefix}_${safeDate}.xlsx`);
}

export function exportReportToPdf<T>(
  rows: T[],
  columns: ExportColumn<T>[],
  ctx: ExportContext,
  filePrefix: string
) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  // Hospital MIS header band
  doc.setFillColor(56, 163, 141);
  doc.rect(0, 0, 297, 16, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('HISTree — Shija Hospitals & Research Institute Pvt. Ltd., Imphal, Manipur', 10, 7.5);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text('DEMONSTRATION DATA (Fictional Patient & Workload Dataset for NMC Assessment)', 10, 13);

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(ctx.reportTitle, 10, 23);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Facility: ${ctx.facility}  |  Period: ${ctx.dateRange}  |  Department: ${ctx.department || 'All'}  |  Generated: ${new Date().toLocaleString('en-IN')}`,
    10,
    28
  );
  if (ctx.summaryLine) {
    doc.text(ctx.summaryLine, 10, 32.5);
  }

  autoTable(doc, {
    startY: ctx.summaryLine ? 36 : 32,
    head: [columns.map((c) => c.header)],
    body: rows.map((r) => columns.map((c) => String(c.accessor(r)))),
    styles: {
      fontSize: 7,
      cellPadding: 1.8,
      lineColor: [203, 213, 225],
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: [204, 238, 229],
      textColor: [30, 41, 59],
      fontStyle: 'bold',
      fontSize: 7,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    didDrawPage: (data) => {
      // Subtle watermark & page footer
      doc.setFontSize(7);
      doc.setTextColor(120, 120, 120);
      doc.text(
        `HISTree MIS — DEMONSTRATION DATA | Page ${data.pageNumber}`,
        10,
        204
      );
    },
  });

  const safeDate = new Date().toISOString().slice(0, 10);
  doc.save(`${filePrefix}_${safeDate}.pdf`);
}
