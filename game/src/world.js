// The world: the Gull, the wind, the sea worth exploring. One step forward
// is pure: step(state, input, dt) mutates nothing outside the state it is given,
// so the screenshot autopilot can sail the real rules forward.
import { ENEMY, PALETTE, PICKUP, PLAYER, PORT, SCORE, WIND, WORLD } from './config.js';
import { makeRandom, pick, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_OVER = 1;
export const EVENT_SINK = 2;
export const EVENT_PICKUP = 4;
export const EVENT_SOLD = 8;

const TAU = Math.PI * 2;

function angleDiff(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

/** How much of the wind a heading catches: running free is fast, in irons is not. */
export function sailFactor(heading, windDir) {
  const off = Math.abs(angleDiff(heading, windDir));
  if (off > Math.PI * 0.94) return 1.0; // running before the wind
  if (off > Math.PI * 0.55) return 0.82; // broad reach
  if (off > Math.PI * 0.28) return 0.6; // beam reach
  if (off > Math.PI * 0.12) return 0.42; // close hauled
  return 0.16; // in irons: the sails shiver and the Gull barely creeps
}

function makeIslets(random) {
  const islets = [];
  const names = ['Gull Rock', 'Tortuga Minor', 'Salt Cay', 'Widow’s Rest', 'Port Mercy'];
  for (let i = 0; i < WORLD.islets; i += 1) {
    const x = range(random, 700, WORLD.size - 700);
    const y = range(random, 700, WORLD.size - 700);
    if (Math.hypot(x - WORLD.size / 2, y - WORLD.size / 2) < 500) {
      i -= 1;
      continue;
    }
    islets.push({ x, y, radius: range(random, 90, 150), name: names[i % names.length], port: i === 4 });
  }
  return islets;
}

function makeRocks(random, islets) {
  const rocks = [];
  for (let i = 0; i < WORLD.rocks; i += 1) {
    const x = range(random, 300, WORLD.size - 300);
    const y = range(random, 300, WORLD.size - 300);
    if (islets.some((isle) => Math.hypot(x - isle.x, y - isle.y) < isle.radius + 120)) continue;
    if (Math.hypot(x - WORLD.size / 2, y - WORLD.size / 2) < 420) continue;
    rocks.push({ x, y, radius: range(random, 16, 34) });
  }
  return rocks;
}

function makeCrates(random, islets) {
  const crates = [];
  for (let i = 0; i < WORLD.crates; i += 1) {
    const x = range(random, 400, WORLD.size - 400);
    const y = range(random, 400, WORLD.size - 400);
    if (islets.some((isle) => Math.hypot(x - isle.x, y - isle.y) < isle.radius + 60)) continue;
    crates.push({ x, y, active: true, bob: random() * TAU });
  }
  return crates;
}

export function createWorld(seed) {
  const random = makeRandom(seed);
  const islets = makeIslets(random);
  const state = {
    seed,
    rng: random,
    time: 0,
    shake: 0,
    score: 0,
    gold: 0,
    sunk: 0,
    over: false,
    message: '',
    messageTime: 0,
    windDir: range(random, 0, TAU),
    windStrength: WIND.baseStrength,
    windGust: 0,
    player: {
      x: WORLD.size / 2,
      y: WORLD.size / 2,
      heading: -Math.PI / 2,
      speed: 0,
      hull: PLAYER.maxHull,
      crew: PLAYER.crewStart,
      cargo: PLAYER.cargoStart,
      cooldown: 0,
      sailTrim: 1,
      hitFlash: 0,
    },
    enemies: [],
    balls: [],
    splashes: [],
    crates: makeCrates(random, islets),
    islets,
    rocks: makeRocks(random, islets),
    spawnTimer: 4,
    elapsed: 0,
  };
  return state;
}

export function resetWorld(state, seed) {
  const fresh = createWorld(seed === undefined ? state.seed : seed);
  Object.keys(fresh).forEach((key) => {
    state[key] = fresh[key];
  });
}

function steerEnemy(state, enemy, dt) {
  const player = state.player;
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const dist = Math.hypot(dx, dy) || 1;
  const toPlayer = Math.atan2(dy, dx);
  // Hold a broadside off the Gull, circling at cannon range, instead of ramming.
  const wanted = dist > ENEMY.keepDistance + 60 ? toPlayer : toPlayer + Math.PI / 2.4;
  const turn = Math.max(-1, Math.min(1, angleDiff(wanted, enemy.heading) / 0.6));
  enemy.heading += turn * enemy.turnRate * dt;
  const factor = sailFactor(enemy.heading, state.windDir);
  const target = enemy.speed * (0.35 + 0.65 * factor);
  enemy.speedNow += (target - enemy.speedNow) * Math.min(1, dt * 1.2);
  enemy.x += Math.cos(enemy.heading) * enemy.speedNow * dt;
  enemy.y += Math.sin(enemy.heading) * enemy.speedNow * dt;
  enemy.x = Math.max(60, Math.min(WORLD.size - 60, enemy.x));
  enemy.y = Math.max(60, Math.min(WORLD.size - 60, enemy.y));
  enemy.cooldown -= dt;
  if (dist < 560 && enemy.cooldown <= 0) {
    enemy.cooldown = enemy.kind === 'brig' ? ENEMY.brig.cooldown : ENEMY.sloop.cooldown;
    // A rolling sea makes gunners miss: the aim wanders, and a captain at
    // full sail is hardest to hit — speed is its own armour.
    const speedCover = (state.player.speed / PLAYER.maxSpeed) * 0.25;
    const aim = Math.atan2(dy, dx) + (state.rng() - 0.5) * (0.34 + speedCover);
    const count = enemy.kind === 'brig' ? 3 : 2;
    for (let i = 0; i < count; i += 1) {
      const spread = (i - (count - 1) / 2) * 0.11;
      state.balls.push({
        x: enemy.x + Math.cos(aim) * 30,
        y: enemy.y + Math.sin(aim) * 30,
        vx: Math.cos(aim + spread) * 430,
        vy: Math.sin(aim + spread) * 430,
        fromEnemy: true,
        damage: enemy.kind === 'brig' ? ENEMY.brig.damage : ENEMY.sloop.damage,
        life: 2.2,
      });
    }
  }
}

function fireBroadside(state, input) {
  const player = state.player;
  if (player.cooldown > 0) return;
  const crewFactor = 1 - Math.min(0.45, (player.crew - PLAYER.crewStart) * 0.05);
  player.cooldown = PLAYER.cannonCooldown * crewFactor;
  // Aim from the mouse: the balls leave the side of the ship facing the aim.
  const aimDx = input.aimX - 640;
  const aimDy = input.aimY - 360;
  const aim = Math.atan2(aimDy, aimDx);
  const side = Math.sign(Math.cos(angleDiff(aim, player.heading + Math.PI / 2))) || 1;
  const broadside = player.heading + (side * Math.PI) / 2;
  for (let i = 0; i < PLAYER.volley; i += 1) {
    const spread = (i - (PLAYER.volley - 1) / 2) * 0.1;
    const dir = broadside + spread;
    state.balls.push({
      x: player.x + Math.cos(dir) * 26,
      y: player.y + Math.sin(dir) * 26,
      vx: Math.cos(dir) * PLAYER.ballSpeed + Math.cos(player.heading) * player.speed * 0.4,
      vy: Math.sin(dir) * PLAYER.ballSpeed + Math.sin(player.heading) * player.speed * 0.4,
      fromEnemy: false,
      damage: PLAYER.ballDamage,
      life: 2.2,
    });
  }
  state.shake = 0.22;
}

function damageEnemy(state, enemy, damage) {
  enemy.hull -= damage;
  enemy.hitFlash = 0.18;
  if (enemy.hull > 0) return EVENT_NONE;
  state.sunk += 1;
  const bonus = 1 + state.player.cargo * PLAYER.cargoGoldBonus;
  const gold = Math.round(enemy.gold * bonus);
  state.gold += gold;
  state.score += SCORE.perSink + gold * SCORE.perGold;
  state.message = `Prize taken! +${gold} gold`;
  state.messageTime = 2.2;
  // The prize spills cargo into the sea.
  for (let i = 0; i < 2; i += 1) {
    state.crates.push({ x: enemy.x + (state.rng() - 0.5) * 90, y: enemy.y + (state.rng() - 0.5) * 90, active: true, bob: state.rng() * TAU });
  }
  return EVENT_SINK;
}

function stepBalls(state, dt) {
  let events = EVENT_NONE;
  const player = state.player;
  for (const ball of state.balls) {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.life -= dt;
    if (ball.life <= 0) {
      state.splashes.push({ x: ball.x, y: ball.y, t: 0 });
      continue;
    }
    if (ball.fromEnemy) {
      if (Math.hypot(ball.x - player.x, ball.y - player.y) < 30) {
        player.hull -= ball.damage;
        player.hitFlash = 0.25;
        state.splashes.push({ x: ball.x, y: ball.y, t: 0 });
        ball.life = 0;
        if (player.hull <= 0) {
          player.hull = 0;
          state.over = true;
          events |= EVENT_OVER;
        }
      }
      continue;
    }
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const enemy = state.enemies[i];
      if (Math.hypot(ball.x - enemy.x, ball.y - enemy.y) < enemy.radius) {
        ball.life = 0;
        if (damageEnemy(state, enemy, ball.damage) & EVENT_SINK) {
          state.enemies.splice(i, 1);
          events |= EVENT_SINK;
        }
        break;
      }
    }
  }
  state.balls = state.balls.filter((ball) => ball.life > 0);
  return events;
}

/** One fixed step of the real rules. Returns a bitmask of events. */
export function stepWorld(state, input, dt) {
  if (state.over) return EVENT_OVER;
  let events = EVENT_NONE;
  state.time += dt;
  state.elapsed += dt;

  // The wind veers and gusts; a captain watches it, not the clock.
  state.windDir += WIND.veerPerSecond * dt * (state.windGust > 0 ? 1 : -1);
  state.windGust += (state.rng() - 0.5) * WIND.gustPerSecond * dt * 8;
  state.windGust = Math.max(-0.3, Math.min(0.3, state.windGust));
  state.windStrength = Math.max(WIND.minStrength, Math.min(WIND.maxStrength, WIND.baseStrength + state.windGust));
  if (state.rng() < dt * 0.05) state.windGust = -state.windGust;

  const player = state.player;
  player.sailTrim = input.sail === -1 ? 0.45 : input.sail === 1 ? 1 : player.sailTrim;
  player.heading += input.rudder * PLAYER.turnRate * (0.55 + 0.45 * (player.crew / PLAYER.crewMax)) * dt;
  const factor = sailFactor(player.heading, state.windDir) * player.sailTrim;
  const slowdown = 1 - player.cargo * PLAYER.cargoSlowdown;
  const target = PLAYER.maxSpeed * factor * Math.max(0.4, slowdown);
  player.speed += (target - player.speed) * Math.min(1, dt * PLAYER.drag * 2);
  player.x += Math.cos(player.heading) * player.speed * dt;
  player.y += Math.sin(player.heading) * player.speed * dt;
  player.x = Math.max(60, Math.min(WORLD.size - 60, player.x));
  player.y = Math.max(60, Math.min(WORLD.size - 60, player.y));
  player.cooldown = Math.max(0, player.cooldown - dt);
  player.hitFlash = Math.max(0, player.hitFlash - dt);
  if (state.shake > 0) state.shake -= dt;
  if (state.messageTime > 0) state.messageTime -= dt;

  // Rocks and islets bite: a grounding costs hull and kills speed.
  for (const rock of state.rocks) {
    if (Math.hypot(player.x - rock.x, player.y - rock.y) < rock.radius + 24) {
      player.hull -= 25 * dt;
      player.speed *= 0.94;
      player.hitFlash = 0.2;
      const push = Math.atan2(player.y - rock.y, player.x - rock.x);
      player.x += Math.cos(push) * 30 * dt;
      player.y += Math.sin(push) * 30 * dt;
      if (player.hull <= 0) {
        player.hull = 0;
        state.over = true;
        return EVENT_OVER;
      }
    }
  }
  for (const isle of state.islets) {
    if (Math.hypot(player.x - isle.x, player.y - isle.y) < isle.radius + 18) {
      const push = Math.atan2(player.y - isle.y, player.x - isle.x);
      player.x += Math.cos(push) * 60 * dt;
      player.y += Math.sin(push) * 60 * dt;
      player.speed *= 0.97;
    }
  }

  // Floating cargo: sail over a crate to haul it aboard.
  for (const crate of state.crates) {
    if (!crate.active) continue;
    crate.bob += dt;
    if (Math.hypot(player.x - crate.x, player.y - crate.y) < 44) {
      crate.active = false;
      if (player.cargo < PLAYER.cargoMax) {
        player.cargo += 1;
        state.message = 'Cargo hauled aboard (+1)';
      } else {
        state.gold += PICKUP.crateGold;
        state.message = `Hold full — sold afloat +${PICKUP.crateGold} gold`;
      }
      state.messageTime = 2;
      events |= EVENT_PICKUP;
    }
  }

  // The friendly port buys cargo: sail into Port Mercy's circle to sell.
  const port = state.islets.find((isle) => isle.port);
  if (port && player.cargo > 0 && Math.hypot(player.x - port.x, player.y - port.y) < port.radius + PORT.radius) {
    const gold = player.cargo * PORT.sellPrice;
    state.gold += gold;
    state.score += gold * SCORE.perGold;
    state.message = `Sold ${player.cargo} cargo at Port Mercy +${gold} gold`;
    state.messageTime = 2.4;
    player.cargo = 0;
    events |= EVENT_SOLD;
  }

  if (input.fire) {
    fireBroadside(state, input);
    input.fire = false;
  }

  // Enemy sails on the horizon, closing in.
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0 && state.enemies.length < ENEMY.maxAlive) {
    state.spawnTimer = ENEMY.spawnInterval;
    const angle = state.rng() * TAU;
    const kind = state.rng() < 0.68 ? 'sloop' : 'brig';
    const spec = ENEMY[kind];
    state.enemies.push({
      kind,
      x: player.x + Math.cos(angle) * ENEMY.spawnDistance,
      y: player.y + Math.sin(angle) * ENEMY.spawnDistance,
      heading: Math.atan2(player.y - (player.y + Math.sin(angle) * ENEMY.spawnDistance), player.x - (player.x + Math.cos(angle) * ENEMY.spawnDistance)),
      hull: spec.hull,
      gold: spec.gold,
      speed: spec.speed,
      turnRate: spec.turnRate,
      speedNow: 0,
      radius: spec.radius,
      cooldown: 2 + state.rng() * 2,
      hitFlash: 0,
    });
  }
  for (const enemy of state.enemies) {
    steerEnemy(state, enemy, dt);
    enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
  }

  events |= stepBalls(state, dt);
  for (const splash of state.splashes) splash.t += dt;
  state.splashes = state.splashes.filter((splash) => splash.t < 0.7);

  state.score += (SCORE.perMinute / 60) * dt;
  return events;
}

/** Hire crew, repair, or do nothing: the panel's three buttons, as keys 1/2/3. */
export function panelAction(state, code) {
  const player = state.player;
  if (code === 'Digit1') {
    if (player.crew >= PLAYER.crewMax) return 'Crew is full';
    if (state.gold < PLAYER.hireCost) return `Need ${PLAYER.hireCost} gold to hire`;
    state.gold -= PLAYER.hireCost;
    player.crew += 1;
    return 'Crew hired — guns reload faster';
  }
  if (code === 'Digit2') {
    if (player.hull >= PLAYER.maxHull) return 'Hull is sound';
    if (state.gold < PLAYER.repairCost) return `Need ${PLAYER.repairCost} gold to repair`;
    state.gold -= PLAYER.repairCost;
    player.hull = Math.min(PLAYER.maxHull, player.hull + PLAYER.repairAmount);
    return 'Carpenters at work — hull patched';
  }
  if (code === 'Digit3') {
    return 'Cargo sells itself at Port Mercy — sail there';
  }
  return '';
}

export { PALETTE };
