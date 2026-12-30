import { useEffect, useState } from 'react';
import { Calendar, Lock, Sparkles, TrendingDown, TrendingUp, Upload, X } from 'lucide-react';
import type { BloomState, StatsReport } from '../types/bloom';
import { fetchStats } from '../services/api';
import { CategoryIcon } from '../components/CategoryIcon';
import { formatMinutesShort, formatShortDate } from '../utils/format';

interface StatsPageProps {
  state: BloomState;
  busy: boolean;
  onImportIcs: (icsContent: string) => Promise<void>;
  onDisconnectCalendar: () => Promise<void>;
}

export function StatsPage({ state, busy, onImportIcs, onDisconnectCalendar }: StatsPageProps) {
  const [range, setRange] = useState<'day' | 'week' | 'month'>('week');
  const [report, setReport] = useState<StatsReport>(state.stats);
  const [loadingRange, setLoadingRange] = useState(false);
  const [calError, setCalError] = useState('');

  useEffect(() => {
    let active = true;
    setLoadingRange(true);
    fetchStats(range, state.profile.timezone)
      .then((data) => {
        if (active) setReport(data);
      })
      .catch(() => {
        // Keep current report on transient error
      })
      .finally(() => {
        if (active) setLoadingRange(false);
      });
    return () => {
      active = false;
    };
  }, [range, state.sessions, state.intentionsToday, state.profile.timezone, state.profile.calendarConnected]);

  const maxDayMinutes = Math.max(60, ...report.dailySeries.map((d) => d.totalMinutes));
  const categoryColorMap = new Map(state.categories.map((c) => [c.id, c.color]));

  // Build SVG Donut chart arcs
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setCalError('');
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await onImportIcs(text);
    } catch (err) {
      setCalError(err instanceof Error ? err.message : 'Could not import calendar file.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="stack-lg">
      <header className="page-header">
        <div>
          <h1 className="page-title">Time Insights</h1>
          <p className="page-subtitle">
            Understand where your hours actually go, compare trends, and reflect gently.
          </p>
        </div>

        <div className="tab-bar" role="tablist" aria-label="Timeframe">
          {(['day', 'week', 'month'] as const).map((r) => (
            <button
              key={r}
              id={`stats-range-${r}`}
              type="button"
              role="tab"
              aria-selected={range === r}
              className={`tab-btn ${range === r ? 'active' : ''}`}
              onClick={() => setRange(r)}
            >
              {r === 'day' ? 'Today' : r === 'week' ? '7 Days' : '30 Days'}
            </button>
          ))}
        </div>
      </header>

      {/* Top Metrics Strip */}
      <section className="grid-3" aria-label="Key summary metrics" style={{ opacity: loadingRange ? 0.72 : 1 }}>
        <div className="surface stack-sm">
          <span className="muted">Total Tracked</span>
          <strong className="font-display" style={{ fontSize: '2rem', color: 'var(--forest-900)' }}>
            {formatMinutesShort(report.totalMinutes)}
          </strong>
          <div className="row-gap" style={{ fontSize: '0.82rem' }}>
            {report.deltaPct !== null ? (
              <span className={`pill ${report.deltaMinutes >= 0 ? '' : 'pill-sample'}`}>
                {report.deltaMinutes >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                {report.deltaMinutes >= 0 ? '+' : ''}
                {report.deltaPct}% vs prior {range}
              </span>
            ) : (
              <span className="muted">Baseline period</span>
            )}
          </div>
        </div>

        <div className="surface stack-sm">
          <span className="muted">Daily Average &amp; Consistency</span>
          <strong className="font-display" style={{ fontSize: '2rem', color: 'var(--forest-900)' }}>
            {formatMinutesShort(report.dailyAverageMinutes)}
          </strong>
          <span className="muted">
            Tracked {report.activeDays} of {report.daysCount} {report.daysCount === 1 ? 'day' : 'days'} (
            {report.consistencyPct}%)
          </span>
        </div>

        <div className="surface stack-sm">
          <span className="muted">Peak Focus Window</span>
          <strong className="font-display" style={{ fontSize: '1.8rem', color: 'var(--forest-900)' }}>
            {report.peakFocusWindow || 'Not enough data'}
          </strong>
          <span className="muted">Based on Study &amp; Work sessions</span>
        </div>
      </section>

      {/* Category Breakdown Donut + Bars */}
      <div className="grid-2">
        <section className="surface stack-md" aria-label="Time by category">
          <h2 style={{ fontSize: '1.2rem' }}>Time by Category</h2>
          {report.categoryBreakdown.length === 0 ? (
            <div className="surface-sage" style={{ textAlign: 'center', padding: 28 }}>
              <p className="muted">No tracked sessions in this period yet.</p>
            </div>
          ) : (
            <div className="row-gap" style={{ alignItems: 'center', gap: 22 }}>
              <svg width="160" height="160" viewBox="0 0 160 160" style={{ flexShrink: 0 }} aria-label="Category time donut chart">
                <circle cx="80" cy="80" r={radius} fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="20" />
                {report.categoryBreakdown.map((item) => {
                  const slice = (item.minutes / Math.max(1, report.totalMinutes)) * circumference;
                  const dashArray = `${slice} ${circumference}`;
                  const dashOffset = -cumulativeOffset;
                  cumulativeOffset += slice;
                  return (
                    <circle
                      key={item.categoryId}
                      cx="80"
                      cy="80"
                      r={radius}
                      fill="none"
                      stroke={item.color}
                      strokeWidth="20"
                      strokeDasharray={dashArray}
                      strokeDashoffset={dashOffset}
                      transform="rotate(-90 80 80)"
                    />
                  );
                })}
                <text x="80" y="76" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="700">
                  {formatMinutesShort(report.totalMinutes)}
                </text>
                <text x="80" y="95" textAnchor="middle" fill="rgba(218,244,226,0.82)" fontSize="11">
                  tracked
                </text>
              </svg>

              <div className="stack-sm" style={{ flex: 1, minWidth: 180 }}>
                {report.categoryBreakdown.slice(0, 6).map((cat) => (
                  <div key={cat.categoryId} className="stack-sm" style={{ gap: 4 }}>
                    <div className="row-between" style={{ fontSize: '0.86rem' }}>
                      <span className="row-gap" style={{ gap: 7 }}>
                        <span
                          className="category-dot"
                          style={{ width: 24, height: 24, borderRadius: 7, background: cat.color }}
                        >
                          <CategoryIcon name={cat.icon} size={13} />
                        </span>
                        <strong>{cat.name}</strong>
                      </span>
                      <span className="mono muted">
                        {formatMinutesShort(cat.minutes)} ({cat.percentage}%)
                      </span>
                    </div>
                    <div className="progress-track" style={{ height: 7 }}>
                      <div
                        className="progress-fill"
                        style={{ width: `${cat.percentage}%`, background: cat.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Daily Activity Bar Chart */}
        <section className="surface stack-md" aria-label="Daily activity trend">
          <div className="row-between">
            <h2 style={{ fontSize: '1.2rem' }}>Daily Rhythm</h2>
            <span className="muted">Hours tracked per day</span>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${report.dailySeries.length}, minmax(0, 1fr))`,
              alignItems: 'end',
              gap: report.dailySeries.length > 10 ? 3 : 8,
              height: 190,
              paddingTop: 12,
            }}
          >
            {report.dailySeries.map((day) => {
              const barPct = Math.round((day.totalMinutes / maxDayMinutes) * 100);
              const entries = Object.entries(day.byCategory);
              return (
                <div
                  key={day.dateKey}
                  style={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                    gap: 6,
                  }}
                  title={`${formatShortDate(day.dateKey)}: ${formatMinutesShort(day.totalMinutes)}`}
                >
                  <div
                    style={{
                      width: '100%',
                      maxWidth: 34,
                      height: `${Math.max(day.totalMinutes > 0 ? 8 : 3, barPct)}%`,
                      borderRadius: '8px 8px 4px 4px',
                      overflow: 'hidden',
                      background: 'rgba(46,83,57,0.1)',
                      display: 'flex',
                      flexDirection: 'column-reverse',
                    }}
                  >
                    {entries.map(([cid, mins]) => (
                      <div
                        key={cid}
                        style={{
                          height: `${(mins / Math.max(1, day.totalMinutes)) * 100}%`,
                          background: categoryColorMap.get(cid) || '#558563',
                          width: '100%',
                        }}
                      />
                    ))}
                  </div>
                  {report.dailySeries.length <= 7 && (
                    <span className="muted" style={{ fontSize: '0.72rem' }}>
                      {formatShortDate(day.dateKey).split(',')[0]}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          {report.dailySeries.length > 7 && (
            <div className="row-between muted" style={{ fontSize: '0.75rem' }}>
              <span>{formatShortDate(report.dailySeries[0].dateKey)}</span>
              <span>{formatShortDate(report.dailySeries[report.dailySeries.length - 1].dateKey)}</span>
            </div>
          )}
        </section>
      </div>

      {/* Private Plan Adherence & Calendar Commitments */}
      <div className="grid-2">
        <section className="surface stack-md" aria-label="Private plan adherence score">
          <div className="row-between">
            <div>
              <h2 style={{ fontSize: '1.2rem' }}>Plan Adherence Score</h2>
              <p className="muted">Private by default—flexible unscheduled time never counts against you.</p>
            </div>
            <span className="pill">
              <Lock size={12} /> Private
            </span>
          </div>

          <div className="surface-sage row-between">
            <div>
              <span className="muted">Overall Score</span>
              <div className="font-display" style={{ fontSize: '2.2rem', fontWeight: 700, color: 'var(--forest-900)' }}>
                {report.adherence.overall !== null ? `${report.adherence.overall}%` : 'No plan data yet'}
              </div>
            </div>
            <div className="stack-sm" style={{ gap: 4, textAlign: 'right', fontSize: '0.82rem' }}>
              <span>
                Daily priorities (50%):{' '}
                <strong>
                  {report.adherence.prioritiesScore !== null
                    ? `${report.adherence.prioritiesScore}% (${report.adherence.prioritiesCompleted}/${report.adherence.prioritiesTotal})`
                    : 'Skipped'}
                </strong>
              </span>
              <span>
                Time vs intentions (20%):{' '}
                <strong>
                  {report.adherence.allocationScore !== null ? `${report.adherence.allocationScore}%` : 'Pending'}
                </strong>
              </span>
              <span>
                Calendar commitments (30%):{' '}
                <strong>
                  {report.adherence.calendarAvailable
                    ? `${report.adherence.calendarScore}%`
                    : 'Unavailable (not connected)'}
                </strong>
              </span>
            </div>
          </div>

          <div className="stack-sm">
            <h3 style={{ fontSize: '1rem' }}>Gentle Observations</h3>
            {report.observations.map((obs, idx) => (
              <div key={idx} className="row-gap" style={{ alignItems: 'flex-start', gap: 8 }}>
                <Sparkles size={15} color="#9ff0b6" style={{ marginTop: 3, flexShrink: 0 }} />
                <p style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>{obs}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Private Read-Only Calendar Integration */}
        <section className="surface stack-md" aria-label="Private calendar commitments">
          <div className="row-between">
            <div className="row-gap">
              <Calendar size={20} color="#9ff0b6" />
              <div>
                <h2 style={{ fontSize: '1.2rem' }}>Calendar Commitments</h2>
                <p className="muted">Read-only import · Never modifies your calendar or shares with friends.</p>
              </div>
            </div>
            {state.profile.calendarConnected && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={busy}
                onClick={() => void onDisconnectCalendar()}
              >
                <X size={14} /> Disconnect
              </button>
            )}
          </div>

          {calError && <div className="error-banner">{calError}</div>}

          <div className="surface-sage stack-sm">
            <p style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
              Export an <code>.ics</code> file from Google Calendar or Apple Calendar to compare fixed commitments alongside your tracked reality. Bloom never invents calendar events or penalizes unconnected days.
            </p>
            <label className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start', cursor: 'pointer' }}>
              <Upload size={14} />
              Import Read-Only .ics File
              <input
                type="file"
                accept=".ics,text/calendar"
                style={{ display: 'none' }}
                onChange={(e) => void handleFileUpload(e)}
              />
            </label>
          </div>

          {state.intentionsToday.calendarEvents.length > 0 ? (
            <div className="stack-sm">
              <strong style={{ fontSize: '0.88rem' }}>Today&apos;s Private Commitments</strong>
              {state.intentionsToday.calendarEvents.map((ev) => (
                <div key={ev.id} className="timeline-row">
                  <span>{ev.title}</span>
                  <span className="pill pill-river">Fixed</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted" style={{ fontSize: '0.84rem' }}>
              No calendar commitments imported for today. Bloom works fully without a calendar connected.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
