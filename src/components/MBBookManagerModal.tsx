import React, { useState } from 'react';
import { AlertTriangle, BookOpen, History, Plus, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatPageRange, getBookUsage } from '../utils/mbLogic';
import { MBBookBadge } from './StatusBadge';

interface MBBookManagerModalProps {
  onClose: () => void;
}

export const MBBookManagerModal: React.FC<MBBookManagerModalProps> = ({ onClose }) => {
  const { mbBooks, mbEntries, auditLogs, settings, isAdmin, addMBBook, updateMBBookStatus } =
    useApp();
  const [tab, setTab] = useState<'books' | 'audit'>('books');
  const [bookNumber, setBookNumber] = useState('');
  const [totalPages, setTotalPages] = useState(200);
  const [notes, setNotes] = useState('');

  const handleAddBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookNumber.trim()) return;
    addMBBook({
      bookNumber: bookNumber.trim(),
      totalPages: Math.max(1, totalPages),
      status: 'upcoming',
      notes: notes.trim() || undefined,
    });
    setBookNumber('');
    setTotalPages(200);
    setNotes('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#0f4c81]" />
            <h2 className="font-bold text-slate-900">MB Books &amp; Audit Log</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 pt-3 border-b border-slate-200 flex gap-4">
          <button
            type="button"
            onClick={() => setTab('books')}
            className={`pb-2.5 text-sm font-semibold border-b-2 cursor-pointer ${
              tab === 'books'
                ? 'border-[#0f4c81] text-[#0f4c81]'
                : 'border-transparent text-slate-500'
            }`}
          >
            MB Books ({mbBooks.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('audit')}
            className={`pb-2.5 text-sm font-semibold border-b-2 inline-flex items-center gap-1.5 cursor-pointer ${
              tab === 'audit'
                ? 'border-[#0f4c81] text-[#0f4c81]'
                : 'border-transparent text-slate-500'
            }`}
          >
            <History className="w-4 h-4" />
            Page Edit Audit Log ({auditLogs.length})
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {tab === 'books' ? (
            <>
              <div className="space-y-3">
                {mbBooks.map((book) => {
                  const usage = getBookUsage(book, mbEntries, settings.mbLowPagesThreshold);
                  return (
                    <div
                      key={book.id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold text-slate-900 text-base">
                            MB {book.bookNumber}
                          </span>
                          <MBBookBadge status={book.status} />
                          {usage.isNearlyFull && book.status === 'active' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              {usage.remainingPages} pages left!
                            </span>
                          )}
                        </div>

                        {isAdmin && (
                          <select
                            value={book.status}
                            onChange={(e) =>
                              updateMBBookStatus(book.id, e.target.value as typeof book.status)
                            }
                            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-medium"
                          >
                            <option value="active">Active</option>
                            <option value="upcoming">Upcoming</option>
                            <option value="archived">Archived (Read-Only)</option>
                          </select>
                        )}
                      </div>

                      <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            usage.isFull
                              ? 'bg-slate-500'
                              : usage.isNearlyFull
                              ? 'bg-amber-500'
                              : 'bg-[#0f4c81]'
                          }`}
                          style={{ width: `${usage.percentUsed}%` }}
                        />
                      </div>

                      <div className="flex justify-between text-xs text-slate-600">
                        <span>
                          Highest page: <strong>{usage.highestPage}</strong> / {book.totalPages}
                        </span>
                        <span>
                          Remaining: <strong>{usage.remainingPages}</strong> pages
                        </span>
                      </div>
                      {book.notes && <p className="text-xs text-slate-500">{book.notes}</p>}
                    </div>
                  );
                })}
              </div>

              {isAdmin && (
                <form
                  onSubmit={handleAddBook}
                  className="p-4 rounded-xl border border-dashed border-slate-300 bg-white space-y-3"
                >
                  <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-[#0f4c81]" /> Add New MB Book
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="MB No. (e.g. 11/26-27)"
                      value={bookNumber}
                      onChange={(e) => setBookNumber(e.target.value)}
                      className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      required
                      value={totalPages}
                      onChange={(e) => setTotalPages(Number(e.target.value))}
                      className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      placeholder="Total pages (200)"
                    />
                    <input
                      type="text"
                      placeholder="Notes (optional)"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-sm font-semibold hover:bg-[#0c3d68] cursor-pointer"
                  >
                    Add MB Book
                  </button>
                </form>
              )}
            </>
          ) : auditLogs.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No MB page number edits have been recorded yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {auditLogs.map((log) => {
                const book = mbBooks.find((b) => b.id === log.mbBookId);
                return (
                  <div
                    key={log.id}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-1"
                  >
                    <div className="flex justify-between font-semibold text-slate-800">
                      <span>
                        MB {book?.bookNumber || log.mbBookId}: Page{' '}
                        {formatPageRange(log.oldStartPage, log.oldEndPage)} →{' '}
                        {formatPageRange(log.newStartPage, log.newEndPage)}
                      </span>
                      <span className="text-slate-500">
                        {new Date(log.changedAt).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <p className="text-slate-600">
                      By {log.changedBy} — Reason: {log.reason}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
