import { useState } from 'react';
import { Award, Download, Lock, Plus, Shield, Sparkles, Trash2 } from 'lucide-react';
import type { BloomState, PrivacySettings } from '../types/bloom';
import { AvatarSvg } from '../components/AvatarSvg';
import { AVAILABLE_CATEGORY_ICONS, CategoryIcon } from '../components/CategoryIcon';

interface ProfilePageProps {
  state: BloomState;
  busy: boolean;
  onUpdateProfile: (payload: {
    displayName?: string;
    bio?: string;
    timezone?: string;
    avatar?: Partial<{ skinTone: string; hairStyle: string; hairColor: string }>;
    privacy?: Partial<PrivacySettings>;
  }) => Promise<void>;
  onEquipCosmetic: (id: string, equipped: boolean) => Promise<void>;
  onClaimAchievement: (id: string) => Promise<void>;
  onCreateCategory: (payload: {
    name: string;
    icon: string;
    color: string;
    dailyGoalMinutes: number;
  }) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
}

const SKIN_TONES = ['#F7DBC4', '#E8C5A5', '#D2A17E', '#AE7A56', '#7B5035'];
const HAIR_COLORS = ['#231E1C', '#4A3525', '#8C5E3C', '#C49A5A', '#738479'];
const CATEGORY_COLORS = ['#3E6B48', '#4A6E7D', '#5F8D4E', '#C27D38', '#B86B52', '#7D6A8A', '#8C7A5B', '#546685'];
const COMMON_TIMEZONES = [
  'America/Los_Angeles',
  'America/Denver',
  'America/Chicago',
  'America/New_York',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Tokyo',
  'Asia/Seoul',
  'Asia/Singapore',
  'Australia/Sydney',
  'UTC',
];

