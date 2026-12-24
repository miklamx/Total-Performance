import { useState, useEffect, useMemo, useRef, useCallback } from 'react';

let youtubeApiPromise = null;

function loadYouTubeIframeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (youtubeApiPromise) return youtubeApiPromise;

  youtubeApiPromise = new Promise((resolve, reject) => {
    const previousCallback = window.onYouTubeIframeAPIReady;
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    window.onYouTubeIframeAPIReady = () => {
      previousCallback?.();
      resolve(window.YT);
    };
    script.onerror = () => {
      youtubeApiPromise = null;
      window.onYouTubeIframeAPIReady = previousCallback;
      reject(new Error('YouTube player could not be loaded.'));
    };
    document.head.appendChild(script);
  });
  return youtubeApiPromise;
}

const MUSCLE_GROUPS = [
  'ALL',
  'CHEST',
  'BACK',
  'SHOULDERS',
  'ARMS',
  'LEGS',
  'CORE',
  'HIP MOBILITY',
  'BACK MOBILITY',
  'TOTAL BODY RELEASE',
];

function buildLevels(count, minAngle, maxAngle, minPct, maxPct) {
  const levels = [];
  for (let i = 1; i <= count; i++) {
    const t = count === 1 ? 0 : (i - 1) / (count - 1);
    const angle = (minAngle + t * (maxAngle - minAngle)).toFixed(1) + '°';
    const bodyWeightPct = Number((minPct + t * (maxPct - minPct)).toFixed(3));
    levels.push({ level: i, angle, bodyWeightPct });
  }
  return levels;
}

const GLIDER_MACHINES = [
  {
    id: 'tg-fit-12',
    name: 'Total Gym FIT (12-Level)',
    shortName: 'TG FIT (12)',
    maxWeightNote: 'Up to 450 lbs capacity',
    levels: [
      { level: 1, angle: '5.2°', bodyWeightPct: 0.10 },
      { level: 2, angle: '7.0°', bodyWeightPct: 0.13 },
      { level: 3, angle: '8.8°', bodyWeightPct: 0.17 },
      { level: 4, angle: '10.6°', bodyWeightPct: 0.20 },
      { level: 5, angle: '12.5°', bodyWeightPct: 0.24 },
      { level: 6, angle: '14.3°', bodyWeightPct: 0.27 },
      { level: 7, angle: '16.2°', bodyWeightPct: 0.30 },
      { level: 8, angle: '18.0°', bodyWeightPct: 0.34 },
      { level: 9, angle: '19.9°', bodyWeightPct: 0.37 },
      { level: 10, angle: '21.8°', bodyWeightPct: 0.40 },
      { level: 11, angle: '23.8°', bodyWeightPct: 0.44 },
      { level: 12, angle: '26.0°', bodyWeightPct: 0.48 },
    ],
  },
  {
    id: 'tg-fit-15',
    name: 'Total Gym FIT Special / Anniversary (15-Level)',
    shortName: 'TG FIT SE (15)',
    maxWeightNote: 'Extended 15-hole tower',
    levels: buildLevels(15, 4.8, 28.0, 0.09, 0.52),
  },
  {
    id: 'tg-xls-6',
    name: 'Total Gym XLS / Force (6-Level)',
    shortName: 'TG XLS (6)',
    maxWeightNote: 'Classic 6-position tower',
    levels: buildLevels(6, 9.0, 25.0, 0.16, 0.46),
  },
  {
    id: 'tg-apex-8',
    name: 'Total Gym APEX G1 / G3 (8-Level)',
    shortName: 'APEX G1/G3 (8)',
    maxWeightNote: '8-level home tower',
    levels: buildLevels(8, 7.0, 23.0, 0.13, 0.43),
  },
  {
    id: 'tg-apex-10',
    name: 'Total Gym APEX G5 / Supreme (10-Level)',
    shortName: 'APEX G5 (10)',
    maxWeightNote: '10-level home tower',
    levels: buildLevels(10, 6.0, 24.5, 0.11, 0.45),
  },
  {
    id: 'tg-gts-22',
    name: 'Total Gym GTS / Encompass (22-Level)',
    shortName: 'TG GTS (22)',
    maxWeightNote: 'Commercial hydraulic tower',
    levels: buildLevels(22, 3.0, 32.0, 0.06, 0.58),
  },
  {
    id: 'weider-7',
    name: 'Weider Ultimate Body Works (7-Level)',
    shortName: 'Weider UBW (7)',
    maxWeightNote: '7 incline slots + bands',
    levels: buildLevels(7, 7.5, 24.0, 0.14, 0.44),
  },
  {
    id: 'gr8flex-12',
    name: 'GR8FLEX / Generic 12-Level Glider',
    shortName: 'GR8FLEX (12)',
    maxWeightNote: '12-level folding glider',
    levels: buildLevels(12, 5.2, 26.0, 0.10, 0.48),
  },
];

const BAND_OPTIONS = [
  { id: 'none', label: 'No Band (0 lbs)', shortLabel: 'No Band', tension: 0 },
  { id: 'orange', label: '#0 Orange (2–15 lbs)', shortLabel: '#0 Orange', tension: 12 },
  { id: 'red', label: '#1 Red (10–35 lbs)', shortLabel: '#1 Red', tension: 25 },
  { id: 'purple', label: '#2 Purple (30–50 lbs)', shortLabel: '#2 Purple', tension: 40 },
  { id: 'green', label: '#3 Green (50–80 lbs)', shortLabel: '#3 Green', tension: 65 },
  { id: 'blue', label: '#4 Blue (60–120 lbs)', shortLabel: '#4 Blue', tension: 90 },
];

const TABS = [
  { id: 'pick', step: 1, label: 'Pick' },
  { id: 'load', step: 2, label: 'Load' },
  { id: 'activate', step: 3, label: 'Activate' },
  { id: 'minisets', step: 4, label: 'Mini-Sets' },
  { id: 'history', step: 5, label: 'History' },
];

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#555555] focus-visible:ring-offset-2 focus-visible:ring-offset-white';

let sharedAudioCtx = null;
function getAudioContext() {
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  if (!sharedAudioCtx) sharedAudioCtx = new AudioCtor();
  return sharedAudioCtx;
}

function unlockAudio() {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

function playChime(freq = 440, type = 'sine', duration = 0.15, isMuted = false) {
  if (isMuted) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.07, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {}
}

function playGoChime(isMuted = false) {
  if (isMuted) return;
  playChime(587.33, 'triangle', 0.2, isMuted);
  setTimeout(() => playChime(880, 'sine', 0.4, isMuted), 150);
}

function parseYouTubeUrl(url) {
  if (!url) return { videoId: null, thumbnailUrl: '', watchUrl: '' };
  const idMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|shorts\/))([\w-]{11})/);
  const videoId = idMatch ? idMatch[1] : null;
  if (!videoId) return { videoId: null, thumbnailUrl: '', watchUrl: url };
  return {
    videoId,
    thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
    watchUrl: url,
  };
}

