import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppSettings,
  HeadOfficeWork,
  MBBook,
  MBEntry,
  MBPageAuditLog,
  OfflineSyncItem,
  ReminderItem,
  SavedLists,
  UserProfile,
  UserRole,
} from '../types';
import {
  DEFAULT_SAVED_LISTS,
  DEFAULT_SETTINGS,
  SEED_HEAD_OFFICE_WORKS,
  SEED_MB_BOOKS,
  SEED_MB_ENTRIES,
  SEED_REMINDERS,
} from '../data/seedData';
import { loadLocalSnapshot, saveLocalSnapshot, type LocalStoreSnapshot } from '../services/offlineDb';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';
import {
  deleteGoogleCalendarEvent,
  getStoredGoogleToken,
  syncReminderToGoogleCalendar,
} from '../services/googleCalendar';

interface AppContextValue {
  user: UserProfile | null;
  authLoading: boolean;
  isAdmin: boolean;
  isOnline: boolean;
  pendingSyncCount: number;
  gcalConnected: boolean;
  setGcalConnected: (val: boolean) => void;

  // Auth actions
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, fullName: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInDemo: (role: UserRole) => void;
  signOut: () => Promise<void>;

  // Data
  mbBooks: MBBook[];
  mbEntries: MBEntry[];
  auditLogs: MBPageAuditLog[];
  headOfficeWorks: HeadOfficeWork[];
  reminders: ReminderItem[];
  savedLists: SavedLists;
  settings: AppSettings;

