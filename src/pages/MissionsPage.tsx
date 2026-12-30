import { useState } from 'react';
import { CheckCircle2, Gift, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { BloomState, Mission } from '../types/bloom';

interface MissionsPageProps {
  state: BloomState;
  busy: boolean;
  onClaimMission: (id: string) => Promise<void>;
  onUpdateTarget: (id: string, targetValue: number) => Promise<void>;
}

export function MissionsPage({ state, busy, onClaimMission, onUpdateTarget }: MissionsPageProps) {
  const { missions, inventory, profile } = state;
  const [editingMissionId, setEditingMissionId] = useState<string | null>(null);
  const [targetDraft, setTargetDraft] = useState<number>(30);

  const inventoryMap = new Map(inventory.map((i) => [i.id, i]));

  const dailyActive = missions.filter((m) => m.scope === 'daily' && !m.claimed);
  const weeklyActive = missions.filter((m) => m.scope === 'weekly' && !m.claimed);
  const completedMissions = missions.filter((m) => m.claimed);
  const recentUnlocks = inventory.filter((i) => i.unlocked && i.unlockedAt).slice(0, 6);

  const renderMissionCard = (m: Mission) => {
    const rewardItem = m.cosmeticRewardId ? inventoryMap.get(m.cosmeticRewardId) : null;
    const isEditing = editingMissionId === m.id;

    return (
      <article key={m.id} className="surface-elevated stack-sm">
        <div className="row-between">
          <div className="row-gap" style={{ gap: 8 }}>
            <span className={`pill ${m.scope === 'weekly' ? 'pill-river' : ''}`}>
              {m.scope === 'daily' ? 'Daily' : 'Weekly'}
            </span>
            <span className="pill pill-amber">+{m.xpReward} XP</span>
            {rewardItem && (
              <span className="pill pill-sample">
                <Gift size={12} /> {rewardItem.name}
              </span>
            )}
          </div>
          {!m.claimed && !isEditing && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setEditingMissionId(m.id);
                setTargetDraft(m.targetValue);
              }}
              title="Customize goal target"
            >
              <SlidersHorizontal size={14} />
              Goal
            </button>
          )}
        </div>

        <div>
          <h3 style={{ fontSize: '1.1rem' }}>{m.title}</h3>
          <p className="muted" style={{ marginTop: 2 }}>{m.description}</p>
        </div>

        {isEditing && (
          <form
            className="row-gap"
            onSubmit={async (e) => {
              e.preventDefault();
              await onUpdateTarget(m.id, targetDraft);
              setEditingMissionId(null);
            }}
          >
            <input
              type="number"
              className="input"
              style={{ maxWidth: 110 }}
              min={1}
              max={m.unit === 'min' ? 720 : m.unit === 'days' ? 7 : 12}
              value={targetDraft}
              onChange={(e) => setTargetDraft(Number(e.target.value))}
            />
            <span className="muted">{m.unit}</span>
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
              Save
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setEditingMissionId(null)}
            >
              Cancel
            </button>
          </form>
        )}

        <div className="stack-sm" style={{ gap: 6 }}>
          <div className="row-between" style={{ fontSize: '0.84rem' }}>
            <span className="muted">Progress</span>
            <strong className="mono">
              {m.currentValue} / {m.targetValue} {m.unit} ({m.progressPct}%)
            </strong>
          </div>
          <div className="progress-track">
            <div
              className={`progress-fill ${m.completed ? 'progress-fill-amber' : ''}`}
              style={{ width: `${m.progressPct}%` }}
            />
          </div>
        </div>

        <div className="row-between" style={{ marginTop: 4 }}>
          {m.claimed ? (
            <span className="pill" style={{ background: 'var(--forest-100)' }}>
              <CheckCircle2 size={14} /> Claimed
            </span>
          ) : m.completed ? (
            <button
              id={`claim-mission-${m.id}`}
              type="button"
              className="btn btn-amber btn-sm"
              disabled={busy}
              onClick={() => void onClaimMission(m.id)}
            >
              <Sparkles size={14} />
              Claim +{m.xpReward} XP {rewardItem && !rewardItem.unlocked ? `& ${rewardItem.name}` : ''}
            </button>
          ) : (
            <span className="muted" style={{ fontSize: '0.82rem' }}>
              Keep tracking on Home to complete
            </span>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="stack-lg">
      <header className="page-header">
        <div>
          <h1 className="page-title">Missions &amp; Rewards</h1>
          <p className="page-subtitle">
            Achievable daily and weekly rhythms that reward balance—never burnout.
          </p>
        </div>
        <div className="row-gap">
          <span className="pill">Day: {state.dayKey}</span>
          <span className="pill pill-amber">
            Lv. {profile.levelInfo.level} · {profile.totalXp} XP
          </span>
        </div>
      </header>

      <section className="stack-md" aria-label="Daily missions">
        <div className="row-between">
          <h2 style={{ fontSize: '1.3rem' }}>Daily Missions</h2>
          <span className="muted">{dailyActive.length} active today</span>
        </div>
        {dailyActive.length === 0 ? (
          <div className="surface-sage">
            <strong>All daily missions completed!</strong> You&apos;ve earned every daily reward for {state.dayKey}.
          </div>
        ) : (
          <div className="grid-2">{dailyActive.map(renderMissionCard)}</div>
        )}
      </section>

      <section className="stack-md" aria-label="Weekly missions">
        <div className="row-between">
          <h2 style={{ fontSize: '1.3rem' }}>Weekly Missions</h2>
          <span className="muted">Week starting {state.weekKey}</span>
        </div>
        {weeklyActive.length === 0 ? (
          <div className="surface-sage">
            <strong>Every weekly mission is complete!</strong> Enjoy your newly unlocked island keepsakes.
          </div>
        ) : (
          <div className="grid-2">{weeklyActive.map(renderMissionCard)}</div>
        )}
      </section>

      <div className="grid-2">
        <section className="surface stack-md" aria-label="Completed missions">
          <h2 style={{ fontSize: '1.2rem' }}>Completed This Period</h2>
          {completedMissions.length === 0 ? (
            <p className="muted">Completed missions will appear here once claimed.</p>
          ) : (
            <div className="stack-sm">
              {completedMissions.map((m) => (
                <div key={m.id} className="timeline-row">
                  <div>
                    <strong>{m.title}</strong>
                    <p className="muted" style={{ fontSize: '0.8rem' }}>
                      {m.scope === 'daily' ? 'Daily' : 'Weekly'} · +{m.xpReward} XP earned
                    </p>
                  </div>
                  <span className="pill">
                    <CheckCircle2 size={14} /> Claimed
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="surface stack-md" aria-label="Unlocked cosmetic rewards">
          <h2 style={{ fontSize: '1.2rem' }}>Unlocked Keepsakes</h2>
          <div className="stack-sm">
            {recentUnlocks.map((item) => (
              <div key={item.id} className="timeline-row">
                <div>
                  <strong>{item.name}</strong>
                  <p className="muted" style={{ fontSize: '0.8rem' }}>{item.description}</p>
                </div>
                <span className="pill pill-sample">{item.kind}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