function formatSecToLabel(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function parseTimestampToSec(ts) {
  const parts = String(ts).trim().split(':').map(Number);
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
}

function detectMuscleGroup(text, fallback = 'LEGS') {
  const t = String(text || '').toLowerCase();
  if (/hip|glute stretch|pigeon|frog|90\/90|adductor stretch/.test(t)) return 'HIP MOBILITY';
  if (/spine|thoracic|cat cow|child'?s pose|back stretch|lumbar|mobility|decompression/.test(t)) return 'BACK MOBILITY';
  if (/cooldown|cool down|release|full body|total body|stretch/.test(t)) return 'TOTAL BODY RELEASE';
  if (/squat|lunge|leg|calf|calves|hamstring|quad|glute|bridge|step up|split|pistol|kickback/.test(t)) return 'LEGS';
  if (/chest|bench|push ?up|fly|press(?!.*leg)(?!.*shoulder)(?!.*overhead)|pec/.test(t)) return 'CHEST';
  if (/row|pull ?up|pulldown|lat|back(?!.*mobility)|rear delt|face pull|deadlift|iron cross/.test(t)) return 'BACK';
  if (/shoulder|delt|overhead|lateral raise|front raise|upright|shrug|pike/.test(t)) return 'SHOULDERS';
  if (/curl|bicep|tricep|extension|dip|kickback|forearm|hammer|arm/.test(t)) return 'ARMS';
  if (/ab|core|plank|crunch|twist|sit ?up|leg raise|roll ?out|knee tuck|oblique/.test(t)) return 'CORE';
  return fallback;
}

function parseBulkTimestamps(rawText, videoUrl, fallbackCategory, existingNames = []) {
  if (!rawText || !rawText.trim()) return [];
  const { videoId } = parseYouTubeUrl(videoUrl);
  const lines = rawText.split(/\r?\n/);
  const found = [];

  lines.forEach((line) => {
    const match = line.match(/(\[?\(?\b(?:\d{1,2}:)?\d{1,2}:\d{2}\b\)?\]?)/);
    if (!match) return;
    const cleanTs = match[1].replace(/[\[\]()]/g, '');
    const startSec = parseTimestampToSec(cleanTs);
    let label = line
      .replace(match[1], '')
      .replace(/^[\s\-–—:|•.*]+/, '')
      .replace(/[\s\-–—:|•.*]+$/, '')
      .trim();

    if (!label) {
      label = `Exercise ${formatSecToLabel(startSec)}`;
    }
    found.push({ startSec, label });
  });

  if (found.length === 0) return [];
  found.sort((a, b) => a.startSec - b.startSec);

  const usedNames = new Set(existingNames.map((n) => n.toLowerCase()));
  const baseStamp = Date.now();

  return found.map((item, idx) => {
    const next = found[idx + 1];
    const endSec = next && next.startSec > item.startSec ? next.startSec : null;

    let uniqueName = item.label;
    if (usedNames.has(uniqueName.toLowerCase())) {
      uniqueName = `${item.label} (${formatSecToLabel(item.startSec)})`;
    }
    let counter = 2;
    while (usedNames.has(uniqueName.toLowerCase())) {
      uniqueName = `${item.label} (${formatSecToLabel(item.startSec)} #${counter++})`;
    }
    usedNames.add(uniqueName.toLowerCase());

    const category = detectMuscleGroup(uniqueName, fallbackCategory);
    const timestampLabel = endSec
      ? `${formatSecToLabel(item.startSec)} – ${formatSecToLabel(endSec)}`
      : formatSecToLabel(item.startSec);

    const finalUrl = videoId
      ? `https://youtu.be/${videoId}?t=${item.startSec}`
      : (videoUrl || '').trim();

    return {
      id: `auto-${baseStamp}-${idx}`,
      isCustom: true,
      name: uniqueName,
      category,
      difficulty: 'Custom',
      defaultLevel: 'Level 5',
      targetReps: '12–15 + 5x3–5',
      equipment: 'Gliding Board',
      aliases: [],
      startSec: item.startSec,
      endSec,
      timestampLabel,
      videoUrl: finalUrl,
      description: `Auto-imported clip (${timestampLabel}).`,
    };
  });
}

function buildClipEmbedUrl(videoId, startSec, endSec) {
  if (!videoId) return '';
  const params = new URLSearchParams({ rel: '0', modestbranding: '1' });
  const start = Math.max(0, Math.floor(Number(startSec) || 0));
  const end = Math.max(0, Math.floor(Number(endSec) || 0));
  if (start > 0) params.set('start', String(start));
  if (end > start) params.set('end', String(end));
  return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
}

function calculateEffectiveLoad(bodyWeightLbs, machineLevels, tgLevel, bandId, usePulleys) {
  const safeBw = Number.isFinite(bodyWeightLbs) && bodyWeightLbs > 0 ? bodyWeightLbs : 0;
  const levelObj = machineLevels.find((l) => l.level === tgLevel) || machineLevels[0];
  const bandObj = BAND_OPTIONS.find((b) => b.id === bandId) || BAND_OPTIONS[0];
  const pulleyFactor = usePulleys ? 0.5 : 1.0;
  const glideboardLoad = Math.round(safeBw * levelObj.bodyWeightPct * pulleyFactor);
  const bandTension = bandObj.tension;
  return {
    glideboardLoad,
    bandTension,
    totalLoad: glideboardLoad + bandTension,
    effectivePct: levelObj.bodyWeightPct * pulleyFactor,
  };
}

function parseNumericLoad(log) {
  if (typeof log.loadLbs === 'number') return log.loadLbs;
  const match = String(log.workingLoad || '').match(/(\d+)/);
  return match ? parseInt(match[1], 10) : 0;
}

function readStoredArray(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function normalizeExercises(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((exercise) => (
    exercise &&
    typeof exercise === 'object' &&
    typeof exercise.id === 'string' &&
    typeof exercise.name === 'string' &&
    exercise.name.trim()
  )).map((exercise) => ({
    ...exercise,
    name: exercise.name.trim(),
    category: typeof exercise.category === 'string' ? exercise.category : 'LEGS',
    difficulty: typeof exercise.difficulty === 'string' ? exercise.difficulty : 'Custom',
    equipment: typeof exercise.equipment === 'string' ? exercise.equipment : 'Gliding Board',
    aliases: Array.isArray(exercise.aliases) ? exercise.aliases : [],
    startSec: Math.max(0, Math.floor(Number(exercise.startSec) || 0)),
    endSec: Number(exercise.endSec) > Math.max(0, Math.floor(Number(exercise.startSec) || 0))
      ? Math.floor(Number(exercise.endSec))
      : null,
    timestampLabel: typeof exercise.timestampLabel === 'string' ? exercise.timestampLabel : '00:00',
    videoUrl: typeof exercise.videoUrl === 'string' ? exercise.videoUrl : '',
    description: typeof exercise.description === 'string' ? exercise.description : 'Custom gliding board exercise.',
  }));
}

function makeUniqueExerciseName(name, existingNames) {
  let uniqueName = name;
  let suffix = 2;
  while (existingNames.has(uniqueName.toLowerCase())) {
    uniqueName = `${name} (${suffix++})`;
  }
  existingNames.add(uniqueName.toLowerCase());
  return uniqueName;
}

function exerciseClipKey(exercise) {
  const { videoId } = parseYouTubeUrl(exercise.videoUrl);
  const source = videoId
    ? `youtube:${videoId}`
    : exercise.videoUrl
    ? `url:${exercise.videoUrl.toLowerCase().split(/[?#]/, 1)[0]}`
    : `name:${exercise.name.toLowerCase()}`;
  return `${source}|${exercise.startSec}|${exercise.endSec ?? ''}`;
}

function normalizeHistory(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((entry) => (
    entry &&
    typeof entry === 'object' &&
    typeof entry.exercise === 'string' &&
    entry.exercise.trim()
  )).map((entry) => ({
    ...entry,
    id: Number.isFinite(Number(entry.id)) ? Number(entry.id) : Date.now(),
    exerciseId: typeof entry.exerciseId === 'string' ? entry.exerciseId : '',
    exercise: entry.exercise.trim(),
    category: typeof entry.category === 'string' ? entry.category : 'LEGS',
    setting: typeof entry.setting === 'string' ? entry.setting : '',
    targetNote: typeof entry.targetNote === 'string' ? entry.targetNote : '',
    rpeOutcome: ['easy', 'just_right', 'missed'].includes(entry.rpeOutcome)
      ? entry.rpeOutcome
      : 'just_right',
    totalReps: Number.isFinite(Number(entry.totalReps)) ? Math.max(0, Number(entry.totalReps)) : 0,
    loadLbs: Number.isFinite(Number(entry.loadLbs)) ? Math.max(0, Number(entry.loadLbs)) : 0,
  }));
}

function getDateGroupLabel(timestampMs) {
  if (!timestampMs) return 'Earlier';
  const now = new Date();
  const d = new Date(timestampMs);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfEntry = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfEntry) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays <= 7) return 'This Week';
  return 'Earlier';
}

function buildRecommendation(outcome, nextAction, tgLevel, maxLevel, bandId, totalReps) {
  const bandIdx = Math.max(0, BAND_OPTIONS.findIndex((b) => b.id === bandId));
  const safeLevel = Math.min(maxLevel, Math.max(1, tgLevel || 1));

  if (outcome === 'easy') {
    if (nextAction === 'add_band' && bandIdx < BAND_OPTIONS.length - 1) {
      const nextBand = BAND_OPTIONS[bandIdx + 1];
      return {
        tgLevel: safeLevel,
        bandId: nextBand.id,
        note: `Try L${safeLevel} + ${nextBand.shortLabel}`,
      };
    }
    if (safeLevel < maxLevel) {
      return {
        tgLevel: safeLevel + 1,
        bandId: bandId || 'none',
        note: `Try L${safeLevel + 1} + ${BAND_OPTIONS[bandIdx].shortLabel}`,
      };
    }
    if (bandIdx < BAND_OPTIONS.length - 1) {
      const nextBand = BAND_OPTIONS[bandIdx + 1];
      return {
        tgLevel: safeLevel,
        bandId: nextBand.id,
        note: `Try L${safeLevel} + ${nextBand.shortLabel}`,
      };
    }
    return {
      tgLevel: safeLevel,
      bandId: bandId || 'none',
      note: `Maxed! Aim for ${totalReps + 1}+ reps`,
    };
  }

  if (outcome === 'missed') {
    if (nextAction === 'drop_band' && bandIdx > 0) {
      const prevBand = BAND_OPTIONS[bandIdx - 1];
      return {
        tgLevel: safeLevel,
        bandId: prevBand.id,
        note: `Step back to L${safeLevel} + ${prevBand.shortLabel}`,
      };
    }
    if (safeLevel > 1) {
      return {
        tgLevel: safeLevel - 1,
        bandId: bandId || 'none',
        note: `Step back to L${safeLevel - 1} + ${BAND_OPTIONS[bandIdx].shortLabel}`,
      };
    }
    if (bandIdx > 0) {
      const prevBand = BAND_OPTIONS[bandIdx - 1];
      return {
        tgLevel: safeLevel,
        bandId: prevBand.id,
        note: `Step back to L${safeLevel} + ${prevBand.shortLabel}`,
      };
    }
    return {
      tgLevel: safeLevel,
      bandId: bandId || 'none',
      note: `Stay at L${safeLevel}, rebuild clean tempo`,
    };
  }

  return {
    tgLevel: safeLevel,
    bandId: bandId || 'none',
    note: `Stay at L${safeLevel} + ${BAND_OPTIONS[bandIdx].shortLabel}, beat ${totalReps} reps`,
  };
}

function OutcomeBadge({ outcome }) {
  if (outcome === 'easy') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-300">
        ▲ Easy
      </span>
    );
  }
  if (outcome === 'missed') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-50 text-rose-700 border border-rose-300">
        ▼ Missed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-50 text-amber-800 border border-amber-300">
      ● Just Right
    </span>
  );
}

function SparklineTrend({ entries }) {
  const chronological = useMemo(() => [...entries].sort((a, b) => a.id - b.id), [entries]);
  if (chronological.length < 2) {
    return (
      <div className="bg-brand-subtle rounded-lg p-2.5 border border-brand-border text-[11px] text-brand-muted text-center">
        Log at least 2 sessions for this exercise to unlock its trend line.
      </div>
    );
  }

  const width = 280;
  const height = 56;
  const padX = 12;
  const padY = 10;

  const loads = chronological.map(parseNumericLoad);
  const reps = chronological.map((e) => e.totalReps || 0);

  const minLoad = Math.min(...loads);
  const maxLoad = Math.max(...loads);
  const loadRange = Math.max(1, maxLoad - minLoad);

  const minRep = Math.min(...reps);
  const maxRep = Math.max(...reps);
  const repRange = Math.max(1, maxRep - minRep);

  const xFor = (idx) =>
    padX + (idx / (chronological.length - 1)) * (width - padX * 2);
  const yForLoad = (val) =>
    height - padY - ((val - minLoad) / loadRange) * (height - padY * 2);
  const yForRep = (val) =>
    height - padY - ((val - minRep) / repRange) * (height - padY * 2);

  const loadPoints = loads.map((v, i) => `${xFor(i)},${yForLoad(v)}`).join(' ');
  const repPoints = reps.map((v, i) => `${xFor(i)},${yForRep(v)}`).join(' ');

  return (
    <div className="bg-brand-subtle rounded-xl p-3 border border-brand-border space-y-1.5">
      <div className="flex items-center justify-between text-[10px] font-mono">
        <span className="text-brand-ink font-bold">● Load ({loads[0]} → {loads[loads.length - 1]} lbs)</span>
        <span className="text-brand-muted font-bold">● Reps ({reps[0]} → {reps[reps.length - 1]})</span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-14 overflow-visible"
        role="img"
        aria-label="Progression sparkline for working load and total reps"
      >
        <polyline fill="none" stroke="#999999" strokeWidth="2" strokeDasharray="3 2" strokeLinecap="round" strokeLinejoin="round" points={repPoints} />
        <polyline fill="none" stroke="#555555" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={loadPoints} />
        {chronological.map((entry, i) => {
          const dotColor =
            entry.rpeOutcome === 'easy'
              ? '#15803d'
              : entry.rpeOutcome === 'missed'
              ? '#be123c'
              : '#555555';
          return (
            <circle
              key={entry.id}
              cx={xFor(i)}
              cy={yForLoad(loads[i])}
              r="3.5"
              fill={dotColor}
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
          );
        })}
      </svg>
      <div className="flex justify-between text-[9px] text-brand-muted font-mono">
        <span>{new Date(chronological[0].id).toLocaleDateString()}</span>
        <span>{chronological.length} sessions</span>
        <span>{new Date(chronological[chronological.length - 1].id).toLocaleDateString()}</span>
      </div>
    </div>
  );
}

