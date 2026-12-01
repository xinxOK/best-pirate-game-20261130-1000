// The screenshot scenes behind ?shot=start|play|explore|end. Each one sails
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot, so the frame is what a real game looks like
// and the same seed always gives the same frame.
import { SHOT, STEP } from './config.js';
import { EVENT_OVER, resetWorld, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = 1 / 30;

/** Seconds until the Gull, holding this rudder, runs aground; Infinity if clear. */
function timeToGround(state, rudder, horizon) {
  const player = state.player;
  let heading = player.heading;
  let x = player.x;
  let y = player.y;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    heading += rudder * 1.4 * SAMPLE;
    x += Math.cos(heading) * 120 * SAMPLE;
    y += Math.sin(heading) * 120 * SAMPLE;
    for (const rock of state.rocks) {
      if (Math.hypot(x - rock.x, y - rock.y) < rock.radius + 40) return t;
    }
    for (const isle of state.islets) {
      if (Math.hypot(x - isle.x, y - isle.y) < isle.radius + 40) return t;
    }
  }
  return Infinity;
}

/**
 * Steer like a captain, not a missile. In a fight the Gull circles its prey
 * at broadside range instead of charging headlong into the guns; on a
 * trading run it makes for Port Mercy with the cargo aboard; a reckless
 * captain ignores the rocks entirely. Aim the broadside at the nearest enemy
 * so the cannon arc shows on the water, and fire whenever the guns are
 * ready and a sail is near.
 */
export function autopilot(state, input, horizon, mode = 'fight') {
  const player = state.player;
  let target = null;
  // Even on a trading run, a sail that closes to gun range gets fought:
  // the Gull circles it, sinks it, and sails on.
  const nearestEnemy = state.enemies.reduce((best, enemy) => {
    const d = Math.hypot(enemy.x - player.x, enemy.y - player.y);
    return best === null || d < best.d ? { x: enemy.x, y: enemy.y, d } : best;
  }, null);
  if (mode === 'port' && nearestEnemy !== null && nearestEnemy.d < 420) mode = 'fight';
  if (mode === 'port') {
    const port = state.islets.find((isle) => isle.port);
    if (port) {
      // Stand off the islet by its radius plus room to sell, on our side.
      const bearing = Math.atan2(player.y - port.y, player.x - port.x);
      target = {
        x: port.x + Math.cos(bearing) * (port.radius + 150),
        y: port.y + Math.sin(bearing) * (port.radius + 150),
        d: Math.hypot(player.x - port.x, player.y - port.y),
      };
    }
  }
  if (target === null) {
    let nearest = null;
    for (const enemy of state.enemies) {
      const d = Math.hypot(enemy.x - player.x, enemy.y - player.y);
      if (nearest === null || d < nearest.d) nearest = { x: enemy.x, y: enemy.y, d };
    }
    if (nearest !== null) {
      // Circle at broadside range: aim for a point off the enemy's beam.
      const bearing = Math.atan2(nearest.y - player.y, nearest.x - player.x);
      const off = bearing + Math.PI / 2;
      const want = 380;
      const d = nearest.d;
      const mix = d > want + 60 ? 0 : 1;
      target = {
        x: nearest.x + Math.cos(off) * want * mix + Math.cos(bearing) * (d - want) * (1 - mix),
        y: nearest.y + Math.sin(off) * want * mix + Math.sin(bearing) * (d - want) * (1 - mix),
        d,
      };
    }
  }
  if (target === null) {
    for (const crate of state.crates) {
      if (!crate.active) continue;
      const d = Math.hypot(crate.x - player.x, crate.y - player.y);
      if (target === null || d < target.d) target = { x: crate.x, y: crate.y, d };
    }
  }
  if (target === null) {
    input.rudder = 0;
    input.sail = 1;
    return;
  }
  const wanted = Math.atan2(target.y - player.y, target.x - player.x);
  let diff = wanted - player.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  let rudder = diff > 0.25 ? 1 : diff < -0.25 ? -1 : 0;
  // Rocks first — unless this captain is reckless and ignores them.
  if (mode !== 'reckless' && timeToGround(state, rudder, horizon) < 1.2) {
    if (timeToGround(state, -rudder, horizon) > timeToGround(state, rudder, horizon)) rudder = -rudder;
    else if (timeToGround(state, 0, horizon) > timeToGround(state, rudder, horizon)) rudder = 0;
  }
  input.rudder = rudder;
  input.sail = 1;
  // Aim the guns at the nearest enemy, in screen space: the Gull sits centred.
  const enemy = state.enemies[0];
  if (enemy) {
    input.aimX = 640 + (enemy.x - player.x);
    input.aimY = 360 + (enemy.y - player.y);
  }
  const nearestD = enemy ? Math.hypot(enemy.x - player.x, enemy.y - player.y) : Infinity;
  input.fire = nearestD < 560 && player.cooldown <= 0;
}

/**
 * Set `state` to the named scene and return the screen to draw over it.
 * start: a few seconds at anchor, title over the sea. play: a broadside
 * battle, guns firing, a prize on the horizon. explore: a long reach across
 * the chart toward Port Mercy with cargo aboard. end: a hurried captain
 * who runs aground and goes down with a score worth showing.
 */
export function stageShot(name, state, input) {
  resetWorld(state, state.seed);
  if (name !== 'play' && name !== 'explore' && name !== 'end') {
    for (let i = 0; i < SHOT.startSeconds / STEP; i += 1) {
      stepWorld(state, { ...input, rudder: 0, sail: 1, fire: false }, STEP);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  // The trading run leaves harbour with a hold already half full of cargo.
  if (name === 'explore') {
    state.player.cargo = 6;
    state.gold = 35;
  }
  const seconds = name === 'play' ? SHOT.playSeconds : name === 'explore' ? SHOT.exploreSeconds : SHOT.endLimitSeconds;
  const horizon = name === 'end' ? 0.25 : 0.7;
  const mode = name === 'explore' ? 'port' : name === 'end' ? 'reckless' : 'fight';
  const cap = Math.max(seconds, 60);
  for (let i = 0; i < cap / STEP; i += 1) {
    autopilot(state, input, horizon, mode);
    if (stepWorld(state, input, STEP) & EVENT_OVER) break;
    // Stop the moment the frame is good, so the shot is never an empty sea:
    // a prize taken with an enemy sail in view, or cargo sold at the port
    // with a sail on the horizon.
    if (i > seconds / STEP) break;
    if (i % 60 === 0 && i > 0) {
      const onScreen = state.enemies.some(
        (e) => Math.hypot(e.x - state.player.x, e.y - state.player.y) < 520,
      );
      if (name === 'play' && state.sunk >= 1 && onScreen) break;
      if (name === 'explore' && state.player.cargo === 0 && state.gold >= 100 && onScreen) break;
    }
  }
  const over = state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
}
