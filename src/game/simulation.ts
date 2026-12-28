import { createInitialMap, getNeighbors4, getTileAt } from './mapData';
import {
  FLOOD_DAMAGE_THRESHOLD,
  GRID_HEIGHT,
  GRID_WIDTH,
  INITIAL_BUDGET,
  REFUND_RATIO,
  ScoreBreakdown,
  SimSnapshot,
  SimStats,
  StructureType,
  TileState,
  TOOL_BY_ID,
  ToolType,
  WAVES,
} from './types';

export interface BuildActionResult {
  ok: boolean;
  reason?: string;
  costDelta: number;
  structure?: StructureType;
}

export const WALL_HEIGHT_BONUS = 1.9;
export const CANAL_DRAIN_RATE = 0.42;
export const PUMP_CORE_DRAIN = 0.95;
export const PUMP_RADIUS_DRAIN = 0.36;
export const BASIN_BUFFER_CAPACITY = 3.8;
export const BASIN_DRAIN_RATE = 0.28;

export function createInitialSnapshot(startInPlanning = false): SimSnapshot {
  const tiles = createInitialMap();
  return {
    phase: startInPlanning ? 'planning' : 'title',
    gridWidth: GRID_WIDTH,
    gridHeight: GRID_HEIGHT,
    tiles,
    budget: INITIAL_BUDGET,
    score: 0,
    citySafety: 100,
    wave: 1,
    maxWaves: WAVES.length,
    waveElapsed: 0,
    waveDuration: WAVES[0].durationSec,
    riverLevel: WAVES[0].baseRiverLevel,
    rainIntensity: 0,
    speedMultiplier: 1,
    floodedCount: 0,
    landmarksSafe: 4,
    landmarksTotal: 4,
    waveMessage: null,
    lastScoreBreakdown: null,
    stats: {
      wallsBuilt: 0,
      canalsBuilt: 0,
      pumpsBuilt: 0,
      basinsBuilt: 0,
      demolishedCount: 0,
      dryLandTicks: 0,
      floodedTileEvents: 0,
    },
  };
}

export function canPlaceTool(snapshot: SimSnapshot, x: number, z: number, tool: ToolType): { ok: boolean; reason?: string } {
  if (snapshot.phase !== 'planning' && snapshot.phase !== 'wave') {
    return { ok: false, reason: 'ไม่สามารถก่อสร้างในสถานะนี้ได้' };
  }
  const tile = getTileAt(snapshot.tiles, x, z);
  if (!tile) return { ok: false, reason: 'อยู่นอกพื้นที่แผนที่' };
  if (tile.locked) return { ok: false, reason: 'ไม่สามารถก่อสร้างบนแม่น้ำ สะพาน หรือสถานที่สำคัญ' };

  if (tool === 'demolish') {
    if (tile.structure === 'none') {
      return { ok: false, reason: 'ไม่มีสิ่งก่อสร้างให้รื้อถอน' };
    }
    return { ok: true };
  }

  if (tile.structure === tool) {
    return { ok: false, reason: 'มีโครงสร้างประเภทนี้อยู่แล้ว' };
  }
  if (tile.structure !== 'none') {
    return { ok: false, reason: 'กรุณารื้อถอนโครงสร้างเดิมก่อน' };
  }
  const spec = TOOL_BY_ID[tool];
  if (snapshot.budget < spec.cost) {
    return { ok: false, reason: 'งบประมาณไม่เพียงพอ' };
  }
  return { ok: true };
}

export function applyTool(snapshot: SimSnapshot, x: number, z: number, tool: ToolType): BuildActionResult {
  const check = canPlaceTool(snapshot, x, z, tool);
  if (!check.ok) {
    return { ok: false, reason: check.reason, costDelta: 0 };
  }
  const tile = getTileAt(snapshot.tiles, x, z)!;

  if (tool === 'demolish') {
    const prev = tile.structure as Exclude<StructureType, 'none'>;
    const refund = Math.round(TOOL_BY_ID[prev].cost * REFUND_RATIO);
    tile.structure = 'none';
    snapshot.budget += refund;
    snapshot.stats.demolishedCount += 1;
    return { ok: true, costDelta: refund, structure: 'none' };
  }

  const cost = TOOL_BY_ID[tool].cost;
  tile.structure = tool;
  snapshot.budget -= cost;

  // Immediate tactile water relief when placing canal/pump/basin on a wet tile
  if (tool === 'pump' && tile.water > 0) {
    tile.water = Math.max(0, tile.water - 0.55);
  } else if (tool === 'canal' && tile.water > 0) {
    tile.water = Math.max(0, tile.water - 0.25);
  }

  if (tool === 'wall') snapshot.stats.wallsBuilt += 1;
  if (tool === 'canal') snapshot.stats.canalsBuilt += 1;
  if (tool === 'pump') snapshot.stats.pumpsBuilt += 1;
  if (tool === 'basin') snapshot.stats.basinsBuilt += 1;

  return { ok: true, costDelta: -cost, structure: tool };
}

