export const BASE_REBIRTH_THRESHOLD = 2500;

export function createInitialState() {
  return {
    health: 100,
    shield: 0,
    score: 0,
    credits: 0,
    dimension: 1,
    rebirths: 0,
    speedLevel: 1,
    shieldLevel: 1,
    pulseLevel: 1,
    rebirthThreshold: BASE_REBIRTH_THRESHOLD,
  };
}

export function getUpgradeCost(type, level, rebirths = 0) {
  const rebirthDiscount = Math.max(0.55, 1 - rebirths * 0.05);
  const baseCosts = { speed: 35, shield: 45, laser: 60 };
  const growth = { speed: 1.5, shield: 1.55, laser: 1.6 };
  const base = baseCosts[type];
  if (!base) return Infinity;
  return Math.floor(base * growth[type] ** (level - 1) * rebirthDiscount);
}

export function canRebirth(state) {
  return state.score >= state.rebirthThreshold;
}

export function applyRebirth(state) {
  if (!canRebirth(state)) return state;
  const nextRebirths = state.rebirths + 1;
  const bonusCredits = Math.floor(state.score / 30) + nextRebirths * 20;
  return {
    ...createInitialState(),
    credits: state.credits + bonusCredits,
    rebirths: nextRebirths,
    rebirthThreshold: Math.floor(BASE_REBIRTH_THRESHOLD * (1 + nextRebirths * 0.35)),
  };
}

export function applyDimensionScaling(state) {
  const nextDimension = Math.floor(state.score / 1200) + 1;
  return {
    ...state,
    dimension: Math.max(1, nextDimension),
  };
}
