import { SoundFX } from './audio';
import { ChestTier } from './types';
import { uiIcon, UiIconName } from './uiIcons';
import { isPaintedIconKey, paintedIconHtml } from './upgradedSkillIcons';

export interface RouletteRewardItem {
  iconKey: UiIconName;
  title: string;
  subtitle: string;
  badgeText?: string;
  badgeBg: string;
  accent?: string;
  isPassive: boolean;
  isEvo?: boolean;
}

export interface RouletteMountOptions {
  tier: ChestTier;
  rewards: RouletteRewardItem[];
  sound: SoundFX;
  reelsContainer: HTMLElement;
  subLabelEl: HTMLElement;
  critBannerEl: HTMLElement;
  skipHintEl: HTMLElement;
  onComplete: () => void;
}

const REEL_SPIN_POOL: Array<{ key: UiIconName; title: string; bg: string; isPassive: boolean }> = [
  { key: 'cat_claw', title: '猫爪斩', bg: '#ffd6e8', isPassive: false },
  { key: 'bear_paw', title: '熊掌拍', bg: '#ffefc2', isPassive: false },
  { key: 'dog_swirl', title: '旋风骨', bg: '#d2f5ff', isPassive: false },
  { key: 'carrot_split', title: '飞萝卜', bg: '#ffe2cc', isPassive: false },
  { key: 'haste', title: '猫薄荷', bg: '#dff7dc', isPassive: true },
  { key: 'area', title: '蜂蜜罐', bg: '#fff0c4', isPassive: true },
  { key: 'swift', title: '小跑鞋', bg: '#d6f4ff', isPassive: true },
  { key: 'multishot', title: '幸运草', bg: '#dcf8dd', isPassive: true },
  { key: 'magnet', title: '招财铃', bg: '#ece0ff', isPassive: true }
];

function renderIcon(key: UiIconName, alt: string): string {
  return isPaintedIconKey(key) ? paintedIconHtml(key, alt) : uiIcon(key);
}

/**
 * Shared 1-Lane / 3-Lane / 5-Lane (3+2) Multi-Reel Chest Roulette Controller!
 * Used identically by both the live game (`main.ts`) and the Art Bible VFX Lab (`art-bible.ts`).
 * Features:
 * - True independent 1 / 3 / 5 spinning reels matching Wood / Silver / Gold chests
 * - Automatic climax ordering (places any Super Evolution in the final lane!)
 * - Dramatic Lucky Crit lane expansion (e.g., Wood 1 -> 3 or Silver 3 -> 5 mid-spin!)
 * - Ascending pentatonic chime per lane lock + tap-anywhere fast-skip!
 */
export class MultiLaneRoulette {
  private timers: number[] = [];
  private finished = false;
  private skipHandler: (() => void) | null = null;
  private activeContainer: HTMLElement | null = null;

  stop(): void {
    for (const id of this.timers) window.clearTimeout(id);
    this.timers = [];
    if (this.activeContainer && this.skipHandler) {
      this.activeContainer.removeEventListener('click', this.skipHandler);
    }
    this.skipHandler = null;
    this.activeContainer = null;
  }

