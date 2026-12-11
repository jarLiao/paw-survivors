import './chestRoulette.css';
import { SoundFX } from './audio';
import { ChestTier } from './types';
import { uiIcon, UiIconName } from './uiIcons';
import { isPaintedIconKey, paintedIconHtml } from './upgradedSkillIcons';

export type RouletteRarity = 'common' | 'rare' | 'evo';

export interface RouletteRewardItem {
  iconKey: UiIconName;
  title: string;
  /** Short level/tag line (e.g. "Lv.2 → Lv.3" or "魔法进化") */
  subtitle: string;
  /** Real gameplay effect shown right on the locked reward chip (e.g. "冷却缩短 12%") */
  effectText: string;
  badgeBg: string;
  isPassive: boolean;
  isEvo?: boolean;
  rarity: RouletteRarity;
}

export interface RoulettePoolTile {
  iconKey: UiIconName;
  title: string;
  badgeBg: string;
  isPassive: boolean;
  rarity: RouletteRarity;
}

export interface RouletteMountOptions {
  tier: ChestTier;
  rewards: RouletteRewardItem[];
  /** Real candidate pool from the player's current unmaxed skills/passives + ready/teaser Evos */
  candidatePool?: RoulettePoolTile[];
  sound: SoundFX;
  modalBoxEl: HTMLElement;
  reelsContainer: HTMLElement;
  subLabelEl: HTMLElement;
  critBannerEl: HTMLElement;
  skipHintEl: HTMLElement;
  onComplete: () => void;
}

const FALLBACK_POOL: RoulettePoolTile[] = [
  { iconKey: 'cat_claw', title: '猫爪斩', badgeBg: '#ffd6e8', isPassive: false, rarity: 'common' },
  { iconKey: 'bear_paw', title: '熊掌拍', badgeBg: '#ffefc2', isPassive: false, rarity: 'common' },
  { iconKey: 'dog_swirl', title: '旋风骨', badgeBg: '#d2f5ff', isPassive: false, rarity: 'common' },
  { iconKey: 'carrot_split', title: '飞萝卜', badgeBg: '#ffe2cc', isPassive: false, rarity: 'common' },
  { iconKey: 'haste', title: '猫薄荷', badgeBg: '#dff7dc', isPassive: true, rarity: 'common' },
  { iconKey: 'area', title: '蜂蜜罐', badgeBg: '#fff0c4', isPassive: true, rarity: 'rare' },
  { iconKey: 'swift', title: '小跑鞋', badgeBg: '#d6f4ff', isPassive: true, rarity: 'common' },
  { iconKey: 'multishot', title: '幸运草', badgeBg: '#dcf8dd', isPassive: true, rarity: 'rare' },
  { iconKey: 'magnet', title: '招财铃', badgeBg: '#ece0ff', isPassive: true, rarity: 'common' },
  { iconKey: 'cat_claw', title: '九尾星光爪', badgeBg: '#ffd6e8', isPassive: false, rarity: 'evo' },
  { iconKey: 'bear_paw', title: '蜂蜜大地震', badgeBg: '#ffefc2', isPassive: false, rarity: 'evo' }
];

function renderIcon(key: UiIconName, alt: string): string {
  if (key === 'snack') {
    return `<img src="./sprites/item_heart.webp" alt="${alt}" class="painted-icon-img" decoding="async" />`;
  }
  return isPaintedIconKey(key) ? paintedIconHtml(key, alt) : uiIcon(key);
}

function getLayoutMetrics(laneCount: number): { cellH: number; vpH: number; cls: string } {
  if (laneCount >= 4) return { cellH: 56, vpH: 146, cls: 'lanes-5' };
  if (laneCount >= 3) return { cellH: 64, vpH: 162, cls: 'lanes-3' };
  return { cellH: 78, vpH: 184, cls: 'lanes-1' };
}

function rarityLabel(r: RouletteRarity): string {
  return r === 'evo' ? '魔法进化' : r === 'rare' ? '稀有' : '祝福';
}

