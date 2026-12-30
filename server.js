import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import {
  DEFAULT_PROFILE,
  STARTER_ACHIEVEMENTS,
  STARTER_CATEGORIES,
  STARTER_FRIENDS,
  STARTER_INVENTORY,
  buildMissionsForPeriod,
} from './server/seedData.js';
import {
  calculateSessionXp,
  computeStats,
  computeStreakDays,
  evaluateAchievements,
  evaluateMissions,
  findDayGaps,
  getDateKeyInTz,
  getLevelInfo,
  getWeekKeyInTz,
  hasSessionOverlap,
  parseIcsEvents,
  projectFriendForViewer,
  sanitizeTimeZone,
  splitSessionByDay,
} from './server/bloomLogic.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const configPath = path.join(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));

const adminApp =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp({ projectId: firebaseConfig.projectId });

const db = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);

const app = express();
app.use(express.json({ limit: '1mb' }));

// Collection references
const colProfiles = db.collection('profiles');
const colCategories = db.collection('categories');
const colSessions = db.collection('sessions');
const colIntentions = db.collection('intentions');
const colMissions = db.collection('missions');
const colXpTransactions = db.collection('xp_transactions');
const colInventory = db.collection('inventory');
const colFriends = db.collection('world_friends');
const colAchievements = db.collection('achievements');

let seedPromise = null;

async function ensureSeeded(preferredTz) {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    const profileRef = colProfiles.doc('default');
    const profileSnap = await profileRef.get();
    const nowIso = new Date().toISOString();
    const tz = sanitizeTimeZone(preferredTz || DEFAULT_PROFILE.timezone);

    if (!profileSnap.exists) {
      const batch = db.batch();
      batch.set(profileRef, {
        ...DEFAULT_PROFILE,
        timezone: tz,
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      for (const cat of STARTER_CATEGORIES) {
        batch.set(colCategories.doc(cat.id), { ...cat, createdAt: nowIso });
      }
      for (const item of STARTER_INVENTORY) {
        batch.set(colInventory.doc(item.id), {
          ...item,
          unlockedAt: item.unlocked ? nowIso : '',
        });
      }
      for (const ach of STARTER_ACHIEVEMENTS) {
        batch.set(colAchievements.doc(ach.id), { ...ach, unlockedAt: '' });
      }
      for (const friend of STARTER_FRIENDS) {
        batch.set(colFriends.doc(friend.id), { ...friend, createdAt: nowIso });
      }

      await batch.commit();
    }
  })().catch((err) => {
    seedPromise = null;
    throw err;
  });
  return seedPromise;
}

async function ensurePeriodMissions(dayKey, weekKey) {
  const templates = buildMissionsForPeriod(dayKey, weekKey);
  const refs = templates.map((m) => colMissions.doc(m.id));
  const snaps = await db.getAll(...refs);
  const batch = db.batch();
  let writes = 0;
  snaps.forEach((snap, idx) => {
    if (!snap.exists) {
      batch.set(refs[idx], templates[idx]);
      writes += 1;
    }
  });
  if (writes > 0) await batch.commit();
}

async function syncLevelUnlocks(level) {
  const levelUnlocks = [];
  if (level >= 3) levelUnlocks.push('island-bookshelf');
  if (level >= 4) levelUnlocks.push('island-waterfall');
  if (levelUnlocks.length === 0) return;

  const nowIso = new Date().toISOString();
  const refs = levelUnlocks.map((id) => colInventory.doc(id));
  const snaps = await db.getAll(...refs);
  const batch = db.batch();
  let dirty = false;
  snaps.forEach((snap, i) => {
    if (snap.exists && !snap.data().unlocked) {
      batch.update(refs[i], { unlocked: true, unlockedAt: nowIso });
      dirty = true;
    }
  });
  if (dirty) await batch.commit();
}

