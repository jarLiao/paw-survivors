import './chestRoulette.css';
import { SoundFX } from './audio';
import { ChestTier, RarityTier } from './types';
import { uiIcon, UiIconName } from './uiIcons';
import { isPaintedIconKey, paintedIconHtml } from './upgradedSkillIcons';

export type RouletteRarity = RarityTier;

export interface RouletteRewardItem {
  iconKey: UiIconName;
  title: string;
  /** Short level/tag line (e.g. "Lv.2 → Lv.3" or "魔法进化") */
  subtitle: string;
  /** Compact level/tier badge displayed on the flying loot card */
  levelBadge: string;
  /** Full gameplay effect shown on full-width cards (1-lane / 3-lane / 5-lane bottom hero card) */
  effectText: string;
  /** Compact <=10.5 CJK-width effect shown on half-width 2-column cards (ZERO ellipsis!) */
  compactEffectText?: string;
  badgeBg: string;
  isPassive: boolean;
  isEvo?: boolean;
  isAurora?: boolean;
  rarity: RouletteRarity;
}

export interface RoulettePoolTile {
  iconKey: UiIconName;
  title: string;
  badgeBg: string;
  isPassive: boolean;
  rarity: RouletteRarity;
  levelBadge?: string;
}

export interface RouletteMountOptions {
  originalTier: ChestTier;
  finalTier: ChestTier;
  didUpgrade: boolean;
  rewards: RouletteRewardItem[];
  /** Real candidate pool from the player's current unmaxed skills/passives + Evo & Aurora teasers */
  candidatePool?: RoulettePoolTile[];
  sound: SoundFX;
  modalBoxEl: HTMLElement;
  reelsContainer: HTMLElement;
  subLabelEl: HTMLElement;
  critBannerEl: HTMLElement;
  skipHintEl: HTMLElement;
  chestImgEl?: HTMLImageElement | null;
  ribbonTextEl?: HTMLElement | null;
  onComplete: () => void;
}

const FALLBACK_POOL: RoulettePoolTile[] = [
  { iconKey: 'cat_claw', title: '猫爪斩', badgeBg: '#ffd6e8', isPassive: false, rarity: 'common' },
  { iconKey: 'bear_paw', title: '熊掌拍', badgeBg: '#ffefc2', isPassive: false, rarity: 'rare' },
  { iconKey: 'dog_swirl', title: '旋风骨', badgeBg: '#d2f5ff', isPassive: false, rarity: 'common' },
  { iconKey: 'carrot_split', title: '飞萝卜', badgeBg: '#ffe2cc', isPassive: false, rarity: 'rare' },
  { iconKey: 'haste', title: '猫薄荷', badgeBg: '#dff7dc', isPassive: true, rarity: 'common' },
  { iconKey: 'area', title: '蜂蜜罐', badgeBg: '#fff0c4', isPassive: true, rarity: 'epic' },
  { iconKey: 'swift', title: '小跑鞋', badgeBg: '#d6f4ff', isPassive: true, rarity: 'rare' },
  { iconKey: 'multishot', title: '幸运草', badgeBg: '#dcf8dd', isPassive: true, rarity: 'epic' },
  { iconKey: 'magnet', title: '招财铃', badgeBg: '#ece0ff', isPassive: true, rarity: 'common' },
  { iconKey: 'cat_claw', title: '九尾星光爪', badgeBg: '#ffd6e8', isPassive: false, rarity: 'legendary' },
  { iconKey: 'bear_paw', title: '蜂蜜大地震', badgeBg: '#ffefc2', isPassive: false, rarity: 'legendary' },
  { iconKey: 'cat_claw', title: '星虹风暴爪', badgeBg: '#ffe2f5', isPassive: false, rarity: 'aurora' }
];

const RARITY_RANK: Record<RouletteRarity, number> = {
  common: 0,
  rare: 1,
  epic: 2,
  legendary: 3,
  aurora: 4
};

function renderIcon(key: UiIconName, alt: string): string {
  if (key === 'snack') {
    return `<img src="./sprites/item_heart.webp" alt="${alt}" class="painted-icon-img" decoding="async" />`;
  }
  return isPaintedIconKey(key) ? paintedIconHtml(key, alt) : uiIcon(key);
}

function tierChestSrc(tier: ChestTier): string {
  if (tier === 'gold') return './sprites/chest_gold.webp';
  if (tier === 'silver') return './sprites/chest_silver.webp';
  return './sprites/chest_wood.webp';
}

function tierRibbonTitle(tier: ChestTier): string {
  if (tier === 'gold') return '皇家金宝箱 · 五连抽';
  if (tier === 'silver') return '星辉银宝箱 · 三连抽';
  return '魔法木宝箱 · 幸运转盘';
}

function getLayoutClass(laneCount: number): string {
  if (laneCount >= 4) return 'lanes-5';
  if (laneCount >= 3) return 'lanes-3';
  return 'lanes-1';
}

function computeCellHeight(vpH: number, laneCount: number): number {
  if (laneCount >= 4) return Math.round(vpH / 2.34);
  if (laneCount >= 3) return Math.round(vpH / 2.18);
  return Math.round(vpH / 1.88);
}

