import './art-bible.css';
import { ASSET_AI_SPECS, AssetAiSpec, formatFullSpecMarkdown } from './game/artSpecs';
import { MultiLaneRoulette } from './game/chestRoulette';
import { ACTIVE_SKILLS, ACTIVE_SKILL_ORDER, AURORA_FUSIONS, PASSIVES, PASSIVE_ORDER } from './game/config';
import { GameEngine } from './game/engine';
import { StorybookRenderer } from './game/renderer';
import { createStorybookAssets, loadHandPaintedSprites, SpriteEntry } from './game/storybookArt';
import { ActiveSkillId, ChestTier, PassiveId, RarityTier } from './game/types';
import { uiIcon } from './game/uiIcons';
import { paintedIconHtml } from './game/upgradedSkillIcons';
import { DOG_DESIGN_OPTIONS, ICON_STYLE_OPTIONS } from './game/iconStyleShowcase';

// Default stage background: sunlit meadow (works on both localhost and GitHub Pages subpath!)
document.documentElement.style.setProperty(
  '--meadow-url',
  `url("${new URL('./sprites/meadow_tile.webp', window.location.href).href}")`
);
document.body.dataset.stageBg = 'meadow';

// Stage background switcher
const bgButtons = document.querySelectorAll<HTMLButtonElement>('.bg-pill');
bgButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.bg ?? 'meadow';
    document.body.dataset.stageBg = mode;
    bgButtons.forEach((b) => b.classList.toggle('active', b === btn));
  });
});

// Copy toast
const copyToast = document.getElementById('copy-toast')!;
let toastTimer: number | null = null;
function showCopyToast(text: string): void {
  copyToast.textContent = text;
  copyToast.classList.remove('hidden');
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => copyToast.classList.add('hidden'), 1800);
}

function copyTextWithToast(text: string, label: string): void {
  if (navigator.clipboard?.writeText) {
    void navigator.clipboard.writeText(text).catch(() => {});
  }
  showCopyToast(label);
}

/**
 * Reusable 3D Flip Card builder:
 * Front shows crisp finalized art + subtle "↻ 翻面设定" pill;
 * Back reveals structured AI production spec + color chips + copy-ready B+ Gouache AI Prompt!
 */
const allFlipCards: HTMLElement[] = [];

function createFlipCard(
  spec: AssetAiSpec,
  frontInnerHtml: string,
  frontClassName: string,
  extraCardClass = ''
): HTMLElement {
  const card = document.createElement('article');
  card.className = `flip-card ${extraCardClass}`.trim();
  card.dataset.specId = spec.id;
  card.title = `点击翻面查看「${spec.name}」AI 设定与作图提示词`;

  const colorChipsHtml = spec.colors
    .map(
      (c) =>
        `<button type="button" class="spec-color-chip" data-hex="${c.hex}" title="点击复制 ${c.hex}"><i style="background:${c.hex}"></i><span>${c.label}</span><code>${c.hex}</code></button>`
    )
    .join('');

  card.innerHTML = `
    <div class="flip-inner">
      <div class="flip-face flip-front ${frontClassName}">
        ${frontInnerHtml}
        <span class="flip-hint-pill" aria-hidden="true">↻ 翻面设定</span>
      </div>
      <div class="flip-face flip-back">
        <div class="spec-back-head">
          <div class="spec-back-titles">
            <div class="spec-back-cat">${spec.category}</div>
            <div class="spec-back-title">${spec.name}</div>
          </div>
          <button type="button" class="flip-back-btn">↺ 正面</button>
        </div>
        <div class="spec-back-body">
          <div class="spec-row"><strong>规格：</strong>${spec.specSize}</div>
          <div class="spec-row"><strong>剪影：</strong>${spec.silhouette}</div>
          <div class="spec-row"><strong>要点：</strong>${spec.keyElements}</div>
          <div class="spec-colors">${colorChipsHtml}</div>
          <div class="spec-prompt-box">
            <div class="spec-prompt-label">AI 作图提示词（英文 Prompt）</div>
            <p class="spec-prompt-text">${spec.prompt}</p>
          </div>
        </div>
        <div class="spec-back-actions">
          <button type="button" class="spec-copy-btn spec-copy-prompt">复制生图 Prompt</button>
          <button type="button" class="spec-copy-btn spec-copy-md">复制完整设定</button>
        </div>
      </div>
    </div>
  `;

  card.addEventListener('click', () => {
    card.classList.toggle('is-flipped');
  });

  card.querySelector('.flip-back-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    card.classList.remove('is-flipped');
  });

  card.querySelector('.spec-prompt-text')?.addEventListener('click', (e) => {
    e.stopPropagation();
  });

  card.querySelectorAll<HTMLButtonElement>('.spec-color-chip').forEach((chip) => {
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      const hex = chip.dataset.hex ?? '';
      copyTextWithToast(hex, `已复制色值 ${hex}`);
    });
  });

  card.querySelector('.spec-copy-prompt')?.addEventListener('click', (e) => {
    e.stopPropagation();
    copyTextWithToast(spec.prompt, `已复制「${spec.name}」AI 作图 Prompt！`);
  });

  card.querySelector('.spec-copy-md')?.addEventListener('click', (e) => {
    e.stopPropagation();
    copyTextWithToast(formatFullSpecMarkdown(spec), `已复制「${spec.name}」完整 AI 设定文档！`);
  });

  allFlipCards.push(card);
  return card;
}

