import './art-bible.css';
import { ACTIVE_SKILLS, ACTIVE_SKILL_ORDER, PASSIVES, PASSIVE_ORDER } from './game/config';
import { GameEngine } from './game/engine';
import { StorybookRenderer } from './game/renderer';
import { createStorybookAssets, loadHandPaintedSprites, SpriteEntry } from './game/storybookArt';
import { ActiveSkillId, PassiveId } from './game/types';
import { uiIcon } from './game/uiIcons';
import { paintedIconHtml } from './game/upgradedSkillIcons';
import { DOG_DESIGN_OPTIONS, ICON_STYLE_OPTIONS } from './game/iconStyleShowcase';

// Default stage background: sunlit meadow (relative to art-bible.html so it works on both localhost and GitHub Pages subpath!)
document.documentElement.style.setProperty('--meadow-url', `url("${new URL('./sprites/meadow_tile.webp', window.location.href).href}")`);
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

// 0. Render Interactive A/B/C Art Review Lab
const iconTrioGrid = document.getElementById('icon-trio-grid')!;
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
          <span class="trio-caption">蜂蜜罐（方形被动）</span>
        </div>
      </div>
      <div class="trio-hud-bar">
        <span>实战小尺寸预览：</span>
        <div class="trio-mini-row">
          <div class="trio-mini-active" style="${opt.activeBg ? `background:${opt.activeBg};padding:4px` : ''}">${opt.activeHtml}</div>
          <div class="trio-mini-passive" style="${opt.passiveBg ? `background:${opt.passiveBg};padding:3px` : ''}">${opt.passiveHtml}</div>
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

const dogAbGrid = document.getElementById('dog-ab-grid')!;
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
        <span>橘猫法师（定稿）</span>
      </div>
      <div class="lineup-member lineup-featured">
        <img src="${opt.img}" alt="${opt.title}" class="dog-real-hero-img" />
        <span>${opt.title}</span>
      </div>
      <div class="lineup-member lineup-ref">
        <img src="./sprites/rabbit_hero.webp" alt="元气小兔兔" />
        <span>元气小兔（定稿）</span>
      </div>
    </div>
    <div class="dog-ab-body">
      <p><strong>造型元素：</strong>${opt.costume}</p>
      <p><strong>团队气质：</strong>${opt.vibe}</p>
      <div class="zoomies-box"><strong>疯跑变身联动：</strong>${opt.zoomiesNote}</div>
    </div>
  </article>