interface PhysicalLane {
  index: number;
  colEl: HTMLElement;
  viewport: HTMLElement;
  strip: HTMLElement;
  cells: HTMLElement[];
  jewelEl: HTMLElement;
  lootChip: HTMLElement;
  reward: RouletteRewardItem;
  cellH: number;
  vpH: number;
  startIdx: number;
  targetIdx: number;
  durationSec: number;
  elapsedSec: number;
  prevK: number;
  lastTickCell: number;
  locked: boolean;
  isClimax: boolean;
  spotlightTriggered: boolean;
}

/**
 * Option B Two-Act Razor-Sharp Hand-Painted Arcade Slot Machine!
 * - Equal-width horizontal lanes (1 / 3 / 5) with natural left-to-right climax ordering (highest prize on rightmost lane!)
 * - Vertical "middle big, top/bottom small" cylindrical drum scaling — center winning icon renders at 1:1 native Retina DPI (ZERO GPU blur!)
 * - On lock: integer pixel snap + pure 2D rendering + non-winning neighbors fade back + crisp rarity border + diagonal glossy sheen!
 * - Act 2: Cabinet smoothly resizes via native CSS layout width (NO blurry transform:scale!) + ResizeObserver keeps icons dead-center + flying loot cards!
 */
export class MultiLaneRoulette {
  private rafId: number | null = null;
  private timers: number[] = [];
  private activeAnims: Animation[] = [];
  private stage: 'prelude' | 'spinning' | 'flying' | 'done' = 'prelude';
  private speedMult = 1.0;
  private skipStage: 0 | 1 = 0;
  private lastClickAudioAt = 0;

  private modalBoxEl: HTMLElement | null = null;
  private confettiLayer: HTMLElement | null = null;
  private flashOverlay: HTMLElement | null = null;
  private sunburstLayer: HTMLElement | null = null;
  private activeTapNodes: HTMLElement[] = [];
  private tapHandler: ((e: Event) => void) | null = null;

  stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    for (const anim of this.activeAnims) {
      try {
        anim.cancel();
      } catch {
        // ignore
      }
    }
    this.activeAnims = [];
    for (const id of this.timers) window.clearTimeout(id);
    this.timers = [];

    for (const el of this.activeTapNodes) {
      if (this.tapHandler) el.removeEventListener('click', this.tapHandler);
    }
    this.activeTapNodes = [];
    this.tapHandler = null;

