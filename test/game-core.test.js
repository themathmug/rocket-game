import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDimensionScaling,
  applyRebirth,
  canRebirth,
  createInitialState,
  getUpgradeCost,
} from '../src/game-core.js';

test('upgrade costs increase with level and rebirth discount', () => {
  const speedL1 = getUpgradeCost('speed', 1, 0);
  const speedL3 = getUpgradeCost('speed', 3, 0);
  const speedL3Rebirth = getUpgradeCost('speed', 3, 2);

  assert.equal(speedL1, 35);
  assert.ok(speedL3 > speedL1);
  assert.ok(speedL3Rebirth < speedL3);
});

test('rebirth requires threshold and resets progression while keeping rebirths', () => {
  const state = {
    ...createInitialState(),
    score: 2600,
    credits: 300,
    speedLevel: 3,
  };

  assert.equal(canRebirth(state), true);

  const rebirthed = applyRebirth(state);
  assert.equal(rebirthed.score, 0);
  assert.equal(rebirthed.rebirths, 1);
  assert.equal(rebirthed.speedLevel, 1);
  assert.ok(rebirthed.credits > 300);
  assert.ok(rebirthed.rebirthThreshold > state.rebirthThreshold);
});

test('dimension scales by score bands', () => {
  const state = { ...createInitialState(), score: 3599 };
  const scaled = applyDimensionScaling(state);

  assert.equal(scaled.dimension, 3);
});
