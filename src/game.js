import {
  applyDimensionScaling,
  applyRebirth,
  canRebirth,
  createInitialState,
  getUpgradeCost,
} from './game-core.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const ui = {
  healthValue: document.getElementById('healthValue'),
  shieldValue: document.getElementById('shieldValue'),
  scoreValue: document.getElementById('scoreValue'),
  creditsValue: document.getElementById('creditsValue'),
  dimensionValue: document.getElementById('dimensionValue'),
  rebirthValue: document.getElementById('rebirthValue'),
  speedCost: document.getElementById('speedCost'),
  shieldCost: document.getElementById('shieldCost'),
  laserCost: document.getElementById('laserCost'),
  rebirthThreshold: document.getElementById('rebirthThreshold'),
  rebirthButton: document.getElementById('rebirthButton'),
};

let state = createInitialState();
const keys = new Set();
const meteors = [];
const powerups = [];
const stars = Array.from({ length: 120 }, () => ({
  x: Math.random() * canvas.width,
  y: Math.random() * canvas.height,
  r: Math.random() * 1.8 + 0.2,
  s: Math.random() * 20 + 8,
}));

const ship = {
  x: canvas.width * 0.15,
  y: canvas.height * 0.5,
  radius: 16,
  speed: 260,
  pulseCooldown: 0,
  slowTimer: 0,
  flashTimer: 0,
};

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function spawnMeteor() {
  const scale = 1 + state.dimension * 0.2;
  meteors.push({
    x: canvas.width + 40,
    y: randomBetween(22, canvas.height - 22),
    radius: randomBetween(16, 34),
    speed: randomBetween(120, 280) * scale,
    rotation: Math.random() * Math.PI * 2,
    spin: randomBetween(-2.4, 2.4),
  });
}

function spawnPowerup(x, y) {
  const roll = Math.random();
  const type = roll < 0.4 ? 'shield' : roll < 0.7 ? 'slow' : 'credits';
  powerups.push({ x, y, type, radius: 12, life: 8 });
}

