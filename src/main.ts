import './style.css';
import { MultiLaneRoulette } from './game/chestRoulette';
import { ACTIVE_SKILLS, ACTIVE_SKILL_ORDER, AURORA_FUSIONS, AURORA_FUSION_ORDER, PASSIVES } from './game/config';
import { GameEngine } from './game/engine';
import { StorybookRenderer } from './game/renderer';
import { loadPlayerRecords, saveRunRecord } from './game/storage';
import { createStorybookAssets, loadHandPaintedSprites } from './game/storybookArt';
import { ActiveSkillId, AuroraFusionId, ChestOpenPayload, HudSnapshot, RarityTier, UpgradeChoice } from './game/types';
import { uiIcon, UiIconName } from './game/uiIcons';
import { isPaintedIconKey, paintedIconHtml } from './game/upgradedSkillIcons';

// Bind Option B hand-painted UI sprites as subpath-safe CSS variables (works on localhost & /pawspell/!)
const UI_SPRITE_VARS: Record<string, string> = {
  '--ui-xp-bar': './sprites/ui_xp_bar.webp',
  '--ui-ribbon': './sprites/ui_ribbon.webp',
  '--ui-pill': './sprites/ui_pill.webp',
  '--ui-frame-active': './sprites/ui_frame_active.webp',
  '--ui-frame-passive': './sprites/ui_frame_passive.webp',
  '--ui-btn-sound': './sprites/ui_btn_sound.webp',
  '--ui-btn-pause': './sprites/ui_btn_pause.webp',
  '--ui-btn-cta': './sprites/ui_btn_cta.webp',
  '--ui-modal-panel': './sprites/ui_modal_panel.webp',
  '--ui-title-sign': './sprites/ui_title_sign.webp',
  '--ui-slot-cabinet': './sprites/ui_slot_cabinet.webp',
  '--ui-slot-ribbon': './sprites/ui_slot_ribbon.webp',
  '--ui-slot-lever': './sprites/ui_slot_lever.webp',
  '--chest-gold-open': './sprites/chest_gold_open.webp'
};
for (const [k, rel] of Object.entries(UI_SPRITE_VARS)) {
  document.documentElement.style.setProperty(k, `url("${new URL(rel, window.location.href).href}")`);
}

function renderItemIcon(key: UiIconName, alt = ''): string {
  if (key === 'snack') {
    return `<img src="./sprites/item_heart.webp" alt="${alt || '补给'}" class="painted-icon-img" decoding="async" />`;
  }
  if (isPaintedIconKey(key)) {
    return paintedIconHtml(key, alt);
  }
  return uiIcon(key);
}

const IS_DEV_MODE = new URLSearchParams(window.location.search).get('dev') === '1';
const devDockEl = document.getElementById('dev-dock');
if (IS_DEV_MODE && devDockEl) {
  devDockEl.classList.remove('hidden');
}

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

// HUD elements
const hudEl = document.getElementById('hud')!;
const xpFillEl = document.getElementById('xp-fill')!;
const levelTextEl = document.getElementById('level-text')!;
const skillBadgesEl = document.getElementById('skill-badges')!;
const passiveBadgesEl = document.getElementById('passive-badges')!;
const timerTextEl = document.getElementById('timer-text')!;
const killsTextEl = document.getElementById('kills-text')!;
const muteBtn = document.getElementById('mute-btn')!;
const pauseBtn = document.getElementById('pause-btn')!;
const bossBannerEl = document.getElementById('boss-banner')!;
const bossNameEl = document.getElementById('boss-name')!;
const bossHpFillEl = document.getElementById('boss-hp-fill')!;
const toastBannerEl = document.getElementById('toast-banner')!;
const toastIconEl = document.getElementById('toast-icon')!;
const toastTextEl = document.getElementById('toast-text')!;
const feverMiniPillEl = document.getElementById('fever-mini-pill')!;
const zoomiesPctEl = document.getElementById('zoomies-pct')!;

// Chest Slot-Machine Modal elements
const chestOverlay = document.getElementById('chest-overlay')!;
const chestModalBox = document.getElementById('chest-modal-box')!;
const chestHeroImgEl = document.getElementById('chest-hero-img') as HTMLImageElement;
const chestTitleEl = document.getElementById('chest-title')!;
const chestSubEl = document.getElementById('chest-sub')!;
const chestCritBannerEl = document.getElementById('chest-crit-banner')!;
const chestReelsEl = document.getElementById('chest-reels')!;
const chestClaimBtn = document.getElementById('chest-claim-btn')!;