`
).join('');

// 1. B+ Color Palette Swatches
const PALETTE = [
  { name: '暖棕手绘墨线', hex: '#4B2D1B', role: '全局统一角色/UI描边' },
  { name: '春日阳光草坪', hex: '#8DC658', role: '低噪点水粉草坪基底' },
  { name: '暖木雕框色', hex: '#B67136', role: '经验条/标题牌/按钮木框' },
  { name: '绘本羊皮纸', hex: '#FFFBF0', role: '弹窗/计时牌/手账底色' },
  { name: '橘猫暖柑色', hex: '#F59C42', role: '主角橘猫与温暖高光' },
  { name: '樱花粉猫爪', hex: '#FF6CA8', role: '猫爪肉垫斩特效主色' },
  { name: '琥珀蜂蜜金', hex: '#FFB838', role: '黄金熊掌与超武光效' },
  { name: '天青旋风蓝', hex: '#37B8D8', role: '骨头旋风与钻晶经验豆' },
  { name: '甜橙胡萝卜', hex: '#FF7D24', role: '分裂胡萝卜弹幕主色' },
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

// 2. Playable Heroes Roster
interface HeroSpec {
  id: string;
  name: string;
  file: string;
  img?: string;
  placeholderIcon?: 'bear_paw';
  altImg?: string;
  altLabel?: string;
  status: 'confirmed' | 'review' | 'pending';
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
    statusText: '已定稿入游',
    starter: '猫爪斩',
    trait: '暴击率更高、攻击节奏明快',
    zoomies: '【九尾星光爪】体型变大 1.8 倍无敌冲撞，每步炸出巨大粉金斜斩波！'
  },
  {
    id: 'dog',
    name: '阳光小奶狗',
    file: 'dog_explorer.webp',
    img: './sprites/dog_explorer.webp',
    altImg: './sprites/dog_knight.webp',
    altLabel: '对比备选红披风',
    status: 'confirmed',
    statusText: '暂定方案 A · 探险小帽',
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
    status: 'review',
    statusText: '新定稿 · 直立二头身',
    starter: '熊掌拍',
    trait: '技能范围 +20%、抗击退厚血量',
    zoomies: '【蜂蜜大地震】变身巨型发光小熊原地拍地连震，留下满地金色蜂蜜池！'
  }
];

const heroesGrid = document.getElementById('heroes-grid')!;
HEROES.forEach((h) => {
  const card = document.createElement('article');
  card.className = 'asset-card';
  const statusClass =
    h.status === 'confirmed'
      ? 'status-confirmed'
      : h.status === 'review'
        ? 'status-review'
        : 'status-pending';
  const stageVisual = h.img
    ? `<img src="${h.img}" alt="${h.name}" />`
    : `<div class="pending-art-slot">
         <div class="pending-emblem">${paintedIconHtml(h.placeholderIcon ?? 'bear_paw', h.name)}</div>
         <div class="pending-note">待补齐原画</div>
       </div>`;

  card.innerHTML = `
    <div class="sprite-stage">
      <span class="status-badge ${statusClass}">${h.statusText}</span>
      ${stageVisual}
      ${h.altImg ? `<button class="stage-toggle-btn">${h.altLabel}</button>` : ''}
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

  if (h.altImg && h.img) {
    const imgEl = card.querySelector('img')!;
    const toggleBtn = card.querySelector<HTMLButtonElement>('.stage-toggle-btn')!;
    let showingAlt = false;
    toggleBtn.addEventListener('click', () => {
      showingAlt = !showingAlt;
      imgEl.src = showingAlt ? h.altImg! : h.img!;
      toggleBtn.textContent = showingAlt ? '切回小奶狗原态' : h.altLabel!;
    });
  }

  heroesGrid.appendChild(card);
});

// 3. Enemies & Bosses (with interactive white hit-flash & jelly squash preview!)
const ENEMIES = [
  {
    name: '暴躁红点蘑菇',
    file: 'mushroom.webp',
    img: './sprites/mushroom.webp',
    desc: '草坪主力基础小怪。亮樱桃红菌盖在春绿草地上辨识度极高，被击中时触发纯白轮廓闪光与 Q 弹挤压。'
  },
  {
    name: '靛蓝毛球兔',
    file: 'bunny.webp',
    img: './sprites/bunny.webp',
    desc: '高速跳跃突袭小怪。深靛紫毛绒造型配暖黄亮眼，与红蘑菇形成鲜明冷暖对比，掉落高价值金星经验豆。'
  },
  {
    name: '皇冠暴躁菇王 Boss',
    file: 'boss_shroom.webp',
    img: './sprites/boss_shroom.webp',
    desc: '小尺寸兼任皇冠精英菇，全尺寸担任 5 分钟终极 Boss！歪戴金冠的鼓脸设计保持童话萌系基调。'
  }
];

const enemiesGrid = document.getElementById('enemies-grid')!;
ENEMIES.forEach((e) => {
  const card = document.createElement('article');
  card.className = 'asset-card';
  card.innerHTML = `
    <div class="sprite-stage" style="cursor:pointer" title="点击测试受击闪白">
      <span class="status-badge status-confirmed">已定稿入游</span>
      <img src="${e.img}" alt="${e.name}" />
      <button class="stage-toggle-btn">点击测试受击闪白</button>
    </div>
    <div class="asset-body">
      <div class="asset-top">
        <span class="asset-name">${e.name}</span>
        <span class="asset-file">${e.file}</span>
      </div>
      <div class="asset-desc">${e.desc}</div>
    </div>
  `;
  const stage = card.querySelector<HTMLElement>('.sprite-stage')!;
  const img = card.querySelector<HTMLImageElement>('img')!;
  stage.addEventListener('click', () => {
    img.classList.remove('hit-flash');
    void img.offsetWidth;
    img.classList.add('hit-flash');
    window.setTimeout(() => img.classList.remove('hit-flash'), 160);
  });
  enemiesGrid.appendChild(card);
});

