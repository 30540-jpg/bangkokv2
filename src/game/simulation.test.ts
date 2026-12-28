import assert from 'node:assert/strict';
import test from 'node:test';
import { getTileAt } from './mapData';
import {
  applyTool,
  canPlaceTool,
  computeScoreBreakdown,
  createInitialSnapshot,
  startNextWave,
  stepSimulation,
} from './simulation';
import { INITIAL_BUDGET, TOOL_BY_ID } from './types';

test('initial snapshot starts with full safety, landmarks, and valid budget', () => {
  const snap = createInitialSnapshot(true);
  assert.equal(snap.phase, 'planning');
  assert.equal(snap.budget, INITIAL_BUDGET);
  assert.equal(snap.citySafety, 100);
  assert.equal(snap.landmarksTotal, 4);
  assert.equal(snap.landmarksSafe, 4);
});

test('cannot build on locked river, bridge, or landmark tiles', () => {
  const snap = createInitialSnapshot(true);
  // River tile (x=5, z=0)
  assert.equal(canPlaceTool(snap, 5, 0, 'wall').ok, false);
  // Bridge tile (x=6, z=4)
  assert.equal(canPlaceTool(snap, 6, 4, 'pump').ok, false);
  // Grand Palace landmark (x=8, z=2)
  assert.equal(canPlaceTool(snap, 8, 2, 'basin').ok, false);
});

test('placing structures deducts budget and demolishing refunds 60%', () => {
  const snap = createInitialSnapshot(true);
  const startBudget = snap.budget;

  const built = applyTool(snap, 4, 2, 'wall');
  assert.equal(built.ok, true);
  assert.equal(snap.budget, startBudget - TOOL_BY_ID.wall.cost);
  assert.equal(getTileAt(snap.tiles, 4, 2)?.structure, 'wall');
  assert.equal(snap.stats.wallsBuilt, 1);

  const removed = applyTool(snap, 4, 2, 'demolish');
  assert.equal(removed.ok, true);
  const expectedRefund = Math.round(TOOL_BY_ID.wall.cost * 0.6);
  assert.equal(snap.budget, startBudget - TOOL_BY_ID.wall.cost + expectedRefund);
  assert.equal(getTileAt(snap.tiles, 4, 2)?.structure, 'none');
});

test('floodwall reduces river spill compared to unprotected adjacent bank', () => {
  const defended = createInitialSnapshot(true);
  const exposed = createInitialSnapshot(true);

  const built = applyTool(defended, 4, 1, 'wall');
  assert.equal(built.ok, true);
  defended.wave = 3;
  exposed.wave = 3;
  startNextWave(defended);
  startNextWave(exposed);

  for (let i = 0; i < 220; i++) {
    stepSimulation(defended, 0.05);
    stepSimulation(exposed, 0.05);
  }

  const wallTile = getTileAt(defended.tiles, 4, 1)!;
  const openTile = getTileAt(exposed.tiles, 4, 1)!;
  assert.ok(
    wallTile.water < openTile.water,
    `Expected wall tile water (${wallTile.water}) < open tile water (${openTile.water})`,
  );
});

test('pump station drains standing floodwater rapidly', () => {
  const snap = createInitialSnapshot(true);
  const tile = getTileAt(snap.tiles, 3, 2)!;
  tile.water = 1.6;
  const nb = getTileAt(snap.tiles, 3, 3)!;
  nb.water = 1.4;

  applyTool(snap, 3, 2, 'pump');
  startNextWave(snap);
  for (let i = 0; i < 40; i++) {
    stepSimulation(snap, 0.05);
  }

  assert.ok(tile.water < 0.7, `Expected pump core to drain heavily, got ${tile.water}`);
  assert.ok(nb.water < 1.1, `Expected adjacent tile to drain, got ${nb.water}`);
});

test('clearing wave 4 triggers victory and computes positive gold/silver/bronze breakdown', () => {
  const snap = createInitialSnapshot(true);
  snap.wave = 4;
  snap.score = 3500;
  snap.stats.wallsBuilt = 6;
  snap.stats.canalsBuilt = 2;
  snap.stats.pumpsBuilt = 2;
  snap.stats.basinsBuilt = 1;
  startNextWave(snap);

  let won = false;
  for (let i = 0; i < 900; i++) {
    const res = stepSimulation(snap, 0.05);
    if (res.victory) {
      won = true;
      break;
    }
    if (res.defeat) break;
    // Keep safety high for deterministic victory check
    snap.citySafety = Math.max(snap.citySafety, 90);
  }

  assert.equal(won, true);
  assert.equal(snap.phase, 'victory');
  const bd = computeScoreBreakdown(snap, true);
  assert.ok(bd.totalScore > 5000);
  assert.equal(bd.medal, 'gold');
});
