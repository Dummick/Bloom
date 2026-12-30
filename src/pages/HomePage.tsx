import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Edit3,
  Play,
  Plus,
  Square,
  Trash2,
} from 'lucide-react';
import type {
  ActivityCategory,
  ActivitySession,
  BloomState,
  DailyPriority,
  PageId,
} from '../types/bloom';
import { CategoryIcon } from '../components/CategoryIcon';
import { TactileActionButton } from '../components/TactileActionButton';
import { playStartClick, playStopClick } from '../utils/sound';
import {
  formatElapsedClock,
  formatMinutesShort,
  formatTimeInTz,
  toLocalDateTimeInputValue,
} from '../utils/format';

interface HomePageProps {
  state: BloomState;
  elapsedMs: number;
  busy: boolean;
  onStartOrSwitch: (categoryId: string, note?: string) => Promise<void>;
  onStop: (payload?: { endTime?: string; note?: string }) => Promise<void>;
  onCreateManual: (payload: {
    categoryId: string;
    startTime: string;
    endTime: string;
    note?: string;
  }) => Promise<void>;
  onUpdateSession: (
    id: string,
    payload: { categoryId?: string; startTime?: string; endTime?: string | null; note?: string }
  ) => Promise<void>;
  onDeleteSession: (id: string) => Promise<void>;
  onSaveIntentions: (priorities: DailyPriority[], reflection: string) => Promise<void>;
  onNavigate: (page: PageId) => void;
}