function App() {
  const [activeTab, setActiveTab] = useState('pick');
  const [isMuted, setIsMuted] = useState(() => {
    try { return localStorage.getItem('myorep-muted') === 'true'; } catch { return false; }
  });

  const [machineId, setMachineId] = useState(() => {
    try {
      const savedId = localStorage.getItem('myorep-machine-id');
      return GLIDER_MACHINES.some((machine) => machine.id === savedId) ? savedId : 'tg-fit-12';
    } catch {
      return 'tg-fit-12';
    }
  });
  const [usePulleys, setUsePulleys] = useState(() => {
    try { return localStorage.getItem('myorep-use-pulleys') === 'true'; } catch { return false; }
  });

  const activeMachine = useMemo(() => {
    return GLIDER_MACHINES.find((m) => m.id === machineId) || GLIDER_MACHINES[0];
  }, [machineId]);

  useEffect(() => {
    try { localStorage.setItem('myorep-machine-id', machineId); } catch {}
  }, [machineId]);

  useEffect(() => {
    try { localStorage.setItem('myorep-use-pulleys', String(usePulleys)); } catch {}
  }, [usePulleys]);

  const [exercises, setExercises] = useState(() => {
    return normalizeExercises(readStoredArray('myorep-custom-exercises'));
  });
  const exercisesRef = useRef(exercises);
  exercisesRef.current = exercises;
  const [libraryTransferNotice, setLibraryTransferNotice] = useState('');
  const importFileRef = useRef(null);

  useEffect(() => {
    try { localStorage.setItem('myorep-custom-exercises', JSON.stringify(exercises)); } catch {}
  }, [exercises]);

  const [showAddForm, setShowAddForm] = useState(exercises.length === 0);
  const [addMode, setAddMode] = useState('bulk');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('LEGS');
  const [newEquipment, setNewEquipment] = useState('Pulleys + Glideboard');
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [newStartSec, setNewStartSec] = useState(0);
  const [newEndSec, setNewEndSec] = useState(0);
  const [newNotes, setNewNotes] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [bulkNotice, setBulkNotice] = useState('');
  const ytPlayerRef = useRef(null);
  const [youtubePlayerError, setYoutubePlayerError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState('ALL');
  const [selectedExerciseId, setSelectedExerciseId] = useState(() => exercises[0]?.id || '');
  const [userBodyWeightStr, setUserBodyWeightStr] = useState(() => {
    try { return localStorage.getItem('myorep-bw') || '180'; } catch { return '180'; }
  });
  const [tgLevel, setTgLevel] = useState(5);
  const [selectedBand, setSelectedBand] = useState('none');

  useEffect(() => {
    if (tgLevel > activeMachine.levels.length) {
      setTgLevel(activeMachine.levels.length);
    }
  }, [activeMachine, tgLevel]);

  const [activationReps, setActivationReps] = useState(12);
  const [activationDone, setActivationDone] = useState(false);
  const [miniSets, setMiniSets] = useState([]);
  const [selectedReps, setSelectedReps] = useState(null);
  const [isCompleted, setIsCompleted] = useState(false);

  const [rpeOutcome, setRpeOutcome] = useState('just_right');
  const [nextAction, setNextAction] = useState('stay_reps');

  const [deadlinePerfMs, setDeadlinePerfMs] = useState(null);
  const [restTimer, setRestTimer] = useState(0);
  const lastTickSecRef = useRef(null);

  const [history, setHistory] = useState(() => {
    return normalizeHistory(readStoredArray('myorep-history'));
  });
  const [historyView, setHistoryView] = useState('date');
  const [historyMuscle, setHistoryMuscle] = useState('ALL');
  const [historySearch, setHistorySearch] = useState('');
  const [lastDeletedEntry, setLastDeletedEntry] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    try { localStorage.setItem('myorep-history', JSON.stringify(history)); } catch {}
  }, [history]);

  useEffect(() => {
    try { localStorage.setItem('myorep-muted', String(isMuted)); } catch {}
  }, [isMuted]);

  useEffect(() => {
    try { localStorage.setItem('myorep-bw', userBodyWeightStr); } catch {}
  }, [userBodyWeightStr]);

  const previewParsed = useMemo(() => parseYouTubeUrl(newVideoUrl), [newVideoUrl]);

  useEffect(() => {
    if (!showAddForm || addMode !== 'single' || !previewParsed.videoId) return;
    let cancelled = false;

    setYoutubePlayerError('');
    loadYouTubeIframeApi().then(() => {
      if (cancelled) return;
      if (ytPlayerRef.current && ytPlayerRef.current.destroy) {
        ytPlayerRef.current.destroy();
      }
      ytPlayerRef.current = new window.YT.Player('custom-yt-player', {
        videoId: previewParsed.videoId,
        playerVars: { rel: 0, modestbranding: '1' },
      });
    }).catch(() => {
      if (!cancelled) setYoutubePlayerError('The YouTube preview could not load. Check your connection and try again.');
    });

    return () => {
      cancelled = true;
      if (ytPlayerRef.current && ytPlayerRef.current.destroy) {
        ytPlayerRef.current.destroy();
        ytPlayerRef.current = null;
      }
    };
  }, [showAddForm, addMode, previewParsed.videoId]);

  const handleGrabStartTimestamp = () => {
    try {
      if (ytPlayerRef.current && typeof ytPlayerRef.current.getCurrentTime === 'function') {
        const sec = Math.floor(ytPlayerRef.current.getCurrentTime());
        setNewStartSec(sec);
        if (newEndSec > 0 && newEndSec <= sec) setNewEndSec(0);
      }
    } catch {}
  };

  const handleGrabEndTimestamp = () => {
    try {
      if (ytPlayerRef.current && typeof ytPlayerRef.current.getCurrentTime === 'function') {
        const sec = Math.floor(ytPlayerRef.current.getCurrentTime());
        setNewEndSec(sec);
      }
    } catch {}
  };

  const handleAutoImportTimestamps = (e) => {
    e.preventDefault();
    setBulkNotice('');
    const imported = parseBulkTimestamps(
      bulkText,
      newVideoUrl,
      newCategory,
      exercises.map((ex) => ex.name)
    );
    if (imported.length === 0) {
      setBulkNotice('No timestamps found. Include times like 00:45 or 2:10 in your pasted text.');
      return;
    }
    setExercises((prev) => [...imported, ...prev]);
    setSelectedExerciseId(imported[0].id);
    setBulkText('');
    setBulkNotice(`Added ${imported.length} unique exercise${imported.length === 1 ? '' : 's'} with start/end timestamps.`);
  };

  const handleSaveCustomExercise = (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const start = Math.max(0, Math.floor(Number(newStartSec) || 0));
    const rawEnd = Math.max(0, Math.floor(Number(newEndSec) || 0));
    const end = rawEnd > start ? rawEnd : null;

    let finalUrl = newVideoUrl.trim();
    if (previewParsed.videoId && start > 0) {
      finalUrl = `https://youtu.be/${previewParsed.videoId}?t=${start}`;
    }

    const existingNames = new Set(exercises.map((ex) => ex.name.toLowerCase()));
    let uniqueName = newName.trim();
    if (existingNames.has(uniqueName.toLowerCase())) {
      uniqueName = `${uniqueName} (${formatSecToLabel(start)})`;
    }

    const timestampLabel = end
      ? `${formatSecToLabel(start)} – ${formatSecToLabel(end)}`
      : formatSecToLabel(start);

    const created = {
      id: `custom-${Date.now()}`,
      isCustom: true,
      name: uniqueName,
      category: newCategory,
      difficulty: 'Custom',
      defaultLevel: 'Level 5',
      targetReps: '12–15 + 5x3–5',
      equipment: newEquipment.trim() || activeMachine.shortName,
      aliases: [],
      startSec: start,
      endSec: end,
      timestampLabel,
      videoUrl: finalUrl,
      description: newNotes.trim() || 'Custom gliding board exercise.',
    };

    setExercises((prev) => [created, ...prev]);
    setSelectedExerciseId(created.id);
    setNewName('');
    setNewStartSec(end || 0);
    setNewEndSec(0);
    setNewNotes('');
  };

  const handleDeleteExercise = (id, e) => {
    e.stopPropagation();
    setExercises((prev) => prev.filter((ex) => ex.id !== id));
    if (selectedExerciseId === id) {
      setSelectedExerciseId('');
    }
  };

  const startRestTimer = useCallback((seconds = 15) => {
    lastTickSecRef.current = seconds;
    setRestTimer(seconds);
    setDeadlinePerfMs(performance.now() + seconds * 1000);
  }, []);

  const stopRestTimer = useCallback((triggerGo = false) => {
    setDeadlinePerfMs(null);
    setRestTimer(0);
    lastTickSecRef.current = null;
    if (triggerGo) playGoChime(isMuted);
  }, [isMuted]);

  useEffect(() => {
    if (deadlinePerfMs === null) return;
    const evaluate = () => {
      const msLeft = deadlinePerfMs - performance.now();
      if (msLeft <= 0) {
        setDeadlinePerfMs(null);
        setRestTimer(0);
        lastTickSecRef.current = null;
        playGoChime(isMuted);
        return;
      }
      const secLeft = Math.ceil(msLeft / 1000);
      setRestTimer(secLeft);
      if (lastTickSecRef.current !== secLeft) {
        lastTickSecRef.current = secLeft;
        if (secLeft > 0 && secLeft % 3 === 0) playChime(350, 'sine', 0.1, isMuted);
      }
    };
    evaluate();
    const id = setInterval(evaluate, 150);
    document.addEventListener('visibilitychange', evaluate);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', evaluate);
    };
  }, [deadlinePerfMs, isMuted]);

  const isResting = deadlinePerfMs !== null && restTimer > 0;

  const filteredExercises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return exercises.filter((ex) => {
      const matchesGroup = selectedMuscle === 'ALL' || ex.category === selectedMuscle;
      if (!matchesGroup) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        (ex.equipment || '').toLowerCase().includes(q)
      );
    });
  }, [exercises, selectedMuscle, searchQuery]);

  const activeExercise = useMemo(() => {
    return (
      exercises.find((ex) => ex.id === selectedExerciseId) ||
      filteredExercises[0] || {
        id: 'none',
        name: 'No Exercise Selected',
        category: 'LEGS',
        difficulty: '-',
        targetReps: '12–15 + 5x3–5',
        equipment: activeMachine.shortName,
        videoUrl: '',
        startSec: 0,
        endSec: null,
        timestampLabel: '00:00',
        description: 'Add your first custom YouTube exercise inside Tab 1 (Pick) to get started.',
      }
    );
  }, [exercises, selectedExerciseId, filteredExercises, activeMachine]);

  const lastLogForActive = useMemo(() => {
    return history.find((h) => h.exerciseId === activeExercise.id || h.exercise === activeExercise.name) || null;
  }, [history, activeExercise]);

  const completedExerciseIds = useMemo(() => new Set(history.map((h) => h.exerciseId)), [history]);

  const resetSession = () => {
    stopRestTimer(false);
    setActivationReps(12);
    setActivationDone(false);
    setMiniSets([]);
    setSelectedReps(null);
    setIsCompleted(false);
    setRpeOutcome('just_right');
    setNextAction('stay_reps');
  };

  const handleSelectExercise = (id, jumpToLoad = false) => {
    setSelectedExerciseId(id);
    resetSession();
    if (jumpToLoad) setActiveTab('load');
  };

  const handleStartActivationRest = () => {
    unlockAudio();
    playChime(440, 'sine', 0.15, isMuted);
    setActivationDone(true);
    startRestTimer(15);
    setActiveTab('minisets');
  };

  const handleConfirmAndStartRest = () => {
    if (selectedReps === null || isResting || isCompleted) return;
    unlockAudio();
    const nextMini = [...miniSets, selectedReps];
    setMiniSets(nextMini);
    setSelectedReps(null);

    if (selectedReps < 3 || nextMini.length >= 5) {
      stopRestTimer(false);
      playGoChime(isMuted);
      setIsCompleted(true);
      const allFives = nextMini.length === 5 && nextMini.every((r) => r >= 5);
      if (allFives) {
        setRpeOutcome('easy');
        setNextAction('increase_level');
      } else if (nextMini.length <= 2 && selectedReps < 3) {
        setRpeOutcome('missed');
        setNextAction('decrease_level');
      } else {
        setRpeOutcome('just_right');
        setNextAction('stay_reps');
      }
      return;
    }
    playChime(440, 'sine', 0.15, isMuted);
    startRestTimer(15);
  };

  const parsedBodyWeight = parseFloat(userBodyWeightStr) || 0;
  const selectedBandObj = BAND_OPTIONS.find((b) => b.id === selectedBand) || BAND_OPTIONS[0];
  const { glideboardLoad, totalLoad, effectivePct } = calculateEffectiveLoad(
    parsedBodyWeight,
    activeMachine.levels,
    tgLevel,
    selectedBand,
    usePulleys
  );
  const totalCurrentReps = activationReps + miniSets.reduce((a, b) => a + b, 0);

  const maxBarScale = useMemo(() => {
    const topLevel = activeMachine.levels[activeMachine.levels.length - 1];
    const maxPossible = calculateEffectiveLoad(
      parsedBodyWeight,
      activeMachine.levels,
      topLevel.level,
      selectedBand,
      usePulleys
    ).totalLoad;
    return Math.max(100, Math.ceil(maxPossible / 20) * 20);
  }, [activeMachine, parsedBodyWeight, selectedBand, usePulleys]);

  const handleSaveWorkout = () => {
    if (!activeExercise.id || activeExercise.id === 'none') return;
    const rec = buildRecommendation(
      rpeOutcome,
      nextAction,
      tgLevel,
      activeMachine.levels.length,
      selectedBand,
      totalCurrentReps
    );
    const entry = {
      id: Date.now(),
      exerciseId: activeExercise.id,
      category: activeExercise.category,
      date: new Date().toLocaleString(),
      exercise: activeExercise.name,
      machineId: activeMachine.id,
      machineName: activeMachine.shortName,
      usePulleys,
      equipment: activeExercise.equipment,
      tgLevel,
      bandId: selectedBand,
      loadLbs: totalLoad,
      setting: `${activeMachine.shortName} • L${tgLevel}${usePulleys ? ' (Pulleys)' : ''} + ${selectedBandObj.shortLabel}`,
      workingLoad: `${totalLoad} lbs`,
      activationReps,
      miniSets,
      totalReps: totalCurrentReps,
      rpeOutcome,
      nextAction,
      recommendedLevel: rec.tgLevel,
      recommendedBandId: rec.bandId,
      targetNote: rec.note,
    };
    setHistory((prev) => [entry, ...prev]);
    resetSession();
    setActiveTab('history');
  };

  const handleRepeatFromHistory = (log) => {
    const fallback = exercises[0];
    const targetId = log.exerciseId || (exercises.find((e) => e.name === log.exercise) || fallback)?.id || '';
    setSelectedExerciseId(targetId);

    const targetMachine = GLIDER_MACHINES.find((m) => m.id === log.machineId) || activeMachine;
    setMachineId(targetMachine.id);
    if (typeof log.usePulleys === 'boolean') setUsePulleys(log.usePulleys);

    const savedLevel = log.recommendedLevel || log.tgLevel;
    setTgLevel(Math.min(targetMachine.levels.length, Math.max(1, Number(savedLevel) || 1)));

    const savedBandId = log.recommendedBandId || log.bandId || 'none';
    setSelectedBand(BAND_OPTIONS.some((band) => band.id === savedBandId) ? savedBandId : 'none');
    resetSession();
    setActiveTab('load');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(history, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `glidetrack-history-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportExercises = () => {
    const library = {
      format: 'glidetrack-exercise-library',
      version: 1,
      exercises,
    };
    const blob = new Blob([JSON.stringify(library, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `glidetrack-exercises-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setLibraryTransferNotice(`Downloaded ${exercises.length} exercise${exercises.length === 1 ? '' : 's'}. Move this file to your phone, then choose Import Library.`);
  };

  const handleImportExercises = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      if (file.size > 5 * 1024 * 1024) {
        throw new Error('That file is too large. Choose a GlideTrack library file under 5 MB.');
      }

      const library = JSON.parse(await file.text());
      if (
        library?.format !== 'glidetrack-exercise-library' ||
        library.version !== 1 ||
        !Array.isArray(library.exercises) ||
        library.exercises.length > 1000
      ) {
        throw new Error('That file is not a supported GlideTrack exercise library.');
      }

      const imported = normalizeExercises(library.exercises);
      if (imported.length !== library.exercises.length) {
        throw new Error('The library file contains an invalid exercise. Your current library was not changed.');
      }

      const merged = [...exercisesRef.current];
      const existingNames = new Set(merged.map((exercise) => exercise.name.toLowerCase()));
      const importedClips = new Set(merged.map(exerciseClipKey));
      const existingIds = new Set(merged.map((exercise) => exercise.id));
      let added = 0;
      let skipped = 0;

      imported.forEach((exercise, index) => {
        if (exercise.videoUrl) {
          let parsedUrl;
          try {
            parsedUrl = new URL(exercise.videoUrl);
          } catch {
            throw new Error('The library file contains an invalid video link. Your current library was not changed.');
          }
          if (parsedUrl.protocol !== 'https:') {
            throw new Error('The library file contains an unsafe video link. Your current library was not changed.');
          }
        }

        const clipKey = exerciseClipKey(exercise);
        if (importedClips.has(clipKey)) {
          skipped += 1;
          return;
        }
        importedClips.add(clipKey);

        let id = exercise.id;
        let idSuffix = 1;
        while (existingIds.has(id)) {
          id = `import-${Date.now()}-${index}-${idSuffix++}`;
        }
        existingIds.add(id);
        merged.push({
          ...exercise,
          id,
          name: makeUniqueExerciseName(exercise.name, existingNames),
        });
        added += 1;
      });

      setExercises(merged);
      if (exercisesRef.current.length === 0 && merged.length > 0) {
        setSelectedExerciseId(merged[0].id);
      }
      setLibraryTransferNotice(
        added === 0
          ? `No new exercises added; ${skipped} duplicate${skipped === 1 ? '' : 's'} already in your library.`
          : `Imported ${added} exercise${added === 1 ? '' : 's'}${skipped ? `; skipped ${skipped} duplicate${skipped === 1 ? '' : 's'}` : ''}.`
      );
    } catch (error) {
      const message = error instanceof SyntaxError
        ? 'This file is not valid JSON. Your current library was not changed.'
        : error instanceof Error
        ? error.message
        : 'Could not import this file. Your current library was not changed.';
      setLibraryTransferNotice(message);
    } finally {
      e.target.value = '';
    }
  };

  const stats = useMemo(() => {
    const weekAgo = Date.now() - 7 * 86400000;
    const reps7d = history
      .filter((h) => h.id >= weekAgo)
      .reduce((sum, h) => sum + (h.totalReps || 0), 0);
    const heaviest = history.reduce((max, h) => Math.max(max, parseNumericLoad(h)), 0);
    return { reps7d, sessions: history.length, heaviest };
  }, [history]);

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return history.filter((log) => {
      const exMeta = exercises.find((e) => e.id === log.exerciseId || e.name === log.exercise);
      const cat = log.category || (exMeta ? exMeta.category : '');
      if (historyMuscle !== 'ALL' && cat !== historyMuscle) return false;
      if (!q) return true;
      return (
        log.exercise.toLowerCase().includes(q) ||
        (log.setting || '').toLowerCase().includes(q) ||
        (log.targetNote || '').toLowerCase().includes(q)
      );
    });
  }, [history, exercises, historyMuscle, historySearch]);

  const groupedByDate = useMemo(() => {
    const order = ['Today', 'Yesterday', 'This Week', 'Earlier'];
    const map = { Today: [], Yesterday: [], 'This Week': [], Earlier: [] };
    filteredHistory.forEach((item) => {
      map[getDateGroupLabel(item.id)].push(item);
    });
    return order.filter((k) => map[k].length > 0).map((label) => ({ label, items: map[label] }));
  }, [filteredHistory]);

  const groupedByExercise = useMemo(() => {
    const map = new Map();
    filteredHistory.forEach((item) => {
      const key = item.exercise;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
    });
    return Array.from(map.entries()).map(([exercise, items]) => ({ exercise, items }));
  }, [filteredHistory]);

  const getOverloadBadge = (log) => {
    const sameEx = history.filter((h) => h.exercise === log.exercise).sort((a, b) => b.id - a.id);
    const idx = sameEx.findIndex((h) => h.id === log.id);
    const prev = sameEx[idx + 1];
    if (!prev) return null;
    const loadDiff = parseNumericLoad(log) - parseNumericLoad(prev);
    const repDiff = (log.totalReps || 0) - (prev.totalReps || 0);
    if (loadDiff > 0) return { text: `▲ +${loadDiff} lbs`, cls: 'text-emerald-700 bg-emerald-50 border-emerald-300' };
    if (repDiff > 0) return { text: `▲ +${repDiff} reps`, cls: 'text-brand-ink bg-brand-subtle border-brand-border' };
    if (loadDiff === 0 && repDiff === 0) return { text: '= Matched', cls: 'text-brand-muted bg-brand-subtle border-brand-border' };
    return null;
  };

  const { videoId: activeVideoId, watchUrl } = parseYouTubeUrl(activeExercise.videoUrl);
  const activeClipEmbedUrl = buildClipEmbedUrl(
    activeVideoId,
    activeExercise.startSec,
    activeExercise.endSec
  );
  const currentBreath = restTimer <= 0 ? 5 : Math.min(5, Math.floor((15 - restTimer) / 3) + 1);
  const liveRecPreview = buildRecommendation(
    rpeOutcome,
    nextAction,
    tgLevel,
    activeMachine.levels.length,
    selectedBand,
    totalCurrentReps
  );

  return (
    <div className="max-w-2xl mx-auto p-4 pb-20 bg-white text-[#555555]">
      {/* App Header with Inline SVG Logo */}
      <header className="mb-3 flex justify-between items-center gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <svg
            width="40"
            height="40"
            viewBox="0 0 40 40"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-label="GlideTrack logo"
            className="shrink-0"
          >
            <circle cx="20" cy="20" r="18" stroke="#555555" strokeWidth="2.5" fill="#FFFFFF" />
            <line x1="8" y1="26.5" x2="32" y2="14.5" stroke="#555555" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="20.5" cy="16.2" r="3.6" fill="#555555" />
          </svg>
          <div className="min-w-0">
            <h1 className="text-xl tracking-tight text-[#555555] leading-none flex items-baseline">
              <span className="font-normal">GLIDE</span>
              <span className="font-black">TRACK</span>
            </h1>
            <p className="text-[11px] text-[#767676] mt-0.5 leading-snug">
              Load, adapt, and track any gliding board workout with YouTube links
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-pressed={isMuted}
          onClick={() => {
            unlockAudio();
            setIsMuted((prev) => !prev);
          }}
          className={`px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 ${FOCUS_RING} ${
            isMuted
              ? 'bg-rose-50 text-rose-700 border-rose-300'
              : 'bg-white text-[#555555] border-[#555555]'
          }`}
        >
          {isMuted ? 'Muted' : 'Sound On'}
        </button>
      </header>

      {/* Sticky Mini Status Bar + 5-Tab Navigation */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur pt-1 pb-3 space-y-2 border-b border-brand-border mb-4">
        <div className="flex items-center justify-between gap-2 bg-brand-subtle px-3.5 py-2 rounded-full border border-brand-border text-xs">
          <span className="font-bold text-[#555555] truncate">{activeExercise.name}</span>
          <div className="flex items-center gap-2 shrink-0">
            {isResting && (
              <button
                type="button"
                onClick={() => setActiveTab('minisets')}
                className="px-2.5 py-0.5 rounded-full bg-[#555555] text-white font-mono font-black text-[11px] animate-pulse"
              >
                {restTimer}s
              </button>
            )}
            <span className="font-mono font-bold text-[#555555] text-[11px]">
              L{tgLevel}{usePulleys ? 'P' : ''} • {totalLoad} lbs
            </span>
          </div>
        </div>

        <nav aria-label="Workout steps" className="grid grid-cols-5 gap-1.5 bg-brand-subtle p-1.5 rounded-full border border-brand-border">
          {TABS.map((t) => {
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveTab(t.id)}
                className={`py-2 px-1 rounded-full text-[10px] sm:text-xs font-black transition-all flex flex-col items-center leading-tight ${FOCUS_RING} ${
                  isActive
                    ? 'bg-[#555555] text-white shadow-sm'
                    : 'text-[#555555] hover:bg-white'
                }`}
              >
                <span className={`text-[9px] font-mono ${isActive ? 'text-white/80' : 'text-[#767676]'}`}>
                  {t.step}
                </span>
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* TAB 1: PICK & ADD CUSTOM YOUTUBE EXERCISE */}
      {activeTab === 'pick' && (
        <main className="space-y-4">
          <section className="bg-white p-4 rounded-2xl border border-brand-border space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h2 className="text-xs font-bold text-[#555555] uppercase tracking-wider">
                Custom YouTube Exercises ({exercises.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                <input
                  ref={importFileRef}
                  type="file"
                  accept=".json,application/json"
                  aria-label="Choose a GlideTrack exercise library file"
                  onChange={handleImportExercises}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => importFileRef.current?.click()}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border border-brand-border bg-white text-[#555555] ${FOCUS_RING}`}
                >
                  Import Library
                </button>
                {exercises.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportExercises}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border border-brand-border bg-brand-subtle text-[#555555] ${FOCUS_RING}`}
                  >
                    Export Library
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowAddForm((prev) => !prev)}
                  className={`px-4 py-1.5 rounded-full text-xs font-black uppercase ${FOCUS_RING} ${
                    showAddForm
                      ? 'bg-brand-subtle text-[#555555] border border-brand-border'
                      : 'bg-[#555555] text-white'
                  }`}
                >
                  {showAddForm ? 'Close Form' : '+ Add YouTube Link'}
                </button>
              </div>
            </div>

            {libraryTransferNotice && (
              <p role="status" aria-live="polite" className="text-xs text-[#555555] bg-brand-subtle px-3 py-2 rounded-xl border border-brand-border">
                {libraryTransferNotice}
              </p>
            )}
            <p className="text-[10px] text-[#767676]">
              Move your links between devices with Export Library and Import Library. Imports add to your current list.
            </p>

            {showAddForm && (
              <div className="space-y-3 pt-3 border-t border-brand-border">
                <div className="flex gap-1.5 bg-brand-subtle p-1 rounded-full border border-brand-border">
                  <button
                    type="button"
                    onClick={() => setAddMode('bulk')}
                    className={`flex-1 py-1.5 rounded-full text-xs font-black ${
                      addMode === 'bulk' ? 'bg-[#555555] text-white' : 'text-[#555555]'
                    }`}
                  >
                    Auto-Detect Timestamps
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddMode('single')}
                    className={`flex-1 py-1.5 rounded-full text-xs font-black ${
                      addMode === 'single' ? 'bg-[#555555] text-white' : 'text-[#555555]'
                    }`}
                  >
                    Single Clip (Manual)
                  </button>
                </div>

                <div className="flex gap-2">
                  <input
                    type="url"
                    placeholder="Paste YouTube URL (youtu.be or youtube.com)"
                    value={newVideoUrl}
                    onChange={(e) => setNewVideoUrl(e.target.value)}
                    className={`flex-1 bg-white border border-brand-border rounded-xl px-3 py-2 text-xs text-[#555555] ${FOCUS_RING}`}
                  />
                  {newVideoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setNewVideoUrl('');
                        setNewStartSec(0);
                        setNewEndSec(0);
                        setBulkNotice('');
                      }}
                      className="px-3 py-2 rounded-xl border border-brand-border text-xs font-bold text-[#767676] hover:text-[#555555]"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {addMode === 'bulk' ? (
                  <form onSubmit={handleAutoImportTimestamps} className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="bulk-cat" className="text-[11px] font-bold text-[#555555]">
                        Default Muscle Group (if no keyword matches):
                      </label>
                      <select
                        id="bulk-cat"
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        className={`bg-white border border-brand-border rounded-xl px-2.5 py-1 text-xs font-bold text-[#555555] ${FOCUS_RING}`}
                      >
                        {MUSCLE_GROUPS.filter((g) => g !== 'ALL').map((g) => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </select>
                    </div>

                    <textarea
                      rows={5}
                      required
                      value={bulkText}
                      onChange={(e) => setBulkText(e.target.value)}
                      placeholder={`Paste YouTube description or chapter list here:\n00:45 Goblet Squat\n02:10 Single-Leg Press\n03:55 Glute Bridge`}
                      className={`w-full bg-brand-subtle border border-brand-border rounded-xl p-3 text-xs font-mono text-[#555555] ${FOCUS_RING}`}
                    />

                    {bulkNotice && (
                      <p className="text-xs font-bold text-[#555555] bg-brand-subtle px-3 py-2 rounded-xl border border-brand-border">
                        {bulkNotice}
                      </p>
                    )}

                    <button
                      type="submit"
                      className={`w-full py-3 bg-[#555555] hover:bg-[#444444] text-white font-black text-xs rounded-full uppercase tracking-wider ${FOCUS_RING}`}
                    >
                      Auto-Create Unique Exercises from Timestamps
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleSaveCustomExercise} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        required
                        placeholder="Exercise name (e.g., Single-Leg Squat)"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        className={`bg-white border border-brand-border rounded-xl px-3 py-2 text-xs text-[#555555] ${FOCUS_RING}`}
                      />
                      <select
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        className={`bg-white border border-brand-border rounded-xl px-3 py-2 text-xs font-bold text-[#555555] ${FOCUS_RING}`}
                      >
                        {MUSCLE_GROUPS.filter((g) => g !== 'ALL').map((g) => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </select>
                    </div>

                    {previewParsed.videoId && (
                      <div className="space-y-2.5 bg-brand-subtle p-2.5 rounded-xl border border-brand-border">
                        {youtubePlayerError && (
                          <p role="status" className="text-xs text-rose-700">{youtubePlayerError}</p>
                        )}
                        <div className="aspect-video w-full rounded-lg overflow-hidden bg-black">
                          <div id="custom-yt-player" className="w-full h-full"></div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div className="flex items-center justify-between gap-2 bg-white p-2 rounded-lg border border-brand-border">
                            <button
                              type="button"
                              onClick={handleGrabStartTimestamp}
                              className={`px-3 py-1 bg-[#555555] text-white font-black text-[10px] rounded-full uppercase ${FOCUS_RING}`}
                            >
                              Grab Start
                            </button>
                            <div className="flex items-center gap-1 text-xs font-mono text-[#555555]">
                              <input
                                type="number"
                                min="0"
                                value={newStartSec}
                                onChange={(e) => setNewStartSec(Math.max(0, Number(e.target.value) || 0))}
                                className="w-14 bg-brand-subtle border border-brand-border rounded px-1 py-0.5 text-center text-xs text-[#555555]"
                              />
                              <span className="text-[10px] text-[#767676]">{formatSecToLabel(newStartSec)}</span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 bg-white p-2 rounded-lg border border-brand-border">
                            <button
                              type="button"
                              onClick={handleGrabEndTimestamp}
                              className={`px-3 py-1 bg-white text-[#555555] border border-[#555555] font-black text-[10px] rounded-full uppercase ${FOCUS_RING}`}
                            >
                              Grab End
                            </button>
                            <div className="flex items-center gap-1 text-xs font-mono text-[#555555]">
                              <input
                                type="number"
                                min="0"
                                value={newEndSec}
                                onChange={(e) => setNewEndSec(Math.max(0, Number(e.target.value) || 0))}
                                className="w-14 bg-brand-subtle border border-brand-border rounded px-1 py-0.5 text-center text-xs text-[#555555]"
                              />
                              <span className="text-[10px] text-[#767676]">
                                {newEndSec > newStartSec ? formatSecToLabel(newEndSec) : 'Optional'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    <input
                      type="text"
                      placeholder="Equipment or quick form cue (optional)"
                      value={newNotes}
                      onChange={(e) => setNewNotes(e.target.value)}
                      className={`w-full bg-white border border-brand-border rounded-xl px-3 py-2 text-xs text-[#555555] ${FOCUS_RING}`}
                    />

                    <button
                      type="submit"
                      className={`w-full py-3 bg-[#555555] hover:bg-[#444444] text-white font-black text-xs rounded-full uppercase tracking-wider ${FOCUS_RING}`}
                    >
                      Save Exercise Clip to Library
                    </button>
                  </form>
                )}
              </div>
            )}
          </section>

          {/* Larger Circular Muscle Group Filter & Search */}
          <section className="bg-white p-4 rounded-2xl border border-brand-border space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-sm font-black text-[#555555] uppercase tracking-wider">Filter & Search</h2>
              <input
                type="search"
                aria-label="Search exercises"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search saved exercises..."
                className={`w-full sm:w-56 bg-brand-subtle border border-brand-border rounded-full px-4 py-2 text-sm text-[#555555] ${FOCUS_RING}`}
              />
            </div>
            <div className="flex flex-wrap gap-2.5 justify-center sm:justify-start">
              {MUSCLE_GROUPS.map((group) => {
                const isSelected = selectedMuscle === group;
                return (
                  <button
                    key={group}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedMuscle(group)}
                    className={`min-h-[56px] px-5 py-2.5 rounded-full text-xs sm:text-sm font-black tracking-wide transition-all border-2 ${FOCUS_RING} ${
                      isSelected
                        ? 'bg-[#555555] text-white border-[#555555] shadow-sm'
                        : 'bg-white text-[#555555] border-brand-border hover:border-[#555555]'
                    }`}
                  >
                    {group}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="bg-white p-4 rounded-2xl border border-brand-border space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="text-xs font-bold text-[#555555] uppercase tracking-wider">Tap to Select & Configure</h2>
              <span className="text-xs font-bold text-[#555555]">{filteredExercises.length} Available</span>
            </div>

            {filteredExercises.length === 0 ? (
              <div className="text-center py-8 bg-brand-subtle rounded-xl border border-brand-border space-y-1">
                <p className="text-xs font-bold text-[#555555]">No exercises saved yet.</p>
                <p className="text-[11px] text-[#767676]">Paste a YouTube timestamp list above to auto-build your library.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {filteredExercises.map((ex) => {
                  const isSelected = ex.id === activeExercise.id;
                  const { thumbnailUrl } = parseYouTubeUrl(ex.videoUrl);
                  const lastExLog = history.find((h) => h.exerciseId === ex.id || h.exercise === ex.name);
                  return (
                    <div
                      key={ex.id}
                      className={`relative text-left rounded-2xl border-2 overflow-hidden p-2 flex flex-col justify-between transition-colors bg-white ${
                        isSelected
                          ? 'border-[#555555] shadow-sm'
                          : 'border-brand-border hover:border-[#555555]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectExercise(ex.id, true)}
                        aria-pressed={isSelected}
                        className={`w-full h-full text-left rounded-xl ${FOCUS_RING}`}
                      >
                        <div className="relative w-full rounded-xl overflow-hidden mb-2 bg-brand-subtle aspect-video">
                          {thumbnailUrl ? (
                            <img src={thumbnailUrl} alt="" className="w-full h-full object-cover" loading="lazy" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[10px] font-mono text-[#767676]">
                              No Thumbnail
                            </div>
                          )}
                          {lastExLog && (
                            <span className="absolute top-1 left-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-white/95 border border-brand-border text-[#555555]">
                              {lastExLog.rpeOutcome === 'easy'
                                ? `▲ L${lastExLog.recommendedLevel || lastExLog.tgLevel}`
                                : lastExLog.rpeOutcome === 'missed'
                                ? `▼ L${lastExLog.recommendedLevel || lastExLog.tgLevel}`
                                : `● L${lastExLog.recommendedLevel || lastExLog.tgLevel}`}
                            </span>
                          )}
                          {!lastExLog && completedExerciseIds.has(ex.id) && (
                            <span className="absolute top-1 left-1 bg-[#555555] text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase">
                              ✓ Logged
                            </span>
                          )}
                        </div>
                        <div>
                          <span className="text-xs font-bold line-clamp-2 block text-[#555555]">
                            {ex.name}
                          </span>
                          <div className="flex items-center justify-between mt-0.5 text-[10px] text-[#767676] font-mono">
                            <span>{ex.timestampLabel}</span>
                            <span className="font-bold">{ex.category}</span>
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${ex.name}`}
                        onClick={(e) => handleDeleteExercise(ex.id, e)}
                        className="absolute top-3 right-3 z-10 bg-white/90 text-[#555555] hover:text-rose-600 text-[10px] font-bold w-6 h-6 rounded-full flex items-center justify-center border border-brand-border"
                      >
                        ✕
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      )}

      {/* TAB 2: LOAD */}
      {activeTab === 'load' && (
        <main className="space-y-4">
          {lastLogForActive && (() => {
            const recLevel = lastLogForActive.recommendedLevel || lastLogForActive.tgLevel;
            const recBandId = lastLogForActive.recommendedBandId || lastLogForActive.bandId || 'none';
            const recBandObj = BAND_OPTIONS.find((b) => b.id === recBandId) || BAND_OPTIONS[0];
            const needsApply = tgLevel !== recLevel || selectedBand !== recBandId;

            const isEasy = lastLogForActive.rpeOutcome === 'easy';
            const isMissed = lastLogForActive.rpeOutcome === 'missed';

            const coachMessage = isEasy
              ? `You owned your last session on this movement with ${lastLogForActive.totalReps} total reps at Level ${lastLogForActive.tgLevel || '?'}, so you have definitely earned a step up. Let's push the pace today and keep that clean form locked in.`
              : isMissed
              ? `Tough rounds are just data, and showing up is half the win. Let's dial the load back slightly today so you can hit crisp, controlled reps and rebuild your momentum.`
              : `You nailed the sweet spot last time with ${lastLogForActive.totalReps} solid reps at Level ${lastLogForActive.tgLevel || '?'}. Stay consistent today, keep your tempo tight, and see if you can grab one more clean rep.`;

            const theme = isEasy
              ? {
                  card: 'bg-emerald-50/70 border-emerald-400',
                  badge: 'bg-emerald-700 text-white',
                  accentBar: 'bg-emerald-600',
                  recBox: 'bg-white border-emerald-300',
                  recText: 'text-emerald-800',
                  btn: 'bg-emerald-700 hover:bg-emerald-800 text-white',
                }
              : isMissed
              ? {
                  card: 'bg-rose-50/70 border-rose-400',
                  badge: 'bg-rose-700 text-white',
                  accentBar: 'bg-rose-600',
                  recBox: 'bg-white border-rose-300',
                  recText: 'text-rose-800',
                  btn: 'bg-rose-700 hover:bg-rose-800 text-white',
                }
              : {
                  card: 'bg-brand-subtle border-[#555555]',
                  badge: 'bg-[#555555] text-white',
                  accentBar: 'bg-[#555555]',
                  recBox: 'bg-white border-brand-border',
                  recText: 'text-[#555555]',
                  btn: 'bg-[#555555] hover:bg-[#444444] text-white',
                };

            return (
              <section className={`relative overflow-hidden p-4 rounded-2xl border-2 space-y-3 shadow-sm ${theme.card}`}>
                {/* Sporty slanted accent stripe in top-right corner */}
                <div
                  aria-hidden="true"
                  className={`absolute -top-3 -right-6 w-24 h-6 rotate-12 opacity-15 ${theme.accentBar}`}
                />

                {/* Coach Header Row */}
                <div className="flex items-start gap-3">
                  <div className="shrink-0 w-12 h-12 rounded-full border-2 border-[#555555] bg-white flex items-center justify-center shadow-sm">
                    <svg
                      width="28"
                      height="28"
                      viewBox="0 0 28 28"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-label="Coach"
                    >
                      <path
                        d="M6.5 11.5C6.5 7.9 9.6 5.5 13.5 5.5C17.1 5.5 20 7.7 20.4 11H24C24.55 11 25 11.45 25 12C25 12.55 24.55 13 24 13H6.5V11.5Z"
                        fill="#555555"
                      />
                      <circle cx="13.5" cy="15.5" r="4" stroke="#555555" strokeWidth="1.8" fill="#FFFFFF" />
                      <path
                        d="M6.5 24C6.5 21.2 9.6 19.5 13.5 19.5C17.4 19.5 20.5 21.2 20.5 24"
                        stroke="#555555"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                      <path d="M11.8 19.7L13.5 22.8L15.2 19.7" stroke="#555555" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                      <circle cx="13.5" cy="23.5" r="1.2" fill="#555555" />
                    </svg>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase tracking-wider text-[#555555]">
                        Coach&apos;s Call
                      </span>
                      <OutcomeBadge outcome={lastLogForActive.rpeOutcome} />
                    </div>
                    <p className="text-xs text-[#555555] leading-relaxed mt-1.5">
                      {coachMessage}
                    </p>
                  </div>
                </div>

                {/* Contemporary Sporty "Recommended Today" Callout */}
                <div className={`rounded-xl border-2 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${theme.recBox}`}>
                  <div className="flex items-center gap-2.5">
                    <div className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-black italic uppercase tracking-widest flex items-center gap-1 ${theme.badge}`}>
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" />
                      </svg>
                      Today
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#767676]">
                        Recommended Target
                      </div>
                      <div className={`text-sm font-black font-mono tracking-tight ${theme.recText}`}>
                        Level {recLevel} + {recBandObj.shortLabel}
                      </div>
                    </div>
                  </div>

                  {needsApply ? (
                    <button
                      type="button"
                      onClick={() => {
                        setTgLevel(Math.min(activeMachine.levels.length, recLevel));
                        setSelectedBand(recBandId);
                      }}
                      className={`shrink-0 px-4 py-2 rounded-full text-xs font-black uppercase tracking-wider shadow-sm transition-colors ${FOCUS_RING} ${theme.btn}`}
                    >
                      Apply Target ➔
                    </button>
                  ) : (
                    <span className="shrink-0 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-brand-subtle border border-brand-border text-[11px] font-black uppercase text-[#555555]">
                      ✓ Dialed In
                    </span>
                  )}
                </div>
              </section>
            );
          })()}

          <section className="bg-white p-4 rounded-2xl border border-brand-border space-y-4">
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label htmlFor="machine-select" className="text-xs font-bold text-[#555555]">Gliding Board Machine:</label>
                <span className="text-[10px] font-mono text-[#767676]">{activeMachine.maxWeightNote}</span>
              </div>
              <select
                id="machine-select"
                value={machineId}
                onChange={(e) => setMachineId(e.target.value)}
                className={`w-full bg-brand-subtle border border-brand-border rounded-xl p-2.5 text-xs font-bold text-[#555555] ${FOCUS_RING}`}
              >
                {GLIDER_MACHINES.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="flex justify-between items-center bg-brand-subtle p-2.5 rounded-xl border border-brand-border">
                <label htmlFor="bw-input" className="text-xs font-bold text-[#555555]">Body Weight:</label>
                <div className="flex items-center gap-1">
                  <input
                    id="bw-input"
                    type="text"
                    inputMode="numeric"
                    value={userBodyWeightStr}
                    onChange={(e) => {
                      if (e.target.value === '') {
                        setUserBodyWeightStr('');
                      } else if (/^\d*$/.test(e.target.value)) {
                        setUserBodyWeightStr(String(Math.min(1000, Number(e.target.value))));
                      }
                    }}
                    className={`w-16 bg-white border border-brand-border text-center rounded-lg text-xs font-mono font-bold text-[#555555] p-1 ${FOCUS_RING}`}
                  />
                  <span className="text-xs text-[#767676] font-bold">lbs</span>
                </div>
              </div>

              <button
                type="button"
                aria-pressed={usePulleys}
                onClick={() => setUsePulleys((prev) => !prev)}
                className={`p-2.5 rounded-xl border-2 text-xs font-bold flex items-center justify-between ${FOCUS_RING} ${
                  usePulleys
                    ? 'bg-[#555555] border-[#555555] text-white'
                    : 'bg-white border-brand-border text-[#555555]'
                }`}
              >
                <span>Cable Pulleys</span>
                <span className="font-mono text-[11px] font-black">
                  {usePulleys ? 'ON (50%)' : 'OFF (100%)'}
                </span>
              </button>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label htmlFor="tg-select" className="text-xs font-bold text-[#555555]">
                  Incline Level (1–{activeMachine.levels.length}):
                </label>
                <span className="text-xs font-mono font-black text-[#555555]">
                  L{tgLevel} ({Math.round(effectivePct * 1000) / 10}% = {glideboardLoad} lbs)
                </span>
              </div>
              <select
                id="tg-select"
                value={tgLevel}
                onChange={(e) => setTgLevel(Number(e.target.value))}
                className={`w-full bg-brand-subtle border border-brand-border rounded-xl p-2.5 text-xs font-bold text-[#555555] ${FOCUS_RING}`}
              >
                {activeMachine.levels.map((lvl) => {
                  const pct = usePulleys ? lvl.bodyWeightPct * 0.5 : lvl.bodyWeightPct;
                  return (
                    <option key={lvl.level} value={lvl.level}>
                      Level {lvl.level} ({lvl.angle} Incline — {Math.round(pct * 1000) / 10}% BW)
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label htmlFor="band-select" className="text-xs font-bold text-[#555555]">Serious Steel Band:</label>
                <span className="text-xs font-mono font-black text-[#555555]">+{selectedBandObj.tension} lbs Peak</span>
              </div>
              <select
                id="band-select"
                value={selectedBand}
                onChange={(e) => setSelectedBand(e.target.value)}
                className={`w-full bg-brand-subtle border border-brand-border rounded-xl p-2.5 text-xs font-bold text-[#555555] ${FOCUS_RING}`}
              >
                {BAND_OPTIONS.map((b) => (
                  <option key={b.id} value={b.id}>{b.label}</option>
                ))}
              </select>
            </div>

            <div className="bg-brand-subtle p-3.5 rounded-2xl border border-brand-border space-y-2">
              <div className="flex justify-between items-center text-[11px] font-mono">
                <span className="text-[#555555] uppercase font-bold">
                  {activeMachine.shortName} Load Curve {usePulleys ? '(Pulleys)' : '(Direct)'}
                </span>
                <span className="text-[#555555] font-black text-xs">Total: {totalLoad} lbs</span>
              </div>
              <div className="overflow-x-auto no-scrollbar">
                <div
                  className="relative h-32 flex items-end justify-between pt-5 px-0.5 border-b border-brand-border gap-1"
                  style={{ minWidth: activeMachine.levels.length > 12 ? `${activeMachine.levels.length * 28}px` : '100%' }}
                >
                  {activeMachine.levels.map((l) => {
                    const barCalc = calculateEffectiveLoad(
                      parsedBodyWeight,
                      activeMachine.levels,
                      l.level,
                      selectedBand,
                      usePulleys
                    );
                    const isSelected = l.level === tgLevel;
                    const isRecommended = lastLogForActive && lastLogForActive.recommendedLevel === l.level;
                    const isLastUsed = lastLogForActive && lastLogForActive.tgLevel === l.level;
                    const heightPct = Math.min(100, Math.max(15, (barCalc.totalLoad / maxBarScale) * 100));

                    return (
                      <button
                        key={l.level}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setTgLevel(l.level)}
                        className={`flex-1 flex flex-col items-center h-full justify-end rounded-t relative ${FOCUS_RING}`}
                      >
                        {isRecommended && (
                          <span className="absolute -top-4 text-[10px] font-black text-[#555555]" title="Recommended target">
                            ★
                          </span>
                        )}
                        <span className="text-[8px] font-mono mb-1 text-[#555555]">{barCalc.totalLoad}</span>
                        <div
                          className={`w-full rounded-t transition-all ${
                            isSelected
                              ? 'bg-[#555555]'
                              : isRecommended
                              ? 'bg-[#555555]/30 border border-[#555555]'
                              : isLastUsed
                              ? 'bg-white border border-[#555555] border-dashed'
                              : 'bg-[#D4D4D4] hover:bg-[#B0B0B0]'
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                        <span className={`text-[8px] font-mono mt-1 ${isSelected ? 'text-[#555555] font-black' : 'text-[#767676]'}`}>
                          L{l.level}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('activate')}
              className={`w-full py-3.5 bg-[#555555] hover:bg-[#444444] text-white font-black text-xs rounded-full uppercase tracking-wider ${FOCUS_RING}`}
            >
              Next: Activation Set ➔
            </button>
          </section>
        </main>
      )}

      {/* TAB 3: ACTIVATE (CIRCULAR DESIGN + EMBEDDED CLIP) */}
      {activeTab === 'activate' && (
        <main className="space-y-4">
          <section className="bg-white p-4 rounded-2xl border border-brand-border space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-black uppercase text-[#555555]">
                {activeExercise.category} • {activeExercise.difficulty}
              </span>
              <span className="text-[11px] font-mono text-[#767676] font-bold">
                {activeExercise.timestampLabel}
              </span>
            </div>
            <h2 className="text-base font-black text-[#555555]">{activeExercise.name}</h2>
            <p className="text-xs text-[#767676] leading-relaxed">{activeExercise.description}</p>

            {activeClipEmbedUrl && (
              <div className="aspect-video w-full rounded-xl overflow-hidden bg-black border border-brand-border">
                <iframe
                  key={activeClipEmbedUrl}
                  src={activeClipEmbedUrl}
                  title={activeExercise.name}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                ></iframe>
              </div>
            )}

            {watchUrl && (
              <a
                href={watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1.5 text-xs font-bold text-[#555555] hover:underline bg-brand-subtle px-4 py-1.5 rounded-full border border-brand-border ${FOCUS_RING}`}
              >
                <span>Open on YouTube ({activeExercise.timestampLabel}) ➔</span>
              </a>
            )}
          </section>

          <section className="bg-white p-6 rounded-2xl border border-brand-border space-y-5 text-center">
            <div className="space-y-1">
              <label htmlFor="act-input" className="text-sm font-black text-[#555555] uppercase tracking-wider block">
                Activation Set (RPE 8)
              </label>
              <span className="text-xs text-[#767676] font-mono font-bold">Goal: 12–15 Reps</span>
            </div>

            <div className="flex justify-center">
              <div className="w-40 h-40 rounded-full border-4 border-[#555555] bg-white flex flex-col items-center justify-center shadow-sm">
                <input
                  id="act-input"
                  type="number"
                  min="1"
                  max="30"
                  value={activationReps}
                  disabled={activationDone}
                  onChange={(e) => setActivationReps(Math.min(30, Math.max(1, Number(e.target.value) || 1)))}
                  className={`w-24 bg-transparent text-center font-black text-5xl text-[#555555] disabled:opacity-50 focus:outline-none`}
                />
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#767676] mt-1">
                  REPS
                </span>
              </div>
            </div>

            <p className="text-xs text-[#767676] max-w-sm mx-auto">
              Stop with ~2 clean reps in reserve (RPE 8) to pre-exhaust fibers before starting your 5-breath mini-sets.
            </p>

            {!activationDone ? (
              <button
                type="button"
                onClick={handleStartActivationRest}
                className={`w-full py-3.5 bg-[#555555] hover:bg-[#444444] text-white font-black text-xs rounded-full uppercase tracking-wider shadow-sm ${FOCUS_RING}`}
              >
                Complete Activation & Start 5-Breath Rest ➔
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('minisets')}
                  className={`flex-1 py-3 bg-[#555555] text-white font-black text-xs rounded-full uppercase ${FOCUS_RING}`}
                >
                  Go to Mini-Sets ➔
                </button>
                <button
                  type="button"
                  onClick={resetSession}
                  className="px-5 py-3 bg-white text-[#555555] border border-brand-border font-bold text-xs rounded-full"
                >
                  Reset
                </button>
              </div>
            )}
          </section>
        </main>
      )}

      {/* TAB 4: MINI-SETS (CIRCULAR SLOTS) */}
      {activeTab === 'minisets' && (
        <main className="space-y-4">
          {isResting && (
            <section aria-live="polite" className="bg-white border-2 border-[#555555] p-5 rounded-2xl text-center space-y-3 shadow-sm">
              <span className="text-xs font-black uppercase text-[#555555] tracking-widest block">5-BREATH REST PAUSE</span>
              <div className="flex items-center justify-center">
                <div className="w-24 h-24 rounded-full bg-brand-subtle border-4 border-[#555555] flex flex-col items-center justify-center">
                  <span className="text-3xl font-mono font-black text-[#555555]">{restTimer}s</span>
                  <span className="text-[10px] text-[#767676] font-bold uppercase">Breath {currentBreath}/5</span>
                </div>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-[#767676]">Prepare for Mini-Set #{miniSets.length + 1}</span>
                <button
                  type="button"
                  onClick={() => {
                    unlockAudio();
                    stopRestTimer(true);
                  }}
                  className={`px-4 py-1.5 bg-white hover:bg-brand-subtle text-[#555555] text-xs font-bold rounded-full border border-[#555555] ${FOCUS_RING}`}
                >
                  Skip Rest ➔
                </button>
              </div>
            </section>
          )}

          <section className="bg-white p-4 rounded-2xl border border-brand-border space-y-5">
            <div className="flex justify-between items-center">
              <h2 className="text-xs font-bold text-[#555555] uppercase tracking-wider">Cluster Mini-Sets (3–5 Reps)</h2>
              <span className="text-xs font-mono text-[#555555] font-bold">Total: {totalCurrentReps} reps</span>
            </div>

            {/* 5 Circular Mini-Set Slots */}
            <div className="grid grid-cols-5 gap-2.5">
              {[0, 1, 2, 3, 4].map((idx) => {
                const val = miniSets[idx];
                const isFilled = val !== undefined;
                const isCutoff = isFilled && val < 3;
                return (
                  <div
                    key={idx}
                    className={`aspect-square rounded-full border-2 flex flex-col items-center justify-center text-center transition-all ${
                      isCutoff
                        ? 'bg-rose-50 border-rose-500 text-rose-700'
                        : isFilled
                        ? 'bg-[#555555] border-[#555555] text-white'
                        : 'bg-brand-subtle border-brand-border text-[#767676]'
                    }`}
                  >
                    <div className={`text-[9px] font-bold ${isFilled && !isCutoff ? 'text-white/80' : 'text-[#767676]'}`}>
                      M{idx + 1}
                    </div>
                    <div className="text-lg font-black font-mono leading-none mt-0.5">
                      {isFilled ? val : '-'}
                    </div>
                  </div>
                );
              })}
            </div>

            {!activationDone && (
              <div className="text-center space-y-3 py-2">
                <p className="text-xs text-[#555555] font-semibold bg-brand-subtle p-3 rounded-xl border border-brand-border">
                  Complete your Activation Set in Tab 3 first to unlock mini-sets.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('activate')}
                  className={`px-5 py-2.5 bg-[#555555] text-white text-xs font-black rounded-full uppercase ${FOCUS_RING}`}
                >
                  Go to Tab 3: Activate ➔
                </button>
              </div>
            )}

            {activationDone && !isCompleted && !isResting && (
              <div className="space-y-2.5 pt-3 border-t border-brand-border">
                <p className="text-xs text-[#555555] font-bold">Select Reps for Mini-Set #{miniSets.length + 1}:</p>
                {[
                  { reps: 5, label: '5 Reps (Target Goal)' },
                  { reps: 4, label: '4 Reps' },
                  { reps: 3, label: '3 Reps' },
                  { reps: 2, label: '2 Reps (Auto-Regulation Cutoff)' },
                  { reps: 1, label: '1 Rep (Auto-Regulation Cutoff)' },
                ].map(({ reps, label }) => {
                  const isSelected = selectedReps === reps;
                  return (
                    <button
                      key={reps}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedReps(reps)}
                      className={`w-full text-left p-2.5 rounded-full border-2 flex items-center justify-between transition-all ${FOCUS_RING} ${
                        isSelected
                          ? 'bg-brand-subtle border-[#555555] text-[#555555]'
                          : 'bg-white border-brand-border hover:border-[#555555] text-[#555555]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-base ${
                            isSelected ? 'bg-[#555555] text-white' : 'bg-brand-subtle text-[#555555]'
                          }`}
                        >
                          {reps}
                        </span>
                        <span className="text-xs sm:text-sm font-bold">{label}</span>
                      </div>
                      {isSelected && <span className="text-sm font-black text-[#555555] pr-2">✓</span>}
                    </button>
                  );
                })}

                {selectedReps !== null && (
                  <button
                    type="button"
                    onClick={handleConfirmAndStartRest}
                    className={`w-full py-3.5 bg-[#555555] hover:bg-[#444444] text-white font-black text-xs rounded-full uppercase tracking-wider mt-2 ${FOCUS_RING}`}
                  >
                    {selectedReps >= 3
                      ? `Confirm ${selectedReps} Reps & Start 5-Breath Rest ➔`
                      : `Confirm ${selectedReps} Reps & Review Round ➔`}
                  </button>
                )}
              </div>
            )}

            {isCompleted && (
              <div className="pt-3 border-t border-brand-border space-y-4">
                <div>
                  <span className="text-xs font-black text-[#555555] uppercase tracking-wider block">
                    Round Complete — Honest RPE Check
                  </span>
                  <p className="text-xs text-[#767676] mt-0.5">How did this round feel? This sets your next-time guidance.</p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'easy', icon: '▲', title: 'Easy', sub: 'Owned It', defaultAction: 'increase_level', activeCls: 'bg-emerald-50 border-emerald-500 text-emerald-800' },
                    { id: 'just_right', icon: '●', title: 'Just Right', sub: 'RPE 8', defaultAction: 'stay_reps', activeCls: 'bg-brand-subtle border-[#555555] text-[#555555]' },
                    { id: 'missed', icon: '▼', title: 'Missed', sub: 'Too Heavy', defaultAction: 'decrease_level', activeCls: 'bg-rose-50 border-rose-500 text-rose-800' },
                  ].map((opt) => {
                    const isSelected = rpeOutcome === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          setRpeOutcome(opt.id);
                          setNextAction(opt.defaultAction);
                        }}
                        className={`p-3 rounded-2xl border-2 text-center transition-all ${FOCUS_RING} ${
                          isSelected ? opt.activeCls : 'bg-white border-brand-border text-[#555555] hover:border-[#555555]'
                        }`}
                      >
                        <div className="text-base font-black">{opt.icon}</div>
                        <div className="text-xs font-black mt-0.5">{opt.title}</div>
                        <div className="text-[10px] opacity-80">{opt.sub}</div>
                      </button>
                    );
                  })}
                </div>

                {rpeOutcome === 'easy' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setNextAction('increase_level')}
                      className={`flex-1 py-2 rounded-full text-xs font-bold border-2 ${
                        nextAction === 'increase_level'
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                          : 'bg-white border-brand-border text-[#555555]'
                      }`}
                    >
                      +1 Incline Level
                    </button>
                    <button
                      type="button"
                      onClick={() => setNextAction('add_band')}
                      className={`flex-1 py-2 rounded-full text-xs font-bold border-2 ${
                        nextAction === 'add_band'
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                          : 'bg-white border-brand-border text-[#555555]'
                      }`}
                    >
                      Step Up Band
                    </button>
                  </div>
                )}

                {rpeOutcome === 'missed' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setNextAction('decrease_level')}
                      className={`flex-1 py-2 rounded-full text-xs font-bold border-2 ${
                        nextAction === 'decrease_level'
                          ? 'bg-rose-50 border-rose-500 text-rose-800'
                          : 'bg-white border-brand-border text-[#555555]'
                      }`}
                    >
                      -1 Incline Level
                    </button>
                    <button
                      type="button"
                      onClick={() => setNextAction('drop_band')}
                      className={`flex-1 py-2 rounded-full text-xs font-bold border-2 ${
                        nextAction === 'drop_band'
                          ? 'bg-rose-50 border-rose-500 text-rose-800'
                          : 'bg-white border-brand-border text-[#555555]'
                      }`}
                    >
                      Drop Band
                    </button>
                  </div>
                )}

                <div className="bg-brand-subtle p-3 rounded-xl border border-brand-border flex items-center justify-between text-xs">
                  <span className="text-[#767676]">Next-Time Plan:</span>
                  <strong className="text-[#555555]">{liveRecPreview.note}</strong>
                </div>

                <button
                  type="button"
                  onClick={handleSaveWorkout}
                  disabled={!activeExercise.id || activeExercise.id === 'none'}
                  className={`w-full py-3.5 bg-[#555555] hover:bg-[#444444] disabled:cursor-not-allowed disabled:opacity-50 text-white font-black text-xs rounded-full uppercase tracking-wider shadow-sm ${FOCUS_RING}`}
                >
                  Save Round & View History ➔
                </button>
              </div>
            )}
          </section>
        </main>
      )}

      {/* TAB 5: HISTORY */}
      {activeTab === 'history' && (
        <main className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-white p-3 rounded-2xl border border-brand-border text-center">
              <div className="text-[10px] font-bold text-[#767676] uppercase">Reps (7d)</div>
              <div className="text-lg font-black font-mono text-[#555555] mt-0.5">{stats.reps7d}</div>
            </div>
            <div className="bg-white p-3 rounded-2xl border border-brand-border text-center">
              <div className="text-[10px] font-bold text-[#767676] uppercase">Sessions</div>
              <div className="text-lg font-black font-mono text-[#555555] mt-0.5">{stats.sessions}</div>
            </div>
            <div className="bg-white p-3 rounded-2xl border border-brand-border text-center">
              <div className="text-[10px] font-bold text-[#767676] uppercase">Peak Load</div>
              <div className="text-lg font-black font-mono text-[#555555] mt-0.5">{stats.heaviest}</div>
            </div>
          </div>

          <div className="bg-white p-3 rounded-2xl border border-brand-border space-y-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-pressed={historyView === 'date'}
                onClick={() => setHistoryView('date')}
                className={`flex-1 py-2 rounded-full text-xs font-black ${
                  historyView === 'date' ? 'bg-[#555555] text-white' : 'bg-brand-subtle text-[#555555] border border-brand-border'
                }`}
              >
                By Date
              </button>
              <button
                type="button"
                aria-pressed={historyView === 'exercise'}
                onClick={() => setHistoryView('exercise')}
                className={`flex-1 py-2 rounded-full text-xs font-black ${
                  historyView === 'exercise' ? 'bg-[#555555] text-white' : 'bg-brand-subtle text-[#555555] border border-brand-border'
                }`}
              >
                By Exercise (Trends)
              </button>
            </div>

            <div className="flex gap-2">
              <select
                aria-label="Filter history by muscle group"
                value={historyMuscle}
                onChange={(e) => setHistoryMuscle(e.target.value)}
                className={`bg-brand-subtle border border-brand-border rounded-full px-3 py-1.5 text-xs font-bold text-[#555555] ${FOCUS_RING}`}
              >
                {MUSCLE_GROUPS.map((g) => (
                  <option key={g} value={g}>{g === 'ALL' ? 'All Muscles' : g}</option>
                ))}
              </select>
              <input
                type="search"
                aria-label="Search history"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Filter exercise or band..."
                className={`flex-1 bg-brand-subtle border border-brand-border rounded-full px-3.5 py-1.5 text-xs text-[#555555] ${FOCUS_RING}`}
              />
            </div>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-brand-border">
              <p className="text-[#767676] text-sm font-semibold">No matching workouts logged yet.</p>
            </div>
          ) : historyView === 'date' ? (
            groupedByDate.map(({ label, items }) => (
              <section key={label} className="space-y-2">
                <h3 className="text-[11px] font-black uppercase tracking-wider text-[#767676] px-1">{label}</h3>
                {items.map((log) => {
                  const badge = getOverloadBadge(log);
                  return (
                    <article key={log.id} className="bg-white p-3.5 rounded-2xl border border-brand-border space-y-2">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <h4 className="font-bold text-sm text-[#555555]">{log.exercise}</h4>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <OutcomeBadge outcome={log.rpeOutcome} />
                            {badge && (
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.cls}`}>
                                {badge.text}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-brand-subtle text-[#555555] border border-brand-border">
                            {log.workingLoad || log.setting}
                          </span>
                          <button
                            type="button"
                            aria-label={`Delete ${log.exercise}`}
                            onClick={() => {
                              setLastDeletedEntry(log);
                              setHistory((prev) => prev.filter((item) => item.id !== log.id));
                            }}
                            className="p-1 text-[#767676] hover:text-rose-600"
                          >
                            ✕
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-brand-border">
                        <span className="text-[#767676]">Act: <strong className="text-[#555555]">{log.activationReps}</strong></span>
                        <span className="text-[#767676]">Mini: <strong className="text-[#555555] font-mono">[{log.miniSets.join(', ')}]</strong></span>
                        <span className="text-[#767676]">Total: <strong className="text-[#555555] font-mono">{log.totalReps}</strong></span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-brand-border">
                        <span className="text-[11px] text-[#767676] truncate">
                          Next: <strong className="text-[#555555]">{log.targetNote || `L${log.recommendedLevel || log.tgLevel}`}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRepeatFromHistory(log)}
                          className={`shrink-0 px-3 py-1 rounded-full bg-white hover:bg-brand-subtle text-[#555555] border border-[#555555] text-[11px] font-black uppercase ${FOCUS_RING}`}
                        >
                          Repeat ➔
                        </button>
                      </div>
                    </article>
                  );
                })}
              </section>
            ))
          ) : (
            groupedByExercise.map(({ exercise, items }) => (
              <section key={exercise} className="bg-white p-4 rounded-2xl border border-brand-border space-y-3">
                <div className="flex justify-between items-center gap-2">
                  <div>
                    <h3 className="font-black text-sm text-[#555555]">{exercise}</h3>
                    <span className="text-[11px] text-[#767676]">{items.length} sessions logged</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRepeatFromHistory(items[0])}
                    className={`px-3.5 py-1.5 rounded-full bg-[#555555] text-white text-[11px] font-black uppercase ${FOCUS_RING}`}
                  >
                    Load Today ➔
                  </button>
                </div>
                <SparklineTrend entries={items} />
                {items[0] && (
                  <div className="flex items-center justify-between text-xs pt-1">
                    <OutcomeBadge outcome={items[0].rpeOutcome} />
                    <span className="text-[#767676]">
                      Next: <strong className="text-[#555555]">{items[0].targetNote || items[0].setting}</strong>
                    </span>
                  </div>
                )}
              </section>
            ))
          )}

          {(history.length > 0 || lastDeletedEntry) && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-2xl border border-brand-border">
              <div className="flex items-center gap-2">
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className={`px-3.5 py-1.5 bg-brand-subtle hover:bg-[#E5E5E5] text-[#555555] text-xs font-bold rounded-full border border-brand-border ${FOCUS_RING}`}
                  >
                    Export JSON
                  </button>
                )}
                {lastDeletedEntry && (
                  <button
                    type="button"
                    onClick={() => {
                      setHistory((prev) => [lastDeletedEntry, ...prev].sort((a, b) => b.id - a.id));
                      setLastDeletedEntry(null);
                    }}
                    className={`px-3.5 py-1.5 bg-amber-50 text-amber-800 text-xs font-bold rounded-full border border-amber-300 ${FOCUS_RING}`}
                  >
                    Undo Delete
                  </button>
                )}
              </div>
              {history.length > 0 && !confirmClear && (
                <button type="button" onClick={() => setConfirmClear(true)} className="text-rose-600 text-xs font-bold px-2">
                  Clear All
                </button>
              )}
              {confirmClear && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-rose-700 font-bold">Erase all logs?</span>
                  <button
                    type="button"
                    onClick={() => {
                      setHistory([]);
                      setLastDeletedEntry(null);
                      setConfirmClear(false);
                    }}
                    className="px-3 py-1 bg-rose-600 text-white text-xs font-black rounded-full"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-3 py-1 bg-brand-subtle text-[#555555] text-xs font-bold rounded-full border border-brand-border"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </main>
      )}
    </div>
  );
}

export default App;
