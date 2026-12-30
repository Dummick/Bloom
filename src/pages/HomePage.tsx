import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  Play,
  Plus,
  Square,
  Trash2,
  X,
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
import { playSoftTap, playStartClick, playStopClick } from '../utils/sound';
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
}: HomePageProps) {
  const { profile, categories, activeSession, todaySegments, todayGaps, todayTotalMinutes, intentionsToday } =
    state;

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const [selectedCategoryId, setSelectedCategoryId] = useState(
    activeSession?.categoryId || categories[0]?.id || 'study'
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const currentCatId = activeSession ? activeSession.categoryId : selectedCategoryId;
  const currentCategory: ActivityCategory | undefined =
    categoryMap.get(currentCatId) || categories[0];

  const [liveNote, setLiveNote] = useState(activeSession?.note || '');
  const [newPriorityText, setNewPriorityText] = useState('');
  const [reflectionDraft, setReflectionDraft] = useState(intentionsToday.reflection || '');

  // Manual / Edit / Trim modal state
  const [modalMode, setModalMode] = useState<'manual' | 'edit' | 'trim' | null>(null);
  const [editingSession, setEditingSession] = useState<ActivitySession | null>(null);
  const [formCategoryId, setFormCategoryId] = useState(categories[0]?.id || 'study');
  const [formStart, setFormStart] = useState('');
  const [formEnd, setFormEnd] = useState('');
  const [formNote, setFormNote] = useState('');
  const [formError, setFormError] = useState('');

  const longSessionLimitMs = activeSession?.categoryId === 'sleep' ? 12 * 3600 * 1000 : 6 * 3600 * 1000;
  const isUnusuallyLong = Boolean(activeSession && elapsedMs > longSessionLimitMs);

  const openManualModal = (prefillStart?: string, prefillEnd?: string) => {
    const now = new Date();
    const hourAgo = new Date(now.getTime() - 45 * 60 * 1000);
    setEditingSession(null);
    setFormCategoryId(currentCategory?.id || 'study');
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
    playSoftTap();
    const next = intentionsToday.priorities.map((p) =>
      p.id === id ? { ...p, completed: !p.completed } : p
    );
    await onSaveIntentions(next, reflectionDraft);
  };

  const handleRemovePriority = async (id: string) => {
    const next = intentionsToday.priorities.filter((p) => p.id !== id);
    await onSaveIntentions(next, reflectionDraft);
  };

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
    <div className="home-zen-stage">
      {/* Minimal Open-Nature Focal Stage: Just the forest, deer, stream & ONE big satisfying transparent button */}
      <section className="home-zen-center" aria-label="Activity timer">
        {/* Subtle luminous activity selector pill floating over the forest */}
        <div className="home-activity-picker-wrap">
          <button
            id="btn-activity-selector"
            type="button"
            className="home-glass-pill"
            onClick={() => {
              playSoftTap();
              setPickerOpen((o) => !o);
            }}
          >
            {activeSession && <span className="live-dot" style={{ background: '#8ef5a6' }} />}
            <span
              className="category-dot"
              style={{ width: 24, height: 24, borderRadius: 8, background: currentCategory?.color || '#298748' }}
            >
              <CategoryIcon name={currentCategory?.icon || 'Leaf'} size={13} />
            </span>
            <span>{currentCategory?.name || 'Study'}</span>
            <ChevronDown size={15} />
          </button>

          {pickerOpen && (
            <div className="home-activity-popover" role="menu" aria-label="Choose activity">
              {categories.map((cat) => {
                const isSelected = cat.id === currentCatId;
                return (
                  <button
                    key={cat.id}
                    id={`quick-cat-${cat.id}`}
                    type="button"
                    disabled={busy}
                    className={`home-popover-item ${isSelected ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedCategoryId(cat.id);
                      setPickerOpen(false);
                      if (activeSession) {
                        if (activeSession.categoryId === cat.id) {
                          playStopClick();
                          void onStop({ note: liveNote });
                        } else {
                          playStartClick();
                          setLiveNote('');
                          void onStartOrSwitch(cat.id);
                        }
                      } else {
                        playSoftTap();
                      }
                    }}
                  >
                    <span
                      className="category-dot"
                      style={{ width: 24, height: 24, borderRadius: 7, background: cat.color }}
                    >
                      <CategoryIcon name={cat.icon} size={13} />
                    </span>
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Clean luminous live clock floating right over the forest canopy */}
        <h1 className="home-zen-clock" aria-live="off">
          {activeSession ? formatElapsedClock(elapsedMs) : '00:00:00'}
        </h1>

        {/* THE BIG SATISFYING TRANSPARENT TACTILE BUTTON */}
        <div className="home-zen-cta">
          {activeSession ? (
            <TactileActionButton
              id="btn-stop-timer"
              variant="stop"
              disabled={busy}
              onClick={() => onStop({ note: liveNote })}
            >
              <Square size={22} fill="currentColor" />
              Stop {currentCategory?.name || 'Activity'}
            </TactileActionButton>
          ) : (
            <TactileActionButton
              id="btn-quick-start-study"
              variant="start"
              disabled={busy}
              onClick={() => onStartOrSwitch(currentCatId)}
            >
              <Play size={24} fill="currentColor" />
              Start {currentCategory?.name || 'Study'}
            </TactileActionButton>
          )}
        </div>

        {/* Optional lightweight note input only when actively tracking */}
        {activeSession && (
          <input
            type="text"
            className="home-zen-note"
            aria-label="Session note"
            placeholder="Add a quiet note..."
            value={liveNote}
            onChange={(e) => setLiveNote(e.target.value)}
            onBlur={() => {
              if (liveNote !== (activeSession.note || '')) {
                void onUpdateSession(activeSession.id, { note: liveNote });
              }
            }}
          />
        )}

        {isUnusuallyLong && currentCategory && (
          <div className="alert-banner" role="alert" style={{ maxWidth: 460 }}>
            <div className="row-gap">
              <AlertTriangle size={18} />
              <span style={{ fontSize: '0.86rem' }}>
                Long timer ({currentCategory.name}) — trim end time?
              </span>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={openTrimModal}>
              Trim &amp; Stop
            </button>
          </div>
        )}
      </section>

      {/* Quiet bottom dock pill to expand Today's Timeline & Intentions without cluttering the nature view */}
      <div className="home-zen-footer">
        <button
          id="btn-toggle-today-drawer"
          type="button"
          className="home-glass-pill"
          onClick={() => {
            playSoftTap();
            setDrawerOpen((o) => !o);
          }}
        >
          <span>
            Today · {formatMinutesShort(todayTotalMinutes)} · {todaySegments.length}{' '}
            {todaySegments.length === 1 ? 'session' : 'sessions'} · +{profile.todayXpEarned} XP
          </span>
          {drawerOpen ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
        </button>
      </div>

      {/* Expandable Transparent Drawer for Today's Timeline, Gap Filler & Daily Intentions */}
      {drawerOpen && (
        <section className="home-today-drawer surface stack-md" aria-label="Today's timeline and intentions">
          <div className="row-between">
            <h2 style={{ fontSize: '1.15rem' }}>Today&apos;s Log &amp; Intentions</h2>
            <div className="row-gap">
              <button
                id="btn-log-past-activity"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => openManualModal()}
              >
                <Plus size={14} /> Log Past
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                aria-label="Close today's log"
                onClick={() => setDrawerOpen(false)}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="grid-2">
            {/* Timeline */}
            <div className="stack-sm">
              <strong style={{ fontSize: '0.9rem' }}>Timeline ({todaySegments.length})</strong>
              {timelineItems.length === 0 ? (
                <p className="muted">Press Start above to record your first session today.</p>
              ) : (
                <div className="timeline-list" style={{ maxHeight: 250, overflowY: 'auto' }}>
                  {timelineItems.map((row, idx) => {
                    if (row.kind === 'gap') {
                      return (
                        <div key={`gap-${idx}`} className="timeline-gap">
                          <span>
                            Flexible gap · {formatMinutesShort(row.data.durationMinutes)}
                          </span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => openManualModal(row.data.startTime, row.data.endTime)}
                          >
                            + Fill
                          </button>
                        </div>
                      );
                    }
                    const seg = row.data;
                    const cat = categoryMap.get(seg.categoryId);
                    return (
                      <div key={`${seg.sessionId}-${seg.startMs}`} className="timeline-row">
                        <div className="row-gap" style={{ minWidth: 0 }}>
                          <span className="category-dot" style={{ background: cat?.color || '#3ba65d' }}>
                            <CategoryIcon name={cat?.icon || 'Leaf'} size={15} />
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <strong>{cat?.name || seg.categoryId}</strong>
                            <div className="muted" style={{ fontSize: '0.78rem' }}>
                              {formatTimeInTz(seg.startTime, profile.timezone)} –{' '}
                              {seg.isActive ? 'Now' : formatTimeInTz(seg.endTime, profile.timezone)}
                            </div>
                          </div>
                        </div>
                        <div className="row-gap" style={{ gap: 4 }}>
                          <span className="mono" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                            {formatMinutesShort(seg.durationMinutes)}
                          </span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            aria-label="Edit session"
                            onClick={() => openEditModal(seg.sessionId)}
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            aria-label="Delete session"
                            onClick={() => void onDeleteSession(seg.sessionId)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Daily Intentions */}
            <div className="stack-sm">
              <strong style={{ fontSize: '0.9rem' }}>Daily Intentions</strong>
              <form onSubmit={handleAddPriority} className="row-gap" style={{ flexWrap: 'nowrap' }}>
                <input
                  id="input-daily-priority"
                  type="text"
                  className="input"
                  placeholder="Add a gentle priority..."
                  value={newPriorityText}
                  onChange={(e) => setNewPriorityText(e.target.value)}
                  maxLength={120}
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={busy || !newPriorityText.trim()}>
                  Add
                </button>
              </form>
              <div className="stack-sm" style={{ maxHeight: 170, overflowY: 'auto' }}>
                {intentionsToday.priorities.map((p) => (
                  <div key={p.id} className="timeline-row" style={{ padding: '8px 10px' }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{
                        padding: 0,
                        minHeight: 26,
                        justifyContent: 'flex-start',
                        textDecoration: p.completed ? 'line-through' : 'none',
                        opacity: p.completed ? 0.65 : 1,
                        flex: 1,
                      }}
                      onClick={() => void handleTogglePriority(p.id)}
                    >
                      <span
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 6,
                          border: '1.5px solid #8ef5a6',
                          background: p.completed ? '#35a858' : 'transparent',
                          color: '#fff',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {p.completed && <Check size={13} />}
                      </span>
                      <span>{p.text}</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label="Remove intention"
                      onClick={() => void handleRemovePriority(p.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
              <input
                type="text"
                className="input"
                placeholder="Evening reflection (optional)..."
                value={reflectionDraft}
                onChange={(e) => setReflectionDraft(e.target.value)}
                onBlur={() => {
                  if (reflectionDraft !== (intentionsToday.reflection || '')) {
                    void onSaveIntentions(intentionsToday.priorities, reflectionDraft);
                  }
                }}
              />
            </div>
          </div>
        </section>
      )}

      {/* Modal: Log Past Activity / Edit Session / Trim Forgotten Timer */}
      {modalMode && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Session editor">
          <form className="modal-card" onSubmit={handleModalSubmit}>
            <h2 style={{ fontSize: '1.25rem' }}>
              {modalMode === 'trim'
                ? 'Trim & Stop Running Timer'
                : modalMode === 'edit'
                  ? 'Edit Activity Session'
                  : 'Log Past Activity'}
            </h2>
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
              <button type="button" className="btn btn-secondary" onClick={() => setModalMode(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
