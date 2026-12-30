import type { BloomState, DailyPriority, PrivacySettings, StatsReport } from '../types/bloom';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function fetchBootstrap(tz?: string): Promise<BloomState> {
  const q = tz ? `?tz=${encodeURIComponent(tz)}` : '';
  return request<BloomState>(`/api/bootstrap${q}`);
}

export function startSession(categoryId: string, note = ''): Promise<BloomState> {
  return request<BloomState>('/api/sessions/start', {
    method: 'POST',
    body: JSON.stringify({ categoryId, note }),
  });
}

export function stopSession(payload?: { endTime?: string; note?: string }): Promise<BloomState> {
  return request<BloomState>('/api/sessions/stop', {
    method: 'POST',
    body: JSON.stringify(payload || {}),
  });
}

export function createManualSession(payload: {
  categoryId: string;
  startTime: string;
  endTime: string;
  note?: string;
}): Promise<BloomState> {
  return request<BloomState>('/api/sessions/manual', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateSession(
  id: string,
  payload: { categoryId?: string; startTime?: string; endTime?: string | null; note?: string }
): Promise<BloomState> {
  return request<BloomState>(`/api/sessions/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteSession(id: string): Promise<BloomState> {
  return request<BloomState>(`/api/sessions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function createCategory(payload: {
  name: string;
  icon: string;
  color: string;
  dailyGoalMinutes: number;
}): Promise<BloomState> {
  return request<BloomState>('/api/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deleteCategory(id: string): Promise<BloomState> {
  return request<BloomState>(`/api/categories/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function saveIntentions(
  dateKey: string,
  payload: { priorities: DailyPriority[]; reflection?: string }
): Promise<BloomState> {
  return request<BloomState>(`/api/intentions/${encodeURIComponent(dateKey)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function importIcsCalendar(icsContent: string): Promise<BloomState> {
  return request<BloomState>('/api/calendar/import-ics', {
    method: 'POST',
    body: JSON.stringify({ icsContent }),
  });
}

export function disconnectCalendar(): Promise<BloomState> {
  return request<BloomState>('/api/calendar/disconnect', {
    method: 'POST',
  });
}

export function claimMission(id: string): Promise<BloomState> {
  return request<BloomState>(`/api/missions/${encodeURIComponent(id)}/claim`, {
    method: 'POST',
  });
}

export function updateMissionTarget(id: string, targetValue: number): Promise<BloomState> {
  return request<BloomState>(`/api/missions/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ targetValue }),
  });
}

export function claimAchievement(id: string): Promise<BloomState> {
  return request<BloomState>(`/api/achievements/${encodeURIComponent(id)}/claim`, {
    method: 'POST',
  });
}

export function updateInventoryItem(
  id: string,
  payload: { equipped?: boolean; placed?: boolean; x?: number; y?: number }
): Promise<BloomState> {
  return request<BloomState>(`/api/inventory/${encodeURIComponent(id)}/update`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateProfile(payload: {
  displayName?: string;
  bio?: string;
  timezone?: string;
  avatar?: Partial<{ skinTone: string; hairStyle: string; hairColor: string }>;
  privacy?: Partial<PrivacySettings>;
}): Promise<BloomState> {
  return request<BloomState>('/api/profile', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function addFriend(payload: {
  name: string;
  handle?: string;
  shareWeeklyXp?: boolean;
  shareLiveStatus?: boolean;
}): Promise<BloomState> {
  return request<BloomState>('/api/friends', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function encourageFriend(id: string): Promise<BloomState> {
  return request<BloomState>(`/api/friends/${encodeURIComponent(id)}/encourage`, {
    method: 'POST',
  });
}

export function fetchStats(range: 'day' | 'week' | 'month', tz?: string): Promise<StatsReport> {
  const q = new URLSearchParams({ range });
  if (tz) q.set('tz', tz);
  return request<StatsReport>(`/api/stats?${q.toString()}`);
}