// Topbar "Flip All / Reset All" convenience button
const flipAllBtn = document.getElementById('flip-all-btn') as HTMLButtonElement | null;
let allFlippedState = false;
flipAllBtn?.addEventListener('click', () => {
  allFlippedState = !allFlippedState;
  allFlipCards.forEach((c) => c.classList.toggle('is-flipped', allFlippedState));
  flipAllBtn.textContent = allFlippedState ? '↺ 全部翻回正面' : '↻ 全部翻面看设定';
  flipAllBtn.classList.toggle('is-active', allFlippedState);
});

// 1. Finalized Playable Heroes Roster (4 upright B+ gouache heroes — no A/B comparison clutter!)
interface HeroSpec {
  id: string;
  name: string;
  file: string;
  img: string;
  status: 'confirmed' | 'review';
  statusText: string;
  starter: string;
  trait: string;
  zoomies: string;
}

const HEROES: HeroSpec[] = [
  {
    id: 'cat',
    name: '橘猫小法师',
    file: 'cat_hero.webp',
    img: './sprites/cat_hero.webp',
    status: 'confirmed',
    statusText: '已入游 · 首发主角',
    starter: '猫爪斩',
    trait: '暴击率更高、攻击节奏明快',
    zoomies: '【九尾星光爪】体型变大 1.72 倍无敌冲撞，每步炸出巨大粉金新月光刃！'
  },
  {
    id: 'dog',
    name: '探险帽小奶狗',
    file: 'dog_explorer.webp',
    img: './sprites/dog_explorer.webp',
    status: 'confirmed',
    statusText: '已定稿 · 直立二头身',
    starter: '旋风骨',
    trait: '基础移速更快、体力上限更高',
    zoomies: '【彩虹旋风骨】拉下护目镜化身疾风犬，拖着彩虹尾迹把怪群撞飞！'
  },
  {
    id: 'rabbit',
    name: '元气小兔兔',
    file: 'rabbit_hero.webp',
    img: './sprites/rabbit_hero.webp',
    status: 'confirmed',
    statusText: '已定稿 · 直立二头身',
    starter: '飞萝卜',
    trait: '弹幕数量 +1、经验吸取范围更广',
    zoomies: '【飞天萝卜雨】化身巨型蹦蹦兔疯狂连跳，每次落地向四周震出萝卜雨！'
  },
  {
    id: 'bear',
    name: '蜂蜜小棕熊',
    file: 'bear_hero.webp',
    img: './sprites/bear_hero.webp',
    status: 'confirmed',
    statusText: '已定稿 · 直立二头身',
    starter: '熊掌拍',
    trait: '技能范围 +20%、抗击退厚血量',
    zoomies: '【蜂蜜大地震】变身巨型发光小熊原地拍地连震，留下满地金色蜂蜜池！'
  }
];

const heroesGrid = document.getElementById('heroes-grid')!;
HEROES.forEach((h) => {
  const spec = ASSET_AI_SPECS[`hero_${h.id}`];
  const frontHtml = `
    <div class="sprite-stage">
      <span class="status-badge status-confirmed">${h.statusText}</span>
      <img src="${h.img}" alt="${h.name}" />
    </div>
    <div class="asset-body">
      <div class="asset-top">
        <span class="asset-name">${h.name}</span>
        <span class="asset-file">${h.file}</span>
      </div>
      <div class="asset-desc">初始技能：<b>${h.starter}</b> ｜ ${h.trait}</div>
      <div class="zoomies-box"><strong>疯跑时刻：</strong>${h.zoomies}</div>
    </div>
  `;
  heroesGrid.appendChild(createFlipCard(spec, frontHtml, 'asset-card'));
});

// 2. Enemies & Bosses (flip for AI spec; click button to preview white hit-flash + startled hit pose!)
const ENEMIES = [
  {
    specId: 'enemy_mushroom',
    name: '暴躁红点蘑菇',
    file: 'mushroom.webp (+ walk2 / hit)',
    img: './sprites/mushroom.webp',
    hitImg: './sprites/mushroom_hit.webp',
    desc: '草坪主力基础小怪，支持双步态行走与受击惊恐表情帧！亮樱桃红菌盖在春绿草地上辨识度极高。'
  },
  {
    specId: 'enemy_bunny',
    name: '靛蓝毛球兔',
    file: 'bunny.webp (+ walk2 / hit)',
    img: './sprites/bunny.webp',
    hitImg: './sprites/bunny_hit.webp',
    desc: '高速跳跃突袭小怪，支持双步态跃进与受击炸毛表情帧！深靛黑毛绒配暖黄亮眼，掉落高价值金星经验豆。'
  },
  {
    specId: 'enemy_boss',
    name: '皇冠暴躁菇王 Boss',
    file: 'boss_shroom.webp',
    img: './sprites/boss_shroom.webp',
    hitImg: '',
    desc: '小尺寸兼任皇冠精英菇，全尺寸担任 5 分钟终极 Boss！带红圈蓄力重砸与 10 发紫色孢子环弹幕。'
  }
];

