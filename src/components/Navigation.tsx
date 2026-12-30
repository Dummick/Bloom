import { BarChart3, Clock, Compass, Flag, Home, User, Volume2, VolumeX } from 'lucide-react';
import type { ActivityCategory, ActivitySession, PageId, UserProfile } from '../types/bloom';
import { playSoftTap } from '../utils/sound';

interface NavigationProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  profile: UserProfile;
  activeSession: ActivitySession | null;
  categories: ActivityCategory[];
  elapsedLabel: string;
  soundOn: boolean;
  onToggleSound: () => void;
}

const NAV_ITEMS: { id: PageId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'world', label: 'World', icon: Compass },
  { id: 'missions', label: 'Missions', icon: Flag },
  { id: 'stats', label: 'Stats', icon: BarChart3 },
  { id: 'profile', label: 'Profile', icon: User },
];

export function Navigation({
  activePage,
  onNavigate,
  profile,
  activeSession,
  categories,
  elapsedLabel,
  soundOn,
  onToggleSound,
}: NavigationProps) {
  const activeCat = activeSession
    ? categories.find((c) => c.id === activeSession.categoryId)
    : null;

  return (
    <>
      <aside className="bloom-sidebar" aria-label="Primary navigation">
        <div className="row-between" style={{ padding: '4px 6px' }}>
          <div className="bloom-brand" style={{ padding: 0 }}>
            <img src="/bloom-icon.svg" alt="" className="bloom-brand-logo" />
            <div>
              <div className="bloom-brand-name">Bloom</div>
              <div className="bloom-brand-tagline">Grow a little every day</div>
            </div>
          </div>
          <button
            id="btn-toggle-sound"
            type="button"
            className="btn btn-ghost btn-sm"
            aria-label={soundOn ? 'Mute click sounds' : 'Enable click sounds'}
            title={soundOn ? 'Click sounds on' : 'Click sounds muted'}
            onClick={onToggleSound}
            style={{ padding: 8, borderRadius: '50%' }}
          >
            {soundOn ? <Volume2 size={17} color="#2E5339" /> : <VolumeX size={17} color="#738479" />}
          </button>
        </div>

        <nav className="bloom-nav-list">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                id={`nav-desktop-${item.id}`}
                className={`bloom-nav-btn ${isActive ? 'active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  playSoftTap();
                  onNavigate(item.id);
                }}
              >
                <Icon size={19} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {activeSession && activeCat && (
          <button
            type="button"
            className="bloom-sidebar-timer"
            onClick={() => {
              playSoftTap();
              onNavigate('home');
            }}
            title="Jump to active timer"
          >
            <span className="bloom-sidebar-timer-label">
              <span className="live-dot" />
              Tracking Now
            </span>
            <strong style={{ fontSize: '0.96rem', color: 'var(--forest-900)' }}>{activeCat.name}</strong>
            <span className="mono" style={{ fontSize: '1.05rem', color: 'var(--forest-700)', fontWeight: 600 }}>
              {elapsedLabel}
            </span>
          </button>
        )}

        <div className="bloom-sidebar-footer">
          <div className="row-between">
            <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--forest-900)' }}>
              Lv. {profile.levelInfo.level} · {profile.levelInfo.title}
            </span>
            <span className="pill pill-amber">{profile.totalXp} XP</span>
          </div>
          <div className="progress-track" aria-label={`Level progress ${profile.levelInfo.progressPct}%`}>
            <div className="progress-fill" style={{ width: `${profile.levelInfo.progressPct}%` }} />
          </div>
          <div className="row-between muted" style={{ fontSize: '0.76rem' }}>
            <span>{profile.streakDays}-day streak</span>
            <span>
              {profile.levelInfo.isMaxLevel
                ? 'Max level'
                : `${profile.levelInfo.neededForNext} XP to Lv. ${profile.levelInfo.level + 1}`}
            </span>
          </div>
        </div>
      </aside>

      {activeSession && activeCat && activePage !== 'home' && (
        <button
          type="button"
          className="bloom-mobile-timer-bar"
          onClick={() => {
            playSoftTap();
            onNavigate('home');
          }}
          style={{ border: 'none' }}
        >
          <span className="row-gap" style={{ gap: 8 }}>
            <Clock size={16} />
            <strong>{activeCat.name}</strong>
          </span>
          <span className="mono" style={{ fontWeight: 600 }}>
            {elapsedLabel}
          </span>
        </button>
      )}

      <nav className="bloom-mobile-nav" aria-label="Mobile navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              id={`nav-mobile-${item.id}`}
              className={`bloom-mobile-nav-btn ${isActive ? 'active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => {
                playSoftTap();
                onNavigate(item.id);
              }}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
