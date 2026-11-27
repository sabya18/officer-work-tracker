import React, { useMemo, useState } from 'react';
import { Bell, Calendar, Edit3, FileText, Paperclip, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { HeadOfficeWork } from '../types';
import { exportHeadOfficeToPDF } from '../utils/exportUtils';
import { HOStatusBadge, PriorityBadge } from './StatusBadge';
import { HeadOfficeModal } from './HeadOfficeModal';

export const HeadOfficeView: React.FC = () => {
  const { headOfficeWorks, isAdmin, deleteHeadOfficeWork } = useApp();
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingWork, setEditingWork] = useState<HeadOfficeWork | null>(null);

  const filtered = useMemo(() => {
    return headOfficeWorks.filter((w) => {
      if (filterStatus !== 'all' && w.status !== filterStatus) return false;
      if (filterType !== 'all' && w.taskType !== filterType) return false;
      return true;
    });
  }, [headOfficeWorks, filterStatus, filterType]);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Head Office Works &amp; Letters</h1>
          <p className="text-xs text-slate-500">
            Track correspondence, reports, verifications, meetings &amp; follow-ups
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => exportHeadOfficeToPDF(filtered)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-red-600" />
            Export PDF
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setEditingWork(null);
                setShowModal(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-[#0f4c81] hover:bg-[#0c3d68] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              New Task / Letter
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 flex flex-wrap gap-3">
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
        >
          <option value="all">All Task Types</option>
          <option value="Letter to line department">Letter to line department</option>
          <option value="Report preparation">Report preparation</option>
          <option value="Report verification">Report verification</option>
          <option value="Meeting">Meeting</option>
          <option value="Other">Other</option>
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="In progress">In progress</option>
          <option value="Sent">Sent</option>
          <option value="Awaiting reply">Awaiting reply</option>
          <option value="Closed">Closed</option>
        </select>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filtered.length === 0 ? (
          <div className="col-span-full bg-white p-10 rounded-2xl border border-slate-200 text-center text-sm text-slate-500">
            No head office tasks match the selected filters.
          </div>
        ) : (
          filtered.map((work) => {
            const isOverdue =
              work.dueDate && work.dueDate < today && work.status !== 'Closed';
            return (
              <div
                key={work.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-3 hover:border-slate-300 transition"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0f4c81]">
                      {work.taskType}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <PriorityBadge priority={work.priority} />
                      <HOStatusBadge status={work.status} />
                    </div>
                  </div>

                  <h3 className="font-bold text-slate-900 text-base leading-snug">
                    {work.title}
                  </h3>

                  {work.department && (
                    <p className="text-xs font-medium text-slate-600">To: {work.department}</p>
                  )}

                  {work.description && (
                    <p className="text-xs text-slate-500 line-clamp-2">{work.description}</p>
                  )}

                  {work.letterNo && (
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                      <strong>Letter:</strong> {work.letterNo}
                      {work.letterDate ? ` (${work.letterDate})` : ''}
                      {work.letterBrief ? ` — ${work.letterBrief}` : ''}
                    </div>
                  )}

                  {work.remarks && (
                    <p className="text-xs text-slate-600 italic">Remarks: {work.remarks}</p>
                  )}
                </div>

                <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex flex-wrap items-center gap-3">
                    {work.dueDate && (
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          isOverdue ? 'text-red-600 font-semibold' : ''
                        }`}
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        Due: {work.dueDate} {isOverdue ? '(Overdue)' : ''}
                      </span>
                    )}
                    {work.followUpDate && (
                      <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                        <Bell className="w-3.5 h-3.5" />
                        Follow-up: {work.followUpDate}
                      </span>
                    )}
                    {work.attachments.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                        <Paperclip className="w-3.5 h-3.5" />
                        {work.attachments.length} file(s)
                      </span>
                    )}
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingWork(work);
                          setShowModal(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Delete "${work.title}"?`)) {
                            deleteHeadOfficeWork(work.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {showModal && (
        <HeadOfficeModal
          initialWork={editingWork}
          onClose={() => {
            setShowModal(false);
            setEditingWork(null);
          }}
        />
      )}
    </div>
  );
};
