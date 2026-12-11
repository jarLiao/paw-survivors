import { ActiveSkillDef, ActiveSkillId, AuroraFusionDef, AuroraFusionId, PassiveDef, PassiveId } from './types';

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
    desc: '朝行进方向挥出粉金三连斜斩，暴击最高但身后易漏怪',
    evoCompactDesc: '360°星光爪+毛球',
    evoDesc: '360° 九尾星光爪连斩，并炸出弹跳毛线球追击敌人！',
    levelCompactDescs: [
      '前方三连斩·高暴击',
      '伤害+30% 范围扩大',
      '冷却-15% 暴击提升',
      '伤害+35% 背后补斩',
      '大幅扩圈 伤害+40%'
    ],
    levelDescs: [
      '朝前方挥出粉金三连斩，高暴击开路（身后需留心）',
      '伤害 +30%，斩击范围扩大',
      '冷却缩短 15%，额外暴击率提升',
      '伤害 +35%，解锁反手背后补斩！',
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
    desc: '精准砸向怪群最密集处，重击退 + 蜂蜜减速控场（冷却偏长）',
    evoCompactDesc: '双熊拍地+蜂蜜灼烧',
    evoDesc: '超大双连巨熊拍地，留下沸腾蜂蜜沼泽持续灼烧！',
    levelCompactDescs: [
      '砸密怪群·击退减速',
      '范围+25% 伤害+30%',
      '冷却-15% 减速延长',
      '多拍 1 只黄金熊掌',
      '范围+25% 伤害+45%'
    ],
    levelDescs: [
      '锁定最密集怪群砸下熊掌，大范围重击退与蜂蜜减速',
      '冲击范围 +25%，伤害 +30%',
      '冷却缩短 15%，蜂蜜减速时长延长',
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
    desc: '360° 发光大骨环身护盾，超强击退弹开贴脸小怪（手偏短）',
    evoCompactDesc: '5彩虹骨+回旋大骨',
    evoDesc: '5 根极速彩虹旋风骨护体，并甩出巨型回旋大骨头！',
    levelCompactDescs: [
      '3骨环身·强力击退',
      '转速加快 伤害+30%',
      '大骨回旋穿透 +1根',
      '4骨环身·击退更强',
      '极速旋风 伤害+45%'
    ],
    levelDescs: [
      '3 根发光大骨 360° 环绕护体，强力击退贴脸怪',
      '转速更快，碰撞与抛射伤害 +30%',
      '外抛大骨获得回旋穿透能力，多抛 1 根',
      '环身骨头增至 4 根，铁壁护体击退更强',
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
    desc: '超远优先狙击精英与 Boss，命中智能裂变追击（无击退）',
    evoCompactDesc: '连珠萝卜+四向裂变',
    evoDesc: '连珠炮般齐射飞天萝卜弹幕，命中后四向智能裂变！',
    levelCompactDescs: [
      '双发狙精英·分裂',
      '齐射3发 伤害+25%',
      '穿透+1 飞行更迅猛',
      '齐射4发 裂变大增',
      '冷却大减 满屏萝卜'
    ],
    levelDescs: [
      '双发甜橙萝卜远距狙击精英/Boss，命中智能分裂追怪',
      '齐射增至 3 发，单体与裂变伤害 +25%',
      '萝卜穿透 +1，飞行更迅猛',
      '齐射增至 4 发，裂变伤害大幅提升',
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
    compactDesc: '全技能冷却 -12%',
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
    compactDesc: '攻击范围 +16%',
    desc: '所有特效攻击范围扩大 16%',
    maxLevel: 5
  },
  swift: {
    id: 'swift',
    name: '小跑鞋',
    shortName: '小跑鞋',
    evoFor: 'dog_swirl',
    accent: '#239ec0',
    badgeBg: '#d6f4ff',
    compactDesc: '移速+10% 暴击+5%',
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
    compactDesc: '数量+1 伤害+12%',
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
    compactDesc: '吸取+35% 经验+12%',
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

export const AURORA_FUSIONS: Record<AuroraFusionId, AuroraFusionDef> = {
  star_rainbow_claw: {
    id: 'star_rainbow_claw',
    name: '星虹风暴爪',
    skills: ['cat_claw', 'dog_swirl'],
    primaryIcon: 'cat_claw',
    accent: '#ff4fa3',
    badgeBg: '#ffe2f5',
    compactDesc: '6极光刃+六向星刃',
    desc: '九尾星光爪 × 彩虹旋风骨极光合体！6 道极光星刃环身疾旋，每次挥爪炸出六向极光回旋星刃！'
  },
  honey_meteor_rain: {
    id: 'honey_meteor_rain',
    name: '蜜焰流星雨',
    skills: ['bear_paw', 'carrot_split'],
    primaryIcon: 'bear_paw',
    accent: '#ff8a24',
    badgeBg: '#fff0cc',
    compactDesc: '熊拍召流星萝卜雨',
    desc: '蜂蜜大地震 × 飞天萝卜雨极光合体！巨熊砸地同步召下极光流星巨萝卜，落地四向爆裂追击！'
  }
};

export const AURORA_FUSION_ORDER: AuroraFusionId[] = ['star_rainbow_claw', 'honey_meteor_rain'];