// Title & GameOver Records / Evo Codex elements
const titleRecordPillEl = document.getElementById('title-record-pill')!;
const newRecordStampEl = document.getElementById('new-record-stamp')!;
const evoCodexTitleEl = document.getElementById('evo-codex-title')!;
const evoCodexStripEl = document.getElementById('evo-codex-strip')!;
const auroraCodexTitleEl = document.getElementById('aurora-codex-title')!;
const auroraCodexStripEl = document.getElementById('aurora-codex-strip')!;

// Overlays & controls
const startOverlay = document.getElementById('start-overlay')!;
const levelupOverlay = document.getElementById('levelup-overlay')!;
const levelupTitleEl = document.getElementById('levelup-title')!;
const upgradeCardsEl = document.getElementById('upgrade-cards')!;
const rerollBtn = document.getElementById('reroll-btn') as HTMLButtonElement;
const rerollLabelEl = document.getElementById('reroll-label')!;
const pauseOverlay = document.getElementById('pause-overlay')!;
const gameoverOverlay = document.getElementById('gameover-overlay')!;
const resultSealEl = document.getElementById('result-seal')!;
const resultTitleEl = document.getElementById('result-title')!;
const resultSubEl = document.getElementById('result-sub')!;
const resTimeEl = document.getElementById('res-time')!;
const resKillsEl = document.getElementById('res-kills')!;
const resLevelEl = document.getElementById('res-level')!;
const resEvoEl = document.getElementById('res-evo')!;
const damageBarsEl = document.getElementById('damage-bars')!;

const startBtn = document.getElementById('start-btn')!;
const resumeBtn = document.getElementById('resume-btn')!;
const restartPauseBtn = document.getElementById('restart-pause-btn')!;
const restartBtn = document.getElementById('restart-btn')!;

// Mount all static hand-drawn SVG ornaments & icons (zero system emoji!)
function initStaticIcons(): void {
  const mount = (id: string, name: UiIconName) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = uiIcon(name);
  };

  mount('xp-leaf-l', 'leaf_left');
  mount('xp-leaf-r', 'leaf_right');
  mount('title-leaf-l', 'leaf_left');
  mount('title-leaf-r', 'leaf_right');
  const killsIconEl = document.getElementById('kills-icon');
  if (killsIconEl) {
    killsIconEl.innerHTML = `<img src="./sprites/mushroom.webp" alt="击杀" class="kills-sprite-icon" />`;
  }
  mount('boss-crown-icon', 'crown');
  mount('start-play-icon', 'play');
  mount('levelup-sparkle-l', 'sparkle');
  mount('levelup-sparkle-r', 'sparkle');
  mount('reroll-icon', 'reroll');
  const pauseEmblemEl = document.getElementById('pause-emblem');
  if (pauseEmblemEl) {
    pauseEmblemEl.innerHTML = `<img src="./sprites/cat_hero.webp" alt="小橘猫" class="modal-emblem-sprite" />`;
  }
  const guideIconEl = document.getElementById('guide-icon');
  if (guideIconEl) {
    guideIconEl.innerHTML = `<img src="./sprites/cat_hero.webp" alt="图鉴" class="guide-cat-icon" />`;
  }
  mount('zoomies-icon', 'sparkle');

  muteBtn.innerHTML = '';
  muteBtn.classList.add('is-sprite-sound');
  pauseBtn.innerHTML = '';
  pauseBtn.classList.add('is-sprite-pause');

  // Title bottom 4-animal emblem strip
  const showcaseEl = document.getElementById('title-skill-showcase');
  if (showcaseEl) {
    showcaseEl.innerHTML = ACTIVE_SKILL_ORDER.map((id) => {
      const def = ACTIVE_SKILLS[id];
      return `
        <div class="title-pet-pill">
          <div class="title-pet-circle is-rich-icon" style="background:${def.badgeBg}">${renderItemIcon(id)}</div>
          <span class="title-pet-name">${def.shortName}</span>
        </div>
      `;
    }).join('');
  }

  // PC field guide recipes
  const recipesEl = document.getElementById('guide-recipes');
  if (recipesEl) {
    recipesEl.innerHTML = ACTIVE_SKILL_ORDER.map((id) => {
      const def = ACTIVE_SKILLS[id];
      return `
        <div class="guide-recipe-row">
          <span class="guide-recipe-icon">${renderItemIcon(id, def.name)}</span>
          <span>+</span>
          <span class="guide-recipe-icon">${renderItemIcon(def.evoPassive, PASSIVES[def.evoPassive].name)}</span>
          <span class="guide-recipe-evo">${def.evoName}</span>
        </div>
      `;
    }).join('');
  }

  // PC field guide Dual-Evolution Aurora Fusions
  const aurorasEl = document.getElementById('guide-auroras');
  if (aurorasEl) {
    aurorasEl.innerHTML = AURORA_FUSION_ORDER.map((aid) => {
      const def = AURORA_FUSIONS[aid];
      const [s1, s2] = def.skills;
      return `
        <div class="guide-recipe-row guide-aurora-row">
          <span class="guide-recipe-icon">${renderItemIcon(s1, ACTIVE_SKILLS[s1].evoName)}</span>
          <span>×</span>
          <span class="guide-recipe-icon">${renderItemIcon(s2, ACTIVE_SKILLS[s2].evoName)}</span>
          <span class="guide-recipe-aurora">${def.name}</span>
        </div>
      `;
    }).join('');
  }
}
initStaticIcons();

