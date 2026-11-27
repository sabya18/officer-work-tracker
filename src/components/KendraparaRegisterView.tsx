import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  Filter,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { BillType, MBEntry } from '../types';
import { formatPageRange, getBookUsage, validatePageRange } from '../utils/mbLogic';
import { exportMBRegisterToExcel, exportMBRegisterToPDF } from '../utils/exportUtils';
import { BillStatusBadge, MBBookBadge } from './StatusBadge';
import { MBEntryModal } from './MBEntryModal';
import { MBBookManagerModal } from './MBBookManagerModal';
import { ExcelImportModal } from './ExcelImportModal';

const BILL_TYPE_LABELS: Record<BillType, string> = {
  field_measurement: 'Field Measurement',
  monitoring: 'Monitoring Bill',
  street_play_workshop: 'Street Play & Workshop',
};

export const KendraparaRegisterView: React.FC<{ initialBillType?: BillType }> = ({
  initialBillType,
}) => {
  const {
    mbBooks,
    mbEntries,
    savedLists,
    settings,
    isAdmin,
    deleteMBEntry,
    editMBEntryPages,
  } = useApp();

  const [filterBook, setFilterBook] = useState<string>('all');
  const [filterBillType, setFilterBillType] = useState<string>(initialBillType || 'all');
  const [filterBlock, setFilterBlock] = useState<string>('all');
  const [filterPayment, setFilterPayment] = useState<'all' | 'paid' | 'pending'>('all');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');

  const [showEntryModal, setShowEntryModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState<MBEntry | null>(null);
  const [showBookManager, setShowBookManager] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  // Page edit modal state
  const [pageEditEntry, setPageEditEntry] = useState<MBEntry | null>(null);
  const [newStartPage, setNewStartPage] = useState(1);
  const [newEndPage, setNewEndPage] = useState(1);
  const [pageEditReason, setPageEditReason] = useState('');

  const bookMap = useMemo(() => new Map(mbBooks.map((b) => [b.id, b])), [mbBooks]);

  const filteredEntries = useMemo(() => {
    return mbEntries
      .filter((e) => {
        if (filterBook !== 'all' && e.mbBookId !== filterBook) return false;
        if (filterBillType !== 'all' && e.billType !== filterBillType) return false;
        if (filterBlock !== 'all' && e.block !== filterBlock) return false;
        if (filterPayment === 'paid' && !e.paymentDate) return false;
        if (filterPayment === 'pending' && e.paymentDate) return false;
        if (dateFrom && e.entryDate < dateFrom) return false;
        if (dateTo && e.entryDate > dateTo) return false;
        return true;
      })
      .sort((a, b) => {
        // Chronological order: entryDate asc, then startPage asc
        if (a.entryDate !== b.entryDate) return a.entryDate.localeCompare(b.entryDate);
        return a.startPage - b.startPage;
      });
  }, [mbEntries, filterBook, filterBillType, filterBlock, filterPayment, dateFrom, dateTo]);

  const pageEditValidation = useMemo(() => {
    if (!pageEditEntry) return { valid: true };
    const book = bookMap.get(pageEditEntry.mbBookId);
    if (!book) return { valid: false, error: 'Book not found' };
    return validatePageRange(book, mbEntries, newStartPage, newEndPage, {
      excludeEntryId: pageEditEntry.id,
      allowArchivedImport: true,
    });
  }, [pageEditEntry, bookMap, mbEntries, newStartPage, newEndPage]);

  const openPageEdit = (entry: MBEntry) => {
    setPageEditEntry(entry);
    setNewStartPage(entry.startPage);
    setNewEndPage(entry.endPage);
    setPageEditReason('');
  };

  const handleSavePageEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pageEditEntry || !pageEditValidation.valid) return;
    editMBEntryPages(pageEditEntry.id, newStartPage, newEndPage, pageEditReason);
    setPageEditEntry(null);
  };

  return (
    <div className="space-y-5">
      {/* Header & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Kendrapara Division — MB Register &amp; Bills
          </h1>
          <p className="text-xs text-slate-500">
            Unified Measurement Book register across Field, Monitoring &amp; Workshop bills
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowBookManager(true)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#0f4c81]" />
            MB Books
          </button>

          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => setShowImportModal(true)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                Import Excel
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingEntry(null);
                  setShowEntryModal(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-[#0f4c81] hover:bg-[#0c3d68] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
                New Bill / MB Entry
              </button>
            </>
          )}
        </div>
      </div>

      {/* MB Books Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 no-print">
        {mbBooks.map((book) => {
          const usage = getBookUsage(book, mbEntries, settings.mbLowPagesThreshold);
          return (
            <div
              key={book.id}
              onClick={() => setFilterBook(filterBook === book.id ? 'all' : book.id)}
              className={`p-4 rounded-2xl border transition cursor-pointer ${
                filterBook === book.id
                  ? 'border-[#0f4c81] bg-blue-50/40 ring-1 ring-[#0f4c81]'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-slate-900">MB {book.bookNumber}</span>
                <MBBookBadge status={book.status} />
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mb-2">
                <div
                  className={`h-full rounded-full ${
                    usage.isFull
                      ? 'bg-slate-400'
                      : usage.isNearlyFull
                      ? 'bg-amber-500'
                      : 'bg-[#0f4c81]'
                  }`}
                  style={{ width: `${usage.percentUsed}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>
                  Used: <strong>{usage.highestPage}</strong>/{book.totalPages}p
                </span>
                <span>
                  Left: <strong>{usage.remainingPages}p</strong>
                </span>
              </div>
              {usage.isNearlyFull && book.status === 'active' && (
                <div className="mt-2 text-[11px] font-semibold text-amber-700 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Book nearly full — prepare next MB!
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Filters + Exports Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3 no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 inline-flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5" /> Register Filters ({filteredEntries.length} entries)
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => exportMBRegisterToExcel(filteredEntries, mbBooks)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" /> Excel
            </button>
            <button
              type="button"
              onClick={() => exportMBRegisterToPDF(filteredEntries, mbBooks)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-red-600" /> PDF
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-600" /> Print View
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
          <select
            value={filterBook}
            onChange={(e) => setFilterBook(e.target.value)}
            className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
          >
            <option value="all">All MB Books</option>
            {mbBooks.map((b) => (
              <option key={b.id} value={b.id}>
                MB {b.bookNumber}
              </option>
            ))}
          </select>

          <select
            value={filterBillType}
            onChange={(e) => setFilterBillType(e.target.value)}
            className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
          >
            <option value="all">All Bill Types</option>
            <option value="field_measurement">Field Measurement</option>
            <option value="monitoring">Monitoring Bill</option>
            <option value="street_play_workshop">Street Play &amp; Workshop</option>
          </select>

          <select
            value={filterBlock}
            onChange={(e) => setFilterBlock(e.target.value)}
            className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
          >
            <option value="all">All Blocks</option>
            {savedLists.blocks.map((blk) => (
              <option key={blk} value={blk}>
                {blk}
              </option>
            ))}
          </select>

          <select
            value={filterPayment}
            onChange={(e) => setFilterPayment(e.target.value as typeof filterPayment)}
            className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
          >
            <option value="all">All Payments</option>
            <option value="pending">Payment Pending</option>
            <option value="paid">Paid</option>
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            title="From date"
            className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs"
          />

          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            title="To date"
            className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs"
          />
        </div>
      </div>

      {/* Print Header */}
      <div className="print-only mb-4">
        <h2 className="text-base font-bold">
          Directorate of Ground Water Development, Odisha — Kendrapara Division MB Register
        </h2>
        <p className="text-xs">Printed on {new Date().toLocaleDateString('en-IN')}</p>
      </div>

      {/* Desktop / Print Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse print-table">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">MB No.</th>
                <th className="px-3 py-3">Page(s)</th>
                <th className="px-3 py-3">Entry Date</th>
                <th className="px-3 py-3">Bill Type</th>
                <th className="px-3 py-3">Work Order No.</th>
                <th className="px-3 py-3">Work Details / Beneficiary</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Payment Date</th>
                {isAdmin && <th className="px-4 py-3 text-right no-print">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredEntries.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 9 : 8} className="px-4 py-10 text-center text-slate-500">
                    No MB register entries match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredEntries.map((entry) => {
                  const book = bookMap.get(entry.mbBookId);
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-semibold text-slate-800 whitespace-nowrap">
                        {book?.bookNumber || entry.mbBookId}
                      </td>
                      <td className="px-3 py-3 font-bold text-[#0f4c81] whitespace-nowrap">
                        {formatPageRange(entry.startPage, entry.endPage)}
                      </td>
                      <td className="px-3 py-3 text-slate-600 whitespace-nowrap">
                        {entry.entryDate}
                      </td>
                      <td className="px-3 py-3 text-slate-700 whitespace-nowrap">
                        {BILL_TYPE_LABELS[entry.billType]}
                      </td>
                      <td className="px-3 py-3 font-medium text-slate-800 whitespace-nowrap">
                        {entry.workOrderNo}
                      </td>
                      <td className="px-3 py-3 max-w-xs">
                        <div className="font-medium text-slate-900 line-clamp-1">
                          {entry.beneficiaryName || entry.eventType || entry.monitoringPeriod || '—'}
                        </div>
                        <div className="text-xs text-slate-500 line-clamp-1">
                          {[entry.block, entry.village].filter(Boolean).join(', ')}
                          {entry.block ? ' — ' : ''}
                          {entry.workDetails}
                        </div>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <BillStatusBadge status={entry.billStatus} />
                      </td>
                      <td className="px-3 py-3 text-slate-600 whitespace-nowrap">
                        {entry.paymentDate || <span className="text-slate-400">Pending</span>}
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3 text-right whitespace-nowrap no-print">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openPageEdit(entry)}
                              className="px-2 py-1 rounded-lg text-xs font-medium text-[#0f4c81] hover:bg-blue-50 cursor-pointer"
                              title="Edit MB Page Number (with audit log)"
                            >
                              Page
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEntry(entry);
                                setShowEntryModal(true);
                              }}
                              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                              title="Edit entry"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm(`Delete MB entry for ${entry.workOrderNo}?`)) {
                                  deleteMBEntry(entry.id);
                                }
                              }}
                              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                              title="Delete entry"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      {showEntryModal && (
        <MBEntryModal
          initialEntry={editingEntry}
          onClose={() => {
            setShowEntryModal(false);
            setEditingEntry(null);
          }}
        />
      )}

      {showBookManager && <MBBookManagerModal onClose={() => setShowBookManager(false)} />}

      {showImportModal && <ExcelImportModal onClose={() => setShowImportModal(false)} />}

      {pageEditEntry && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 no-print">
          <form
            onSubmit={handleSavePageEdit}
            className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md p-5 space-y-4"
          >
            <h3 className="font-bold text-slate-900">
              Edit MB Page Number ({pageEditEntry.workOrderNo})
            </h3>
            <p className="text-xs text-slate-500">
              Current pages: {formatPageRange(pageEditEntry.startPage, pageEditEntry.endPage)}. All
              changes are recorded in the MB Page Audit Log.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Start Page</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={newStartPage}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setNewStartPage(v);
                    if (newEndPage < v) setNewEndPage(v);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">End Page</label>
                <input
                  type="number"
                  min={newStartPage}
                  required
                  value={newEndPage}
                  onChange={(e) => setNewEndPage(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Reason for Change *
              </label>
              <input
                type="text"
                required
                value={pageEditReason}
                onChange={(e) => setPageEditReason(e.target.value)}
                placeholder="e.g. Corrected clerical page number"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            {!pageEditValidation.valid && pageEditValidation.error && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {pageEditValidation.error}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPageEditEntry(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!pageEditValidation.valid}
                className="px-4 py-2 rounded-xl bg-[#0f4c81] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                Save &amp; Log
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
