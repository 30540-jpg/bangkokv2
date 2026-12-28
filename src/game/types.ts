export type TileKind = 'river' | 'city' | 'landmark' | 'park' | 'bridge';

export type LandmarkType = 'grand_palace' | 'wat_arun' | 'silom' | 'siam' | 'none';

export type StructureType = 'none' | 'wall' | 'canal' | 'pump' | 'basin';

export type ToolType = 'wall' | 'canal' | 'pump' | 'basin' | 'demolish';

export type GamePhase = 'title' | 'planning' | 'wave' | 'paused' | 'victory' | 'gameover';

export interface TileState {
  x: number;
  z: number;
  kind: TileKind;
  landmark: LandmarkType;
  district: string;
  elevation: number; // terrain base elevation in meters
  water: number; // standing floodwater depth above terrain in meters
  structure: StructureType;
  locked: boolean; // true for river, bridge, landmarks (cannot build/demolish on top)
  floodSeconds: number; // cumulative time tile was critically flooded
  buildingSeed: number;
}

export interface ToolSpec {
  id: ToolType;
  key: string;
  label: string;
  shortRole: string;
  cost: number; // in million THB
  accent: string;
  description: string;
}

export interface WaveConfig {
  wave: number;
  name: string;
  subtitle: string;
  durationSec: number;
  baseRiverLevel: number;
  peakRiverLevel: number;
  rainRate: number; // meters per second added to land tiles
  clearBudgetReward: number;
  clearScoreBonus: number;
}

export interface ScoreBreakdown {
  protectionScore: number;
  landmarkBonus: number;
  engineeringBonus: number;
  waveBonus: number;
  totalScore: number;
  medal: 'gold' | 'silver' | 'bronze' | 'none';
}

export interface SimStats {
  wallsBuilt: number;
  canalsBuilt: number;
  pumpsBuilt: number;
  basinsBuilt: number;
  demolishedCount: number;
  dryLandTicks: number;
  floodedTileEvents: number;
}

export interface SimSnapshot {
  phase: GamePhase;
  gridWidth: number;
  gridHeight: number;
  tiles: TileState[];
  budget: number; // million THB
  score: number;
  citySafety: number; // 0..100
  wave: number;
  maxWaves: number;
  waveElapsed: number;
  waveDuration: number;
  riverLevel: number;
  rainIntensity: number; // 0..1 visual intensity
  speedMultiplier: 1 | 2;
  floodedCount: number;
  landmarksSafe: number;
  landmarksTotal: number;
  waveMessage: string | null;
  lastScoreBreakdown: ScoreBreakdown | null;
  stats: SimStats;
}

export const GRID_WIDTH = 14;
export const GRID_HEIGHT = 10;
export const INITIAL_BUDGET = 340;
export const REFUND_RATIO = 0.6;
export const FLOOD_DAMAGE_THRESHOLD = 0.28;

export const TOOLS: ToolSpec[] = [
  {
    id: 'wall',
    key: '1',
    label: 'เขื่อนกั้นน้ำ',
    shortRole: 'กั้นน้ำล้นตลิ่ง +1.9ม.',
    cost: 25,
    accent: '#D9A441',
    description: 'พนังคอนกรีตเสริมเหล็กป้องกันน้ำจากแม่น้ำเจ้าพระยาล้นเข้าท่วมพื้นที่เมืองด้านใน',
  },
  {
    id: 'canal',
    key: '2',
    label: 'คลองระบายน้ำ',
    shortRole: 'เร่งระบายน้ำขัง 0.42/วิ',
    cost: 35,
    accent: '#3FA7D6',
    description: 'เชื่อมทางน้ำจากพื้นที่ลุ่มลงสู่แม่น้ำและชายขอบเมือง ช่วยลดน้ำท่วมขังได้อย่างรวดเร็ว',
  },
  {
    id: 'pump',
    key: '3',
    label: 'สถานีสูบน้ำ',
    shortRole: 'สูบน้ำแรงดันสูง รัศมี 2 ช่อง',
    cost: 75,
    accent: '#E06D53',
    description: 'เครื่องสูบน้ำพลังสูงพร้อมกังหันระบายน้ำ ลดระดับน้ำทั้งพื้นที่ใกล้เคียงและพื้นที่ลุ่มต่ำ',
  },
  {
    id: 'basin',
    key: '4',
    label: 'แก้มลิง',
    shortRole: 'สวนซับน้ำจุสูง 3.8ม.',
    cost: 60,
    accent: '#49A078',
    description: 'พื้นที่หน่วงน้ำตามแนวคิดโครงการแก้มลิง รองรับมวลน้ำหลากได้อย่างปลอดภัยและเพิ่มคะแนนวิศวกรรม',
  },
  {
    id: 'demolish',
    key: '5',
    label: 'รื้อถอน',
    shortRole: 'คืนงบ 60%',
    cost: 0,
    accent: '#9BA8B4',
    description: 'รื้อโครงสร้างเดิมเพื่อปรับแผนการวางแนวเขื่อนและระบบระบายน้ำใหม่',
  },
];

export const TOOL_BY_ID: Record<ToolType, ToolSpec> = TOOLS.reduce(
  (acc, t) => {
    acc[t.id] = t;
    return acc;
  },
  {} as Record<ToolType, ToolSpec>,
);

export const WAVES: WaveConfig[] = [
  {
    wave: 1,
    name: 'พายุฝนต้นฤดู',
    subtitle: 'ฝนตกปานกลาง · ระดับน้ำเจ้าพระยาเริ่มสูงขึ้น',
    durationSec: 20,
    baseRiverLevel: 1.05,
    peakRiverLevel: 1.95,
    rainRate: 0.032,
    clearBudgetReward: 170,
    clearScoreBonus: 1200,
  },
  {
    wave: 2,
    name: 'มรสุมกำลังแรง',
    subtitle: 'ฝนตกหนักต่อเนื่อง · เฝ้าระวังแนวตลิ่งโค้งน้ำ',
    durationSec: 24,
    baseRiverLevel: 1.45,
    peakRiverLevel: 2.55,
    rainRate: 0.055,
    clearBudgetReward: 210,
    clearScoreBonus: 1800,
  },
  {
    wave: 3,
    name: 'น้ำทะเลหนุนสูง',
    subtitle: 'มวลน้ำเหนือปะทะน้ำหนุน · ระบายน้ำออกจากเมืองด่วน',
    durationSec: 26,
    baseRiverLevel: 1.85,
    peakRiverLevel: 3.15,
    rainRate: 0.072,
    clearBudgetReward: 250,
    clearScoreBonus: 2600,
  },
  {
    wave: 4,
    name: 'มหาอุทกภัยกรุงเทพฯ',
    subtitle: 'ระดับน้ำวิกฤตสูงสุด · รักษาสถานที่สำคัญให้ปลอดภัย',
    durationSec: 30,
    baseRiverLevel: 2.15,
    peakRiverLevel: 3.75,
    rainRate: 0.092,
    clearBudgetReward: 0,
    clearScoreBonus: 4000,
  },
];
