// ============================================================================
// HAMMERSHUS 3D · GLOBAL CLOUD HIGH SCORE LEADERBOARD
// Backed by Google Cloud Firestore (multi-region Europe `eur3`, append-only)
// with instant localStorage cache + automatic offline retry sync!
// ============================================================================

const PROJECT_ID = 'hammershus-3d-scores';
const DOCS_URL = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/scores`;
const QUERY_URL = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents:runQuery`;

const CACHE_KEY = 'hammershus_global_scores_v2';
const PENDING_KEY = 'hammershus_pending_scores_v2';
const NAME_KEY = 'hammershus_player_name';
const DAY_MS = 24 * 60 * 60 * 1000;

let memoryScores = loadCachedScores();
let lastSyncAt = 0;
let syncPromise = null;

export function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[ch]);
}

function loadCachedScores() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

function saveCachedScores(list) {
  memoryScores = list;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(list.slice(0, 500)));
  } catch {}
}

function loadPendingScores() {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

function savePendingScores(list) {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(list.slice(0, 50)));
  } catch {}
}

function docToScore(doc) {
  if (!doc || !doc.fields) return null;
  const f = doc.fields;
  const id = (doc.name || '').split('/').pop() || `doc-${Math.random().toString(36).slice(2, 8)}`;
  return {
    id,
    name: String(f.name?.stringValue || 'Pilot').slice(0, 24),
    score: Number(f.score?.integerValue ?? f.score?.doubleValue ?? 0),
    level: Number(f.level?.integerValue ?? 1),
    destruction: Number(f.destruction?.integerValue ?? 0),
    grade: String(f.grade?.stringValue || 'B'),
    ts: Number(f.ts?.integerValue ?? Date.now()),
  };
}

function scoreToDoc(entry) {
  return {
    fields: {
      name: { stringValue: String(entry.name || 'Pilot').trim().slice(0, 24) || 'Pilot' },
      score: { integerValue: String(Math.max(0, Math.min(500000, Math.round(entry.score || 0)))) },
      level: { integerValue: String(Math.max(1, Math.min(3, Number(entry.level) || 1))) },
      destruction: { integerValue: String(Math.max(0, Math.min(100, Math.round(entry.destruction || 0)))) },
      grade: { stringValue: ['S', 'A', 'B', 'C'].includes(entry.grade) ? entry.grade : 'B' },
      ts: { integerValue: String(Math.round(entry.ts || Date.now())) },
    },
  };
}

async function postScoreToCloud(entry) {
  const res = await fetch(DOCS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(scoreToDoc(entry)),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return docToScore(data) || entry;
}

async function flushPendingUploads() {
  const pending = loadPendingScores();
  if (!pending.length) return;
  const remaining = [];
  for (const item of pending) {
    try {
      await postScoreToCloud(item);
    } catch {
      remaining.push(item);
    }
  }
  savePendingScores(remaining);
}

async function runScoreQuery(orderField, limit = 250) {
  const res = await fetch(QUERY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'scores' }],
        orderBy: [{ field: { fieldPath: orderField }, direction: 'DESCENDING' }],
        limit,
      },
    }),
  });
  if (!res.ok) throw new Error(`Query HTTP ${res.status}`);
  const rows = await res.json();
  const out = [];
  if (Array.isArray(rows)) {
    for (const r of rows) {
      if (r.document) {
        const parsed = docToScore(r.document);
        if (parsed) out.push(parsed);
      }
    }
  }
  return out;
}

function mergeScoreLists(...lists) {
  const byKey = new Map();
  for (const list of lists) {
    for (const s of list) {
      if (!s) continue;
      // Deduplicate by cloud doc id or exact (name + score + ts)
      const sig = `${s.name}|${s.score}|${s.ts}`;
      if (!byKey.has(sig) || !String(s.id).startsWith('local-')) {
        byKey.set(sig, s);
      }
    }
  }
  return Array.from(byKey.values()).sort((a, b) => b.score - a.score || b.ts - a.ts);
}

// Fetch latest global scores from Firestore (top 250 all-time + 250 most recent)
export async function syncLeaderboard(force = false) {
  const now = Date.now();
  if (!force && now - lastSyncAt < 8000 && memoryScores.length) {
    return memoryScores;
  }
  if (syncPromise) return syncPromise;

  syncPromise = (async () => {
    try {
      await flushPendingUploads();
      const [topAll, recent] = await Promise.all([
        runScoreQuery('score', 250),
        runScoreQuery('ts', 250),
      ]);
      const pending = loadPendingScores();
      const merged = mergeScoreLists(topAll, recent, pending);
      saveCachedScores(merged);
      lastSyncAt = Date.now();
      return merged;
    } catch {
      return memoryScores;
    } finally {
      syncPromise = null;
    }
  })();

  return syncPromise;
}

export function loadLeaderboard() {
  return memoryScores;
}

// Optimistically saves locally immediately AND persists permanently to global Firestore!
export async function saveScore({ name, score, level, destruction, grade }) {
  const cleanName = String(name || '').trim().slice(0, 18) || 'Pilot';
  try { localStorage.setItem(NAME_KEY, cleanName); } catch {}

  const localEntry = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    score: Math.max(0, Math.min(500000, Math.round(score || 0))),
    level: Math.max(1, Math.min(3, Number(level) || 1)),
    destruction: Math.max(0, Math.min(100, Math.round(destruction || 0))),
    grade: ['S', 'A', 'B', 'C'].includes(grade) ? grade : 'B',
    ts: Date.now(),
  };

  // Immediate local display so UI feels instant
  saveCachedScores(mergeScoreLists(memoryScores, [localEntry]));

  try {
    const cloudEntry = await postScoreToCloud(localEntry);
    // Replace local placeholder with confirmed cloud entry & refresh global ranks
    saveCachedScores(mergeScoreLists(memoryScores, [cloudEntry]));
    lastSyncAt = 0;
    syncLeaderboard(true).catch(() => {});
    return { ...cloudEntry, synced: true };
  } catch {
    // Queue for automatic retry on next sync if player is temporarily offline
    const pending = loadPendingScores();
    pending.push(localEntry);
    savePendingScores(pending);
    return { ...localEntry, synced: false };
  }
}

export function getSavedPlayerName() {
  try { return localStorage.getItem(NAME_KEY) || ''; } catch { return ''; }
}

export function filterScores(period = 'today', levelFilter = 'all') {
  const now = Date.now();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const cutoff =
    period === 'today' ? startOfToday.getTime() :
    period === 'week' ? now - 7 * DAY_MS :
    period === 'month' ? now - 30 * DAY_MS :
    0;

  return loadLeaderboard()
    .filter((s) => s.ts >= cutoff)
    .filter((s) => levelFilter === 'all' || String(s.level) === String(levelFilter))
    .sort((a, b) => b.score - a.score || b.ts - a.ts)
    .slice(0, 20);
}

export function levelLabel(level) {
  if (Number(level) === 3) return 'Krøllebølle';
  if (Number(level) === 2) return 'Folkemødet';
  return 'Hammershus';
}

export function computeGrade(score, destruction, level) {
  if (level === 3 && destruction >= 100) return 'S';
  if (score >= 16000 || destruction >= 88) return 'S';
  if (score >= 10500 || destruction >= 65) return 'A';
  if (score >= 5500 || destruction >= 35) return 'B';
  return 'C';
}
