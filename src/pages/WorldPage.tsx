import { useState } from 'react';
import {
  Eye,
  EyeOff,
  Heart,
  Lock,
  Palette,
  Sparkles,
  Trophy,
  UserPlus,
} from 'lucide-react';
import type { BloomState, CosmeticItem, PrivacySettings, WorldFriend } from '../types/bloom';
import { AvatarSvg } from '../components/AvatarSvg';
import { DecorationSvg } from '../components/IslandIllustrations';

interface WorldPageProps {
  state: BloomState;
  busy: boolean;
  onUpdatePrivacy: (privacy: Partial<PrivacySettings>) => Promise<void>;
  onUpdateInventory: (
    id: string,
    payload: { placed?: boolean; x?: number; y?: number }
  ) => Promise<void>;
  onEncourageFriend: (id: string) => Promise<void>;
  onAddFriend: (payload: {
    name: string;
    handle?: string;
    shareWeeklyXp?: boolean;
    shareLiveStatus?: boolean;
  }) => Promise<void>;
}

const FRIEND_SLOTS = [
  { left: '19%', top: '26%' },
  { left: '81%', top: '25%' },
  { left: '18%', top: '76%' },
  { left: '82%', top: '75%' },
  { left: '50%', top: '16%' },
  { left: '50%', top: '86%' },
];