const enemiesGrid = document.getElementById('enemies-grid')!;
ENEMIES.forEach((e) => {
  const spec = ASSET_AI_SPECS[e.specId];
  const frontHtml = `
    <div class="sprite-stage">
      <span class="status-badge status-confirmed">已定稿入游</span>
      <img src="${e.img}" alt="${e.name}" />
      <button type="button" class="stage-toggle-btn">${e.hitImg ? '测试受击表情' : '测试受击闪白'}</button>
    </div>
    <div class="asset-body">
      <div class="asset-top">
        <span class="asset-name">${e.name}</span>
        <span class="asset-file">${e.file}</span>
      </div>
      <div class="asset-desc">${e.desc}</div>
    </div>
  `;
  const card = createFlipCard(spec, frontHtml, 'asset-card');
  const flashBtn = card.querySelector<HTMLButtonElement>('.stage-toggle-btn');
  const img = card.querySelector<HTMLImageElement>('.sprite-stage img');
  flashBtn?.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (!img) return;
    if (e.hitImg) img.src = e.hitImg;
    img.classList.remove('hit-flash');
    void img.offsetWidth;
    img.classList.add('hit-flash');
    window.setTimeout(() => img.classList.remove('hit-flash'), 120);
    if (e.hitImg) {
      window.setTimeout(() => {
        img.src = e.img;
      }, 520);
    }
  });
  enemiesGrid.appendChild(card);
});

// 3. Finalized Current Active Skill & Passive Charm Icons (All 3D Flippable!)
const ACTIVE_ICON_NOTES: Record<ActiveSkillId, string> = {
  cat_claw: '三道粉金斜劈新月光刃，高光星芒领航，出招干脆利落',
  bear_paw: '毛绒大熊掌高空俯冲重砸，落地震出金裂纹与蜂蜜水花',
  dog_swirl: '纯双骨环绕飞旋 + 天青魔法旋风轨迹，远近攻防一体',
  carrot_split: '元气胡萝卜直线穿透，命中后扇形裂变出双发迷你小萝卜'
};

const activeIconsGrid = document.getElementById('active-icons-grid')!;
ACTIVE_SKILL_ORDER.forEach((id) => {
  const def = ACTIVE_SKILLS[id];
  const passiveName = PASSIVES[def.evoPassive].name;
  const spec = ASSET_AI_SPECS[`skill_${id}`];
  const frontHtml = `
    <div class="final-skill-top">
      <div class="final-medallion-stage">
        <div class="final-medallion-big" style="background:${def.badgeBg}">
          ${paintedIconHtml(id, def.name)}
        </div>
        <div class="final-hud-badge-pair">
          <span class="hud-mini-label">实战 42px</span>
          <div class="mini-hud-medallion" style="background:${def.badgeBg}">
            ${paintedIconHtml(id, def.name)}
          </div>
        </div>
      </div>
      <div class="final-skill-info">
        <div class="final-skill-name-row">
          <h3>${def.name}</h3>
          <span class="shape-tag shape-round">圆形主动技</span>
        </div>
        <div class="final-evo-pill">★ 魔法进化：${def.evoName}</div>
        <p class="final-skill-note">${ACTIVE_ICON_NOTES[id]}</p>
        <div class="final-recipe-chip">觉醒配方：<b>${def.name} Lv.5</b> + <b>${passiveName}</b></div>
      </div>
    </div>
  `;
  activeIconsGrid.appendChild(createFlipCard(spec, frontHtml, 'final-skill-card'));
});

const passiveGrid = document.getElementById('passive-grid')!;
PASSIVE_ORDER.forEach((pid) => {
  const p = PASSIVES[pid];
  const evoSkill = p.evoFor ? ACTIVE_SKILLS[p.evoFor].name : '通用属性强化';
  const spec = ASSET_AI_SPECS[`passive_${pid}`];
  const frontHtml = `
    <div class="passive-icon-wrap" style="background:${p.badgeBg}">${paintedIconHtml(pid, p.name)}</div>
    <div class="passive-meta">
      <div class="passive-title-row">
        <span class="passive-title">${p.name}</span>
        <span class="shape-tag shape-square">强化宝物</span>
      </div>
      <div class="passive-desc">${p.desc}</div>
      <div class="passive-evo-link">联动：${evoSkill}</div>
    </div>
  `;
  passiveGrid.appendChild(createFlipCard(spec, frontHtml, 'passive-card', 'flip-compact'));
});

