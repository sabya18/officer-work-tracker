import React, { useState } from 'react';
import { Bell, Save, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type {
  AttachmentItem,
  HeadOfficeStatus,
  HeadOfficeTaskType,
  HeadOfficeWork,
  TaskPriority,
} from '../types';
import { AttachmentUploader } from './AttachmentUploader';

interface HeadOfficeModalProps {
  initialWork?: HeadOfficeWork | null;
  onClose: () => void;
}

const TASK_TYPES: HeadOfficeTaskType[] = [
  'Letter to line department',
  'Report preparation',
  'Report verification',
  'Meeting',
  'Other',
];

const PRIORITIES: TaskPriority[] = ['Low', 'Medium', 'High', 'Urgent'];
const STATUSES: HeadOfficeStatus[] = [
  'Pending',
  'In progress',
  'Sent',
  'Awaiting reply',
  'Closed',
];

export const HeadOfficeModal: React.FC<HeadOfficeModalProps> = ({ initialWork, onClose }) => {
  const { savedLists, isAdmin, saveHeadOfficeWork, saveReminder } = useApp();

  const [taskType, setTaskType] = useState<HeadOfficeTaskType>(
    initialWork?.taskType || 'Letter to line department'
  );
  const [title, setTitle] = useState(initialWork?.title || '');
  const [description, setDescription] = useState(initialWork?.description || '');
  const [department, setDepartment] = useState(
    initialWork?.department || savedLists.departments[0] || ''
  );
  const [priority, setPriority] = useState<TaskPriority>(initialWork?.priority || 'Medium');
  const [assignedDate, setAssignedDate] = useState(
    initialWork?.assignedDate || new Date().toISOString().slice(0, 10)
  );
  const [dueDate, setDueDate] = useState(initialWork?.dueDate || '');
  const [status, setStatus] = useState<HeadOfficeStatus>(initialWork?.status || 'Pending');
  const [remarks, setRemarks] = useState(initialWork?.remarks || '');

  const [letterNo, setLetterNo] = useState(initialWork?.letterNo || '');
  const [letterDate, setLetterDate] = useState(initialWork?.letterDate || '');
  const [letterBrief, setLetterBrief] = useState(initialWork?.letterBrief || '');
  const [followUpDays, setFollowUpDays] = useState<string>(
    initialWork?.followUpDays ? String(initialWork.followUpDays) : ''
  );
  const [attachments, setAttachments] = useState<AttachmentItem[]>(
    initialWork?.attachments || []
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;

    const daysNum = followUpDays ? Number(followUpDays) : undefined;
    let followUpDate: string | undefined = initialWork?.followUpDate;
    if (daysNum && daysNum > 0) {
      const base = letterDate ? new Date(letterDate) : new Date();
      base.setDate(base.getDate() + daysNum);
      followUpDate = base.toISOString().slice(0, 10);
    }

    const savedId = saveHeadOfficeWork({
      id: initialWork?.id,
      taskType,
      title: title.trim(),
      description: description.trim() || undefined,
      department: department.trim() || undefined,
      priority,
      assignedDate,
      dueDate: dueDate || undefined,
      status,
      remarks: remarks.trim() || undefined,
      letterNo: letterNo.trim() || undefined,
      letterDate: letterDate || undefined,
      letterBrief: letterBrief.trim() || undefined,
      followUpDays: daysNum,
      followUpDate,
      attachments,
    });

    if (daysNum && daysNum > 0 && followUpDate && status !== 'Closed') {
      await saveReminder({
        title: `Follow-up (${daysNum}d): ${title.trim()}`,
        description: `${department || 'Department'} — Letter ${letterNo || 'N/A'}`,
        category: 'follow_up',
        dueDate: `${followUpDate}T10:00:00`,
        linkedEntityType: 'head_office',
        linkedEntityId: savedId,
        isCompleted: false,
      });
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center sm:p-4">
      <div className="bg-white w-full sm:max-w-2xl rounded-t-2xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-slate-900">
              {initialWork ? 'Edit Head Office Task / Letter' : 'New Head Office Task / Letter'}
            </h2>
            <p className="text-xs text-slate-500">
              Letters, reports, verifications, meetings &amp; follow-up reminders
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Task Type</label>
              <select
                disabled={!isAdmin}
                value={taskType}
                onChange={(e) => setTaskType(e.target.value as HeadOfficeTaskType)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
              >
                {TASK_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Department / Addressed To
              </label>
              <input
                list="dept-options"
                disabled={!isAdmin}
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Select or type department"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <datalist id="dept-options">
                {savedLists.departments.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Title *</label>
            <input
              type="text"
              required
              disabled={!isAdmin}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Submit Q3 Piezometer Hydrograph Data"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea
              rows={2}
              disabled={!isAdmin}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Action points, reference details..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
              <select
                disabled={!isAdmin}
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select
                disabled={!isAdmin}
                value={status}
                onChange={(e) => setStatus(e.target.value as HeadOfficeStatus)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Assigned Date
              </label>
              <input
                type="date"
                disabled={!isAdmin}
                value={assignedDate}
                onChange={(e) => setAssignedDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
              <input
                type="date"
                disabled={!isAdmin}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          {/* Letter Record & Follow-Up */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <p className="text-xs font-semibold text-slate-700">Letter Record &amp; Follow-up</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                disabled={!isAdmin}
                value={letterNo}
                onChange={(e) => setLetterNo(e.target.value)}
                placeholder="Letter No. (e.g. DGWD/2026/...)"
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              />
              <input
                type="date"
                disabled={!isAdmin}
                value={letterDate}
                onChange={(e) => setLetterDate(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
              />
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-600 shrink-0" />
                <input
                  type="number"
                  min={1}
                  max={90}
                  disabled={!isAdmin}
                  value={followUpDays}
                  onChange={(e) => setFollowUpDays(e.target.value)}
                  placeholder="Remind in X days (e.g. 7)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                />
              </div>
            </div>
            <input
              type="text"
              disabled={!isAdmin}
              value={letterBrief}
              onChange={(e) => setLetterBrief(e.target.value)}
              placeholder="Short letter brief / subject"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Remarks</label>
            <input
              type="text"
              disabled={!isAdmin}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Latest status note..."
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <AttachmentUploader
            attachments={attachments}
            onChange={setAttachments}
            readOnly={!isAdmin}
            label="Letter Scans / PDFs / Supporting Images"
          />

          <div className="pt-2 flex justify-end gap-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            {isAdmin && (
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#0f4c81] hover:bg-[#0c3d68] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Save Task
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
