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
        {/* Interactive Nature Archipelago Scene */}
        <section className="world-stage" aria-label="Interactive island archipelago">
          {/* Atmospheric background SVG: distant mountains, sunlight, water ripples, trails */}
          <svg
            viewBox="0 0 900 560"
            preserveAspectRatio="xMidYMid slice"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="sunGlow" cx="78%" cy="14%" r="36%">
                <stop offset="0%" stopColor="#FFF7DC" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#FFF7DC" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="900" height="560" fill="url(#sunGlow)" />
            {/* Distant misty mountain ridge */}
            <path
              d="M0 155 Q120 82 250 132 T530 112 T760 138 L900 108 L900 200 L0 200 Z"
              fill="#A8C5BE"
              opacity="0.55"
            />
            <path
              d="M0 175 Q180 120 340 158 T680 144 L900 156 L900 220 L0 220 Z"
              fill="#92B5B3"
              opacity="0.45"
            />
            {/* Soft clouds */}
            <ellipse cx="190" cy="64" rx="54" ry="16" fill="#FCF9F2" opacity="0.7" />
            <ellipse cx="222" cy="58" rx="34" ry="13" fill="#FCF9F2" opacity="0.78" />
            <ellipse cx="670" cy="78" rx="60" ry="15" fill="#FCF9F2" opacity="0.65" />
            {/* Dotted water trails connecting islands */}
            <path
              d="M180 155 Q310 210 450 280 M720 150 Q590 210 450 280 M170 420 Q310 355 450 280 M730 415 Q590 355 450 280"
              stroke="rgba(252,249,242,0.42)"
              strokeWidth="2.5"
              strokeDasharray="6 8"
              fill="none"
            />
            {/* Water shimmer lines */}
            <path d="M90 300 H155 M730 295 H810 M380 490 H500 M590 225 H650" stroke="rgba(252,249,242,0.4)" strokeWidth="2.5" strokeLinecap="round" />
          </svg>

          {/* Centerpiece: User's Personal Island */}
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
              top: '51%',
              transform: 'translate(-50%, -50%)',
              width: 'min(360px, 74%)',
              aspectRatio: '1.22 / 1',
              cursor: panelTab === 'decorate' && movingItemId ? 'crosshair' : 'pointer',
              zIndex: 10,
            }}
          >
            {/* Island Terrain SVG with lush meadow, winding stream, and sunlit path */}
            <svg viewBox="0 0 360 295" style={{ width: '100%', height: '100%', overflow: 'visible' }} aria-hidden="true">
              {/* Water foam halo */}
              <ellipse cx="180" cy="172" rx="164" ry="104" fill="rgba(252,249,242,0.34)" />
              {/* Rocky earth underside */}
              <path
                d="M28 164 C32 238, 114 268, 180 268 C246 268, 328 238, 332 164 Z"
                fill="#8A6A4E"
              />
              {/* Main lush grass meadow */}
              <ellipse cx="180" cy="154" rx="154" ry="96" fill="#689864" />
              <ellipse cx="176" cy="146" rx="134" ry="78" fill="#7EAE76" />
              {/* Winding sparkling island brook flowing into the cove */}
              <path
                d="M210 66 C198 96, 224 126, 206 156 C188 184, 218 214, 236 244"
                stroke="#63A3B6"
                strokeWidth="16"
                strokeLinecap="round"
                fill="none"
                opacity="0.88"
              />
              <path
                className="stream-ripple"
                d="M210 68 C198 98, 224 126, 206 156 C188 184, 218 214, 236 242"
                stroke="#E4F4F7"
                strokeWidth="3"
                strokeDasharray="12 16"
                strokeLinecap="round"
                fill="none"
              />
              {/* Winding sunlit dirt path */}
              <path
                d="M96 198 Q144 164 184 168 T248 134"
                stroke="#DFCAA7"
                strokeWidth="14"
                strokeLinecap="round"
                fill="none"
                opacity="0.72"
              />
              {selectedId === 'self' && (
                <ellipse
                  cx="180"
                  cy="158"
                  rx="168"
                  ry="108"
                  fill="none"
                  stroke="#FCF9F2"
                  strokeWidth="3"
                  strokeDasharray="8 7"
                />
              )}
            </svg>

            {/* Placed Decorations on Personal Island */}
            {placedItems.map((item) => (
              <div
                key={item.id}
                className={`decor-spot ${panelTab === 'decorate' ? 'editable' : ''}`}
                style={{ left: `${item.x}%`, top: `${item.y}%` }}
                title={panelTab === 'decorate' ? `Click to reposition ${item.name}` : item.name}
                onClick={(ev) => {
                  if (panelTab === 'decorate') {
                    ev.stopPropagation();
                    setMovingItemId(item.id);
                  }
                }}
              >
                <DecorationSvg kind={item.icon} size={46} />
              </div>
            ))}

            {/* User Avatar standing on island */}
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -58%)',
                pointerEvents: 'none',
              }}
            >
              <AvatarSvg avatar={profile.avatar} size={64} activityHint={publicActivityHint} />
            </div>

            {/* Island Title Pill */}
            <div
              style={{
                position: 'absolute',
                left: '50%',
                bottom: '-6px',
                transform: 'translateX(-50%)',
              }}
            >
              <span className="island-label">
                <Sparkles size={13} color="#D48A2E" />
                {profile.displayName} · Lv. {profile.levelInfo.level}
              </span>
            </div>
          </div>

          {/* Friends' Islands */}
          {friends.slice(0, FRIEND_SLOTS.length).map((friend, idx) => {
            const slot = FRIEND_SLOTS[idx];
            const isSelected = selectedId === friend.id;
            return (
              <button
                key={friend.id}
                id={`friend-island-${friend.id}`}
                type="button"
                className={`island-node ${isSelected ? 'selected' : ''}`}
                style={{ left: slot.left, top: slot.top, width: 138 }}
                onClick={() => {
                  setSelectedId(friend.id);
                  if (panelTab === 'decorate') setPanelTab('inspect');
                }}
              >
                <div className="island-ring" />
                <div style={{ position: 'relative', width: 138, height: 102 }}>
                  <svg viewBox="0 0 140 100" style={{ width: '100%', height: '100%' }} aria-hidden="true">
                    <ellipse cx="70" cy="64" rx="58" ry="29" fill="rgba(252,249,242,0.3)" />
                    <path d="M18 60 C22 86, 52 94, 70 94 C88 94, 118 86, 122 60 Z" fill="#8A6A4E" />
                    <ellipse cx="70" cy="56" rx="54" ry="27" fill="#77A371" />
                  </svg>
                  <div
                    style={{
                      position: 'absolute',
                      left: '26%',
                      top: '22%',
                      transform: 'translate(-50%, -25%)',
                    }}
                  >
                    <DecorationSvg kind={friend.decorations[0] || 'tent'} size={34} />
                  </div>
                  <div
                    style={{
                      position: 'absolute',
                      left: '64%',
                      top: '30%',
                      transform: 'translate(-50%, -40%)',
                    }}
                  >
                    <AvatarSvg
                      avatar={friend.avatar}
                      size={44}
                      activityHint={friend.currentActivityName}
                    />
                  </div>
                </div>
                <span className="island-label" style={{ marginTop: -8 }}>
                  {friend.currentActivityName ? (
                    <span className="live-dot" />
                  ) : null}
                  {friend.name.split(' ')[0]}
                </span>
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
