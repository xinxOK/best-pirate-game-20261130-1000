// Every pixel the game draws: the charted sea, the ships, the cannon arc,
// the crew-and-cargo panel, and the title and game-over screens.
// Canvas 2D only, no images, no network: the sea is drawn, not loaded.
import { ENEMY, PALETTE, PLAYER, PORT, VIEW, WORLD } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const TAU = Math.PI * 2;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/** A ship, drawn from above at a slight angle: hull, deck, masts and sails. */
function drawShip(ctx, x, y, heading, opts) {
  const len = opts.length;
  const beam = opts.beam;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  // Wake: two short foam trails fading behind the stern, and bow spray.
  if (opts.wake > 0.05) {
    ctx.strokeStyle = 'rgba(207, 232, 226, 0.4)';
    ctx.lineWidth = 2;
    const trail = 16 + opts.wake * 22;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-len * 0.45, side * beam * 0.4);
      ctx.lineTo(-len * 0.45 - trail, side * beam * 0.75);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(207, 232, 226, 0.5)';
    ctx.beginPath();
    ctx.arc(len * 0.55, 0, 3 + opts.wake * 3, 0, TAU);
    ctx.fill();
  }
  // Hull: a pointed bow, a square stern, plank lines.
  ctx.fillStyle = opts.flash > 0 ? '#e8e0c8' : PALETTE.hull;
  ctx.strokeStyle = PALETTE.hullDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(len * 0.55, 0);
  ctx.quadraticCurveTo(len * 0.3, beam * 0.62, -len * 0.42, beam * 0.5);
  ctx.lineTo(-len * 0.48, beam * 0.34);
  ctx.lineTo(-len * 0.48, -beam * 0.34);
  ctx.lineTo(-len * 0.42, -beam * 0.5);
  ctx.quadraticCurveTo(len * 0.3, -beam * 0.62, len * 0.55, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(32, 36, 43, 0.5)';
  ctx.lineWidth = 1;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-len * 0.4, i * beam * 0.22);
    ctx.lineTo(len * 0.42, i * beam * 0.22);
    ctx.stroke();
  }
  // Deck furniture: sterncastle, capstan, bowsprit.
  ctx.fillStyle = PALETTE.hullDark;
  ctx.fillRect(-len * 0.48, -beam * 0.3, len * 0.14, beam * 0.6);
  ctx.beginPath();
  ctx.arc(0, 0, beam * 0.16, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hullDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.lineTo(len * 0.68, 0);
  ctx.stroke();
  // Sails: two masts, bellied canvas, the Gull's black, the enemy's red.
  const masts = opts.masts;
  for (let m = 0; m < masts; m += 1) {
    const mx = len * 0.22 - m * len * 0.34;
    ctx.strokeStyle = '#2a2118';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(mx, -beam * 0.05);
    ctx.lineTo(mx, beam * 0.05);
    ctx.stroke();
    const sailW = beam * (m === 0 ? 1.05 : 0.9);
    const belly = 6 + opts.sailFull * 7;
    ctx.fillStyle = opts.sail;
    ctx.strokeStyle = 'rgba(32, 36, 43, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(mx - len * 0.13, -sailW / 2);
    ctx.quadraticCurveTo(mx, -sailW / 2 - belly, mx + len * 0.13, -sailW / 2);
    ctx.lineTo(mx + len * 0.13, sailW / 2);
    ctx.quadraticCurveTo(mx, sailW / 2 + belly, mx - len * 0.13, sailW / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // A pale edge, so even black canvas reads against the dark sea.
    ctx.strokeStyle = 'rgba(232, 217, 176, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(32, 36, 43, 0.35)';
    ctx.beginPath();
    ctx.moveTo(mx, -sailW / 2);
    ctx.lineTo(mx, sailW / 2);
    ctx.stroke();
  }
  // The Gull flies a black pennant with a gold gull; enemies fly red.
  ctx.fillStyle = opts.flag;
  ctx.beginPath();
  ctx.moveTo(-len * 0.48, -beam * 0.1);
  ctx.lineTo(-len * 0.62, 0);
  ctx.lineTo(-len * 0.48, beam * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawIslet(ctx, isle, time) {
  ctx.save();
  ctx.translate(isle.x, isle.y);
  // Sand ring, then green heart, then palms.
  ctx.fillStyle = '#d9c493';
  ctx.beginPath();
  ctx.ellipse(0, 0, isle.radius, isle.radius * 0.78, 0.3, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#5d7a4a';
  ctx.beginPath();
  ctx.ellipse(0, 0, isle.radius * 0.72, isle.radius * 0.55, 0.3, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(32, 36, 43, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, isle.radius, isle.radius * 0.78, 0.3, 0, TAU);
  ctx.stroke();
  // Palms: a dot of trunk and a star of fronds.
  const palms = 3;
  for (let i = 0; i < palms; i += 1) {
    const px = Math.cos(i * 2.1 + 0.6) * isle.radius * 0.4;
    const py = Math.sin(i * 2.1 + 0.6) * isle.radius * 0.3;
    ctx.strokeStyle = '#3c5a34';
    ctx.lineWidth = 2;
    for (let f = 0; f < 5; f += 1) {
      const a = (f / 5) * TAU + time * 0.1 + i;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(a) * 12, py + Math.sin(a) * 12);
      ctx.stroke();
    }
  }
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '600 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(isle.name, 0, -isle.radius - 8);
  if (isle.port) {
    // Port Mercy: a little dock and a blue flag, and its selling circle.
    ctx.strokeStyle = 'rgba(232, 217, 176, 0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, isle.radius + PORT.radius, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#2e5f8a';
    ctx.fillRect(-4, -isle.radius - 34, 22, 15);
    ctx.fillStyle = PALETTE.parchment;
    ctx.font = '600 11px Georgia, serif';
    ctx.fillText('PORT MERCY — sell cargo', 0, isle.radius + 26);
  }
  ctx.restore();
}

function drawRock(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.fillStyle = '#4a4f57';
  ctx.strokeStyle = '#2c3038';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * TAU;
    const r = rock.radius * (0.75 + ((i * 37) % 10) / 28);
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(207, 232, 226, 0.7)';
  ctx.beginPath();
  ctx.arc(-rock.radius * 0.3, rock.radius * 0.2, 3, 0, TAU);
  ctx.arc(rock.radius * 0.35, -rock.radius * 0.25, 2, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** The cannon arc: a dotted prediction of the broadside, drawn on the water. */
function drawCannonArc(ctx, state, input) {
  const player = state.player;
  const aimDx = input.aimX - VIEW.width / 2;
  const aimDy = input.aimY - VIEW.height / 2;
  if (Math.hypot(aimDx, aimDy) < 30) return;
  const aim = Math.atan2(aimDy, aimDx);
  const side = Math.sign(Math.cos(aim - (player.heading + Math.PI / 2))) || 1;
  const dir = player.heading + (side * Math.PI) / 2;
  const range = PLAYER.cannonRange;
  const sx = player.x + Math.cos(dir) * 26;
  const sy = player.y + Math.sin(dir) * 26;
  ctx.save();
  ctx.strokeStyle = 'rgba(232, 185, 59, 0.9)';
  ctx.fillStyle = 'rgba(232, 185, 59, 0.9)';
  ctx.lineWidth = 2;
  ctx.setLineDash([2, 10]);
  ctx.lineCap = 'round';
  // Dotted arc: the balls fly straight, then drop; the dots mark the fall.
  for (let d = 0; d <= range; d += 18) {
    const drop = (d / range) * (d / range) * 46;
    const px = sx + Math.cos(dir) * d - Math.sin(dir) * drop * 0.12;
    const py = sy + Math.sin(dir) * d + Math.cos(dir) * drop * 0.12;
    ctx.beginPath();
    ctx.arc(px, py, d % 54 < 18 ? 3 : 2, 0, TAU);
    ctx.fill();
  }
  ctx.setLineDash([]);
  // Range ring and reticle at the end of the arc.
  ctx.strokeStyle = 'rgba(232, 185, 59, 0.35)';
  ctx.beginPath();
  ctx.arc(player.x, player.y, range, 0, TAU);
  ctx.stroke();
  const tx = sx + Math.cos(dir) * range;
  const ty = sy + Math.sin(dir) * range;
  ctx.strokeStyle = 'rgba(232, 185, 59, 0.95)';
  ctx.beginPath();
  ctx.arc(tx, ty, 12, 0, TAU);
  ctx.moveTo(tx - 18, ty);
  ctx.lineTo(tx + 18, ty);
  ctx.moveTo(tx, ty - 18);
  ctx.lineTo(tx, ty + 18);
  ctx.stroke();
  ctx.restore();
}

function drawPanel(ctx, state) {
  const player = state.player;
  const x = 16;
  const y = 64;
  const w = 218;
  const h = 196;
  ctx.save();
  ctx.fillStyle = 'rgba(232, 217, 176, 0.94)';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText('SHIP’S BOOK · BLACK GULL', x + 12, y + 22);
  ctx.strokeStyle = 'rgba(32, 36, 43, 0.4)';
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 30);
  ctx.lineTo(x + w - 12, y + 30);
  ctx.stroke();
  ctx.font = '14px Georgia, serif';
  // Crew row: little sailor dots, hired crew filled.
  ctx.fillText('Crew', x + 12, y + 54);
  for (let i = 0; i < PLAYER.crewMax; i += 1) {
    ctx.beginPath();
    ctx.arc(x + 62 + i * 11, y + 50, 4, 0, TAU);
    ctx.fillStyle = i < player.crew ? '#2e5f8a' : 'rgba(32, 36, 43, 0.2)';
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(`${player.crew}/${PLAYER.crewMax}  [1] hire ${PLAYER.hireCost}g`, x + 12, y + 74);
  // Cargo row: little crates, loaded ones gold.
  ctx.fillText('Cargo', x + 12, y + 98);
  for (let i = 0; i < PLAYER.cargoMax; i += 1) {
    ctx.fillStyle = i < player.cargo ? PALETTE.gold : 'rgba(32, 36, 43, 0.15)';
    ctx.fillRect(x + 62 + i * 11, y + 88, 8, 8);
    ctx.strokeStyle = 'rgba(32, 36, 43, 0.5)';
    ctx.strokeRect(x + 62 + i * 11, y + 88, 8, 8);
  }
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(`${player.cargo}/${PLAYER.cargoMax}  sell at Port Mercy`, x + 12, y + 118);
  // Cannon reload bar.
  ctx.fillText('Guns', x + 12, y + 142);
  const ready = 1 - player.cooldown / (PLAYER.cannonCooldown * 1);
  ctx.fillStyle = 'rgba(32, 36, 43, 0.2)';
  ctx.fillRect(x + 62, y + 132, 130, 10);
  ctx.fillStyle = player.cooldown <= 0 ? PALETTE.gold : '#8a6d2f';
  ctx.fillRect(x + 62, y + 132, 130 * clamp(ready, 0, 1), 10);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(player.cooldown <= 0 ? 'READY — click to fire' : 'loading…', x + 12, y + 162);
  ctx.fillText(`[2] repair ${PLAYER.repairCost}g  ·  sail: ${player.sailTrim < 1 ? 'shortened' : 'full'}`, x + 12, y + 184);
  ctx.restore();
}

function drawTopBar(ctx, state) {
  const player = state.player;
  ctx.save();
  ctx.fillStyle = 'rgba(20, 24, 30, 0.82)';
  ctx.fillRect(0, 0, VIEW.width, 48);
  ctx.fillStyle = PALETTE.parchment;
  ctx.textAlign = 'left';
  ctx.font = '700 17px Georgia, serif';
  ctx.fillText('⚓ TIDE OF THE BLACK GULL', 16, 30);
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`Gold ${Math.floor(state.gold)}`, 330, 30);
  ctx.fillText(`Score ${Math.floor(state.score)}`, 450, 30);
  ctx.fillText(`Prizes ${state.sunk}`, 580, 30);
  // Hull bar.
  ctx.fillText('Hull', 700, 30);
  ctx.fillStyle = 'rgba(232, 217, 176, 0.25)';
  ctx.fillRect(748, 18, 150, 14);
  ctx.fillStyle = player.hull > 35 ? PALETTE.good : PALETTE.danger;
  ctx.fillRect(748, 18, 150 * clamp(player.hull / PLAYER.maxHull, 0, 1), 14);
  ctx.strokeStyle = PALETTE.parchment;
  ctx.strokeRect(748, 18, 150, 14);
  ctx.fillStyle = PALETTE.parchment;
  ctx.fillText(`${Math.ceil(player.hull)}`, 906, 30);
  // Wind: an arrow that turns with the weather, and its strength.
  const wx = 1080;
  const wy = 24;
  ctx.strokeStyle = PALETTE.parchment;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(wx, wy, 15, 0, TAU);
  ctx.stroke();
  const windAngle = state.windDir;
  ctx.beginPath();
  ctx.moveTo(wx - Math.cos(windAngle) * 10, wy - Math.sin(windAngle) * 10);
  ctx.lineTo(wx + Math.cos(windAngle) * 12, wy + Math.sin(windAngle) * 12);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(wx + Math.cos(windAngle) * 12, wy + Math.sin(windAngle) * 12);
  ctx.lineTo(wx + Math.cos(windAngle + 2.5) * 7, wy + Math.sin(windAngle + 2.5) * 7);
  ctx.lineTo(wx + Math.cos(windAngle - 2.5) * 7, wy + Math.sin(windAngle - 2.5) * 7);
  ctx.closePath();
  ctx.fillStyle = PALETTE.gold;
  ctx.fill();
  ctx.fillStyle = PALETTE.parchment;
  ctx.font = '14px Georgia, serif';
  ctx.fillText(`Wind ${Math.round(state.windStrength * 10) / 10}`, 1106, 29);
  ctx.restore();
}

function drawCompassRose(ctx, time) {
  const cx = VIEW.width - 70;
  const cy = VIEW.height - 70;
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = PALETTE.parchment;
  ctx.fillStyle = PALETTE.parchment;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, TAU);
  ctx.stroke();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU;
    const len = i % 2 === 0 ? 30 : 18;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.font = '700 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - 40);
  ctx.restore();
}

function drawSea(ctx, camX, camY, time) {
  // Deep water, then a slow swell, then the chart's grid and soundings.
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, PALETTE.seaLight);
  grad.addColorStop(0.5, PALETTE.sea);
  grad.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  ctx.strokeStyle = 'rgba(207, 232, 226, 0.10)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    const baseY = ((i * 173 + time * 22) % (VIEW.height + 120)) - 60;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 32) {
      const y = baseY + Math.sin((x + time * 40 + i * 90) * 0.012) * 7;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Chart grid: faint parchment lines every 400 world units, with soundings.
  ctx.strokeStyle = 'rgba(232, 217, 176, 0.13)';
  ctx.lineWidth = 1;
  ctx.fillStyle = 'rgba(232, 217, 176, 0.45)';
  ctx.font = '11px Georgia, serif';
  const step = 400;
  const x0 = Math.floor(camX / step) * step;
  const y0 = Math.floor(camY / step) * step;
  for (let gx = x0; gx < camX + VIEW.width + step; gx += step) {
    ctx.beginPath();
    ctx.moveTo(gx - camX, 0);
    ctx.lineTo(gx - camX, VIEW.height);
    ctx.stroke();
    ctx.fillText(`${Math.round(gx / 100)}`, gx - camX + 4, 64);
  }
  for (let gy = y0; gy < camY + VIEW.height + step; gy += step) {
    ctx.beginPath();
    ctx.moveTo(0, gy - camY);
    ctx.lineTo(VIEW.width, gy - camY);
    ctx.stroke();
  }
  // Soundings: little depth numbers where the grid crosses, like a real chart.
  ctx.fillStyle = 'rgba(232, 217, 176, 0.35)';
  ctx.font = 'italic 12px Georgia, serif';
  for (let gx = x0; gx < camX + VIEW.width + step; gx += step) {
    for (let gy = y0; gy < camY + VIEW.height + step; gy += step) {
      const depth = 8 + ((Math.abs(gx * 7 + gy * 13) % 40) | 0);
      ctx.fillText(String(depth), gx - camX + 6, gy - camY + 18);
    }
  }
  ctx.restore();
}

function drawEdgeMarkers(ctx, state, camX, camY) {
  // Enemy sails on the horizon: a red sail marker at the screen's edge.
  for (const enemy of state.enemies) {
    const sx = enemy.x - camX;
    const sy = enemy.y - camY;
    if (sx > -40 && sx < VIEW.width + 40 && sy > -40 && sy < VIEW.height + 40) continue;
    const mx = clamp(sx, 30, VIEW.width - 30);
    const my = clamp(sy, 70, VIEW.height - 30);
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = PALETTE.enemySail;
    ctx.beginPath();
    ctx.moveTo(mx, my - 12);
    ctx.lineTo(mx + 9, my + 8);
    ctx.lineTo(mx - 9, my + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.parchment;
    ctx.font = '11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('enemy sail', mx, my + 22);
    ctx.restore();
  }
}

function drawWorld(ctx, state, input, time) {
  const player = state.player;
  // Shake from the clock, not from Math.random, so a staged frame is
  // the same frame every time it is taken.
  const shake = state.shake > 0 ? 5 * state.shake : 0;
  const shx = (Math.sin(time * 91.7) * 0.5 + Math.sin(time * 47.3) * 0.5) * shake;
  const shy = (Math.cos(time * 83.1) * 0.5 + Math.sin(time * 59.7) * 0.5) * shake;
  const camX = player.x - VIEW.width / 2 + shx;
  const camY = player.y - VIEW.height / 2 + shy;
  ctx.save();
  drawSea(ctx, camX, camY, time);
  ctx.translate(-camX, -camY);
  for (const isle of state.islets) drawIslet(ctx, isle, time);
  for (const rock of state.rocks) drawRock(ctx, rock);
  for (const crate of state.crates) {
    if (!crate.active) continue;
    const bob = Math.sin(crate.bob) * 3;
    ctx.fillStyle = '#8a6d2f';
    ctx.fillRect(crate.x - 10, crate.y - 8 + bob, 20, 16);
    ctx.strokeStyle = PALETTE.ink;
    ctx.strokeRect(crate.x - 10, crate.y - 8 + bob, 20, 16);
    ctx.beginPath();
    ctx.moveTo(crate.x - 10, crate.y + bob);
    ctx.lineTo(crate.x + 10, crate.y + bob);
    ctx.stroke();
  }
  drawCannonArc(ctx, state, input);
  for (const enemy of state.enemies) {
    drawShip(ctx, enemy.x, enemy.y, enemy.heading, {
      length: enemy.kind === 'brig' ? 92 : 70,
      beam: enemy.kind === 'brig' ? 32 : 25,
      masts: enemy.kind === 'brig' ? 2 : 1,
      sail: enemy.kind === 'brig' ? PALETTE.enemySailLight : PALETTE.enemySail,
      flag: PALETTE.enemySail,
      sailFull: 0.7,
      wake: enemy.speedNow / 160,
      flash: enemy.hitFlash,
    });
    // Enemy hull bar.
    ctx.fillStyle = 'rgba(20, 24, 30, 0.7)';
    ctx.fillRect(enemy.x - 26, enemy.y - 52, 52, 6);
    ctx.fillStyle = PALETTE.danger;
    const max = enemy.kind === 'brig' ? ENEMY.brig.hull : ENEMY.sloop.hull;
    ctx.fillRect(enemy.x - 26, enemy.y - 52, 52 * clamp(enemy.hull / max, 0, 1), 6);
  }
  drawShip(ctx, player.x, player.y, player.heading, {
    length: 86,
    beam: 31,
    masts: 2,
    sail: PALETTE.sailBlack,
    flag: PALETTE.gold,
    sailFull: player.sailTrim,
    wake: player.speed / PLAYER.maxSpeed,
    flash: player.hitFlash,
  });
  // Cannonballs and splashes.
  for (const ball of state.balls) {
    ctx.fillStyle = '#1c1e24';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, 4, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 217, 176, 0.6)';
    ctx.beginPath();
    ctx.moveTo(ball.x - ball.vx * 0.03, ball.y - ball.vy * 0.03);
    ctx.lineTo(ball.x, ball.y);
    ctx.stroke();
  }
  for (const splash of state.splashes) {
    const r = 4 + splash.t * 46;
    ctx.strokeStyle = `rgba(207, 232, 226, ${0.8 * (1 - splash.t / 0.7)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(splash.x, splash.y, r, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
  drawEdgeMarkers(ctx, state, camX, camY);
}

function drawToast(ctx, state) {
  if (state.messageTime <= 0 || !state.message) return;
  ctx.save();
  ctx.globalAlpha = clamp(state.messageTime, 0, 1);
  ctx.fillStyle = 'rgba(20, 24, 30, 0.85)';
  ctx.font = '600 16px Georgia, serif';
  const w = ctx.measureText(state.message).width + 32;
  ctx.beginPath();
  ctx.roundRect((VIEW.width - w) / 2, 58, w, 34, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.textAlign = 'center';
  ctx.fillText(state.message, VIEW.width / 2, 81);
  ctx.restore();
}

function drawTitle(ctx, state, best) {
  ctx.save();
  ctx.fillStyle = 'rgba(13, 32, 40, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(232, 217, 176, 0.96)';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(290, 120, 700, 470, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.font = '700 44px Georgia, serif';
  ctx.fillText('TIDE OF THE', 640, 190);
  ctx.fillText('BLACK GULL', 640, 240);
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillText('A pirate game on a charted sea — wind, cargo, crew and cannon', 640, 276);
  ctx.strokeStyle = 'rgba(32, 36, 43, 0.5)';
  ctx.beginPath();
  ctx.moveTo(390, 296);
  ctx.lineTo(890, 296);
  ctx.stroke();
  ctx.font = '16px Georgia, serif';
  ctx.textAlign = 'left';
  const lines = [
    'A / ← →  helm — steer the Gull;  W / S  trim the sails',
    'Mouse aims the broadside — the dotted arc on the water shows the fall of shot',
    'Click or Space fires a broadside. Sink prizes for gold and cargo.',
    'Wind is everything: run before it and fly; beat into it and crawl.',
    '1 hire crew (faster guns) · 2 repair the hull · sell cargo at Port Mercy.',
    'Rocks bite. Enemy sloops hunt you from the horizon. Mind the wind.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 330, 330 + i * 28));
  ctx.textAlign = 'center';
  ctx.font = '700 22px Georgia, serif';
  ctx.fillStyle = PALETTE.enemySail;
  ctx.fillText('— Click or press Enter to set sail —', 640, 540);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '15px Georgia, serif';
  if (best > 0) ctx.fillText(`Best voyage: ${Math.floor(best)} points`, 640, 570);
  ctx.restore();
}

function drawGameOver(ctx, state, best) {
  ctx.save();
  ctx.fillStyle = 'rgba(13, 20, 26, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(232, 217, 176, 0.96)';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(340, 150, 600, 400, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.font = '700 38px Georgia, serif';
  ctx.fillText('THE GULL GOES DOWN', 640, 220);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillText('The sea keeps the gold, the log, and the song.', 640, 252);
  ctx.font = '17px Georgia, serif';
  ctx.textAlign = 'left';
  const rows = [
    ['Score', `${Math.floor(state.score)}`],
    ['Gold taken', `${Math.floor(state.gold)}`],
    ['Prizes sunk', `${state.sunk}`],
    ['Time at sea', `${Math.floor(state.elapsed / 60)}:${String(Math.floor(state.elapsed % 60)).padStart(2, '0')}`],
    ['Best voyage', `${Math.floor(Math.max(best, state.score))}`],
  ];
  rows.forEach(([label, value], i) => {
    ctx.fillText(label, 420, 300 + i * 32);
    ctx.textAlign = 'right';
    ctx.fillText(value, 860, 300 + i * 32);
    ctx.textAlign = 'left';
  });
  ctx.textAlign = 'center';
  ctx.font = '700 20px Georgia, serif';
  ctx.fillStyle = PALETTE.enemySail;
  ctx.fillText('— Press R to sail again —', 640, 510);
  ctx.restore();
}

/** Draw one frame. `view` carries the screen, the live input and the best score. */
export function render(ctx, state, view) {
  const { screen, input, best } = view;
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawWorld(ctx, state, input, state.time);
  drawTopBar(ctx, state);
  if (screen === SCREEN_PLAY) {
    drawPanel(ctx, state);
    drawCompassRose(ctx, state.time);
    const hint = 'A/D steer · W/S sails · mouse aims · click fires · 1 hire · 2 repair';
    ctx.font = '13px Georgia, serif';
    const hw = ctx.measureText(hint).width + 24;
    ctx.fillStyle = 'rgba(20, 24, 30, 0.75)';
    ctx.beginPath();
    ctx.roundRect(16, VIEW.height - 32, hw, 22, 11);
    ctx.fill();
    ctx.fillStyle = 'rgba(232, 217, 176, 0.9)';
    ctx.textAlign = 'left';
    ctx.fillText(hint, 28, VIEW.height - 16);
  }
  drawToast(ctx, state);
  if (screen === SCREEN_TITLE) drawTitle(ctx, state, best);
  if (screen === SCREEN_OVER) drawGameOver(ctx, state, best);
}
