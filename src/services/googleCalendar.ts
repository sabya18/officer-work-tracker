import type { ReminderItem } from '../types';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
const CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.events';
const TOKEN_STORAGE_KEY = 'owt_gcal_token';

interface TokenState {
  accessToken: string;
  expiresAt: number;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: { access_token?: string; expires_in?: number; error?: string }) => void;
          }) => { requestAccessToken: (opts?: { prompt?: string }) => void };
        };
      };
    };
  }
}

export function isGoogleCalendarConfigured(): boolean {
  return Boolean(GOOGLE_CLIENT_ID && !GOOGLE_CLIENT_ID.includes('your-google-oauth-client-id'));
}

export function getStoredGoogleToken(): string | null {
  try {
    const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TokenState;
    if (Date.now() < parsed.expiresAt - 60_000) {
      return parsed.accessToken;
    }
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    return null;
  } catch {
    return null;
  }
}

export function disconnectGoogleCalendar(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

function loadGisScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve();
      return;
    }
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In script')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Identity Services'));
    document.head.appendChild(script);
  });
}

export async function connectGoogleCalendar(): Promise<string> {
  if (!isGoogleCalendarConfigured()) {
    throw new Error('VITE_GOOGLE_CLIENT_ID is not configured in .env');
  }
  await loadGisScript();

  return new Promise((resolve, reject) => {
    const client = window.google!.accounts!.oauth2!.initTokenClient({
      client_id: GOOGLE_CLIENT_ID!,
      scope: CALENDAR_SCOPE,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error || 'Google Calendar authorization failed'));
          return;
        }
        const expiresAt = Date.now() + (resp.expires_in ?? 3600) * 1000;
        localStorage.setItem(
          TOKEN_STORAGE_KEY,
          JSON.stringify({ accessToken: resp.access_token, expiresAt })
        );
        resolve(resp.access_token);
      },
    });
    client.requestAccessToken({ prompt: 'consent' });
  });
}

function buildCalendarEventBody(reminder: ReminderItem) {
  const start = new Date(reminder.dueDate);
  const end = new Date(start.getTime() + 30 * 60 * 1000);
  return {
    summary: `[DGWD] ${reminder.title}`,
    description: reminder.description || `Category: ${reminder.category}`,
    start: { dateTime: start.toISOString(), timeZone: 'Asia/Kolkata' },
    end: { dateTime: end.toISOString(), timeZone: 'Asia/Kolkata' },
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'popup', minutes: 30 },
        { method: 'email', minutes: 120 },
      ],
    },
  };
}

export async function syncReminderToGoogleCalendar(
  reminder: ReminderItem
): Promise<string | null> {
  const token = getStoredGoogleToken();
  if (!token) return null;

  const body = buildCalendarEventBody(reminder);
  const url = reminder.googleEventId
    ? `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(reminder.googleEventId)}`
    : 'https://www.googleapis.com/calendar/v3/calendars/primary/events';

  const res = await fetch(url, {
    method: reminder.googleEventId ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new Error(`Google Calendar sync failed (${res.status})`);
  }
  const data = (await res.json()) as { id: string };
  return data.id;
}

export async function deleteGoogleCalendarEvent(googleEventId: string): Promise<void> {
  const token = getStoredGoogleToken();
  if (!token || !googleEventId) return;

  await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(googleEventId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }
  );
}
