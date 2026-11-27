export type UserRole = 'admin' | 'viewer';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
}

export type MBBookStatus = 'archived' | 'active' | 'upcoming';

export interface MBBook {
  id: string;
  bookNumber: string;
  totalPages: number;
  status: MBBookStatus;
  notes?: string;
  createdAt: string;
}

export type BillType = 'field_measurement' | 'monitoring' | 'street_play_workshop';
export type BillStatus = 'Not started' | 'Entered on WAMIS' | 'Submitted' | 'Approved';

export interface AttachmentItem {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl?: string; // Compressed base64 or local object URL for offline/demo
  storagePath?: string; // Supabase storage path when synced
  createdAt: string;
}

export interface MBEntry {
  id: string;
  mbBookId: string;
  startPage: number;
  endPage: number;
  entryDate: string; // YYYY-MM-DD
  billType: BillType;
  workOrderNo: string;
  workOrderDate?: string;
  workDetails: string;
  block?: string;
  village?: string;
  scheme?: string;
  beneficiaryName?: string;
  visitDate?: string;
  measurements?: string;
  monitoringPeriod?: string;
  eventType?: string;
  eventDate?: string;
  amount?: number;
  billStatus: BillStatus;
  paymentDate?: string;
  letterNo?: string;
  letterDate?: string;
  letterBrief?: string;
  attachments: AttachmentItem[];
  createdAt: string;
  updatedAt: string;
}

export interface MBPageAuditLog {
  id: string;
  mbEntryId: string;
  mbBookId: string;
  oldStartPage: number;
  oldEndPage: number;
  newStartPage: number;
  newEndPage: number;
  reason?: string;
  changedBy: string;
  changedAt: string;
}

export type HeadOfficeTaskType =
  | 'Letter to line department'
  | 'Report preparation'
  | 'Report verification'
  | 'Meeting'
  | 'Other';

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type HeadOfficeStatus = 'Pending' | 'In progress' | 'Sent' | 'Awaiting reply' | 'Closed';

export interface HeadOfficeWork {
  id: string;
  taskType: HeadOfficeTaskType;
  title: string;
  description?: string;
  department?: string;
  priority: TaskPriority;
  assignedDate: string;
  dueDate?: string;
  status: HeadOfficeStatus;
  remarks?: string;
  letterNo?: string;
  letterDate?: string;
  letterBrief?: string;
  followUpDays?: number;
  followUpDate?: string;
  attachments: AttachmentItem[];
  createdAt: string;
  updatedAt: string;
}

export type ReminderCategory =
  | 'field_visit'
  | 'wamis_bill'
  | 'pending_payment'
  | 'head_office'
  | 'follow_up';

export interface ReminderItem {
  id: string;
  title: string;
  description?: string;
  category: ReminderCategory;
  dueDate: string; // ISO string or YYYY-MM-DDTHH:mm
  linkedEntityType?: 'mb_entry' | 'head_office';
  linkedEntityId?: string;
  googleEventId?: string;
  isCompleted: boolean;
  createdAt: string;
}

export interface SavedLists {
  blocks: string[];
  villages: Record<string, string[]>; // keyed by block name
  schemes: string[];
  departments: string[];
}

export interface AppSettings {
  paymentPendingDays: number;
  mbLowPagesThreshold: number;
  morningSummaryTime: string;
}

export interface OfflineSyncItem {
  id: string;
  entity: 'mb_entries' | 'head_office_works' | 'reminders' | 'mb_books';
  action: 'upsert' | 'delete';
  payload: unknown;
  queuedAt: string;
}