  // Mutations
  addMBBook: (book: Omit<MBBook, 'id' | 'createdAt'>) => void;
  updateMBBookStatus: (bookId: string, status: MBBook['status']) => void;
  saveMBEntry: (entry: Omit<MBEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => string;
  bulkImportMBEntries: (entries: Array<Omit<MBEntry, 'id' | 'createdAt' | 'updatedAt'>>) => number;
  deleteMBEntry: (entryId: string) => void;
  editMBEntryPages: (
    entryId: string,
    newStartPage: number,
    newEndPage: number,
    reason: string
  ) => void;

  saveHeadOfficeWork: (
    work: Omit<HeadOfficeWork, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => string;
  deleteHeadOfficeWork: (workId: string) => void;

  saveReminder: (rem: Omit<ReminderItem, 'id' | 'createdAt'> & { id?: string }) => Promise<void>;
  toggleReminderComplete: (remId: string) => void;
  deleteReminder: (remId: string) => Promise<void>;

  addSavedListItem: (
    category: 'block' | 'village' | 'scheme' | 'department',
    value: string,
    parentBlock?: string
  ) => void;
  updateSettings: (next: Partial<AppSettings>) => void;
  restoreSnapshot: (snapshot: LocalStoreSnapshot) => void;
  getSnapshot: () => LocalStoreSnapshot;
  flushSyncQueue: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const DEMO_USER_STORAGE = 'owt_demo_user';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [gcalConnected, setGcalConnected] = useState(Boolean(getStoredGoogleToken()));

  const [mbBooks, setMbBooks] = useState<MBBook[]>(SEED_MB_BOOKS);
  const [mbEntries, setMbEntries] = useState<MBEntry[]>(SEED_MB_ENTRIES);
  const [auditLogs, setAuditLogs] = useState<MBPageAuditLog[]>([]);
  const [headOfficeWorks, setHeadOfficeWorks] = useState<HeadOfficeWork[]>(SEED_HEAD_OFFICE_WORKS);
  const [reminders, setReminders] = useState<ReminderItem[]>(SEED_REMINDERS);
  const [savedLists, setSavedLists] = useState<SavedLists>(DEFAULT_SAVED_LISTS);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [syncQueue, setSyncQueue] = useState<OfflineSyncItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from IndexedDB on mount
  useEffect(() => {
    loadLocalSnapshot().then((snap) => {
      setMbBooks(snap.mbBooks);
      setMbEntries(snap.mbEntries);
      setAuditLogs(snap.auditLogs);
      setHeadOfficeWorks(snap.headOfficeWorks);
      setReminders(snap.reminders);
      setSavedLists(snap.savedLists);
      setSettings(snap.settings);
      setSyncQueue(snap.syncQueue || []);
      setHydrated(true);
    });
  }, []);

  // Persist to IndexedDB whenever data changes
  useEffect(() => {
    if (!hydrated) return;
    saveLocalSnapshot({
      mbBooks,
      mbEntries,
      auditLogs,
      headOfficeWorks,
      reminders,
      savedLists,
      settings,
      syncQueue,
    });
  }, [hydrated, mbBooks, mbEntries, auditLogs, headOfficeWorks, reminders, savedLists, settings, syncQueue]);

  // Auth initialization
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      const savedDemo = localStorage.getItem(DEMO_USER_STORAGE);
      if (savedDemo) {
        try {
          setUser(JSON.parse(savedDemo) as UserProfile);
        } catch {
          localStorage.removeItem(DEMO_USER_STORAGE);
        }
      }
      setAuthLoading(false);
      return;
    }

    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session?.user) {
        const u = data.session.user;
        const { data: profile } = await supabase!
          .from('profiles')
          .select('role, full_name')
          .eq('id', u.id)
          .maybeSingle();
        setUser({
          id: u.id,
          email: u.email || '',
          fullName: profile?.full_name || u.email?.split('@')[0] || 'Officer',
          role: (profile?.role as UserRole) || 'viewer',
        });
      }
      setAuthLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        const u = session.user;
        const { data: profile } = await supabase!
          .from('profiles')
          .select('role, full_name')
          .eq('id', u.id)
          .maybeSingle();
        setUser({
          id: u.id,
          email: u.email || '',
          fullName: profile?.full_name || u.email?.split('@')[0] || 'Officer',
          role: (profile?.role as UserRole) || 'viewer',
        });
      } else {
        setUser(null);
      }
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const flushSyncQueue = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase || !navigator.onLine || syncQueue.length === 0) {
      return;
    }
    const remaining: OfflineSyncItem[] = [];
    for (const item of syncQueue) {
      try {
        if (item.action === 'delete') {
          const { id } = item.payload as { id: string };
          await supabase.from(item.entity).delete().eq('id', id);
        } else {
          await supabase.from(item.entity).upsert(item.payload as Record<string, unknown>);
        }
      } catch {
        remaining.push(item);
      }
    }
    setSyncQueue(remaining);
  }, [syncQueue]);

  // Online/offline listeners & auto-sync
  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      flushSyncQueue();
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [flushSyncQueue]);

  const queueSync = useCallback(
    (entity: OfflineSyncItem['entity'], action: OfflineSyncItem['action'], payload: unknown) => {
      if (!isSupabaseConfigured || !supabase) return;
      if (navigator.onLine) {
        if (action === 'delete') {
          const { id } = payload as { id: string };
          supabase.from(entity).delete().eq('id', id).then(({ error }) => {
            if (error) {
              setSyncQueue((prev) => [
                ...prev,
                { id: `sq-${Date.now()}`, entity, action, payload, queuedAt: new Date().toISOString() },
              ]);
            }
          });
        } else {
          supabase
            .from(entity)
            .upsert(payload as Record<string, unknown>)
            .then(({ error }) => {
              if (error) {
                setSyncQueue((prev) => [
                  ...prev,
                  { id: `sq-${Date.now()}`, entity, action, payload, queuedAt: new Date().toISOString() },
                ]);
              }
            });
        }
      } else {
        setSyncQueue((prev) => [
          ...prev,
          { id: `sq-${Date.now()}`, entity, action, payload, queuedAt: new Date().toISOString() },
        ]);
      }
    },
    []
  );

  const isAdmin = user?.role === 'admin';

  const signInWithEmail = async (email: string, password: string) => {
    if (!supabase) throw new Error('Supabase is not configured');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const signUpWithEmail = async (email: string, password: string, fullName: string) => {
    if (!supabase) throw new Error('Supabase is not configured');
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    if (error) throw error;
  };

  const signInWithGoogle = async () => {
    if (!supabase) throw new Error('Supabase is not configured');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) throw error;
  };

  const signInDemo = (role: UserRole) => {
    const demoUser: UserProfile =
      role === 'admin'
        ? {
            id: 'demo-admin',
            email: 'officer.kendrapara@dgwd.odisha.gov.in',
            fullName: 'Asst. Hydrogeologist (Admin)',
            role: 'admin',
          }
        : {
            id: 'demo-viewer',
            email: 'viewer.office@dgwd.odisha.gov.in',
            fullName: 'Office Viewer (Read-Only)',
            role: 'viewer',
          };
    localStorage.setItem(DEMO_USER_STORAGE, JSON.stringify(demoUser));
    setUser(demoUser);
  };

  const signOut = async () => {
    localStorage.removeItem(DEMO_USER_STORAGE);
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
  };

  const addMBBook = (book: Omit<MBBook, 'id' | 'createdAt'>) => {
    if (!isAdmin) return;
    const newBook: MBBook = {
      ...book,
      id: `mb-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setMbBooks((prev) => [...prev, newBook]);
  };

  const updateMBBookStatus = (bookId: string, status: MBBook['status']) => {
    if (!isAdmin) return;
    setMbBooks((prev) => prev.map((b) => (b.id === bookId ? { ...b, status } : b)));
  };

  const saveMBEntry = (
    entry: Omit<MBEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): string => {
    if (!isAdmin) return '';
    const now = new Date().toISOString();
    const id = entry.id || `entry-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const existing = mbEntries.find((e) => e.id === id);
    const full: MBEntry = {
      ...entry,
      id,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };
    setMbEntries((prev) => {
      const idx = prev.findIndex((e) => e.id === id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = full;
        return copy;
      }
      return [...prev, full];
    });
    queueSync('mb_entries', 'upsert', full);
    return id;
  };

  const bulkImportMBEntries = (
    entries: Array<Omit<MBEntry, 'id' | 'createdAt' | 'updatedAt'>>
  ): number => {
    if (!isAdmin) return 0;
    const now = new Date().toISOString();
    const created: MBEntry[] = entries.map((e, idx) => ({
      ...e,
      id: `imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: now,
      updatedAt: now,
    }));
    setMbEntries((prev) => [...prev, ...created]);
    return created.length;
  };

  const deleteMBEntry = (entryId: string) => {
    if (!isAdmin) return;
    setMbEntries((prev) => prev.filter((e) => e.id !== entryId));
    queueSync('mb_entries', 'delete', { id: entryId });
  };

  const editMBEntryPages = (
    entryId: string,
    newStartPage: number,
    newEndPage: number,
    reason: string
  ) => {
    if (!isAdmin) return;
    const target = mbEntries.find((e) => e.id === entryId);
    if (!target) return;

    const log: MBPageAuditLog = {
      id: `audit-${Date.now()}`,
      mbEntryId: target.id,
      mbBookId: target.mbBookId,
      oldStartPage: target.startPage,
      oldEndPage: target.endPage,
      newStartPage,
      newEndPage,
      reason: reason.trim() || 'Page number correction',
      changedBy: user?.fullName || 'Admin',
      changedAt: new Date().toISOString(),
    };

    setAuditLogs((prev) => [log, ...prev]);
    setMbEntries((prev) =>
      prev.map((e) =>
        e.id === entryId
          ? { ...e, startPage: newStartPage, endPage: newEndPage, updatedAt: new Date().toISOString() }
          : e
      )
    );
  };

  const saveHeadOfficeWork = (
    work: Omit<HeadOfficeWork, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): string => {
    if (!isAdmin) return '';
    const now = new Date().toISOString();
    const id = work.id || `ho-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const existing = headOfficeWorks.find((w) => w.id === id);
    const full: HeadOfficeWork = {
      ...work,
      id,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    setHeadOfficeWorks((prev) => {
      const idx = prev.findIndex((w) => w.id === id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = full;
        return copy;
      }
      return [full, ...prev];
    });
    queueSync('head_office_works', 'upsert', full);
    return id;
  };

  const deleteHeadOfficeWork = (workId: string) => {
    if (!isAdmin) return;
    setHeadOfficeWorks((prev) => prev.filter((w) => w.id !== workId));
    queueSync('head_office_works', 'delete', { id: workId });
  };

  const saveReminder = async (rem: Omit<ReminderItem, 'id' | 'createdAt'> & { id?: string }) => {
    if (!isAdmin) return;
    const id = rem.id || `rem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const existing = reminders.find((r) => r.id === id);
    let full: ReminderItem = {
      ...rem,
      id,
      googleEventId: rem.googleEventId || existing?.googleEventId,
      createdAt: existing?.createdAt || new Date().toISOString(),
    };

    if (gcalConnected && navigator.onLine) {
      try {
        const eventId = await syncReminderToGoogleCalendar(full);
        if (eventId) {
          full = { ...full, googleEventId: eventId };
        }
      } catch (err) {
        console.warn('Google Calendar sync skipped/failed:', err);
      }
    }

    setReminders((prev) => {
      const idx = prev.findIndex((r) => r.id === id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = full;
        return copy;
      }
      return [full, ...prev];
    });
    queueSync('reminders', 'upsert', full);
  };

  const toggleReminderComplete = (remId: string) => {
    if (!isAdmin) return;
    setReminders((prev) =>
      prev.map((r) => (r.id === remId ? { ...r, isCompleted: !r.isCompleted } : r))
    );
  };

  const deleteReminder = async (remId: string) => {
    if (!isAdmin) return;
    const target = reminders.find((r) => r.id === remId);
    if (target?.googleEventId && gcalConnected && navigator.onLine) {
      try {
        await deleteGoogleCalendarEvent(target.googleEventId);
      } catch {
        // ignore remote calendar failure on delete
      }
    }
    setReminders((prev) => prev.filter((r) => r.id !== remId));
    queueSync('reminders', 'delete', { id: remId });
  };

  const addSavedListItem = (
    category: 'block' | 'village' | 'scheme' | 'department',
    value: string,
    parentBlock?: string
  ) => {
    if (!isAdmin) return;
    const clean = value.trim();
    if (!clean) return;
    setSavedLists((prev) => {
      if (category === 'block') {
        if (prev.blocks.includes(clean)) return prev;
        return { ...prev, blocks: [...prev.blocks, clean] };
      }
      if (category === 'scheme') {
        if (prev.schemes.includes(clean)) return prev;
        return { ...prev, schemes: [...prev.schemes, clean] };
      }
      if (category === 'department') {
        if (prev.departments.includes(clean)) return prev;
        return { ...prev, departments: [...prev.departments, clean] };
      }
      const blk = parentBlock || 'Kendrapara';
      const existing = prev.villages[blk] || [];
      if (existing.includes(clean)) return prev;
      return {
        ...prev,
        villages: { ...prev.villages, [blk]: [...existing, clean] },
      };
    });
  };

  const updateSettings = (next: Partial<AppSettings>) => {
    if (!isAdmin) return;
    setSettings((prev) => ({ ...prev, ...next }));
  };

  const restoreSnapshot = (snap: LocalStoreSnapshot) => {
    if (!isAdmin) return;
    setMbBooks(snap.mbBooks || SEED_MB_BOOKS);
    setMbEntries(snap.mbEntries || []);
    setAuditLogs(snap.auditLogs || []);
    setHeadOfficeWorks(snap.headOfficeWorks || []);
    setReminders(snap.reminders || []);
    setSavedLists(snap.savedLists || DEFAULT_SAVED_LISTS);
    setSettings(snap.settings || DEFAULT_SETTINGS);
  };

  const getSnapshot = useCallback(
    (): LocalStoreSnapshot => ({
      mbBooks,
      mbEntries,
      auditLogs,
      headOfficeWorks,
      reminders,
      savedLists,
      settings,
      syncQueue,
    }),
    [mbBooks, mbEntries, auditLogs, headOfficeWorks, reminders, savedLists, settings, syncQueue]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      authLoading,
      isAdmin,
      isOnline,
      pendingSyncCount: syncQueue.length,
      gcalConnected,
      setGcalConnected,
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      signInDemo,
      signOut,
      mbBooks,
      mbEntries,
      auditLogs,
      headOfficeWorks,
      reminders,
      savedLists,
      settings,
      addMBBook,
      updateMBBookStatus,
      saveMBEntry,
      bulkImportMBEntries,
      deleteMBEntry,
      editMBEntryPages,
      saveHeadOfficeWork,
      deleteHeadOfficeWork,
      saveReminder,
      toggleReminderComplete,
      deleteReminder,
      addSavedListItem,
      updateSettings,
      restoreSnapshot,
      getSnapshot,
      flushSyncQueue,
    }),
    [
      user,
      authLoading,
      isAdmin,
      isOnline,
      syncQueue.length,
      gcalConnected,
      mbBooks,
      mbEntries,
      auditLogs,
      headOfficeWorks,
      reminders,
      savedLists,
      settings,
      getSnapshot,
      flushSyncQueue,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