// 4. Three-Tier Magic Chests (Wood / Silver / Gold) + Ground Drops Specimen
interface ChestSpec {
  tier: ChestTier;
  name: string;
  file: string;
  img: string;
  drawLabel: string;
  dropRule: string;
  auraSpec: string;
  pointerSpec: string;
  pointerBg: string;
  pointerBorder: string;
  pointerArrow: string;
  pointerHalo?: string;
}

const CHEST_SPECS: ChestSpec[] = [
  {
    tier: 'wood',
    name: '魔法木宝箱',
    file: 'chest_wood.webp',
    img: './sprites/chest_wood.webp',
    drawLabel: '1 连抽（小概率暴击 3 连）',
    dropRule: '开局 ~ 01:40 皇冠精英掉落',
    auraSpec: '暖琥珀单层脉冲环 + 柔和暖金短光柱（74px）',
    pointerSpec: '暖橡木奶油气泡 + 琥珀箭头',
    pointerBg: '#fff5dc',
    pointerBorder: '#7a451a',
    pointerArrow: '#f2b346'
  },
  {
    tier: 'silver',
    name: '星辉银宝箱',
    file: 'chest_silver.webp',
    img: './sprites/chest_silver.webp',
    drawLabel: '保底 3 连大奖（可暴击 5 连）',
    dropRule: '01:40 ~ 03:15 中期精英掉落',
    auraSpec: '冰蓝星辉双层脉冲环 + 银蓝光柱（102px）+ 3 颗升空星芒',
    pointerSpec: '冰晶星辉气泡 + 天青外光环 + 亮蓝箭头',
    pointerBg: '#e8faff',
    pointerBorder: '#116a8a',
    pointerArrow: '#4ad8ff',
    pointerHalo: 'rgba(90, 224, 255, 0.78)'
  },
  {
    tier: 'gold',
    name: '皇家金宝箱',
    file: 'chest_gold.webp',
    img: './sprites/chest_gold.webp',
    drawLabel: '必出 5 连超级大奖！',
    dropRule: '03:15 后高阶精英 & 菇王 Boss 掉落',
    auraSpec: '金粉虹彩双脉冲环 + 通天金虹光柱（132px）+ 5 颗彩金星芒',
    pointerSpec: '鎏金太阳气泡 + 樱粉呼吸外光环 + 皇冠金箭头',
    pointerBg: '#fff3b8',
    pointerBorder: '#c25906',
    pointerArrow: '#ffd026',
    pointerHalo: 'rgba(255, 118, 190, 0.85)'
  }
];

const chestTiersGrid = document.getElementById('chest-tiers-grid')!;
CHEST_SPECS.forEach((c) => {
  const spec = ASSET_AI_SPECS[`chest_${c.tier}`];
  const frontHtml = `
    <div class="chest-stage tier-stage-${c.tier}">
      <div class="chest-beam-fx"></div>
      <div class="chest-ring-fx"></div>
      <img src="${c.img}" alt="${c.name}" class="chest-stage-img" />
      <span class="chest-draw-pill">${c.drawLabel}</span>
    </div>
    <div class="chest-tier-body">
      <div class="asset-top">
        <span class="asset-name">${c.name}</span>
        <span class="asset-file">${c.file}</span>
      </div>
      <div class="chest-spec-list">
        <div><strong>掉落时机：</strong>${c.dropRule}</div>
        <div><strong>落地光芒：</strong>${c.auraSpec}</div>
      </div>
      <div class="pointer-preview-strip">
        <div class="pointer-preview-meta">
          <span class="pointer-preview-label">离屏方向指引样式</span>
          <span class="pointer-preview-text">${c.pointerSpec}</span>
        </div>
        <div class="pointer-bubble-demo" style="background:${c.pointerBg};border-color:${c.pointerBorder};${
          c.pointerHalo ? `box-shadow: 0 0 0 3.5px ${c.pointerHalo};` : ''
        }">
          <img src="${c.img}" alt="${c.name}指引" />
          <span class="pointer-arrow-demo" style="border-left-color:${c.pointerArrow}"></span>
        </div>
      </div>
    </div>
  `;
  chestTiersGrid.appendChild(createFlipCard(spec, frontHtml, `chest-tier-card tier-${c.tier}`));
});

const artAssets = createStorybookAssets();
const DROPS = [
  { specId: 'drop_gem_cyan', name: '天青经验钻', desc: '基础小怪掉落，粗白贴纸外边 + 青蓝光晕', sprite: artAssets.gemCyan },
  { specId: 'drop_gem_gold', name: '金星经验豆', desc: '高速毛球兔掉落，双倍经验 + 暖金星芒', sprite: artAssets.gemGold },
  { specId: 'drop_gem_pink', name: '粉晶大宝石', desc: '精英与高阶怪掉落，四倍经验 + 樱粉晶芒', sprite: artAssets.gemPink },
  { specId: 'drop_magnet', name: '全屏星光磁铁', desc: '奶油圆章 + 垂直青光柱 + 离屏方向气泡', sprite: artAssets.itemMagnet },
  { specId: 'drop_heart', name: '草坪回血红心', desc: '奶油圆章 + 垂直粉光柱 + 离屏方向气泡', sprite: artAssets.itemHeart }
];

