import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

export const THAI_PROVINCES = [
  'กรุงเทพมหานคร',
  'นนทบุรี',
  'ปทุมธานี',
  'สมุทรปราการ',
  'พระนครศรีอยุธยา',
  'เชียงใหม่',
  'ขอนแก่น',
  'นครราชสีมา',
  'ชลบุรี',
  'ระยอง',
  'ภูเก็ต',
  'สงขลา',
  'สุราษฎร์ธานี',
  'อุดรธานี',
  'นครปฐม',
  'เชียงราย',
] as const;

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  province: string;
  bestScore: number;
  bestSafetyPct: number;
  highestWave: number;
  gamesPlayed: number;
  wins: number;
  wallsBuilt: number;
  drainsBuilt: number;
  updatedAt?: Date | null;
  isBenchmark?: boolean;
}

export interface MatchHistoryRecord {
  id: string;
  uid: string;
  score: number;
  safetyPct: number;
  waveReached: number;
  victory: boolean;
  wallsBuilt: number;
  canalsBuilt: number;
  pumpsBuilt: number;
  basinsBuilt: number;
  budgetRemaining: number;
  createdAt?: Date | null;
}

export interface PlayerProfile {
  uid: string;
  email: string;
  displayName: string;
  province: string;
}

export interface RunSubmission {
  displayName: string;
  province: string;
  score: number;
  safetyPct: number;
  waveReached: number;
  victory: boolean;
  wallsBuilt: number;
  canalsBuilt: number;
  pumpsBuilt: number;
  basinsBuilt: number;
  budgetRemaining: number;
}

// Read-only benchmark reference scores displayed alongside live national rankings when few accounts exist
export const BENCHMARK_ENTRIES: LeaderboardEntry[] = [
  {
    uid: 'bench-bkk-01',
    displayName: 'ทีมวิศวกรรมเจ้าพระยา',
    province: 'กรุงเทพมหานคร',
    bestScore: 12400,
    bestSafetyPct: 96,
    highestWave: 4,
    gamesPlayed: 8,
    wins: 6,
    wallsBuilt: 74,
    drainsBuilt: 52,
    isBenchmark: true,
  },
  {
    uid: 'bench-ayut-02',
    displayName: 'ผังเมืองอยุธยาจำลอง',
    province: 'พระนครศรีอยุธยา',
    bestScore: 10850,
    bestSafetyPct: 91,
    highestWave: 4,
    gamesPlayed: 6,
    wins: 4,
    wallsBuilt: 58,
    drainsBuilt: 44,
    isBenchmark: true,
  },
  {
    uid: 'bench-cnx-03',
    displayName: 'ผู้พิทักษ์ลุ่มน้ำปิง',
    province: 'เชียงใหม่',
    bestScore: 9320,
    bestSafetyPct: 86,
    highestWave: 4,
    gamesPlayed: 5,
    wins: 3,
    wallsBuilt: 49,
    drainsBuilt: 36,
    isBenchmark: true,
  },
  {
    uid: 'bench-kkn-04',
    displayName: 'แก้มลิงอีสานเหนือ',
    province: 'ขอนแก่น',
    bestScore: 7850,
    bestSafetyPct: 79,
    highestWave: 3,
    gamesPlayed: 4,
    wins: 2,
    wallsBuilt: 34,
    drainsBuilt: 29,
    isBenchmark: true,
  },
  {
    uid: 'bench-skl-05',
    displayName: 'คลองระบายสงขลา',
    province: 'สงขลา',
    bestScore: 6420,
    bestSafetyPct: 72,
    highestWave: 3,
    gamesPlayed: 3,
    wins: 1,
    wallsBuilt: 28,
    drainsBuilt: 22,
    isBenchmark: true,
  },
];

function sanitizeName(name: string): string {
  const trimmed = name.trim().slice(0, 50);
  return trimmed.length > 0 ? trimmed : 'ผู้พิทักษ์กรุง';
}

function sanitizeProvince(province: string): string {
  const trimmed = province.trim().slice(0, 40);
  return trimmed.length > 0 ? trimmed : 'กรุงเทพมหานคร';
}

function clampInt(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(Number.isFinite(n) ? n : min)));
}

function clampNum(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Number.isFinite(n) ? Math.round(n * 10) / 10 : min));
}

