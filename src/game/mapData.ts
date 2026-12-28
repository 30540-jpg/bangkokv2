import { GRID_HEIGHT, GRID_WIDTH, LandmarkType, TileKind, TileState } from './types';

// Sinuous Chao Phraya River center X per row (z = 0..9)
export const RIVER_CHANNEL: number[][] = [
  [5, 6],
  [5, 6],
  [6, 7],
  [6, 7],
  [6, 7], // Rama VIII bridge crosses here (z=4)
  [5, 6],
  [5, 6],
  [5, 6],
  [6, 7],
  [6, 7],
];

const LANDMARK_CELLS: Array<{ x: number; z: number; type: LandmarkType; district: string }> = [
  { x: 8, z: 2, type: 'grand_palace', district: 'พระบรมมหาราชวัง' },
  { x: 4, z: 5, type: 'wat_arun', district: 'วัดอรุณราชวราราม' },
  { x: 9, z: 6, type: 'silom', district: 'ย่านธุรกิจสีลม-สาทร' },
  { x: 11, z: 3, type: 'siam', district: 'สยาม-สุขุมวิท' },
];

const PARK_CELLS = new Set<string>([
  '10,5',
  '10,6',
  '2,3',
  '3,7',
  '12,7',
  '9,1',
]);

// Deterministic pseudo-random helper for consistent building placement
function hash2d(x: number, z: number): number {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function getDistrictName(x: number, z: number, kind: TileKind): string {
  if (kind === 'river' || kind === 'bridge') return 'แม่น้ำเจ้าพระยา';
  if (x <= 4) return z < 5 ? 'บางกอกน้อย' : 'ธนบุรี';
  if (x >= 11) return z < 5 ? 'ลาดพร้าว' : 'สุขุมวิท';
  if (z <= 3) return 'พระนคร';
  if (z <= 6) return 'ปทุมวัน-สาทร';
  return 'คลองเตย-บางคอแหลม';
}

export function isRiverCell(x: number, z: number): boolean {
  const row = RIVER_CHANNEL[z];
  if (!row) return false;
  return row.includes(x);
}

export function createInitialMap(): TileState[] {
  const tiles: TileState[] = [];

  for (let z = 0; z < GRID_HEIGHT; z++) {
    const riverCols = RIVER_CHANNEL[z];
    const riverMin = Math.min(...riverCols);
    const riverMax = Math.max(...riverCols);

    for (let x = 0; x < GRID_WIDTH; x++) {
      const river = riverCols.includes(x);
      const distFromRiver = river ? 0 : Math.min(Math.abs(x - riverMin), Math.abs(x - riverMax));
      const lm = LANDMARK_CELLS.find((item) => item.x === x && item.z === z);

      let kind: TileKind = 'city';
      let landmark: LandmarkType = 'none';
      let locked = false;
      let elevation = 0.72 + Math.min(distFromRiver, 5) * 0.14;

      if (river) {
        if (z === 4) {
          kind = 'bridge';
        } else {
          kind = 'river';
        }
        elevation = -0.35;
        locked = true;
      } else if (lm) {
        kind = 'landmark';
        landmark = lm.type;
        elevation = lm.type === 'grand_palace' ? 0.92 : 0.85;
        locked = true;
      } else if (PARK_CELLS.has(`${x},${z}`)) {
        kind = 'park';
        elevation = 0.62 + Math.min(distFromRiver, 3) * 0.08;
      } else {
        // Flood-prone low-lying pockets near the river bends and east basin
        const h = hash2d(x, z);
        if (distFromRiver === 1) {
          elevation = 0.56 + h * 0.12;
        } else {
          elevation = 0.68 + Math.min(distFromRiver, 5) * 0.13 + (h - 0.5) * 0.14;
        }
      }

      // Starter demonstration infrastructure so players immediately grasp river defense
      let structure: TileState['structure'] = 'none';
      if (x === 7 && z === 1) structure = 'wall';
      if (x === 8 && z === 3) structure = 'wall';
      if (x === 10 && z === 6) structure = 'basin';
      if (x === 4 && z === 6) structure = 'canal';

      tiles.push({
        x,
        z,
        kind,
        landmark,
        district: lm ? lm.district : getDistrictName(x, z, kind),
        elevation: Math.round(elevation * 100) / 100,
        water: river ? 1.05 : 0,
        structure,
        locked,
        floodSeconds: 0,
        buildingSeed: hash2d(x + 3, z + 7),
      });
    }
  }

  return tiles;
}

export function getTileIndex(x: number, z: number): number {
  return z * GRID_WIDTH + x;
}

export function getTileAt(tiles: TileState[], x: number, z: number): TileState | null {
  if (x < 0 || x >= GRID_WIDTH || z < 0 || z >= GRID_HEIGHT) return null;
  return tiles[getTileIndex(x, z)] ?? null;
}

export function getNeighbors4(x: number, z: number): Array<{ x: number; z: number }> {
  const out: Array<{ x: number; z: number }> = [];
  if (x > 0) out.push({ x: x - 1, z });
  if (x < GRID_WIDTH - 1) out.push({ x: x + 1, z });
  if (z > 0) out.push({ x, z: z - 1 });
  if (z < GRID_HEIGHT - 1) out.push({ x, z: z + 1 });
  return out;
}
