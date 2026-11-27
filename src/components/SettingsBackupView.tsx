import React, { useState } from 'react';
import {
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  Plus,
  Shield,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  downloadFullBackupJson,
  exportFullWorkbookToExcel,
  exportHeadOfficeToPDF,
  exportMBRegisterToPDF,
} from '../utils/exportUtils';
import type { LocalStoreSnapshot } from '../services/offlineDb';

export const SettingsBackupView: React.FC = () => {
  const {
    user,
    isAdmin,
    mbBooks,
    mbEntries,
    headOfficeWorks,
    reminders,
    savedLists,
    settings,
    updateSettings,
    addSavedListItem,
    getSnapshot,
    restoreSnapshot,
  } = useApp();

  const [newBlock, setNewBlock] = useState('');
  const [newScheme, setNewScheme] = useState('');
  const [newDept, setNewDept] = useState('');
  const [restoreMsg, setRestoreMsg] = useState<string | null>(null);

  const handleRestoreFile = async (file: File | null) => {
    if (!file || !isAdmin) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { data?: LocalStoreSnapshot };
      if (!parsed.data || !Array.isArray(parsed.data.mbBooks)) {
        throw new Error('Invalid backup JSON format.');
      }
      restoreSnapshot(parsed.data);
      setRestoreMsg('Backup restored successfully!');
    } catch (err) {
      setRestoreMsg(err instanceof Error ? err.message : 'Failed to restore backup');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          Exports, Backup &amp; Settings
        </h1>
        <p className="text-xs text-slate-500">
          One-click Excel/PDF exports, full backup, saved dropdowns &amp; viewer access
        </p>
      </div>

      {/* Exports & One-Click Backup */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
          <Database className="w-4 h-4 text-[#0f4c81]" />
          Exports &amp; Full Backup
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() =>
              exportFullWorkbookToExcel(mbEntries, mbBooks, headOfficeWorks, reminders)
            }
            className="p-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-left space-y-1 cursor-pointer"
          >
            <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
            <p className="text-sm font-semibold text-slate-900">Full Excel Export</p>
            <p className="text-xs text-slate-500">MB Register, Head Office &amp; Reminders</p>
          </button>

          <button
            type="button"
            onClick={() => exportMBRegisterToPDF(mbEntries, mbBooks)}
            className="p-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-left space-y-1 cursor-pointer"
          >
            <FileText className="w-5 h-5 text-red-600" />
            <p className="text-sm font-semibold text-slate-900">MB Register PDF</p>
            <p className="text-xs text-slate-500">Printable A4 landscape report</p>
          </button>

          <button
            type="button"
            onClick={() => exportHeadOfficeToPDF(headOfficeWorks)}
            className="p-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-left space-y-1 cursor-pointer"
          >
            <FileText className="w-5 h-5 text-blue-600" />
            <p className="text-sm font-semibold text-slate-900">Head Office PDF</p>
            <p className="text-xs text-slate-500">Letters, tasks &amp; status summary</p>
          </button>

          <button
            type="button"
            onClick={() => downloadFullBackupJson(getSnapshot())}
            className="p-3.5 rounded-xl bg-[#0f4c81] hover:bg-[#0c3d68] text-white text-left space-y-1 cursor-pointer"
          >
            <Download className="w-5 h-5" />
            <p className="text-sm font-semibold">One-Click Full Backup</p>
            <p className="text-xs text-blue-100">Download complete JSON snapshot</p>
          </button>
        </div>

        {isAdmin && (
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
              <Upload className="w-4 h-4 text-[#0f4c81]" />
              Restore from JSON Backup
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => handleRestoreFile(e.target.files?.[0] || null)}
              />
            </label>
            {restoreMsg && <span className="text-xs text-emerald-700 font-medium">{restoreMsg}</span>}
          </div>
        )}
      </div>

      {/* Alert & Reminder Thresholds */}
      {isAdmin && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-bold text-slate-900 text-sm">Reminder &amp; MB Alert Settings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Payment Pending Alert (Days)
              </label>
              <input
                type="number"
                min={1}
                max={365}
                value={settings.paymentPendingDays}
                onChange={(e) => updateSettings({ paymentPendingDays: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                MB Book Low Pages Warning
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={settings.mbLowPagesThreshold}
                onChange={(e) => updateSettings({ mbLowPagesThreshold: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Daily Morning Summary Time
              </label>
              <input
                type="time"
                value={settings.morningSummaryTime}
                onChange={(e) => updateSettings({ morningSummaryTime: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* Saved Dropdown Lists */}
      {isAdmin && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-bold text-slate-900 text-sm">
            Saved Dropdown Lists (Minimal Typing)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700">
                Blocks ({savedLists.blocks.length})
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newBlock}
                  onChange={(e) => setNewBlock(e.target.value)}
                  placeholder="Add block..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    addSavedListItem('block', newBlock);
                    setNewBlock('');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0f4c81] text-white text-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[11px] text-slate-500">{savedLists.blocks.join(', ')}</p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700">
                Schemes ({savedLists.schemes.length})
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newScheme}
                  onChange={(e) => setNewScheme(e.target.value)}
                  placeholder="Add scheme..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    addSavedListItem('scheme', newScheme);
                    setNewScheme('');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0f4c81] text-white text-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[11px] text-slate-500 line-clamp-3">
                {savedLists.schemes.join(' • ')}
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700">
                Departments ({savedLists.departments.length})
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newDept}
                  onChange={(e) => setNewDept(e.target.value)}
                  placeholder="Add department..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    addSavedListItem('department', newDept);
                    setNewDept('');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0f4c81] text-white text-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[11px] text-slate-500 line-clamp-3">
                {savedLists.departments.join(' • ')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Role & Viewer Access Info */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
        <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#0f4c81]" />
          Role &amp; Viewer Access
        </h2>
        <p className="text-xs text-slate-600">
          Signed in as <strong>{user?.email}</strong> with role{' '}
          <span className="uppercase font-bold text-[#0f4c81]">{user?.role}</span>.
        </p>
        <p className="text-xs text-slate-500">
          When connected to Supabase (see <code>supabase/schema.sql</code>), the first registered
          user is automatically assigned <strong>Admin</strong>, and any invited colleague or
          senior officer signing up later defaults to <strong>Viewer</strong> (strictly read-only
          via PostgreSQL Row-Level Security).
        </p>
      </div>
    </div>
  );
};