const dropsGrid = document.getElementById('drops-grid')!;
DROPS.forEach((d) => {
  const spec = ASSET_AI_SPECS[d.specId];
  const imgUrl = d.sprite.canvas.toDataURL();
  const wPx = Math.round(d.sprite.w * 1.45);
  const hPx = Math.round(d.sprite.h * 1.45);
  const frontHtml = `
    <div class="drop-stage">
      <img src="${imgUrl}" alt="${d.name}" style="width:${wPx}px;height:${hPx}px" />
    </div>
    <div class="drop-meta">
      <h4>${d.name}</h4>
      <p>${d.desc}</p>
    </div>
  `;
  dropsGrid.appendChild(createFlipCard(spec, frontHtml, 'drop-card', 'flip-compact'));
});

// Seamless Sunlit Meadow Background Flip Card!
const meadowCardHost = document.getElementById('meadow-card-host');
if (meadowCardHost) {
  const meadowFrontHtml = `
    <div class="meadow-preview-box"></div>
    <div class="specimen-meta">
      <div class="specimen-title">无缝手绘水粉草坪（meadow_tile.webp）</div>
      <p>512×512 双向平滑无缝拼接，约 19.6 KB。保留温和阳光光斑、手绘小草簇与低噪点小花，确保前景角色与技能特效清晰跳脱。</p>
    </div>
  `;
  meadowCardHost.appendChild(createFlipCard(ASSET_AI_SPECS.bg_meadow, meadowFrontHtml, 'meadow-specimen'));
}

// 5. B+ Color Palette Swatches
const PALETTE = [
  { name: '暖棕手绘墨线', hex: '#4B2D1B', role: '全局统一角色/UI描边' },
  { name: '春日阳光草坪', hex: '#8DC658', role: '低噪点水粉草坪基底' },
  { name: '暖木雕框色', hex: '#B67136', role: '经验条/标题牌/按钮木框' },
  { name: '绘本羊皮纸', hex: '#FFFBF0', role: '弹窗/计时牌/手账底色' },
  { name: '橘猫暖柑色', hex: '#F59C42', role: '主角橘猫与温暖高光' },
  { name: '樱花粉猫爪', hex: '#FF6CA8', role: '猫爪斩新月光刃主色' },
  { name: '琥珀蜂蜜金', hex: '#FFB838', role: '熊掌拍与皇家金宝箱' },
  { name: '星辉天青蓝', hex: '#37B8D8', role: '旋风骨与星辉银宝箱' },
  { name: '甜橙胡萝卜', hex: '#FF7D24', role: '分裂飞萝卜弹幕主色' },
  { name: '樱桃红蘑菇', hex: '#DF3D33', role: '暴躁红蘑菇与 Boss 主色' }
];

const swatchGrid = document.getElementById('swatch-grid')!;
swatchGrid.innerHTML = PALETTE.map(
  (s) => `
  <button class="swatch-card" data-hex="${s.hex}" title="点击复制 ${s.hex}">
    <div class="swatch-color" style="background:${s.hex}"></div>
    <div class="swatch-info">
      <div class="swatch-name">${s.name}</div>
      <div class="swatch-hex">${s.hex}</div>
    </div>
  </button>
`
).join('');

swatchGrid.querySelectorAll<HTMLButtonElement>('.swatch-card').forEach((card) => {
  card.addEventListener('click', () => {
    const hex = card.dataset.hex ?? '';
    void navigator.clipboard?.writeText(hex);
    showCopyToast(`已复制色值 ${hex}`);
  });
});

// 6. Collapsed History Archive (populated inside <details id="history-archive"> so main page stays pure!)
const iconTrioGrid = document.getElementById('icon-trio-grid');
if (iconTrioGrid) {
  iconTrioGrid.innerHTML = ICON_STYLE_OPTIONS.map(
    (opt) => `
    <article class="trio-card">
      <div class="trio-top">
        <span class="trio-title">${opt.name}</span>
        <span class="trio-tag">${opt.tag}</span>
      </div>
      <div class="trio-stage">
        <div class="trio-pair">
          <div class="trio-item">
            <div class="trio-active-big" style="${opt.activeBg ? `background:${opt.activeBg};padding:7px` : ''}">${opt.activeHtml}</div>
            <span class="trio-caption">猫爪斩（圆形主动）</span>
          </div>
          <div class="trio-item">
            <div class="trio-passive-big" style="${opt.passiveBg ? `background:${opt.passiveBg};padding:7px` : ''}">${opt.passiveHtml}</div>
            <span class="trio-caption">蜂蜜罐（强化宝物）</span>
          </div>
        </div>
      </div>
      <div class="trio-body">
        <p>${opt.summary}</p>
        <div class="trio-pro">${opt.pros}</div>
      </div>
    </article>
  `
  ).join('');
}

