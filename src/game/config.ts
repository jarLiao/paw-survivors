import { ActiveSkillDef, ActiveSkillId, PassiveDef, PassiveId } from './types';

export const GAME_DURATION_SEC = 300; // 5 分钟爽局

export const ACTIVE_SKILLS: Record<ActiveSkillId, ActiveSkillDef> = {
  cat_claw: {
    id: 'cat_claw',
    name: '猫爪斩',
    shortName: '猫爪斩',
    evoName: '九尾星光爪',
    evoPassive: 'haste',
    iconKey: 'cat_claw',
    accent: '#ef5b9c',
    badgeBg: '#ffd6e8',
    desc: '挥出粉金发光三连斜斩爪痕，高暴击清怪',
    evoDesc: '360° 九尾星光爪连斩，并炸出弹跳毛线球追击敌人！',
    levelDescs: [
      '挥出粉金三连斜斩爪痕，高暴击清怪',
      '伤害 +30%，斩击范围扩大',
      '冷却缩短 15%，暴击率提升至 35%',
      '伤害 +35%，附加额外一道反手爪斩',
      '斩击范围大幅提升，伤害 +40%'
    ]
  },
  bear_paw: {
    id: 'bear_paw',
    name: '熊掌拍',
    shortName: '熊掌拍',
    evoName: '蜂蜜大地震',
    evoPassive: 'area',
    iconKey: 'bear_paw',
    accent: '#e08b14',
    badgeBg: '#ffefc2',
    desc: '在怪群头顶砸下巨型熊掌印，引发金色冲击波与减速',
    evoDesc: '超大双连巨熊拍地，留下沸腾蜂蜜沼泽持续灼烧！',
    levelDescs: [
      '砸下黄金熊掌冲击波，大范围击退并减速',
      '冲击范围 +25%，伤害 +30%',
      '冷却缩短 15%，减速效果增强',
      '额外多拍 1 只黄金熊掌！',
      '范围再 +25%，伤害 +45%'
    ]
  },
  dog_swirl: {
    id: 'dog_swirl',
    name: '旋风骨',
    shortName: '旋风骨',
    evoName: '彩虹旋风骨',
    evoPassive: 'swift',
    iconKey: 'dog_swirl',
    accent: '#239ec0',
    badgeBg: '#d2f5ff',
    desc: '召唤发光大骨头伴随天青旋风高速环绕并抛射击退',
    evoDesc: '双倍极速彩虹旋风护体，连续甩出巨型回旋大骨头！',
    levelDescs: [
      '发光大骨卷起天青旋风护体并向外抛射',
      '旋转速度更快，撞击与抛射伤害 +30%',
      '旋风范围扩大，多抛出 1 根发光大骨',
      '大骨具备回旋穿透能力，击退更强',
      '伤害 +45%，极速旋风狂飙护体！'
    ]
  },
  carrot_split: {
    id: 'carrot_split',
    name: '飞萝卜',
    shortName: '飞萝卜',
    evoName: '飞天萝卜雨',
    evoPassive: 'multishot',
    iconKey: 'carrot_split',
    accent: '#e86825',
    badgeBg: '#ffe2cc',
    desc: '向怪群齐射发光甜橙萝卜，命中后一分为二继续溅射',
    evoDesc: '连珠炮般齐射飞天萝卜弹幕，命中后三向二次裂变！',
    levelDescs: [
      '扇形发射甜橙萝卜，命中分裂成 2 根小萝卜',
      '齐射数量 +1，伤害 +25%',
      '萝卜穿透 +1，飞行更迅猛',
      '齐射数量再 +1，分裂伤害提升',
      '冷却大幅缩短，满屏甜橙萝卜雨！'
    ]
  }
};

export const PASSIVES: Record<PassiveId, PassiveDef> = {
  haste: {
    id: 'haste',
    name: '猫薄荷',
    shortName: '猫薄荷',
    evoFor: 'cat_claw',
    accent: '#4ea854',
    badgeBg: '#dff7dc',
    desc: '所有主动技能冷却缩短 12%',
    maxLevel: 5
  },
  area: {
    id: 'area',
    name: '蜂蜜罐',
    shortName: '蜂蜜罐',
    evoFor: 'bear_paw',
    accent: '#e08b14',
    badgeBg: '#fff0c4',
    desc: '所有特效攻击范围扩大 15%',
    maxLevel: 5
  },
  swift: {
    id: 'swift',
    name: '小跑鞋',
    shortName: '小跑鞋',
    evoFor: 'dog_swirl',
    accent: '#239ec0',
    badgeBg: '#d6f4ff',
    desc: '移动速度 +10%，暴击率 +5%',
    maxLevel: 5
  },
  multishot: {
    id: 'multishot',
    name: '幸运草',
    shortName: '幸运草',
    evoFor: 'carrot_split',
    accent: '#48ab56',
    badgeBg: '#dcf8dd',
    desc: '弹幕/斩击数量 +1，整体伤害 +12%',
    maxLevel: 5
  },
  magnet: {
    id: 'magnet',
    name: '招财铃',
    shortName: '招财铃',
    evoFor: null,
    accent: '#8a5ee6',
    badgeBg: '#ece0ff',
    desc: '经验宝石吸取范围 +35%，经验获取 +12%',
    maxLevel: 5
  }
};

export const ACTIVE_SKILL_ORDER: ActiveSkillId[] = [
  'cat_claw',
  'bear_paw',
  'carrot_split',
  'dog_swirl'
];

export const PASSIVE_ORDER: PassiveId[] = ['haste', 'area', 'swift', 'multishot', 'magnet'];