async function loadAllState(reqTz) {
  await ensureSeeded(reqTz);

  const [
    profileSnap,
    catSnap,
    sessSnap,
    intSnap,
    txSnap,
    invSnap,
    friendSnap,
    achSnap,
  ] = await Promise.all([
    colProfiles.doc('default').get(),
    colCategories.orderBy('sortOrder', 'asc').get(),
    colSessions.orderBy('startTime', 'desc').limit(500).get(),
    colIntentions.limit(90).get(),
    colXpTransactions.orderBy('createdAt', 'desc').limit(200).get(),
    colInventory.get(),
    colFriends.get(),
    colAchievements.get(),
  ]);

  const profile = profileSnap.exists ? { id: profileSnap.id, ...profileSnap.data() } : { ...DEFAULT_PROFILE };
  const tz = sanitizeTimeZone(reqTz || profile.timezone);
  const nowMs = Date.now();
  const dayKey = getDateKeyInTz(new Date(nowMs), tz);
  const weekKey = getWeekKeyInTz(new Date(nowMs), tz);

  await ensurePeriodMissions(dayKey, weekKey);
  const missionSnap = await colMissions.where('periodKey', 'in', [dayKey, weekKey]).get();

  const categories = catSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const sessions = sessSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const intentionsMap = new Map(intSnap.docs.map((d) => [d.id, { dateKey: d.id, ...d.data() }]));
  const xpTransactions = txSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const inventory = invSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const rawFriends = friendSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const rawMissions = missionSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const rawAchievements = achSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

  const activeSession = sessions.find((s) => !s.endTime) || null;
  const levelInfo = getLevelInfo(profile.totalXp);
  const streakDays = computeStreakDays(sessions, tz, nowMs);

  const todaySegments = sessions
    .flatMap((s) => splitSessionByDay(s, tz, nowMs))
    .filter((seg) => seg.dateKey === dayKey)
    .sort((a, b) => a.startMs - b.startMs);
  const todayGaps = findDayGaps(todaySegments, 15);
  const todayTotalMinutes = Math.round(todaySegments.reduce((sum, s) => sum + s.durationMinutes, 0));

  const todayXpEarned = xpTransactions
    .filter((tx) => getDateKeyInTz(new Date(tx.createdAt), tz) === dayKey)
    .reduce((sum, tx) => sum + (tx.amount || 0), 0);

  const weeklyXpEarned = xpTransactions
    .filter((tx) => tx.weekKey === weekKey)
    .reduce((sum, tx) => sum + (tx.amount || 0), 0);

  const missions = evaluateMissions(rawMissions, sessions, intentionsMap, tz, nowMs);
  const achievements = evaluateAchievements(rawAchievements, sessions, intentionsMap, inventory, tz, nowMs);
  const friends = rawFriends.map(projectFriendForViewer);

  // Weekly leaderboard (Monday-Sunday) showing only approved fields: username, avatar, weeklyXp, rank
  const leaderboardEntries = [];
  if (profile.privacy?.shareWeeklyXp !== false) {
    leaderboardEntries.push({
      id: 'self',
      name: profile.displayName,
      handle: 'You',
      level: levelInfo.level,
      weeklyXp: weeklyXpEarned,
      avatar: profile.avatar,
      isSelf: true,
      isSample: false,
    });
  }
  for (const f of friends) {
    if (f.shareWeeklyXp && typeof f.weeklyXp === 'number') {
      leaderboardEntries.push({
        id: f.id,
        name: f.name,
        handle: f.handle,
        level: f.level,
        weeklyXp: f.weeklyXp,
        avatar: f.avatar,
        isSelf: false,
        isSample: f.isSample,
      });
    }
  }
  leaderboardEntries.sort((a, b) => b.weeklyXp - a.weeklyXp);
  const leaderboard = leaderboardEntries.map((entry, idx) => ({ ...entry, rank: idx + 1 }));

  const intentionsToday = intentionsMap.get(dayKey) || {
    dateKey: dayKey,
    priorities: [],
    calendarEvents: [],
    reflection: '',
  };

  const statsWeek = computeStats('week', sessions, categories, intentionsMap, tz, profile.calendarConnected, nowMs);

  return {
    serverNow: new Date(nowMs).toISOString(),
    dayKey,
    weekKey,
    profile: {
      ...profile,
      timezone: tz,
      levelInfo,
      streakDays,
      todayXpEarned,
      weeklyXpEarned,
    },
    categories,
    sessions,
    activeSession,
    todaySegments,
    todayGaps,
    todayTotalMinutes,
    intentionsToday,
    missions,
    xpTransactions: xpTransactions.slice(0, 40),
    inventory,
    friends,
    leaderboard,
    achievements,
    stats: statsWeek,
  };
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'bloom', database: firebaseConfig.firestoreDatabaseId });
});

