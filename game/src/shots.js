// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward from a
// fresh world for a fixed number of steps, steered by a simple autopilot (jump the fences, hay
// bales, ovens and knives when they are close, duck the low branches, grab the corn), so the
// frame is what a short game really looks like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_ESCAPED, EVENT_OVER, KIND_BRANCH, KIND_CORN, KIND_GOLDEN } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;

/** How far ahead, in px, the autopilot reacts: the play pilot reacts early and keeps its lives;
 * the end pilot reacts late, so it is caught out once the game speeds up, as a hurried player is. */
const REACT_PLAY = 170;
const REACT_END = 120;

/** The autopilot's move for this step: { jump, duck }. */
function autopilot(state, react) {
  const player = state.player;
  let nearest = null;
  let nearestDist = Infinity;
  let corn = null;
  let cornDist = Infinity;
  for (const item of state.items) {
    if (!item.active) continue;
    const dist = item.x - player.x;
    if (dist < -20) continue;
    if (item.kind === KIND_CORN || item.kind === KIND_GOLDEN) {
      if (dist < cornDist) { cornDist = dist; corn = item; }
      continue;
    }
    if (dist < nearestDist) { nearestDist = dist; nearest = item; }
  }
  let jump = false;
  let duck = false;
  if (nearest !== null && nearestDist < react) {
    if (nearest.kind === KIND_BRANCH) {
      duck = true;
    } else if (player.onGround) {
      jump = true;
    }
  }
  // Jump for high corn when the way is clear (far obstacle), else leave it.
  if (!jump && corn !== null && cornDist < 150 && corn.y < FIELD.groundY - 110 && player.onGround) {
    if (nearest === null || nearestDist > 420) jump = true;
  }
  return { jump, duck };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, false, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const react = name === 'end' ? REACT_END : REACT_PLAY;
  for (let i = 0; i < limit / STEP; i += 1) {
    const move = autopilot(world.state, react);
    const events = world.step(STEP, move.jump, move.duck, false);
    if (events & EVENT_OVER) break;
    if (events & EVENT_ESCAPED) break;
  }
  const escaped = world.state.escaped;
  const over = world.state.lives === 0 || world.state.over;
  return {
    screen: escaped ? SCREEN_ESCAPED : over ? SCREEN_OVER : SCREEN_PLAY,
    best: Math.floor(world.state.score),
  };
}