interface PhysicalLane {
  index: number;
  colEl: HTMLElement;
  viewport: HTMLElement;
  strip: HTMLElement;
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
 * Integrated Storybook Wooden-Gold Arcade Slot Machine Controller!
 * - Unified side-by-side drum cabinet for 1 / 3 / 5 lanes (ZERO nested black boxes!)
 * - Pure unframed icon strips (uses our Option D wooden-bezel icons directly!)
 * - True unhurried arcade pacing: 0.65s chest shake -> brisk cruise -> long dramatic tick-by-tick deceleration -> overshoot spring lock
 * - Staggered left-to-right wave cadence + bottom live loot summary shelf that reveals each prize as its column locks!
 * - Anti-misclick 2-stage skip (1st tap = 2.6x speed-up, 2nd tap = instant lock all)
 */
export class MultiLaneRoulette {
  private rafId: number | null = null;
  private timers: number[] = [];
  private finished = false;
  private speedMult = 1.0;
  private skipStage: 0 | 1 = 0;
  private lastClickAudioAt = 0;

  private modalBoxEl: HTMLElement | null = null;
  private confettiLayer: HTMLElement | null = null;
  private flashOverlay: HTMLElement | null = null;
  private activeTapNodes: HTMLElement[] = [];
  private tapHandler: ((e: Event) => void) | null = null;

  stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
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
        'is-climax-spotlight',
        'fx-shake-soft',
        'fx-shake-heavy'
      );
    }
    this.confettiLayer?.remove();
    this.confettiLayer = null;
    this.flashOverlay?.remove();
    this.flashOverlay = null;
    this.modalBoxEl = null;
  }

  private ensureFxLayers(modalBox: HTMLElement): void {
    modalBox.classList.add('chest-modal-host');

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
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const dist = 44 + Math.random() * 88;
      const tx = Math.cos(angle) * dist;
      const ty = Math.sin(angle) * dist - 24;
      const color = palette[i % palette.length];
      p.style.left = `${ox}px`;
      p.style.top = `${oy}px`;
      p.style.background = color;
      p.style.color = color;
      p.style.setProperty('--tx', `${tx.toFixed(1)}px`);
      p.style.setProperty('--ty', `${ty.toFixed(1)}px`);
      p.style.setProperty('--rot', `${Math.round((Math.random() - 0.5) * 520)}deg`);
      p.style.setProperty('--dur', `${(0.58 + Math.random() * 0.32).toFixed(2)}s`);
      this.confettiLayer.appendChild(p);
      window.setTimeout(() => p.remove(), 950);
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
    const evoTeasers = safePool.filter((t) => t.rarity === 'evo');
    const rareTeasers = safePool.filter((t) => t.rarity === 'rare' || t.rarity === 'evo');
    const teaserPick = (): RoulettePoolTile => {
      const src = evoTeasers.length > 0 ? evoTeasers : rareTeasers.length > 0 ? rareTeasers : FALLBACK_POOL.slice(-2);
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

    // Deliberate Near-Miss right before target (slides cleanly past center payline during slow tail!)
    if (targetIdx + 1 < totalCells) {
      let near = teaserPick();
      if (near.iconKey === targetTile.iconKey && near.rarity === targetTile.rarity && rareTeasers.length > 1) {
        near = rareTeasers.find((t) => t.iconKey !== targetTile.iconKey) ?? near;
      }
      tiles[targetIdx + 1] = near;
    }
    if (targetIdx - 1 >= 0) {
      const above = rareTeasers.length > 0 ? rareTeasers[Math.floor(Math.random() * rareTeasers.length)] : teaserPick();
      tiles[targetIdx - 1] = above;
    }

    // Mid-spin glimpse of winning icon + early teaser
    const midIdx = Math.min(totalCells - 4, Math.max(targetIdx + 6, Math.floor(totalCells * 0.54)));
    tiles[midIdx] = targetTile;
    const earlyIdx = Math.min(totalCells - 5, Math.max(targetIdx + 10, Math.floor(totalCells * 0.78)));
    tiles[earlyIdx] = teaserPick();

    return tiles;
  }

  start(opts: RouletteMountOptions): void {
    this.stop();
    this.finished = false;
    this.speedMult = 1.0;
    this.skipStage = 0;

    const { tier, sound, modalBoxEl, reelsContainer, subLabelEl, critBannerEl, skipHintEl, onComplete } = opts;
    this.modalBoxEl = modalBoxEl;
    this.ensureFxLayers(modalBoxEl);

    // Climax auto-ordering: place highest rarity (Evo -> Rare -> Common) into the FINAL rightmost column!
    const rarityRank: Record<RouletteRarity, number> = { common: 0, rare: 1, evo: 2 };
    const ordered = [...opts.rewards];
    let bestIdx = 0;
    for (let i = 1; i < ordered.length; i++) {
      if (rarityRank[ordered[i].rarity] >= rarityRank[ordered[bestIdx].rarity]) {
        bestIdx = i;
      }
    }
    if (bestIdx !== ordered.length - 1 && rarityRank[ordered[bestIdx].rarity] > 0) {
      const [climaxItem] = ordered.splice(bestIdx, 1);
      ordered.push(climaxItem);
    }

    const totalCount = ordered.length;
    const baseLaneCount = tier === 'wood' ? 1 : tier === 'silver' ? 3 : 5;
    const isLuckyCrit = totalCount > baseLaneCount;
    const pool = opts.candidatePool && opts.candidatePool.length > 0 ? opts.candidatePool : FALLBACK_POOL;

    critBannerEl.classList.add('hidden');
    critBannerEl.textContent = '';
    skipHintEl.textContent = '轻点滚筒：2.5× 加速（再点直接全停）';
    skipHintEl.classList.remove('hidden', 'is-fast');

    const lanes: PhysicalLane[] = [];
    let preludeActive = true;
    let critExpanded = false;
    let phase2Scheduled = false;

    let drumTrackEl: HTMLElement | null = null;
    let summaryShelfEl: HTMLElement | null = null;

    const setLayoutClass = (count: number) => {
      reelsContainer.classList.remove('lanes-1', 'lanes-3', 'lanes-5', 'tier-wood', 'tier-silver', 'tier-gold');
      reelsContainer.classList.add(getLayoutMetrics(count).cls, `tier-${tier}`);
    };

    const mountCabinetShell = (count: number) => {
      setLayoutClass(count);
      reelsContainer.innerHTML = `
        <div class="slot-cabinet">
          <div class="slot-cabinet-rim">
            <div class="slot-shared-payline"></div>
            <div class="slot-drum-track"></div>
          </div>
        </div>
        <div class="slot-loot-summary"></div>
      `;
      drumTrackEl = reelsContainer.querySelector('.slot-drum-track');
      summaryShelfEl = reelsContainer.querySelector('.slot-loot-summary');
    };

    const positionStrip = (lane: PhysicalLane, k: number, blurPx: number) => {
      const y = lane.vpH / 2 - (k * lane.cellH + lane.cellH / 2);
      lane.strip.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
      lane.strip.style.filter = blurPx > 0.22 ? `blur(${blurPx.toFixed(2)}px)` : 'none';
    };

    const createPhysicalLane = (
      reward: RouletteRewardItem,
      index: number,
      layoutCount: number,
      durationSec: number,
      isClimax: boolean,
      animatePop: boolean
    ): PhysicalLane => {
      const { cellH, vpH } = getLayoutMetrics(layoutCount);
      const targetIdx = 2;
      // Richer physical tape length so the fast-to-slow deceleration reads as genuine slot momentum!
      const travelCells = Math.round(18 + durationSec * 6.8 + (isClimax ? 6 : 0));
      const totalCells = targetIdx + travelCells + 3;
      const startIdx = targetIdx + travelCells;
      const tiles = this.buildStripTiles(reward, pool, totalCells, targetIdx);

      const colEl = document.createElement('div');
      colEl.className = `reel-col spinning${animatePop ? ' lane-crit-pop' : ''}`;
      colEl.dataset.laneIndex = String(index);
      colEl.innerHTML = `
        <div class="reel-viewport" style="height:${vpH}px">
          <div class="reel-strip"></div>
        </div>
        <div class="reel-col-foot">
          <span class="reel-col-tag">${layoutCount === 1 ? '幸运滚轮' : `#${index + 1}`}</span>
        </div>
      `;

      const strip = colEl.querySelector('.reel-strip') as HTMLElement;
      strip.innerHTML = tiles
        .map(
          (t) => `
          <div class="reel-cell cell-${t.rarity}" style="height:${cellH}px">
            <div class="reel-cell-orb ${t.isPassive ? 'is-passive' : ''}">
              ${renderIcon(t.iconKey, t.title)}
            </div>
          </div>
        `
        )
        .join('');

      drumTrackEl?.appendChild(colEl);

      // Corresponding bottom loot chip (starts veiled while spinning, pops open with crisp effect when column locks!)
      const lootChip = document.createElement('div');
      lootChip.className = `slot-loot-chip is-pending rarity-${reward.rarity}`;
      lootChip.innerHTML = `
        <div class="slot-loot-icon">${renderIcon(reward.iconKey, reward.title)}</div>
        <div class="slot-loot-text">
          <div class="slot-loot-head">
            <span class="slot-loot-title">${reward.title}</span>
            <span class="slot-loot-badge rarity-${reward.rarity}">${rarityLabel(reward.rarity)}</span>
          </div>
          <div class="slot-loot-effect">${reward.effectText}</div>
        </div>
      `;
      summaryShelfEl?.appendChild(lootChip);

      const lane: PhysicalLane = {
        index,
        colEl,
        viewport: colEl.querySelector('.reel-viewport') as HTMLElement,
        strip,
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

      positionStrip(lane, startIdx, 0);
      return lane;
    };

    const lockPhysicalLane = (lane: PhysicalLane, playFx: boolean) => {
      if (lane.locked) return;
      lane.locked = true;
      positionStrip(lane, lane.targetIdx, 0);

      const r = lane.reward;
      lane.colEl.classList.remove('spinning', 'climax-spotlight');
      lane.colEl.classList.add('locked', `rarity-${r.rarity}`);
      if (r.isEvo) lane.colEl.classList.add('is-evo');

      const footTag = lane.colEl.querySelector('.reel-col-tag');
      if (footTag) footTag.textContent = r.title;

      lane.lootChip.classList.remove('is-pending');
      lane.lootChip.classList.add('is-revealed');

      if (lane.spotlightTriggered && this.modalBoxEl) {
        this.modalBoxEl.classList.remove('is-climax-spotlight');
      }

      if (playFx) {
        sound.playReelLock(lane.index, r.rarity);
        if (r.rarity === 'evo') {
          this.triggerWhiteFlash();
          this.triggerModalShake(true);
          this.burstConfetti(lane.viewport, 26, ['#ff5ca8', '#ffe14d', '#54e2ff', '#ffffff', '#b88aff']);
        } else if (r.rarity === 'rare') {
          this.triggerModalShake(false);
          this.burstConfetti(lane.viewport, 14, ['#54e2ff', '#ffd84d', '#ffffff']);
        } else {
          this.burstConfetti(lane.viewport, 6, ['#ffe184', '#fff7d6']);
        }
      }
    };

    const reflowExistingLanes = (newCount: number) => {
      const { cellH, vpH } = getLayoutMetrics(newCount);
      for (const lane of lanes) {
        lane.cellH = cellH;
        lane.vpH = vpH;
        lane.viewport.style.height = `${vpH}px`;
        lane.strip.querySelectorAll<HTMLElement>('.reel-cell').forEach((cell) => {
          cell.style.height = `${cellH}px`;
        });
        positionStrip(lane, lane.locked ? lane.targetIdx : lane.prevK, 0);
      }
    };

    const computeLaneDuration = (idx: number, count: number, isClimax: boolean): number => {
      // Unhurried arcade wave cadence: plenty of tension & clear tick-by-tick slowdown!
      if (count === 1) return isClimax ? 2.75 : 2.35;
      if (count === 3) {
        const base = [1.7, 2.55, 3.55][idx] ?? 3.55;
        return base + (isClimax ? 0.45 : 0);
      }
      const base = [1.45, 2.15, 2.9, 3.75, 4.75][idx] ?? 4.75;
      return base + (isClimax ? 0.55 : 0);
    };

    const spawnInitialLanes = () => {
      mountCabinetShell(baseLaneCount);
      const initialCount = Math.min(baseLaneCount, totalCount);
      for (let i = 0; i < initialCount; i++) {
        const isClimax = !isLuckyCrit && i === initialCount - 1 && (ordered[i].rarity !== 'common' || initialCount > 1);
        const dur = computeLaneDuration(i, initialCount, isClimax);
        lanes.push(createPhysicalLane(ordered[i], i, initialCount, dur, isClimax, false));
      }
    };

    const expandLuckyCritLanes = () => {
      if (critExpanded) return;
      critExpanded = true;
      sound.playChestCritExpand();
      this.triggerModalShake(false);
      setLayoutClass(totalCount);
      reflowExistingLanes(totalCount);

      critBannerEl.textContent = `✦ 幸运暴击！宝箱升级为 ${totalCount} 路连抽！ ✦`;
      critBannerEl.classList.remove('hidden');
      subLabelEl.textContent = '奇迹降临！追加滚筒全速启动...';

      const initialCount = lanes.length;
      const extraCount = totalCount - initialCount;
      for (let e = 0; e < extraCount; e++) {
        const laneIdx = initialCount + e;
        const isFinal = laneIdx === totalCount - 1;
        const isClimax = isFinal && (ordered[laneIdx].rarity !== 'common' || totalCount >= 3);
        const dur = 1.65 + e * 0.85 + (isClimax ? 0.5 : 0);
        lanes.push(createPhysicalLane(ordered[laneIdx], laneIdx, totalCount, dur, isClimax, true));
      }
    };

    const completeAll = (viaSkip: boolean) => {
      if (this.finished) return;
      this.finished = true;
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      for (const id of this.timers) window.clearTimeout(id);
      this.timers = [];
      modalBoxEl.classList.remove('is-prelude', 'is-prelude-pop', 'is-climax-spotlight');

      if (lanes.length === 0) spawnInitialLanes();
      if (isLuckyCrit && !critExpanded) {
        critExpanded = true;
        setLayoutClass(totalCount);
        reflowExistingLanes(totalCount);
        critBannerEl.textContent = `✦ 幸运暴击！宝箱升级为 ${totalCount} 路连抽！ ✦`;
        critBannerEl.classList.remove('hidden');
        for (let i = lanes.length; i < totalCount; i++) {
          lanes.push(createPhysicalLane(ordered[i], i, totalCount, 0.1, false, true));
        }
      }

      lanes.forEach((lane) => lockPhysicalLane(lane, false));

      const highestRarity: RouletteRarity = ordered.some((r) => r.rarity === 'evo')
        ? 'evo'
        : ordered.some((r) => r.rarity === 'rare')
          ? 'rare'
          : 'common';
      sound.playChestJackpot(highestRarity);
      if (highestRarity === 'evo') {
        this.triggerWhiteFlash();
        this.burstConfetti(reelsContainer, 24, ['#ff5ca8', '#ffe14d', '#54e2ff', '#ffffff']);
      }

      skipHintEl.classList.add('hidden');
      subLabelEl.textContent = viaSkip
        ? `已开启全部 ${totalCount} 项魔法收获！`
        : highestRarity === 'evo'
          ? `★ 超级好运！开出魔法进化等 ${totalCount} 项收获！`
          : `恭喜开出 ${totalCount} 项魔法收获！`;
      onComplete();
    };

    // Main rAF physics engine for all active lanes
    let lastTs = 0;
    const stepFrame = (ts: number) => {
      if (this.finished) return;
      if (lastTs === 0) lastTs = ts;
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;

      let allCurrentLocked = true;
      for (const lane of lanes) {
        if (lane.locked) continue;
        allCurrentLocked = false;
        lane.elapsedSec += dt * this.speedMult;
        const u = Math.min(1, lane.elapsedSec / lane.durationSec);

        // Trigger dramatic Climax Spotlight during final 1.1s of a Rare/Evo final column!
        const timeLeft = (lane.durationSec - lane.elapsedSec) / this.speedMult;
        if (
          lane.isClimax &&
          lane.reward.rarity !== 'common' &&
          !lane.spotlightTriggered &&
          timeLeft <= 1.15 &&
          u > 0.45 &&
          this.speedMult < 2.0
        ) {
          lane.spotlightTriggered = true;
          lane.colEl.classList.add('climax-spotlight');
          modalBoxEl.classList.add('is-climax-spotlight');
          sound.playClimaxTension();
          subLabelEl.textContent =
            lane.reward.rarity === 'evo' ? '✦ 终极魔法进化感应中... 屏住呼吸！ ✦' : '✦ 压轴珍宝慢放定格中... ✦';
        }

        // True Arcade Velocity Curve:
        // 0..0.32 brisk steady cruise -> 0.32..0.89 long quintic ease-out tail (clear tick-tick-tick!) -> 0.89..1.0 crisp overshoot spring!
        let k: number;
        const overshootTarget = lane.targetIdx - 0.25;
        const totalDist = lane.startIdx - overshootTarget;
        if (u <= 0.89) {
          const p = u / 0.89;
          // Blend cubic & quartic ease-out for a super authentic physical slot deceleration tail
          const ease = 1 - Math.pow(1 - p, 3.6);
          k = lane.startIdx - totalDist * ease;
        } else {
          const q = (u - 0.89) / 0.11;
          k = lane.targetIdx - 0.25 * Math.cos(q * Math.PI * 0.5) * (1 - q * 0.35);
        }

        const velCells = Math.abs(k - lane.prevK) / Math.max(0.004, dt);
        const blurPx = velCells > 10 ? Math.min(1.4, (velCells - 10) * 0.068) : 0;
        positionStrip(lane, k, blurPx);

        const curCell = Math.floor(k);
        if (curCell !== lane.lastTickCell) {
          lane.lastTickCell = curCell;
          const nowMs = performance.now();
          if (nowMs - this.lastClickAudioAt >= 36) {
            this.lastClickAudioAt = nowMs;
            sound.playReelClick(Math.min(1, velCells / 24));
          }
        }
        lane.prevK = k;

        if (u >= 1) {
          lockPhysicalLane(lane, true);
        }
      }

      if (allCurrentLocked && lanes.length > 0) {
        if (isLuckyCrit && !critExpanded) {
          if (!phase2Scheduled) {
            phase2Scheduled = true;
            const tid = window.setTimeout(() => {
              if (this.finished) return;
              expandLuckyCritLanes();
              lastTs = 0;
              this.rafId = requestAnimationFrame(stepFrame);
            }, 420);
            this.timers.push(tid);
          }
          return;
        }
        const tid = window.setTimeout(() => completeAll(false), 320);
        this.timers.push(tid);
        return;
      }

      this.rafId = requestAnimationFrame(stepFrame);
    };

    const startReelsRolling = () => {
      if (!preludeActive || this.finished) return;
      preludeActive = false;
      modalBoxEl.classList.remove('is-prelude', 'is-prelude-pop');
      subLabelEl.textContent =
        baseLaneCount === 5
          ? '皇家五路卷轴依次定格中...'
          : baseLaneCount === 3
            ? '星光三路卷轴依次定格中...'
            : '幸运滚轮转动中...';
      spawnInitialLanes();
      lastTs = 0;
      this.rafId = requestAnimationFrame(stepFrame);
    };

    // Anti-misclick 2-stage skip handler (1st tap = 2.6x speed-up; 2nd tap = instant finish!)
    this.tapHandler = (e: Event) => {
      e.stopPropagation();
      if (this.finished) return;
      if (preludeActive) {
        this.skipStage = 1;
        this.speedMult = 2.6;
        skipHintEl.textContent = '已 2.5× 加速！再点一次立即全停';
        skipHintEl.classList.add('is-fast');
        startReelsRolling();
        return;
      }
      if (this.skipStage === 0) {
        this.skipStage = 1;
        this.speedMult = 2.6;
        skipHintEl.textContent = '已 2.5× 加速！再点一次立即全停';
        skipHintEl.classList.add('is-fast');
        sound.playReelClick(1.0);
      } else {
        completeAll(true);
      }
    };
    this.activeTapNodes = [reelsContainer, skipHintEl];
    for (const el of this.activeTapNodes) {
      el.addEventListener('click', this.tapHandler);
    }

    // ==================== Phase 0: 0.65s Opening Chest Prelude ====================
    reelsContainer.innerHTML = '';
    setLayoutClass(baseLaneCount);
    modalBoxEl.classList.add('is-prelude');
    subLabelEl.textContent = '正在开启魔法宝箱...';

    const heroImg = modalBoxEl.querySelector<HTMLElement>('.chest-hero-img, .bible-chest-img') ?? modalBoxEl;
    const tierPalette =
      tier === 'gold'
        ? ['#ffe04d', '#ff6eb4', '#6eeeff', '#ffffff']
        : tier === 'silver'
          ? ['#6eeeff', '#dff9ff', '#ffffff', '#94b8ff']
          : ['#ffcf54', '#f59c42', '#fff4cc', '#ffffff'];

    [0, 120, 240, 360].forEach((ms, i) => {
      this.timers.push(
        window.setTimeout(() => {
          if (preludeActive && !this.finished) sound.playChestShake(i);
        }, ms)
      );
    });

    this.timers.push(
      window.setTimeout(() => {
        if (!preludeActive || this.finished) return;
        modalBoxEl.classList.add('is-prelude-pop');
        sound.playChestPop(tier);
        this.burstConfetti(heroImg, tier === 'gold' ? 20 : tier === 'silver' ? 14 : 10, tierPalette);
      }, 420)
    );

    this.timers.push(
      window.setTimeout(() => {
        startReelsRolling();
      }, 650)
    );
  }
}
