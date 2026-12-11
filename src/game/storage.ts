import { ActiveSkillId } from './types';

const STORAGE_KEY = 'paw_survivors_records_v1';

export interface PlayerRecords {
  bestTimeSec: number;
  bestKills: number;
  runsPlayed: number;
  unlockedEvos: ActiveSkillId[];
}

export interface RunRecordDiff {
  records: PlayerRecords;
  isNewBestTime: boolean;
  isNewBestKills: boolean;
  newlyUnlockedEvos: ActiveSkillId[];
}

const DEFAULT_RECORDS: PlayerRecords = {
  bestTimeSec: 0,
  bestKills: 0,
  runsPlayed: 0,
  unlockedEvos: []
};

export function loadPlayerRecords(): PlayerRecords {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_RECORDS, unlockedEvos: [] };
    const parsed = JSON.parse(raw) as Partial<PlayerRecords>;
    return {
      bestTimeSec: typeof parsed.bestTimeSec === 'number' ? parsed.bestTimeSec : 0,
      bestKills: typeof parsed.bestKills === 'number' ? parsed.bestKills : 0,
      runsPlayed: typeof parsed.runsPlayed === 'number' ? parsed.runsPlayed : 0,
      unlockedEvos: Array.isArray(parsed.unlockedEvos) ? (parsed.unlockedEvos as ActiveSkillId[]) : []
    };
  } catch {
    return { ...DEFAULT_RECORDS, unlockedEvos: [] };
  }
}

export function saveRunRecord(
  timeSec: number,
  kills: number,
  evolvedInRun: ActiveSkillId[]
): RunRecordDiff {
  const prev = loadPlayerRecords();
  const isNewBestTime = timeSec > prev.bestTimeSec && timeSec >= 5;
  const isNewBestKills = kills > prev.bestKills && kills >= 5;

  const evoSet = new Set<ActiveSkillId>(prev.unlockedEvos);
  const newlyUnlockedEvos: ActiveSkillId[] = [];
  for (const id of evolvedInRun) {
    if (!evoSet.has(id)) {
      evoSet.add(id);
      newlyUnlockedEvos.push(id);
    }
  }

  const next: PlayerRecords = {
    bestTimeSec: Math.max(prev.bestTimeSec, Math.floor(timeSec)),
    bestKills: Math.max(prev.bestKills, kills),
    runsPlayed: prev.runsPlayed + 1,
    unlockedEvos: Array.from(evoSet)
  };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors in private browsing
  }

  return {
    records: next,
    isNewBestTime,
    isNewBestKills,
    newlyUnlockedEvos
  };
}
