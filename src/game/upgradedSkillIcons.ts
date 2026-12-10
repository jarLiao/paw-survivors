import { ActiveSkillId } from './types';

const INK = '#4b2d1b';

/**
 * Richly shaded B+ Storybook Skill Medallion Icons (upgraded from flat v1 SVGs):
 * multi-stop gouache radial shading, glossy specular highlights, luminous magic trails,
 * and consistent warm cocoa ink outlines matching cat_hero.webp & rabbit_hero.webp.
 */
export const UPGRADED_SKILL_ICONS: Record<ActiveSkillId, string> = {
  cat_claw: `<svg viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="cc_bg" cx="35%" cy="30%" r="72%">
        <stop offset="0%" stop-color="#fff4fa"/>
        <stop offset="55%" stop-color="#ffd0e6"/>
        <stop offset="100%" stop-color="#f796c3"/>
      </radialGradient>
      <radialGradient id="cc_pad" cx="38%" cy="30%" r="68%">
        <stop offset="0%" stop-color="#ffbcdb"/>
        <stop offset="52%" stop-color="#ff69aa"/>
        <stop offset="100%" stop-color="#d6387c"/>
      </radialGradient>
      <linearGradient id="cc_slash" x1="12" y1="78" x2="84" y2="14" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#ff5ea8" stop-opacity="0.15"/>
        <stop offset="45%" stop-color="#ff77bb"/>
        <stop offset="100%" stop-color="#fff8d6"/>
      </linearGradient>
    </defs>
    <!-- Soft inner aura -->
    <circle cx="48" cy="48" r="44" fill="url(#cc_bg)"/>
    <!-- Sweeping luminous triple claw slash ribbons -->
    <path d="M14 68C26 42 48 24 79 16" stroke="url(#cc_slash)" stroke-width="9" stroke-linecap="round"/>
    <path d="M22 79C36 53 56 36 85 28" stroke="url(#cc_slash)" stroke-width="7.5" stroke-linecap="round"/>
    <path d="M18 66C30 44 50 28 77 19" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" opacity="0.9"/>
    <path d="M26 76C39 54 57 39 83 30" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" opacity="0.85"/>
    <!-- Plump hand-painted pink cat paw -->
    <g transform="translate(2 4) rotate(-8 48 48)">
      <ellipse cx="47" cy="59" rx="19" ry="14.5" fill="url(#cc_pad)" stroke="${INK}" stroke-width="4"/>
      <ellipse cx="42" cy="54" rx="7.5" ry="4" transform="rotate(-12 42 54)" fill="#ffe0ef" opacity="0.78"/>
      <ellipse cx="26" cy="41" rx="7.2" ry="9.8" transform="rotate(-26 26 41)" fill="url(#cc_pad)" stroke="${INK}" stroke-width="3.8"/>
      <ellipse cx="39" cy="31" rx="7.4" ry="10.4" transform="rotate(-8 39 31)" fill="url(#cc_pad)" stroke="${INK}" stroke-width="3.8"/>
      <ellipse cx="55" cy="31" rx="7.4" ry="10.4" transform="rotate(8 55 31)" fill="url(#cc_pad)" stroke="${INK}" stroke-width="3.8"/>
      <ellipse cx="68" cy="41" rx="7.2" ry="9.8" transform="rotate(26 68 41)" fill="url(#cc_pad)" stroke="${INK}" stroke-width="3.8"/>
      <!-- Glossy toe bean shine dots -->
      <circle cx="24" cy="37" r="2.3" fill="#fff4fa"/>
      <circle cx="37.5" cy="27" r="2.5" fill="#fff4fa"/>
      <circle cx="53.5" cy="27" r="2.5" fill="#fff4fa"/>
      <circle cx="66" cy="37" r="2.3" fill="#fff4fa"/>
    </g>
    <!-- Twinkling golden fairy sparkles -->
    <path d="M76 16L78.2 21.8L84 24L78.2 26.2L76 32L73.8 26.2L68 24L73.8 21.8L76 16Z" fill="#fff394" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M19 26L20.5 30L24.5 31.5L20.5 33L19 37L17.5 33L13.5 31.5L17.5 30L19 26Z" fill="#ffffff" stroke="#e05697" stroke-width="1.4" stroke-linejoin="round"/>
  </svg>`,

  bear_paw: `<svg viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="bp_bg" cx="50%" cy="42%" r="65%">
        <stop offset="0%" stop-color="#fffce0"/>
        <stop offset="58%" stop-color="#ffe799"/>
        <stop offset="100%" stop-color="#f2a93b"/>
      </radialGradient>
      <radialGradient id="bp_pad" cx="38%" cy="28%" r="70%">
        <stop offset="0%" stop-color="#fff094"/>
        <stop offset="48%" stop-color="#ffba33"/>
        <stop offset="100%" stop-color="#c96b10"/>
      </radialGradient>
    </defs>
    <circle cx="48" cy="48" r="44" fill="url(#bp_bg)"/>
    <!-- Concentric golden honey shockwave rings -->
    <ellipse cx="48" cy="54" rx="39" ry="30" stroke="#fff7bf" stroke-width="5.5" opacity="0.88"/>
    <ellipse cx="48" cy="54" rx="33" ry="25" stroke="#ff9f1a" stroke-width="2.6" stroke-dasharray="10 6" opacity="0.8"/>
    <!-- Bear claws peeking on top of toes -->
    <path d="M22 33L17 24L27 28Z" fill="#fff7d6" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M38 22L36 12L44 20Z" fill="#fff7d6" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M58 22L60 12L52 20Z" fill="#fff7d6" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M74 33L79 24L69 28Z" fill="#fff7d6" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <!-- Plump golden amber bear paw -->
    <ellipse cx="48" cy="61" rx="22.5" ry="15.5" fill="url(#bp_pad)" stroke="${INK}" stroke-width="4.2"/>
    <ellipse cx="43" cy="55" rx="9" ry="4.5" transform="rotate(-10 43 55)" fill="#fff8c4" opacity="0.82"/>
    <!-- Honey droplet sheen -->
    <path d="M62 67C64 73 61 78 58 78C55 78 54 73 57 68" fill="#ffd84d" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <ellipse cx="24" cy="42" rx="7.8" ry="10.2" transform="rotate(-26 24 42)" fill="url(#bp_pad)" stroke="${INK}" stroke-width="3.8"/>
    <ellipse cx="39" cy="31" rx="8" ry="10.8" transform="rotate(-9 39 31)" fill="url(#bp_pad)" stroke="${INK}" stroke-width="3.8"/>
    <ellipse cx="57" cy="31" rx="8" ry="10.8" transform="rotate(9 57 31)" fill="url(#bp_pad)" stroke="${INK}" stroke-width="3.8"/>
    <ellipse cx="72" cy="42" rx="7.8" ry="10.2" transform="rotate(26 72 42)" fill="url(#bp_pad)" stroke="${INK}" stroke-width="3.8"/>
    <circle cx="22" cy="38" r="2.4" fill="#fffbe0"/>
    <circle cx="37.5" cy="27" r="2.6" fill="#fffbe0"/>
    <circle cx="55.5" cy="27" r="2.6" fill="#fffbe0"/>
    <circle cx="70" cy="38" r="2.4" fill="#fffbe0"/>
    <!-- Impact star sparkle -->
    <path d="M16 64L18 69L23 71L18 73L16 78L14 73L9 71L14 69L16 64Z" fill="#fff9b8" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
  </svg>`,

  dog_swirl: `<svg viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="ds_bg" cx="40%" cy="35%" r="68%">
        <stop offset="0%" stop-color="#f0fdff"/>
        <stop offset="56%" stop-color="#b8f0ff"/>
        <stop offset="100%" stop-color="#48bddc"/>
      </radialGradient>
      <linearGradient id="ds_wind" x1="14" y1="68" x2="82" y2="24" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#1ca6d1"/>
        <stop offset="55%" stop-color="#6ee8ff"/>
        <stop offset="100%" stop-color="#ffffff"/>
      </linearGradient>
      <linearGradient id="ds_bone" x1="20" y1="30" x2="72" y2="66" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="68%" stop-color="#fff4db"/>
        <stop offset="100%" stop-color="#e5caa0"/>
      </linearGradient>
    </defs>
    <circle cx="48" cy="48" r="44" fill="url(#ds_bg)"/>
    <!-- Luminous turquoise spinning cyclone arcs -->
    <path d="M19 64C10 47 18 22 40 15C58 9 77 19 82 36" stroke="url(#ds_wind)" stroke-width="10" stroke-linecap="round"/>
    <path d="M77 32C86 49 78 74 56 81C38 87 20 77 14 60" stroke="#2cb4db" stroke-width="7" stroke-linecap="round" opacity="0.65"/>
    <path d="M23 59C16 45 23 26 42 20C57 15 71 22 76 34" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" opacity="0.9"/>
    <!-- Hero shaded glowing bone -->
    <g transform="rotate(-32 48 48)">
      <path d="M27 38H69C72.5 32.5 80.5 33.2 82 39.6C83 44 80 47 77.2 48C80.5 49.5 83 53 81.5 57.2C79.5 62.8 72 63 69 58H27C24 63 16.5 62.8 14.5 57.2C13 53 15.5 49.5 18.8 48C16 47 13 44 14 39.6C15.5 33.2 23.5 32.5 27 38Z" fill="url(#ds_bone)" stroke="${INK}" stroke-width="4.2" stroke-linejoin="round"/>
      <!-- Glossy bone highlight -->
      <path d="M30 43.5H66" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round" opacity="0.9"/>
      <circle cx="20.5" cy="41.5" r="2.6" fill="#ffffff"/>
      <circle cx="75.5" cy="41.5" r="2.6" fill="#ffffff"/>
    </g>
    <!-- Wind sparkles -->
    <path d="M22 22L24 27L29 29L24 31L22 36L20 31L15 29L20 27L22 22Z" fill="#fff7a8" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M74 62L75.8 66.2L80 68L75.8 69.8L74 74L72.2 69.8L68 68L72.2 66.2L74 62Z" fill="#ffffff" stroke="#1c9cc4" stroke-width="1.4" stroke-linejoin="round"/>
  </svg>`,

  carrot_split: `<svg viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="cs_bg" cx="42%" cy="38%" r="68%">
        <stop offset="0%" stop-color="#fff9e8"/>
        <stop offset="56%" stop-color="#ffdcb8"/>
        <stop offset="100%" stop-color="#f79b59"/>
      </radialGradient>
      <linearGradient id="cs_body" x1="68" y1="22" x2="20" y2="74" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#ffc04d"/>
        <stop offset="48%" stop-color="#ff7821"/>
        <stop offset="100%" stop-color="#d63d0e"/>
      </linearGradient>
      <linearGradient id="cs_leaf" x1="56" y1="14" x2="82" y2="38" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#84ef67"/>
        <stop offset="100%" stop-color="#2fa845"/>
      </linearGradient>
    </defs>
    <circle cx="48" cy="48" r="44" fill="url(#cs_bg)"/>
    <!-- Fiery comet speed trails -->
    <path d="M62 20L82 12L71 31" stroke="#ffe47a" stroke-width="5" stroke-linecap="round" opacity="0.85"/>
    <path d="M18 46L34 30" stroke="#fff3a8" stroke-width="4" stroke-linecap="round" opacity="0.85"/>
    <!-- Splitting mini carrot (bottom-right) -->
    <g transform="translate(56 54) rotate(22) scale(0.56)">
      <path d="M30 8C34 -2 42 -4 46 0C44 6 39 10 33 12" fill="url(#cs_leaf)" stroke="${INK}" stroke-width="4.4" stroke-linejoin="round"/>
      <path d="M26 10C34 15 34 25 24 35C14 45 2 50 -2 46C-6 42 0 30 10 20C16 14 21 9 26 10Z" fill="url(#cs_body)" stroke="${INK}" stroke-width="4.8" stroke-linejoin="round"/>
    </g>
    <!-- Main hero shaded tangerine carrot -->
    <g transform="translate(-4 2)">
      <path d="M58 30C62 17 70 11 77 14C76 21 71 27 64 32" fill="url(#cs_leaf)" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
      <path d="M62 34C73 28 82 30 84 37C78 41 71 42 64 39" fill="url(#cs_leaf)" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
      <path d="M52 26C52 15 58 9 64 10C64 17 62 23 57 29" fill="#89f06c" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
      <path d="M55 28C65 34 65 46 53 59C40 72 22 81 17 76C12 71 21 53 34 40C42 32 49 26 55 28Z" fill="url(#cs_body)" stroke="${INK}" stroke-width="4.2" stroke-linejoin="round"/>
      <!-- Ridges & glossy highlight -->
      <path d="M44 40L51 47M33 53L39 59" stroke="#b5330a" stroke-width="3" stroke-linecap="round"/>
      <path d="M47 35C40 40 31 49 26 57" stroke="#ffe4b5" stroke-width="3.6" stroke-linecap="round"/>
    </g>
    <!-- Split impact sparkles -->
    <path d="M22 24L24.2 29.8L30 32L24.2 34.2L22 40L19.8 34.2L14 32L19.8 29.8L22 24Z" fill="#fff394" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
  </svg>`
};

export function upgradedSkillIcon(id: ActiveSkillId, className = 'ui-svg-icon'): string {
  return `<span class="${className}" aria-hidden="true">${UPGRADED_SKILL_ICONS[id]}</span>`;
}
