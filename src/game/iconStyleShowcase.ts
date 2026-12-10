const INK = '#4b2d1b';

export interface IconStyleOption {
  id: 'style1' | 'style2' | 'style3';
  name: string;
  tag: string;
  summary: string;
  pros: string;
  activeHtml: string; // 猫爪斩（圆形，突出斜劈三连爪痕动作！）
  passiveHtml: string; // 蜂蜜罐（圆角方形，突出可爱实物护符！）
  activeBg?: string;
  passiveBg?: string;
}

export const ICON_STYLE_OPTIONS: IconStyleOption[] = [
  {
    id: 'style1',
    name: '样式 1 · 水粉厚涂风',
    tag: '质感最统一',
    summary: '真正与主角同笔触的 B+ 手绘水粉插画图标，搭配微渐变圆章/方牌底托，层次最丰富。',
    pros: '大图标（升级选卡、图鉴）卖相极高级，与手绘主角站一起零割裂感。',
    activeBg: 'radial-gradient(circle at 35% 30%, #fff4fa 0%, #ffd0e6 60%, #f29bc4 100%)',
    passiveBg: 'radial-gradient(circle at 38% 30%, #fffce8 0%, #ffeaad 62%, #f0b756 100%)',
    activeHtml: `<img src="./sprites/icon_s1_cat_slash.webp" alt="样式1 猫爪斩" class="trio-real-img" />`,
    passiveHtml: `<img src="./sprites/icon_s1_honey_pot.webp" alt="样式1 蜂蜜罐" class="trio-real-img" />`
  },
  {
    id: 'style2',
    name: '样式 2 · 动态剪影风',
    tag: '实战最清晰',
    summary: '高对比双色大剪影 + 利落破空线条，去繁就简，在手机 36px 小格子里 0.1 秒秒认！',
    pros: '视觉噪点最少、轮廓冲击力最强，极适合快节奏割草 HUD。',
    activeHtml: `<svg viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="48" cy="48" r="45" fill="#4b233a"/>
      <circle cx="48" cy="48" r="39" fill="#6b294f"/>
      <path d="M16 54C28 31 48 16 74 13C57 26 42 40 27 61L16 54Z" fill="#ff74b8" stroke="#fff7fb" stroke-width="3" stroke-linejoin="round"/>
      <path d="M20 74C35 46 57 28 85 21C67 38 51 54 35 81L20 74Z" fill="#ffe169" stroke="#fffef5" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M41 84C53 62 67 48 86 40C74 55 63 68 52 86L41 84Z" fill="#ff74b8" stroke="#fff7fb" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="24" cy="28" r="3.5" fill="#ffe169"/>
      <circle cx="76" cy="68" r="3" fill="#ff9ed0"/>
    </svg>`,
    passiveHtml: `<svg viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="4" width="88" height="88" rx="22" fill="#593518"/>
      <rect x="10" y="10" width="76" height="76" rx="17" fill="#7c4b1e"/>
      <path d="M30 32H66C74 41 76 58 70 71C65 78 57 81 48 81C39 81 31 78 26 71C20 58 22 41 30 32Z" fill="#ffc436" stroke="#fff8de" stroke-width="3.6" stroke-linejoin="round"/>
      <path d="M28 32C31 44 37 45 41 38C45 47 52 47 56 38C60 45 66 44 68 32" fill="#fff3a8"/>
      <rect x="27" y="21" width="42" height="11" rx="5.5" fill="#fff5d4" stroke="#4b2d1b" stroke-width="3"/>
      <path d="M48 49V71M37 60H59" stroke="#593518" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M44 53L48 48L52 53M44 67L48 72L52 67M41 56L36 60L41 64M55 56L60 60L55 64" stroke="#593518" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`
  },
  {
    id: 'style3',
    name: '样式 3 · 童话贴纸风',
    tag: '最萌最治愈',
    summary: '奶油粗白贴纸外轮廓 + 清爽马卡龙明快配色，像一本可以收集的童话贴纸手账。',
    pros: '柔和耐看不刺眼，女性与休闲玩家一眼爱上，微信小游戏吸量极佳。',
    activeHtml: `<svg viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="48" cy="48" r="45" fill="#ffeef6"/>
      <circle cx="48" cy="48" r="39" fill="#ffd9ea" stroke="#ffffff" stroke-width="3" stroke-dasharray="6 5"/>
      <g stroke="#ffffff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round">
        <path d="M20 56C31 37 48 24 70 18"/>
        <path d="M25 73C38 50 56 35 80 28"/>
        <path d="M43 80C54 63 66 52 82 44"/>
      </g>
      <path d="M20 56C31 37 48 24 70 18" stroke="${INK}" stroke-width="7.5" stroke-linecap="round"/>
      <path d="M25 73C38 50 56 35 80 28" stroke="${INK}" stroke-width="8.5" stroke-linecap="round"/>
      <path d="M43 80C54 63 66 52 82 44" stroke="${INK}" stroke-width="7.5" stroke-linecap="round"/>
      <path d="M20 56C31 37 48 24 70 18" stroke="#ff82bc" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M25 73C38 50 56 35 80 28" stroke="#ff6ba8" stroke-width="5" stroke-linecap="round"/>
      <path d="M43 80C54 63 66 52 82 44" stroke="#ff82bc" stroke-width="4.2" stroke-linecap="round"/>
      <circle cx="71" cy="24" r="9" fill="#fff7b2" stroke="${INK}" stroke-width="2.4"/>
      <circle cx="71" cy="26" r="3.4" fill="#ff7db5"/>
      <circle cx="67.2" cy="21.5" r="1.6" fill="#ff7db5"/>
      <circle cx="71" cy="20.2" r="1.6" fill="#ff7db5"/>
      <circle cx="74.8" cy="21.5" r="1.6" fill="#ff7db5"/>
    </svg>`,
    passiveHtml: `<svg viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="4" width="88" height="88" rx="22" fill="#fff8e0"/>
      <rect x="10" y="10" width="76" height="76" rx="17" fill="#ffefc2" stroke="#ffffff" stroke-width="3" stroke-dasharray="6 5"/>
      <path d="M30 33H66C74 42 75 58 69 70C64 77 56 80 48 80C40 80 32 77 27 70C21 58 22 42 30 33Z" fill="#ffffff" stroke="#ffffff" stroke-width="11" stroke-linejoin="round"/>
      <rect x="27" y="21" width="42" height="12" rx="6" fill="#ffffff" stroke="#ffffff" stroke-width="10"/>
      <path d="M30 33H66C74 42 75 58 69 70C64 77 56 80 48 80C40 80 32 77 27 70C21 58 22 42 30 33Z" fill="#ffbe44" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
      <path d="M29 33C31 43 37 44 40 38C44 46 52 46 56 38C59 44 65 43 67 33" fill="#ffe985" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      <rect x="28" y="22" width="40" height="11" rx="5.5" fill="#df9b5d" stroke="${INK}" stroke-width="3.4"/>
      <circle cx="48" cy="61" r="10" fill="#fffdf2" stroke="${INK}" stroke-width="2.4"/>
      <circle cx="48" cy="61" r="4.2" fill="#ff9f2e"/>
    </svg>`
  }
];