// 4. Upgraded Skill Icons Comparison (Old flat v1 SVG vs Final Style 1 B+ Gouache WebP Icons!)
const SKILL_NEW_ICONS: Record<string, { title: string; evo: string; note: string }> = {
  cat_claw: {
    title: '猫爪斩',
    evo: '大招：九尾星光爪',
    note: '三道粉金斜劈光刃，彻底告别静态肉垫'
  },
  bear_paw: {
    title: '熊掌拍',
    evo: '大招：蜂蜜大地震',
    note: '毛绒大熊拳俯冲重砸 + 裂地金波与蜂蜜水花'
  },
  carrot_split: {
    title: '飞萝卜',
    evo: '大招：飞天萝卜雨',
    note: '大萝卜领飞 + 扇形裂变双小萝卜彗星尾'
  },
  dog_swirl: {
    title: '旋风骨',
    evo: '大招：彩虹旋风骨',
    note: '纯双骨高速飞旋 + 天青魔法旋风闭环'
  }
};

const skillCompareGrid = document.getElementById('skill-compare-grid')!;
ACTIVE_SKILL_ORDER.forEach((id) => {
  const def = ACTIVE_SKILLS[id];
  const info = SKILL_NEW_ICONS[id];
  const card = document.createElement('article');
  card.className = 'compare-card';
  card.innerHTML = `
    <div class="compare-head">
      <h3>${info.title}</h3>
      <span class="compare-evo">${info.evo}</span>
    </div>
    <div class="compare-visuals">
      <div class="icon-col">
        <div class="old-circle" style="background:${def.badgeBg}">${uiIcon(id)}</div>
        <span class="icon-col-label">旧版扁平</span>
      </div>
      <div class="compare-arrow">→</div>
      <div class="icon-col">
        <div class="new-circle" style="background:${def.badgeBg}">
          ${paintedIconHtml(id, info.title)}
        </div>
        <span class="icon-col-label">定稿 · 样式 1</span>
      </div>
    </div>
    <div class="hud-preview-strip">
      <span>42px 实战槽位：${info.note}</span>
      <div class="mini-hud-medallion" style="background:${def.badgeBg}">
        ${paintedIconHtml(id, info.title)}
      </div>
    </div>
  `;
  skillCompareGrid.appendChild(card);
});

// Passive props family (all 5 real Style 1 B+ Gouache WebP icons inside rounded-square charm frames!)
const passiveGrid = document.getElementById('passive-grid')!;
passiveGrid.innerHTML = PASSIVE_ORDER.map((pid) => {
  const p = PASSIVES[pid];
  return `
    <div class="passive-card">
      <div class="passive-icon-wrap" style="background:${p.badgeBg}">${paintedIconHtml(pid, p.name)}</div>
      <div>
        <div class="passive-title">${p.name}</div>
        <div class="passive-desc">${p.desc}</div>
      </div>
    </div>
  `;
}).join('');

// 5. Ground Drops Specimen (renders real procedural high-visibility sprites from storybookArt.ts!)
const artAssets = createStorybookAssets();
const DROPS = [
  { name: '天青经验钻', desc: '基础小怪掉落，粗白贴纸外边 + 青蓝光晕', sprite: artAssets.gemCyan },
  { name: '金星经验豆', desc: '高速毛球兔掉落，双倍经验 + 暖金星芒', sprite: artAssets.gemGold },
  { name: '粉晶大宝石', desc: '精英与高阶怪掉落，四倍经验 + 樱粉晶芒', sprite: artAssets.gemPink },
  { name: '全屏星光磁铁', desc: '奶油圆章 + 垂直青光柱 + 离屏方向气泡', sprite: artAssets.itemMagnet },
  { name: '草坪回血红心', desc: '奶油圆章 + 垂直粉光柱 + 离屏方向气泡', sprite: artAssets.itemHeart },
  { name: '魔法木宝箱', desc: '皇冠精英掉落 + 黄金光柱 + 老虎机连抽大奖', imgSrc: './sprites/item_chest.webp' }
];

