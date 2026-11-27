import { openDB, type IDBPDatabase } from 'idb';
import type {
  AppSettings,
  HeadOfficeWork,
  MBBook,
  MBEntry,
  MBPageAuditLog,
  OfflineSyncItem,
  ReminderItem,
  SavedLists,
} from '../types';
import {
  DEFAULT_SAVED_LISTS,
  DEFAULT_SETTINGS,
  SEED_HEAD_OFFICE_WORKS,
  SEED_MB_BOOKS,
  SEED_MB_ENTRIES,
  SEED_REMINDERS,
} from '../data/seedData';

const DB_NAME = 'officer-work-tracker-db';
const DB_VERSION = 1;

export interface LocalStoreSnapshot {
  mbBooks: MBBook[];
  mbEntries: MBEntry[];
  auditLogs: MBPageAuditLog[];
  headOfficeWorks: HeadOfficeWork[];
  reminders: ReminderItem[];
  savedLists: SavedLists;
  settings: AppSettings;
  syncQueue: OfflineSyncItem[];
}

async function getDb(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('kv')) {
        db.createObjectStore('kv');
      }
    },
  });
}

const SNAPSHOT_KEY = 'app_snapshot_v1';

export async function loadLocalSnapshot(): Promise<LocalStoreSnapshot> {
  try {
    const db = await getDb();
    const existing = (await db.get('kv', SNAPSHOT_KEY)) as LocalStoreSnapshot | undefined;
    if (existing) {
      return existing;
    }
    const seeded: LocalStoreSnapshot = {
      mbBooks: SEED_MB_BOOKS,
      mbEntries: SEED_MB_ENTRIES,
      auditLogs: [],
      headOfficeWorks: SEED_HEAD_OFFICE_WORKS,
      reminders: SEED_REMINDERS,
      savedLists: DEFAULT_SAVED_LISTS,
      settings: DEFAULT_SETTINGS,
      syncQueue: [],
    };
    await db.put('kv', seeded, SNAPSHOT_KEY);
    return seeded;
  } catch {
    return {
      mbBooks: SEED_MB_BOOKS,
      mbEntries: SEED_MB_ENTRIES,
      auditLogs: [],
      headOfficeWorks: SEED_HEAD_OFFICE_WORKS,
      reminders: SEED_REMINDERS,
      savedLists: DEFAULT_SAVED_LISTS,
      settings: DEFAULT_SETTINGS,
      syncQueue: [],
    };
  }
}

export async function saveLocalSnapshot(snapshot: LocalStoreSnapshot): Promise<void> {
  try {
    const db = await getDb();
    await db.put('kv', snapshot, SNAPSHOT_KEY);
  } catch (err) {
    console.warn('Failed to persist offline snapshot to IndexedDB:', err);
  }
}
