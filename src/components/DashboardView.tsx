import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  IndianRupee,
  Plus,
  Sun,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { BillType } from '../types';
import { formatPageRange, getBookUsage } from '../utils/mbLogic';
import { BillStatusBadge, HOStatusBadge } from './StatusBadge';
import { MBEntryModal } from './MBEntryModal';
import { HeadOfficeModal } from './HeadOfficeModal';

interface DashboardViewProps {
  onNavigate: (tab: 'dashboard' | 'kendrapara' | 'headoffice' | 'reminders' | 'settings') => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const {
    user,
    isAdmin,
    mbBooks,
    mbEntries,
    headOfficeWorks,
    reminders,
    settings,
  } = useApp();

  const [quickBillType, setQuickBillType] = useState<BillType | null>(null);
  const [showQuickHO, setShowQuickHO] = useState(false);

  const today = new Date().toISOString().slice(0, 10);

  const stats = useMemo(() => {
    const todaysReminders = reminders.filter(
      (r) => !r.isCompleted && r.dueDate.slice(0, 10) === today
    );
    const todaysHO = headOfficeWorks.filter(
      (w) => w.status !== 'Closed' && w.dueDate === today
    );

    const overdueReminders = reminders.filter(
      (r) => !r.isCompleted && r.dueDate.slice(0, 10) < today
    );
    const overdueHO = headOfficeWorks.filter(
      (w) => w.status !== 'Closed' && w.dueDate && w.dueDate < today
    );

    const pendingWamis = mbEntries.filter(
      (e) => e.billStatus === 'Not started' || e.billStatus === 'Entered on WAMIS'
    );

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - settings.paymentPendingDays);
    const cutoffStr = cutoff.toISOString().slice(0, 10);

    const pendingPayments = mbEntries.filter(
      (e) => !e.paymentDate && e.entryDate <= cutoffStr
    );

    return {
      todaysDutiesCount: todaysReminders.length + todaysHO.length,
      overdueCount: overdueReminders.length + overdueHO.length,
      pendingWamisCount: pendingWamis.length,
      pendingPaymentsCount: pendingPayments.length,
      todaysReminders,
      todaysHO,
      overdueHO,
      pendingPayments,
    };
  }, [reminders, headOfficeWorks, mbEntries, today, settings.paymentPendingDays]);

  const activeBook = mbBooks.find((b) => b.status === 'active') || mbBooks[0];
  const activeUsage = activeBook
    ? getBookUsage(activeBook, mbEntries, settings.mbLowPagesThreshold)
    : null;

  const bookMap = useMemo(() => new Map(mbBooks.map((b) => [b.id, b.bookNumber])), [mbBooks]);

  const recentEntries = useMemo(
    () =>
      [...mbEntries]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5),
    [mbEntries]
  );

  return (
    <div className="space-y-5">
      {/* Daily Morning Summary Banner */}
      <div className="bg-gradient-to-r from-[#0f4c81] to-[#1a65a6] text-white rounded-2xl p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-100">
              <Sun className="w-4 h-4 text-amber-300" />
              Daily Morning Summary • {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
            </div>
            <h1 className="text-lg sm:text-xl font-bold">
              Welcome, {user?.fullName}
            </h1>
            <p className="text-xs sm:text-sm text-blue-100">
              Today&apos;s duties: <strong>{stats.todaysDutiesCount}</strong> | Overdue:{' '}
              <strong>{stats.overdueCount}</strong> | Payments pending &gt;{settings.paymentPendingDays}d:{' '}
              <strong>{stats.pendingPaymentsCount}</strong>
            </p>
          </div>

          {!isAdmin && (
            <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
              Viewer Mode (Read-Only)
            </span>
          )}
        </div>

        {/* Quick-Add Buttons (Admin only) */}
        {isAdmin && (
          <div className="mt-4 pt-4 border-t border-white/15 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setQuickBillType('field_measurement')}
              className="px-3.5 py-2 rounded-xl bg-white text-[#0f4c81] hover:bg-blue-50 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Field Measurement
            </button>
            <button
              type="button"
              onClick={() => setQuickBillType('monitoring')}
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Monitoring / Workshop Bill
            </button>
            <button
              type="button"
              onClick={() => setShowQuickHO(true)}
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Head Office Task
            </button>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('reminders')}
          className="text-left p-4 rounded-2xl bg-white border border-slate-200 hover:border-slate-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Today&apos;s Duties</span>
            <CalendarClock className="w-4 h-4 text-[#0f4c81]" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats.todaysDutiesCount}</p>
          <p className="text-[11px] text-slate-500 mt-1">Tasks &amp; visits due today</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('headoffice')}
          className="text-left p-4 rounded-2xl bg-white border border-slate-200 hover:border-slate-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Overdue Items</span>
            <AlertCircle className="w-4 h-4 text-red-500" />
          </div>
          <p className={`text-2xl font-bold ${stats.overdueCount > 0 ? 'text-red-600' : 'text-slate-900'}`}>
            {stats.overdueCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Past due date</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('kendrapara')}
          className="text-left p-4 rounded-2xl bg-white border border-slate-200 hover:border-slate-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Pending WAMIS</span>
            <ClipboardList className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats.pendingWamisCount}</p>
          <p className="text-[11px] text-slate-500 mt-1">Not started / on WAMIS</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('kendrapara')}
          className="text-left p-4 rounded-2xl bg-white border border-slate-200 hover:border-slate-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Pending Payments</span>
            <IndianRupee className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats.pendingPaymentsCount}</p>
          <p className="text-[11px] text-slate-500 mt-1">
            Unpaid &gt;{settings.paymentPendingDays} days
          </p>
        </button>
      </div>

      {/* MB Book Usage + Recent Entries & Head Office Due */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Active MB Book Usage */}
        {activeBook && activeUsage && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#0f4c81]" />
                Active MB Book: {activeBook.bookNumber}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('kendrapara')}
                className="text-xs font-semibold text-[#0f4c81] hover:underline cursor-pointer"
              >
                Open Register
              </button>
            </div>

            <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  activeUsage.isNearlyFull ? 'bg-amber-500' : 'bg-[#0f4c81]'
                }`}
                style={{ width: `${activeUsage.percentUsed}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 text-center pt-1">
              <div className="p-2 rounded-xl bg-slate-50">
                <p className="text-xs text-slate-500">Used</p>
                <p className="font-bold text-slate-900">{activeUsage.highestPage}p</p>
              </div>
              <div className="p-2 rounded-xl bg-slate-50">
                <p className="text-xs text-slate-500">Remaining</p>
                <p className="font-bold text-slate-900">{activeUsage.remainingPages}p</p>
              </div>
              <div className="p-2 rounded-xl bg-blue-50">
                <p className="text-xs text-[#0f4c81]">Next Free</p>
                <p className="font-bold text-[#0f4c81]">p.{activeUsage.nextFreePage}</p>
              </div>
            </div>

            {activeUsage.isNearlyFull && (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Only {activeUsage.remainingPages} pages remaining!</span>
              </div>
            )}
          </div>
        )}

        {/* Recent MB Register Entries */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-sm">Recent MB Entries</h2>
            <button
              type="button"
              onClick={() => onNavigate('kendrapara')}
              className="text-xs font-semibold text-[#0f4c81] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {recentEntries.map((e) => (
              <div key={e.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    MB {bookMap.get(e.mbBookId)} • p.{formatPageRange(e.startPage, e.endPage)} —{' '}
                    {e.workOrderNo}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {e.beneficiaryName || e.eventType || e.monitoringPeriod || e.workDetails}
                  </p>
                </div>
                <BillStatusBadge status={e.billStatus} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Overdue / Due Today Head Office Items */}
      {(stats.overdueHO.length > 0 || stats.todaysHO.length > 0) && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
          <h2 className="font-bold text-slate-900 text-sm">
            Head Office Attention Needed
          </h2>
          <div className="divide-y divide-slate-100">
            {[...stats.overdueHO, ...stats.todaysHO].map((w) => (
              <div key={w.id} className="py-2 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{w.title}</p>
                  <p className="text-xs text-slate-500">
                    {w.department} • Due: {w.dueDate}
                  </p>
                </div>
                <HOStatusBadge status={w.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      {stats.overdueCount === 0 && stats.todaysDutiesCount === 0 && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>All caught up for today! No overdue tasks or reminders.</span>
        </div>
      )}

      {quickBillType && (
        <MBEntryModal
          defaultBillType={quickBillType}
          onClose={() => setQuickBillType(null)}
        />
      )}

      {showQuickHO && <HeadOfficeModal onClose={() => setShowQuickHO(false)} />}
    </div>
  );
};
