import React from 'react';
import type { BillStatus, HeadOfficeStatus, MBBookStatus, TaskPriority } from '../types';

const BILL_COLORS: Record<BillStatus, string> = {
  'Not started': 'bg-slate-100 text-slate-700 border-slate-300',
  'Entered on WAMIS': 'bg-amber-50 text-amber-800 border-amber-300',
  Submitted: 'bg-blue-50 text-blue-800 border-blue-300',
  Approved: 'bg-emerald-50 text-emerald-800 border-emerald-300',
};

const HO_COLORS: Record<HeadOfficeStatus, string> = {
  Pending: 'bg-slate-100 text-slate-700 border-slate-300',
  'In progress': 'bg-blue-50 text-blue-800 border-blue-300',
  Sent: 'bg-indigo-50 text-indigo-800 border-indigo-300',
  'Awaiting reply': 'bg-amber-50 text-amber-800 border-amber-300',
  Closed: 'bg-emerald-50 text-emerald-800 border-emerald-300',
};

const PRIORITY_COLORS: Record<TaskPriority, string> = {
  Low: 'bg-slate-100 text-slate-600 border-slate-200',
  Medium: 'bg-sky-50 text-sky-700 border-sky-200',
  High: 'bg-orange-50 text-orange-700 border-orange-200',
  Urgent: 'bg-red-50 text-red-700 border-red-200',
};

const BOOK_COLORS: Record<MBBookStatus, string> = {
  archived: 'bg-slate-100 text-slate-600 border-slate-300',
  active: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  upcoming: 'bg-blue-50 text-blue-700 border-blue-200',
};

export const BillStatusBadge: React.FC<{ status: BillStatus }> = ({ status }) => (
  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${BILL_COLORS[status]}`}>
    {status}
  </span>
);

export const HOStatusBadge: React.FC<{ status: HeadOfficeStatus }> = ({ status }) => (
  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${HO_COLORS[status]}`}>
    {status}
  </span>
);

export const PriorityBadge: React.FC<{ priority: TaskPriority }> = ({ priority }) => (
  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${PRIORITY_COLORS[priority]}`}>
    {priority}
  </span>
);

export const MBBookBadge: React.FC<{ status: MBBookStatus }> = ({ status }) => (
  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium capitalize border ${BOOK_COLORS[status]}`}>
    {status}
  </span>
);
