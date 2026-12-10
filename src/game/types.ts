export type ActiveSkillId = 'cat_claw' | 'bear_paw' | 'dog_swirl' | 'carrot_split';
export type PassiveId = 'haste' | 'area' | 'swift' | 'multishot' | 'magnet';

export interface ActiveSkillDef {
  id: ActiveSkillId;
  name: string;
  evoName: string;
  evoPassive: PassiveId;
  iconKey: ActiveSkillId;
  accent: string;
  badgeBg: string;
  desc: string;
  evoDesc: string;
  levelDescs: string[];
}

export interface PassiveDef {
  id: PassiveId;
  name: string;
  emoji: string;
  accent: string;
  desc: string;
  maxLevel: number;
}

export interface UpgradeChoice {
  kind: 'active' | 'passive' | 'evolution' | 'heal';
  id: string;
  title: string;
  subtitle: string;
  description: string;
  accent: string;
  badgeText: string;
  iconKey?: ActiveSkillId;
  emoji?: string;
  isEvo?: boolean;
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
  squash: number; // >0 compresses Y and widens X for jelly bounce
  animPhase: number;
  facing: number; // 1 right, -1 left
  slowTimer: number;
  knockVx: number;
  knockVy: number;
  isElite: boolean;
  isBoss: boolean;
}

export interface Projectile {
  active: boolean;
  kind: 'carrot' | 'mini_carrot' | 'bone' | 'yarn_ball';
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
  // For bone boomerang
  returnToPlayer?: boolean;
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

export interface ExpGem {
  active: boolean;
  x: number;
  y: number;
  value: number;
  tier: 'cyan' | 'gold' | 'pink' | 'magnet' | 'heart';
  magnetized: boolean;
  bobPhase: number;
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
  shape: 'star' | 'circle' | 'heart' | 'ring';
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
  skills: Array<{
    id: ActiveSkillId;
    level: number;
    evolved: boolean;
    accent: string;
  }>;
  boss: {
    name: string;
    hp: number;
    maxHp: number;
  } | null;
}