    if (this.modalBoxEl) {
      this.modalBoxEl.classList.remove(
        'is-prelude',
        'is-prelude-pop',
        'is-upgrading',
        'is-climax-spotlight',
        'is-reveal-phase',
        'is-jackpot-legendary',
        'is-jackpot-aurora',
        'fx-shake-soft',
        'fx-shake-heavy'
      );
    }
    this.confettiLayer?.remove();
    this.confettiLayer = null;
    this.flashOverlay?.remove();
    this.flashOverlay = null;
    this.sunburstLayer?.remove();
    this.sunburstLayer = null;
    this.modalBoxEl = null;
  }

  private ensureFxLayers(modalBox: HTMLElement): void {
    modalBox.classList.add('chest-modal-host');

    const raysClip = document.createElement('div');
    raysClip.className = 'slot-sunburst-clip';
    const rays = document.createElement('div');
    rays.className = 'slot-sunburst-rays';
    raysClip.appendChild(rays);
    const parentHost = modalBox.parentElement ?? modalBox;
    parentHost.insertBefore(raysClip, parentHost.firstChild);
    this.sunburstLayer = raysClip;

    const confetti = document.createElement('div');
    confetti.className = 'roulette-confetti-layer';
    modalBox.appendChild(confetti);
    this.confettiLayer = confetti;

    const flash = document.createElement('div');
    flash.className = 'roulette-flash-overlay';
    modalBox.appendChild(flash);
    this.flashOverlay = flash;
  }

  private burstConfetti(originEl: HTMLElement, count: number, palette: string[]): void {
    if (!this.confettiLayer || !this.modalBoxEl) return;
    const hostRect = this.modalBoxEl.getBoundingClientRect();
    const origRect = originEl.getBoundingClientRect();
    const ox = origRect.left - hostRect.left + origRect.width / 2;
    const oy = origRect.top - hostRect.top + origRect.height / 2;

    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = `r-confetti${i % 2 === 0 ? ' is-star' : ''}`;
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.48;
      const dist = 54 + Math.random() * 108;
      const tx = Math.cos(angle) * dist;
      const ty = Math.sin(angle) * dist - 30;
      const color = palette[i % palette.length];
      p.style.left = `${ox}px`;
      p.style.top = `${oy}px`;
      p.style.background = color;
      p.style.color = color;
      p.style.setProperty('--tx', `${tx.toFixed(1)}px`);
      p.style.setProperty('--ty', `${ty.toFixed(1)}px`);
      p.style.setProperty('--rot', `${Math.round((Math.random() - 0.5) * 560)}deg`);
      p.style.setProperty('--dur', `${(0.62 + Math.random() * 0.38).toFixed(2)}s`);
      this.confettiLayer.appendChild(p);
      window.setTimeout(() => p.remove(), 1050);
    }
  }

  private triggerModalShake(heavy: boolean): void {
    if (!this.modalBoxEl) return;
    const cls = heavy ? 'fx-shake-heavy' : 'fx-shake-soft';
    this.modalBoxEl.classList.remove('fx-shake-soft', 'fx-shake-heavy');
    void this.modalBoxEl.offsetWidth;
    this.modalBoxEl.classList.add(cls);
  }

  private triggerWhiteFlash(): void {
    if (!this.flashOverlay) return;
    this.flashOverlay.classList.remove('active');
    void this.flashOverlay.offsetWidth;
    this.flashOverlay.classList.add('active');
  }

  private buildStripTiles(
    reward: RouletteRewardItem,
    pool: RoulettePoolTile[],
    totalCells: number,
    targetIdx: number
  ): RoulettePoolTile[] {
    const safePool = pool.length > 0 ? pool : FALLBACK_POOL;
    const highTeasers = safePool.filter((t) => t.rarity === 'aurora' || t.rarity === 'legendary');
    const midTeasers = safePool.filter((t) => RARITY_RANK[t.rarity] >= 2);
    const teaserPick = (): RoulettePoolTile => {
      const src = highTeasers.length > 0 ? highTeasers : midTeasers.length > 0 ? midTeasers : FALLBACK_POOL.slice(-3);
      return src[Math.floor(Math.random() * src.length)];
    };

    const targetTile: RoulettePoolTile = {
      iconKey: reward.iconKey,
      title: reward.title,
      badgeBg: reward.badgeBg,
      isPassive: reward.isPassive,
      rarity: reward.rarity
    };

    const tiles: RoulettePoolTile[] = [];
    for (let i = 0; i < totalCells; i++) {
      let pick = safePool[Math.floor(Math.random() * safePool.length)];
      if (i > 0 && pick.iconKey === tiles[i - 1].iconKey && safePool.length > 1) {
        pick = safePool[(safePool.indexOf(pick) + 1) % safePool.length];
      }
      tiles.push(pick);
    }

    tiles[targetIdx] = targetTile;

    if (targetIdx + 1 < totalCells) {
      let near = teaserPick();
      if (near.iconKey === targetTile.iconKey && near.rarity === targetTile.rarity && midTeasers.length > 1) {
        near = midTeasers.find((t) => t.iconKey !== targetTile.iconKey) ?? near;
      }
      tiles[targetIdx + 1] = near;
    }
    if (targetIdx - 1 >= 0) {
      const above = midTeasers.length > 0 ? midTeasers[Math.floor(Math.random() * midTeasers.length)] : teaserPick();
      tiles[targetIdx - 1] = above;
    }

    const midIdx = Math.min(totalCells - 4, Math.max(targetIdx + 6, Math.floor(totalCells * 0.54)));
    tiles[midIdx] = targetTile;
    const earlyIdx = Math.min(totalCells - 5, Math.max(targetIdx + 10, Math.floor(totalCells * 0.78)));
    tiles[earlyIdx] = teaserPick();

    return tiles;
  }

  start(opts: RouletteMountOptions): void {
    this.stop();
    this.stage = 'prelude';
    this.speedMult = 1.0;
    this.skipStage = 0;

    const {
      originalTier,
      finalTier,
      didUpgrade,
      sound,
      modalBoxEl,
      reelsContainer,
      subLabelEl,
      critBannerEl,
      skipHintEl,
      chestImgEl,
      ribbonTextEl,
      onComplete
    } = opts;
    this.modalBoxEl = modalBoxEl;
    this.ensureFxLayers(modalBoxEl);

    // Classic left-to-right suspense order: sort ascending so highest rarity lands on the rightmost climax lane!
    const ordered = [...opts.rewards].sort((a, b) => RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity]);
    const laneCount = ordered.length;
    const pool = opts.candidatePool && opts.candidatePool.length > 0 ? opts.candidatePool : FALLBACK_POOL;

    critBannerEl.classList.add('hidden');
    critBannerEl.textContent = '';
    skipHintEl.textContent = '轻点机台：2.5× 加速（再点直接全停）';
    skipHintEl.classList.remove('hidden', 'is-fast');

    if (chestImgEl) chestImgEl.src = tierChestSrc(originalTier);
    if (ribbonTextEl) ribbonTextEl.textContent = tierRibbonTitle(originalTier);

    const lanes: PhysicalLane[] = [];
    let cabinetStageEl: HTMLElement | null = null;
    let reelWindowEl: HTMLElement | null = null;
    let leverEl: HTMLElement | null = null;
    let drumTrackEl: HTMLElement | null = null;
    let jewelsRowEl: HTMLElement | null = null;
    let summaryShelfEl: HTMLElement | null = null;

    const mountCabinetShell = () => {
      reelsContainer.classList.remove('lanes-1', 'lanes-3', 'lanes-5', 'tier-wood', 'tier-silver', 'tier-gold');
      reelsContainer.classList.add(getLayoutClass(laneCount), `tier-${finalTier}`);

      reelsContainer.innerHTML = `
        <div class="slot-cabinet-wrap">
          <div class="slot-cabinet-stage">
            <div class="slot-reel-window">
              <div class="slot-shared-payline"></div>
              <div class="slot-drum-track"></div>
              <div class="slot-payline-pointers" aria-hidden="true"></div>
            </div>
            <img class="slot-cabinet-frame" src="./sprites/ui_slot_cabinet.webp" alt="手绘木雕老虎机框" decoding="async" />
            <div class="slot-bulb-shimmer" aria-hidden="true"></div>
            <div class="slot-tray-jewels"></div>
            <img class="slot-pull-lever" src="./sprites/ui_slot_lever.webp" alt="黄金拉杆" decoding="async" />
          </div>
        </div>
        <div class="slot-loot-summary is-hidden-act1"></div>
      `;

      cabinetStageEl = reelsContainer.querySelector('.slot-cabinet-stage');
      reelWindowEl = reelsContainer.querySelector('.slot-reel-window');
      leverEl = reelsContainer.querySelector('.slot-pull-lever');
      drumTrackEl = reelsContainer.querySelector('.slot-drum-track');
      jewelsRowEl = reelsContainer.querySelector('.slot-tray-jewels');
      summaryShelfEl = reelsContainer.querySelector('.slot-loot-summary');
    };

    /**
     * Positions strip & applies crisp 2D vertical drum scaling:
     * - Center payline = 1.00 native Retina sharpness (NEVER upscaled blurry!)
     * - Upper/lower neighbors = 0.66x visibly smaller (vertical "middle big, top/bottom small")
     * - When locked: exact integer Y snap + pure 2D none transform on winner + subtle fade on neighbors!
     */
    const positionStrip = (lane: PhysicalLane, k: number, blurPx: number, isLockedSnap = false) => {
      const rawY = lane.vpH / 2 - (k * lane.cellH + lane.cellH / 2);
      if (isLockedSnap) {
        const snapY = Math.round(rawY);
        lane.strip.style.willChange = 'auto';
        lane.strip.style.filter = 'none';
        lane.strip.style.transform = `translateY(${snapY}px)`;
      } else {
        lane.strip.style.transform = `translate3d(0, ${rawY.toFixed(2)}px, 0)`;
        lane.strip.style.filter = blurPx > 0.28 ? `blur(${blurPx.toFixed(2)}px)` : 'none';
      }

      const centerI = Math.round(k);
      const lo = Math.max(0, centerI - 3);
      const hi = Math.min(lane.cells.length - 1, centerI + 3);
      for (let i = lo; i <= hi; i++) {
        const cell = lane.cells[i];
        if (isLockedSnap) {
          if (i === lane.targetIdx) {
            // 100% native crisp 2D pixels for the winning icon!
            cell.style.transform = 'none';
            cell.style.opacity = '1';
          } else {
            // Non-winning top/bottom neighbors gracefully step back so winner pops sharply!
            cell.style.transform = 'scale(0.66)';
            cell.style.opacity = '0.24';
          }
          continue;
        }
        const absD = Math.min(1.6, Math.abs(i - k));
        if (absD < 0.06) {
          cell.style.transform = 'none';
          cell.style.opacity = '1';
        } else {
          const sc = Math.max(0.56, 1 - absD * 0.34);
          const op = Math.max(0.36, 1 - absD * 0.44);
          cell.style.transform = `scale(${sc.toFixed(3)})`;
          cell.style.opacity = op.toFixed(2);
        }
      }
    };

    const syncMetricsToWindow = () => {
      if (!reelWindowEl || lanes.length === 0) return;
      const measuredH = Math.round(reelWindowEl.getBoundingClientRect().height);
      if (measuredH < 60) return;
      const newCellH = computeCellHeight(measuredH, laneCount);
      for (const lane of lanes) {
        if (lane.vpH === measuredH && lane.cellH === newCellH) continue;
        lane.vpH = measuredH;
        lane.cellH = newCellH;
        lane.viewport.style.height = `${measuredH}px`;
        for (const c of lane.cells) {
          c.style.height = `${newCellH}px`;
        }
        positionStrip(lane, lane.locked ? lane.targetIdx : lane.prevK, 0, lane.locked);
      }
    };

    const computeLaneDuration = (idx: number, count: number, isClimax: boolean, rarity: RouletteRarity): number => {
      const rarityExtra = rarity === 'aurora' ? 0.65 : rarity === 'legendary' ? 0.46 : isClimax ? 0.28 : 0;
      if (count === 1) return 2.15 + rarityExtra;
      if (count === 3) {
        const base = [1.45, 2.2, 3.15][idx] ?? 3.15;
        return base + rarityExtra;
      }
      const base = [1.2, 1.8, 2.45, 3.1, 4.05][idx] ?? 4.05;
      return base + rarityExtra;
    };

    const spawnAllLanes = () => {
      if (lanes.length > 0) return;
      mountCabinetShell();

      const measuredH = reelWindowEl ? Math.round(reelWindowEl.getBoundingClientRect().height) : 0;
      const vpH = Math.max(120, measuredH || 152);
      const cellH = computeCellHeight(vpH, laneCount);

      for (let i = 0; i < laneCount; i++) {
        const reward = ordered[i];
        const isClimax = i === laneCount - 1 && (RARITY_RANK[reward.rarity] >= 2 || laneCount >= 3);
        const durationSec = computeLaneDuration(i, laneCount, isClimax, reward.rarity);
        const targetIdx = 2;
        const travelCells = Math.round(18 + durationSec * 6.8 + (isClimax ? 6 : 0));
        const totalCells = targetIdx + travelCells + 3;
        const startIdx = targetIdx + travelCells;
        const tiles = this.buildStripTiles(reward, pool, totalCells, targetIdx);

        const colEl = document.createElement('div');
        colEl.className = 'reel-col spinning';
        colEl.dataset.laneIndex = String(i);
        colEl.innerHTML = `
          <div class="reel-viewport" style="height:${vpH}px">
            <div class="reel-strip"></div>
          </div>
        `;

        const strip = colEl.querySelector('.reel-strip') as HTMLElement;
        strip.innerHTML = tiles
          .map((t, cellIdx) => {
            const winnerCls = cellIdx === targetIdx ? ' is-winner' : '';
            return `
              <div class="reel-cell cell-${t.rarity}${winnerCls}" style="height:${cellH}px">
                <div class="reel-cell-orb ${t.isPassive ? 'is-passive' : ''}">
                  ${renderIcon(t.iconKey, t.title)}
                </div>
              </div>
            `;
          })
          .join('');

        const cells = Array.from(strip.querySelectorAll<HTMLElement>('.reel-cell'));
        drumTrackEl?.appendChild(colEl);

        const jewelEl = document.createElement('span');
        jewelEl.className = 'tray-jewel is-spinning';
        jewelEl.title = reward.title;
        jewelsRowEl?.appendChild(jewelEl);

        const isFullWidthCard = laneCount < 4 || (laneCount % 2 === 1 && i === laneCount - 1);
        const displayEffect = isFullWidthCard ? reward.effectText : reward.compactEffectText ?? reward.effectText;
        const lootChip = document.createElement('div');
        lootChip.className = `slot-loot-chip is-waiting-fly rarity-${reward.rarity}${isFullWidthCard ? ' is-full-card' : ''}`;
        lootChip.innerHTML = `
          <div class="slot-loot-revealed-body">
            <div class="slot-loot-icon rarity-${reward.rarity}">${renderIcon(reward.iconKey, reward.title)}</div>
            <div class="slot-loot-text">
              <div class="slot-loot-head">
                <span class="slot-loot-title">${reward.title}</span>
                <span class="slot-loot-lv rarity-${reward.rarity}">${reward.levelBadge}</span>
              </div>
              <div class="slot-loot-effect">${displayEffect}</div>
            </div>
          </div>
        `;
        summaryShelfEl?.appendChild(lootChip);

        const lane: PhysicalLane = {
          index: i,
          colEl,
          viewport: colEl.querySelector('.reel-viewport') as HTMLElement,
          strip,
          cells,
          jewelEl,
          lootChip,
          reward,
          cellH,
          vpH,
          startIdx,
          targetIdx,
          durationSec,
          elapsedSec: 0,
          prevK: startIdx,
          lastTickCell: Math.floor(startIdx),
          locked: false,
          isClimax,
          spotlightTriggered: false
        };
        positionStrip(lane, startIdx, 0, false);
        lanes.push(lane);
      }
    };

    const lockPhysicalLane = (lane: PhysicalLane, playFx: boolean) => {
      if (lane.locked) return;
      lane.locked = true;
      positionStrip(lane, lane.targetIdx, 0, true);

      const r = lane.reward;
      lane.colEl.classList.remove('spinning', 'climax-spotlight');
      lane.colEl.classList.add('locked', `rarity-${r.rarity}`);
      if (r.isEvo) lane.colEl.classList.add('is-evo');
      if (r.isAurora) lane.colEl.classList.add('is-aurora');

      lane.jewelEl.classList.remove('is-spinning');
      lane.jewelEl.classList.add('is-locked', `rarity-${r.rarity}`);

      if (lane.spotlightTriggered && this.modalBoxEl) {
        this.modalBoxEl.classList.remove('is-climax-spotlight');
      }

      if (playFx) {
        sound.playReelLock(lane.index, r.rarity);
        if (r.rarity === 'aurora') {
          this.triggerWhiteFlash();
          this.triggerModalShake(true);
          this.burstConfetti(lane.viewport, 36, ['#ff5ac8', '#ffe659', '#4ef0ff', '#a87bff', '#6bffb8', '#ffffff']);
        } else if (r.rarity === 'legendary') {
          this.triggerWhiteFlash();
          this.triggerModalShake(true);
          this.burstConfetti(lane.viewport, 26, ['#ffcf3b', '#ff78b8', '#fff5b0', '#ff942e']);
        } else if (r.rarity === 'epic') {
          this.triggerModalShake(false);
          this.burstConfetti(lane.viewport, 18, ['#c57aff', '#ff85d0', '#ffe378', '#ffffff']);
        } else if (r.rarity === 'rare') {
          this.triggerModalShake(false);
          this.burstConfetti(lane.viewport, 12, ['#4ad8ff', '#a8f0ff', '#ffffff']);
        } else {
          this.burstConfetti(lane.viewport, 6, ['#ffe184', '#fff7d6']);
        }
      }
    };

    const getHighestRarity = (): RouletteRarity => {
      let best: RouletteRarity = 'common';
      for (const r of ordered) {
        if (RARITY_RANK[r.rarity] > RARITY_RANK[best]) best = r.rarity;
      }
      return best;
    };

    const triggerJackpotAtmosphere = (highestRarity: RouletteRarity) => {
      sound.playChestJackpot(highestRarity);
      if (highestRarity === 'aurora') {
        modalBoxEl.classList.add('is-jackpot-aurora');
        this.triggerWhiteFlash();
        if (chestImgEl) chestImgEl.src = './sprites/chest_gold_open.webp';
        if (ribbonTextEl) ribbonTextEl.textContent = '★ 极光终极合体！ ★';
        this.burstConfetti(cabinetStageEl ?? reelsContainer, 24, [
          '#ff5ac8',
          '#ffe659',
          '#4ef0ff',
          '#a87bff',
          '#6bffb8',
          '#ffffff'
        ]);
      } else if (highestRarity === 'legendary' || finalTier === 'gold') {
        modalBoxEl.classList.add('is-jackpot-legendary');
        this.triggerWhiteFlash();
        if (chestImgEl) chestImgEl.src = './sprites/chest_gold_open.webp';
        if (ribbonTextEl) {
          ribbonTextEl.textContent = ordered.some((r) => r.isEvo) ? '★ 魔法进化降临！ ★' : '★ 幸运大满贯！ ★';
        }
        this.burstConfetti(cabinetStageEl ?? reelsContainer, 20, ['#ffd642', '#ff74b5', '#fff8c2', '#52e4ff']);
      } else if (highestRarity === 'epic') {
        modalBoxEl.classList.add('is-jackpot-legendary');
        if (chestImgEl && finalTier !== 'wood') chestImgEl.src = './sprites/chest_gold_open.webp';
        if (ribbonTextEl) ribbonTextEl.textContent = '✦ 史诗幸运收获！ ✦';
        this.burstConfetti(cabinetStageEl ?? reelsContainer, 14, ['#c57aff', '#ffe159', '#ffffff']);
      } else {
        if (ribbonTextEl) ribbonTextEl.textContent = '✦ 收获满满！ ✦';
      }
    };

    const finishAct2Now = (highestRarity: RouletteRarity, viaSkip: boolean) => {
      if (this.stage === 'done') return;
      this.stage = 'done';
      for (const id of this.timers) window.clearTimeout(id);
      this.timers = [];
      for (const anim of this.activeAnims) {
        try {
          anim.finish();
        } catch {
          // ignore
        }
      }
      this.activeAnims = [];
      skipHintEl.classList.add('hidden');
      syncMetricsToWindow();
      for (const lane of lanes) {
        const chip = lane.lootChip;
        chip.classList.remove('is-waiting-fly', 'is-flying-in');
        chip.classList.add('is-revealed');
        chip.style.willChange = 'auto';
        chip.style.opacity = '';
        chip.style.transform = '';
      }
      subLabelEl.textContent = viaSkip
        ? `已解锁全部 ${laneCount} 项魔法收获！`
        : highestRarity === 'aurora'
          ? '究极奇迹！双进化极光合体震撼觉醒！'
          : highestRarity === 'legendary'
            ? `★ 超级好运！斩获传说大奖等 ${laneCount} 项收获！`
            : `恭喜开出 ${laneCount} 项魔法收获！`;
      onComplete();
    };

    /**
     * Zero-Reflow 120fps Act 2 Transition (CSS FLIP + Batched Web Animations API):
     * 1. Measure Act-1 cabinet rect -> switch to final Act-2 native layout ONCE (zero per-frame width reflow!)
     * 2. FLIP-animate cabinet purely via GPU transform (scale + translate) for 320ms, settling at transform:none (100% Retina sharp!)
     * 3. Batch-measure all source reel -> destination card deltas ONCE -> launch cards via pure GPU WAAPI transform + opacity!
     */
    const enterAct2FlyOut = (instant: boolean) => {
      if (this.stage === 'flying' || this.stage === 'done') return;
      this.stage = 'flying';

      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      for (const id of this.timers) window.clearTimeout(id);
      this.timers = [];
      modalBoxEl.classList.remove('is-prelude', 'is-prelude-pop', 'is-upgrading', 'is-climax-spotlight');

      spawnAllLanes();
      lanes.forEach((lane) => lockPhysicalLane(lane, false));

      const highestRarity = getHighestRarity();

      // 1. FLIP First: measure Act-1 cabinet position BEFORE switching to final Act-2 native layout
      const firstRect = cabinetStageEl?.getBoundingClientRect() ?? null;

      // Apply final Act-2 layout ONCE (single layout pass, ZERO per-frame reflow!)
      summaryShelfEl?.classList.remove('is-hidden-act1');
      modalBoxEl.classList.add('is-reveal-phase');
      syncMetricsToWindow();

      triggerJackpotAtmosphere(highestRarity);

      if (instant) {
        finishAct2Now(highestRarity, true);
        return;
      }

      // 2. Batch-measure ALL card flight deltas ONCE while layout is at its exact final Act-2 resting coordinates!
      const flightDeltas = lanes.map((lane) => {
        const srcRect = lane.colEl.getBoundingClientRect();
        const dstRect = lane.lootChip.getBoundingClientRect();
        return {
          dx: srcRect.left + srcRect.width / 2 - (dstRect.left + dstRect.width / 2),
          dy: srcRect.top + srcRect.height / 2 - (dstRect.top + dstRect.height / 2)
        };
      });

      // 3. FLIP Last + Invert + Play: silky pure-GPU glide from old big size into exact new crisp resting layout!
      if (cabinetStageEl && firstRect) {
        const lastRect = cabinetStageEl.getBoundingClientRect();
        if (lastRect.width > 10) {
          const invScale = firstRect.width / lastRect.width;
          const invDx = firstRect.left + firstRect.width / 2 - (lastRect.left + lastRect.width / 2);
          const invDy = firstRect.top + firstRect.height / 2 - (lastRect.top + lastRect.height / 2);
          if (typeof cabinetStageEl.animate === 'function') {
            const cabAnim = cabinetStageEl.animate(
              [
                { transform: `translate3d(${invDx.toFixed(1)}px, ${invDy.toFixed(1)}px, 0) scale(${invScale.toFixed(3)})` },
                { transform: 'translate3d(0, 0, 0) scale(1)' }
              ],
              {
                duration: 320,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                fill: 'none'
              }
            );
            this.activeAnims.push(cabAnim);
          }
        }
      }

      skipHintEl.textContent = '轻点立刻展开全部奖励';
      skipHintEl.classList.remove('is-fast');
      subLabelEl.textContent = '战利品飞出展台中...';

      // Launch cards right AFTER the 320ms cabinet glide completes — ZERO competing animations, 100% silky GPU compositor flight!
      const startDelay = 340;
      const stepDelay = laneCount >= 5 ? 115 : 145;
      const flyDuration = 400;

      lanes.forEach((lane, seqIdx) => {
        const tId = window.setTimeout(() => {
          if (this.stage !== 'flying') return;
          const chip = lane.lootChip;
          const { dx, dy } = flightDeltas[seqIdx];

          chip.classList.remove('is-waiting-fly');
          chip.classList.add('is-revealed');
          chip.style.willChange = 'transform, opacity';

          if (typeof chip.animate === 'function') {
            const anim = chip.animate(
              [
                {
                  opacity: 0,
                  transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(0.32)`
                },
                {
                  opacity: 1,
                  transform: `translate3d(${(dx * 0.14).toFixed(1)}px, ${(dy * 0.14 - 6).toFixed(1)}px, 0) scale(1.03)`,
                  offset: 0.72
                },
                {
                  opacity: 1,
                  transform: 'translate3d(0, 0, 0) scale(1)'
                }
              ],
              {
                duration: flyDuration,
                easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                fill: 'none'
              }
            );
            anim.onfinish = () => {
              chip.style.willChange = 'auto';
            };
            this.activeAnims.push(anim);
          } else {
            chip.style.willChange = 'auto';
          }

          const r = lane.reward.rarity;
          if (r === 'aurora') {
            sound.playReelLock(seqIdx, 'aurora');
            this.burstConfetti(chip, 18, ['#ff5ac8', '#ffe659', '#4ef0ff', '#a87bff', '#6bffb8']);
          } else if (r === 'legendary') {
            sound.playReelLock(seqIdx, 'legendary');
            this.burstConfetti(chip, 14, ['#ffd642', '#ff78b8', '#fff5b0']);
          } else {
            sound.playReelClick(0.35 + seqIdx * 0.14);
          }
        }, startDelay + seqIdx * stepDelay);
        this.timers.push(tId);
      });

      const doneTimer = window.setTimeout(
        () => finishAct2Now(highestRarity, false),
        startDelay + (lanes.length - 1) * stepDelay + flyDuration + 80
      );
      this.timers.push(doneTimer);
    };

    let lastTs = 0;
    const stepFrame = (ts: number) => {
      if (this.stage !== 'spinning') return;
      if (lastTs === 0) lastTs = ts;
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;

      let allLocked = true;
      for (const lane of lanes) {
        if (lane.locked) continue;
        allLocked = false;
        lane.elapsedSec += dt * this.speedMult;
        const u = Math.min(1, lane.elapsedSec / lane.durationSec);

        const timeLeft = (lane.durationSec - lane.elapsedSec) / this.speedMult;
        if (
          lane.isClimax &&
          RARITY_RANK[lane.reward.rarity] >= 2 &&
          !lane.spotlightTriggered &&
          timeLeft <= 1.2 &&
          u > 0.42 &&
          this.speedMult < 2.0
        ) {
          lane.spotlightTriggered = true;
          lane.colEl.classList.add('climax-spotlight');
          modalBoxEl.classList.add('is-climax-spotlight');
          sound.playClimaxTension();
          subLabelEl.textContent =
            lane.reward.rarity === 'aurora'
              ? '✦ 压轴极光波动感应中... 屏住呼吸！ ✦'
              : lane.reward.rarity === 'legendary'
                ? '✦ 压轴鎏金传说大奖慢放定格中... ✦'
                : '✦ 压轴史诗珍宝即将揭晓... ✦';
        }

        let k: number;
        const overshootTarget = lane.targetIdx - 0.24;
        const totalDist = lane.startIdx - overshootTarget;
        if (u <= 0.89) {
          const p = u / 0.89;
          const ease = 1 - Math.pow(1 - p, 3.6);
          k = lane.startIdx - totalDist * ease;
        } else {
          const q = (u - 0.89) / 0.11;
          k = lane.targetIdx - 0.24 * Math.cos(q * Math.PI * 0.5) * (1 - q * 0.35);
        }

        const velCells = Math.abs(k - lane.prevK) / Math.max(0.004, dt);
        const blurPx = velCells > 12 ? Math.min(1.1, (velCells - 12) * 0.06) : 0;
        positionStrip(lane, k, blurPx, false);

        const curCell = Math.floor(k);
        if (curCell !== lane.lastTickCell) {
          lane.lastTickCell = curCell;
          const now = performance.now();
          if (now - this.lastClickAudioAt >= 36) {
            this.lastClickAudioAt = now;
            sound.playReelClick(Math.max(0, Math.min(1, velCells / 26)));
          }
        }
        lane.prevK = k;

        if (u >= 1) {
          lockPhysicalLane(lane, true);
        }
      }

      if (allLocked && lanes.length > 0) {
        const act2Timer = window.setTimeout(() => enterAct2FlyOut(false), 450);
        this.timers.push(act2Timer);
        return;
      }

      this.rafId = requestAnimationFrame(stepFrame);
    };

    const handleTap = () => {
      if (this.stage === 'done') return;
      if (this.stage === 'prelude') {
        enterAct2FlyOut(true);
        return;
      }
      if (this.stage === 'flying') {
        finishAct2Now(getHighestRarity(), true);
        return;
      }
      if (this.skipStage === 0) {
        this.skipStage = 1;
        this.speedMult = 2.6;
        sound.playReelClick(0.95);
        skipHintEl.textContent = '已开启 2.5× 极速，再点立刻全停！';
        skipHintEl.classList.add('is-fast');
      } else {
        enterAct2FlyOut(false);
      }
    };
    this.tapHandler = handleTap;
    this.activeTapNodes = [reelsContainer, skipHintEl];
    reelsContainer.addEventListener('click', handleTap);
    skipHintEl.addEventListener('click', handleTap);

    spawnAllLanes();

    modalBoxEl.classList.add('is-prelude');
    subLabelEl.textContent =
      originalTier === 'gold'
        ? '皇家金宝箱共鸣中，准备拉杆五连抽...'
        : originalTier === 'silver'
          ? '星辉银宝箱颤动中，准备拉杆三连抽...'
          : '魔法木宝箱蓄力中...';
    sound.playChestPop(originalTier);

    const launchSpin = () => {
      if (this.stage !== 'prelude') return;
      this.stage = 'spinning';
      modalBoxEl.classList.remove('is-prelude', 'is-upgrading');
      modalBoxEl.classList.add('is-prelude-pop');
      if (leverEl) {
        leverEl.classList.remove('is-lever-pulling');
        void leverEl.offsetWidth;
        leverEl.classList.add('is-lever-pulling');
      }
      sound.playLeverPull();
      subLabelEl.textContent =
        laneCount >= 5
          ? '五路皇家滚筒全速运转中...'
          : laneCount >= 3
            ? '三路星辉滚筒全速运转中...'
            : '幸运魔法滚筒高速运转中...';
      lastTs = 0;
      this.rafId = requestAnimationFrame(stepFrame);
    };

    if (didUpgrade) {
      const upgradeTimer = window.setTimeout(() => {
        if (this.stage !== 'prelude') return;
        modalBoxEl.classList.add('is-upgrading');
        sound.playChestCritExpand();
        this.triggerWhiteFlash();
        this.triggerModalShake(true);
        if (chestImgEl) chestImgEl.src = tierChestSrc(finalTier);
        if (ribbonTextEl) ribbonTextEl.textContent = `✦ 金光升阶 · ${finalTier === 'gold' ? '五连抽' : '三连抽'}！ ✦`;
        critBannerEl.textContent =
          finalTier === 'gold'
            ? '✦ 奇迹金光升阶！升级为【皇家金宝箱 · 五路连抽】！ ✦'
            : '✦ 幸运星光升阶！升级为【星辉银宝箱 · 三路连抽】！ ✦';
        critBannerEl.classList.remove('hidden');
        subLabelEl.textContent = '宝箱金光升阶成功！即将启动豪华机台...';
        if (chestImgEl) {
          this.burstConfetti(chestImgEl, 24, ['#ffd84d', '#54e2ff', '#ff78b8', '#ffffff']);
        }
        const launchTimer = window.setTimeout(launchSpin, 580);
        this.timers.push(launchTimer);
      }, 460);
      this.timers.push(upgradeTimer);
    } else {
      const launchTimer = window.setTimeout(launchSpin, 580);
      this.timers.push(launchTimer);
    }
  }
}