const assets = createStorybookAssets();
const renderer = new StorybookRenderer(assets);

let toastTimeout: number | null = null;

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function showToast(msg: string, icon: UiIconName): void {
  const spriteMap: Partial<Record<UiIconName, string>> = {
    cat_claw: './sprites/cat_hero.webp',
    magnet_event: './sprites/item_magnet.webp',
    kills: './sprites/mushroom.webp',
    crown: './sprites/boss_shroom.webp',
    sparkle: './sprites/cat_zoomies.webp',
    heart: './sprites/item_heart.webp',
    trophy: './sprites/chest_gold.webp'
  };
  const spr = spriteMap[icon];
  toastIconEl.innerHTML = spr
    ? `<img src="${spr}" alt="" class="toast-sprite-icon" />`
    : uiIcon(icon);
  toastTextEl.textContent = msg;
  toastBannerEl.classList.remove('hidden');
  if (toastTimeout !== null) window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => {
    toastBannerEl.classList.add('hidden');
  }, 3400);
}

// Persistent skill slot DOM refs for smooth 60fps cooldown sweeps without rebuilding DOM
interface SkillSlotDom {
  badge: HTMLElement;
  sweep: HTMLElement;
  pip: HTMLElement;
  dots: HTMLElement[];
}
const skillSlotDoms = new Map<string, SkillSlotDom>();

function initSkillSlotsDom(): void {
  skillBadgesEl.innerHTML = '';
  for (const id of ACTIVE_SKILL_ORDER) {
    const def = ACTIVE_SKILLS[id];
    const slot = document.createElement('div');
    slot.className = 'skill-slot';

    const badge = document.createElement('div');
    badge.className = 'skill-badge locked';
    badge.style.background = def.badgeBg;
    badge.title = def.name;
    badge.innerHTML = `
      ${renderItemIcon(id)}
      <div class="skill-cd-sweep"></div>
      <span class="skill-link-dot" title="已集齐对应进化宝物"></span>
      <span class="skill-lv-pip"></span>
    `;

    const pipsRow = document.createElement('div');
    pipsRow.className = 'skill-pips-row';
    const dots: HTMLElement[] = [];
    for (let i = 0; i < 5; i++) {
      const dot = document.createElement('span');
      dot.className = 'skill-pip-dot';
      pipsRow.appendChild(dot);
      dots.push(dot);
    }

    slot.appendChild(badge);
    slot.appendChild(pipsRow);
    skillBadgesEl.appendChild(slot);

    skillSlotDoms.set(id, {
      badge,
      sweep: badge.querySelector('.skill-cd-sweep') as HTMLElement,
      pip: badge.querySelector('.skill-lv-pip') as HTMLElement,
      dots
    });
  }
}
initSkillSlotsDom();

let lastPassivesKey = '';

