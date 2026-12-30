import {
  BarChart3,
  Clock,
  Compass,
  Flag,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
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
  sidebarHidden: boolean;
  onToggleSidebar: () => void;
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
  sidebarHidden,
  onToggleSidebar,
}: NavigationProps) {
  const activeCat = activeSession
    ? categories.find((c) => c.id === activeSession.categoryId)
    : null;

  return (
    <>
      {/* Floating top-left clear glass toggle bubble when sidebar is hidden */}
      {sidebarHidden && (
        <div className="sidebar-reopen-dock">
          <button
            id="btn-show-sidebar"
            type="button"
            className="sidebar-reopen-bubble"
            aria-label="Show navigation bar"
            title="Show navigation bar"
            onClick={() => {
              playSoftTap();
              onToggleSidebar();
            }}
          >
            <PanelLeftOpen size={17} />
            <span>Menu</span>
            {activeSession && <span className="live-dot" />}
          </button>

          <button
            id="btn-toggle-sound-mini"
            type="button"
            className="sidebar-reopen-bubble"
            aria-label={soundOn ? 'Mute click sounds' : 'Enable click sounds'}
            title={soundOn ? 'Click sounds on' : 'Click sounds muted'}
            onClick={onToggleSound}
            style={{ padding: '7px 9px' }}
          >
            {soundOn ? <Volume2 size={15} color="#9ff0b6" /> : <VolumeX size={15} color="rgba(255,255,255,0.6)" />}
          </button>
        </div>
      )}

      <aside
        className={`bloom-sidebar ${sidebarHidden ? 'is-hidden' : ''}`}
        aria-label="Primary navigation"
        aria-hidden={sidebarHidden}
      >
        <div className="row-between" style={{ padding: '8px 10px', gap: 6 }}>
          <div className="bloom-brand" style={{ padding: 0, gap: 8 }}>
            <img src="/bloom-icon.svg" alt="" className="bloom-brand-logo" />
            <div>
              <div className="bloom-brand-name">Bloom</div>
              <div className="bloom-brand-tagline">Grow daily</div>
            </div>
          </div>
          <div className="row-gap" style={{ gap: 2 }}>
            <button
              id="btn-toggle-sound"
              type="button"
              className="btn btn-ghost btn-sm"
              aria-label={soundOn ? 'Mute click sounds' : 'Enable click sounds'}
              title={soundOn ? 'Click sounds on' : 'Click sounds muted'}
              onClick={onToggleSound}
              style={{ padding: 6, minHeight: 30, borderRadius: '50%' }}
            >
              {soundOn ? <Volume2 size={15} color="#9ff0b6" /> : <VolumeX size={15} color="rgba(255,255,255,0.55)" />}
            </button>
            <button
              id="btn-hide-sidebar"
              type="button"
              className="btn btn-ghost btn-sm"
              aria-label="Hide navigation bar"
              title="Hide sidebar for full-screen view"
              onClick={() => {
                playSoftTap();
                onToggleSidebar();
              }}
              style={{ padding: 6, minHeight: 30, borderRadius: '50%' }}
            >
              <PanelLeftClose size={16} />
            </button>
          </div>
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
                <Icon size={17} aria-hidden="true" />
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
              Tracking
            </span>
            <strong style={{ fontSize: '0.9rem', color: '#ffffff' }}>{activeCat.name}</strong>
            <span className="mono" style={{ fontSize: '0.98rem', color: '#9ff0b6', fontWeight: 600 }}>
              {elapsedLabel}
            </span>
          </button>
        )}

        <div className="bloom-sidebar-footer">
          <div className="row-between">
            <span style={{ fontWeight: 700, fontSize: '0.82rem', color: '#ffffff' }}>
              Lv. {profile.levelInfo.level}
            </span>
            <span className="pill pill-amber">{profile.totalXp} XP</span>
          </div>
          <div className="progress-track" style={{ height: 6 }} aria-label={`Level progress ${profile.levelInfo.progressPct}%`}>
            <div className="progress-fill" style={{ width: `${profile.levelInfo.progressPct}%` }} />
          </div>
          <div className="row-between muted" style={{ fontSize: '0.72rem' }}>
            <span>{profile.streakDays}d streak</span>
            <span>
              {profile.levelInfo.isMaxLevel
                ? 'Max'
                : `${profile.levelInfo.neededForNext} XP left`}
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
              <Icon size={19} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
