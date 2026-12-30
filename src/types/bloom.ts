export type PageId = 'home' | 'world' | 'missions' | 'stats' | 'profile';

export interface LevelInfo {
  level: number;
  title: string;
  totalXp: number;
  currentLevelXp: number;
  neededForNext: number;
  nextLevelXp: number;
  progressPct: number;
  isMaxLevel: boolean;
}

export interface AvatarConfig {
  skinTone: string;
  hairStyle?: string;
  hairColor: string;
  outfit: string;
  hat: string;
  accessory?: string;
}

export interface PrivacySettings {
  shareWeeklyXp: boolean;
  shareLiveStatus: boolean;
  statusMode: 'online' | 'hidden' | 'offline';
  showProfileAndIsland: boolean;
}

export interface UserProfile {
  id: string;
  displayName: string;
  bio: string;
  timezone: string;
  totalXp: number;
  level: number;
  calendarConnected: boolean;
  avatar: AvatarConfig;
  privacy: PrivacySettings;
  levelInfo: LevelInfo;
  streakDays: number;
  todayXpEarned: number;
  weeklyXpEarned: number;
}

export interface ActivityCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
  dailyGoalMinutes: number;
  isDefault: boolean;
  sortOrder: number;
}

export interface ActivitySession {
  id: string;
  categoryId: string;
  note: string;
  startTime: string;
  endTime: string | null;
  isManual: boolean;
  xpAwarded: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface DaySegment {
  sessionId: string;
  categoryId: string;
  note: string;
  dateKey: string;
  startTime: string;
  endTime: string;
  startMs: number;
  endMs: number;
  durationMinutes: number;
  isManual: boolean;
  isActive: boolean;
  isSplit: boolean;
}

export interface DayGap {
  startTime: string;
  endTime: string;
  durationMinutes: number;
}

export interface DailyPriority {
  id: string;
  text: string;
  categoryId?: string;
  completed: boolean;
}

export interface CalendarCommitment {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
}

export interface DailyIntention {
  dateKey: string;
  priorities: DailyPriority[];
  calendarEvents: CalendarCommitment[];
  reflection: string;
}

export interface Mission {
  id: string;
  scope: 'daily' | 'weekly';
  periodKey: string;
  title: string;
  description: string;
  metricType: string;
  categoryId: string;
  targetValue: number;
  unit: string;
  xpReward: number;
  cosmeticRewardId: string;
  claimed: boolean;
  claimedAt: string;
  currentValue: number;
  progressPct: number;
  completed: boolean;
}

export interface XpTransaction {
  id: string;
  source: string;
  sourceId: string;
  amount: number;
  reason: string;
  weekKey: string;
  createdAt: string;
}

export interface CosmeticItem {
  id: string;
  name: string;
  kind: 'island' | 'avatar' | 'trophy';
  slot: string;
  icon: string;
  description: string;
  unlocked: boolean;
  unlockedAt?: string;
  equipped: boolean;
  placed: boolean;
  x: number;
  y: number;
  unlockHint: string;
}

export interface WorldFriend {
  id: string;
  name: string;
  handle: string;
  level: number;
  weeklyXp: number | null;
  shareWeeklyXp: boolean;
  shareLiveStatus: boolean;
  statusMode: 'online' | 'hidden' | 'offline';
  currentActivityName: string | null;
  islandTheme: string;
  decorations: string[];
  avatar: AvatarConfig;
  encouragementsCount: number;
  lastEncouragedAt: string | null;
  isSample: boolean;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  handle: string;
  level: number;
  weeklyXp: number;
  avatar: AvatarConfig;
  isSelf: boolean;
  isSample: boolean;
  rank: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  metric: string;
  target: number;
  xpReward: number;
  unlocked: boolean;
  claimed: boolean;
  unlockedAt?: string;
  progress: number;
  progressPct: number;
}

export interface CategoryStat {
  categoryId: string;
  name: string;
  color: string;
  icon: string;
  minutes: number;
  percentage: number;
}

export interface DailySeriesEntry {
  dateKey: string;
  totalMinutes: number;
  byCategory: Record<string, number>;
}

export interface StatsReport {
  range: 'day' | 'week' | 'month';
  daysCount: number;
  totalMinutes: number;
  previousTotalMinutes: number;
  deltaMinutes: number;
  deltaPct: number | null;
  dailyAverageMinutes: number;
  activeDays: number;
  consistencyPct: number;
  peakFocusWindow: string | null;
  categoryBreakdown: CategoryStat[];
  dailySeries: DailySeriesEntry[];
  adherence: {
    overall: number | null;
    calendarAvailable: boolean;
    calendarScore: number | null;
    calendarEventsTotal: number;
    prioritiesScore: number | null;
    prioritiesCompleted: number;
    prioritiesTotal: number;
    allocationScore: number | null;
  };
  observations: string[];
}

export interface BloomState {
  serverNow: string;
  dayKey: string;
  weekKey: string;
  profile: UserProfile;
  categories: ActivityCategory[];
  sessions: ActivitySession[];
  activeSession: ActivitySession | null;
  todaySegments: DaySegment[];
  todayGaps: DayGap[];
  todayTotalMinutes: number;
  intentionsToday: DailyIntention;
  missions: Mission[];
  xpTransactions: XpTransaction[];
  inventory: CosmeticItem[];
  friends: WorldFriend[];
  leaderboard: LeaderboardEntry[];
  achievements: Achievement[];
  stats: StatsReport;
  xpGained?: number;
  unlockedItemName?: string | null;
  importedCount?: number;
}
