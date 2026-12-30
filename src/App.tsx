import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import type { BloomState, DailyPriority, PageId, PrivacySettings } from './types/bloom';
import * as api from './services/api';
import { Navigation } from './components/Navigation';
import { NatureBackdrop } from './components/NatureBackdrop';
import { HomePage } from './pages/HomePage';
import { WorldPage } from './pages/WorldPage';
import { MissionsPage } from './pages/MissionsPage';
import { StatsPage } from './pages/StatsPage';
import { ProfilePage } from './pages/ProfilePage';
import { formatElapsedClock } from './utils/format';
import { isSoundEnabled, playRewardChime, playSoftTap, setSoundEnabled } from './utils/sound';

function readHashPage(): PageId {
  const hash = window.location.hash.replace('#', '').toLowerCase();
  if (hash === 'world' || hash === 'missions' || hash === 'stats' || hash === 'profile') {
    return hash;
  }
  return 'home';
}

export function App() {
  const [page, setPage] = useState<PageId>(readHashPage);
  const [state, setState] = useState<BloomState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [sidebarHidden, setSidebarHidden] = useState(() => {
    try {
      return window.localStorage.getItem('bloom_sidebar_hidden') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleSidebar = useCallback(() => {
    setSidebarHidden((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('bloom_sidebar_hidden', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      setSoundEnabled(next);
      if (next) playSoftTap();
      return next;
    });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(''), 3800);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const onHash = () => setPage(readHashPage());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((next: PageId) => {
    setPage(next);
    window.location.hash = next;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const loadState = useCallback(async () => {
    setError('');
    try {
      const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const data = await api.fetchBootstrap(browserTz);
      setState(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Bloom.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  // Accurate timestamp-derived live clock tick (survives refreshes & tab sleeps)
  useEffect(() => {
    if (!state?.activeSession) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [state?.activeSession]);

  const runAction = useCallback(
    async (fn: () => Promise<BloomState>, successMsg?: (res: BloomState) => string | null) => {
      setBusy(true);
      setError('');
      try {
        const next = await fn();
        setState(next);
        const msg = successMsg ? successMsg(next) : null;
        if (msg) showToast(msg);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Action failed.';
        setError(msg);
        throw err;
      } finally {
        setBusy(false);
      }
    },
    [showToast]
  );

  const elapsedMs = state?.activeSession
    ? Math.max(0, nowMs - Date.parse(state.activeSession.startTime))
    : 0;

  if (loading) {
    return (
      <>
        <NatureBackdrop activePage={page} />
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 14,
            padding: 24,
          }}
        >
          <img src="/bloom-icon.svg" alt="" width={56} height={56} style={{ borderRadius: 16 }} />
          <h1 style={{ fontSize: '1.6rem' }}>Opening your meadow…</h1>
          <p className="muted">Syncing your activities, missions, and island keepsakes.</p>
        </div>
      </>
    );
  }

  if (!state) {
    return (
      <>
        <NatureBackdrop activePage={page} />
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 16,
            padding: 24,
            textAlign: 'center',
          }}
        >
          <h1 style={{ fontSize: '1.6rem' }}>Could not reach Bloom</h1>
          <p className="muted" style={{ maxWidth: 420 }}>
            {error || 'A temporary connection issue occurred while loading your data.'}
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setLoading(true);
              void loadState();
            }}
          >
            <RefreshCw size={16} /> Try Again
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <NatureBackdrop activePage={page} />
      <div className="bloom-shell">
        <Navigation
          activePage={page}
          onNavigate={navigate}
          profile={state.profile}
          activeSession={state.activeSession}
          categories={state.categories}
          elapsedLabel={formatElapsedClock(elapsedMs)}
          soundOn={soundOn}
          onToggleSound={handleToggleSound}
          sidebarHidden={sidebarHidden}
          onToggleSidebar={handleToggleSidebar}
        />

        <main className="bloom-main">
          {error && (
            <div className="error-banner" role="alert" style={{ marginBottom: 18 }}>
              {error}
            </div>
          )}

          {page === 'home' && (
            <HomePage
              state={state}
              elapsedMs={elapsedMs}
              busy={busy}
              onStartOrSwitch={(catId, note) =>
                runAction(
                  () => api.startSession(catId, note),
                  (res) =>
                    res.xpGained && res.xpGained > 0
                      ? `Switched activity · +${res.xpGained} XP earned!`
                      : 'Activity timer started.'
                )
              }
              onStop={(payload) =>
                runAction(
                  () => api.stopSession(payload),
                  (res) =>
                    res.xpGained && res.xpGained > 0
                      ? `Session saved · +${res.xpGained} XP earned!`
                      : 'Activity stopped and saved.'
                )
              }
              onCreateManual={(payload) =>
                runAction(() => api.createManualSession(payload), () => 'Past activity added to timeline.')
              }
              onUpdateSession={(id, payload) =>
                runAction(() => api.updateSession(id, payload), () => 'Session updated.')
              }
              onDeleteSession={(id) =>
                runAction(() => api.deleteSession(id), () => 'Session removed.')
              }
              onSaveIntentions={(priorities: DailyPriority[], reflection: string) =>
                runAction(
                  () => api.saveIntentions(state.dayKey, { priorities, reflection }),
                  () => 'Daily intentions saved.'
                )
              }
              onNavigate={navigate}
            />
          )}

          {page === 'world' && (
            <WorldPage
              state={state}
              busy={busy}
              onUpdatePrivacy={(privacy: Partial<PrivacySettings>) =>
                runAction(() => api.updateProfile({ privacy }), () => 'Privacy preference updated.')
              }
              onUpdateInventory={(id, payload) =>
                runAction(() => api.updateInventoryItem(id, payload), () => 'Island layout saved.')
              }
              onEncourageFriend={(id) => {
                playRewardChime();
                return runAction(() => api.encourageFriend(id), () => 'Sent warm encouragement!');
              }}
              onAddFriend={(payload) =>
                runAction(() => api.addFriend(payload), () => 'Friend island added to your world!')
              }
            />
          )}

          {page === 'missions' && (
            <MissionsPage
              state={state}
              busy={busy}
              onClaimMission={(id) => {
                playRewardChime();
                return runAction(
                  () => api.claimMission(id),
                  (res) =>
                    res.unlockedItemName
                      ? `Mission claimed · +${res.xpGained} XP & unlocked ${res.unlockedItemName}!`
                      : `Mission claimed · +${res.xpGained} XP!`
                );
              }}
              onUpdateTarget={(id, targetValue) =>
                runAction(() => api.updateMissionTarget(id, targetValue), () => 'Mission goal updated.')
              }
            />
          )}

          {page === 'stats' && (
            <StatsPage
              state={state}
              busy={busy}
              onImportIcs={(icsContent) =>
                runAction(
                  () => api.importIcsCalendar(icsContent),
                  (res) => `Imported ${res.importedCount || 0} private calendar events.`
                )
              }
              onDisconnectCalendar={() =>
                runAction(() => api.disconnectCalendar(), () => 'Calendar commitments cleared.')
              }
            />
          )}

          {page === 'profile' && (
            <ProfilePage
              state={state}
              busy={busy}
              onUpdateProfile={(payload) =>
                runAction(() => api.updateProfile(payload), () => 'Profile settings saved.')
              }
              onEquipCosmetic={(id, equipped) =>
                runAction(() => api.updateInventoryItem(id, { equipped }), () => 'Wardrobe updated.')
              }
              onClaimAchievement={(id) => {
                playRewardChime();
                return runAction(
                  () => api.claimAchievement(id),
                  (res) => `Achievement claimed · +${res.xpGained} XP!`
                );
              }}
              onCreateCategory={(payload) =>
                runAction(() => api.createCategory(payload), () => 'Custom category added.')
              }
              onDeleteCategory={(id) =>
                runAction(() => api.deleteCategory(id), () => 'Custom category deleted.')
              }
            />
          )}
        </main>

        {toast && (
          <div className="bloom-toast" role="status" aria-live="polite">
            <Sparkles size={16} color="#E9C46A" />
            <span>{toast}</span>
          </div>
        )}
      </div>
    </>
  );
}
