export interface AssetAiSpec {
  id: string;
  category: string;
  name: string;
  file: string;
  specSize: string;
  silhouette: string;
  keyElements: string;
  colors: Array<{ hex: string; label: string }>;
  prompt: string;
}

const BPLUS_STYLE_BASE =
  'Scheme B+ vibrant bright storybook gouache 2D game illustration, chunky soft warm dark chocolate-brown ink outline (#4B2D1B), hand-painted matte gouache brushwork with creamy sunlit specular highlights, high-saturation candy-warm storybook colors, pure transparent RGBA background, centered with 8% margin, no ground shadow, no text, no watermark';

export const ASSET_AI_SPECS: Record<string, AssetAiSpec> = {
  // ==================== 1. Playable Heroes (4) ====================
  hero_cat: {
    id: 'hero_cat',
    category: '可选主角 · 首发定稿',
    name: '橘猫小法师',
    file: 'cat_hero.webp',
    specSize: '256×256 透明 WebP · 实机逻辑尺寸 86px',
    silhouette: '直立二头身 Q 版萌宠，微侧 3/4 站姿，圆润饱满头身比 1:1.15',
    keyElements: '橘白虎斑纹理、歪戴暖棕色尖顶魔法帽、手持顶嵌金星的短木魔杖、毛茸茸上翘条纹大尾巴、腮红豆豆眼',
    colors: [
      { hex: '#F59C42', label: '橘猫暖柑' },
      { hex: '#FFF4DC', label: '肚皮奶油' },
      { hex: '#B67136', label: '魔法帽棕' },
      { hex: '#FF6CA8', label: '技能樱粉' }
    ],
    prompt: `Cute chubby upright orange tabby cat mage hero, 2-head-tall chibi proportions, slight 3/4 front-right heroic stance, wearing a cozy tilted warm-brown pointed wizard hat with a tiny gold star band, holding a short wooden star wand, fluffy striped curled tail, cheerful rosy cheeks, ${BPLUS_STYLE_BASE}.`
  },
  hero_dog: {
    id: 'hero_dog',
    category: '可选主角 · 方案 A 定稿',
    name: '探险帽小奶狗',
    file: 'dog_explorer.webp',
    specSize: '256×256 透明 WebP · 实机逻辑尺寸 86px',
    silhouette: '与橘猫完全同比例的直立二头身 Q 版造型，活泼迈步感',
    keyElements: '奶油金毛小狗、软塌双耳、戴带圆护目镜的卡其色探险小帽、脖系天青色探险三角巾、手持发光骨头魔杖',
    colors: [
      { hex: '#F7C97E', label: '奶油金毛' },
      { hex: '#37B8D8', label: '天青围巾' },
      { hex: '#C68B49', label: '探险帽卡其' },
      { hex: '#FFF7E2', label: '发光骨头' }
    ],
    prompt: `Cute chubby upright golden-cream puppy explorer hero matching the exact 2-head-tall chibi proportions of our orange cat mage, wearing a cute khaki explorer hat with round brass goggles on the brim, bright sky-cyan bandana scarf around neck, holding a glowing cream bone baton, floppy ears, wagging fluffy tail, joyful grin, ${BPLUS_STYLE_BASE}.`
  },
  hero_rabbit: {
    id: 'hero_rabbit',
    category: '可选主角 · 定稿',
    name: '元气小兔兔',
    file: 'rabbit_hero.webp',
    specSize: '256×256 透明 WebP · 实机逻辑尺寸 86px',
    silhouette: '直立二头身元气跳跃感，一对长兔耳拉高剪影辨识度',
    keyElements: '奶白软绒兔、粉嫩耳内、背着装胡萝卜的小编织篮/小背带裤、怀抱发光甜橙胡萝卜法杖、活力wink表情',
    colors: [
      { hex: '#FFF8EE', label: '奶白兔绒' },
      { hex: '#FF7D24', label: '甜橙胡萝卜' },
      { hex: '#76C957', label: '鲜绿萝卜叶' },
      { hex: '#FF8EB8', label: '软粉耳内' }
    ],
    prompt: `Cute chubby upright cream-white bunny archer-mage hero, 2-head-tall chibi proportions, long expressive ears with pastel-pink inner ears, wearing mint-green storybook overalls with a tiny golden button, holding a bright glowing orange carrot wand with leafy green top, energetic cheerful smile, ${BPLUS_STYLE_BASE}.`
  },
  hero_bear: {
    id: 'hero_bear',
    category: '可选主角 · 定稿',
    name: '蜂蜜小棕熊',
    file: 'bear_hero.webp',
    specSize: '256×256 透明 WebP · 实机逻辑尺寸 86px',
    silhouette: '直立二头身略敦实圆胖剪影，宽大熊掌突出重砸力量感',
    keyElements: '暖焦糖小棕熊、奶油圆肚皮、头戴小蜜蜂饰扣/蜂蜜叶小帽、戴滴着晶莹琥珀蜂蜜的毛绒大拳套、憨厚元气笑容',
    colors: [
      { hex: '#B96F3C', label: '焦糖熊毛' },
      { hex: '#FFB838', label: '琥珀蜂蜜' },
      { hex: '#FFF0C8', label: '奶油肚皮' },
      { hex: '#6BBF4E', label: '草坪绿叶' }
    ],
    prompt: `Cute chubby upright caramel-brown bear guardian hero, 2-head-tall plump chibi proportions, round cream belly, cute small round bear ears, wearing a tiny golden honey-pot scarf badge, big fluffy paws lightly glistening with golden honey glow, warm friendly confident grin, ${BPLUS_STYLE_BASE}.`
  },

  // ==================== 2. Enemies & Boss (3) ====================
  enemy_mushroom: {
    id: 'enemy_mushroom',
    category: '基础小怪 · 已入游',
    name: '暴躁红点蘑菇',
    file: 'mushroom.webp',
    specSize: '256×256 透明 WebP · 实机 58px · 支持纯白受击轮廓闪光',
    silhouette: '饱满圆润蘑菇伞盖 + 短胖奶白菌柄，在绿色草坪上红绿强对比',
    keyElements: '高饱和樱桃红伞盖配奶油白波点、八字皱眉鼓脸“奶凶”表情、短短 Q 弹小脚丫',
    colors: [
      { hex: '#DF3D33', label: '樱桃红盖' },
      { hex: '#FFF8E8', label: '奶白波点' },
      { hex: '#F3DCBA', label: '菌柄米白' },
      { hex: '#4B2D1B', label: '暖棕墨线' }
    ],
    prompt: `Cute grumpy little red spotted mushroom monster enemy, chubby round cherry-red mushroom cap with creamy white spots, plump pale-beige stem body with tiny stubby feet, adorable furrowed angry eyebrows and pouty mouth, high contrast against green grass, ${BPLUS_STYLE_BASE}.`
  },
  enemy_bunny: {
    id: 'enemy_bunny',
    category: '高速小怪 · 已入游',
    name: '靛蓝毛球兔',
    file: 'bunny.webp',
    specSize: '256×256 透明 WebP · 实机 56px · 跳跃动画',
    silhouette: '蓬松圆球身材 + 向后飘扬的双兔耳，突出高速冲锋剪影',
    keyElements: '深靛紫毛绒团、亮鹅黄发光圆眼（冷暖强反差）、坏笑小虎牙、粉色小鼻头',
    colors: [
      { hex: '#4E438C', label: '深靛毛球' },
      { hex: '#8678D6', label: '薰衣草高光' },
      { hex: '#FFE14D', label: '暖黄亮眼' },
      { hex: '#FF86B2', label: '粉红鼻头' }
    ],
    prompt: `Cute mischievous fast indigo-violet fluffball bunny enemy, plump round fuzzy purple-blue body in mid-hop pose, swept-back fluffy ears, bright glowing warm-yellow eyes with cheeky smirk and tiny fang, cool purple palette contrasting red mushrooms and green meadow, ${BPLUS_STYLE_BASE}.`
  },
  enemy_boss: {
    id: 'enemy_boss',
    category: '精英 & 终极 Boss · 已入游',
    name: '皇冠暴躁菇王 Boss',
    file: 'boss_shroom.webp',
    specSize: '256×256 透明 WebP · 精英 84px / Boss 146px',
    silhouette: '巨型厚实伞盖 + 歪戴镶宝金冠，具备终极 Boss 压迫感又保持童话萌系',
    keyElements: '深樱桃红巨型波点伞盖、头顶歪戴镶红蓝宝石小金冠、鼓腮暴躁表情、宽厚菌柄带小小披风领饰',
    colors: [
      { hex: '#D42E2A', label: '菇王深红' },
      { hex: '#FFD038', label: '皇冠鎏金' },
      { hex: '#FFF4DC', label: '奶油菌柄' },
      { hex: '#C842FF', label: '孢子紫光' }
    ],
    prompt: `Giant royal grumpy mushroom king boss monster, huge plump cherry-red spotted mushroom cap wearing a tilted ornate golden crown studded with ruby and turquoise gems, chubby stern-faced cream stem body with puffed angry cheeks, fairy-tale cute boss presence, ${BPLUS_STYLE_BASE}.`
  },

  // ==================== 3. Active Skill Icons (4) ====================
  skill_cat_claw: {
    id: 'skill_cat_claw',
    category: '主动技能图标 · 圆形徽章',
    name: '猫爪斩',
    file: 'icon_s1_cat_slash.webp',
    specSize: '256×256 透明 WebP · HUD 42px 圆形槽位 · 觉醒：九尾星光爪',
    silhouette: '三道两头尖锐、中段饱满的斜劈弧形新月光刃，坚决不做静态肉垫',
    keyElements: '樱花粉到奶油金渐变的三连斜切爪痕、刀尖伴随璀璨四角星芒与细碎粉金火星、强动势方向感',
    colors: [
      { hex: '#FF549C', label: '樱粉刃外' },
      { hex: '#FFE14D', label: '星芒流金' },
      { hex: '#FFF9E8', label: '高光白刃' },
      { hex: '#FFD6E8', label: '徽章粉底' }
    ],
    prompt: `2D game skill icon inside circular composition: three sharp dynamic diagonal crescent cat-claw energy slash blades sweeping from top-right to bottom-left, vibrant sakura-pink to butter-gold glowing gradient blades with tapered sharp tips and bright 4-point star sparkles along the leading edge, dynamic slashing motion (NO static paw pad), ${BPLUS_STYLE_BASE}.`
  },
  skill_bear_paw: {
    id: 'skill_bear_paw',
    category: '主动技能图标 · 圆形徽章',
    name: '熊掌拍',
    file: 'icon_s1_bear_slam.webp',
    specSize: '256×256 透明 WebP · HUD 42px 圆形槽位 · 觉醒：蜂蜜大地震',
    silhouette: '自上而下重砸的毛绒熊拳 + 底部金黄裂地冲击波，强调重击压迫感',
    keyElements: '焦糖棕毛绒大熊掌俯冲拍下、底部爆开琥珀金色冲击环与飞溅蜂蜜水滴、暖黄光芒四射',
    colors: [
      { hex: '#B96F3C', label: '毛绒熊掌' },
      { hex: '#FFB838', label: '蜂蜜冲击金' },
      { hex: '#FFF3B0', label: '震波高光' },
      { hex: '#FFEFC2', label: '徽章暖底' }
    ],
    prompt: `2D game skill icon inside circular composition: chunky fluffy caramel-brown bear paw slamming downward with heavy impact, bursting golden amber shockwave rings, ground crack lines and splashing golden honey droplets beneath it, warm glowing power aura, ${BPLUS_STYLE_BASE}.`
  },
  skill_dog_swirl: {
    id: 'skill_dog_swirl',
    category: '主动技能图标 · 圆形徽章',
    name: '旋风骨',
    file: 'icon_s1_bone_swirl.webp',
    specSize: '256×256 透明 WebP · HUD 42px 圆形槽位 · 觉醒：彩虹旋风骨',
    silhouette: '纯双骨头呈闭环高速旋转 + 天青色魔法旋风轨迹（不含小狗本体）',
    keyElements: '两根圆润奶白卡通骨头首尾相接旋转、环绕亮天青与纯白速度风刃弧线、点缀星光粒子',
    colors: [
      { hex: '#FFF6E0', label: '奶油骨头' },
      { hex: '#37B8D8', label: '旋风天青' },
      { hex: '#8CEEFF', label: '风刃高光' },
      { hex: '#D2F5FF', label: '徽章青底' }
    ],
    prompt: `2D game skill icon inside circular composition: two cute chunky cream-white cartoon bones orbiting rapidly in a closed circular swirl, surrounded by glowing sky-cyan and crisp white magical wind-ribbon trails and tiny star sparkles (pure spinning bones, NO dog character), ${BPLUS_STYLE_BASE}.`
  },
  skill_carrot_split: {
    id: 'skill_carrot_split',
    category: '主动技能图标 · 圆形徽章',
    name: '飞萝卜',
    file: 'icon_s1_carrot_split.webp',
    specSize: '256×256 透明 WebP · HUD 42px 圆形槽位 · 觉醒：飞天萝卜雨',
    silhouette: '主大萝卜斜向右上领飞 + 后方扇形分裂两枚小萝卜，突出弹幕分裂机制',
    keyElements: '胖嘟嘟鲜橙胡萝卜配翠绿叶冠、金橙彗星速度尾焰、左右扇形散射出两颗迷你飞萝卜',
    colors: [
      { hex: '#FF7D24', label: '甜橙萝卜' },
      { hex: '#5EC94D', label: '鲜绿萝卜叶' },
      { hex: '#FFD84D', label: '彗星尾焰' },
      { hex: '#FFE2CC', label: '徽章橙底' }
    ],
    prompt: `2D game skill icon inside circular composition: one plump bright-orange cartoon carrot rocket flying diagonally upward-right with fresh green leafy top and golden-orange comet trail, splitting into two smaller mini-carrots fanning out behind it with star sparks, ${BPLUS_STYLE_BASE}.`
  },

  // ==================== 4. Passive Charm Icons (5) ====================
  passive_haste: {
    id: 'passive_haste',
    category: '被动祝福道具 · 圆角方形护符',
    name: '猫薄荷',
    file: 'icon_s1_catnip.webp',
    specSize: '256×256 透明 WebP · 方形护符槽 · 联动：猫爪斩',
    silhouette: '胖嘟嘟陶瓷小花盆栽着鲜翠锯齿猫薄荷叶，散发治愈微光',
    keyElements: '嫩绿饱满猫薄荷叶片、暖陶/奶白小盆、叶尖漂浮薄荷绿星光微粒，象征冷却加速',
    colors: [
      { hex: '#58C95A', label: '薄荷鲜绿' },
      { hex: '#B9F2A1', label: '叶片高光' },
      { hex: '#D98A4E', label: '暖陶小盆' },
      { hex: '#DFF7DC', label: '护符浅绿底' }
    ],
    prompt: `2D game passive charm item icon: adorable potted fresh catnip plant with plump vibrant mint-green serrated leaves in a cute rounded cream-terracotta mini pot, tiny glowing green magic sparkles floating around the leaves, ${BPLUS_STYLE_BASE}.`
  },
  passive_area: {
    id: 'passive_area',
    category: '被动祝福道具 · 圆角方形护符',
    name: '蜂蜜罐',
    file: 'icon_s1_honey_pot.webp',
    specSize: '256×256 透明 WebP · 方形护符槽 · 联动：熊掌拍（兼草坪奇遇罐）',
    silhouette: '圆滚滚经典绘本陶罐，罐口溢出亮晶晶琥珀金蜂蜜',
    keyElements: '暖黄陶土圆肚蜜罐、浓稠拉丝的透亮金黄蜂蜜顺着罐口滑落、插着一支可爱木制蜂蜜搅棒',
    colors: [
      { hex: '#FFB82E', label: '琥珀蜂蜜' },
      { hex: '#FFE678', label: '蜂蜜高光' },
      { hex: '#C97B3A', label: '绘本陶罐' },
      { hex: '#FFF0C4', label: '护符暖黄底' }
    ],
    prompt: `2D game passive charm item icon: cute plump storybook honey pot overflowing with glossy golden amber honey dripping down the rim, small wooden honey dipper sticking out the top, warm sunlit highlights, ${BPLUS_STYLE_BASE}.`
  },
  passive_swift: {
    id: 'passive_swift',
    category: '被动祝福道具 · 圆角方形护符',
    name: '小跑鞋',
    file: 'icon_s1_sneaker.webp',
    specSize: '256×256 透明 WebP · 方形护符槽 · 联动：旋风骨',
    silhouette: '圆头胖墩墩带小翅膀的卡通运动鞋，轻盈疾风感',
    keyElements: '天青蓝配奶白鞋身、鞋侧一对毛茸茸奶油白小天使翼、鞋后微风流线，象征移速与暴击',
    colors: [
      { hex: '#3EC2E8', label: '疾风天蓝' },
      { hex: '#FFFDF5', label: '小翅膀奶白' },
      { hex: '#FFD648', label: '鞋带亮黄' },
      { hex: '#D6F4FF', label: '护符浅蓝底' }
    ],
    prompt: `2D game passive charm item icon: adorable chubby sky-blue and cream cartoon sneaker with a pair of cute tiny white feather wings on the side, yellow laces, slight upward energetic bounce tilt with crisp speed sparkles, ${BPLUS_STYLE_BASE}.`
  },
  passive_multishot: {
    id: 'passive_multishot',
    category: '被动祝福道具 · 圆角方形护符',
    name: '幸运草',
    file: 'icon_s1_clover.webp',
    specSize: '256×256 透明 WebP · 方形护符槽 · 联动：飞萝卜（兼草坪草丛）',
    silhouette: '四片饱满心形翡翠绿叶对称展开，中央闪烁暖金星芒',
    keyElements: '翠绿渐层四叶草、圆润叶瓣高光、茎部优雅弯曲、周围环绕金色幸运小星星',
    colors: [
      { hex: '#49C455', label: '幸运翠绿' },
      { hex: '#A5F07D', label: '嫩芽高光' },
      { hex: '#FFE14D', label: '幸运金星' },
      { hex: '#DCF8DD', label: '护符青绿底' }
    ],
    prompt: `2D game passive charm item icon: lush glowing four-leaf clover with four plump heart-shaped emerald-green leaves, tiny curved stem, warm golden lucky starlight sparkles floating around the leaves, ${BPLUS_STYLE_BASE}.`
  },
  passive_magnet: {
    id: 'passive_magnet',
    category: '被动祝福道具 · 圆角方形护符',
    name: '招财铃',
    file: 'icon_s1_bell.webp',
    specSize: '256×256 透明 WebP · 方形护符槽 · 通用拾取强化',
    silhouette: '圆鼓鼓鎏金猫咪招财铃铛 + 顶部樱桃红丝带蝴蝶结',
    keyElements: '饱满金铃铛、红色织带蝴蝶结与小金流苏、铃铛周围散出淡紫/暖金声波光环，象征全屏吸豆',
    colors: [
      { hex: '#FFD038', label: '招财鎏金' },
      { hex: '#E84258', label: '樱桃红结' },
      { hex: '#C28CFF', label: '吸引魔光' },
      { hex: '#ECE0FF', label: '护符薰紫底' }
    ],
    prompt: `2D game passive charm item icon: cute plump golden cat charm bell tied with a vibrant cherry-red ribbon bow at the top, warm glossy metallic gouache shine, subtle golden-lavender magical sparkle aura, ${BPLUS_STYLE_BASE}.`
  },

  // ==================== 5. Three-Tier Magic Chests (3) ====================
  chest_wood: {
    id: 'chest_wood',
    category: '三档宝箱 · Tier 1（1 路 / 暴击 3 路）',
    name: '魔法木宝箱',
    file: 'chest_wood.webp',
    specSize: '256×219 透明 WebP · 实机 54px · 暖琥珀光柱 74px',
    silhouette: '胖嘟嘟微鼓圆盖橡木宝箱，微 3/4 正右视角，正面嵌肉垫锁扣',
    keyElements: '焦糖橡木手绘木纹板条、圆润黄铜包边与铆钉、正中暖金猫爪肉垫锁扣、箱缝微透暖金星光',
    colors: [
      { hex: '#D98C45', label: '暖橡木纹' },
      { hex: '#FFCF4D', label: '黄铜包边' },
      { hex: '#F5B844', label: '落地琥珀光' },
      { hex: '#4B2D1B', label: '暖棕轮廓' }
    ],
    prompt: `Cute chubby storybook wooden treasure chest in slight 3/4 front-right view, warm honey-oak wood planks with visible hand-painted wood grain, chunky rounded golden-brass corner bands and rivets, adorable round golden paw-print lock clasp on the front center, tiny warm golden sparkle peeking from lid seam, ${BPLUS_STYLE_BASE}.`
  },
  chest_silver: {
    id: 'chest_silver',
    category: '三档宝箱 · Tier 2（保底 3 路大奖）',
    name: '星辉银宝箱',
    file: 'chest_silver.webp',
    specSize: '256×219 透明 WebP · 实机 58px · 冰蓝星辉光柱 102px',
    silhouette: '与木宝箱 100% 同胖嘟嘟轮廓尺寸，材质升级为冰蓝星辉银甲',
    keyElements: '月光银与天青冰金属箱体、星星造型金属铆钉、正中发光天蓝宝石肉垫锁扣、箱缝溢出冰蓝星芒',
    colors: [
      { hex: '#B8DCF7', label: '星辉月银' },
      { hex: '#4CE0FF', label: '冰蓝肉垫晶' },
      { hex: '#E8F6FF', label: '银白高光' },
      { hex: '#116A8A', label: '指引深青' }
    ],
    prompt: `Cute chubby storybook starlight silver treasure chest matching the exact plump silhouette of the wooden chest, smooth sky-tinted moon-silver and frost-periwinkle metal panels, bright silver decorative trims with star-shaped rivets, glowing sapphire-cyan crystal paw-print medallion clasp in front center, radiant ice-blue starlight glow along the lid seam, ${BPLUS_STYLE_BASE}.`
  },
  chest_gold: {
    id: 'chest_gold',
    category: '三档宝箱 · Tier 3（必出 5 路超级大奖）',
    name: '皇家金宝箱',
    file: 'chest_gold.webp',
    specSize: '256×226 透明 WebP · 实机 64px · 金粉通天光柱 132px',
    silhouette: '与木/银箱同家族胖萌体态，顶部加冕迷你红金小皇冠彰显最高稀有度',
    keyElements: '奶油鎏金华丽雕花箱体、镶嵌樱粉红宝石与翡翠绿宝铆钉、正中雕花粉晶肉垫徽章、箱缝溢彩金虹光',
    colors: [
      { hex: '#FFE14D', label: '皇家鎏金' },
      { hex: '#FF5AA5', label: '粉晶肉垫' },
      { hex: '#52D67A', label: '翡翠宝石' },
      { hex: '#C25906', label: '暖金深边' }
    ],
    prompt: `Cute chubby royal golden jackpot treasure chest matching the exact plump silhouette of the wood and silver chests, gleaming sunlit butter-gold and royal-amber ornate body, tiny cute golden crown on top of the lid, studded with sakura-pink ruby and mint-emerald gems, ornate front rose-pink crystal paw-print emblem clasp, dazzling golden-rainbow shimmer peeking from the lid seam, ${BPLUS_STYLE_BASE}.`
  },

  // ==================== 6. Regular Ground Drops (5) ====================
  drop_gem_cyan: {
    id: 'drop_gem_cyan',
    category: '地面经验掉落 · 基础 1 EXP',
    name: '天青经验钻',
    file: 'procedural · gemCyan',
    specSize: '实机 26px · 粗白贴纸外边 + 青蓝光晕',
    silhouette: '胖萌菱形切割晶钻，粗白描边确保在绿草坪上高对比一眼可见',
    keyElements: '冰青到深天蓝渐变晶面、纯白高光折面、外圈 3px 纯白贴纸轮廓 + 淡青柔光晕',
    colors: [
      { hex: '#D4FBFF', label: '晶钻高光' },
      { hex: '#1EB2EB', label: '天青主体' },
      { hex: '#FFFFFF', label: '白贴纸边' }
    ],
    prompt: `Cute glossy storybook sky-cyan diamond EXP gem pickup icon, faceted plump diamond shape with bright icy highlight, thick crisp white sticker outer border around warm dark outline for high readability on green grass, ${BPLUS_STYLE_BASE}.`
  },
  drop_gem_gold: {
    id: 'drop_gem_gold',
    category: '地面经验掉落 · 双倍 2 EXP',
    name: '金星经验豆',
    file: 'procedural · gemGold',
    specSize: '实机 30px · 粗白贴纸外边 + 暖金星芒',
    silhouette: '饱满圆角五角金星豆，由高速毛球兔掉落',
    keyElements: '奶油黄到蜂蜜金渐变胖星星、纯白贴纸外描边、中心闪烁糖果光泽',
    colors: [
      { hex: '#FFF8B0', label: '奶油星光' },
      { hex: '#F79F1F', label: '琥珀金星' },
      { hex: '#FFFFFF', label: '白贴纸边' }
    ],
    prompt: `Cute glossy storybook golden star EXP gem pickup icon, plump rounded 5-point candy gold star with creamy yellow sheen, thick crisp white sticker outer border for high visibility on sunlit green meadow, ${BPLUS_STYLE_BASE}.`
  },
  drop_gem_pink: {
    id: 'drop_gem_pink',
    category: '地面经验掉落 · 高阶 4 EXP',
    name: '粉晶大宝石',
    file: 'procedural · gemPink',
    specSize: '实机 34px · 粗白贴纸外边 + 樱粉晶芒',
    silhouette: '大尺寸六角切割樱粉魔晶，精英与奇遇罐掉落',
    keyElements: '粉嫩奶油高光到莓果粉渐层晶柱、粗白贴纸外边、梦幻樱粉光晕',
    colors: [
      { hex: '#FFE0F2', label: '樱粉高光' },
      { hex: '#F24395', label: '莓果粉晶' },
      { hex: '#FFFFFF', label: '白贴纸边' }
    ],
    prompt: `Cute glossy storybook large sakura-pink magic crystal EXP gem pickup icon, chunky hexagonal crystal cluster with pastel pink highlights, thick crisp white sticker outer border for high readability on grass, ${BPLUS_STYLE_BASE}.`
  },
  drop_magnet: {
    id: 'drop_magnet',
    category: '高价值草坪道具 · 全屏吸豆',
    name: '全屏星光磁铁',
    file: 'procedural · itemMagnet',
    specSize: '实机 38px · 奶油圆章底 + 垂直青光柱 + 离屏方向气泡',
    silhouette: '红蓝双极 Q 版 U 形马蹄磁铁嵌于奶油发光圆章中',
    keyElements: '樱桃红与天青蓝磁极、亮银磁头、奶油圆底配垂直青光柱与离屏指引气泡，杜绝漏捡',
    colors: [
      { hex: '#4CD8F7', label: '青光柱' },
      { hex: '#FF5468', label: '磁铁红极' },
      { hex: '#FFF8E2', label: '奶油圆章' }
    ],
    prompt: `Cute chunky storybook U-shaped horseshoe magnet pickup medallion, vibrant cherry-red body with gleaming silver-cyan tips sitting on a glowing cream-white circular sticker badge with tiny cyan star sparks, ${BPLUS_STYLE_BASE}.`
  },
  drop_heart: {
    id: 'drop_heart',
    category: '高价值草坪道具 · 回复 1 体力',
    name: '草坪回血红心',
    file: 'procedural · itemHeart',
    specSize: '实机 38px · 奶油圆章底 + 垂直粉光柱 + 离屏方向气泡',
    silhouette: '饱满果冻质感草莓红爱心嵌于奶油圆章，带粉色光柱指引',
    keyElements: 'Q 弹亮红心形、左上角水滴奶油高光、奶油圆章白边 + 地面脉冲粉环',
    colors: [
      { hex: '#FF5E8E', label: '回血莓红' },
      { hex: '#FFC4D8', label: '果冻高光' },
      { hex: '#FFF8E2', label: '奶油圆章' }
    ],
    prompt: `Cute plump glossy storybook strawberry-red heart health pickup medallion, juicy jelly heart with bright creamy highlight sitting on a glowing cream-white circular sticker badge with soft pink aura, ${BPLUS_STYLE_BASE}.`
  },

  // ==================== 7. Seamless Background Texture (1) ====================
  bg_meadow: {
    id: 'bg_meadow',
    category: '无缝平铺地表材质 · 场景基底',
    name: '阳光手绘水粉草坪',
    file: 'meadow_tile.webp',
    specSize: '512×512 无缝 WebP（~19.6 KB）· 双向平滑平铺零接缝',
    silhouette: '低对比度、低噪点春绿水粉草坪，刻意弱化细节密度以衬托前景萌宠与特效',
    keyElements: '温和春日嫩绿底色（#8DC658）、柔和阳光浅黄绿水彩光斑、稀疏手绘小草簇与零星奶白/鹅黄小野花',
    colors: [
      { hex: '#8DC658', label: '春日草坪基色' },
      { hex: '#B9E26C', label: '阳光暖斑' },
      { hex: '#6EAD42', label: '草叶暗影' },
      { hex: '#FFE066', label: '点缀小黄花' }
    ],
    prompt: 'Top-down 2D game seamless tileable spring sunlit meadow grass texture, soft matte storybook gouache painting style, gentle low-contrast fresh spring green (#8DC658) base with warm sunlit yellow-green watercolor patches, sparse tiny hand-painted grass tufts and occasional minuscule cream-white and butter-yellow wildflowers, clean low-noise background designed to make colorful foreground sprites pop, perfectly seamless tile edges, no characters, no shadows, no text.'
  }
};

export function formatFullSpecMarkdown(spec: AssetAiSpec): string {
  const colorLine = spec.colors.map((c) => `${c.label} \`${c.hex}\``).join(' / ');
  return [
    `### ${spec.name}（${spec.category}）`,
    `- **文件名与规格**：\`${spec.file}\` ｜ ${spec.specSize}`,
    `- **剪影与比例**：${spec.silhouette}`,
    `- **核心造型要素**：${spec.keyElements}`,
    `- **关键色卡**：${colorLine}`,
    `- **画风锚点**：方案 B+（鲜艳明快绘本水粉厚涂风，暖棕描边 \`#4B2D1B\`）`,
    '',
    '**AI 作图提示词（Prompt）**：',
    spec.prompt
  ].join('\n');
}
