import { ActiveSkillDef, ActiveSkillId, PassiveDef, PassiveId } from './types';

export const GAME_DURATION_SEC = 300; // 5 分钟爽局

export const ACTIVE_SKILLS: Record<ActiveSkillId, ActiveSkillDef> = {
  cat_claw: {
    id: 'cat_claw',
    name: '猫爪肉垫斩',
    evoName: '九尾星光猫爪',
    evoPassive: 'haste',
    iconKey: 'cat_claw',
    accent: '#ff6ca8',
    badgeBg: '#ffd6e8',
    desc: '挥出粉金发光三连猫爪肉垫，高暴击斩切最近怪群',
    evoDesc: '觉醒！360° 六道星光猫爪连斩，并炸出弹跳毛线球！',
    levelDescs: [
      '挥出粉金三连猫爪肉垫，高暴击清怪',
      '伤害 +30%，爪痕范围扩大',
      '冷却缩短 15%，暴击率提升至 35%',
      '伤害 +35%，附加额外一道反手猫爪',
      '爪痕范围大幅提升，伤害 +40%'
    ]
  },
  bear_paw: {
    id: 'bear_paw',
    name: '黄金熊掌波',
    evoName: '蜂蜜泰坦地震',
    evoPassive: 'area',
    iconKey: 'bear_paw',
    accent: '#f5a623',
    badgeBg: '#ffefc4',
    desc: '在怪群头顶砸下巨型发光熊掌印，引发金色冲击波与减速',
    evoDesc: '觉醒！超大双连泰坦熊掌拍地，留下沸腾蜂蜜沼泽持续引爆！',
    levelDescs: [
      '砸下黄金熊掌冲击波，大范围击退并减速',
      '冲击范围 +25%，伤害 +30%',
      '冷却缩短 15%，减速效果增强',
      '额外多砸 1 只黄金熊掌！',
      '范围再 +25%，伤害 +45%'
    ]
  },
  dog_swirl: {
    id: 'dog_swirl',
    name: '旋风骨头犬',
    evoName: '柴犬彩虹漂移',
    evoPassive: 'swift',
    iconKey: 'dog_swirl',
    accent: '#37b8d8',
    badgeBg: '#d2f5ff',
    desc: '召唤活泼小奶狗伴随天青旋风绕身奔跑，并抛射发光骨头击退贴脸怪',
    evoDesc: '觉醒！双倍快乐柴犬高速彩虹漂移，连续甩出巨型回旋骨头！',
    levelDescs: [
      '小奶狗绕身奔跑卷起天青旋风并抛射骨头',
      '小狗奔跑更快，撞击与骨头伤害 +30%',
      '旋风范围扩大，多抛出 1 根发光骨头',
      '骨头具备回旋穿透能力，击退更强',
      '伤害 +45%，旋风高速狂奔护体！'
    ]
  },
  carrot_split: {
    id: 'carrot_split',
    name: '分裂胡萝卜',
    evoName: '兔兔萝卜陨石雨',
    evoPassive: 'multishot',
    iconKey: 'carrot_split',
    accent: '#ff7d3b',
    badgeBg: '#ffe2cc',
    desc: '向怪群齐射发光甜橙胡萝卜，命中后一分为二继续溅射',
    evoDesc: '觉醒！连珠炮般齐射胡萝卜弹幕，命中后三向二次裂变！',
    levelDescs: [
      '扇形发射甜橙胡萝卜，命中分裂成 2 根小萝卜',
      '齐射数量 +1，伤害 +25%',
      '胡萝卜穿透 +1，飞行更迅猛',
      '齐射数量再 +1，分裂伤害提升',
      '冷却大幅缩短，满屏甜橙萝卜雨！'
    ]
  }
};

export const PASSIVES: Record<PassiveId, PassiveDef> = {
  haste: {
    id: 'haste',
    name: '猫薄荷茶',
    emoji: '🍵',
    accent: '#ff6ca8',
    desc: '所有动物技能冷却缩短 12%（可助【猫爪肉垫斩】觉醒）',
    maxLevel: 5
  },
  area: {
    id: 'area',
    name: '野花蜂蜜罐',
    emoji: '🍯',
    accent: '#f5a623',
    desc: '所有特效攻击范围扩大 15%（可助【黄金熊掌波】觉醒）',
    maxLevel: 5
  },
  swift: {
    id: 'swift',
    name: '小狗飞盘鞋',
    emoji: '👟',
    accent: '#37b8d8',
    desc: '移动速度 +10%，暴击率 +5%（可助【旋风骨头犬】觉醒）',
    maxLevel: 5
  },
  multishot: {
    id: 'multishot',
    name: '兔兔幸运草',
    emoji: '🍀',
    accent: '#ff7d3b',
    desc: '弹幕/斩击数量 +1，整体伤害 +10%（可助【分裂胡萝卜】觉醒）',
    maxLevel: 5
  },
  magnet: {
    id: 'magnet',
    name: '星光吸豆铃',
    emoji: '🔔',
    accent: '#9b72ff',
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
