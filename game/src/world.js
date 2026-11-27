// The game's rules and state, with no drawing and no browser in it: the turkey runs right,
// the world scrolls left. Jump the fences, hay bales, ovens and ground knives, duck the low
// branches, grab the corn. The farmer creeps closer from the left; stumble and he gains, run
// clean and eat corn and he falls back. Reach the forest (GOAL_DISTANCE) to escape.
// step() advances one fixed step and returns what happened as bit flags. Nothing here
// allocates after createWorld returns.
import { CORN, FARMER, FIELD, GOAL_DISTANCE, LEVEL, LIVES, OBSTACLE, PARTICLE_POOL, PLAYER, POOL_SIZE, PX_PER_M, SPEED } from './config.js';

export const KIND_FENCE = 0;
export const KIND_HAY = 1;
export const KIND_OVEN = 2;
export const KIND_BRANCH = 3;
export const KIND_KNIFE = 4;
export const KIND_CORN = 5;
export const KIND_GOLDEN = 6;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_OVER = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_DODGE = 16;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function obstacleSize(kind, random) {
  switch (kind) {
    case KIND_FENCE: return { width: 34, height: 58 };
    case KIND_HAY: return { width: 64, height: 64 };
    case KIND_OVEN: return { width: 84, height: 72 };
    case KIND_BRANCH: return { width: 70, height: 26 };
    case KIND_KNIFE: return { width: 30, height: 52 };
    default: return { width: 40, height: 50 };
  }
}