export function HomePage({
  state,
  elapsedMs,
  busy,
  onStartOrSwitch,
  onStop,
  onCreateManual,
  onUpdateSession,
  onDeleteSession,
  onSaveIntentions,
  onNavigate,
}: HomePageProps) {
  const { profile, categories, activeSession, todaySegments, todayGaps, todayTotalMinutes, intentionsToday, missions } =
    state;

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const activeCategory: ActivityCategory | undefined = activeSession
    ? categoryMap.get(activeSession.categoryId)
    : undefined;

  const [liveNote, setLiveNote] = useState(activeSession?.note || '');
  const [clickedTileId, setClickedTileId] = useState<string | null>(null);
  const [newPriorityText, setNewPriorityText] = useState('');
  const [reflectionDraft, setReflectionDraft] = useState(intentionsToday.reflection || '');

  // Manual / Edit modal state
  const [modalMode, setModalMode] = useState<'manual' | 'edit' | 'trim' | null>(null);
  const [editingSession, setEditingSession] = useState<ActivitySession | null>(null);
  const [formCategoryId, setFormCategoryId] = useState(categories[0]?.id || 'study');
  const [formStart, setFormStart] = useState('');
  const [formEnd, setFormEnd] = useState('');
  const [formNote, setFormNote] = useState('');
  const [formError, setFormError] = useState('');

  const longSessionLimitMs = activeSession?.categoryId === 'sleep' ? 12 * 3600 * 1000 : 6 * 3600 * 1000;
  const isUnusuallyLong = Boolean(activeSession && elapsedMs > longSessionLimitMs);

  const dailyMissions = missions.filter((m) => m.scope === 'daily').slice(0, 3);

  const openManualModal = (prefillStart?: string, prefillEnd?: string) => {
    const now = new Date();
    const hourAgo = new Date(now.getTime() - 45 * 60 * 1000);
    setEditingSession(null);
    setFormCategoryId(categories[0]?.id || 'study');
    setFormStart(toLocalDateTimeInputValue(prefillStart || hourAgo.toISOString()));
    setFormEnd(toLocalDateTimeInputValue(prefillEnd || now.toISOString()));
    setFormNote('');
    setFormError('');
    setModalMode('manual');
  };

  const openEditModal = (sessionId: string) => {
    const sess = state.sessions.find((s) => s.id === sessionId);
    if (!sess) return;
    setEditingSession(sess);
    setFormCategoryId(sess.categoryId);
    setFormStart(toLocalDateTimeInputValue(sess.startTime));
    setFormEnd(sess.endTime ? toLocalDateTimeInputValue(sess.endTime) : '');
    setFormNote(sess.note || '');
    setFormError('');
    setModalMode('edit');
  };

  const openTrimModal = () => {
    if (!activeSession) return;
    const suggestedEnd = new Date(Date.parse(activeSession.startTime) + 2 * 3600 * 1000);
    setFormEnd(toLocalDateTimeInputValue(suggestedEnd.toISOString()));
    setFormError('');
    setModalMode('trim');
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    try {
      if (modalMode === 'trim') {
        await onStop({ endTime: new Date(formEnd).toISOString(), note: liveNote });
      } else if (modalMode === 'manual') {
        await onCreateManual({
          categoryId: formCategoryId,
          startTime: new Date(formStart).toISOString(),
          endTime: new Date(formEnd).toISOString(),
          note: formNote,
        });
      } else if (modalMode === 'edit' && editingSession) {
        await onUpdateSession(editingSession.id, {
          categoryId: formCategoryId,
          startTime: new Date(formStart).toISOString(),
          endTime: formEnd ? new Date(formEnd).toISOString() : null,
          note: formNote,
        });
      }
      setModalMode(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save session.');
    }
  };

  const handleAddPriority = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = newPriorityText.trim();
    if (!text) return;
    const next: DailyPriority[] = [
      ...intentionsToday.priorities,
      { id: `p-${Date.now()}`, text, completed: false },
    ];
    setNewPriorityText('');
    await onSaveIntentions(next, reflectionDraft);
  };

  const handleTogglePriority = async (id: string) => {
    const next = intentionsToday.priorities.map((p) =>
      p.id === id ? { ...p, completed: !p.completed } : p
    );
    await onSaveIntentions(next, reflectionDraft);
  };

  const handleRemovePriority = async (id: string) => {
    const next = intentionsToday.priorities.filter((p) => p.id !== id);
    await onSaveIntentions(next, reflectionDraft);
  };

  // Merge timeline items and gaps chronologically
  const timelineItems = useMemo(() => {
    const rows: Array<
      | { kind: 'segment'; data: (typeof todaySegments)[number] }
      | { kind: 'gap'; data: (typeof todayGaps)[number] }
    > = [];
    for (let i = 0; i < todaySegments.length; i += 1) {
      const seg = todaySegments[i];
      rows.push({ kind: 'segment', data: seg });
      const gap = todayGaps.find((g) => g.startTime === seg.endTime);
      if (gap) rows.push({ kind: 'gap', data: gap });
    }
    return rows;
  }, [todaySegments, todayGaps]);

  return (
    <div className="stack-lg">
      <header className="page-header">
        <div>
          <h1 className="page-title">Today&apos;s Meadow</h1>
          <p className="page-subtitle">
            Track what you actually do—calmly, accurately, and one tap away.
          </p>
        </div>
        <div className="row-gap">
          <span className="pill">
            Tracked today: <strong>{formatMinutesShort(todayTotalMinutes)}</strong>
          </span>
          <span className="pill pill-amber">+{profile.todayXpEarned} XP today</span>
        </div>
      </header>

      {/* Active Activity & Live Timer Hero nestled in forest & stream scenery */}
      <section className={`timer-hero ${activeSession ? '' : 'idle'}`} aria-label="Current activity timer">
        <svg
          className="timer-hero-scenery"
          viewBox="0 0 900 220"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          {/* Soft pine treeline silhouette */}
          <g opacity={activeSession ? '0.18' : '0.12'}>
            <path d="M24 220 L58 128 L92 220 Z" fill={activeSession ? '#DCECE3' : '#2E5339'} />
            <path d="M68 220 L94 148 L120 220 Z" fill={activeSession ? '#A6C4AA' : '#4D7C5B'} />
            <path d="M760 220 L798 118 L836 220 Z" fill={activeSession ? '#DCECE3' : '#2E5339'} />
            <path d="M815 220 L846 142 L877 220 Z" fill={activeSession ? '#A6C4AA' : '#4D7C5B'} />
          </g>
          {/* Winding sparkling stream ribbon across bottom edge */}
          <path
            d="M0 198 Q180 170 390 196 T790 184 L900 176 L900 220 L0 220 Z"
            fill={activeSession ? 'rgba(130, 193, 209, 0.2)' : 'rgba(93, 156, 176, 0.16)'}
          />
          <path
            className="stream-ripple"
            d="M30 206 Q200 186 410 206 T860 194"
            stroke={activeSession ? 'rgba(231, 245, 248, 0.35)' : 'rgba(255, 255, 255, 0.65)'}
            strokeWidth="2.5"
            strokeDasharray="24 32"
            strokeLinecap="round"
            fill="none"
          />
        </svg>

        <div className="stack-sm" style={{ flex: '1 1 280px' }}>
          <div className="row-gap">
            {activeSession ? (
              <span
                className="pill"
                style={{ background: 'rgba(252,249,242,0.16)', color: '#FCF9F2' }}
              >
                <span className="live-dot" style={{ background: '#E9C46A' }} />
                Active Session
              </span>
            ) : (
              <span className="pill">Idle · Ready when you are</span>
            )}
            {activeSession && (
              <span style={{ fontSize: '0.82rem', opacity: 0.85 }}>
                Started at {formatTimeInTz(activeSession.startTime, profile.timezone)}
              </span>
            )}
          </div>

          <div className="row-gap" style={{ gap: 14, alignItems: 'center' }}>
            {activeCategory && (
              <span
                className="category-dot"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 14,
                  background: activeCategory.color,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                }}
              >
                <CategoryIcon name={activeCategory.icon} size={22} />
              </span>
            )}
            <div>
              <h2 style={{ fontSize: 'clamp(1.35rem, 2.5vw, 1.8rem)' }}>
                {activeCategory ? activeCategory.name : 'Nothing running right now'}
              </h2>
              {!activeSession && (
                <p className="muted">Press Start or tap any woodland activity tile below.</p>
              )}
            </div>
          </div>

          {activeSession && (
            <input
              type="text"
              className="timer-note-input"
              aria-label="Session note"
              placeholder="Add an optional note for this session..."
              value={liveNote}
              onChange={(e) => setLiveNote(e.target.value)}
              onBlur={() => {
                if (liveNote !== (activeSession.note || '')) {
                  void onUpdateSession(activeSession.id, { note: liveNote });
                }
              }}
            />
          )}
        </div>

        <div className="stack-sm" style={{ alignItems: 'flex-end', gap: 14 }}>
          <div className="timer-clock" aria-live="off">
            {activeSession ? formatElapsedClock(elapsedMs) : '00:00:00'}
          </div>
          <div className="row-gap">
            {activeSession ? (
              <TactileActionButton
                id="btn-stop-timer"
                variant="stop"
                disabled={busy}
                onClick={() => onStop({ note: liveNote })}
              >
                <Square size={17} fill="currentColor" />
                Stop Activity
              </TactileActionButton>
            ) : (
              <TactileActionButton
                id="btn-quick-start-study"
                variant="start"
                disabled={busy}
                onClick={() => onStartOrSwitch(categories[0]?.id || 'study')}
              >
                <Play size={18} fill="currentColor" />
                Start {categories[0]?.name || 'Study'}
              </TactileActionButton>
            )}
          </div>
        </div>
      </section>

      {/* Unusually Long / Forgotten Timer Safeguard */}
      {isUnusuallyLong && activeCategory && (
        <div className="alert-banner" role="alert">
          <div className="row-gap">
            <AlertTriangle size={20} />
            <div>
              <strong>Long timer running ({activeCategory.name})</strong>
              <p style={{ fontSize: '0.86rem' }}>
                Forgot to stop it? You can trim the end time so your timeline stays accurate.
              </p>
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={openTrimModal}>
            Trim &amp; Stop Timer
          </button>
        </div>
      )}

      {/* One-Tap Quick Activity Switcher */}
      <section className="surface stack-md" aria-label="Quick switch activity">
        <div className="row-between">
          <div>
            <h2 style={{ fontSize: '1.2rem' }}>Quick Switch Activity</h2>
            <p className="muted">
              One tap ends your current session cleanly and starts the next without overlap.
            </p>
          </div>
          <button
            id="btn-log-past-activity"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => openManualModal()}
          >
            <Plus size={15} />
            Log Past Activity
          </button>
        </div>

        <div className="category-grid">
          {categories.map((cat) => {
            const isCurrent = activeSession?.categoryId === cat.id;
            const isClicked = clickedTileId === cat.id;
            return (
              <button
                key={cat.id}
                id={`quick-cat-${cat.id}`}
                type="button"
                disabled={busy}
                className={`category-tile ${isCurrent ? 'active' : ''} ${isClicked ? 'just-clicked' : ''}`}
                onClick={() => {
                  setClickedTileId(cat.id);
                  window.setTimeout(() => setClickedTileId((prev) => (prev === cat.id ? null : prev)), 190);
                  if (isCurrent) {
                    playStopClick();
                    void onStop({ note: liveNote });
                  } else {
                    playStartClick();
                    setLiveNote('');
                    void onStartOrSwitch(cat.id);
                  }
                }}
              >
                <span
                  className="category-dot"
                  style={{ background: isCurrent ? 'rgba(255,255,255,0.22)' : cat.color }}
                >
                  <CategoryIcon name={cat.icon} size={17} />
                </span>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom 2-column grid: Today's Timeline + Intentions & Daily Missions Preview */}
      <div className="home-columns">
        {/* Today's Timeline */}
        <section className="surface stack-md" aria-label="Today's timeline">
          <div className="row-between">
            <div>
              <h2 style={{ fontSize: '1.2rem' }}>Today&apos;s Timeline</h2>
              <p className="muted">
                Cross-midnight sessions split cleanly into each calendar day.
              </p>
            </div>
            <span className="pill">{todaySegments.length} entries</span>
          </div>

          {timelineItems.length === 0 ? (
            <div className="surface-sage stack-sm" style={{ textAlign: 'center', padding: '28px 18px' }}>
              <strong style={{ color: 'var(--forest-900)' }}>A fresh canvas for today</strong>
              <p className="muted">
                Tap any activity above to start your first session, or log an earlier activity manually.
              </p>
            </div>
          ) : (
            <div className="timeline-list">
              {timelineItems.map((row, idx) => {
                if (row.kind === 'gap') {
                  return (
                    <div key={`gap-${idx}`} className="timeline-gap">
                      <span>
                        Untracked flexible time · {formatMinutesShort(row.data.durationMinutes)} (
                        {formatTimeInTz(row.data.startTime, profile.timezone)} –{' '}
                        {formatTimeInTz(row.data.endTime, profile.timezone)})
                      </span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => openManualModal(row.data.startTime, row.data.endTime)}
                      >
                        + Fill gap
                      </button>
                    </div>
                  );
                }

                const seg = row.data;
                const cat = categoryMap.get(seg.categoryId);
                return (
                  <div key={`${seg.sessionId}-${seg.startMs}`} className="timeline-row">
                    <div className="row-gap" style={{ minWidth: 0 }}>
                      <span
                        className="category-dot"
                        style={{ background: cat?.color || '#558563' }}
                      >
                        <CategoryIcon name={cat?.icon || 'Leaf'} size={16} />
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div className="row-gap" style={{ gap: 6 }}>
                          <strong>{cat?.name || seg.categoryId}</strong>
                          {seg.isActive && <span className="pill">Live</span>}
                          {seg.isManual && <span className="pill pill-muted">Manual</span>}
                          {seg.isSplit && <span className="pill pill-river">Cross-midnight</span>}
                        </div>
                        <div className="muted" style={{ fontSize: '0.8rem' }}>
                          {formatTimeInTz(seg.startTime, profile.timezone)} –{' '}
                          {seg.isActive ? 'Now' : formatTimeInTz(seg.endTime, profile.timezone)}
                          {seg.note ? ` · ${seg.note}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="row-gap" style={{ gap: 6, flexShrink: 0 }}>
                      <span className="mono" style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                        {formatMinutesShort(seg.durationMinutes)}
                      </span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        aria-label={`Edit ${cat?.name || 'session'}`}
                        onClick={() => openEditModal(seg.sessionId)}
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        aria-label={`Delete ${cat?.name || 'session'}`}
                        onClick={() => void onDeleteSession(seg.sessionId)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right column: Daily Intentions + Daily Missions Preview */}
        <div className="stack-md">
          <section className="surface stack-md" aria-label="Daily intentions">
            <div className="row-between">
              <div>
                <h2 style={{ fontSize: '1.15rem' }}>Daily Intentions</h2>
                <p className="muted">Optional 30-second check-in—flexible time is never failure.</p>
              </div>
            </div>

            <form onSubmit={handleAddPriority} className="row-gap" style={{ flexWrap: 'nowrap' }}>
              <input
                id="input-daily-priority"
                type="text"
                className="input"
                placeholder="Add a gentle priority for today..."
                value={newPriorityText}
                onChange={(e) => setNewPriorityText(e.target.value)}
                maxLength={120}
              />
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy || !newPriorityText.trim()}>
                Add
              </button>
            </form>

            {intentionsToday.priorities.length === 0 ? (
              <p className="muted" style={{ fontSize: '0.84rem' }}>
                No intentions set yet. Add 1–3 priorities or enjoy an open, flexible day.
              </p>
            ) : (
              <div className="stack-sm">
                {intentionsToday.priorities.map((p) => (
                  <div key={p.id} className="timeline-row" style={{ padding: '10px 12px' }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{
                        padding: 0,
                        minHeight: 28,
                        justifyContent: 'flex-start',
                        textDecoration: p.completed ? 'line-through' : 'none',
                        color: p.completed ? 'var(--ink-muted)' : 'var(--ink-primary)',
                        flex: 1,
                      }}
                      onClick={() => void handleTogglePriority(p.id)}
                    >
                      <span
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: 7,
                          border: '1.5px solid var(--forest-600)',
                          background: p.completed ? 'var(--forest-600)' : 'transparent',
                          color: '#fff',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {p.completed && <Check size={14} />}
                      </span>
                      <span style={{ textAlign: 'left' }}>{p.text}</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label="Remove intention"
                      onClick={() => void handleRemovePriority(p.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="field">
              <label htmlFor="daily-reflection">Evening reflection (optional)</label>
              <textarea
                id="daily-reflection"
                className="textarea"
                rows={2}
                placeholder="One small thing that felt good today..."
                value={reflectionDraft}
                onChange={(e) => setReflectionDraft(e.target.value)}
                onBlur={() => {
                  if (reflectionDraft !== (intentionsToday.reflection || '')) {
                    void onSaveIntentions(intentionsToday.priorities, reflectionDraft);
                  }
                }}
              />
            </div>
          </section>

          <section className="surface-sage stack-md" aria-label="Daily mission preview">
            <div className="row-between">
              <h2 style={{ fontSize: '1.1rem' }}>Daily Missions</h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('missions')}
              >
                View all <ArrowRight size={14} />
              </button>
            </div>
            <div className="stack-sm">
              {dailyMissions.map((m) => (
                <div key={m.id} className="stack-sm" style={{ gap: 5 }}>
                  <div className="row-between" style={{ fontSize: '0.86rem' }}>
                    <strong>{m.title}</strong>
                    <span className="muted">
                      {m.currentValue}/{m.targetValue} {m.unit}
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className={`progress-fill ${m.completed ? 'progress-fill-amber' : ''}`}
                      style={{ width: `${m.progressPct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Modal: Log Past Activity / Edit Session / Trim Forgotten Timer */}
      {modalMode && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Session editor">
          <form className="modal-card" onSubmit={handleModalSubmit}>
            <h2 style={{ fontSize: '1.3rem' }}>
              {modalMode === 'trim'
                ? 'Trim & Stop Running Timer'
                : modalMode === 'edit'
                  ? 'Edit Activity Session'
                  : 'Log Past Activity'}
            </h2>
            {modalMode === 'edit' && (
              <p className="muted">
                Manual edits keep your history honest without generating duplicate XP.
              </p>
            )}

            {formError && <div className="error-banner">{formError}</div>}

            {modalMode !== 'trim' && (
              <div className="field">
                <label htmlFor="modal-category">Activity category</label>
                <select
                  id="modal-category"
                  className="select"
                  value={formCategoryId}
                  onChange={(e) => setFormCategoryId(e.target.value)}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {modalMode !== 'trim' && (
              <div className="field">
                <label htmlFor="modal-start">Start time</label>
                <input
                  id="modal-start"
                  type="datetime-local"
                  className="input"
                  required
                  value={formStart}
                  onChange={(e) => setFormStart(e.target.value)}
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="modal-end">
                {modalMode === 'trim' ? 'Actual end time' : 'End time'}
              </label>
              <input
                id="modal-end"
                type="datetime-local"
                className="input"
                required={modalMode !== 'edit' || Boolean(editingSession?.endTime)}
                value={formEnd}
                onChange={(e) => setFormEnd(e.target.value)}
              />
            </div>

            {modalMode !== 'trim' && (
              <div className="field">
                <label htmlFor="modal-note">Note (optional)</label>
                <input
                  id="modal-note"
                  type="text"
                  className="input"
                  maxLength={200}
                  value={formNote}
                  onChange={(e) => setFormNote(e.target.value)}
                />
              </div>
            )}

            <div className="row-between" style={{ marginTop: 6 }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setModalMode(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {modalMode === 'trim' ? 'Trim & Stop' : 'Save Session'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
