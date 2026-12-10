import './style.css';
import { ACTIVE_SKILLS } from './game/config';
import { GameEngine } from './game/engine';
import { StorybookRenderer } from './game/renderer';
import { createStorybookAssets } from './game/storybookArt';
import { HudSnapshot, UpgradeChoice } from './game/types';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

// HUD elements
const hudEl = document.getElementById('hud')!;
const xpFillEl = document.getElementById('xp-fill')!;
const levelTextEl = document.getElementById('level-text')!;
const skillBadgesEl = document.getElementById('skill-badges')!;
const timerTextEl = document.getElementById('timer-text')!;
const hpHeartsEl = document.getElementById('hp-hearts')!;
const killsTextEl = document.getElementById('kills-text')!;
const muteBtn = document.getElementById('mute-btn')!;
const pauseBtn = document.getElementById('pause-btn')!;
const bossBannerEl = document.getElementById('boss-banner')!;
const bossNameEl = document.getElementById('boss-name')!;
const bossHpFillEl = document.getElementById('boss-hp-fill')!;
const toastBannerEl = document.getElementById('toast-banner')!;

// Overlays
const startOverlay = document.getElementById('start-overlay')!;
const levelupOverlay = document.getElementById('levelup-overlay')!;
const levelupTitleEl = document.getElementById('levelup-title')!;
const upgradeCardsEl = document.getElementById('upgrade-cards')!;
const pauseOverlay = document.getElementById('pause-overlay')!;
const gameoverOverlay = document.getElementById('gameover-overlay')!;
const resultBadgeEl = document.getElementById('result-badge')!;
const resultTitleEl = document.getElementById('result-title')!;
const resTimeEl = document.getElementById('res-time')!;
const resKillsEl = document.getElementById('res-kills')!;
const resLevelEl = document.getElementById('res-level')!;
const resEvoEl = document.getElementById('res-evo')!;

const startBtn = document.getElementById('start-btn')!;
const resumeBtn = document.getElementById('resume-btn')!;
const restartPauseBtn = document.getElementById('restart-pause-btn')!;
const restartBtn = document.getElementById('restart-btn')!;

const assets = createStorybookAssets();
const renderer = new StorybookRenderer(assets);

let toastTimeout: number | null = null;

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function showToast(msg: string): void {
  toastBannerEl.textContent = msg;
  toastBannerEl.classList.remove('hidden');
  if (toastTimeout !== null) window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => {
    toastBannerEl.classList.add('hidden');
  }, 3400);
}

function renderHud(hud: HudSnapshot): void {
  const pct = Math.min(100, Math.max(0, (hud.xp / Math.max(1, hud.xpNeeded)) * 100));
  xpFillEl.style.width = `${pct.toFixed(1)}%`;
  levelTextEl.textContent = `Lv.${hud.level}`;
  timerTextEl.textContent = formatTime(hud.timeSec);
  killsTextEl.textContent = `🐾 ${hud.kills}`;

  // Compact crisp HP pill (prevents multi-row wrapping on narrow 9:16 portrait screens)
  hpHeartsEl.textContent = `❤️ ${hud.hp}/${hud.maxHp}`;

  // 4 Storybook circular animal badges
  skillBadgesEl.innerHTML = hud.skills
    .map((sk) => {
      const def = ACTIVE_SKILLS[sk.id];
      const cls = ['skill-badge', sk.level === 0 ? 'locked' : '', sk.evolved ? 'evolved' : '']
        .filter(Boolean)
        .join(' ');
      const pip = sk.evolved ? '★' : sk.level > 0 ? String(sk.level) : '';
      return `
        <div class="${cls}" style="background:${def.badgeBg}" title="${sk.evolved ? def.evoName : def.name}">
          <img src="${assets.badgeIcons[sk.id]}" alt="${def.name}" />
          ${pip ? `<span class="skill-lv-pip">${pip}</span>` : ''}
        </div>
      `;
    })
    .join('');

  if (hud.boss) {
    bossBannerEl.classList.remove('hidden');
    bossNameEl.textContent = hud.boss.name;
    bossHpFillEl.style.width = `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100).toFixed(1)}%`;
  } else {
    bossBannerEl.classList.add('hidden');
  }
}

function showLevelUpModal(choices: UpgradeChoice[], level: number): void {
  levelupTitleEl.textContent = `Lv.${level} 升级啦！选择一项萌宠祝福`;
  upgradeCardsEl.innerHTML = '';

  choices.forEach((choice) => {
    const btn = document.createElement('button');
    btn.className = `upgrade-option ${choice.isEvo ? 'evo-option' : ''}`;
    const iconHtml = choice.iconKey
      ? `<img src="${assets.badgeIcons[choice.iconKey]}" alt="${choice.title}" />`
      : `<span>${choice.emoji ?? '✨'}</span>`;

    const bgColor = choice.iconKey ? ACTIVE_SKILLS[choice.iconKey].badgeBg : '#fff2cc';
    btn.innerHTML = `
      <div class="upgrade-icon-circle" style="background:${bgColor}">
        ${iconHtml}
      </div>
      <div class="upgrade-meta">
        <div class="upgrade-top-line">
          <span class="upgrade-title">${choice.title}</span>
          <span class="upgrade-pill" style="background:${choice.accent}">${choice.badgeText}</span>
        </div>
        <div class="upgrade-sub">${choice.subtitle}</div>
        <div class="upgrade-desc">${choice.description}</div>
      </div>
    `;
    btn.addEventListener('click', () => {
      levelupOverlay.classList.add('hidden');
      engine.applyUpgrade(choice);
    });
    upgradeCardsEl.appendChild(btn);
  });

  levelupOverlay.classList.remove('hidden');
}