export function computeEffectiveBarrier(tile: TileState): number {
  return tile.elevation + (tile.structure === 'wall' ? WALL_HEIGHT_BONUS : 0);
}

export function computeScoreBreakdown(snapshot: SimSnapshot, victory: boolean): ScoreBreakdown {
  const landTiles = snapshot.tiles.filter((t) => t.kind !== 'river' && t.kind !== 'bridge');
  const dryTiles = landTiles.filter((t) => t.water < FLOOD_DAMAGE_THRESHOLD).length;
  const dryRatio = landTiles.length > 0 ? dryTiles / landTiles.length : 0;

  const landmarks = snapshot.tiles.filter((t) => t.kind === 'landmark');
  const safeLandmarks = landmarks.filter((t) => t.water < FLOOD_DAMAGE_THRESHOLD && t.floodSeconds < 10).length;

  const protectionScore = Math.round(snapshot.score);
  const landmarkBonus = safeLandmarks * 650;

  const s = snapshot.stats;
  const mixCount = [s.wallsBuilt, s.canalsBuilt, s.pumpsBuilt, s.basinsBuilt].filter((c) => c > 0).length;
  const diversityBonus = mixCount * 220;
  const budgetBonus = Math.round(Math.max(0, snapshot.budget) * 3.5);
  const engineeringBonus = diversityBonus + budgetBonus + Math.round(dryRatio * 500);

  const waveBonus = victory
    ? Math.round(snapshot.citySafety * 18)
    : Math.max(0, (snapshot.wave - 1) * 300);

  const totalScore = Math.max(0, protectionScore + landmarkBonus + engineeringBonus + waveBonus);

  let medal: ScoreBreakdown['medal'] = 'none';
  if (victory && snapshot.citySafety >= 82) medal = 'gold';
  else if (victory && snapshot.citySafety >= 55) medal = 'silver';
  else if (victory || snapshot.wave >= 3) medal = 'bronze';

  return {
    protectionScore,
    landmarkBonus,
    engineeringBonus,
    waveBonus,
    totalScore,
    medal,
  };
}

export function startNextWave(snapshot: SimSnapshot): boolean {
  if (snapshot.phase !== 'planning') return false;
  const cfg = WAVES[snapshot.wave - 1];
  if (!cfg) return false;
  snapshot.phase = 'wave';
  snapshot.waveElapsed = 0;
  snapshot.waveDuration = cfg.durationSec;
  snapshot.waveMessage = `ระลอกที่ ${cfg.wave}: ${cfg.name}`;
  return true;
}