export interface DogDesignOption {
  id: 'explorer' | 'knight';
  title: string;
  tag: string;
  costume: string;
  vibe: string;
  zoomiesNote: string;
  img: string;
}

export const DOG_DESIGN_OPTIONS: DogDesignOption[] = [
  {
    id: 'explorer',
    title: '方案 A · 探险小帽奶狗',
    tag: '阳光童话风',
    costume: '天青探险小帽（配护目镜） + 棕色斜挎皮包 + 手举发光大骨棒',
    vibe: '和橘猫法师（巫师帽+斜挎包）、小兔园丁（草帽+背带裤）形成完美的「三顶帽子探险小队」！',
    zoomiesNote: '疯跑变身时把护目镜拉下来当墨镜，疾风冲刺超带感！',
    img: './sprites/dog_explorer.webp'
  },
  {
    id: 'knight',
    title: '方案 B · 红披风骑士奶狗',
    tag: '英雄主角感',
    costume: '飘逸鲜红小英雄披风 + 金色颈圈小铃铛 + 呆毛圆脑袋 + 手举发光大骨棒',
    vibe: '头顶完整露出毛茸茸圆脑袋与大垂耳，鲜红披风在春日绿草坪上极其醒目、最有“小队长”辨识度！',
    zoomiesNote: '疯跑变身时红披风迎风拉出彩虹尾迹 + 戴上酷炫墨镜！',
    img: './sprites/dog_knight.webp'
  }
];
