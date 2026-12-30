import { LEVELS } from './seedData.js';

export const DAILY_SESSION_XP_CAP = 180;
export const SINGLE_SESSION_XP_CAP = 45;
export const MIN_XP_SESSION_MINUTES = 2;

export function sanitizeTimeZone(tz) {
  try {
    if (tz && typeof tz === 'string') {
      new Intl.DateTimeFormat('en-US', { timeZone: tz }).format(new Date());
      return tz;
    }
  } catch {
    // fallback below
  }
  return 'America/Los_Angeles';
}

export function getDatePartsInTz(date, timeZone) {
  const tz = sanitizeTimeZone(timeZone);
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const parts = {};
  for (const p of fmt.formatToParts(date)) {
    if (p.type !== 'literal') parts[p.type] = Number(p.value);
  }
  return parts;
}

export function getDateKeyInTz(date, timeZone) {
  const p = getDatePartsInTz(date, timeZone);
  return `${String(p.year).padStart(4, '0')}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

export function shiftDateKey(dateKey, deltaDays) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
  return `${utc.getUTCFullYear()}-${String(utc.getUTCMonth() + 1).padStart(2, '0')}-${String(utc.getUTCDate()).padStart(2, '0')}`;
}

export function getMondayDateKey(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay(); // 0=Sun, 1=Mon
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  return shiftDateKey(dateKey, diffToMonday);
}

export function getWeekKeyInTz(date, timeZone) {
  return getMondayDateKey(getDateKeyInTz(date, timeZone));
}

export function getWeekDateKeys(weekKey) {
  const keys = [];
  for (let i = 0; i < 7; i += 1) {
    keys.push(shiftDateKey(weekKey, i));
  }
  return keys;
}

/**
 * Finds the exact UTC timestamp (ms) corresponding to 00:00:00 of `dateKey` in `timeZone`.
 * Handles DST transitions accurately using iterative convergence.
 */
export function getLocalMidnightUtcMs(dateKey, timeZone) {
  const tz = sanitizeTimeZone(timeZone);
  const [y, m, d] = dateKey.split('-').map(Number);
  let guess = Date.UTC(y, m - 1, d, 0, 0, 0);
  for (let i = 0; i < 4; i += 1) {
    const parts = getDatePartsInTz(new Date(guess), tz);
    const localAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
    const targetAsUtc = Date.UTC(y, m - 1, d, 0, 0, 0);
    const diff = targetAsUtc - localAsUtc;
    if (diff === 0) break;
    guess += diff;
  }
  return guess;
}

/**
 * Splits a single session across local calendar-day midnight boundaries.
 * Guarantees accurate daily totals and timelines for cross-midnight sessions.
 */
export function splitSessionByDay(session, timeZone, nowMs = Date.now()) {
  const tz = sanitizeTimeZone(timeZone);
  const startMs = new Date(session.startTime).getTime();
  const isActive = !session.endTime;
  const endMs = isActive ? Math.max(nowMs, startMs) : new Date(session.endTime).getTime();
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) {
    return [];
  }

  const segments = [];
  let cursor = startMs;
  let guard = 0;

  while (cursor <= endMs && guard < 40) {
    guard += 1;
    const dateKey = getDateKeyInTz(new Date(cursor), tz);
    const nextDateKey = shiftDateKey(dateKey, 1);
    const nextMidnightMs = getLocalMidnightUtcMs(nextDateKey, tz);
    const segEnd = Math.min(endMs, nextMidnightMs);
    const durationMinutes = Math.max(0, (segEnd - cursor) / 60000);

    segments.push({
      sessionId: session.id,
      categoryId: session.categoryId,
      note: session.note || '',
      dateKey,
      startTime: new Date(cursor).toISOString(),
      endTime: new Date(segEnd).toISOString(),
      startMs: cursor,
      endMs: segEnd,
      durationMinutes,
      isManual: Boolean(session.isManual),
      isActive: isActive && segEnd === endMs,
      isSplit: startMs < getLocalMidnightUtcMs(dateKey, tz) || endMs > nextMidnightMs,
    });

    if (segEnd >= endMs || nextMidnightMs <= cursor) break;
    cursor = nextMidnightMs;
  }

  return segments;
}

export function findDayGaps(daySegments, minGapMinutes = 15) {
  if (!daySegments || daySegments.length < 2) return [];
  const sorted = [...daySegments].sort((a, b) => a.startMs - b.startMs);
  const gaps = [];
  for (let i = 0; i < sorted.length - 1; i += 1) {
    const prevEnd = sorted[i].endMs;
    const nextStart = sorted[i + 1].startMs;
    const gapMin = (nextStart - prevEnd) / 60000;
    if (gapMin >= minGapMinutes) {
      gaps.push({
        startTime: new Date(prevEnd).toISOString(),
        endTime: new Date(nextStart).toISOString(),
        durationMinutes: Math.round(gapMin),
      });
    }
  }
  return gaps;
}

export function getLevelInfo(totalXp) {
  const safeXp = Math.max(0, Math.floor(Number(totalXp) || 0));
  let current = LEVELS[0];
  let next = LEVELS[1] || null;
  for (let i = 0; i < LEVELS.length; i += 1) {
    if (safeXp >= LEVELS[i].minXp) {
      current = LEVELS[i];
      next = LEVELS[i + 1] || null;
    }
  }
  if (!next) {
    return {
      level: current.level,
      title: current.title,
      totalXp: safeXp,
      currentLevelXp: safeXp - current.minXp,
      neededForNext: 0,
      nextLevelXp: current.minXp,
      progressPct: 100,
      isMaxLevel: true,
    };
  }
  const span = next.minXp - current.minXp;
  const into = safeXp - current.minXp;
  return {
    level: current.level,
    title: current.title,
    totalXp: safeXp,
    currentLevelXp: into,
    neededForNext: next.minXp - safeXp,
    nextLevelXp: next.minXp,
    progressPct: Math.min(100, Math.round((into / span) * 100)),
    isMaxLevel: false,
  };
}

/**
 * Anti-exploit XP calculation for a completed non-manual session.
 * - Sessions shorter than 2 minutes earn 0 XP (prevents start/stop farming).
 * - Diminishing cap per session (45 XP) and per day (180 XP) avoids rewarding overwork.
 */
export function calculateSessionXp(durationMinutes, todaySessionXpAwarded) {
  if (!Number.isFinite(durationMinutes) || durationMinutes < MIN_XP_SESSION_MINUTES) {
    return 0;
  }
  const remainingDaily = Math.max(0, DAILY_SESSION_XP_CAP - (todaySessionXpAwarded || 0));
  if (remainingDaily <= 0) return 0;

  const rawXp = Math.min(SINGLE_SESSION_XP_CAP, Math.max(4, Math.round(durationMinutes / 3)));
  return Math.min(rawXp, remainingDaily);
}

export function hasSessionOverlap(sessions, startMs, endMs, excludeSessionId = null) {
  for (const s of sessions) {
    if (excludeSessionId && s.id === excludeSessionId) continue;
    const sStart = new Date(s.startTime).getTime();
    const sEnd = s.endTime ? new Date(s.endTime).getTime() : Date.now();
    if (startMs < sEnd && endMs > sStart) {
      return true;
    }
  }
  return false;
}

export function evaluateMissions(missions, sessions, intentionsMap, timeZone, nowMs = Date.now()) {
  const tz = sanitizeTimeZone(timeZone);
  const allSegments = sessions.flatMap((s) => splitSessionByDay(s, tz, nowMs));

  return missions.map((mission) => {
    const periodKeys =
      mission.scope === 'daily'
        ? new Set([mission.periodKey])
        : new Set(getWeekDateKeys(mission.periodKey));

    const periodSegments = allSegments.filter((seg) => periodKeys.has(seg.dateKey));
    let currentValue = 0;

    switch (mission.metricType) {
      case 'sessions_count': {
        const distinctSessions = new Set(
          periodSegments.filter((seg) => seg.durationMinutes >= 1).map((seg) => seg.sessionId)
        );
        currentValue = distinctSessions.size;
        break;
      }
      case 'focus_minutes': {
        const mins = periodSegments
          .filter((seg) => seg.categoryId === 'study' || seg.categoryId === 'work')
          .reduce((sum, seg) => sum + seg.durationMinutes, 0);
        currentValue = Math.round(mins);
        break;
      }
      case 'category_minutes': {
        const mins = periodSegments
          .filter((seg) => seg.categoryId === mission.categoryId)
          .reduce((sum, seg) => sum + seg.durationMinutes, 0);
        currentValue = Math.round(mins);
        break;
      }
      case 'category_sessions': {
        const distinct = new Set(
          periodSegments
            .filter((seg) => seg.categoryId === mission.categoryId && seg.durationMinutes >= 5)
            .map((seg) => seg.sessionId)
        );
        currentValue = distinct.size;
        break;
      }
      case 'active_days': {
        const activeDays = new Set(
          periodSegments.filter((seg) => seg.durationMinutes >= 1).map((seg) => seg.dateKey)
        );
        currentValue = activeDays.size;
        break;
      }
      case 'sleep_nights': {
        const sleepByDay = new Map();
        for (const seg of periodSegments) {
          if (seg.categoryId === 'sleep') {
            sleepByDay.set(seg.dateKey, (sleepByDay.get(seg.dateKey) || 0) + seg.durationMinutes);
          }
        }
        let nights = 0;
        for (const mins of sleepByDay.values()) {
          if (mins >= 360) nights += 1;
        }
        currentValue = nights;
        break;
      }
      case 'priority_completed': {
        let completed = 0;
        for (const key of periodKeys) {
          const doc = intentionsMap.get(key);
          if (doc && Array.isArray(doc.priorities)) {
            completed += doc.priorities.filter((p) => p.completed).length;
          }
        }
        currentValue = completed;
        break;
      }
      default:
        currentValue = 0;
    }

    const target = Math.max(1, Number(mission.targetValue) || 1);
    const progressPct = Math.min(100, Math.round((currentValue / target) * 100));
    const completed = currentValue >= target;

    return {
      ...mission,
      currentValue,
      progressPct,
      completed,
    };
  });
}

export function evaluateAchievements(achievements, sessions, intentionsMap, inventory, timeZone, nowMs = Date.now()) {
  const tz = sanitizeTimeZone(timeZone);
  const allSegments = sessions.flatMap((s) => splitSessionByDay(s, tz, nowMs));
  const completedSessions = sessions.filter((s) => Boolean(s.endTime));

  const sessionsPerDay = new Map();
  for (const seg of allSegments) {
    if (!sessionsPerDay.has(seg.dateKey)) sessionsPerDay.set(seg.dateKey, new Set());
    if (seg.durationMinutes >= 1) sessionsPerDay.get(seg.dateKey).add(seg.sessionId);
  }
  let maxSessionsInDay = 0;
  for (const set of sessionsPerDay.values()) {
    if (set.size > maxSessionsInDay) maxSessionsInDay = set.size;
  }

  const focusMinutes = Math.round(
    allSegments
      .filter((seg) => seg.categoryId === 'study' || seg.categoryId === 'work')
      .reduce((sum, seg) => sum + seg.durationMinutes, 0)
  );
  const exerciseMinutes = Math.round(
    allSegments
      .filter((seg) => seg.categoryId === 'exercise')
      .reduce((sum, seg) => sum + seg.durationMinutes, 0)
  );

  let completedPriorities = 0;
  for (const doc of intentionsMap.values()) {
    if (Array.isArray(doc.priorities)) {
      completedPriorities += doc.priorities.filter((p) => p.completed).length;
    }
  }

  const placedDecorations = inventory.filter((item) => item.kind === 'island' && item.placed).length;
  const activeDays = new Set(allSegments.filter((seg) => seg.durationMinutes >= 1).map((seg) => seg.dateKey)).size;
  const distinctCategories = new Set(allSegments.filter((seg) => seg.durationMinutes >= 1).map((seg) => seg.categoryId)).size;

  const metricMap = {
    completed_sessions: completedSessions.length,
    max_sessions_in_day: maxSessionsInDay,
    focus_minutes: focusMinutes,
    exercise_minutes: exerciseMinutes,
    completed_priorities: completedPriorities,
    placed_decorations: placedDecorations,
    active_days: activeDays,
    distinct_categories: distinctCategories,
  };

  return achievements.map((ach) => {
    const progress = metricMap[ach.metric] || 0;
    const unlocked = ach.unlocked || progress >= ach.target;
    return {
      ...ach,
      progress,
      progressPct: Math.min(100, Math.round((progress / Math.max(1, ach.target)) * 100)),
      unlocked,
    };
  });
}

export function computeStreakDays(sessions, timeZone, nowMs = Date.now()) {
  const tz = sanitizeTimeZone(timeZone);
  const allSegments = sessions.flatMap((s) => splitSessionByDay(s, tz, nowMs));
  const activeDays = new Set(allSegments.filter((seg) => seg.durationMinutes >= 1).map((seg) => seg.dateKey));
  const todayKey = getDateKeyInTz(new Date(nowMs), tz);
  let cursor = activeDays.has(todayKey) ? todayKey : shiftDateKey(todayKey, -1);
  let streak = 0;
  while (activeDays.has(cursor) && streak < 365) {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

export function computeStats(range, sessions, categories, intentionsMap, timeZone, calendarConnected = false, nowMs = Date.now()) {
  const tz = sanitizeTimeZone(timeZone);
  const todayKey = getDateKeyInTz(new Date(nowMs), tz);
  const daysCount = range === 'day' ? 1 : range === 'month' ? 30 : 7;

  const currentKeys = [];
  const previousKeys = [];
  for (let i = daysCount - 1; i >= 0; i -= 1) {
    currentKeys.push(shiftDateKey(todayKey, -i));
  }
  for (let i = daysCount * 2 - 1; i >= daysCount; i -= 1) {
    previousKeys.push(shiftDateKey(todayKey, -i));
  }

  const currentSet = new Set(currentKeys);
  const previousSet = new Set(previousKeys);

  const allSegments = sessions.flatMap((s) => splitSessionByDay(s, tz, nowMs));
  const currentSegments = allSegments.filter((seg) => currentSet.has(seg.dateKey));
  const previousSegments = allSegments.filter((seg) => previousSet.has(seg.dateKey));

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const totalsByCategory = new Map();
  const dailyMap = new Map(currentKeys.map((k) => [k, { dateKey: k, totalMinutes: 0, byCategory: {} }]));

  let totalMinutes = 0;
  const hourBuckets = new Array(24).fill(0);

  for (const seg of currentSegments) {
    totalMinutes += seg.durationMinutes;
    totalsByCategory.set(seg.categoryId, (totalsByCategory.get(seg.categoryId) || 0) + seg.durationMinutes);
    const dayEntry = dailyMap.get(seg.dateKey);
    if (dayEntry) {
      dayEntry.totalMinutes += seg.durationMinutes;
      dayEntry.byCategory[seg.categoryId] = (dayEntry.byCategory[seg.categoryId] || 0) + seg.durationMinutes;
    }
    const startHour = getDatePartsInTz(new Date(seg.startMs), tz).hour;
    if (seg.categoryId === 'study' || seg.categoryId === 'work') {
      hourBuckets[startHour] += seg.durationMinutes;
    }
  }

  const previousTotalMinutes = previousSegments.reduce((sum, seg) => sum + seg.durationMinutes, 0);
  const deltaMinutes = Math.round(totalMinutes - previousTotalMinutes);
  const deltaPct =
    previousTotalMinutes > 0 ? Math.round(((totalMinutes - previousTotalMinutes) / previousTotalMinutes) * 100) : null;

  const categoryBreakdown = Array.from(totalsByCategory.entries())
    .map(([categoryId, minutes]) => {
      const cat = categoryMap.get(categoryId) || { id: categoryId, name: categoryId, color: '#6E7C74', icon: 'Leaf' };
      return {
        categoryId,
        name: cat.name,
        color: cat.color,
        icon: cat.icon,
        minutes: Math.round(minutes),
        percentage: totalMinutes > 0 ? Math.round((minutes / totalMinutes) * 100) : 0,
      };
    })
    .sort((a, b) => b.minutes - a.minutes);

  const dailySeries = currentKeys.map((k) => {
    const entry = dailyMap.get(k);
    return {
      dateKey: k,
      totalMinutes: Math.round(entry.totalMinutes),
      byCategory: Object.fromEntries(
        Object.entries(entry.byCategory).map(([cid, mins]) => [cid, Math.round(mins)])
      ),
    };
  });

  const activeDays = dailySeries.filter((d) => d.totalMinutes > 0).length;
  const consistencyPct = Math.round((activeDays / daysCount) * 100);
  const dailyAverageMinutes = Math.round(totalMinutes / daysCount);

  // Peak focus window
  let peakHour = -1;
  let peakMins = 0;
  for (let h = 0; h < 24; h += 1) {
    if (hourBuckets[h] > peakMins) {
      peakMins = hourBuckets[h];
      peakHour = h;
    }
  }
  const peakFocusWindow =
    peakHour >= 0
      ? `${String(peakHour).padStart(2, '0')}:00–${String((peakHour + 1) % 24).padStart(2, '0')}:00`
      : null;

  // Private Plan Adherence Score (PRD §7: Calendar 30%, Priorities 50%, Time allocation 20%)
  // Never fabricate calendar data; omit calendar component cleanly when no calendar events exist.
  let prioritiesTotal = 0;
  let prioritiesCompleted = 0;
  let calendarEventsTotal = 0;
  let calendarEventsMatched = 0;

  for (const key of currentKeys) {
    const intent = intentionsMap.get(key);
    if (!intent) continue;
    if (Array.isArray(intent.priorities)) {
      prioritiesTotal += intent.priorities.length;
      prioritiesCompleted += intent.priorities.filter((p) => p.completed).length;
    }
    if (Array.isArray(intent.calendarEvents) && intent.calendarEvents.length > 0) {
      calendarEventsTotal += intent.calendarEvents.length;
      const daySegs = currentSegments.filter((s) => s.dateKey === key);
      for (const ev of intent.calendarEvents) {
        const evStart = new Date(ev.startTime).getTime();
        const evEnd = new Date(ev.endTime).getTime();
        const overlapped = daySegs.some((s) => s.startMs < evEnd && s.endMs > evStart);
        if (overlapped) calendarEventsMatched += 1;
      }
    }
  }

  const prioritiesScore = prioritiesTotal > 0 ? Math.round((prioritiesCompleted / prioritiesTotal) * 100) : null;

  // Time allocation vs daily category goals for tracked categories
  const goalCategories = categories.filter((c) => (c.dailyGoalMinutes || 0) > 0 && totalsByCategory.has(c.id));
  let allocationScore = null;
  if (goalCategories.length > 0) {
    const ratios = goalCategories.map((c) => {
      const actual = totalsByCategory.get(c.id) || 0;
      const target = c.dailyGoalMinutes * Math.max(1, activeDays);
      return Math.min(1, actual / Math.max(1, target));
    });
    allocationScore = Math.round((ratios.reduce((a, b) => a + b, 0) / ratios.length) * 100);
  }

  const calendarAvailable = Boolean(calendarConnected) && calendarEventsTotal > 0;
  const calendarScore = calendarAvailable ? Math.round((calendarEventsMatched / calendarEventsTotal) * 100) : null;

  let weightedSum = 0;
  let weightTotal = 0;
  if (calendarScore !== null) {
    weightedSum += calendarScore * 0.3;
    weightTotal += 0.3;
  }
  if (prioritiesScore !== null) {
    weightedSum += prioritiesScore * 0.5;
    weightTotal += 0.5;
  }
  if (allocationScore !== null) {
    weightedSum += allocationScore * 0.2;
    weightTotal += 0.2;
  }
  const adherenceOverall = weightTotal > 0 ? Math.round(weightedSum / weightTotal) : null;

  // Gentle, nonjudgmental observations
  const observations = [];
  if (categoryBreakdown.length > 0) {
    const top = categoryBreakdown[0];
    observations.push(
      `${top.name} made up ${top.percentage}% of your tracked time (${Math.round(top.minutes / 6) / 10}h) in this period.`
    );
  } else {
    observations.push('Start a timer on Home to begin growing your personal time insights.');
  }
  if (peakFocusWindow) {
    observations.push(`Your strongest Study & Work momentum clustered around ${peakFocusWindow}.`);
  }
  if (activeDays > 0) {
    observations.push(
      `You checked in on ${activeDays} of ${daysCount} ${daysCount === 1 ? 'day' : 'days'} (${consistencyPct}% tracking consistency).`
    );
  }
  if (prioritiesTotal > 0) {
    observations.push(
      `You completed ${prioritiesCompleted} of ${prioritiesTotal} personal daily ${prioritiesTotal === 1 ? 'intention' : 'intentions'}.`
    );
  }

  return {
    range,
    daysCount,
    totalMinutes: Math.round(totalMinutes),
    previousTotalMinutes: Math.round(previousTotalMinutes),
    deltaMinutes,
    deltaPct,
    dailyAverageMinutes,
    activeDays,
    consistencyPct,
    peakFocusWindow,
    categoryBreakdown,
    dailySeries,
    adherence: {
      overall: adherenceOverall,
      calendarAvailable,
      calendarScore,
      calendarEventsTotal,
      prioritiesScore,
      prioritiesCompleted,
      prioritiesTotal,
      allocationScore,
    },
    observations,
  };
}

/**
 * Enforces PRD §11 & §12 server-side privacy projection for friends in Bloom World.
 * Friends never expose private activity histories, schedules, or unpermitted live status.
 */
export function projectFriendForViewer(friend) {
  const canSeeActivity = Boolean(friend.shareLiveStatus) && friend.statusMode === 'online';
  return {
    id: friend.id,
    name: friend.name,
    handle: friend.handle,
    level: friend.level,
    weeklyXp: friend.shareWeeklyXp ? friend.weeklyXp : null,
    shareWeeklyXp: Boolean(friend.shareWeeklyXp),
    shareLiveStatus: Boolean(friend.shareLiveStatus),
    statusMode: friend.statusMode || 'offline',
    currentActivityName: canSeeActivity ? friend.currentActivityName || null : null,
    islandTheme: friend.islandTheme || 'pine-cove',
    decorations: Array.isArray(friend.decorations) ? friend.decorations : ['cabin', 'pines'],
    avatar: friend.avatar || { skinTone: '#E8C5A5', hairColor: '#4A3525', outfit: 'forest-tunic', hat: 'none' },
    encouragementsCount: friend.encouragementsCount || 0,
    lastEncouragedAt: friend.lastEncouragedAt || null,
    isSample: Boolean(friend.isSample),
  };
}

/**
 * Minimal read-only iCalendar (.ics) parser for importing fixed calendar commitments privately.
 */
export function parseIcsEvents(icsText, timeZone) {
  const tz = sanitizeTimeZone(timeZone);
  const events = [];
  const blocks = String(icsText || '').split('BEGIN:VEVENT').slice(1);
  for (const block of blocks) {
    const body = block.split('END:VEVENT')[0] || '';
    const unfolded = body.replace(/\r?\n[ \t]/g, '');
    const lines = unfolded.split(/\r?\n/);
    let summary = '';
    let dtStart = '';
    let dtEnd = '';
    for (const line of lines) {
      if (line.startsWith('SUMMARY')) summary = line.split(':').slice(1).join(':').trim();
      if (line.startsWith('DTSTART')) dtStart = line.split(':').slice(1).join(':').trim();
      if (line.startsWith('DTEND')) dtEnd = line.split(':').slice(1).join(':').trim();
    }
    const startIso = parseIcsDate(dtStart);
    const endIso = parseIcsDate(dtEnd) || (startIso ? new Date(new Date(startIso).getTime() + 3600000).toISOString() : null);
    if (summary && startIso && endIso) {
      events.push({
        id: `cal-${Math.random().toString(36).slice(2, 10)}`,
        title: summary.slice(0, 100),
        startTime: startIso,
        endTime: endIso,
        dateKey: getDateKeyInTz(new Date(startIso), tz),
      });
    }
  }
  return events;
}

function parseIcsDate(raw) {
  if (!raw) return null;
  const clean = raw.trim();
  // YYYYMMDDTHHMMSSZ or YYYYMMDDTHHMMSS
  const m = clean.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/);
  if (!m) return null;
  const [, y, mo, d, h = '09', mi = '00', s = '00', z] = m;
  const iso = `${y}-${mo}-${d}T${h}:${mi}:${s}${z ? 'Z' : 'Z'}`;
  const dt = new Date(iso);
  return Number.isNaN(dt.getTime()) ? null : dt.toISOString();
}