export function ProfilePage({
  state,
  busy,
  onUpdateProfile,
  onEquipCosmetic,
  onClaimAchievement,
  onCreateCategory,
  onDeleteCategory,
}: ProfilePageProps) {
  const { profile, inventory, achievements, categories, xpTransactions } = state;

  const [nameDraft, setNameDraft] = useState(profile.displayName);
  const [bioDraft, setBioDraft] = useState(profile.bio);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('Leaf');
  const [newCatColor, setNewCatColor] = useState('#3E6B48');
  const [newCatGoal, setNewCatGoal] = useState(30);

  const avatarItems = inventory.filter((i) => i.kind === 'avatar');
  const trophies = inventory.filter((i) => i.kind === 'trophy');

  const handleSaveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateProfile({ displayName: nameDraft, bio: bioDraft });
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await onCreateCategory({
      name: newCatName.trim(),
      icon: newCatIcon,
      color: newCatColor,
      dailyGoalMinutes: newCatGoal,
    });
    setNewCatName('');
  };

  return (
    <div className="stack-lg">
      <header className="page-header">
        <div>
          <h1 className="page-title">Profile &amp; Settings</h1>
          <p className="page-subtitle">
            Customize your explorer, equip unlocked cosmetics, manage categories, and control privacy.
          </p>
        </div>
        <a href="/api/export" className="btn btn-secondary btn-sm" style={{ textDecoration: 'none' }}>
          <Download size={15} />
          Export Data (JSON)
        </a>
      </header>

      {/* Identity & Level Overview */}
      <div className="grid-2">
        <section className="surface stack-md" aria-label="Identity and progression">
          <div className="row-gap" style={{ gap: 18 }}>
            <AvatarSvg avatar={profile.avatar} size={92} />
            <div className="stack-sm" style={{ flex: 1, minWidth: 180 }}>
              <div>
                <h2 style={{ fontSize: '1.45rem' }}>{profile.displayName}</h2>
                <p className="muted">
                  Level {profile.levelInfo.level} · {profile.levelInfo.title}
                </p>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${profile.levelInfo.progressPct}%` }} />
              </div>
              <div className="row-between muted" style={{ fontSize: '0.8rem' }}>
                <strong>{profile.totalXp} Total XP</strong>
                <span>
                  {profile.levelInfo.isMaxLevel
                    ? 'Bloom Legend achieved'
                    : `${profile.levelInfo.neededForNext} XP to next level`}
                </span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveIdentity} className="stack-sm">
            <div className="field">
              <label htmlFor="profile-name">Display name</label>
              <input
                id="profile-name"
                className="input"
                maxLength={60}
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="profile-bio">Personal motto</label>
              <input
                id="profile-bio"
                className="input"
                maxLength={200}
                value={bioDraft}
                onChange={(e) => setBioDraft(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="profile-tz">Time zone (used for midnight boundaries &amp; weekly resets)</label>
              <select
                id="profile-tz"
                className="select"
                value={profile.timezone}
                onChange={(e) => void onUpdateProfile({ timezone: e.target.value })}
              >
                {Array.from(new Set([profile.timezone, ...COMMON_TIMEZONES])).map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start' }} disabled={busy}>
              Save Profile
            </button>
          </form>
        </section>

        {/* Avatar Wardrobe & Appearance */}
        <section className="surface stack-md" aria-label="Avatar customization">
          <h2 style={{ fontSize: '1.2rem' }}>Avatar Studio &amp; Wardrobe</h2>

          <div className="row-between">
            <span className="muted">Skin tone</span>
            <div className="row-gap" style={{ gap: 8 }}>
              {SKIN_TONES.map((tone) => (
                <button
                  key={tone}
                  type="button"
                  aria-label={`Select skin tone ${tone}`}
                  onClick={() => void onUpdateProfile({ avatar: { skinTone: tone } })}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    background: tone,
                    border: profile.avatar.skinTone === tone ? '3px solid var(--forest-800)' : '1px solid var(--border-strong)',
                  }}
                />
              ))}
            </div>
          </div>

          <div className="row-between">
            <span className="muted">Hair color</span>
            <div className="row-gap" style={{ gap: 8 }}>
              {HAIR_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Select hair color ${color}`}
                  onClick={() => void onUpdateProfile({ avatar: { hairColor: color } })}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    background: color,
                    border: profile.avatar.hairColor === color ? '3px solid var(--amber-500)' : '1px solid var(--border-strong)',
                  }}
                />
              ))}
            </div>
          </div>

          <div className="stack-sm">
            <strong style={{ fontSize: '0.9rem' }}>Unlocked &amp; Unlockable Cosmetics</strong>
            {avatarItems.map((item) => (
              <div key={item.id} className="timeline-row">
                <div>
                  <strong style={{ fontSize: '0.9rem' }}>{item.name}</strong>
                  <p className="muted" style={{ fontSize: '0.78rem' }}>
                    {item.unlocked ? item.description : item.unlockHint}
                  </p>
                </div>
                {item.unlocked ? (
                  <button
                    type="button"
                    className={`btn btn-sm ${item.equipped ? 'btn-primary' : 'btn-secondary'}`}
                    disabled={busy}
                    onClick={() => void onEquipCosmetic(item.id, !item.equipped)}
                  >
                    {item.equipped ? 'Equipped' : 'Equip'}
                  </button>
                ) : (
                  <span className="pill pill-muted">
                    <Lock size={12} /> Locked
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Achievements & Trophies */}
      <section className="surface stack-md" aria-label="Achievements and trophies">
        <div className="row-between">
          <div>
            <h2 style={{ fontSize: '1.25rem' }}>Achievements &amp; Trophies</h2>
            <p className="muted">Milestones evaluated directly from your tracked routines.</p>
          </div>
          <span className="pill pill-amber">
            <Award size={14} /> {achievements.filter((a) => a.unlocked).length} / {achievements.length} unlocked
          </span>
        </div>

        <div className="grid-2">
          {achievements.map((ach) => (
            <div key={ach.id} className="timeline-row" style={{ alignItems: 'flex-start' }}>
              <div className="row-gap" style={{ alignItems: 'flex-start', flex: 1 }}>
                <span
                  className="category-dot"
                  style={{
                    background: ach.unlocked ? 'var(--forest-700)' : 'rgba(115,132,121,0.35)',
                    width: 38,
                    height: 38,
                  }}
                >
                  <CategoryIcon name={ach.icon} size={18} />
                </span>
                <div className="stack-sm" style={{ gap: 4, flex: 1 }}>
                  <div className="row-between">
                    <strong>{ach.title}</strong>
                    <span className="pill pill-amber">+{ach.xpReward} XP</span>
                  </div>
                  <p className="muted" style={{ fontSize: '0.8rem' }}>{ach.description}</p>
                  <div className="progress-track" style={{ height: 6 }}>
                    <div className="progress-fill" style={{ width: `${ach.progressPct}%` }} />
                  </div>
                  <div className="row-between" style={{ fontSize: '0.76rem' }}>
                    <span className="muted">
                      {Math.min(ach.progress, ach.target)} / {ach.target}
                    </span>
                    {ach.claimed ? (
                      <span className="pill">Claimed</span>
                    ) : ach.unlocked ? (
                      <button
                        type="button"
                        className="btn btn-amber btn-sm"
                        disabled={busy}
                        onClick={() => void onClaimAchievement(ach.id)}
                      >
                        <Sparkles size={13} /> Claim
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {trophies.length > 0 && (
          <div className="surface-sage row-between">
            <div>
              <strong>Weekly Podium Keepsakes</strong>
              <p className="muted" style={{ fontSize: '0.82rem' }}>
                {trophies.map((t) => t.name).join(' · ')}
              </p>
            </div>
            <span className="pill pill-sample">Placeable in World</span>
          </div>
        )}
      </section>

      {/* Custom Activity Categories + Privacy Controls */}
      <div className="grid-2">
        <section className="surface stack-md" aria-label="Manage activity categories">
          <h2 style={{ fontSize: '1.2rem' }}>Activity Categories</h2>
          <form onSubmit={handleAddCategory} className="stack-sm">
            <div className="row-gap" style={{ flexWrap: 'nowrap' }}>
              <input
                type="text"
                className="input"
                placeholder="New custom activity (e.g., Reading, Music)"
                maxLength={40}
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy || !newCatName.trim()}>
                <Plus size={14} /> Add
              </button>
            </div>
            <div className="row-gap" style={{ justifyContent: 'space-between' }}>
              <select
                className="select"
                style={{ width: 'auto', minWidth: 130 }}
                aria-label="Category icon"
                value={newCatIcon}
                onChange={(e) => setNewCatIcon(e.target.value)}
              >
                {AVAILABLE_CATEGORY_ICONS.map((ic) => (
                  <option key={ic} value={ic}>
                    {ic}
                  </option>
                ))}
              </select>
              <div className="row-gap" style={{ gap: 6 }}>
                {CATEGORY_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Color ${c}`}
                    onClick={() => setNewCatColor(c)}
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      background: c,
                      border: newCatColor === c ? '2.5px solid var(--forest-900)' : 'none',
                    }}
                  />
                ))}
              </div>
              <input
                type="number"
                className="input"
                style={{ width: 92 }}
                min={0}
                max={720}
                title="Daily goal (minutes)"
                value={newCatGoal}
                onChange={(e) => setNewCatGoal(Number(e.target.value))}
              />
            </div>
          </form>

          <div className="stack-sm" style={{ maxHeight: 280, overflowY: 'auto' }}>
            {categories.map((cat) => (
              <div key={cat.id} className="timeline-row" style={{ padding: '9px 12px' }}>
                <div className="row-gap">
                  <span className="category-dot" style={{ background: cat.color, width: 28, height: 28 }}>
                    <CategoryIcon name={cat.icon} size={14} />
                  </span>
                  <strong>{cat.name}</strong>
                  {cat.dailyGoalMinutes > 0 && (
                    <span className="muted" style={{ fontSize: '0.78rem' }}>
                      Goal: {cat.dailyGoalMinutes}m/day
                    </span>
                  )}
                </div>
                {cat.isDefault ? (
                  <span className="pill pill-muted">Starter</span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    aria-label={`Delete ${cat.name}`}
                    onClick={() => void onDeleteCategory(cat.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Privacy & XP Ledger */}
        <div className="stack-md">
          <section className="surface stack-sm" aria-label="Privacy settings">
            <div className="row-gap">
              <Shield size={18} color="#9ff0b6" />
              <h2 style={{ fontSize: '1.2rem' }}>Privacy Controls</h2>
            </div>
            <p className="muted">
              Activity history, exact durations, schedules, adherence scores, and calendar events are always private.
            </p>

            <div className="toggle-row">
              <div>
                <strong>Share live activity status</strong>
                <p className="muted" style={{ fontSize: '0.8rem' }}>Default is off. Friends see your active category only when on.</p>
              </div>
              <button
                type="button"
                className={`toggle-btn ${profile.privacy.shareLiveStatus ? 'on' : ''}`}
                aria-pressed={profile.privacy.shareLiveStatus}
                onClick={() =>
                  void onUpdateProfile({
                    privacy: { shareLiveStatus: !profile.privacy.shareLiveStatus },
                  })
                }
              >
                <span className="toggle-knob" />
              </button>
            </div>

            <div className="toggle-row">
              <div>
                <strong>Share weekly XP on leaderboard</strong>
                <p className="muted" style={{ fontSize: '0.8rem' }}>Show only your username, avatar, rank, and weekly XP.</p>
              </div>
              <button
                type="button"
                className={`toggle-btn ${profile.privacy.shareWeeklyXp ? 'on' : ''}`}
                aria-pressed={profile.privacy.shareWeeklyXp}
                onClick={() =>
                  void onUpdateProfile({
                    privacy: { shareWeeklyXp: !profile.privacy.shareWeeklyXp },
                  })
                }
              >
                <span className="toggle-knob" />
              </button>
            </div>

            <div className="toggle-row">
              <div>
                <strong>Presence mode</strong>
                <p className="muted" style={{ fontSize: '0.8rem' }}>Hide status or appear offline anytime.</p>
              </div>
              <select
                className="select"
                style={{ width: 'auto' }}
                value={profile.privacy.statusMode}
                onChange={(e) =>
                  void onUpdateProfile({
                    privacy: { statusMode: e.target.value as PrivacySettings['statusMode'] },
                  })
                }
              >
                <option value="online">Online</option>
                <option value="hidden">Hidden</option>
                <option value="offline">Offline</option>
              </select>
            </div>
          </section>

          <section className="surface stack-sm" aria-label="XP transaction ledger">
            <h2 style={{ fontSize: '1.15rem' }}>Recent XP Ledger</h2>
            {xpTransactions.length === 0 ? (
              <p className="muted">Complete a session (2+ minutes) or claim a mission to start your auditable XP history.</p>
            ) : (
              <div className="stack-sm" style={{ maxHeight: 220, overflowY: 'auto' }}>
                {xpTransactions.slice(0, 10).map((tx) => (
                  <div key={tx.id} className="row-between" style={{ fontSize: '0.84rem', padding: '6px 0', borderBottom: '1px solid var(--border-soft)' }}>
                    <span>{tx.reason}</span>
                    <strong className="mono" style={{ color: 'var(--forest-700)' }}>
                      +{tx.amount} XP
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
