export type ActiveSkillId = 'cat_claw' | 'bear_paw' | 'dog_swirl' | 'carrot_split';
export type PassiveId = 'haste' | 'area' | 'swift' | 'multishot' | 'magnet';
export type AuroraFusionId = 'star_rainbow_claw' | 'honey_meteor_rain';
export type RarityTier = 'common' | 'rare' | 'epic' | 'legendary' | 'aurora';

export interface AuroraFusionDef {
  id: AuroraFusionId;
  name: string;
  skills: [ActiveSkillId, ActiveSkillId];
  primaryIcon: ActiveSkillId;
  accent: string;
  badgeBg: string;
  compactDesc: string;
  desc: string;
}

export interface ActiveSkillDef {
  id: ActiveSkillId;
  name: string;
  shortName: string;
  evoName: string;
  evoPassive: PassiveId;
  iconKey: ActiveSkillId;
  accent: string;
  badgeBg: string;
  desc: string;
  evoCompactDesc: string;
  evoDesc: string;
  levelCompactDescs: string[];
  levelDescs: string[];
}

export interface PassiveDef {
  id: PassiveId;
  name: string;
  shortName: string;
  evoFor: ActiveSkillId | null;
  accent: string;
  badgeBg: string;
  compactDesc: string;
  desc: string;
  maxLevel: number;
}

export interface EvoFormulaHint {
  activeId: ActiveSkillId;
  passiveId: PassiveId;
  activeOwned: boolean;
  passiveOwned: boolean;
  evoName: string;
}

export interface UpgradeChoice {
  kind: 'active' | 'passive' | 'evolution' | 'aurora' | 'heal';
  id: string;
  title: string;
  subtitle: string;
  description: string;
  /** Concise <=10.5 CJK-width effect copy for compact half-width cards (zero ellipsis!) */
  compactDescription?: string;
  accent: string;
  badgeBg: string;
  badgeText: string;
  iconKey: ActiveSkillId | PassiveId | 'snack';
  rarity?: RarityTier;
  levelBadge?: string;
  bonusLevels?: number;
  isEvo?: boolean;
  isAurora?: boolean;
  evoHint?: EvoFormulaHint;
}

export type EnemyKind = 'mushroom' | 'bunny' | 'chonk_mushroom' | 'boss_shroom';

export interface Enemy {
  active: boolean;
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  xpValue: number;
  hitFlash: number;
  squash: number;
  animPhase: number;
  facing: number;
  slowTimer: number;
  knockVx: number;
  knockVy: number;
  isElite: boolean;
  isBoss: boolean;
  panicTimer: number;       // >0 时怪头顶冒出 "!" 惊慌气泡并轻微颤抖
  bowlingTimer: number;     // >0 时处于高速保龄球翻滚飞出状态
  bowlingSpin: number;      // 旋转角速度 (rad/s)
  bowlingAngle: number;     // 当前渲染旋转弧度
  bowlingDepth: number;     // 0=正常, 1=被橘猫直接撞飞, 2=被飞行怪二次撞飞（上限2层）
}

export interface Projectile {
  active: boolean;
  kind: 'carrot' | 'mini_carrot' | 'bone' | 'yarn_ball';
  sourceSkill: ActiveSkillId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  pierce: number;
  life: number;
  maxLife: number;
  angle: number;
  spin: number;
  crit: boolean;
  splitCount: number;
  hitIds: Set<number>;
  returnToPlayer?: boolean;
  evolved?: boolean;
  age: number;
}

export interface ClawSlashVfx {
  active: boolean;
  x: number;
  y: number;
  angle: number;
  radius: number;
  life: number;
  maxLife: number;
  isEvo: boolean;
  clawCount: number;
}

export interface BearStampVfx {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  isEvo: boolean;
  honeyPoolLife: number;
  honeyTick: number;
  damagePerTick: number;
}

export type ChestTier = 'wood' | 'silver' | 'gold';

export interface ChestOpenPayload {
  originalTier: ChestTier;
  finalTier: ChestTier;
  didUpgrade: boolean;
  rewards: UpgradeChoice[];
}

export interface ExpGem {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  bounces: number;
  value: number;
  tier: 'cyan' | 'gold' | 'pink' | 'magnet' | 'heart' | 'chest_wood' | 'chest_silver' | 'chest_gold';
  magnetized: boolean;
  bobPhase: number;
}

export interface LawnProp {
  active: boolean;
  kind: 'honey_pot' | 'clover_bush';
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  radius: number;
  wobble: number;
  bobPhase: number;
}

export interface EnemySpore {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  damage: number;
}

export interface BossTelegraph {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  timer: number;
  duration: number;
}

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  stroke: string;
  scale: number;
  life: number;
  maxLife: number;
  crit: boolean;
}

export interface SparkleParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  shape: 'star' | 'circle' | 'heart' | 'ring' | 'puff';
  rotation: number;
  rotSpeed: number;
}

export interface HudSnapshot {
  timeSec: number;
  targetSec: number;
  level: number;
  xp: number;
  xpNeeded: number;
  hp: number;
  maxHp: number;
  kills: number;
  evoCount: number;
  auroraCount: number;
  auroraFusions: Record<AuroraFusionId, boolean>;
  rerollsLeft: number;
  zoomiesCharge: number; // 0..100
  zoomiesTimeLeft: number; // >0 when Zoomies Fever is active!
  zoomiesDuration: number;
  skills: Array<{
    id: ActiveSkillId;
    level: number;
    evolved: boolean;
    auroraFused: boolean;
    accent: string;
    damage: number;
    cooldownProgress: number; // 0 = ready / just fired, 1 = waiting
    evoLinked: boolean; // matching passive owned
    evoReady: boolean; // lv5 + passive owned, awaiting evolution card
  }>;
  passives: Array<{
    id: PassiveId;
    level: number;
  }>;
  boss: {
    name: string;
    hp: number;
    maxHp: number;
  } | null;
}