const dogAbGrid = document.getElementById('dog-ab-grid');
if (dogAbGrid) {
  dogAbGrid.innerHTML = DOG_DESIGN_OPTIONS.map(
    (opt) => `
    <article class="dog-ab-card">
      <div class="dog-ab-head">
        <span class="dog-ab-title">${opt.title}</span>
        <span class="trio-tag">${opt.tag}</span>
      </div>
      <div class="dog-lineup-stage">
        <div class="lineup-member lineup-ref">
          <img src="./sprites/cat_hero.webp" alt="橘猫法师" />
          <span>橘猫法师</span>
        </div>
        <div class="lineup-member lineup-featured">
          <img src="${opt.img}" alt="${opt.title}" class="dog-real-hero-img" />
          <span>${opt.title}</span>
        </div>
        <div class="lineup-member lineup-ref">
          <img src="./sprites/rabbit_hero.webp" alt="元气小兔" />
          <span>元气小兔</span>
        </div>
      </div>
      <div class="dog-ab-body">
        <p><strong>造型元素：</strong>${opt.costume}</p>
        <p><strong>团队气质：</strong>${opt.vibe}</p>
      </div>
    </article>
  `
  ).join('');
}

const legacyIconsGrid = document.getElementById('legacy-icons-grid');
if (legacyIconsGrid) {
  legacyIconsGrid.innerHTML = ACTIVE_SKILL_ORDER.map((id) => {
    const def = ACTIVE_SKILLS[id];
    return `
      <div class="legacy-icon-chip">
        <div class="old-circle" style="background:${def.badgeBg}">${uiIcon(id)}</div>
        <span>初版矢量 · ${def.name}</span>
      </div>
    `;
  }).join('');
}

