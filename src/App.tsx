import React, { useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  Building2,
  Download,
  Droplets,
  LayoutDashboard,
  LogOut,
  Settings,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { LoginScreen } from './components/LoginScreen';
import { DashboardView } from './components/DashboardView';
import { KendraparaRegisterView } from './components/KendraparaRegisterView';
import { HeadOfficeView } from './components/HeadOfficeView';
import { RemindersView } from './components/RemindersView';
import { SettingsBackupView } from './components/SettingsBackupView';
import { GlobalSearchBar } from './components/GlobalSearchBar';

type TabId = 'dashboard' | 'kendrapara' | 'headoffice' | 'reminders' | 'settings';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const MainShell: React.FC = () => {
  const { user, authLoading, isOnline, pendingSyncCount, reminders, signOut } = useApp();
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 text-sm">
        Loading Officer Work Tracker...
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  const activeRemindersCount = reminders.filter((r) => !r.isCompleted).length;

  const navItems: Array<{ id: TabId; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'kendrapara', label: 'Kendrapara MB', icon: <BookOpen className="w-5 h-5" /> },
    { id: 'headoffice', label: 'Head Office', icon: <Building2 className="w-5 h-5" /> },
    {
      id: 'reminders',
      label: 'Reminders',
      icon: <Bell className="w-5 h-5" />,
      badge: activeRemindersCount > 0 ? activeRemindersCount : undefined,
    },
    { id: 'settings', label: 'Export & Setup', icon: <Settings className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col pb-20 md:pb-0">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-2.5 no-print">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0f4c81] text-white flex items-center justify-center shrink-0">
              <Droplets className="w-5 h-5" />
            </div>
            <div className="hidden sm:block">
              <p className="font-bold text-slate-900 text-sm leading-tight">
                Officer Work Tracker
              </p>
              <p className="text-[11px] text-slate-500">DGWD Odisha • Kendrapara</p>
            </div>
          </div>

          <GlobalSearchBar onSelectResult={(tab) => setActiveTab(tab)} />

          <div className="flex items-center gap-2">
            {installPrompt && (
              <button
                type="button"
                onClick={async () => {
                  await installPrompt.prompt();
                  setInstallPrompt(null);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-[#0f4c81] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Install App
              </button>
            )}

            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium ${
                isOnline
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-800'
              }`}
              title={isOnline ? 'Online' : 'Offline mode — changes queued locally'}
            >
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isOnline ? 'Online' : 'Offline'}</span>
              {pendingSyncCount > 0 && <span>({pendingSyncCount})</span>}
            </span>

            <button
              type="button"
              onClick={() => signOut()}
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 max-w-7xl w-full mx-auto flex">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex flex-col w-60 shrink-0 p-4 gap-1.5 no-print">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${
                activeTab === item.id
                  ? 'bg-[#0f4c81] text-white shadow-sm'
                  : 'text-slate-700 hover:bg-slate-200/60'
              }`}
            >
              <span className="flex items-center gap-3">
                {item.icon}
                {item.label}
              </span>
              {item.badge !== undefined && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    activeTab === item.id
                      ? 'bg-white text-[#0f4c81]'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </aside>

        {/* Content Area */}
        <main className="flex-1 p-4 sm:p-6 min-w-0">
          {activeTab === 'dashboard' && <DashboardView onNavigate={setActiveTab} />}
          {activeTab === 'kendrapara' && <KendraparaRegisterView />}
          {activeTab === 'headoffice' && <HeadOfficeView />}
          {activeTab === 'reminders' && <RemindersView />}
          {activeTab === 'settings' && <SettingsBackupView />}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-slate-200 grid grid-cols-5 no-print">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className={`relative py-2.5 flex flex-col items-center justify-center gap-1 text-[10px] font-semibold cursor-pointer ${
              activeTab === item.id ? 'text-[#0f4c81]' : 'text-slate-500'
            }`}
          >
            {item.icon}
            <span className="truncate max-w-full px-1">{item.label.split(' ')[0]}</span>
            {item.badge !== undefined && (
              <span className="absolute top-1.5 right-3 w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] flex items-center justify-center font-bold">
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <MainShell />
    </AppProvider>
  );
}

export default App;
