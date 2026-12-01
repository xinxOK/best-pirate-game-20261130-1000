// Tide of the Black Gull: the loop, the screens, and the wiring between
// input, world and render. In normal play the Gull sails from the title
// screen; with ?shot=start|play|explore|end the autopilot sails a staged
// scene instead, for the screenshots.
import { STEP, VIEW } from './config.js';
import { attachInput, createInput } from './input.js';
import { createWorld, EVENT_OVER, EVENT_SINK, panelAction, resetWorld, stepWorld } from './world.js';
import { render, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { playCannon, playCoin, playHit } from './audio.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shotName = params.get('shot');

const input = createInput();
const state = createWorld(seed);
let screen = SCREEN_TITLE;
let best = Number(window.localStorage.getItem('black-gull-best') || '0') || 0;
let lastEvents = 0;

function announce(text) {
  if (status) status.textContent = text;
}

function startGame() {
  resetWorld(state, seed);
  screen = SCREEN_PLAY;
  announce('Set sail. Mind the wind, and mind the rocks.');
}

function onAction(code) {
  if (screen === SCREEN_TITLE && (code === 'Enter' || code === 'Space')) {
    startGame();
    return;
  }
  if (screen === SCREEN_OVER && code === 'KeyR') {
    startGame();
    return;
  }
  if (screen !== SCREEN_PLAY) return;
  if (code === 'Space') {
    input.fire = true;
    playCannon();
    return;
  }
  if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') {
    const note = panelAction(state, code);
    if (note) {
      state.message = note;
      state.messageTime = 2;
    }
  }
}

attachInput(canvas, input, onAction);
canvas.addEventListener('mousedown', () => {
  if (screen === SCREEN_TITLE) startGame();
  else if (screen === SCREEN_PLAY) playCannon();
});

function frame() {
  if (shotName) {
    // Staged scene: the world is already where the shot needs it; hold still.
    render(ctx, state, { screen, input, best });
    return;
  }
  if (screen === SCREEN_PLAY) {
    lastEvents = stepWorld(state, input, STEP);
    if (lastEvents & EVENT_SINK) playCoin();
    if (state.player.hitFlash > 0.2) playHit();
    if (lastEvents & EVENT_OVER || state.over) {
      screen = SCREEN_OVER;
      if (state.score > best) {
        best = Math.floor(state.score);
        window.localStorage.setItem('black-gull-best', String(best));
      }
      announce(`The Gull goes down. Score ${Math.floor(state.score)}.`);
    }
  }
  render(ctx, state, { screen, input, best });
  requestAnimationFrame(frame);
}

if (shotName) {
  const staged = stageShot(shotName, state, input);
  screen = staged.screen;
  best = Math.max(best, Math.floor(staged.best));
  document.title = `Black Gull — shot ${shotName}`;
  render(ctx, state, { screen, input, best });
} else {
  requestAnimationFrame(frame);
}

// A handle for automated play-testing: the test drives the real loop.
window.__game = {
  state,
  input,
  get screen() {
    return screen;
  },
  start: startGame,
};