export function stepSimulation(snapshot: SimSnapshot, rawDt: number): {
  waveCleared: boolean;
  victory: boolean;
  defeat: boolean;
  floodSurgeEvents: number;
} {
  if (snapshot.phase !== 'wave') {
    // Gentle river breathing in title/planning mode
    return { waveCleared: false, victory: false, defeat: false, floodSurgeEvents: 0 };
  }

  const dt = Math.min(Math.max(rawDt, 0), 0.05) * snapshot.speedMultiplier;
  if (dt <= 0) {
    return { waveCleared: false, victory: false, defeat: false, floodSurgeEvents: 0 };
  }

  const cfg = WAVES[snapshot.wave - 1] ?? WAVES[WAVES.length - 1];
  snapshot.waveElapsed += dt;
  const progress = Math.min(1, snapshot.waveElapsed / cfg.durationSec);

  // Bell-shaped monsoon crest peaking around 62% of the wave duration
  const crest = Math.sin(Math.pow(progress, 0.85) * Math.PI);
  const riverLevel = cfg.baseRiverLevel + (cfg.peakRiverLevel - cfg.baseRiverLevel) * crest;
  snapshot.riverLevel = Math.round(riverLevel * 100) / 100;
  snapshot.rainIntensity = Math.min(1, Math.max(0.15, crest * 0.95 + cfg.rainRate * 2));

  const tiles = snapshot.tiles;
  const deltaWater = new Float32Array(tiles.length);

  // 1. Update river levels & rainfall on land tiles
  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i];
    if (t.kind === 'river' || t.kind === 'bridge') {
      t.water = riverLevel;
    } else {
      // Rainfall scaled by crest
      deltaWater[i] += cfg.rainRate * (0.45 + 0.85 * crest) * dt;
      // Natural slow ground absorption (parks absorb better)
      const absorb = t.kind === 'park' ? 0.032 : 0.012;
      deltaWater[i] -= absorb * dt;
    }
  }

  // 2. River spill & land-to-land shallow-water flux
  for (let i = 0; i < tiles.length; i++) {
    const a = tiles[i];
    const neighbors = getNeighbors4(a.x, a.z);

    if (a.kind === 'river' || a.kind === 'bridge') {
      for (const n of neighbors) {
        const b = getTileAt(tiles, n.x, n.z);
        if (!b || b.kind === 'river' || b.kind === 'bridge') continue;
        const bIdx = b.z * GRID_WIDTH + b.x;
        const barrier = computeEffectiveBarrier(b);
        const head = riverLevel - Math.max(barrier, b.elevation + b.water);
        if (head > 0) {
          // Walls heavily resist overtopping; if river exceeds wall height, reduced breach spills over
          const leakFactor = b.structure === 'wall' ? 0.25 : 0.62;
          const flow = Math.min(head * leakFactor * dt, 0.45 * dt);
          deltaWater[bIdx] += flow;
        }
      }
      continue;
    }

    // Active land tile drainage toward neighbors
    const surfaceA = a.elevation + a.water;
    if (a.water > 0.01) {
      for (const n of neighbors) {
        const b = getTileAt(tiles, n.x, n.z);
        if (!b) continue;
        const bIdx = b.z * GRID_WIDTH + b.x;

        if (b.kind === 'river' || b.kind === 'bridge') {
          // Gravity drainage back into river only when land surface > river level
          // Canals drain actively even during moderate tide
          if (a.structure === 'canal' && a.water > 0.04) {
            deltaWater[i] -= CANAL_DRAIN_RATE * 0.72 * dt;
          } else if (surfaceA > riverLevel + 0.05 && a.structure !== 'wall') {
            deltaWater[i] -= (surfaceA - riverLevel) * 0.28 * dt;
          }
          continue;
        }

        // Block lateral spread if either tile is a floodwall with higher barrier
        const wallBlock = (a.structure === 'wall' || b.structure === 'wall') ? 0.08 : 1.0;
        const basinPull = b.structure === 'basin' && b.water < BASIN_BUFFER_CAPACITY ? 1.75 : 1.0;
        const canalBonus = a.structure === 'canal' || b.structure === 'canal' ? 1.65 : 1.0;
        const surfaceB = b.elevation + b.water;
        const diff = surfaceA - surfaceB;

        if (diff > 0.025) {
          const transfer = Math.min(a.water * 0.24, diff * 0.32 * dt * wallBlock * basinPull * canalBonus);
          deltaWater[i] -= transfer;
          deltaWater[bIdx] += transfer;
        }
      }
    }
  }

  // 3. Apply active drainage infrastructure (Canals, Pumps, Monkey-Cheek Basins)
  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i];
    if (t.structure === 'canal') {
      deltaWater[i] -= CANAL_DRAIN_RATE * dt;
      // Canals pull a bit from adjacent tiles
      for (const n of getNeighbors4(t.x, t.z)) {
        const nb = getTileAt(tiles, n.x, n.z);
        if (nb && nb.kind !== 'river' && nb.kind !== 'bridge' && nb.water > 0.05) {
          const nbIdx = nb.z * GRID_WIDTH + nb.x;
          deltaWater[nbIdx] -= 0.14 * dt;
        }
      }
    } else if (t.structure === 'pump') {
      deltaWater[i] -= PUMP_CORE_DRAIN * dt;
      // Radius 2 Manhattan pumping
      for (let dz = -2; dz <= 2; dz++) {
        for (let dx = -2; dx <= 2; dx++) {
          const dist = Math.abs(dx) + Math.abs(dz);
          if (dist === 0 || dist > 2) continue;
          const nb = getTileAt(tiles, t.x + dx, t.z + dz);
          if (!nb || nb.kind === 'river' || nb.kind === 'bridge') continue;
          const nbIdx = nb.z * GRID_WIDTH + nb.x;
          const falloff = dist === 1 ? 1.0 : 0.52;
          deltaWater[nbIdx] -= PUMP_RADIUS_DRAIN * falloff * dt;
        }
      }
    } else if (t.structure === 'basin') {
      // Steady controlled discharge & safe absorption cap
      deltaWater[i] -= BASIN_DRAIN_RATE * dt;
      if (t.water > BASIN_BUFFER_CAPACITY) {
        t.water = BASIN_BUFFER_CAPACITY;
      }
    }
  }

  // 4. Commit deltas & calculate city safety + live score
  let floodedCount = 0;
  let landmarkFloodCount = 0;
  let landmarksSafe = 0;
  let landmarksTotal = 0;
  let dryLandCount = 0;
  let floodSurgeEvents = 0;

  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i];
    if (t.kind === 'river' || t.kind === 'bridge') continue;

    const prevWater = t.water;
    const cap = t.structure === 'basin' ? BASIN_BUFFER_CAPACITY : 2.8;
    t.water = Math.max(0, Math.min(cap, t.water + deltaWater[i]));

    if (t.kind === 'landmark') {
      landmarksTotal += 1;
      if (t.water < FLOOD_DAMAGE_THRESHOLD) {
        landmarksSafe += 1;
      } else {
        landmarkFloodCount += 1;
      }
    }

    // Retention basins are designed to hold water safely — don't penalize them as city flooding!
    const isBasinHolding = t.structure === 'basin' && t.water <= BASIN_BUFFER_CAPACITY * 0.92;
    if (!isBasinHolding && t.water >= FLOOD_DAMAGE_THRESHOLD) {
      floodedCount += 1;
      t.floodSeconds += dt;
      if (prevWater < FLOOD_DAMAGE_THRESHOLD) {
        floodSurgeEvents += 1;
        snapshot.stats.floodedTileEvents += 1;
      }
    } else {
      dryLandCount += 1;
    }
  }

  snapshot.floodedCount = floodedCount;
  snapshot.landmarksSafe = landmarksSafe;
  snapshot.landmarksTotal = landmarksTotal;

  // Safety decay proportional to flooded city tiles + extra penalty for submerged landmarks
  const damagePerSec = floodedCount * 0.19 + landmarkFloodCount * 0.55;
  const recoveryPerSec = floodedCount === 0 ? 0.85 : 0;
  snapshot.citySafety = Math.max(
    0,
    Math.min(100, snapshot.citySafety - damagePerSec * dt + recoveryPerSec * dt),
  );

  // Live score ticks upward for keeping Bangkok dry!
  const dryScoreGain = (dryLandCount * 0.65 + landmarksSafe * 3.0) * dt;
  snapshot.score += dryScoreGain;
  snapshot.stats.dryLandTicks += dryLandCount > 0 ? 1 : 0;

  // 5. Check Defeat
  if (snapshot.citySafety <= 0) {
    snapshot.citySafety = 0;
    snapshot.phase = 'gameover';
    snapshot.lastScoreBreakdown = computeScoreBreakdown(snapshot, false);
    snapshot.score = snapshot.lastScoreBreakdown.totalScore;
    snapshot.waveMessage = 'ระดับน้ำท่วมเกินขีดจำกัดความเสียหายของเมือง';
    return { waveCleared: false, victory: false, defeat: true, floodSurgeEvents };
  }

  // 6. Check Wave Clear / Victory
  if (snapshot.waveElapsed >= cfg.durationSec) {
    snapshot.score += cfg.clearScoreBonus;
    snapshot.rainIntensity = 0;

    if (snapshot.wave >= WAVES.length) {
      snapshot.phase = 'victory';
      snapshot.lastScoreBreakdown = computeScoreBreakdown(snapshot, true);
      snapshot.score = snapshot.lastScoreBreakdown.totalScore;
      snapshot.waveMessage = 'พิทักษ์กรุงเทพมหานครครบทั้ง 4 ระลอกมรสุมสำเร็จ!';
      return { waveCleared: true, victory: true, defeat: false, floodSurgeEvents };
    }

    // Recede river slightly and grant next-wave budget for expansion
    snapshot.budget += cfg.clearBudgetReward;
    snapshot.wave += 1;
    const nextCfg = WAVES[snapshot.wave - 1];
    snapshot.waveElapsed = 0;
    snapshot.waveDuration = nextCfg.durationSec;
    snapshot.riverLevel = nextCfg.baseRiverLevel;
    snapshot.phase = 'planning';
    snapshot.waveMessage = `ผ่านระลอกที่ ${cfg.wave}! รับงบเพิ่ม ฿${cfg.clearBudgetReward}M สำหรับวางแผนรับ "${nextCfg.name}"`;

    // Partial drainage during intermission
    for (const t of snapshot.tiles) {
      if (t.kind !== 'river' && t.kind !== 'bridge') {
        t.water = Math.max(0, t.water * 0.45 - 0.12);
      }
    }
    return { waveCleared: true, victory: false, defeat: false, floodSurgeEvents };
  }

  return { waveCleared: false, victory: false, defeat: false, floodSurgeEvents };
}

export function cloneStats(stats: SimStats): SimStats {
  return { ...stats };
}