function drawShip() {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  const pulse = 1 + Math.sin(performance.now() / 160) * 0.08;
  ctx.scale(pulse, pulse);

  ctx.fillStyle = '#70f0ff';
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-14, -14);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-14, 14);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#be92ff';
  ctx.fillRect(-20, -5, 8, 10);

  if (state.shield > 0) {
    ctx.strokeStyle = `rgba(94,216,255,${0.35 + Math.sin(performance.now() / 120) * 0.2})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMeteor(meteor) {
  ctx.save();
  ctx.translate(meteor.x, meteor.y);
  ctx.rotate(meteor.rotation);

  const gradient = ctx.createRadialGradient(0, 0, 4, 0, 0, meteor.radius);
  gradient.addColorStop(0, '#f9d06b');
  gradient.addColorStop(0.6, '#e8714e');
  gradient.addColorStop(1, '#3e2424');
  ctx.fillStyle = gradient;

  ctx.beginPath();
  for (let i = 0; i < 7; i += 1) {
    const angle = (Math.PI * 2 * i) / 7;
    const wobble = meteor.radius * (0.72 + Math.sin(i * 4.2) * 0.12);
    const px = Math.cos(angle) * wobble;
    const py = Math.sin(angle) * wobble;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPowerup(p) {
  const color = p.type === 'shield' ? '#6cf4ff' : p.type === 'slow' ? '#9db2ff' : '#ffd670';
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius + Math.sin(performance.now() / 170) * 1.2, 0, Math.PI * 2);
  ctx.fill();
}

function updateHud() {
  ui.healthValue.textContent = Math.max(0, Math.floor(state.health));
  ui.shieldValue.textContent = Math.floor(state.shield);
  ui.scoreValue.textContent = Math.floor(state.score);
  ui.creditsValue.textContent = Math.floor(state.credits);
  ui.dimensionValue.textContent = state.dimension;
  ui.rebirthValue.textContent = state.rebirths;

  ui.speedCost.textContent = getUpgradeCost('speed', state.speedLevel, state.rebirths);
  ui.shieldCost.textContent = getUpgradeCost('shield', state.shieldLevel, state.rebirths);
  ui.laserCost.textContent = getUpgradeCost('laser', state.pulseLevel, state.rebirths);
  ui.rebirthThreshold.textContent = state.rebirthThreshold;
  ui.rebirthButton.disabled = !canRebirth(state);
}

function tryUpgrade(type) {
  const levelKey = type === 'laser' ? 'pulseLevel' : `${type}Level`;
  const cost = getUpgradeCost(type, state[levelKey], state.rebirths);
  if (state.credits < cost) return;
  state.credits -= cost;
  state[levelKey] += 1;

  if (type === 'speed') ship.speed += 38;
  if (type === 'shield') state.shield += 25;
}

for (const button of document.querySelectorAll('button[data-upgrade]')) {
  button.addEventListener('click', () => tryUpgrade(button.dataset.upgrade));
}

ui.rebirthButton.addEventListener('click', () => {
  state = applyRebirth(state);
  ship.x = canvas.width * 0.15;
  ship.y = canvas.height * 0.5;
  ship.slowTimer = 0;
  meteors.length = 0;
  powerups.length = 0;
  updateHud();
});

window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    event.preventDefault();
    if (ship.pulseCooldown <= 0) {
      const blast = 125 + state.pulseLevel * 55;
      for (let i = meteors.length - 1; i >= 0; i -= 1) {
        if (Math.abs(meteors[i].x - ship.x) < blast && Math.abs(meteors[i].y - ship.y) < blast * 0.65) {
          state.score += 25;
          state.credits += 12;
          meteors.splice(i, 1);
        }
      }
      ship.pulseCooldown = Math.max(0.35, 1.2 - state.pulseLevel * 0.12);
    }
  }
  keys.add(event.key.toLowerCase());
});

window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

let spawnTimer = 0;
let powerupTimer = 0;
let last = performance.now();

function tick(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  spawnTimer -= dt;
  powerupTimer -= dt;

  if (spawnTimer <= 0) {
    spawnMeteor();
    spawnTimer = Math.max(0.16, 0.85 - state.dimension * 0.05);
  }

  if (powerupTimer <= 0) {
    spawnPowerup(randomBetween(canvas.width * 0.5, canvas.width - 80), randomBetween(50, canvas.height - 50));
    powerupTimer = randomBetween(6, 10);
  }

  const speed = ship.speed * (keys.has('shift') ? 1.25 : 1);
  if (keys.has('arrowup') || keys.has('w')) ship.y -= speed * dt;
  if (keys.has('arrowdown') || keys.has('s')) ship.y += speed * dt;
  if (keys.has('arrowleft') || keys.has('a')) ship.x -= speed * dt;
  if (keys.has('arrowright') || keys.has('d')) ship.x += speed * dt;

  ship.x = Math.max(24, Math.min(canvas.width - 24, ship.x));
  ship.y = Math.max(24, Math.min(canvas.height - 24, ship.y));
  ship.pulseCooldown = Math.max(0, ship.pulseCooldown - dt);
  ship.slowTimer = Math.max(0, ship.slowTimer - dt);
  ship.flashTimer = Math.max(0, ship.flashTimer - dt);

  const speedFactor = ship.slowTimer > 0 ? 0.42 : 1;

  for (let i = meteors.length - 1; i >= 0; i -= 1) {
    const m = meteors[i];
    m.x -= m.speed * speedFactor * dt;
    m.rotation += m.spin * dt;

    const dx = m.x - ship.x;
    const dy = m.y - ship.y;
    const hitDistance = m.radius + ship.radius;
    if (dx * dx + dy * dy <= hitDistance * hitDistance) {
      if (state.shield > 0) state.shield = Math.max(0, state.shield - 18);
      else state.health -= 20;
      ship.flashTimer = 0.2;
      meteors.splice(i, 1);
      continue;
    }

    if (m.x < -60) {
      state.score += 22;
      state.credits += 10;
      if (Math.random() < 0.22) spawnPowerup(40, randomBetween(40, canvas.height - 40));
      meteors.splice(i, 1);
    }
  }

  for (let i = powerups.length - 1; i >= 0; i -= 1) {
    const p = powerups[i];
    p.life -= dt;
    p.x -= 60 * dt;

    const dx = p.x - ship.x;
    const dy = p.y - ship.y;
    if (dx * dx + dy * dy <= (p.radius + ship.radius) ** 2) {
      if (p.type === 'shield') state.shield += 30 + state.shieldLevel * 4;
      if (p.type === 'slow') ship.slowTimer = 3.6;
      if (p.type === 'credits') state.credits += 90;
      state.score += 18;
      powerups.splice(i, 1);
      continue;
    }

    if (p.life <= 0 || p.x < -30) powerups.splice(i, 1);
  }

  state = applyDimensionScaling(state);

  if (state.health <= 0) {
    state.health = 100;
    state.shield = 0;
    state.credits = Math.max(0, state.credits - 120);
    state.score = Math.max(0, Math.floor(state.score * 0.55));
    ship.x = canvas.width * 0.15;
    ship.y = canvas.height * 0.5;
    meteors.length = 0;
    powerups.length = 0;
  }

  drawScene(now);
  updateHud();
  requestAnimationFrame(tick);
}

function drawScene(now) {
  const flash = ship.flashTimer > 0 ? 'rgba(255, 106, 106, 0.2)' : 'rgba(4, 8, 28, 0.45)';
  ctx.fillStyle = flash;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (const star of stars) {
    star.x -= star.s * 0.016 * state.dimension;
    if (star.x < -4) {
      star.x = canvas.width + 4;
      star.y = Math.random() * canvas.height;
    }
    const twinkle = 0.5 + Math.sin((now + star.y * 17) / 260) * 0.35;
    ctx.fillStyle = `rgba(185,213,255,${twinkle})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const meteor of meteors) drawMeteor(meteor);
  for (const powerup of powerups) drawPowerup(powerup);

  drawShip();

  ctx.fillStyle = 'rgba(118, 170, 255, 0.55)';
  ctx.font = '600 17px Segoe UI';
  ctx.fillText(`Dim ${state.dimension}`, canvas.width - 110, 30);
}

updateHud();
requestAnimationFrame(tick);