export async function fetchNationalLeaderboard(): Promise<LeaderboardEntry[]> {
  const path = 'leaderboard';
  try {
    const q = query(
      collection(db, path),
      where('bestScore', '>=', 0),
      orderBy('bestScore', 'desc'),
      limit(30),
    );
    const snap = await getDocs(q);
    const entries: LeaderboardEntry[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      entries.push({
        uid: String(d.uid ?? docSnap.id),
        displayName: String(d.displayName ?? 'ผู้พิทักษ์กรุง'),
        province: String(d.province ?? 'กรุงเทพมหานคร'),
        bestScore: Number(d.bestScore ?? 0),
        bestSafetyPct: Number(d.bestSafetyPct ?? 0),
        highestWave: Number(d.highestWave ?? 1),
        gamesPlayed: Number(d.gamesPlayed ?? 1),
        wins: Number(d.wins ?? 0),
        wallsBuilt: Number(d.wallsBuilt ?? 0),
        drainsBuilt: Number(d.drainsBuilt ?? 0),
        updatedAt: d.updatedAt?.toDate ? d.updatedAt.toDate() : null,
      });
    });
    return entries;
  } catch (error) {
    console.warn('Leaderboard fetch fallback:', error);
    return [];
  }
}

export async function fetchPlayerProfile(uid: string): Promise<PlayerProfile | null> {
  const path = `players/${uid}/private/profile`;
  try {
    const snap = await getDoc(doc(db, 'players', uid, 'private', 'profile'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: String(d.uid),
      email: String(d.email ?? ''),
      displayName: String(d.displayName ?? 'ผู้พิทักษ์กรุง'),
      province: String(d.province ?? 'กรุงเทพมหานคร'),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePlayerProfile(
  uid: string,
  email: string,
  displayName: string,
  province: string,
): Promise<void> {
  const safeName = sanitizeName(displayName);
  const safeProvince = sanitizeProvince(province);
  const safeEmail = email.trim().slice(0, 120) || 'user@example.com';
  const ref = doc(db, 'players', uid, 'private', 'profile');
  const path = `players/${uid}/private/profile`;
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        email: safeEmail,
        displayName: safeName,
        province: safeProvince,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid,
        email: safeEmail,
        displayName: safeName,
        province: safeProvince,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    // Keep public leaderboard displayName/province synced if row exists
    const lbRef = doc(db, 'leaderboard', uid);
    const lbSnap = await getDoc(lbRef);
    if (lbSnap.exists()) {
      await updateDoc(lbRef, {
        displayName: safeName,
        province: safeProvince,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPlayerLeaderboardStats(uid: string): Promise<LeaderboardEntry | null> {
  const path = `leaderboard/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'leaderboard', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: String(d.uid),
      displayName: String(d.displayName ?? 'ผู้พิทักษ์กรุง'),
      province: String(d.province ?? 'กรุงเทพมหานคร'),
      bestScore: Number(d.bestScore ?? 0),
      bestSafetyPct: Number(d.bestSafetyPct ?? 0),
      highestWave: Number(d.highestWave ?? 1),
      gamesPlayed: Number(d.gamesPlayed ?? 1),
      wins: Number(d.wins ?? 0),
      wallsBuilt: Number(d.wallsBuilt ?? 0),
      drainsBuilt: Number(d.drainsBuilt ?? 0),
      updatedAt: d.updatedAt?.toDate ? d.updatedAt.toDate() : null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchPlayerMatchHistory(uid: string): Promise<MatchHistoryRecord[]> {
  const path = `players/${uid}/history`;
  try {
    const q = query(
      collection(db, path),
      where('uid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(15),
    );
    const snap = await getDocs(q);
    const rows: MatchHistoryRecord[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      rows.push({
        id: docSnap.id,
        uid: String(d.uid),
        score: Number(d.score ?? 0),
        safetyPct: Number(d.safetyPct ?? 0),
        waveReached: Number(d.waveReached ?? 1),
        victory: Boolean(d.victory),
        wallsBuilt: Number(d.wallsBuilt ?? 0),
        canalsBuilt: Number(d.canalsBuilt ?? 0),
        pumpsBuilt: Number(d.pumpsBuilt ?? 0),
        basinsBuilt: Number(d.basinsBuilt ?? 0),
        budgetRemaining: Number(d.budgetRemaining ?? 0),
        createdAt: d.createdAt?.toDate ? d.createdAt.toDate() : null,
      });
    });
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitMatchResult(run: RunSubmission): Promise<LeaderboardEntry | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    return null;
  }
  const uid = user.uid;
  const safeName = sanitizeName(run.displayName);
  const safeProvince = sanitizeProvince(run.province);
  const score = clampInt(run.score, 0, 500000);
  const safetyPct = clampNum(run.safetyPct, 0, 100);
  const waveReached = clampInt(run.waveReached, 1, 10);
  const wallsBuilt = clampInt(run.wallsBuilt, 0, 500);
  const canalsBuilt = clampInt(run.canalsBuilt, 0, 500);
  const pumpsBuilt = clampInt(run.pumpsBuilt, 0, 500);
  const basinsBuilt = clampInt(run.basinsBuilt, 0, 500);
  const drainsBuilt = clampInt(canalsBuilt + pumpsBuilt + basinsBuilt, 0, 500);
  const budgetRemaining = clampInt(run.budgetRemaining, 0, 5000);

  // 1. Append immutable match history
  const historyPath = `players/${uid}/history`;
  try {
    await addDoc(collection(db, historyPath), {
      uid,
      score,
      safetyPct,
      waveReached,
      victory: run.victory,
      wallsBuilt,
      canalsBuilt,
      pumpsBuilt,
      basinsBuilt,
      budgetRemaining,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, historyPath);
  }

  // 2. Upsert aggregated national leaderboard entry
  const lbRef = doc(db, 'leaderboard', uid);
  const lbPath = `leaderboard/${uid}`;
  try {
    const snap = await getDoc(lbRef);
    if (snap.exists()) {
      const prev = snap.data();
      const nextGames = clampInt(Number(prev.gamesPlayed ?? 0) + 1, 1, 10000);
      const nextWins = clampInt(Number(prev.wins ?? 0) + (run.victory ? 1 : 0), 0, nextGames);
      const nextBestScore = Math.max(Number(prev.bestScore ?? 0), score);
      const nextBestSafety = Math.max(Number(prev.bestSafetyPct ?? 0), safetyPct);
      const nextHighestWave = Math.max(Number(prev.highestWave ?? 1), waveReached);
      const nextWalls = clampInt(Number(prev.wallsBuilt ?? 0) + wallsBuilt, 0, 50000);
      const nextDrains = clampInt(Number(prev.drainsBuilt ?? 0) + drainsBuilt, 0, 50000);
      await updateDoc(lbRef, {
        displayName: safeName,
        province: safeProvince,
        bestScore: nextBestScore,
        bestSafetyPct: nextBestSafety,
        highestWave: nextHighestWave,
        gamesPlayed: nextGames,
        wins: nextWins,
        wallsBuilt: nextWalls,
        drainsBuilt: nextDrains,
        updatedAt: serverTimestamp(),
      });
      return {
        uid,
        displayName: safeName,
        province: safeProvince,
        bestScore: nextBestScore,
        bestSafetyPct: nextBestSafety,
        highestWave: nextHighestWave,
        gamesPlayed: nextGames,
        wins: nextWins,
        wallsBuilt: nextWalls,
        drainsBuilt: nextDrains,
        updatedAt: new Date(),
      };
    } else {
      const payload = {
        uid,
        displayName: safeName,
        province: safeProvince,
        bestScore: score,
        bestSafetyPct: safetyPct,
        highestWave: waveReached,
        gamesPlayed: 1,
        wins: run.victory ? 1 : 0,
        wallsBuilt,
        drainsBuilt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(lbRef, payload);
      return {
        uid,
        displayName: safeName,
        province: safeProvince,
        bestScore: score,
        bestSafetyPct: safetyPct,
        highestWave: waveReached,
        gamesPlayed: 1,
        wins: run.victory ? 1 : 0,
        wallsBuilt,
        drainsBuilt,
        updatedAt: new Date(),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, lbPath);
  }
}

export function mergeWithBenchmarks(liveEntries: LeaderboardEntry[]): LeaderboardEntry[] {
  const seen = new Set(liveEntries.map((e) => e.uid));
  const combined = [...liveEntries];
  for (const bench of BENCHMARK_ENTRIES) {
    if (!seen.has(bench.uid) && combined.length < 15) {
      combined.push(bench);
    }
  }
  combined.sort((a, b) => b.bestScore - a.bestScore || b.bestSafetyPct - a.bestSafetyPct);
  return combined;
}
