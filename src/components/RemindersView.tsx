import React, { useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Unlink,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ReminderCategory } from '../types';
import {
  connectGoogleCalendar,
  disconnectGoogleCalendar,
  isGoogleCalendarConfigured,
} from '../services/googleCalendar';

const CATEGORY_LABELS: Record<ReminderCategory, string> = {
  field_visit: 'Field Visit',
  wamis_bill: 'WAMIS Bill',
  pending_payment: 'Pending Payment',
  head_office: 'Head Office Deadline',
  follow_up: 'Follow-up',
};

export const RemindersView: React.FC = () => {
  const {
    reminders,
    mbEntries,
    settings,
    isAdmin,
    gcalConnected,
    setGcalConnected,
    saveReminder,
    toggleReminderComplete,
    deleteReminder,
  } = useApp();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ReminderCategory>('field_visit');
  const [dueDate, setDueDate] = useState(
    new Date().toISOString().slice(0, 10) + 'T09:30'
  );
  const [gcalStatusMsg, setGcalStatusMsg] = useState<string | null>(null);

  const handleConnectGCal = async () => {
    setGcalStatusMsg(null);
    try {
      await connectGoogleCalendar();
      setGcalConnected(true);
      setGcalStatusMsg('Connected to your personal Google Calendar. Reminders will sync automatically.');
    } catch (err) {
      setGcalStatusMsg(err instanceof Error ? err.message : 'Google Calendar connection failed');
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await saveReminder({
      title: title.trim(),
      description: description.trim() || undefined,
      category,
      dueDate: dueDate.length === 16 ? `${dueDate}:00` : dueDate,
      isCompleted: false,
    });
    setTitle('');
    setDescription('');
  };

  // Auto-detected alerts for pending WAMIS & pending payments
  const autoAlerts = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - settings.paymentPendingDays);
    const cutoffStr = cutoff.toISOString().slice(0, 10);

    const wamis = mbEntries.filter((e) => e.billStatus === 'Not started');
    const unpaid = mbEntries.filter((e) => !e.paymentDate && e.entryDate <= cutoffStr);
    return { wamis, unpaid };
  }, [mbEntries, settings.paymentPendingDays]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Reminders &amp; Google Calendar
          </h1>
          <p className="text-xs text-slate-500">
            Field visits, WAMIS bills, overdue payments &amp; letter follow-ups
          </p>
        </div>

        <div className="flex items-center gap-2">
          {gcalConnected ? (
            <button
              type="button"
              onClick={() => {
                disconnectGoogleCalendar();
                setGcalConnected(false);
              }}
              className="px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Calendar className="w-4 h-4" />
              Google Calendar Connected
              <Unlink className="w-3.5 h-3.5 ml-1" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleConnectGCal}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-[#0f4c81]" />
              Connect Personal Google Calendar
            </button>
          )}
        </div>
      </div>

      {!isGoogleCalendarConfigured() && (
        <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-800">
          <strong>Google Calendar Setup:</strong> Add <code>VITE_GOOGLE_CLIENT_ID</code> to your{' '}
          <code>.env</code> file to enable one-click personal Google Calendar OAuth sync. In-app
          notifications and auto-alerts work immediately without it.
        </div>
      )}

      {gcalStatusMsg && (
        <div className="p-3 rounded-xl bg-slate-100 text-xs text-slate-700">{gcalStatusMsg}</div>
      )}

      {/* Auto-detected Alerts */}
      {(autoAlerts.wamis.length > 0 || autoAlerts.unpaid.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {autoAlerts.wamis.length > 0 && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-800">
                Bills Not Yet Entered on WAMIS ({autoAlerts.wamis.length})
              </h3>
              {autoAlerts.wamis.slice(0, 4).map((e) => (
                <p key={e.id} className="text-xs text-amber-900">
                  • {e.workOrderNo} — {e.beneficiaryName || e.workDetails}
                </p>
              ))}
            </div>
          )}

          {autoAlerts.unpaid.length > 0 && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 space-y-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-red-800">
                Payments Pending &gt;{settings.paymentPendingDays} Days ({autoAlerts.unpaid.length})
              </h3>
              {autoAlerts.unpaid.slice(0, 4).map((e) => (
                <p key={e.id} className="text-xs text-red-900">
                  • {e.workOrderNo} (Entry: {e.entryDate}) — {e.billStatus}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add New Reminder (Admin) */}
      {isAdmin && (
        <form
          onSubmit={handleAdd}
          className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3"
        >
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Bell className="w-4 h-4 text-[#0f4c81]" /> Add Reminder
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Reminder title..."
              className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ReminderCategory)}
              className="px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
            >
              {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <input
              type="datetime-local"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-2 justify-between items-center">
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional notes..."
              className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-[#0f4c81] hover:bg-[#0c3d68] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Save {gcalConnected ? '& Sync to Calendar' : 'Reminder'}
            </button>
          </div>
        </form>
      )}

      {/* Reminders List */}
      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
        {reminders.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No reminders scheduled.</p>
        ) : (
          reminders.map((rem) => (
            <div
              key={rem.id}
              className={`p-4 flex items-start justify-between gap-3 ${
                rem.isCompleted ? 'opacity-60 bg-slate-50/50' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  disabled={!isAdmin}
                  onClick={() => toggleReminderComplete(rem.id)}
                  className="mt-0.5 text-[#0f4c81] cursor-pointer disabled:cursor-default"
                >
                  {rem.isCompleted ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <Circle className="w-5 h-5" />
                  )}
                </button>
                <div>
                  <p
                    className={`text-sm font-semibold text-slate-900 ${
                      rem.isCompleted ? 'line-through' : ''
                    }`}
                  >
                    {rem.title}
                  </p>
                  {rem.description && (
                    <p className="text-xs text-slate-500 mt-0.5">{rem.description}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] text-slate-500">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 font-medium text-slate-700">
                      {CATEGORY_LABELS[rem.category]}
                    </span>
                    <span>Due: {new Date(rem.dueDate).toLocaleString('en-IN')}</span>
                    {rem.googleEventId && (
                      <span className="text-emerald-700 font-medium">• Synced to Google Calendar</span>
                    )}
                  </div>
                </div>
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => deleteReminder(rem.id)}
                  className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
