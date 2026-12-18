// ============================================================================
// HAMMERSHUS 3D · SHARED HIGH SCORE LEADERBOARD (Today / Week / Month / All)
// Persisted in localStorage['hammershus_leaderboard_v1'] with starter rivals
// ============================================================================

const STORAGE_KEY = 'hammershus_leaderboard_v1';
const NAME_KEY = 'hammershus_player_name';

const DAY_MS = 24 * 60 * 60 * 1000;

function getSeedScores() {
  const now = Date.now();
  return [
    { id: 'seed-1', name: 'HammerAce', score: 18400, level: 1, destruction: 94, grade: 'S', ts: now - 2 * 3600 * 1000, seed: true },
    { id: 'seed-2', name: 'AllingeFlyer', score: 15900, level: 2, destruction: 86, grade: 'A', ts: now - 5 * 3600 * 1000, seed: true },
    { id: 'seed-3', name: 'TroldJæger', score: 24500, level: 3, destruction: 100, grade: 'S', ts: now - 2 * DAY_MS, seed: true },
    { id: 'seed-4', name: 'RøgeriKing', score: 13200, level: 2, destruction: 74, grade: 'A', ts: now - 4 * DAY_MS, seed: true },
    { id: 'seed-5', name: 'Slotsbroen', score: 11800, level: 1, destruction: 68, grade: 'B', ts: now - 11 * DAY_MS, seed: true },
    { id: 'seed-6', name: 'Bornholm99', score: 26800, level: 3, destruction: 100, grade: 'S', ts: now - 19 * DAY_MS, seed: true },
    { id: 'seed-7', name: 'GudhjemJet', score: 21100, level: 1, destruction: 98, grade: 'S', ts: now - 45 * DAY_MS, seed: true },
  ];
}

export function loadLeaderboard() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    }
  } catch {}
  return getSeedScores();
}

export function saveScore({ name, score, level, destruction, grade }) {
  const cleanName = (name || '').trim().slice(0, 18) || 'Pilot';
  try { localStorage.setItem(NAME_KEY, cleanName); } catch {}
  const list = loadLeaderboard();
  const entry = {
    id: `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    score: Math.round(score || 0),
    level: Number(level) || 1,
    destruction: Math.round(destruction || 0),
    grade: grade || 'B',
    ts: Date.now(),
    seed: false,
  };
  list.push(entry);
  list.sort((a, b) => b.score - a.score);
  const trimmed = list.slice(0, 120);
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed)); } catch {}
  return entry;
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
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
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
