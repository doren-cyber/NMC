import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';

export interface MisColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  minWidth?: string;
  sortValue?: (row: T) => string | number;
  render: (row: T, index: number) => React.ReactNode;
}

interface MisDataTableProps<T> {
  data: T[];
  columns: MisColumn<T>[];
  rowKey: (row: T, index: number) => string;
  emptyMessage?: string;
  totalLabel?: string;
  totalValue?: string | number;
  defaultPageSize?: number;
  maxHeightClass?: string;
  screenshotMode?: boolean;
}

export function MisDataTable<T>({
  data,
  columns,
  rowKey,
  emptyMessage = 'No records found matching the selected criteria.',
  totalLabel = 'Total Records',
  totalValue,
  defaultPageSize = 20,
  maxHeightClass = 'max-h-[460px]',
  screenshotMode = false,
}: MisDataTableProps<T>) {
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const sortedData = useMemo(() => {
    if (!sortCol) return data;
    const col = columns.find((c) => c.key === sortCol);
    if (!col || !col.sortValue) return data;
    const getVal = col.sortValue;
    return [...data].sort((a, b) => {
      const av = getVal(a);
      const bv = getVal(b);
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [data, columns, sortCol, sortDir]);

  const effectivePageSize = screenshotMode ? Math.min(25, Math.max(15, pageSize)) : pageSize;
  const totalPages = Math.max(1, Math.ceil(sortedData.length / effectivePageSize));
  const safePage = Math.min(page, totalPages);

  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * effectivePageSize;
    return sortedData.slice(start, start + effectivePageSize);
  }, [sortedData, safePage, effectivePageSize]);

  const handleSort = (key: string, sortable: boolean) => {
    if (!sortable) return;
    if (sortCol === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(key);
      setSortDir('asc');
    }
    setPage(1);
  };

  return (
    <div className="space-y-2">
      <div className="border border-[#cbd5e1] bg-white">
        <div
          className={`mis-table-container mis-scroll overflow-x-auto overflow-y-auto ${
            screenshotMode ? 'max-h-none' : maxHeightClass
          }`}
        >
          <table className="w-full border-collapse text-[11.5px] text-slate-800">
            <thead className="sticky top-0 z-10 bg-[#cceee5] text-[#1e293b]">
              <tr>
                {columns.map((col) => {
                  const sortable = Boolean(col.sortValue);
                  const isActive = sortCol === col.key;
                  return (
                    <th
                      key={col.key}
                      onClick={() => handleSort(col.key, sortable)}
                      style={{ minWidth: col.minWidth || '90px' }}
                      className={`border-b border-r border-[#a3d8ca] px-2.5 py-2 font-semibold whitespace-nowrap select-none ${
                        col.align === 'right'
                          ? 'text-right'
                          : col.align === 'center'
                            ? 'text-center'
                            : 'text-left'
                      } ${sortable ? 'cursor-pointer hover:bg-[#b8e6da]' : ''}`}
                    >
                      <span className="inline-flex items-center gap-1">
                        <span>{col.header}</span>
                        {sortable && (
                          <span className="opacity-70">
                            {isActive ? (
                              sortDir === 'asc' ? (
                                <ArrowUp className="w-3 h-3" />
                              ) : (
                                <ArrowDown className="w-3 h-3" />
                              )
                            ) : (
                              <ArrowUpDown className="w-3 h-3 opacity-45" />
                            )}
                          </span>
                        )}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {pagedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-4 py-10 text-center text-slate-500 text-xs bg-slate-50"
                  >
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                pagedRows.map((row, idx) => (
                  <tr
                    key={rowKey(row, (safePage - 1) * effectivePageSize + idx)}
                    className={`border-b border-slate-200 hover:bg-[#eefaf7] transition-colors ${
                      idx % 2 === 0 ? 'bg-white' : 'bg-[#fafdfc]'
                    }`}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`border-r border-slate-200/80 px-2.5 py-1.5 whitespace-nowrap ${
                          col.align === 'right'
                            ? 'text-right tabular-nums'
                            : col.align === 'center'
                              ? 'text-center'
                              : 'text-left'
                        }`}
                      >
                        {col.render(row, (safePage - 1) * effectivePageSize + idx)}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#cbd5e1] bg-[#f8fbfa] px-3 py-1.5 text-[11.5px] text-slate-700">
          <div className="flex items-center gap-3">
            <span className="tabular-nums">
              Showing{' '}
              <strong className="font-semibold text-slate-900">
                {sortedData.length === 0 ? 0 : (safePage - 1) * effectivePageSize + 1}
              </strong>
              {' – '}
              <strong className="font-semibold text-slate-900">
                {Math.min(safePage * effectivePageSize, sortedData.length)}
              </strong>{' '}
              of <strong className="font-semibold text-slate-900">{sortedData.length}</strong> rows
            </span>

            {!screenshotMode && (
              <label className="inline-flex items-center gap-1.5 text-slate-600 no-print">
                <span>Rows:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="border border-slate-300 bg-white px-1.5 py-0.5 text-[11px] text-slate-800 rounded-xs focus:outline-none focus:border-[#38a38d]"
                >
                  <option value={15}>15</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </label>
            )}
          </div>

          <div className="flex items-center gap-1 no-print">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-0.5 border border-slate-300 bg-white px-2 py-0.5 text-[11px] text-slate-700 hover:bg-slate-100 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <span className="px-2 tabular-nums text-[11px] font-medium text-slate-700">
              Page {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-0.5 border border-slate-300 bg-white px-2 py-0.5 text-[11px] text-slate-700 hover:bg-slate-100 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Classic HISTree Yellow Total Highlight Box at Bottom-Right */}
      <div className="flex justify-end">
        <div className="inline-flex items-center border border-[#e5de00] bg-[#f7f01a] px-2 py-1 text-[11.5px] shadow-2xs">
          <span className="font-bold text-slate-900 pr-2.5">{totalLabel}</span>
          <span className="bg-white border border-slate-300 px-2.5 py-0.5 font-mono-data font-bold text-slate-900 min-w-[72px] text-left">
            {totalValue !== undefined ? totalValue : data.length}
          </span>
        </div>
      </div>
    </div>
  );
}