function renderHud(hud: HudSnapshot): void {
  const pct = Math.min(100, Math.max(0, (hud.xp / Math.max(1, hud.xpNeeded)) * 100));
  xpFillEl.style.width = `${pct.toFixed(1)}%`;
  levelTextEl.textContent = `Lv.${hud.level}`;
  timerTextEl.textContent = formatTime(hud.timeSec);
  killsTextEl.textContent = String(hud.kills);

  // Smooth in-place update of 4 circular animal skill medallions + live radial cooldowns + 5-dot level progress
  for (const sk of hud.skills) {
    const dom = skillSlotDoms.get(sk.id);
    if (!dom) continue;
    const def = ACTIVE_SKILLS[sk.id];

    dom.badge.classList.toggle('locked', sk.level === 0);
    dom.badge.classList.toggle('evolved', sk.evolved);
    dom.badge.classList.toggle('aurora-fused', sk.auroraFused);
    dom.badge.classList.toggle('evo-linked', sk.evoLinked && !sk.evolved);
    dom.badge.classList.toggle('evo-ready', sk.evoReady);
    dom.badge.title = sk.auroraFused
      ? `${def.evoName}（究极极光合体！）`
      : sk.evolved
        ? `${def.evoName}（已进化）`
        : `${def.name} Lv.${sk.level}`;

    dom.sweep.style.setProperty('--cd', sk.cooldownProgress.toFixed(3));
    const pipText = sk.auroraFused ? '✦' : sk.evolved ? '★' : sk.level > 0 ? String(sk.level) : '';
    dom.pip.textContent = pipText;
    dom.pip.style.display = pipText ? 'flex' : 'none';

    for (let i = 0; i < 5; i++) {
      dom.dots[i].className = sk.auroraFused
        ? 'skill-pip-dot aurora-filled'
        : sk.evolved
          ? 'skill-pip-dot evo-filled'
          : i < sk.level
            ? 'skill-pip-dot filled'
            : 'skill-pip-dot';
    }
  }

  // Only re-render passive medallions when passives change
  const passivesKey = hud.passives.map((p) => `${p.id}:${p.level}`).join('|');
  if (passivesKey !== lastPassivesKey) {
    lastPassivesKey = passivesKey;
    passiveBadgesEl.innerHTML = hud.passives
      .map((p) => {
        const def = PASSIVES[p.id];
        return `
          <div class="passive-mini" style="background:${def.badgeBg}" title="${def.name} Lv.${p.level}">
            ${renderItemIcon(p.id, def.name)}
            <span class="passive-mini-lv">${p.level}</span>
          </div>
        `;
      })
      .join('');
  }

  if (hud.boss) {
    bossBannerEl.classList.remove('hidden');
    bossNameEl.textContent = hud.boss.name;
    bossHpFillEl.style.width = `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100).toFixed(1)}%`;
  } else {
    bossBannerEl.classList.add('hidden');
  }

  // Sleek Fever Mini Pill (only shown during 8s Fever; normal charge lives cleanly in the Paw-Joystick outer ring!)
  const isFever = hud.zoomiesTimeLeft > 0.05;
  feverMiniPillEl.classList.toggle('hidden', !isFever);
  if (isFever) {
    zoomiesPctEl.textContent = `${hud.zoomiesTimeLeft.toFixed(1)}s`;
  }
}

function renderUpgradeCards(choices: UpgradeChoice[], rerollsLeft: number): void {
  upgradeCardsEl.innerHTML = '';

  choices.forEach((choice) => {
    const rarity: RarityTier = choice.rarity ?? (choice.isAurora ? 'aurora' : choice.isEvo ? 'legendary' : 'common');
    // D.2: Highlight normal active/passive cards that complete a missing half of an un-evolved Evolution pair!
    let completesEvoPair = false;
    if (choice.evoHint && (choice.kind === 'active' || choice.kind === 'passive')) {
      const h = choice.evoHint;
      if (!engine.evolvedSkills[h.activeId]) {
        completesEvoPair =
          choice.kind === 'active'
            ? engine.activeLevels[h.activeId] === 0 && h.passiveOwned
            : engine.passiveLevels[h.passiveId] === 0 && h.activeOwned;
      }
    }

    const btn = document.createElement('button');
    btn.className = `upgrade-option rarity-${rarity} ${choice.isEvo ? 'evo-option' : ''} ${choice.isAurora ? 'aurora-option' : ''} ${completesEvoPair ? 'evo-pair-pulse' : ''}`;

    let recipeHtml = '';
    if (choice.evoHint) {
      const h = choice.evoHint;
      const aDef = ACTIVE_SKILLS[h.activeId];
      const pDef = PASSIVES[h.passiveId];
      recipeHtml = `
        <div class="evo-recipe-strip ${completesEvoPair ? 'is-pair-match' : ''}">
          <span class="recipe-chip ${h.activeOwned ? 'owned' : ''}">
            <span class="recipe-chip-icon">${renderItemIcon(h.activeId, aDef.name)}</span>${aDef.shortName}
          </span>
          <span>+</span>
          <span class="recipe-chip ${h.passiveOwned ? 'owned' : ''}">
            <span class="recipe-chip-icon">${renderItemIcon(h.passiveId, pDef.name)}</span>${pDef.shortName}
          </span>
          <span class="recipe-result">${completesEvoPair ? `<span class="evo-pair-star" aria-hidden="true">${uiIcon('sparkle')}</span>` : ''}→ ${h.evoName}</span>
        </div>
      `;
    }

    let starsHtml = '';
    if (choice.kind === 'active' || choice.kind === 'passive') {
      const curLv =
        choice.kind === 'active'
          ? engine.activeLevels[choice.id as keyof typeof engine.activeLevels]
          : engine.passiveLevels[choice.id as keyof typeof engine.passiveLevels];
      const pips = Array.from({ length: 5 }, (_, idx) => {
        if (idx < curLv) return '<span class="card-star-pip filled"></span>';
        if (idx === curLv) return '<span class="card-star-pip next"></span>';
        return '<span class="card-star-pip"></span>';
      }).join('');
      starsHtml = `<span class="card-stars">${pips}</span>`;
    }

    const badgeDisplay = choice.levelBadge ?? choice.badgeText;
    btn.innerHTML = `
      <div class="upgrade-main-row">
        <div class="upgrade-icon-circle is-rich-icon ${choice.kind === 'passive' ? 'is-passive-tile' : ''}">
          ${renderItemIcon(choice.iconKey)}
        </div>
        <div class="upgrade-meta">
          <div class="upgrade-top-line">
            <span class="upgrade-title">${choice.title}</span>
            <span class="upgrade-pill rarity-${rarity}">${badgeDisplay}</span>
          </div>
          <div class="upgrade-sub"><span>${choice.subtitle}</span>${starsHtml}</div>
          <div class="upgrade-desc">${choice.description}</div>
        </div>
      </div>
      ${recipeHtml}
    `;

    btn.addEventListener('click', () => {
      levelupOverlay.classList.add('hidden');
      engine.applyUpgrade(choice);
    });
    upgradeCardsEl.appendChild(btn);
  });

  rerollBtn.disabled = rerollsLeft <= 0;
  rerollLabelEl.textContent =
    rerollsLeft > 0 ? `换一批祝福（剩 ${rerollsLeft} 次）` : '本局刷新次数已用完';
}