export function createWorld(random) {
  const player = {
    x: PLAYER.x, y: FIELD.groundY - PLAYER.height, width: PLAYER.width, height: PLAYER.height,
    vy: 0, onGround: true, ducking: false, invulnerable: 0, runPhase: 0,
  };
  const farmer = { x: PLAYER.x - FARMER.startGap, runPhase: 0 };
  const items = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    items.push({ active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, passed: false });
  }
  const particles = [];
  for (let i = 0; i < PARTICLE_POOL; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 4, color: '#fff', kind: 0 });
  }
  const state = {
    player, farmer, items, particles,
    score: 0, corn: 0, lives: LIVES, level: 1, distance: 0, elapsed: 0,
    speed: SPEED.start, obstacleTimer: 1.2, cornTimer: 0.8, leafTimer: 0.3,
    gap: FARMER.startGap, sinceHit: 99, escaped: false, over: false, scroll: 0,
  };

  function reset() {
    player.x = PLAYER.x;
    player.y = FIELD.groundY - PLAYER.height;
    player.vy = 0; player.onGround = true; player.ducking = false; player.invulnerable = 0; player.runPhase = 0;
    farmer.x = PLAYER.x - FARMER.startGap; farmer.runPhase = 0;
    for (const item of items) item.active = false;
    for (const p of particles) p.active = false;
    state.score = 0; state.corn = 0; state.lives = LIVES; state.level = 1;
    state.distance = 0; state.elapsed = 0; state.speed = SPEED.start;
    state.obstacleTimer = 1.2; state.cornTimer = 0.8; state.leafTimer = 0.3;
    state.gap = FARMER.startGap; state.sinceHit = 99; state.escaped = false; state.over = false; state.scroll = 0;
  }

  function freeItem() {
    for (let i = 0; i < items.length; i += 1) if (!items[i].active) return items[i];
    return null;
  }

  function freeParticle() {
    for (let i = 0; i < particles.length; i += 1) if (!particles[i].active) return particles[i];
    return null;
  }

  function burst(x, y, color, count, kind) {
    for (let i = 0; i < count; i += 1) {
      const p = freeParticle();
      if (!p) return;
      p.active = true; p.x = x; p.y = y;
      p.vx = (random() - 0.5) * 260; p.vy = -random() * 260 - 40;
      p.life = p.maxLife = 0.5 + random() * 0.5;
      p.size = 3 + random() * 5; p.color = color; p.kind = kind;
    }
  }

  function spawnObstacle() {
    const item = freeItem();
    if (!item) return;
    // Weight by level: knives and branches appear as the game speeds up.
    const roll = random();
    let kind = KIND_FENCE;
    if (state.level >= 4 && roll < 0.16) kind = KIND_KNIFE;
    else if (state.level >= 3 && roll < 0.32) kind = KIND_BRANCH;
    else if (state.level >= 2 && roll < 0.52) kind = KIND_OVEN;
    else if (roll < 0.72) kind = KIND_HAY;
    const size = obstacleSize(kind, random);
    item.active = true; item.kind = kind;
    item.width = size.width; item.height = size.height;
    item.x = FIELD.width + 40 + random() * 60;
    item.y = kind === KIND_BRANCH ? FIELD.groundY - 60 : FIELD.groundY - size.height;
    item.passed = false;
  }

  function spawnCorn() {
    const item = freeItem();
    if (!item) return;
    const golden = random() < CORN.goldenChance;
    item.active = true; item.kind = golden ? KIND_GOLDEN : KIND_CORN;
    item.width = CORN.size; item.height = CORN.size;
    item.x = FIELD.width + 40;
    // Corn floats at jump height or on the ground, in small arcs.
    item.y = random() < 0.5 ? FIELD.groundY - 150 - random() * 60 : FIELD.groundY - CORN.size - 6;
    item.passed = false;
  }

  function spawnLeaf() {
    const p = freeParticle();
    if (!p) return;
    p.active = true;
    p.x = FIELD.width + 10; p.y = random() * 320;
    p.vx = -(60 + random() * 80); p.vy = 30 + random() * 50;
    p.life = p.maxLife = 4; p.size = 5 + random() * 5;
    p.color = random() < 0.5 ? '#e8702a' : '#f2c94c'; p.kind = 2;
  }

  /**
   * One fixed step. `jump` is an edge-triggered jump press, `duck` is held. With `harmless`
   * set (the title screen's backdrop) the world scrolls but nothing touches the player and
   * nothing scores. Returns EVENT_* bit flags.
   */
  function step(dt, jump, duck, harmless) {
    let events = 0;
    if (state.over || state.escaped) return events;
    state.elapsed += dt;
    state.level = Math.min(LEVEL.max, 1 + Math.floor(state.elapsed / LEVEL.seconds));
    state.speed = Math.min(SPEED.max, SPEED.start + SPEED.ramp * state.elapsed);
    const scroll = state.speed * dt;
    state.scroll += scroll;
    const metres = scroll / PX_PER_M;
    if (!harmless) {
      state.distance += metres;
      state.score += metres;
    }

    // Player vertical motion.
    if (jump && player.onGround && !harmless) {
      player.vy = PLAYER.jumpVel;
      player.onGround = false;
    }
    player.ducking = duck && player.onGround;
    player.height = player.ducking ? PLAYER.duckHeight : PLAYER.height;
    if (!player.onGround) {
      player.vy += PLAYER.gravity * dt;
      player.y += player.vy * dt;
      if (player.y >= FIELD.groundY - player.height) {
        player.y = FIELD.groundY - player.height;
        player.vy = 0; player.onGround = true;
      }
    } else {
      player.y = FIELD.groundY - player.height;
    }
    player.runPhase += dt * (player.onGround ? state.speed / 28 : 0);
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);
    state.sinceHit += dt;

    // Farmer: creeps closer, falls back while the turkey runs clean or eats corn.
    if (!harmless) {
      state.gap -= FARMER.creep * dt;
      if (state.sinceHit > 3) state.gap += FARMER.fallback * dt;
      state.gap = Math.min(FARMER.startGap, Math.max(FARMER.catchGap, state.gap));
      farmer.x = player.x - state.gap;
      farmer.runPhase += dt * state.speed / 30;
      if (state.gap <= FARMER.catchGap) {
        state.over = true;
        events |= EVENT_OVER;
        return events;
      }
    } else {
      farmer.x = player.x - FARMER.startGap;
    }

    // Spawn.
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      spawnObstacle();
      state.obstacleTimer = OBSTACLE.interval + random() * OBSTACLE.intervalJitter;
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCorn();
      state.cornTimer = CORN.interval + random() * CORN.intervalJitter;
    }
    state.leafTimer -= dt;
    if (state.leafTimer <= 0) {
      spawnLeaf();
      state.leafTimer = 0.4 + random() * 0.5;
    }
    // Dust puffs behind the running turkey.
    if (player.onGround && !harmless && random() < 0.25) {
      const p = freeParticle();
      if (p) {
        p.active = true; p.x = player.x + 8; p.y = FIELD.groundY - 4;
        p.vx = -60 - random() * 40; p.vy = -20 - random() * 30;
        p.life = p.maxLife = 0.4; p.size = 4 + random() * 4; p.color = '#c9a06a'; p.kind = 1;
      }
    }

    // Move items and particles.
    for (const item of items) {
      if (!item.active) continue;
      item.x -= scroll;
      if (item.x + item.width < -20) { item.active = false; continue; }
      if (!item.passed && item.x + item.width < player.x) {
        item.passed = true;
        if (!harmless && (item.kind === KIND_FENCE || item.kind === KIND_HAY || item.kind === KIND_OVEN || item.kind === KIND_KNIFE || item.kind === KIND_BRANCH)) {
          state.score += 2;
          events |= EVENT_DODGE;
        }
      }
      if (harmless) continue;
      const box = { x: player.x + 6, y: player.y + 4, width: player.width - 12, height: player.height - 4 };
      if (!overlaps(item, box)) continue;
      if (item.kind === KIND_CORN || item.kind === KIND_GOLDEN) {
        item.active = false;
        const pts = item.kind === KIND_GOLDEN ? CORN.goldenPoints : CORN.points;
        state.score += pts; state.corn += 1;
        state.gap = Math.min(FARMER.startGap, state.gap + FARMER.cornPush);
        burst(item.x + item.width / 2, item.y + item.height / 2, '#f2c94c', 5, 0);
        events |= EVENT_CORN;
      } else if (player.invulnerable === 0) {
        item.active = false;
        state.lives -= 1;
        state.sinceHit = 0;
        state.gap = Math.max(FARMER.catchGap, state.gap - FARMER.stumble);
        player.invulnerable = PLAYER.invulnerable;
        burst(player.x + player.width / 2, player.y + 10, '#e8d8c0', 10, 0);
        events |= EVENT_HIT;
        if (state.lives === 0) {
          state.over = true;
          events |= EVENT_OVER;
          return events;
        }
      }
    }
    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt - scroll * 0.4;
      p.y += p.vy * dt;
      if (p.kind === 0) p.vy += 500 * dt;
      if (p.kind === 2) p.x += Math.sin(state.elapsed * 3 + p.y * 0.05) * 20 * dt;
    }

    // Escape: reach the forest.
    if (!harmless && state.distance >= GOAL_DISTANCE) {
      state.escaped = true;
      events |= EVENT_ESCAPED;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