const dropsGrid = document.getElementById('drops-grid')!;
DROPS.forEach((d) => {
  const card = document.createElement('div');
  card.className = 'drop-card';
  const stage = document.createElement('div');
  stage.className = 'drop-stage';
  const img = document.createElement('img');
  if ('imgSrc' in d && d.imgSrc) {
    img.src = d.imgSrc;
    img.style.width = '78px';
    img.style.height = '78px';
    img.style.objectFit = 'contain';
  } else if ('sprite' in d && d.sprite) {
    img.src = d.sprite.canvas.toDataURL();
    img.style.width = `${Math.round(d.sprite.w * 1.45)}px`;
    img.style.height = `${Math.round(d.sprite.h * 1.45)}px`;
  }
  img.alt = d.name;
  stage.appendChild(img);

  const meta = document.createElement('div');
  meta.className = 'drop-meta';
  meta.innerHTML = `<h4>${d.name}</h4><p>${d.desc}</p>`;

  card.appendChild(stage);
  card.appendChild(meta);
  dropsGrid.appendChild(card);
});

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

  // Override logical viewport slightly for the 9:11 lab window so everything frames nicely
  (labEngine as unknown as { viewW: number }).viewW = 420;
  (labEngine as unknown as { viewH: number }).viewH = 510;
  labEngine.enterVfxSandbox();

  // Preload all 4 hero sprites for live swapping in the VFX Lab!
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

  void loadHandPaintedSprites(labAssets).then(() => {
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

  // Speed toggle
  document.querySelectorAll<HTMLButtonElement>('.speed-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      timeScale = Number(btn.dataset.speed ?? '1');
      document.querySelectorAll('.speed-btn').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  // Hero switcher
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

  // Motion state switcher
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

  // Skill & Evolution triggers
  document.querySelectorAll<HTMLButtonElement>('.lab-btn[data-skill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sk = btn.dataset.skill as ActiveSkillId;
      const evo = btn.dataset.evo === '1';
      labEngine.triggerSandboxSkill(sk, evo);
      nowLabel.textContent = `点播特效：${evo ? ACTIVE_SKILLS[sk].evoName : ACTIVE_SKILLS[sk].name}`;
    });
  });

  // Boss & Reset buttons
  document.getElementById('lab-boss-btn')?.addEventListener('click', () => {
    labEngine.triggerSandboxBossSlam();
    nowLabel.textContent = '点播特效：菇王红圈蓄力重砸 + 紫色孢子弹幕';
  });
  document.getElementById('lab-reset-btn')?.addEventListener('click', () => {
    labEngine.dogOrbit.count = 0;
    labEngine.respawnSandboxTargets();
    nowLabel.textContent = `已重置草坪假人 · ${heroNames[currentHero]}`;
  });

  // Chest Slot-Machine Demo Modal (1 / 3 / 5 draws!)
  const chestBackdrop = document.getElementById('bible-chest-modal')!;
  const chestTitle = document.getElementById('bible-chest-title')!;
  const chestSub = document.getElementById('bible-chest-sub')!;
  const slotStage = document.getElementById('bible-slot-stage')!;
  const slotIcon = document.getElementById('bible-slot-icon')!;
  const slotName = document.getElementById('bible-slot-name')!;
  const rewardsBox = document.getElementById('bible-chest-rewards')!;
  const closeBtn = document.getElementById('bible-chest-close')!;
  let demoSlotTimer: number | null = null;

  const samplePool: Array<{
    key: ActiveSkillId | PassiveId;
    title: string;
    sub: string;
    bg: string;
    isPassive: boolean;
    isEvo?: boolean;
  }> = [
    { key: 'cat_claw', title: '九尾星光爪', sub: '超武觉醒', bg: '#ffd6e8', isPassive: false, isEvo: true },
    { key: 'bear_paw', title: '熊掌拍', sub: 'Lv.2 → Lv.3', bg: '#ffefc2', isPassive: false },
    { key: 'dog_swirl', title: '旋风骨', sub: 'Lv.1 → Lv.2', bg: '#d2f5ff', isPassive: false },
    { key: 'carrot_split', title: '飞萝卜', sub: 'Lv.3 → Lv.4', bg: '#ffe2cc', isPassive: false },
    { key: 'haste', title: '猫薄荷', sub: '冷却缩短 12%', bg: '#dff7dc', isPassive: true },
    { key: 'area', title: '蜂蜜罐', sub: '攻击范围 +15%', bg: '#fff0c4', isPassive: true },
    { key: 'swift', title: '小跑鞋', sub: '移速 +10%', bg: '#d6f4ff', isPassive: true },
    { key: 'multishot', title: '幸运草', sub: '弹幕数量 +1', bg: '#dcf8dd', isPassive: true },
    { key: 'magnet', title: '招财铃', sub: '吸豆范围 +35%', bg: '#ece0ff', isPassive: true }
  ];

  function openDemoChest(count: number): void {
    labEngine.sound.unlock();
    const picked = [...samplePool].sort(() => Math.random() - 0.5).slice(0, count);
    chestTitle.textContent = count >= 5 ? '五连超级大奖！！' : count >= 3 ? '三连幸运大奖！' : '魔法木宝箱！';
    chestSub.textContent = '幸运轮盘加速旋转中...';
    slotStage.classList.remove('hidden');
    rewardsBox.classList.add('hidden');
    closeBtn.classList.add('hidden');
    chestBackdrop.classList.remove('hidden');

    if (demoSlotTimer !== null) window.clearTimeout(demoSlotTimer);
    let step = 0;
    const total = 12;
    const tick = () => {
      const cur = step === total - 1 ? picked[0] : samplePool[step % samplePool.length];
      slotIcon.innerHTML = paintedIconHtml(cur.key, cur.title);
      slotName.textContent = cur.title;
      labEngine.sound.playSlotTick(step);
      step++;
      if (step < total) {
        demoSlotTimer = window.setTimeout(tick, Math.round(50 + Math.pow(step / total, 2) * 130));
      } else {
        demoSlotTimer = window.setTimeout(() => {
          labEngine.sound.playChestJackpot();
          slotStage.classList.add('hidden');
          chestSub.textContent = `恭喜开出 ${count} 项萌宠祝福！（${count >= 4 ? '双列紧凑一屏全览' : '经典卡片排版'}）`;
          rewardsBox.classList.toggle('is-grid', count >= 4);
          rewardsBox.innerHTML = picked
            .map(
              (r) => `
            <div class="b-reward-card ${r.isEvo ? 'is-evo' : ''}">
              <div class="b-reward-icon ${r.isPassive ? 'is-passive' : ''}" style="background:${r.bg}">
                ${paintedIconHtml(r.key, r.title)}
              </div>
              <div>
                <div class="b-reward-title">${r.title}</div>
                <div class="b-reward-sub">${r.sub}</div>
              </div>
            </div>
          `
            )
            .join('');
          rewardsBox.classList.remove('hidden');
          closeBtn.classList.remove('hidden');
        }, 220);
      }
    };
    tick();
  }

  document.querySelectorAll<HTMLButtonElement>('.lab-btn-chest').forEach((btn) => {
    btn.addEventListener('click', () => openDemoChest(Number(btn.dataset.chest ?? '1')));
  });
  closeBtn.addEventListener('click', () => chestBackdrop.classList.add('hidden'));
  chestBackdrop.addEventListener('click', (e) => {
    if (e.target === chestBackdrop) chestBackdrop.classList.add('hidden');
  });

  // Live animation loop for the VFX Sandbox Canvas
  let last = performance.now();
  function frame(now: number): void {
    const dt = ((now - last) / 1000) * timeScale;
    last = now;
    labEngine.updateSandbox(dt);
    labRenderer.render(vfxCtx, labEngine);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
initVfxLab();
