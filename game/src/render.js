// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour.
// A golden-hour farm: sunset sky, barn and windmill on the hills, a running turkey fleeing the
// farmer, fences, hay bales, ovens, branches and knives to jump or duck, corn to grab.
import { FIELD, FONT, GOAL_DISTANCE, LIVES, PALETTE } from './config.js';
import { KIND_BRANCH, KIND_CORN, KIND_FENCE, KIND_GOLDEN, KIND_HAY, KIND_KNIFE, KIND_OVEN } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

/** The panel's width; its height grows with its lines: room for the title, the lines and the prompt. */
const PANEL = { width: 640, top: 134, line: 34, bottom: 70 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const distLabel = cachedLabel('');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');
  const cornLabel = cachedLabel('');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function circle(x, y, r, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function drawSky(state) {
    const g = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = g;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low sun.
    circle(1050, 210, 58, PALETTE.sun);
    circle(1050, 210, 74, 'rgba(255,243,196,0.35)');
    // Drifting clouds (slow parallax).
    const off = (state.scroll * 0.08) % 1400;
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 360 - off) % 1400 + 1400) % 1400 - 60;
      const cy = 90 + (i % 3) * 55;
      context.fillStyle = PALETTE.cloud;
      context.beginPath();
      context.ellipse(cx, cy, 70, 20, 0, 0, Math.PI * 2);
      context.ellipse(cx + 44, cy + 6, 52, 16, 0, 0, Math.PI * 2);
      context.ellipse(cx - 48, cy + 8, 46, 14, 0, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawHills(state) {
    // Far hills.
    context.fillStyle = PALETTE.hillFar;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    const offFar = (state.scroll * 0.15) % 640;
    for (let x = -640; x <= FIELD.width + 640; x += 160) {
      const hx = x - offFar;
      context.quadraticCurveTo(hx + 80, FIELD.groundY - 150, hx + 160, FIELD.groundY);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();
    // Near hill.
    context.fillStyle = PALETTE.hillNear;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    const offNear = (state.scroll * 0.3) % 800;
    for (let x = -800; x <= FIELD.width + 800; x += 200) {
      const hx = x - offNear;
      context.quadraticCurveTo(hx + 100, FIELD.groundY - 90, hx + 200, FIELD.groundY);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();
    // Barn on the far hill (fixed to the world, loops with the near layer).
    const barnX = ((950 - state.scroll * 0.3) % 1600 + 1600) % 1600 - 160;
    context.fillStyle = PALETTE.barn;
    context.fillRect(barnX, FIELD.groundY - 128, 120, 78);
    context.fillStyle = PALETTE.barnRoof;
    context.beginPath();
    context.moveTo(barnX - 8, FIELD.groundY - 128);
    context.lineTo(barnX + 60, FIELD.groundY - 168);
    context.lineTo(barnX + 128, FIELD.groundY - 128);
    context.closePath();
    context.fill();
    context.fillStyle = '#fff6e0';
    context.fillRect(barnX + 48, FIELD.groundY - 92, 24, 42);
    // Windmill, blades turning with the scroll.
    const wx = ((420 - state.scroll * 0.3) % 1600 + 1600) % 1600 - 160;
    context.strokeStyle = PALETTE.barn;
    context.lineWidth = 6;
    context.beginPath();
    context.moveTo(wx - 22, FIELD.groundY - 50);
    context.lineTo(wx, FIELD.groundY - 150);
    context.lineTo(wx + 22, FIELD.groundY - 50);
    context.stroke();
    const ang = state.scroll * 0.004;
    context.strokeStyle = PALETTE.fence;
    context.lineWidth = 5;
    for (let i = 0; i < 4; i += 1) {
      const a = ang + (i * Math.PI) / 2;
      context.beginPath();
      context.moveTo(wx, FIELD.groundY - 150);
      context.lineTo(wx + Math.cos(a) * 46, FIELD.groundY - 150 + Math.sin(a) * 46);
      context.stroke();
    }
    // Trees.
    for (let i = 0; i < 3; i += 1) {
      const tx = ((i * 520 + 180 - state.scroll * 0.3) % 1600 + 1600) % 1600 - 160;
      context.fillStyle = PALETTE.branch;
      context.fillRect(tx - 5, FIELD.groundY - 96, 10, 50);
      circle(tx, FIELD.groundY - 118, 34, '#c96a2e');
      circle(tx - 24, FIELD.groundY - 100, 24, '#e8702a');
      circle(tx + 24, FIELD.groundY - 100, 24, '#d2691e');
    }
  }

  function drawGround(state) {
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = PALETTE.groundTop;
    context.fillRect(0, FIELD.groundY, FIELD.width, 10);
    // Scrolling dirt texture: tufts and stones.
    const off = state.scroll % 90;
    for (let x = -90; x < FIELD.width + 90; x += 90) {
      const gx = x - off;
      context.fillStyle = PALETTE.dirt;
      context.fillRect(gx + 20, FIELD.groundY + 34, 26, 8);
      context.fillRect(gx + 58, FIELD.groundY + 66, 18, 7);
      context.fillStyle = '#3f6b24';
      context.beginPath();
      context.moveTo(gx + 44, FIELD.groundY + 2);
      context.lineTo(gx + 50, FIELD.groundY - 10);
      context.lineTo(gx + 56, FIELD.groundY + 2);
      context.closePath();
      context.fill();
    }
    // Pumpkins by the fence line.
    for (let i = 0; i < 4; i += 1) {
      const px = ((i * 340 + 90 - state.scroll) % 1360 + 1360) % 1360 - 40;
      circle(px, FIELD.groundY - 12, 14, '#e8702a');
      context.fillStyle = '#4d7a2e';
      context.fillRect(px - 2, FIELD.groundY - 30, 4, 8);
    }
  }

  function drawFence(item) {
    context.fillStyle = PALETTE.fence;
    context.fillRect(item.x, item.y + 8, item.width, 6);
    context.fillRect(item.x, item.y + 30, item.width, 6);
    context.fillRect(item.x + 3, item.y, 6, item.height);
    context.fillRect(item.x + item.width - 9, item.y, 6, item.height);
  }

  function drawHay(item) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    circle(cx, cy, item.width / 2, PALETTE.hay);
    context.strokeStyle = PALETTE.hayDark;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(cx, cy, item.width / 2 - 8, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.arc(cx, cy, item.width / 2 - 18, 0, Math.PI * 2);
    context.stroke();
  }

  function drawOven(item) {
    context.fillStyle = PALETTE.oven;
    context.fillRect(item.x, item.y, item.width, item.height);
    context.fillStyle = '#3a3f4a';
    context.fillRect(item.x + 14, item.y + 26, item.width - 28, 34);
    context.fillStyle = PALETTE.ovenFire;
    context.beginPath();
    context.moveTo(item.x + 22, item.y + 56);
    context.quadraticCurveTo(item.x + item.width / 2, item.y + 18, item.x + item.width - 22, item.y + 56);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.oven;
    context.fillRect(item.x + item.width - 24, item.y - 22, 16, 24);
    // Smoke.
    circle(item.x + item.width - 16, item.y - 32, 7, 'rgba(255,246,224,0.7)');
    circle(item.x + item.width - 10, item.y - 46, 9, 'rgba(255,246,224,0.5)');
  }

  function drawBranch(item) {
    context.fillStyle = PALETTE.branch;
    context.fillRect(item.x, item.y + 12, item.width, 10);
    for (let i = 0; i < 5; i += 1) {
      const lx = item.x + 8 + i * 18;
      circle(lx, item.y + 8, 11, i % 2 ? PALETTE.leaf : PALETTE.leaf2);
    }
    context.fillStyle = PALETTE.danger;
    context.beginPath();
    context.moveTo(item.x + item.width / 2 - 8, item.y + item.height);
    context.lineTo(item.x + item.width / 2 + 8, item.y + item.height);
    context.lineTo(item.x + item.width / 2, item.y + item.height + 12);
    context.closePath();
    context.fill();
  }

  function drawKnife(item) {
    const handle = item.height * 0.32;
    context.fillStyle = PALETTE.knifeHandle;
    context.fillRect(item.x + item.width * 0.36, item.y, item.width * 0.28, handle);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(item.x, item.y + handle);
    context.lineTo(item.x + item.width, item.y + handle);
    context.lineTo(item.x + item.width / 2, item.y + item.height);
    context.closePath();
    context.fill();
  }

  function drawCorn(item, golden) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    if (golden) {
      context.fillStyle = 'rgba(255,215,0,0.35)';
      context.beginPath();
      context.arc(cx, cy, 24, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = golden ? PALETTE.golden : PALETTE.corn;
    context.beginPath();
    context.ellipse(cx, cy, 8, 13, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.cornHusk;
    context.beginPath();
    context.moveTo(cx - 8, cy + 6);
    context.lineTo(cx - 14, cy + 16);
    context.lineTo(cx - 4, cy + 12);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(cx + 8, cy + 6);
    context.lineTo(cx + 14, cy + 16);
    context.lineTo(cx + 4, cy + 12);
    context.closePath();
    context.fill();
  }

  /** The turkey: fan tail, brown body, head with wattle, legs in a run cycle, wing flap in the air. */
  function drawTurkey(player) {
    const cx = player.x + player.width / 2;
    const base = player.y + player.height;
    const run = player.runPhase;
    const legSwing = Math.sin(run * 2.4) * 10;
    const airborne = !player.onGround;
    // Legs.
    context.strokeStyle = PALETTE.beak;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(cx - 10, base - 8);
    context.lineTo(cx - 12 + legSwing, base + 2);
    context.moveTo(cx + 10, base - 8);
    context.lineTo(cx + 12 - legSwing, base + 2);
    context.stroke();
    // Tail fan.
    for (let i = 0; i < 4; i += 1) {
      const spread = (i - 1.5) * 0.5;
      context.fillStyle = PALETTE.tail[i];
      context.beginPath();
      context.ellipse(cx - 26, base - 26, 10, 26, spread, 0, Math.PI * 2);
      context.fill();
    }
    // Body.
    context.fillStyle = PALETTE.player;
    context.beginPath();
    context.ellipse(cx, base - 22, 26, 22, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.playerDark;
    context.beginPath();
    context.ellipse(cx, base - 14, 18, 12, 0, 0, Math.PI * 2);
    context.fill();
    // Wing (flaps when airborne).
    const flap = airborne ? -0.9 : Math.sin(run * 2.4) * 0.25;
    context.fillStyle = PALETTE.playerDark;
    context.beginPath();
    context.ellipse(cx + 4, base - 24, 14, 9, flap, 0, Math.PI * 2);
    context.fill();
    // Head, beak, wattle.
    context.fillStyle = PALETTE.head;
    circle(cx + 20, base - 48, 10, PALETTE.head);
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(cx + 28, base - 50);
    context.lineTo(cx + 40, base - 46);
    context.lineTo(cx + 28, base - 42);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.wattle;
    context.fillRect(cx + 26, base - 42, 5, 10);
    context.fillStyle = '#2b1a12';
    circle(cx + 23, base - 51, 2, '#2b1a12');
    // Ducking: squash the pose.
    if (player.ducking) {
      context.fillStyle = 'rgba(43,26,18,0.25)';
      context.fillRect(player.x - 4, base + 2, player.width + 8, 4);
    }
  }

  /** The farmer, chasing from the left with his hat and reaching arm. */
  function drawFarmer(state) {
    const fx = state.farmer.x;
    const base = FIELD.groundY;
    const run = state.farmer.runPhase;
    const legSwing = Math.sin(run * 2.6) * 12;
    // Legs.
    context.strokeStyle = PALETTE.farmerPants;
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(fx + 16, base - 34);
    context.lineTo(fx + 10 + legSwing, base);
    context.moveTo(fx + 26, base - 34);
    context.lineTo(fx + 32 - legSwing, base);
    context.stroke();
    // Body (overalls + shirt).
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(fx + 8, base - 66, 30, 34);
    context.fillStyle = PALETTE.farmerPants;
    context.fillRect(fx + 8, base - 40, 30, 12);
    // Reaching arm.
    context.strokeStyle = PALETTE.farmerShirt;
    context.lineWidth = 6;
    context.beginPath();
    context.moveTo(fx + 36, base - 58);
    context.lineTo(fx + 58, base - 66 + Math.sin(run * 2.6) * 4);
    context.stroke();
    // Head + straw hat.
    context.fillStyle = PALETTE.head;
    circle(fx + 22, base - 76, 11, PALETTE.head);
    context.fillStyle = PALETTE.farmerHat;
    context.fillRect(fx + 6, base - 88, 34, 5);
    context.beginPath();
    context.arc(fx + 22, base - 88, 11, Math.PI, 0);
    context.fill();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife);
      context.globalAlpha = alpha;
      if (p.kind === 2) {
        // Leaf: a small rotated diamond.
        context.fillStyle = p.color;
        context.beginPath();
        context.moveTo(p.x, p.y - p.size);
        context.lineTo(p.x + p.size, p.y);
        context.lineTo(p.x, p.y + p.size);
        context.lineTo(p.x - p.size, p.y);
        context.closePath();
        context.fill();
      } else {
        circle(p.x, p.y, p.size, p.color);
      }
    }
    context.globalAlpha = 1;
  }

  function drawField(state) {
    drawSky(state);
    drawHills(state);
    drawGround(state);
    // Obstacles and corn.
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === KIND_FENCE) drawFence(item);
      else if (item.kind === KIND_HAY) drawHay(item);
      else if (item.kind === KIND_OVEN) drawOven(item);
      else if (item.kind === KIND_BRANCH) drawBranch(item);
      else if (item.kind === KIND_KNIFE) drawKnife(item);
      else if (item.kind === KIND_CORN) drawCorn(item, false);
      else if (item.kind === KIND_GOLDEN) drawCorn(item, true);
    }
    drawFarmer(state);
    const player = state.player;
    if (player.invulnerable === 0 || Math.floor(player.invulnerable * 10) % 2 === 1) drawTurkey(player);
    drawParticles(state);
  }

  function drawHeart(x, y, filled) {
    context.fillStyle = filled ? PALETTE.heart : 'rgba(255,255,255,0.25)';
    context.beginPath();
    context.moveTo(x, y + 6);
    context.bezierCurveTo(x - 10, y - 4, x - 4, y - 12, x, y - 5);
    context.bezierCurveTo(x + 4, y - 12, x + 10, y - 4, x, y + 6);
    context.closePath();
    context.fill();
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(scoreLabel(Math.floor(state.score)), 24, 18, 30, PALETTE.text, 'left');
    text(distLabel(`${Math.floor(state.distance)} m / ${GOAL_DISTANCE} m`), 24, 54, 20, PALETTE.muted, 'left');
    text(`Level ${state.level}`, FIELD.width / 2, 18, 26, PALETTE.text, 'center');
    text(cornLabel(`🌽 ${state.corn}`), FIELD.width - 24, 54, 22, PALETTE.corn, 'right');
    for (let life = 0; life < LIVES; life += 1) {
      drawHeart(FIELD.width - 24 - life * 30, 30, life < state.lives);
    }
    // Farmer warning when he is close.
    const gap = state.gap;
    if (gap < 130 && state.lives > 0) {
      const blink = Math.floor(state.elapsed * 4) % 2 === 0;
      if (blink) text('THE FARMER IS CLOSE!', FIELD.width / 2, 60, 26, PALETTE.danger, 'center');
    }
    // Escape progress bar.
    const barW = 260;
    const barX = (FIELD.width - barW) / 2;
    context.fillStyle = 'rgba(43,26,18,0.45)';
    context.fillRect(barX, FIELD.height - 26, barW, 10);
    context.fillStyle = PALETTE.corn;
    context.fillRect(barX, FIELD.height - 26, barW * Math.min(1, state.distance / GOAL_DISTANCE), 10);
    text('FOREST', barX + barW + 10, FIELD.height - 30, 14, PALETTE.muted, 'left');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 40, 24, PALETTE.corn, 'center');
  }

  const TITLE_LINES = [
    'Thanksgiving is coming. The farmer is coming for you.',
    'Run! Jump the fences, hay bales, ovens and knives.',
    'Duck the low branches. Grab the corn to slow the farmer.',
    'Reach the forest 1500 m away to escape.',
    'Space / ↑ / click to jump · ↓ to duck · P to pause',
    '',
  ];
  const PAUSED_LINES = ['The farmer will wait for you.'];
  const OVER_LINES = ['', ''];
  const ESCAPED_LINES = ['', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[5] = bestLabel(best);
      drawPanel('TURKEY RUN', TITLE_LINES, 'Press Space or click to start');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = finalLabel(Math.floor(state.score));
      OVER_LINES[1] = bestLabel(best);
      drawPanel('Caught for dinner', OVER_LINES, 'Press Space or click to run again');
    } else if (screen === SCREEN_ESCAPED) {
      ESCAPED_LINES[0] = finalLabel(Math.floor(state.score));
      ESCAPED_LINES[1] = bestLabel(best);
      drawPanel('You escaped!', ESCAPED_LINES, 'Press Space or click to run again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
