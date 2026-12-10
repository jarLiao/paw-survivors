const INK = '#4b2d1b';

export interface IconStyleOption {
  id: 'style1' | 'style2' | 'style3';
  name: string;
  tag: string;
  summary: string;
  pros: string;
  activeSvg: string; // 猫爪斩（圆形，突出斜劈三连爪痕动作！）
  passiveSvg: string; // 蜂蜜罐（圆角方形，突出可爱实物护符！）
}

export const ICON_STYLE_OPTIONS: IconStyleOption[] = [
  {
    id: 'style1',
    name: '样式 1 · 水粉厚涂风',
    tag: '质感最统一',
    summary: '多层水粉渐变 + 立体高光 + 发光粒子，和主角橘猫/小兔的水粉笔触完全一致。',
    pros: '大图标（升级选卡、图鉴）卖相极高级，商业成品感最强。',
    activeSvg: `<svg viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="s1_cbg" cx="34%" cy="28%" r="74%">
          <stop offset="0%" stop-color="#fff4fa"/>
          <stop offset="52%" stop-color="#ffc9e3"/>
          <stop offset="100%" stop-color="#e372a8"/>
        </radialGradient>
        <linearGradient id="s1_blade" x1="16" y1="80" x2="82" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#d63384"/>
          <stop offset="48%" stop-color="#ff6eb4"/>
          <stop offset="82%" stop-color="#ffd9ec"/>
          <stop offset="100%" stop-color="#fffbe0"/>
        </linearGradient>
      </defs>
      <circle cx="48" cy="48" r="45" fill="url(#s1_cbg)"/>
      <!-- Soft rosy bloom behind slashes -->
      <ellipse cx="48" cy="48" rx="34" ry="26" transform="rotate(-38 48 48)" fill="#ff5ca8" opacity="0.24"/>
      <!-- 3 Sweeping Diagonal Cat-Claw Slash Arcs (Action-first silhouette!) -->
      <path d="M15 58C26 36 46 20 71 14C56 26 42 40 28 63C23 64 18 62 15 58Z" fill="url(#s1_blade)" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M21 75C34 49 54 31 83 22C66 37 50 53 35 79C29 80 24 78 21 75Z" fill="url(#s1_blade)" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
      <path d="M39 83C51 62 66 47 86 38C74 52 63 66 51 85C46 86 42 85 39 83Z" fill="url(#s1_blade)" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
      <!-- Bright white painterly slash cores -->
      <path d="M24 52C34 36 49 24 65 18" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" opacity="0.9"/>
      <path d="M31 69C44 48 60 34 77 26" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.95"/>
      <path d="M48 77C58 62 69 51 81 43" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity="0.9"/>
      <!-- Sparkles -->
      <path d="M77 14L79.2 19.8L85 22L79.2 24.2L77 30L74.8 24.2L69 22L74.8 19.8L77 14Z" fill="#fff49c" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M23 24L24.8 28.5L29.5 30.2L24.8 32L23 36.5L21.2 32L16.5 30.2L21.2 28.5L23 24Z" fill="#ffffff" stroke="#d44b8f" stroke-width="1.5" stroke-linejoin="round"/>
    </svg>`,
    passiveSvg: `<svg viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="s1_hbg" cx="38%" cy="30%" r="72%">
          <stop offset="0%" stop-color="#fffce6"/>
          <stop offset="56%" stop-color="#ffe8a3"/>
          <stop offset="100%" stop-color="#f0ad41"/>
        </radialGradient>
        <radialGradient id="s1_pot" cx="35%" cy="32%" r="70%">
          <stop offset="0%" stop-color="#ffe780"/>
          <stop offset="52%" stop-color="#f5a223"/>
          <stop offset="100%" stop-color="#b85b0d"/>
        </radialGradient>
      </defs>
      <rect x="4" y="4" width="88" height="88" rx="22" fill="url(#s1_hbg)"/>
      <!-- Honey dipper poking out -->
      <path d="M58 31L75 14" stroke="#9e5b27" stroke-width="6" stroke-linecap="round"/>
      <path d="M58 31L75 14" stroke="#d68b49" stroke-width="2.6" stroke-linecap="round"/>
      <ellipse cx="75" cy="15" rx="7" ry="5" transform="rotate(-45 75 15)" fill="#ffcf47" stroke="${INK}" stroke-width="2.6"/>
      <!-- Shaded plump honey pot -->
      <path d="M29 31H67C76 40 78 58 72 72C67 80 58 83 48 83C38 83 29 80 24 72C18 58 20 40 29 31Z" fill="url(#s1_pot)" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <!-- Overflowing glossy golden honey drip -->
      <path d="M27 32C29 44 35 46 38 39C42 50 51 50 54 39C59 47 67 45 69 32" fill="#ffe66b" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M44 45C46 53 43 58 40 58C37 58 36 52 39 45" fill="#ffe66b" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      <!-- Rim -->
      <rect x="26" y="21" width="44" height="12" rx="6" fill="#d48948" stroke="${INK}" stroke-width="3.6"/>
      <!-- Cream label + bee emblem -->
      <ellipse cx="48" cy="63" rx="14" ry="9.5" fill="#fff7db" stroke="${INK}" stroke-width="2.6"/>
      <path d="M42 63H54M45 59H51" stroke="#c96b10" stroke-width="2.4" stroke-linecap="round"/>
      <!-- Glossy shine -->
      <path d="M26 52C26 60 28 67 32 72" stroke="#fff8d6" stroke-width="3.6" stroke-linecap="round" opacity="0.72"/>
      <path d="M20 22L21.8 26.5L26.5 28.2L21.8 30L20 34.5L18.2 30L13.5 28.2L18.2 26.5L20 22Z" fill="#fff9c4" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
    </svg>`
  },
  {
    id: 'style2',
    name: '样式 2 · 动态剪影风',
    tag: '实战最清晰',
    summary: '高对比双色大剪影 + 利落破空线条，去繁就简，在手机 36px 小格子里 0.1 秒秒认！',
    pros: '视觉噪点最少、轮廓冲击力最强，极适合快节奏割草 HUD。',
    activeSvg: `<svg viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="48" cy="48" r="45" fill="#4b233a"/>
      <circle cx="48" cy="48" r="39" fill="#6b294f"/>
      <!-- Bold high-contrast triple crescent claw slashes -->
      <path d="M16 54C28 31 48 16 74 13C57 26 42 40 27 61L16 54Z" fill="#ff74b8" stroke="#fff7fb" stroke-width="3" stroke-linejoin="round"/>
      <path d="M20 74C35 46 57 28 85 21C67 38 51 54 35 81L20 74Z" fill="#ffe169" stroke="#fffef5" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M41 84C53 62 67 48 86 40C74 55 63 68 52 86L41 84Z" fill="#ff74b8" stroke="#fff7fb" stroke-width="3" stroke-linejoin="round"/>
      <!-- Dynamic speed sparks -->
      <circle cx="24" cy="28" r="3.5" fill="#ffe169"/>
      <circle cx="76" cy="68" r="3" fill="#ff9ed0"/>
    </svg>`,
    passiveSvg: `<svg viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="4" width="88" height="88" rx="22" fill="#593518"/>
      <rect x="10" y="10" width="76" height="76" rx="17" fill="#7c4b1e"/>
      <!-- Crisp high-contrast silhouette honey jar -->
      <path d="M30 32H66C74 41 76 58 70 71C65 78 57 81 48 81C39 81 31 78 26 71C20 58 22 41 30 32Z" fill="#ffc436" stroke="#fff8de" stroke-width="3.6" stroke-linejoin="round"/>
      <path d="M28 32C31 44 37 45 41 38C45 47 52 47 56 38C60 45 66 44 68 32" fill="#fff3a8"/>
      <rect x="27" y="21" width="42" height="11" rx="5.5" fill="#fff5d4" stroke="#4b2d1b" stroke-width="3"/>
      <!-- Area-expand arrows icon inside jar (instant stat clarity!) -->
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
    activeSvg: `<svg viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="48" cy="48" r="45" fill="#ffeef6"/>
      <circle cx="48" cy="48" r="39" fill="#ffd9ea" stroke="#ffffff" stroke-width="3" stroke-dasharray="6 5"/>
      <!-- White sticker backing around triple curved slashes -->
      <g stroke="#ffffff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round">
        <path d="M20 56C31 37 48 24 70 18"/>
        <path d="M25 73C38 50 56 35 80 28"/>
        <path d="M43 80C54 63 66 52 82 44"/>
      </g>
      <!-- Candy pink-peach curved slashes with cozy cocoa outline -->
      <path d="M20 56C31 37 48 24 70 18" stroke="${INK}" stroke-width="7.5" stroke-linecap="round"/>
      <path d="M25 73C38 50 56 35 80 28" stroke="${INK}" stroke-width="8.5" stroke-linecap="round"/>
      <path d="M43 80C54 63 66 52 82 44" stroke="${INK}" stroke-width="7.5" stroke-linecap="round"/>
      <path d="M20 56C31 37 48 24 70 18" stroke="#ff82bc" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M25 73C38 50 56 35 80 28" stroke="#ff6ba8" stroke-width="5" stroke-linecap="round"/>
      <path d="M43 80C54 63 66 52 82 44" stroke="#ff82bc" stroke-width="4.2" stroke-linecap="round"/>
      <!-- Little cute paw charm badge in corner -->
      <circle cx="71" cy="24" r="9" fill="#fff7b2" stroke="${INK}" stroke-width="2.4"/>
      <circle cx="71" cy="26" r="3.4" fill="#ff7db5"/>
      <circle cx="67.2" cy="21.5" r="1.6" fill="#ff7db5"/>
      <circle cx="71" cy="20.2" r="1.6" fill="#ff7db5"/>
      <circle cx="74.8" cy="21.5" r="1.6" fill="#ff7db5"/>
    </svg>`,
    passiveSvg: `<svg viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="4" width="88" height="88" rx="22" fill="#fff8e0"/>
      <rect x="10" y="10" width="76" height="76" rx="17" fill="#ffefc2" stroke="#ffffff" stroke-width="3" stroke-dasharray="6 5"/>
      <!-- White sticker die-cut outline behind honey pot -->
      <path d="M30 33H66C74 42 75 58 69 70C64 77 56 80 48 80C40 80 32 77 27 70C21 58 22 42 30 33Z" fill="#ffffff" stroke="#ffffff" stroke-width="11" stroke-linejoin="round"/>
      <rect x="27" y="21" width="42" height="12" rx="6" fill="#ffffff" stroke="#ffffff" stroke-width="10"/>
      <!-- Cozy flat-pastel storybook honey pot -->
      <path d="M30 33H66C74 42 75 58 69 70C64 77 56 80 48 80C40 80 32 77 27 70C21 58 22 42 30 33Z" fill="#ffbe44" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
      <path d="M29 33C31 43 37 44 40 38C44 46 52 46 56 38C59 44 65 43 67 33" fill="#ffe985" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      <rect x="28" y="22" width="40" height="11" rx="5.5" fill="#df9b5d" stroke="${INK}" stroke-width="3.4"/>
      <circle cx="48" cy="61" r="10" fill="#fffdf2" stroke="${INK}" stroke-width="2.4"/>
      <circle cx="48" cy="61" r="4.2" fill="#ff9f2e"/>
    </svg>`
  }
];

/**
 * Upright Chibi Dog Hero Costume Design Comparisons (Option A: Explorer Hat vs Option B: Red Cape Knight)
 * Matching the exact upright two-legged proportions & dark-brown ink outline of cat_hero.webp & rabbit_hero.webp
 * so the user can pick A or B before final AI gouache painting once HTTP 503 clears.
 */
export interface DogDesignOption {
  id: 'explorer' | 'knight';
  title: string;
  tag: string;
  costume: string;
  vibe: string;
  zoomiesNote: string;
  svg: string;
}

export const DOG_DESIGN_OPTIONS: DogDesignOption[] = [
  {
    id: 'explorer',
    title: '方案 A · 探险小帽奶狗',
    tag: '阳光童话风',
    costume: '天青探险小帽（配护目镜） + 斜挎小水壶包 + 手举发光大骨棒',
    vibe: '和橘猫法师（巫师帽+斜挎包）、小兔园丁（草帽+背带裤）形成完美的「三顶帽子探险小队」！',
    zoomiesNote: '疯跑变身时护目镜拉下来变墨镜，冲刺超带感！',
    svg: `<svg viewBox="0 0 180 190" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="da_fur" cx="42%" cy="35%" r="68%">
          <stop offset="0%" stop-color="#fff6d8"/>
          <stop offset="65%" stop-color="#f7d694"/>
          <stop offset="100%" stop-color="#dfaa57"/>
        </radialGradient>
        <linearGradient id="da_cap" x1="40" y1="16" x2="120" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#7ce0f5"/>
          <stop offset="100%" stop-color="#359ec4"/>
        </linearGradient>
      </defs>
      <!-- Wagging tail -->
      <path d="M48 134C26 130 22 104 34 94C42 100 44 114 52 124" fill="url(#da_fur)" stroke="${INK}" stroke-width="4.2" stroke-linejoin="round"/>
      <!-- Stubby upright legs -->
      <rect x="61" y="146" width="21" height="24" rx="10" fill="url(#da_fur)" stroke="${INK}" stroke-width="4"/>
      <rect x="94" y="146" width="21" height="24" rx="10" fill="url(#da_fur)" stroke="${INK}" stroke-width="4"/>
      <!-- Plump upright body -->
      <ellipse cx="88" cy="126" rx="34" ry="30" fill="url(#da_fur)" stroke="${INK}" stroke-width="4.2"/>
      <ellipse cx="90" cy="130" rx="19" ry="18" fill="#fffaf0"/>
      <!-- Explorer blue vest/strap & satchel -->
      <path d="M107 104L63 141" stroke="#359ec4" stroke-width="7.5" stroke-linecap="round"/>
      <path d="M107 104L63 141" stroke="${INK}" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="0"/>
      <rect x="48" y="127" width="22" height="20" rx="6" fill="#c97d3c" stroke="${INK}" stroke-width="3.6"/>
      <circle cx="59" cy="136" r="3" fill="#ffe266"/>
      <!-- Left paw -->
      <ellipse cx="52" cy="117" rx="11" ry="8" transform="rotate(-24 52 117)" fill="url(#da_fur)" stroke="${INK}" stroke-width="3.8"/>
      <!-- Right paw holding glowing bone staff -->
      <ellipse cx="122" cy="113" rx="11" ry="8" transform="rotate(20 122 113)" fill="url(#da_fur)" stroke="${INK}" stroke-width="3.8"/>
      <g transform="translate(136 82) rotate(24)">
        <circle cx="0" cy="-16" r="22" fill="#82ecff" opacity="0.32"/>
        <path d="M-6 -26V26" stroke="#fffdf5" stroke-width="11" stroke-linecap="round"/>
        <path d="M-6 -26V26" stroke="${INK}" stroke-width="15" stroke-linecap="round"/>
        <path d="M-6 -26V26" stroke="#fffdf5" stroke-width="8.5" stroke-linecap="round"/>
        <circle cx="-11" cy="-27" r="7" fill="#fffdf5" stroke="${INK}" stroke-width="3.4"/>
        <circle cx="-1" cy="-27" r="7" fill="#fffdf5" stroke="${INK}" stroke-width="3.4"/>
        <circle cx="-11" cy="27" r="7" fill="#fffdf5" stroke="${INK}" stroke-width="3.4"/>
        <circle cx="-1" cy="27" r="7" fill="#fffdf5" stroke="${INK}" stroke-width="3.4"/>
      </g>
      <!-- Chubby Puppy Head -->
      <ellipse cx="88" cy="80" rx="39" ry="32" fill="url(#da_fur)" stroke="${INK}" stroke-width="4.2"/>
      <!-- Floppy puppy ears -->
      <ellipse cx="47" cy="86" rx="13" ry="22" transform="rotate(14 47 86)" fill="#e3b15e" stroke="${INK}" stroke-width="4"/>
      <ellipse cx="129" cy="86" rx="13" ry="22" transform="rotate(-14 129 86)" fill="#e3b15e" stroke="${INK}" stroke-width="4"/>
      <!-- Soft muzzle patch -->
      <ellipse cx="90" cy="91" rx="18" ry="12" fill="#fffbf0"/>
      <!-- Rosy cheeks -->
      <ellipse cx="66" cy="91" rx="7.5" ry="4.5" fill="#ff98a8" opacity="0.6"/>
      <ellipse cx="112" cy="91" rx="7.5" ry="4.5" fill="#ff98a8" opacity="0.6"/>
      <!-- Eyes, nose, happy tongue -->
      <circle cx="74" cy="80" r="5" fill="${INK}"/>
      <circle cx="104" cy="80" r="5" fill="${INK}"/>
      <circle cx="72.5" cy="78.2" r="1.8" fill="#ffffff"/>
      <circle cx="102.5" cy="78.2" r="1.8" fill="#ffffff"/>
      <ellipse cx="90" cy="86" rx="5.2" ry="3.8" fill="${INK}"/>
      <path d="M84 92Q90 98 96 92" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M87 95C87 102 93 102 93 95" fill="#ff7b9c" stroke="${INK}" stroke-width="2.2"/>
      <!-- Tilted Sky-Blue Explorer Cap + Goggles -->
      <path d="M51 58C55 32 72 22 92 24C112 26 124 38 126 58Z" fill="url(#da_cap)" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M46 58C74 52 108 53 136 62C126 68 90 66 46 58Z" fill="#2c89ad" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>
      <!-- Cute brass adventurer goggles resting on hat! -->
      <rect x="65" y="34" width="18" height="14" rx="7" fill="#ffe878" stroke="${INK}" stroke-width="3.2"/>
      <rect x="89" y="34" width="18" height="14" rx="7" fill="#ffe878" stroke="${INK}" stroke-width="3.2"/>
      <circle cx="74" cy="41" r="4.2" fill="#9ff2ff"/>
      <circle cx="98" cy="41" r="4.2" fill="#9ff2ff"/>
      <path d="M83 41H89" stroke="${INK}" stroke-width="3.4"/>
    </svg>`
  },
  {
    id: 'knight',
    title: '方案 B · 红披风骑士奶狗',
    tag: '英雄主角感',
    costume: '飘逸小英雄红披风 + 金色颈圈小铃铛 + 手举发光大骨棒',
    vibe: '头顶完整露出毛茸茸圆脑袋与大垂耳，一抹正红披风在绿色草坪上极其醒目、最有“小队长”辨识度！',
    zoomiesNote: '疯跑变身时红披风迎风拉出彩虹尾迹 + 戴上酷炫墨镜！',
    svg: `<svg viewBox="0 0 180 190" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="dk_fur" cx="42%" cy="35%" r="68%">
          <stop offset="0%" stop-color="#fff6d8"/>
          <stop offset="65%" stop-color="#f7d694"/>
          <stop offset="100%" stop-color="#dfaa57"/>
        </radialGradient>
        <linearGradient id="dk_cape" x1="35" y1="98" x2="128" y2="164" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#ff6570"/>
          <stop offset="100%" stop-color="#c9283b"/>
        </linearGradient>
      </defs>
      <!-- Fluttering hero crimson cape behind body! -->
      <path d="M56 104C34 114 22 142 28 162C56 168 110 166 134 156C136 138 128 114 118 104Z" fill="url(#dk_cape)" stroke="${INK}" stroke-width="4.2" stroke-linejoin="round"/>
      <path d="M36 154C62 158 102 158 128 148" stroke="#ffe169" stroke-width="3.4" stroke-linecap="round"/>
      <!-- Stubby upright legs -->
      <rect x="61" y="146" width="21" height="24" rx="10" fill="url(#dk_fur)" stroke="${INK}" stroke-width="4"/>
      <rect x="94" y="146" width="21" height="24" rx="10" fill="url(#dk_fur)" stroke="${INK}" stroke-width="4"/>
      <!-- Plump upright body -->
      <ellipse cx="88" cy="126" rx="34" ry="30" fill="url(#dk_fur)" stroke="${INK}" stroke-width="4.2"/>
      <ellipse cx="90" cy="130" rx="19" ry="18" fill="#fffaf0"/>
      <!-- Red cape collar + shiny golden bell clasp! -->
      <path d="M58 101C72 114 104 114 118 101C114 116 102 121 88 121C74 121 62 116 58 101Z" fill="#e6394c" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>
      <circle cx="88" cy="117" r="7.5" fill="#ffd84d" stroke="${INK}" stroke-width="3"/>
      <circle cx="88" cy="119" r="2" fill="${INK}"/>
      <!-- Left paw -->
      <ellipse cx="52" cy="117" rx="11" ry="8" transform="rotate(-24 52 117)" fill="url(#dk_fur)" stroke="${INK}" stroke-width="3.8"/>
      <!-- Right paw holding glowing bone staff -->
      <ellipse cx="122" cy="113" rx="11" ry="8" transform="rotate(20 122 113)" fill="url(#dk_fur)" stroke="${INK}" stroke-width="3.8"/>
      <g transform="translate(136 82) rotate(24)">
        <circle cx="0" cy="-16" r="22" fill="#82ecff" opacity="0.32"/>
        <path d="M-6 -26V26" stroke="${INK}" stroke-width="15" stroke-linecap="round"/>
        <path d="M-6 -26V26" stroke="#fffdf5" stroke-width="8.5" stroke-linecap="round"/>
        <circle cx="-11" cy="-27" r="7" fill="#fffdf5" stroke="${INK}" stroke-width="3.4"/>
        <circle cx="-1" cy="-27" r="7" fill="#fffdf5" stroke="${INK}" stroke-width="3.4"/>
        <circle cx="-11" cy="27" r="7" fill="#fffdf5" stroke="${INK}" stroke-width="3.4"/>
        <circle cx="-1" cy="27" r="7" fill="#fffdf5" stroke="${INK}" stroke-width="3.4"/>
      </g>
      <!-- Uncovered fluffy round puppy head + top tuft -->
      <ellipse cx="88" cy="74" rx="40" ry="34" fill="url(#dk_fur)" stroke="${INK}" stroke-width="4.2"/>
      <path d="M82 40C84 31 92 31 93 39C98 33 103 37 98 43" fill="url(#dk_fur)" stroke="${INK}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- Big soft floppy ears -->
      <ellipse cx="45" cy="79" rx="14" ry="23" transform="rotate(16 45 79)" fill="#e3b15e" stroke="${INK}" stroke-width="4"/>
      <ellipse cx="131" cy="79" rx="14" ry="23" transform="rotate(-16 131 79)" fill="#e3b15e" stroke="${INK}" stroke-width="4"/>
      <!-- Cute eyebrows & face -->
      <ellipse cx="90" cy="86" rx="18" ry="12" fill="#fffbf0"/>
      <ellipse cx="66" cy="86" rx="7.5" ry="4.5" fill="#ff98a8" opacity="0.6"/>
      <ellipse cx="112" cy="86" rx="7.5" ry="4.5" fill="#ff98a8" opacity="0.6"/>
      <circle cx="74" cy="74" r="5.2" fill="${INK}"/>
      <circle cx="104" cy="74" r="5.2" fill="${INK}"/>
      <circle cx="72.4" cy="72" r="1.9" fill="#ffffff"/>
      <circle cx="102.4" cy="72" r="1.9" fill="#ffffff"/>
      <ellipse cx="90" cy="81" rx="5.2" ry="3.8" fill="${INK}"/>
      <path d="M84 87Q90 93 96 87" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M87 90C87 97 93 97 93 90" fill="#ff7b9c" stroke="${INK}" stroke-width="2.2"/>
    </svg>`
  }
];