function showLevelUpModal(choices: UpgradeChoice[], level: number, rerollsLeft: number): void {
  levelupTitleEl.textContent = `Lv.${level} 挑选一份萌宠祝福`;
  renderUpgradeCards(choices, rerollsLeft);
  levelupOverlay.classList.remove('hidden');
}

function showGameOver(victory: boolean, hud: HudSnapshot): void {
  resultSealEl.innerHTML = `<img src="${victory ? './sprites/chest_gold.webp' : './sprites/cat_hero.webp'}" alt="" class="journal-seal-sprite" />`;
  resultTitleEl.textContent = victory ? '草坪守护大胜利！' : '草坪冒险暂告段落';
  resultSubEl.textContent = victory
    ? '阳光草坪恢复和平啦，来看看萌宠们的战绩手账吧'
    : '小橘猫打了个滚儿，歇会儿再来一局吧';
  resTimeEl.textContent = formatTime(hud.timeSec);
  resKillsEl.textContent = String(hud.kills);
  resLevelEl.textContent = `Lv.${hud.level}`;
  resEvoEl.textContent = `${hud.evoCount} 个`;

  // Per-animal damage breakdown bar chart (sorted highest first)
  const totalDmg = hud.skills.reduce((sum, s) => sum + s.damage, 0);
  const sorted = [...hud.skills].sort((a, b) => b.damage - a.damage);
  const maxDmg = Math.max(1, sorted[0]?.damage ?? 1);

  damageBarsEl.innerHTML = sorted
    .map((sk, idx) => {
      const def = ACTIVE_SKILLS[sk.id];
      const pct = totalDmg > 0 ? Math.round((sk.damage / totalDmg) * 100) : 0;
      const barW = totalDmg > 0 ? Math.max(4, Math.round((sk.damage / maxDmg) * 100)) : 0;
      const isMvp = idx === 0 && sk.damage > 0;
      const labelName = sk.evolved ? def.evoName : def.name;
      return `
        <div class="dmg-row">
          <div class="dmg-icon is-rich-icon">${renderItemIcon(sk.id)}</div>
          <div class="dmg-info">
            <div class="dmg-top">
              <span class="dmg-name">
                ${labelName}
                ${isMvp ? `<span class="mvp-crown" title="本局输出MVP">${uiIcon('crown')}</span>` : ''}
              </span>
              <span class="dmg-nums">${sk.damage.toLocaleString()} (${pct}%)</span>
            </div>
            <div class="dmg-track">
              <div class="dmg-fill" style="width:${barW}%; background:${def.accent}"></div>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  // Save local records & unlocked Magic Evolution + Aurora Fusion codices!
  const evolvedInRun: ActiveSkillId[] = hud.skills.filter((s) => s.evolved).map((s) => s.id);
  const aurorasInRun: AuroraFusionId[] = AURORA_FUSION_ORDER.filter((aid) => hud.auroraFusions[aid]);
  const diff = saveRunRecord(hud.timeSec, hud.kills, evolvedInRun, aurorasInRun);
  renderTitleRecordPill();
  newRecordStampEl.classList.toggle('hidden', !(diff.isNewBestTime || diff.isNewBestKills));

  evoCodexTitleEl.textContent = `魔法进化图鉴（已点亮 ${diff.records.unlockedEvos.length} / ${ACTIVE_SKILL_ORDER.length}）`;
  evoCodexStripEl.innerHTML = ACTIVE_SKILL_ORDER.map((id) => {
    const def = ACTIVE_SKILLS[id];
    const unlocked = diff.records.unlockedEvos.includes(id);
    const isNew = diff.newlyUnlockedEvos.includes(id);
    return `
      <div class="codex-slot ${unlocked ? 'is-unlocked' : 'is-locked'} ${isNew ? 'is-new' : ''}" title="${
        unlocked ? def.evoName : `尚未进化：${def.name} + ${PASSIVES[def.evoPassive].name}`
      }">
        <div class="codex-orb is-rich-icon">${renderItemIcon(id, def.evoName)}</div>
        <span class="codex-name">${unlocked ? def.evoName : '？？？'}</span>
      </div>
    `;
  }).join('');

  auroraCodexTitleEl.textContent = `隐藏极光合体图鉴（已点亮 ${diff.records.unlockedAuroras.length} / ${AURORA_FUSION_ORDER.length}）`;
  auroraCodexStripEl.innerHTML = AURORA_FUSION_ORDER.map((aid) => {
    const def = AURORA_FUSIONS[aid];
    const unlocked = diff.records.unlockedAuroras.includes(aid);
    const isNew = diff.newlyUnlockedAuroras.includes(aid);
    const s1 = ACTIVE_SKILLS[def.skills[0]].evoName;
    const s2 = ACTIVE_SKILLS[def.skills[1]].evoName;
    return `
      <div class="codex-slot aurora-codex-slot ${unlocked ? 'is-unlocked' : 'is-locked'} ${isNew ? 'is-new' : ''}" title="${
        unlocked ? `${def.name}：${def.desc}` : `隐藏合体：同时达成「${s1}」与「${s2}」`
      }">
        <div class="codex-orb is-rich-icon">${renderItemIcon(def.primaryIcon, def.name)}</div>
        <div class="aurora-codex-meta">
          <span class="codex-name">${unlocked ? def.name : '极光秘境 · ？？？'}</span>
          <span class="aurora-codex-formula">${s1} × ${s2}</span>
        </div>
      </div>
    `;
  }).join('');

  gameoverOverlay.classList.remove('hidden');
}

function renderTitleRecordPill(): void {
  const rec = loadPlayerRecords();
  if (rec.runsPlayed <= 0) {
    titleRecordPillEl.classList.add('hidden');
    return;
  }
  titleRecordPillEl.textContent = `最佳存活 ${formatTime(rec.bestTimeSec)} · 最高击杀 ${rec.bestKills} · 进化图鉴 ${rec.unlockedEvos.length}/4`;
  titleRecordPillEl.classList.remove('hidden');
}
renderTitleRecordPill();

let pendingChestRewards: UpgradeChoice[] = [];
const mainRoulette = new MultiLaneRoulette();

function showChestRoulette(payload: ChestOpenPayload): void {
  const { originalTier, finalTier, didUpgrade, rewards } = payload;
  pendingChestRewards = rewards;
  chestModalBox.dataset.tier = finalTier;

  chestClaimBtn.classList.add('hidden');
  chestOverlay.classList.remove('hidden');

  mainRoulette.start({
    originalTier,
    finalTier,
    didUpgrade,
    rewards: rewards.map((r) => ({
      iconKey: r.iconKey,
      title: r.title,
      subtitle: r.subtitle,
      levelBadge: r.levelBadge ?? r.badgeText,
      effectText: r.description,
      compactEffectText: r.compactDescription ?? r.description,
      badgeBg: r.badgeBg,
      isPassive: r.kind === 'passive',
      isEvo: r.isEvo,
      isAurora: r.isAurora,
      rarity: r.rarity ?? (r.isAurora ? 'aurora' : r.isEvo ? 'legendary' : 'common')
    })),
    candidatePool: engine.getAvailableReelPool(),
    sound: engine.sound,
    modalBoxEl: chestModalBox,
    reelsContainer: chestReelsEl,
    subLabelEl: chestSubEl,
    critBannerEl: chestCritBannerEl,
    chestImgEl: chestHeroImgEl,
    ribbonTextEl: chestTitleEl,
    onComplete: () => {
      chestClaimBtn.classList.remove('hidden');
    }
  });
}

const engine = new GameEngine({
  onHudUpdate: renderHud,
  onLevelUp: showLevelUpModal,
  onChestOpen: showChestRoulette,
  onGameOver: showGameOver,
  onToast: showToast
});

function resizeCanvas(): void {
  const rect = canvas.getBoundingClientRect();
  if (rect.width > 10 && rect.height > 10) {
    engine.resizeViewport(rect.width, rect.height);
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.round(engine.viewW * dpr);
  const targetH = Math.round(engine.viewH * dpr);
  // Only reallocate GPU backing buffer when integer dimensions actually change (avoids needless frame wipes!)
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  ctx.setTransform(canvas.width / engine.viewW, 0, 0, canvas.height / engine.viewH, 0, 0);
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);
window.addEventListener('orientationchange', () => window.setTimeout(resizeCanvas, 80));
window.visualViewport?.addEventListener('resize', resizeCanvas);
canvas.addEventListener('contextrestored', resizeCanvas);
if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
  new ResizeObserver(() => resizeCanvas()).observe(canvas.parentElement);
}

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

window.addEventListener('keydown', (e) => {
  engine.keys.add(e.code);
  if (e.code === 'Space') {
    if (engine.mode === 'playing' || engine.mode === 'paused') {
      e.preventDefault();
      togglePauseUI();
    }
  } else if (IS_DEV_MODE && e.code === 'KeyL') {
    engine.debugForceLevelUp();
  } else if (IS_DEV_MODE && e.code === 'KeyZ') {
    engine.debugTriggerZoomies();
  } else if (IS_DEV_MODE && e.code === 'KeyC') {
    engine.debugOpenChest();
  } else if (IS_DEV_MODE && e.code === 'KeyA') {
    engine.debugTriggerAuroraChest();
  } else if (IS_DEV_MODE && e.code === 'KeyB') {
    engine.debugTestBossVictory();
  }
});
window.addEventListener('keyup', (e) => {
  engine.keys.delete(e.code);
});

// P0 #5: Clear held keys/joystick & auto-pause on Alt-Tab / tab switch so controls never stick!
function autoPauseOnBackground(): void {
  engine.clearInputs();
  if (engine.mode === 'playing') {
    engine.togglePause();
    pauseOverlay.classList.remove('hidden');
  }
}
window.addEventListener('blur', autoPauseOnBackground);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) autoPauseOnBackground();
});

function startGame(): void {
  startOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  gameoverOverlay.classList.add('hidden');
  levelupOverlay.classList.add('hidden');
  chestOverlay.classList.add('hidden');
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

chestClaimBtn.addEventListener('click', () => {
  chestOverlay.classList.add('hidden');
  const toApply = pendingChestRewards;
  pendingChestRewards = [];
  engine.applyChestRewards(toApply);
});

rerollBtn.addEventListener('click', () => {
  const newChoices = engine.rerollLevelUpChoices();
  if (newChoices) {
    renderUpgradeCards(newChoices, engine.rerollsLeft);
  }
});

muteBtn.addEventListener('click', () => {
  const muted = engine.sound.toggleMute();
  muteBtn.classList.toggle('is-muted', muted);
});

const bootCurtainEl = document.getElementById('boot-curtain');
const bootProgressEl = document.getElementById('boot-progress-fill');
const bootStatusTextEl = document.getElementById('boot-status-text');
const bootRetryBtnEl = document.getElementById('boot-retry-btn');

async function preloadUiAssetWithRetry(url: string, retries = 2): Promise<boolean> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ok = await new Promise<boolean>((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {}).finally(() => resolve(true));
        } else {
          resolve(true);
        }
      };
      img.onerror = () => resolve(false);
      img.src = attempt === 0 ? url : `${url}${url.includes('?') ? '&' : '?'}r=${attempt}`;
    });
    if (ok) return true;
    if (attempt < retries) {
      await new Promise((r) => window.setTimeout(r, 450 * (attempt + 1)));
    }
  }
  return false;
}

async function preloadAllUiAndIcons(
  onProgress?: (loaded: number, total: number) => void
): Promise<{ loaded: number; total: number; failed: string[] }> {
  const urls = Array.from(
    new Set([
      './sprites/icon_s1_cat_slash.webp',
      './sprites/icon_s1_bear_slam.webp',
      './sprites/icon_s1_bone_swirl.webp',
      './sprites/icon_s1_carrot_split.webp',
      './sprites/icon_s1_catnip.webp',
      './sprites/icon_s1_honey_pot.webp',
      './sprites/icon_s1_sneaker.webp',
      './sprites/icon_s1_clover.webp',
      './sprites/icon_s1_bell.webp',
      './sprites/cat_hero.webp',
      './sprites/mushroom.webp',
      './sprites/chest_wood.webp',
      './sprites/chest_silver.webp',
      './sprites/chest_gold.webp',
      ...Object.values(UI_SPRITE_VARS)
    ])
  );
  const total = urls.length;
  let done = 0;
  const failed: string[] = [];
  await Promise.all(
    urls.map(async (url) => {
      const ok = await preloadUiAssetWithRetry(url, 2);
      if (!ok) failed.push(url);
      done += 1;
      onProgress?.(done, total);
    })
  );
  return { loaded: total - failed.length, total, failed };
}

function waitFontsBounded(maxMs: number): Promise<void> {
  if (!('fonts' in document) || !document.fonts?.ready) return Promise.resolve();
  return Promise.race([
    document.fonts.ready.then(() => {}),
    new Promise<void>((resolve) => window.setTimeout(resolve, maxMs))
  ]);
}

let loopStarted = false;
let lastTs = performance.now();
function loop(now: number): void {
  const dt = (now - lastTs) / 1000;
  lastTs = now;
  engine.update(dt);
  renderer.render(ctx, engine);
  requestAnimationFrame(loop);
}

// Wait for ALL hand-painted WebP sprites + UI assets to finish loading (with live progress & auto-retry)
// so slow networks NEVER drop players into ugly procedural fallback drawings!
async function bootApp(): Promise<void> {
  bootRetryBtnEl?.classList.add('hidden');
  let spriteDone = 0;
  let spriteTotal = 37;
  let uiDone = 0;
  let uiTotal = 24;

  const updateBootProgress = () => {
    const total = Math.max(1, spriteTotal + uiTotal);
    const done = spriteDone + uiDone;
    const pct = Math.min(100, Math.max(8, Math.round((done / total) * 100)));
    if (bootProgressEl) bootProgressEl.style.width = `${pct}%`;
    if (bootStatusTextEl) {
      bootStatusTextEl.textContent = pct >= 100 ? '阳光草坪准备就绪！' : `正在加载绘本原画… ${pct}%`;
    }
  };
  updateBootProgress();

  // If network stalls beyond 18s, offer a manual retry button without revealing unstyled fallback art
  const slowHintTimer = window.setTimeout(() => {
    if (bootCurtainEl && !bootCurtainEl.classList.contains('is-done')) {
      if (bootStatusTextEl) bootStatusTextEl.textContent = '当前网络较慢，仍在努力加载高清原画…';
      bootRetryBtnEl?.classList.remove('hidden');
    }
  }, 18000);

  const [spriteReport, uiReport] = await Promise.all([
    loadHandPaintedSprites(assets, (done, total) => {
      spriteDone = done;
      spriteTotal = total;
      updateBootProgress();
    }),
    preloadAllUiAndIcons((done, total) => {
      uiDone = done;
      uiTotal = total;
      updateBootProgress();
    }),
    waitFontsBounded(1200)
  ]);

  window.clearTimeout(slowHintTimer);

  const totalFailed = spriteReport.failed.length + uiReport.failed.length;
  if (totalFailed > 0) {
    if (bootStatusTextEl) {
      bootStatusTextEl.textContent = `有 ${totalFailed} 项高清素材加载失败，请检查网络后重试`;
    }
    bootRetryBtnEl?.classList.remove('hidden');
    return;
  }

  if (bootProgressEl) bootProgressEl.style.width = '100%';
  if (bootStatusTextEl) bootStatusTextEl.textContent = '阳光草坪准备就绪！';
  resizeCanvas();
  // Paint the crisp first frame using 100% loaded Flow gouache sprites before fading out the curtain!
  engine.update(0);
  renderer.render(ctx, engine);
  if (!loopStarted) {
    loopStarted = true;
    lastTs = performance.now();
    requestAnimationFrame(loop);
  }

  if (bootCurtainEl) {
    bootCurtainEl.classList.add('is-done');
    window.setTimeout(() => bootCurtainEl.remove(), 360);
  }
}

bootRetryBtnEl?.addEventListener('click', () => {
  void bootApp();
});

void bootApp();