// ==================== Live VFX & Animation Showcase Lab ====================
function initVfxLab(): void {
  const vfxCanvas = document.getElementById('vfx-canvas') as HTMLCanvasElement | null;
  if (!vfxCanvas) return;
  const vfxCtx = vfxCanvas.getContext('2d')!;
  const nowLabel = document.getElementById('vfx-now-label')!;

  const labAssets = createStorybookAssets();
  const labRenderer = new StorybookRenderer(labAssets);
  const labEngine = new GameEngine({
    onHudUpdate: () => {},
    onLevelUp: () => {},
    onChestOpen: () => {},
    onGameOver: () => {},
    onToast: () => {}
  });

  (labEngine as unknown as { viewW: number }).viewW = 420;
  (labEngine as unknown as { viewH: number }).viewH = 510;
  labEngine.enterVfxSandbox();

  const heroSpriteCache = new Map<string, SpriteEntry>();
  const heroFiles: Record<string, string> = {
    cat: './sprites/cat_hero.webp',
    dog: './sprites/dog_explorer.webp',
    rabbit: './sprites/rabbit_hero.webp',
    bear: './sprites/bear_hero.webp'
  };
  const heroNames: Record<string, string> = {
    cat: '橘猫法师',
    dog: '探险帽小奶狗',
    rabbit: '元气小兔',
    bear: '蜂蜜小棕熊'
  };

  const spritesReady = loadHandPaintedSprites(labAssets).then(() => {
    heroSpriteCache.set('cat', labAssets.catHero);
  });

  Object.entries(heroFiles).forEach(([key, url]) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      c.getContext('2d')!.drawImage(img, 0, 0);
      const scale = 86 / Math.max(img.naturalWidth, img.naturalHeight);
      heroSpriteCache.set(key, {
        canvas: c,
        w: Math.round(img.naturalWidth * scale),
        h: Math.round(img.naturalHeight * scale)
      });
    };
    img.src = url;
  });

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  vfxCanvas.width = Math.round(labEngine.viewW * dpr);
  vfxCanvas.height = Math.round(labEngine.viewH * dpr);
  vfxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  let timeScale = 1.0;
  let currentHero = 'cat';

  document.querySelectorAll<HTMLButtonElement>('.speed-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      timeScale = Number(btn.dataset.speed ?? '1');
      document.querySelectorAll('.speed-btn').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  document.querySelectorAll<HTMLButtonElement>('#lab-hero-btns .lab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const heroKey = btn.dataset.hero ?? 'cat';
      currentHero = heroKey;
      const spr = heroSpriteCache.get(heroKey);
      if (spr) labAssets.catHero = spr;
      document.querySelectorAll('#lab-hero-btns .lab-btn').forEach((b) => b.classList.toggle('active', b === btn));
      nowLabel.textContent = `当前预览：${heroNames[heroKey]}`;
    });
  });

  document.querySelectorAll<HTMLButtonElement>('#lab-motion-btns .lab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = (btn.dataset.motion ?? 'idle') as 'idle' | 'run' | 'zoomies';
      labEngine.sound.unlock();
      labEngine.setSandboxHeroMotion(m);
      document.querySelectorAll('#lab-motion-btns .lab-btn').forEach((b) => b.classList.toggle('active', b === btn));
      const mText = m === 'idle' ? '待机呼吸' : m === 'run' ? '草坪奔跑' : '1.72x 疯跑变大';
      nowLabel.textContent = `当前预览：${heroNames[currentHero]} · ${mText}`;
    });
  });

  document.querySelectorAll<HTMLButtonElement>('.lab-btn[data-skill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sk = btn.dataset.skill as ActiveSkillId;
      const evo = btn.dataset.evo === '1';
      labEngine.triggerSandboxSkill(sk, evo);
      nowLabel.textContent = `点播特效：${evo ? ACTIVE_SKILLS[sk].evoName : ACTIVE_SKILLS[sk].name}`;
    });
  });

  document.getElementById('lab-boss-btn')?.addEventListener('click', () => {
    labEngine.triggerSandboxBossSlam();
    nowLabel.textContent = '点播特效：菇王红圈蓄力重砸 + 紫色孢子弹幕';
  });

  document.getElementById('lab-chests-ground-btn')?.addEventListener('click', () => {
    labEngine.dogOrbit.count = 0;
    labEngine.spawnSandboxChests();
    nowLabel.textContent = '实机对比：木 / 银 / 金三档宝箱抛物落地 + 光柱';
  });

  document.getElementById('lab-props-btn')?.addEventListener('click', () => {
    labEngine.spawnSandboxProps();
    nowLabel.textContent = '草坪奇遇：蜂蜜罐 & 幸运草丛（点任意技能即可打碎爆宝）';
  });

  document.getElementById('lab-reset-btn')?.addEventListener('click', () => {
    labEngine.dogOrbit.count = 0;
    for (const g of labEngine.gems) g.active = false;
    for (const lp of labEngine.lawnProps) lp.active = false;
    labEngine.respawnSandboxTargets();
    nowLabel.textContent = `已重置草坪假人 · ${heroNames[currentHero]}`;
  });

  // Shared 1/3/5-Lane Chest Slot-Machine Demo Modal (Wood 1 / Wood Crit 1->3 / Silver 3 / Gold 5!)
  const chestBackdrop = document.getElementById('bible-chest-modal')!;
  const chestBox = document.getElementById('bible-chest-box')!;
  const chestImg = document.getElementById('bible-chest-img') as HTMLImageElement;
  const chestTitle = document.getElementById('bible-chest-title')!;
  const chestSub = document.getElementById('bible-chest-sub')!;
  const critBanner = document.getElementById('bible-crit-banner')!;
  const reelsBox = document.getElementById('bible-chest-reels')!;
  const skipHint = document.getElementById('bible-skip-hint')!;
  const closeBtn = document.getElementById('bible-chest-close')!;
  const bibleRoulette = new MultiLaneRoulette();

  // Single Source of Truth: derive Art Bible slot machine demo pool directly from config.ts!
  const samplePool: Array<{
    key: ActiveSkillId | PassiveId;
    title: string;
    sub: string;
    levelBadge: string;
    effect: string;
    compactEffect: string;
    bg: string;
    isPassive: boolean;
    rarity: RarityTier;
    isEvo?: boolean;
    isAurora?: boolean;
  }> = [
    {
      key: AURORA_FUSIONS.star_rainbow_claw.primaryIcon,
      title: AURORA_FUSIONS.star_rainbow_claw.name,
      sub: '双进化极光合体',
      levelBadge: '🌈 极光合体',
      effect: AURORA_FUSIONS.star_rainbow_claw.desc,
      compactEffect: AURORA_FUSIONS.star_rainbow_claw.compactDesc,
      bg: AURORA_FUSIONS.star_rainbow_claw.badgeBg,
      isPassive: false,
      rarity: 'aurora',
      isEvo: true,
      isAurora: true
    },
    {
      key: 'cat_claw',
      title: ACTIVE_SKILLS.cat_claw.evoName,
      sub: '魔法进化',
      levelBadge: '★ 魔法进化',
      effect: ACTIVE_SKILLS.cat_claw.evoDesc,
      compactEffect: ACTIVE_SKILLS.cat_claw.evoCompactDesc,
      bg: ACTIVE_SKILLS.cat_claw.badgeBg,
      isPassive: false,
      rarity: 'legendary',
      isEvo: true
    },
    {
      key: 'bear_paw',
      title: ACTIVE_SKILLS.bear_paw.name,
      sub: 'Lv.4 → Lv.5',
      levelBadge: 'MAX Lv.5',
      effect: ACTIVE_SKILLS.bear_paw.levelDescs[4],
      compactEffect: ACTIVE_SKILLS.bear_paw.levelCompactDescs[4],
      bg: ACTIVE_SKILLS.bear_paw.badgeBg,
      isPassive: false,
      rarity: 'epic'
    },
    {
      key: 'dog_swirl',
      title: ACTIVE_SKILLS.dog_swirl.name,
      sub: 'Lv.1 → Lv.2',
      levelBadge: 'Lv.1→2',
      effect: ACTIVE_SKILLS.dog_swirl.levelDescs[1],
      compactEffect: ACTIVE_SKILLS.dog_swirl.levelCompactDescs[1],
      bg: ACTIVE_SKILLS.dog_swirl.badgeBg,
      isPassive: false,
      rarity: 'common'
    },
    {
      key: 'carrot_split',
      title: ACTIVE_SKILLS.carrot_split.name,
      sub: 'Lv.2 → Lv.3',
      levelBadge: 'Lv.2→3',
      effect: ACTIVE_SKILLS.carrot_split.levelDescs[2],
      compactEffect: ACTIVE_SKILLS.carrot_split.levelCompactDescs[2],
      bg: ACTIVE_SKILLS.carrot_split.badgeBg,
      isPassive: false,
      rarity: 'rare'
    },
    ...PASSIVE_ORDER.map((pid, idx) => ({
      key: pid,
      title: PASSIVES[pid].name,
      sub: idx === 1 ? '幸运连升！' : '强化宝物',
      levelBadge: idx === 1 ? 'Lv.1→3 暴击!' : idx === 0 ? 'NEW!' : `Lv.${idx}→${idx + 1}`,
      effect: idx === 1 ? `连升 2 级！${PASSIVES[pid].desc}（×2）` : PASSIVES[pid].desc,
      compactEffect: PASSIVES[pid].compactDesc,
      bg: PASSIVES[pid].badgeBg,
      isPassive: true,
      rarity: (idx === 1 ? 'legendary' : idx === 3 ? 'epic' : idx === 0 ? 'rare' : 'common') as RarityTier
    }))
  ];

  function openDemoChest(originalTier: ChestTier, mode: 'normal' | 'upgrade' | 'aurora'): void {
    labEngine.sound.unlock();
    const didUpgrade = mode === 'upgrade';
    const finalTier: ChestTier = didUpgrade ? (originalTier === 'wood' ? 'silver' : 'gold') : originalTier;
    const count = finalTier === 'gold' ? 5 : finalTier === 'silver' ? 3 : 1;

    const auroraSample = samplePool[0];
    const evoSample = samplePool[1];
    const regularPool = samplePool.slice(2).sort(() => Math.random() - 0.5);
    const picked =
      mode === 'aurora'
        ? [regularPool[0], regularPool[1], regularPool[2], evoSample, auroraSample]
        : count >= 5
          ? [regularPool[0], regularPool[1], regularPool[2], regularPool[3], evoSample]
          : regularPool.slice(0, count);

    chestBox.dataset.tier = finalTier;
    closeBtn.classList.add('hidden');
    chestBackdrop.classList.remove('hidden');

    bibleRoulette.start({
      originalTier,
      finalTier,
      didUpgrade,
      rewards: picked.map((r) => ({
        iconKey: r.key,
        title: r.title,
        subtitle: r.sub,
        levelBadge: r.levelBadge,
        effectText: r.effect,
        compactEffectText: r.compactEffect,
        badgeBg: r.bg,
        isPassive: r.isPassive,
        isEvo: r.isEvo,
        isAurora: r.isAurora,
        rarity: r.rarity
      })),
      candidatePool: samplePool.map((s) => ({
        iconKey: s.key,
        title: s.title,
        badgeBg: s.bg,
        isPassive: s.isPassive,
        rarity: s.rarity,
        levelBadge: s.levelBadge
      })),
      sound: labEngine.sound,
      modalBoxEl: chestBox,
      reelsContainer: reelsBox,
      subLabelEl: chestSub,
      critBannerEl: critBanner,
      skipHintEl: skipHint,
      chestImgEl: chestImg,
      ribbonTextEl: chestTitle,
      onComplete: () => {
        closeBtn.classList.remove('hidden');
      }
    });
  }

  document.querySelectorAll<HTMLButtonElement>('[data-chest-tier]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tier = (btn.dataset.chestTier ?? 'wood') as ChestTier;
      const mode = (btn.dataset.chestMode ?? 'normal') as 'normal' | 'upgrade' | 'aurora';
      openDemoChest(tier, mode);
    });
  });
  const closeBibleChest = () => {
    bibleRoulette.stop();
    chestBackdrop.classList.add('hidden');
  };
  closeBtn.addEventListener('click', closeBibleChest);
  chestBackdrop.addEventListener('click', (e) => {
    if (e.target === chestBackdrop) closeBibleChest();
  });

  // Wait for hand-painted WebP sprites before starting the VFX Lab canvas loop (zero v1 fallback flash!)
  let last = performance.now();
  function frame(now: number): void {
    const dt = ((now - last) / 1000) * timeScale;
    last = now;
    labEngine.updateSandbox(dt);
    labRenderer.render(vfxCtx, labEngine);
    requestAnimationFrame(frame);
  }
  void Promise.race([
    spritesReady,
    new Promise<void>((resolve) => window.setTimeout(resolve, 2500))
  ]).then(() => {
    last = performance.now();
    requestAnimationFrame(frame);
  });
}
initVfxLab();
