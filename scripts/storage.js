// Local-first storage & validated JSON backup for Speakwell

const STORAGE_KEY = 'speakwell.v1';
const MAX_BACKUP_BYTES = 2 * 1024 * 1024;
const MAX_RECORDS = 5000;
const VALID_CATS = new Set(['listening', 'confidence', 'clarity', 'discussion', 'presentation']);
const VALID_ACCENTS = new Set(['india', 'british', 'american']);

export const DEFAULT_STATE = {
  version: 1,
  records: [],
  favorites: [],
  resolved: [],
  goal: 5,
  draft: {
    topic: '我从第一次小组会议中学到的事',
    text: '',
    duration: 60
  },
  accent: 'india'
};

let storageAvailable = true;

export function isStorageAvailable() {
  return storageAvailable;
}

export function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return sanitizeState(parsed);
  } catch {
    storageAvailable = false;
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    storageAvailable = true;
    return true;
  } catch {
    storageAvailable = false;
    return false;
  }
}

export function sanitizeRecord(rec) {
  if (!rec || typeof rec !== 'object') return null;
  const title = String(rec.title || '').trim().slice(0, 140);
  if (!title) return null;
  const cat = VALID_CATS.has(rec.cat) ? rec.cat : 'confidence';
  const minutes = Math.max(1, Math.min(180, Math.round(Number(rec.minutes) || 5)));
  const confidence = Math.max(1, Math.min(5, Math.round(Number(rec.confidence) || 3)));
  const issues = Array.isArray(rec.issues)
    ? rec.issues.map((i) => String(i).trim().slice(0, 40)).filter(Boolean).slice(0, 8)
    : [];
  const notes = String(rec.notes || '').trim().slice(0, 1000);
  const taskId = rec.taskId ? String(rec.taskId).trim().slice(0, 60) : '';
  const atDate = new Date(rec.at || Date.now());
  const at = Number.isNaN(atDate.getTime()) ? new Date().toISOString() : atDate.toISOString();
  const id = String(rec.id || `rec-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`).slice(0, 80);

  return { id, title, cat, minutes, confidence, issues, notes, taskId, at };
}

export function sanitizeState(raw) {
  const base = structuredClone(DEFAULT_STATE);
  if (!raw || typeof raw !== 'object') return base;

  if (Array.isArray(raw.records)) {
    const seen = new Set();
    const list = [];
    for (const item of raw.records) {
      if (list.length >= MAX_RECORDS) break;
      const clean = sanitizeRecord(item);
      if (clean && !seen.has(clean.id)) {
        seen.add(clean.id);
        list.push(clean);
      }
    }
    list.sort((a, b) => new Date(b.at) - new Date(a.at));
    base.records = list;
  }

  if (Array.isArray(raw.favorites)) {
    base.favorites = [...new Set(raw.favorites.map((x) => String(x).slice(0, 40)))].slice(0, 200);
  }
  if (Array.isArray(raw.resolved)) {
    base.resolved = [...new Set(raw.resolved.map((x) => String(x).slice(0, 60)))].slice(0, 100);
  }

  const goalNum = Math.round(Number(raw.goal));
  if (goalNum >= 2 && goalNum <= 7) base.goal = goalNum;

  if (raw.draft && typeof raw.draft === 'object') {
    base.draft = {
      topic: String(raw.draft.topic ?? base.draft.topic).slice(0, 160),
      text: String(raw.draft.text ?? '').slice(0, 8000),
      duration: [60, 120, 180].includes(Number(raw.draft.duration)) ? Number(raw.draft.duration) : 60
    };
  }

  if (VALID_ACCENTS.has(raw.accent)) {
    base.accent = raw.accent;
  }

  return base;
}

export function exportBackup(state) {
  const payload = JSON.stringify(state, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const dateStr = localDateKey(new Date());
  const a = document.createElement('a');
  a.href = url;
  a.download = `speakwell-backup-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function parseAndMergeBackup(file, currentState) {
  if (!file) throw new Error('未选择备份文件。');
  if (file.size > MAX_BACKUP_BYTES) {
    throw new Error('文件超过 2 MB 限制，请确认是否为 Speakwell 导出的 JSON 备份。');
  }
  const text = await file.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('JSON 格式无法解析，请选择有效的 Speakwell 备份文件。');
  }
  if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) {
    throw new Error('备份文件缺少 version: 1 标识，无法导入。');
  }

  const incoming = sanitizeState(parsed);
  const byId = new Map();
  for (const r of currentState.records) byId.set(r.id, r);
  let added = 0;
  for (const r of incoming.records) {
    if (!byId.has(r.id)) {
      byId.set(r.id, r);
      added += 1;
    }
  }
  const mergedRecords = [...byId.values()]
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, MAX_RECORDS);

  const nextState = {
    ...currentState,
    records: mergedRecords,
    favorites: [...new Set([...currentState.favorites, ...incoming.favorites])],
    resolved: [...new Set([...currentState.resolved, ...incoming.resolved])],
    goal: incoming.goal || currentState.goal
  };

  return { nextState, added };
}

export function localDateKey(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeStats(state) {
  const totalMinutes = state.records.reduce((sum, r) => sum + r.minutes, 0);
  const totalCount = state.records.length;

  const daySet = new Set(state.records.map((r) => localDateKey(r.at)));

  // Compute current streak (today or yesterday counts as active)
  let streak = 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  if (!daySet.has(localDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (daySet.has(localDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  // Current week Mon–Sun
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const dayOfWeek = (now.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const monday = new Date(now);
  monday.setDate(now.getDate() - dayOfWeek);
  const todayKey = localDateKey(now);
  const weekLabels = ['一', '二', '三', '四', '五', '六', '日'];
  const weekDays = weekLabels.map((label, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    const key = localDateKey(d);
    return {
      label,
      dayNum: d.getDate(),
      key,
      done: daySet.has(key),
      isToday: key === todayKey
    };
  });
  const weekDoneCount = weekDays.filter((d) => d.done).length;

  // Last 7 days minutes
  const last7 = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = localDateKey(d);
    const minutes = state.records
      .filter((r) => localDateKey(r.at) === key)
      .reduce((s, r) => s + r.minutes, 0);
    last7.push({
      key,
      label: new Intl.DateTimeFormat('zh-CN', { weekday: 'narrow' }).format(d),
      fullLabel: new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric' }).format(d),
      minutes
    });
  }

  // Module unique completed tasks + accent listening completions
  const moduleCounts = {
    listening: new Set(),
    confidence: new Set(),
    clarity: new Set(),
    discussion: new Set(),
    presentation: new Set()
  };
  for (const r of state.records) {
    if (moduleCounts[r.cat]) {
      moduleCounts[r.cat].add(r.taskId || r.id);
    }
  }

  const completedAccents = new Set(
    state.records
      .filter((r) => r.cat === 'listening' && r.taskId && r.taskId.startsWith('listening-'))
      .map((r) => r.taskId.split('-').pop())
  );

  return {
    totalMinutes,
    totalCount,
    streak,
    weekDays,
    weekDoneCount,
    last7,
    moduleCounts,
    completedAccents
  };
}