function showGameOver(victory: boolean, hud: HudSnapshot): void {
  resultBadgeEl.textContent = victory ? '🏆 5分钟守护大胜利' : '🐾 冒险暂告一段落';
  resultTitleEl.textContent = victory ? '草坪和平回来啦！' : '小橘猫累趴在草坪上啦';
  resTimeEl.textContent = formatTime(hud.timeSec);
  resKillsEl.textContent = String(hud.kills);
  resLevelEl.textContent = `Lv.${hud.level}`;
  resEvoEl.textContent = `${hud.evoCount} 个`;
  gameoverOverlay.classList.remove('hidden');
}

const engine = new GameEngine({
  onHudUpdate: renderHud,
  onLevelUp: showLevelUpModal,
  onGameOver: showGameOver,
  onToast: showToast
});

// High-DPI logical 9:16 canvas scaling
function resizeCanvas(): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(engine.viewW * dpr);
  canvas.height = Math.round(engine.viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Pointer / Touch virtual paw-joystick anywhere on the canvas
function clientToLogical(clientX: number, clientY: number): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * engine.viewW,
    y: ((clientY - rect.top) / rect.height) * engine.viewH
  };
}

canvas.addEventListener('pointerdown', (e) => {
  if (engine.mode !== 'playing') return;
  engine.sound.unlock();
  canvas.setPointerCapture(e.pointerId);
  const pt = clientToLogical(e.clientX, e.clientY);
  engine.joystick.active = true;
  engine.joystick.pointerId = e.pointerId;
  engine.joystick.originX = pt.x;
  engine.joystick.originY = pt.y;
  engine.joystick.currentX = pt.x;
  engine.joystick.currentY = pt.y;
  engine.joystick.dx = 0;
  engine.joystick.dy = 0;
});

canvas.addEventListener('pointermove', (e) => {
  if (!engine.joystick.active || engine.joystick.pointerId !== e.pointerId) return;
  const pt = clientToLogical(e.clientX, e.clientY);
  engine.joystick.currentX = pt.x;
  engine.joystick.currentY = pt.y;
  const dx = pt.x - engine.joystick.originX;
  const dy = pt.y - engine.joystick.originY;
  const dist = Math.hypot(dx, dy);
  const maxDrag = 46;
  if (dist > 4) {
    const strength = Math.min(1, dist / maxDrag);
    engine.joystick.dx = (dx / dist) * strength;
    engine.joystick.dy = (dy / dist) * strength;
  } else {
    engine.joystick.dx = 0;
    engine.joystick.dy = 0;
  }
});

const releaseJoystick = (e: PointerEvent) => {
  if (engine.joystick.pointerId !== e.pointerId) return;
  engine.joystick.active = false;
  engine.joystick.pointerId = null;
  engine.joystick.dx = 0;
  engine.joystick.dy = 0;
};
canvas.addEventListener('pointerup', releaseJoystick);
canvas.addEventListener('pointercancel', releaseJoystick);

// Keyboard controls
window.addEventListener('keydown', (e) => {
  engine.keys.add(e.code);
  if (e.code === 'Space') {
    if (engine.mode === 'playing' || engine.mode === 'paused') {
      e.preventDefault();
      togglePauseUI();
    }
  } else if (e.code === 'KeyL') {
    engine.debugForceLevelUp();
  }
});
window.addEventListener('keyup', (e) => {
  engine.keys.delete(e.code);
});

// UI Button handlers
function startGame(): void {
  startOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  gameoverOverlay.classList.add('hidden');
  levelupOverlay.classList.add('hidden');
  hudEl.classList.remove('hidden');
  engine.startNewGame();
}

function togglePauseUI(): void {
  engine.togglePause();
  if (engine.mode === 'paused') {
    pauseOverlay.classList.remove('hidden');
  } else {
    pauseOverlay.classList.add('hidden');
  }
}

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);
restartPauseBtn.addEventListener('click', startGame);
resumeBtn.addEventListener('click', togglePauseUI);
pauseBtn.addEventListener('click', togglePauseUI);
muteBtn.addEventListener('click', () => {
  const muted = engine.sound.toggleMute();
  muteBtn.textContent = muted ? '🔇' : '🔊';
});

// Main 60fps loop
let lastTs = performance.now();
function loop(now: number): void {
  const dt = (now - lastTs) / 1000;
  lastTs = now;
  engine.update(dt);
  renderer.render(ctx, engine);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