export function WorldPage({
  state,
  busy,
  onUpdatePrivacy,
  onUpdateInventory,
  onEncourageFriend,
  onAddFriend,
}: WorldPageProps) {
  const { profile, inventory, friends, leaderboard, activeSession, categories } = state;

  const [panelTab, setPanelTab] = useState<'inspect' | 'decorate' | 'leaderboard'>('inspect');
  const [selectedId, setSelectedId] = useState<'self' | string>('self');
  const [movingItemId, setMovingItemId] = useState<string | null>(null);
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [friendName, setFriendName] = useState('');
  const [friendHandle, setFriendHandle] = useState('');
  const [friendShareLive, setFriendShareLive] = useState(false);

  const islandItems = inventory.filter((i) => i.kind === 'island' || i.kind === 'trophy');
  const placedItems = islandItems.filter((i) => i.unlocked && i.placed);

  const activeCategoryName = activeSession
    ? categories.find((c) => c.id === activeSession.categoryId)?.name || null
    : null;

  // Respect live-status privacy visually when previewing what friends see
  const publicActivityHint =
    profile.privacy.shareLiveStatus && profile.privacy.statusMode === 'online'
      ? activeCategoryName
      : null;

  const selectedFriend: WorldFriend | null =
    selectedId === 'self' ? null : friends.find((f) => f.id === selectedId) || null;

  const handleIslandClick = async (e: React.MouseEvent<HTMLDivElement>) => {
    if (panelTab !== 'decorate' || !movingItemId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    const itemId = movingItemId;
    setMovingItemId(null);
    await onUpdateInventory(itemId, { placed: true, x, y });
  };

  const handleCreateFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendName.trim()) return;
    await onAddFriend({
      name: friendName.trim(),
      handle: friendHandle.trim() || undefined,
      shareWeeklyXp: true,
      shareLiveStatus: friendShareLive,
    });
    setFriendName('');
    setFriendHandle('');
    setShowAddFriend(false);
  };

  return (
    <div className="stack-lg">
      <header className="page-header">
        <div>
          <h1 className="page-title">Bloom World</h1>
          <p className="page-subtitle">
            Your cozy island grows alongside your routines. Tap any island to visit or customize.
          </p>
        </div>

        <div className="row-gap">
          <div className="tab-bar" role="tablist" aria-label="World view controls">
            <button
              type="button"
              role="tab"
              aria-selected={panelTab === 'inspect'}
              className={`tab-btn ${panelTab === 'inspect' ? 'active' : ''}`}
              onClick={() => {
                setPanelTab('inspect');
                setMovingItemId(null);
              }}
            >
              Explore
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={panelTab === 'decorate'}
              className={`tab-btn ${panelTab === 'decorate' ? 'active' : ''}`}
              onClick={() => {
                setSelectedId('self');
                setPanelTab('decorate');
              }}
            >
              <Palette size={14} style={{ marginRight: 5, verticalAlign: '-2px' }} />
              Decorate
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={panelTab === 'leaderboard'}
              className={`tab-btn ${panelTab === 'leaderboard' ? 'active' : ''}`}
              onClick={() => {
                setPanelTab('leaderboard');
                setMovingItemId(null);
              }}
            >
              <Trophy size={14} style={{ marginRight: 5, verticalAlign: '-2px' }} />
              Weekly Board
            </button>
          </div>
          <button
            id="btn-add-friend"
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowAddFriend(true)}
          >
            <UserPlus size={15} />
            Add Friend
          </button>
        </div>
      </header>

      {/* Own Live Activity Privacy Bar */}
      <div className="surface-sage row-between" style={{ padding: '14px 18px' }}>
        <div className="row-gap">
          {profile.privacy.shareLiveStatus && profile.privacy.statusMode === 'online' ? (
            <Eye size={18} color="#2E5339" />
          ) : (
            <EyeOff size={18} color="#738479" />
          )}
          <div>
            <strong style={{ fontSize: '0.92rem' }}>
              Your live status:{' '}
              {!profile.privacy.shareLiveStatus
                ? 'Private (Off by default)'
                : profile.privacy.statusMode === 'online'
                  ? `Sharing with friends${activeCategoryName ? ` · ${activeCategoryName}` : ' · Idle'}`
                  : profile.privacy.statusMode === 'hidden'
                    ? 'Hidden'
                    : 'Appearing Offline'}
            </strong>
            <p className="muted" style={{ fontSize: '0.8rem' }}>
              When off, friends never see your current activity or infer it from your avatar.
            </p>
          </div>
        </div>
        <div className="row-gap">
          <button
            type="button"
            className={`btn btn-sm ${profile.privacy.shareLiveStatus ? 'btn-primary' : 'btn-secondary'}`}
            disabled={busy}
            onClick={() =>
              void onUpdatePrivacy({
                shareLiveStatus: !profile.privacy.shareLiveStatus,
                statusMode: !profile.privacy.shareLiveStatus ? 'online' : 'hidden',
              })
            }
          >
            {profile.privacy.shareLiveStatus ? 'Turn Sharing Off' : 'Share Live Activity'}
          </button>
        </div>
      </div>

      <div className="world-layout">
        {/* Photorealistic Interactive Forest Island & Waterfall Archipelago */}
        <section className="world-stage" aria-label="Interactive island archipelago">
          <img
            src="/bloom-world-island.jpg"
            alt="Vibrant emerald forest island with waterfall and surrounding lake islands"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: 'saturate(1.2) contrast(1.04)',
              pointerEvents: 'none',
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'radial-gradient(circle at 50% 50%, rgba(255,255,255,0) 42%, rgba(12, 42, 24, 0.28) 100%)',
              pointerEvents: 'none',
            }}
          />

          {/* Centerpiece: Interactive Sunlit Meadow Clearing on Your Real Emerald Island */}
          <div
            role="button"
            tabIndex={0}
            aria-label="Your personal Bloom island"
            onClick={(e) => {
              setSelectedId('self');
              if (panelTab === 'decorate' && movingItemId) {
                void handleIslandClick(e);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setSelectedId('self');
            }}
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              transform: 'translate(-50%, -50%)',
              width: 'min(420px, 76%)',
              aspectRatio: '1.3 / 1',
              borderRadius: '44%',
              border: selectedId === 'self' ? '2.5px dashed rgba(255, 252, 235, 0.85)' : '2px solid transparent',
              boxShadow: selectedId === 'self' ? '0 0 28px rgba(255, 252, 235, 0.25)' : 'none',
              cursor: panelTab === 'decorate' && movingItemId ? 'crosshair' : 'pointer',
              zIndex: 10,
            }}
          >
            {/* Placed Decorations right on the real sunlit meadow clearing */}
            {placedItems.map((item) => (
              <div
                key={item.id}
                className={`decor-spot ${panelTab === 'decorate' ? 'editable' : ''}`}
                style={{
                  left: `${item.x}%`,
                  top: `${item.y}%`,
                  filter: 'drop-shadow(0 6px 8px rgba(10, 32, 16, 0.45))',
                }}
                title={panelTab === 'decorate' ? `Click to reposition ${item.name}` : item.name}
                onClick={(ev) => {
                  if (panelTab === 'decorate') {
                    ev.stopPropagation();
                    setMovingItemId(item.id);
                  }
                }}
              >
                <DecorationSvg kind={item.icon} size={44} />
              </div>
            ))}

            {/* User Avatar standing in the island meadow */}
            <div
              style={{
                position: 'absolute',
                left: '48%',
                top: '48%',
                transform: 'translate(-50%, -54%)',
                pointerEvents: 'none',
                filter: 'drop-shadow(0 8px 12px rgba(10, 32, 16, 0.48))',
              }}
            >
              <AvatarSvg avatar={profile.avatar} size={62} activityHint={publicActivityHint} />
            </div>

            {/* Island Title Pill */}
            <div
              style={{
                position: 'absolute',
                left: '50%',
                bottom: '4px',
                transform: 'translateX(-50%)',
              }}
            >
              <span className="island-label">
                <Sparkles size={13} color="#D48A2E" />
                {profile.displayName} · Lv. {profile.levelInfo.level}
              </span>
            </div>
          </div>

          {/* Friends' Islands anchored cleanly around the emerald lake archipelago */}
          {friends.slice(0, FRIEND_SLOTS.length).map((friend, idx) => {
            const slot = FRIEND_SLOTS[idx];
            const isSelected = selectedId === friend.id;
            return (
              <button
                key={friend.id}
                id={`friend-island-${friend.id}`}
                type="button"
                className={`island-node ${isSelected ? 'selected' : ''}`}
                style={{ left: slot.left, top: slot.top, zIndex: 12 }}
                onClick={() => {
                  setSelectedId(friend.id);
                  if (panelTab === 'decorate') setPanelTab('inspect');
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 4,
                    padding: '8px 12px',
                    borderRadius: 20,
                    background: isSelected
                      ? 'rgba(28, 92, 47, 0.92)'
                      : 'rgba(250, 253, 247, 0.88)',
                    backdropFilter: 'blur(10px)',
                    border: isSelected
                      ? '2px solid #fff9d6'
                      : '1.5px solid rgba(255, 255, 255, 0.72)',
                    boxShadow: '0 8px 22px rgba(10, 32, 16, 0.34)',
                  }}
                >
                  <AvatarSvg
                    avatar={friend.avatar}
                    size={46}
                    activityHint={friend.currentActivityName}
                  />
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: isSelected ? '#ffffff' : 'var(--forest-900)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {friend.currentActivityName ? <span className="live-dot" /> : null}
                    {friend.name.split(' ')[0]}
                  </span>
                </div>
              </button>
            );
          })}

          {panelTab === 'decorate' && movingItemId && (
            <div
              style={{
                position: 'absolute',
                top: 14,
                left: '50%',
                transform: 'translateX(-50%)',
                background: 'var(--forest-900)',
                color: '#FCF9F2',
                padding: '8px 16px',
                borderRadius: 'var(--radius-pill)',
                fontSize: '0.84rem',
                fontWeight: 600,
                zIndex: 20,
              }}
            >
              Click anywhere on your green island to place this decoration
            </div>
          )}
        </section>

        {/* Right Side Panel: Inspector / Decorator / Weekly Leaderboard */}
        <aside className="surface stack-md" aria-label="Island details panel">
          {panelTab === 'leaderboard' ? (
            <div className="stack-md">
              <div className="row-between">
                <div>
                  <h2 style={{ fontSize: '1.2rem' }}>Weekly XP Board</h2>
                  <p className="muted">Monday–Sunday · Shows weekly XP &amp; rank only.</p>
                </div>
                <span className="pill pill-amber">Week of {state.weekKey}</span>
              </div>

              <div className="stack-sm">
                {leaderboard.map((entry) => (
                  <div
                    key={entry.id}
                    className="timeline-row"
                    style={{
                      background: entry.isSelf ? 'var(--bg-sage-tint)' : 'var(--bg-elevated)',
                      borderColor: entry.isSelf ? 'var(--forest-500)' : 'var(--border-soft)',
                    }}
                  >
                    <div className="row-gap">
                      <span
                        className={`pill ${entry.rank === 1 ? 'pill-amber' : ''}`}
                        style={{ minWidth: 32, justifyContent: 'center' }}
                      >
                        #{entry.rank}
                      </span>
                      <AvatarSvg avatar={entry.avatar} size={38} />
                      <div>
                        <div className="row-gap" style={{ gap: 6 }}>
                          <strong>{entry.name}</strong>
                          {entry.isSelf && <span className="pill">You</span>}
                          {entry.isSample && <span className="pill pill-sample">Sample</span>}
                        </div>
                        <span className="muted" style={{ fontSize: '0.78rem' }}>
                          Lv. {entry.level} · {entry.handle}
                        </span>
                      </div>
                    </div>
                    <strong className="mono" style={{ color: 'var(--forest-800)' }}>
                      {entry.weeklyXp} XP
                    </strong>
                  </div>
                ))}
              </div>
              <p className="muted" style={{ fontSize: '0.8rem' }}>
                Private activity histories, schedules, and Calendar data are never exposed on the leaderboard.
              </p>
            </div>
          ) : panelTab === 'decorate' ? (
            <div className="stack-md">
              <div>
                <h2 style={{ fontSize: '1.2rem' }}>Decorate Your Island</h2>
                <p className="muted">
                  Place unlocked keepsakes on your island or tap &ldquo;Move&rdquo; to reposition them.
                </p>
              </div>
              <div className="stack-sm" style={{ maxHeight: 430, overflowY: 'auto' }}>
                {islandItems.map((item: CosmeticItem) => (
                  <div key={item.id} className="timeline-row">
                    <div className="row-gap">
                      <DecorationSvg kind={item.icon} size={36} />
                      <div>
                        <strong style={{ fontSize: '0.9rem' }}>{item.name}</strong>
                        <p className="muted" style={{ fontSize: '0.78rem' }}>
                          {item.unlocked ? item.description : item.unlockHint}
                        </p>
                      </div>
                    </div>
                    {item.unlocked ? (
                      <div className="row-gap" style={{ gap: 6 }}>
                        {item.placed && (
                          <button
                            type="button"
                            className={`btn btn-sm ${movingItemId === item.id ? 'btn-amber' : 'btn-ghost'}`}
                            onClick={() => setMovingItemId(movingItemId === item.id ? null : item.id)}
                          >
                            {movingItemId === item.id ? 'Tap Island' : 'Move'}
                          </button>
                        )}
                        <button
                          type="button"
                          className={`btn btn-sm ${item.placed ? 'btn-secondary' : 'btn-primary'}`}
                          disabled={busy}
                          onClick={() => void onUpdateInventory(item.id, { placed: !item.placed })}
                        >
                          {item.placed ? 'Store' : 'Place'}
                        </button>
                      </div>
                    ) : (
                      <span className="pill pill-muted">
                        <Lock size={12} /> Locked
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : selectedFriend ? (
            <div className="stack-md">
              <div className="row-between">
                <div className="row-gap">
                  <AvatarSvg
                    avatar={selectedFriend.avatar}
                    size={58}
                    activityHint={selectedFriend.currentActivityName}
                  />
                  <div>
                    <div className="row-gap" style={{ gap: 6 }}>
                      <h2 style={{ fontSize: '1.2rem' }}>{selectedFriend.name}</h2>
                      {selectedFriend.isSample && (
                        <span className="pill pill-sample">Sample companion</span>
                      )}
                    </div>
                    <p className="muted">
                      {selectedFriend.handle} · Lv. {selectedFriend.level}
                    </p>
                  </div>
                </div>
              </div>

              <div className="surface-sage stack-sm">
                <div className="row-between">
                  <span className="muted">Live Activity</span>
                  {selectedFriend.currentActivityName ? (
                    <span className="pill">
                      <span className="live-dot" />
                      {selectedFriend.currentActivityName}
                    </span>
                  ) : (
                    <span className="pill pill-muted">Private / Not shared</span>
                  )}
                </div>
                <div className="row-between">
                  <span className="muted">Weekly XP</span>
                  {selectedFriend.weeklyXp !== null ? (
                    <strong className="mono">{selectedFriend.weeklyXp} XP</strong>
                  ) : (
                    <span className="pill pill-muted">Opted out</span>
                  )}
                </div>
                <div className="row-between">
                  <span className="muted">Encouragements</span>
                  <strong>{selectedFriend.encouragementsCount} received</strong>
                </div>
              </div>

              <p className="muted" style={{ fontSize: '0.82rem' }}>
                Bloom protects privacy by default—only information {selectedFriend.name.split(' ')[0]} chose to share appears here.
              </p>

              <button
                id="btn-send-encouragement"
                type="button"
                className="btn btn-primary"
                disabled={busy}
                onClick={() => void onEncourageFriend(selectedFriend.id)}
              >
                <Heart size={16} />
                Send Warm Encouragement
              </button>
            </div>
          ) : (
            <div className="stack-md">
              <div className="row-gap">
                <AvatarSvg avatar={profile.avatar} size={60} activityHint={activeCategoryName} />
                <div>
                  <h2 style={{ fontSize: '1.2rem' }}>{profile.displayName}</h2>
                  <p className="muted">
                    Lv. {profile.levelInfo.level} · {profile.levelInfo.title}
                  </p>
                </div>
              </div>

              <div className="surface-sage stack-sm">
                <div className="row-between">
                  <span className="muted">Placed Keepsakes</span>
                  <strong>{placedItems.length} on island</strong>
                </div>
                <div className="row-between">
                  <span className="muted">Weekly XP</span>
                  <strong className="mono">{profile.weeklyXpEarned} XP</strong>
                </div>
                <div className="row-between">
                  <span className="muted">Streak</span>
                  <strong>{profile.streakDays} days</strong>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setPanelTab('decorate')}
              >
                <Palette size={16} />
                Customize My Island
              </button>
            </div>
          )}
        </aside>
      </div>

      {/* Add Friend Modal */}
      {showAddFriend && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Add friend">
          <form className="modal-card" onSubmit={handleCreateFriend}>
            <h2 style={{ fontSize: '1.25rem' }}>Invite a Friend Island</h2>
            <p className="muted">Add a friend to your Bloom archipelago and weekly XP board.</p>
            <div className="field">
              <label htmlFor="friend-name">Friend&apos;s name</label>
              <input
                id="friend-name"
                className="input"
                required
                maxLength={60}
                placeholder="e.g., Clara Chen"
                value={friendName}
                onChange={(e) => setFriendName(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="friend-handle">Handle (optional)</label>
              <input
                id="friend-handle"
                className="input"
                maxLength={40}
                placeholder="@clara.grove"
                value={friendHandle}
                onChange={(e) => setFriendHandle(e.target.value)}
              />
            </div>
            <div className="toggle-row">
              <div>
                <strong>Share live status</strong>
                <p className="muted" style={{ fontSize: '0.8rem' }}>Default is off to respect privacy.</p>
              </div>
              <button
                type="button"
                className={`toggle-btn ${friendShareLive ? 'on' : ''}`}
                aria-pressed={friendShareLive}
                onClick={() => setFriendShareLive(!friendShareLive)}
              >
                <span className="toggle-knob" />
              </button>
            </div>
            <div className="row-between">
              <button type="button" className="btn btn-secondary" onClick={() => setShowAddFriend(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                Add Island
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