  start(opts: RouletteMountOptions): void {
    this.stop();
    this.finished = false;

    const { tier, sound, reelsContainer, subLabelEl, critBannerEl, skipHintEl, onComplete } = opts;

    // Climax ordering: move any Super Evolution reward to the final lane for maximum excitement!
    const ordered = [...opts.rewards];
    const evoIdx = ordered.findIndex((r) => r.isEvo);
    if (evoIdx >= 0 && evoIdx !== ordered.length - 1) {
      const [evoItem] = ordered.splice(evoIdx, 1);
      ordered.push(evoItem);
    }

    const totalCount = ordered.length;
    const baseLaneCount = tier === 'wood' ? 1 : tier === 'silver' ? 3 : 5;
    const isLuckyCrit = totalCount > baseLaneCount;

    critBannerEl.classList.add('hidden');
    critBannerEl.textContent = '';
    skipHintEl.classList.remove('hidden');
    subLabelEl.textContent =
      baseLaneCount === 5
        ? '五路豪华轮盘全速旋转中...'
        : baseLaneCount === 3
          ? '三路幸运轮盘全速旋转中...'
          : '幸运轮盘旋转中...';

    // Track per-lane DOM elements & lock state
    interface LaneUI {
      card: HTMLElement;
      iconWrap: HTMLElement;
      titleEl: HTMLElement;
      subEl: HTMLElement;
      reward: RouletteRewardItem;
      locked: boolean;
      spinStep: number;
    }

    const lanes: LaneUI[] = [];

    const setLayoutClass = (count: number) => {
      reelsContainer.classList.remove('lanes-1', 'lanes-3', 'lanes-5');
      reelsContainer.classList.add(count >= 4 ? 'lanes-5' : count >= 3 ? 'lanes-3' : 'lanes-1');
    };

    const createLaneCard = (reward: RouletteRewardItem, index: number, animatePop: boolean): LaneUI => {
      const card = document.createElement('div');
      card.className = `reel-lane spinning${animatePop ? ' lane-crit-pop' : ''}`;
      card.dataset.laneIndex = String(index);
      card.innerHTML = `
        <div class="reel-lane-num">第 ${index + 1} 路</div>
        <div class="reel-lane-window">
          <div class="reel-lane-icon"></div>
        </div>
        <div class="reel-lane-title">抽取中...</div>
        <div class="reel-lane-sub">···</div>
      `;
      reelsContainer.appendChild(card);
      const lane: LaneUI = {
        card,
        iconWrap: card.querySelector('.reel-lane-icon') as HTMLElement,
        titleEl: card.querySelector('.reel-lane-title') as HTMLElement,
        subEl: card.querySelector('.reel-lane-sub') as HTMLElement,
        reward,
        locked: false,
        spinStep: index * 3
      };
      return lane;
    };

    const renderSpinFrame = (lane: LaneUI) => {
      const pick = REEL_SPIN_POOL[lane.spinStep % REEL_SPIN_POOL.length];
      lane.spinStep += 1;
      lane.iconWrap.style.background = pick.bg;
      lane.iconWrap.classList.toggle('is-passive', pick.isPassive);
      lane.iconWrap.innerHTML = renderIcon(pick.key, pick.title);
      lane.titleEl.textContent = pick.title;
      lane.subEl.textContent = '滚动中...';
    };

    const lockLane = (lane: LaneUI, idx: number, playAudio: boolean) => {
      if (lane.locked) return;
      lane.locked = true;
      const r = lane.reward;
      lane.card.classList.remove('spinning', 'climax-charging');
      lane.card.classList.add('locked');
      if (r.isEvo) lane.card.classList.add('is-evo');

      lane.iconWrap.style.background = r.badgeBg;
      lane.iconWrap.classList.toggle('is-passive', r.isPassive);
      lane.iconWrap.innerHTML = renderIcon(r.iconKey, r.title);
      lane.titleEl.textContent = r.title;
      lane.subEl.textContent = r.isEvo ? '★ 超武觉醒！' : r.subtitle;

      if (playAudio) {
        const isFinal = idx === totalCount - 1;
        sound.playSlotLock(idx, isFinal, Boolean(r.isEvo));
      }
    };

    const finishAll = (viaSkip: boolean) => {
      if (this.finished) return;
      this.finished = true;
      this.stop();

      // Ensure all crit lanes exist if skipped early!
      if (lanes.length < totalCount) {
        setLayoutClass(totalCount);
        if (isLuckyCrit) {
          critBannerEl.textContent = `✦ 幸运暴击！宝箱升级为 ${totalCount} 路连抽！ ✦`;
          critBannerEl.classList.remove('hidden');
        }
        for (let i = lanes.length; i < totalCount; i++) {
          lanes.push(createLaneCard(ordered[i], i, true));
        }
      }

      lanes.forEach((lane, i) => lockLane(lane, i, false));
      sound.playChestJackpot();
      skipHintEl.classList.add('hidden');
      subLabelEl.textContent = viaSkip
        ? `已一键开启全部 ${totalCount} 项萌宠祝福！`
        : `恭喜开出 ${totalCount} 项萌宠祝福！`;
      onComplete();
    };

    // Build initial lanes (baseLaneCount: 1 for wood, 3 for silver, 5 for gold)
    reelsContainer.innerHTML = '';
    setLayoutClass(baseLaneCount);
    const initialCount = Math.min(baseLaneCount, totalCount);
    for (let i = 0; i < initialCount; i++) {
      const lane = createLaneCard(ordered[i], i, false);
      renderSpinFrame(lane);
      lanes.push(lane);
    }

    // Tap anywhere on the reel stage to fast-skip!
    this.activeContainer = reelsContainer;
    this.skipHandler = () => finishAll(true);
    reelsContainer.addEventListener('click', this.skipHandler);

    // Master visual ticker (cycles unlocked reels smoothly)
    let masterTick = 0;
    const tickAllUnlocked = () => {
      if (this.finished) return;
      let anySpinning = false;
      for (const lane of lanes) {
        if (!lane.locked) {
          renderSpinFrame(lane);
          anySpinning = true;
        }
      }
      if (anySpinning) {
        if (masterTick % 2 === 0) sound.playSlotTick(masterTick);
        masterTick += 1;
        const tid = window.setTimeout(tickAllUnlocked, 68);
        this.timers.push(tid);
      }
    };
    this.timers.push(window.setTimeout(tickAllUnlocked, 65));

    // Schedule sequential lane locks for initial phase
    const schedule = (ms: number, fn: () => void) => {
      const id = window.setTimeout(() => {
        if (!this.finished) fn();
      }, ms);
      this.timers.push(id);
    };

    const startDelay = 680;
    const laneStep = initialCount >= 5 ? 360 : 420;

    for (let i = 0; i < initialCount; i++) {
      const isLastOverall = !isLuckyCrit && i === initialCount - 1;
      const lockAt = startDelay + i * laneStep + (isLastOverall ? 260 : 0);

      // Climax glow buildup on final lane right before locking!
      if (isLastOverall && (initialCount > 1 || ordered[i].isEvo)) {
        schedule(Math.max(120, lockAt - 320), () => {
          lanes[i]?.card.classList.add('climax-charging');
        });
      }

      schedule(lockAt, () => {
        lockLane(lanes[i], i, true);
      });
    }

    const phase1End = startDelay + (initialCount - 1) * laneStep + (!isLuckyCrit ? 260 : 0);

    if (isLuckyCrit) {
      // Dramatic Lucky Crit Expansion Twist! (Wood 1 -> 3 or Silver 3 -> 5)
      const critAt = phase1End + 340;
      schedule(critAt, () => {
        sound.playChestCritExpand();
        setLayoutClass(totalCount);
        critBannerEl.textContent = `✦ 幸运暴击！追加扩槽至 ${totalCount} 路连抽！ ✦`;
        critBannerEl.classList.remove('hidden');
        subLabelEl.textContent = '奇迹降临！额外轮盘全速旋转中...';

        for (let i = initialCount; i < totalCount; i++) {
          const extra = createLaneCard(ordered[i], i, true);
          renderSpinFrame(extra);
          lanes.push(extra);
        }
        // Restart ticker for newly expanded lanes
        tickAllUnlocked();

        const extraCount = totalCount - initialCount;
        for (let e = 0; e < extraCount; e++) {
          const laneIdx = initialCount + e;
          const isFinal = laneIdx === totalCount - 1;
          const delay = 620 + e * 380 + (isFinal ? 220 : 0);
          if (isFinal) {
            schedule(Math.max(100, delay - 280), () => {
              lanes[laneIdx]?.card.classList.add('climax-charging');
            });
          }
          schedule(delay, () => {
            lockLane(lanes[laneIdx], laneIdx, true);
          });
        }

        const finalEnd = 620 + (extraCount - 1) * 380 + 220 + 360;
        schedule(finalEnd, () => finishAll(false));
      });
    } else {
      schedule(phase1End + 360, () => finishAll(false));
    }
  }
}