// Full bootstrap state
app.get('/api/bootstrap', async (req, res, next) => {
  try {
    const state = await loadAllState(typeof req.query.tz === 'string' ? req.query.tz : undefined);
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// Start or switch activity session atomically (prevents overlapping active sessions)
app.post('/api/sessions/start', async (req, res, next) => {
  try {
    const { categoryId, note = '' } = req.body || {};
    if (!categoryId || typeof categoryId !== 'string' || categoryId.length > 64) {
      return res.status(400).json({ error: 'Valid categoryId is required.' });
    }
    const cleanNote = String(note || '').trim().slice(0, 200);
    await ensureSeeded();

    const catSnap = await colCategories.doc(categoryId).get();
    if (!catSnap.exists) {
      return res.status(404).json({ error: 'Activity category not found.' });
    }

    const nowIso = new Date().toISOString();
    const nowMs = Date.parse(nowIso);

    const result = await db.runTransaction(async (tx) => {
      const profileRef = colProfiles.doc('default');
      const profileSnap = await tx.get(profileRef);
      const profile = profileSnap.data() || DEFAULT_PROFILE;
      const tz = sanitizeTimeZone(profile.timezone);
      const dayKey = getDateKeyInTz(new Date(nowMs), tz);
      const weekKey = getWeekKeyInTz(new Date(nowMs), tz);

      const activeQuery = await tx.get(colSessions.where('endTime', '==', null));
      const todayTxSnap = await tx.get(colXpTransactions.where('weekKey', '==', weekKey));
      const todaySessionXp = todayTxSnap.docs
        .map((d) => d.data())
        .filter((t) => t.source === 'session' && getDateKeyInTz(new Date(t.createdAt), tz) === dayKey)
        .reduce((sum, t) => sum + (t.amount || 0), 0);

      let xpGained = 0;
      let runningDailyXp = todaySessionXp;

      for (const doc of activeQuery.docs) {
        const prev = doc.data();
        const durMin = Math.max(0, (nowMs - Date.parse(prev.startTime)) / 60000);
        const awarded = calculateSessionXp(durMin, runningDailyXp);
        runningDailyXp += awarded;
        xpGained += awarded;

        tx.update(doc.ref, {
          endTime: nowIso,
          xpAwarded: awarded,
          updatedAt: nowIso,
        });

        if (awarded > 0) {
          const txRef = colXpTransactions.doc(`session-${doc.id}`);
          tx.set(txRef, {
            source: 'session',
            sourceId: doc.id,
            amount: awarded,
            reason: `Tracked ${Math.round(durMin)} min of ${prev.categoryId}`,
            weekKey,
            createdAt: nowIso,
          });
        }
      }

      if (xpGained > 0) {
        const newTotalXp = (profile.totalXp || 0) + xpGained;
        const newLevel = getLevelInfo(newTotalXp).level;
        tx.update(profileRef, {
          totalXp: newTotalXp,
          level: newLevel,
          updatedAt: nowIso,
        });
      }

      const newSessRef = colSessions.doc();
      const newSession = {
        categoryId,
        note: cleanNote,
        startTime: nowIso,
        endTime: null,
        isManual: false,
        xpAwarded: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      tx.set(newSessRef, newSession);

      return { sessionId: newSessRef.id, xpGained, newLevel: getLevelInfo((profile.totalXp || 0) + xpGained).level };
    });

    await syncLevelUnlocks(result.newLevel);
    const state = await loadAllState();
    res.json({ ...state, xpGained: result.xpGained });
  } catch (err) {
    next(err);
  }
});

// Stop currently active session (optional custom endTime to trim forgotten timers)
app.post('/api/sessions/stop', async (req, res, next) => {
  try {
    const { endTime, note } = req.body || {};
    await ensureSeeded();

    const nowIso = endTime ? new Date(endTime).toISOString() : new Date().toISOString();
    const stopMs = Date.parse(nowIso);
    if (!Number.isFinite(stopMs)) {
      return res.status(400).json({ error: 'Invalid endTime.' });
    }

    const result = await db.runTransaction(async (tx) => {
      const profileRef = colProfiles.doc('default');
      const profileSnap = await tx.get(profileRef);
      const profile = profileSnap.data() || DEFAULT_PROFILE;
      const tz = sanitizeTimeZone(profile.timezone);
      const dayKey = getDateKeyInTz(new Date(stopMs), tz);
      const weekKey = getWeekKeyInTz(new Date(stopMs), tz);

      const activeQuery = await tx.get(colSessions.where('endTime', '==', null));
      if (activeQuery.empty) {
        return { xpGained: 0, newLevel: profile.level || 1 };
      }

      const todayTxSnap = await tx.get(colXpTransactions.where('weekKey', '==', weekKey));
      let runningDailyXp = todayTxSnap.docs
        .map((d) => d.data())
        .filter((t) => t.source === 'session' && getDateKeyInTz(new Date(t.createdAt), tz) === dayKey)
        .reduce((sum, t) => sum + (t.amount || 0), 0);

      let xpGained = 0;

      for (const doc of activeQuery.docs) {
        const prev = doc.data();
        const startMs = Date.parse(prev.startTime);
        const safeEndIso = stopMs < startMs ? prev.startTime : nowIso;
        const durMin = Math.max(0, (Date.parse(safeEndIso) - startMs) / 60000);
        const awarded = calculateSessionXp(durMin, runningDailyXp);
        runningDailyXp += awarded;
        xpGained += awarded;

        const updates = {
          endTime: safeEndIso,
          xpAwarded: awarded,
          updatedAt: new Date().toISOString(),
        };
        if (typeof note === 'string') {
          updates.note = note.trim().slice(0, 200);
        }
        tx.update(doc.ref, updates);

        if (awarded > 0) {
          tx.set(colXpTransactions.doc(`session-${doc.id}`), {
            source: 'session',
            sourceId: doc.id,
            amount: awarded,
            reason: `Completed ${Math.round(durMin)} min of ${prev.categoryId}`,
            weekKey,
            createdAt: new Date().toISOString(),
          });
        }
      }

      const newTotalXp = (profile.totalXp || 0) + xpGained;
      const newLevel = getLevelInfo(newTotalXp).level;
      if (xpGained > 0) {
        tx.update(profileRef, {
          totalXp: newTotalXp,
          level: newLevel,
          updatedAt: new Date().toISOString(),
        });
      }

      return { xpGained, newLevel };
    });

    await syncLevelUnlocks(result.newLevel);
    const state = await loadAllState();
    res.json({ ...state, xpGained: result.xpGained });
  } catch (err) {
    next(err);
  }
});

// Create a manual past session (does not farm XP; checks overlaps)
app.post('/api/sessions/manual', async (req, res, next) => {
  try {
    const { categoryId, startTime, endTime, note = '' } = req.body || {};
    if (!categoryId || !startTime || !endTime) {
      return res.status(400).json({ error: 'categoryId, startTime, and endTime are required.' });
    }
    const startMs = Date.parse(startTime);
    const endMs = Date.parse(endTime);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
      return res.status(400).json({ error: 'End time must be after start time.' });
    }
    if (endMs - startMs > 24 * 3600 * 1000) {
      return res.status(400).json({ error: 'Manual sessions cannot exceed 24 hours.' });
    }

    await ensureSeeded();
    const existingSnap = await colSessions.orderBy('startTime', 'desc').limit(300).get();
    const existing = existingSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (hasSessionOverlap(existing, startMs, endMs)) {
      return res.status(409).json({ error: 'This time range overlaps with an existing tracked session.' });
    }

    const nowIso = new Date().toISOString();
    await colSessions.add({
      categoryId: String(categoryId).slice(0, 64),
      note: String(note || '').trim().slice(0, 200),
      startTime: new Date(startMs).toISOString(),
      endTime: new Date(endMs).toISOString(),
      isManual: true,
      xpAwarded: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    const state = await loadAllState();
    res.status(201).json(state);
  } catch (err) {
    next(err);
  }
});

// Edit an existing session (never grants duplicate XP; prevents overlaps)
app.patch('/api/sessions/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { categoryId, startTime, endTime, note } = req.body || {};
    const ref = colSessions.doc(id);
    const snap = await ref.get();
    if (!snap.exists) return res.status(404).json({ error: 'Session not found.' });

    const current = snap.data();
    const nextStart = startTime ? new Date(startTime).toISOString() : current.startTime;
    const nextEnd = endTime === null ? null : endTime ? new Date(endTime).toISOString() : current.endTime;
    const startMs = Date.parse(nextStart);
    const endMs = nextEnd ? Date.parse(nextEnd) : Date.now();
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || (nextEnd && endMs <= startMs)) {
      return res.status(400).json({ error: 'End time must be after start time.' });
    }

    const existingSnap = await colSessions.orderBy('startTime', 'desc').limit(300).get();
    const existing = existingSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (hasSessionOverlap(existing, startMs, endMs, id)) {
      return res.status(409).json({ error: 'Updated time range overlaps with another session.' });
    }

    const updates = {
      startTime: nextStart,
      endTime: nextEnd,
      updatedAt: new Date().toISOString(),
    };
    if (typeof categoryId === 'string' && categoryId.trim()) {
      updates.categoryId = categoryId.trim().slice(0, 64);
    }
    if (typeof note === 'string') {
      updates.note = note.trim().slice(0, 200);
    }

    await ref.update(updates);
    const state = await loadAllState();
    res.json(state);
  } catch (err) {
    next(err);
  }
});

app.delete('/api/sessions/:id', async (req, res, next) => {
  try {
    const ref = colSessions.doc(req.params.id);
    const snap = await ref.get();
    if (!snap.exists) return res.status(404).json({ error: 'Session not found.' });
    await ref.delete();
    const state = await loadAllState();
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// Categories CRUD
app.post('/api/categories', async (req, res, next) => {
  try {
    const { name, icon = 'Leaf', color = '#4D7C5B', dailyGoalMinutes = 0 } = req.body || {};
    const cleanName = String(name || '').trim().slice(0, 40);
    if (!cleanName) return res.status(400).json({ error: 'Category name is required.' });
    const hexColor = /^#[0-9a-fA-F]{6}$/.test(color) ? color : '#4D7C5B';
    const slug = `${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28)}-${Math.random().toString(36).slice(2, 6)}`;

    const existing = await colCategories.get();
    await colCategories.doc(slug).set({
      name: cleanName,
      icon: String(icon).slice(0, 32),
      color: hexColor,
      dailyGoalMinutes: Math.max(0, Math.min(720, Number(dailyGoalMinutes) || 0)),
      isDefault: false,
      sortOrder: existing.size + 1,
      createdAt: new Date().toISOString(),
    });

    const state = await loadAllState();
    res.status(201).json(state);
  } catch (err) {
    next(err);
  }
});

app.delete('/api/categories/:id', async (req, res, next) => {
  try {
    const ref = colCategories.doc(req.params.id);
    const snap = await ref.get();
    if (!snap.exists) return res.status(404).json({ error: 'Category not found.' });
    if (snap.data().isDefault) {
      return res.status(400).json({ error: 'Starter categories cannot be deleted.' });
    }
    await ref.delete();
    const state = await loadAllState();
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// Daily intentions & private calendar commitments
app.put('/api/intentions/:dateKey', async (req, res, next) => {
  try {
    const { dateKey } = req.params;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
      return res.status(400).json({ error: 'Invalid dateKey format (expected YYYY-MM-DD).' });
    }
    const { priorities = [], reflection = '', calendarEvents } = req.body || {};
    const cleanPriorities = Array.isArray(priorities)
      ? priorities.slice(0, 8).map((p) => ({
          id: String(p.id || Math.random().toString(36).slice(2, 9)).slice(0, 32),
          text: String(p.text || '').trim().slice(0, 120),
          categoryId: p.categoryId ? String(p.categoryId).slice(0, 64) : '',
          completed: Boolean(p.completed),
        })).filter((p) => p.text.length > 0)
      : [];

    const existing = await colIntentions.doc(dateKey).get();
    const prevEvents = existing.exists && Array.isArray(existing.data().calendarEvents) ? existing.data().calendarEvents : [];

    const cleanEvents = Array.isArray(calendarEvents)
      ? calendarEvents.slice(0, 20).map((e) => ({
          id: String(e.id || Math.random().toString(36).slice(2, 9)).slice(0, 32),
          title: String(e.title || '').trim().slice(0, 100),
          startTime: new Date(e.startTime).toISOString(),
          endTime: new Date(e.endTime).toISOString(),
        }))
      : prevEvents;

    await colIntentions.doc(dateKey).set({
      dateKey,
      priorities: cleanPriorities,
      calendarEvents: cleanEvents,
      reflection: String(reflection || '').trim().slice(0, 500),
      updatedAt: new Date().toISOString(),
    });

    const state = await loadAllState();
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// Private read-only .ics calendar import
app.post('/api/calendar/import-ics', async (req, res, next) => {
  try {
    const { icsContent } = req.body || {};
    if (!icsContent || typeof icsContent !== 'string') {
      return res.status(400).json({ error: 'ICS file content is required.' });
    }
    const profileSnap = await colProfiles.doc('default').get();
    const tz = sanitizeTimeZone(profileSnap.data()?.timezone);
    const parsed = parseIcsEvents(icsContent, tz);
    if (parsed.length === 0) {
      return res.status(400).json({ error: 'No valid calendar events found in the uploaded .ics file.' });
    }

    const byDate = new Map();
    for (const ev of parsed.slice(0, 100)) {
      if (!byDate.has(ev.dateKey)) byDate.set(ev.dateKey, []);
      byDate.get(ev.dateKey).push({
        id: ev.id,
        title: ev.title,
        startTime: ev.startTime,
        endTime: ev.endTime,
      });
    }

    const nowIso = new Date().toISOString();
    for (const [dateKey, evs] of byDate.entries()) {
      const ref = colIntentions.doc(dateKey);
      const snap = await ref.get();
      const prev = snap.exists ? snap.data() : { dateKey, priorities: [], calendarEvents: [], reflection: '' };
      await ref.set({
        ...prev,
        calendarEvents: [...(prev.calendarEvents || []), ...evs].slice(0, 25),
        updatedAt: nowIso,
      });
    }

    await colProfiles.doc('default').update({ calendarConnected: true, updatedAt: nowIso });
    const state = await loadAllState();
    res.json({ ...state, importedCount: parsed.length });
  } catch (err) {
    next(err);
  }
});

// Disconnect / clear private calendar commitments
app.post('/api/calendar/disconnect', async (_req, res, next) => {
  try {
    const nowIso = new Date().toISOString();
    const snap = await colIntentions.limit(90).get();
    const batch = db.batch();
    snap.docs.forEach((d) => {
      if (Array.isArray(d.data().calendarEvents) && d.data().calendarEvents.length > 0) {
        batch.update(d.ref, { calendarEvents: [], updatedAt: nowIso });
      }
    });
    batch.update(colProfiles.doc('default'), { calendarConnected: false, updatedAt: nowIso });
    await batch.commit();
    const state = await loadAllState();
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// Idempotent Mission Claim (transactional — prevents duplicate claims!)
app.post('/api/missions/:id/claim', async (req, res, next) => {
  try {
    const missionId = req.params.id;
    const stateBefore = await loadAllState();
    const evaluated = stateBefore.missions.find((m) => m.id === missionId);
    if (!evaluated) return res.status(404).json({ error: 'Mission not found.' });
    if (evaluated.claimed) return res.status(409).json({ error: 'Mission reward already claimed.' });
    if (!evaluated.completed) {
      return res.status(400).json({ error: 'Mission is not completed yet.' });
    }

    const nowIso = new Date().toISOString();
    const txResult = await db.runTransaction(async (tx) => {
      const mRef = colMissions.doc(missionId);
      const mSnap = await tx.get(mRef);
      if (!mSnap.exists || mSnap.data().claimed) {
        throw Object.assign(new Error('Mission already claimed.'), { status: 409 });
      }
      const mission = mSnap.data();
      const profileRef = colProfiles.doc('default');
      const profileSnap = await tx.get(profileRef);
      const profile = profileSnap.data() || DEFAULT_PROFILE;
      const tz = sanitizeTimeZone(profile.timezone);
      const weekKey = getWeekKeyInTz(new Date(), tz);

      const newTotalXp = (profile.totalXp || 0) + (mission.xpReward || 0);
      const newLevel = getLevelInfo(newTotalXp).level;

      tx.update(mRef, { claimed: true, claimedAt: nowIso });
      tx.set(colXpTransactions.doc(`mission-${missionId}`), {
        source: 'mission',
        sourceId: missionId,
        amount: mission.xpReward || 0,
        reason: `Completed mission: ${mission.title}`,
        weekKey,
        createdAt: nowIso,
      });
      tx.update(profileRef, {
        totalXp: newTotalXp,
        level: newLevel,
        updatedAt: nowIso,
      });

      let unlockedItemName = null;
      if (mission.cosmeticRewardId) {
        const invRef = colInventory.doc(mission.cosmeticRewardId);
        const invSnap = await tx.get(invRef);
        if (invSnap.exists && !invSnap.data().unlocked) {
          tx.update(invRef, { unlocked: true, unlockedAt: nowIso });
          unlockedItemName = invSnap.data().name;
        }
      }

      return { xpGained: mission.xpReward || 0, newLevel, unlockedItemName };
    });

    await syncLevelUnlocks(txResult.newLevel);
    const state = await loadAllState();
    res.json({ ...state, ...txResult });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

// Customize personal mission target within healthy bounds
app.patch('/api/missions/:id', async (req, res, next) => {
  try {
    const { targetValue } = req.body || {};
    const ref = colMissions.doc(req.params.id);
    const snap = await ref.get();
    if (!snap.exists) return res.status(404).json({ error: 'Mission not found.' });
    if (snap.data().claimed) return res.status(400).json({ error: 'Cannot adjust a completed mission.' });

    const maxHealthy = snap.data().unit === 'min' ? 720 : snap.data().unit === 'days' ? 7 : 12;
    const nextVal = Math.max(1, Math.min(maxHealthy, Math.round(Number(targetValue) || 1)));
    await ref.update({ targetValue: nextVal });

    const state = await loadAllState();
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// Idempotent Achievement Claim
app.post('/api/achievements/:id/claim', async (req, res, next) => {
  try {
    const achId = req.params.id;
    const stateBefore = await loadAllState();
    const evaluated = stateBefore.achievements.find((a) => a.id === achId);
    if (!evaluated) return res.status(404).json({ error: 'Achievement not found.' });
    if (evaluated.claimed) return res.status(409).json({ error: 'Achievement already claimed.' });
    if (!evaluated.unlocked) return res.status(400).json({ error: 'Achievement not unlocked yet.' });

    const nowIso = new Date().toISOString();
    const result = await db.runTransaction(async (tx) => {
      const aRef = colAchievements.doc(achId);
      const aSnap = await tx.get(aRef);
      if (!aSnap.exists || aSnap.data().claimed) {
        throw Object.assign(new Error('Achievement already claimed.'), { status: 409 });
      }
      const ach = aSnap.data();
      const profileRef = colProfiles.doc('default');
      const profileSnap = await tx.get(profileRef);
      const profile = profileSnap.data() || DEFAULT_PROFILE;
      const tz = sanitizeTimeZone(profile.timezone);
      const weekKey = getWeekKeyInTz(new Date(), tz);
      const newTotalXp = (profile.totalXp || 0) + (ach.xpReward || 0);
      const newLevel = getLevelInfo(newTotalXp).level;

      tx.update(aRef, { unlocked: true, claimed: true, unlockedAt: nowIso });
      tx.set(colXpTransactions.doc(`achievement-${achId}`), {
        source: 'achievement',
        sourceId: achId,
        amount: ach.xpReward || 0,
        reason: `Achievement unlocked: ${ach.title}`,
        weekKey,
        createdAt: nowIso,
      });
      tx.update(profileRef, { totalXp: newTotalXp, level: newLevel, updatedAt: nowIso });
      return { xpGained: ach.xpReward || 0, newLevel };
    });

    await syncLevelUnlocks(result.newLevel);
    const state = await loadAllState();
    res.json({ ...state, xpGained: result.xpGained });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

// Inventory: equip avatar cosmetic or place/move/remove island decoration
app.post('/api/inventory/:id/update', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { equipped, placed, x, y } = req.body || {};
    const ref = colInventory.doc(id);
    const snap = await ref.get();
    if (!snap.exists) return res.status(404).json({ error: 'Item not found.' });

    const item = snap.data();
    if (!item.unlocked) return res.status(403).json({ error: 'This cosmetic has not been unlocked yet.' });

    if (item.kind === 'avatar') {
      const nextEquipped = Boolean(equipped);
      const sameSlotSnap = await colInventory.where('kind', '==', 'avatar').where('slot', '==', item.slot).get();
      const batch = db.batch();
      sameSlotSnap.docs.forEach((doc) => {
        batch.update(doc.ref, { equipped: doc.id === id ? nextEquipped : false });
      });

      const avatarField = item.slot === 'outfit' ? 'avatar.outfit' : item.slot === 'hat' ? 'avatar.hat' : 'avatar.accessory';
      batch.update(colProfiles.doc('default'), {
        [avatarField]: nextEquipped ? item.icon : 'none',
        updatedAt: new Date().toISOString(),
      });
      await batch.commit();
    } else {
      const updates = {};
      if (typeof placed === 'boolean') updates.placed = placed;
      if (typeof x === 'number' && Number.isFinite(x)) updates.x = Math.max(15, Math.min(85, Math.round(x)));
      if (typeof y === 'number' && Number.isFinite(y)) updates.y = Math.max(22, Math.min(76, Math.round(y)));
      await ref.update(updates);
    }

    const state = await loadAllState();
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// Profile & Privacy settings
app.patch('/api/profile', async (req, res, next) => {
  try {
    const { displayName, bio, timezone, avatar, privacy } = req.body || {};
    const ref = colProfiles.doc('default');
    const snap = await ref.get();
    const prev = snap.exists ? snap.data() : DEFAULT_PROFILE;

    const updates = { updatedAt: new Date().toISOString() };
    if (typeof displayName === 'string' && displayName.trim()) {
      updates.displayName = displayName.trim().slice(0, 60);
    }
    if (typeof bio === 'string') {
      updates.bio = bio.trim().slice(0, 200);
    }
    if (typeof timezone === 'string') {
      updates.timezone = sanitizeTimeZone(timezone);
    }
    if (avatar && typeof avatar === 'object') {
      updates.avatar = {
        ...prev.avatar,
        skinTone: typeof avatar.skinTone === 'string' ? avatar.skinTone.slice(0, 16) : prev.avatar.skinTone,
        hairStyle: typeof avatar.hairStyle === 'string' ? avatar.hairStyle.slice(0, 24) : prev.avatar.hairStyle,
        hairColor: typeof avatar.hairColor === 'string' ? avatar.hairColor.slice(0, 16) : prev.avatar.hairColor,
      };
    }
    if (privacy && typeof privacy === 'object') {
      const validModes = new Set(['online', 'hidden', 'offline']);
      updates.privacy = {
        shareWeeklyXp:
          typeof privacy.shareWeeklyXp === 'boolean' ? privacy.shareWeeklyXp : prev.privacy.shareWeeklyXp,
        shareLiveStatus:
          typeof privacy.shareLiveStatus === 'boolean' ? privacy.shareLiveStatus : prev.privacy.shareLiveStatus,
        statusMode: validModes.has(privacy.statusMode) ? privacy.statusMode : prev.privacy.statusMode,
        showProfileAndIsland:
          typeof privacy.showProfileAndIsland === 'boolean'
            ? privacy.showProfileAndIsland
            : prev.privacy.showProfileAndIsland,
      };
    }

    await ref.update(updates);
    const state = await loadAllState();
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// World friends: invite / add friend island
app.post('/api/friends', async (req, res, next) => {
  try {
    const { name, handle, shareWeeklyXp = true, shareLiveStatus = false } = req.body || {};
    const cleanName = String(name || '').trim().slice(0, 60);
    if (!cleanName) return res.status(400).json({ error: 'Friend name is required.' });
    const cleanHandle =
      String(handle || '')
        .trim()
        .replace(/^@?/, '@')
        .slice(0, 40) || `@${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '')}`;

    const themes = ['pine-cove', 'mossy-ridge', 'cedar-bay', 'fern-hollow'];
    await colFriends.add({
      name: cleanName,
      handle: cleanHandle,
      level: 1,
      weeklyXp: 85,
      shareWeeklyXp: Boolean(shareWeeklyXp),
      shareLiveStatus: Boolean(shareLiveStatus),
      statusMode: shareLiveStatus ? 'online' : 'hidden',
      currentActivityName: shareLiveStatus ? 'Free Time' : '',
      islandTheme: themes[Math.floor(Math.random() * themes.length)],
      decorations: ['tent', 'pines', 'wildflowers'],
      avatar: { skinTone: '#E8C5A5', hairColor: '#4A3525', outfit: 'forest-tunic', hat: 'explorer-hat' },
      encouragementsCount: 0,
      isSample: false,
      createdAt: new Date().toISOString(),
    });

    const state = await loadAllState();
    res.status(201).json(state);
  } catch (err) {
    next(err);
  }
});

// Send warm encouragement to a friend island
app.post('/api/friends/:id/encourage', async (req, res, next) => {
  try {
    const ref = colFriends.doc(req.params.id);
    const snap = await ref.get();
    if (!snap.exists) return res.status(404).json({ error: 'Friend island not found.' });
    await ref.update({
      encouragementsCount: (snap.data().encouragementsCount || 0) + 1,
      lastEncouragedAt: new Date().toISOString(),
    });
    const state = await loadAllState();
    res.json(state);
  } catch (err) {
    next(err);
  }
});

// Period stats (day / week / month)
app.get('/api/stats', async (req, res, next) => {
  try {
    const range = ['day', 'week', 'month'].includes(req.query.range) ? req.query.range : 'week';
    await ensureSeeded();
    const [profileSnap, catSnap, sessSnap, intSnap] = await Promise.all([
      colProfiles.doc('default').get(),
      colCategories.orderBy('sortOrder', 'asc').get(),
      colSessions.orderBy('startTime', 'desc').limit(600).get(),
      colIntentions.limit(90).get(),
    ]);
    const profile = profileSnap.data() || DEFAULT_PROFILE;
    const tz = sanitizeTimeZone(typeof req.query.tz === 'string' ? req.query.tz : profile.timezone);
    const categories = catSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const sessions = sessSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const intentionsMap = new Map(intSnap.docs.map((d) => [d.id, { dateKey: d.id, ...d.data() }]));

    const stats = computeStats(range, sessions, categories, intentionsMap, tz, profile.calendarConnected);
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

// Export user data as JSON (PRD §12 data-management controls)
app.get('/api/export', async (_req, res, next) => {
  try {
    const state = await loadAllState();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="bloom-export-${state.dayKey}.json"`);
    res.send(JSON.stringify(state, null, 2));
  } catch (err) {
    next(err);
  }
});

// Serve built React frontend in production
const distDir = path.join(__dirname, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// Structured API error handler
app.use((err, _req, res, _next) => {
  console.error('Bloom server error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'An unexpected server error occurred.',
  });
});

const port = Number(process.env.PORT) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.listen(port, host, () => {
  console.log(`Bloom listening on http://localhost:${port}`);
});
