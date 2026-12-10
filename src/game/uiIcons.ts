import { ActiveSkillId, PassiveId } from './types';

const INK = '#4b2d1b';

export type UiIconName =
  | ActiveSkillId
  | PassiveId
  | 'snack'
  | 'sound_on'
  | 'sound_off'
  | 'pause'
  | 'play'
  | 'reroll'
  | 'heart'
  | 'kills'
  | 'crown'
  | 'sparkle'
  | 'trophy'
  | 'magnet_event'
  | 'bolt'
  | 'leaf_left'
  | 'leaf_right';

const ICONS: Record<UiIconName, string> = {
  cat_claw: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="24" cy="30" rx="11" ry="8.5" fill="#ff7db5" stroke="${INK}" stroke-width="3"/>
    <ellipse cx="22" cy="28" rx="4.5" ry="2.5" fill="#ffc4df"/>
    <ellipse cx="12" cy="19" rx="4.2" ry="5.6" transform="rotate(-22 12 19)" fill="#ff7db5" stroke="${INK}" stroke-width="2.8"/>
    <ellipse cx="19.5" cy="13.5" rx="4.2" ry="5.8" transform="rotate(-7 19.5 13.5)" fill="#ff7db5" stroke="${INK}" stroke-width="2.8"/>
    <ellipse cx="28.5" cy="13.5" rx="4.2" ry="5.8" transform="rotate(7 28.5 13.5)" fill="#ff7db5" stroke="${INK}" stroke-width="2.8"/>
    <ellipse cx="36" cy="19" rx="4.2" ry="5.6" transform="rotate(22 36 19)" fill="#ff7db5" stroke="${INK}" stroke-width="2.8"/>
  </svg>`,

  bear_paw: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="24" cy="31" rx="12.5" ry="8.8" fill="#ffb838" stroke="${INK}" stroke-width="3"/>
    <ellipse cx="22" cy="29" rx="5" ry="2.6" fill="#ffe799"/>
    <ellipse cx="11.5" cy="19.5" rx="4.4" ry="5.8" transform="rotate(-24 11.5 19.5)" fill="#ffb838" stroke="${INK}" stroke-width="2.8"/>
    <ellipse cx="19.5" cy="13.5" rx="4.5" ry="6" transform="rotate(-8 19.5 13.5)" fill="#ffb838" stroke="${INK}" stroke-width="2.8"/>
    <ellipse cx="28.5" cy="13.5" rx="4.5" ry="6" transform="rotate(8 28.5 13.5)" fill="#ffb838" stroke="${INK}" stroke-width="2.8"/>
    <ellipse cx="36.5" cy="19.5" rx="4.4" ry="5.8" transform="rotate(24 36.5 19.5)" fill="#ffb838" stroke="${INK}" stroke-width="2.8"/>
  </svg>`,

  dog_swirl: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 31C8 24 11 13 20 10C29 7 37 12 38 19" stroke="#53d2ee" stroke-width="4" stroke-linecap="round"/>
    <g transform="rotate(-32 24 25)">
      <path d="M14 21H34C35.8 18.2 39.8 18.6 40.5 21.8C41 24 39.5 25.5 38.2 26C39.8 26.8 41 28.5 40.2 30.6C39.2 33.4 35.4 33.5 34 31H14C12.6 33.5 8.8 33.4 7.8 30.6C7 28.5 8.2 26.8 9.8 26C8.5 25.5 7 24 7.5 21.8C8.2 18.6 12.2 18.2 14 21Z" fill="#fffdf5" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
    </g>
  </svg>`,

  carrot_split: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M31 15C33 9 37 7 40 8C39 11 37 14 34 16" fill="#46c959" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M33 17C38 14 42 15 43 18C40 20 37 21 34 20" fill="#46c959" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M27 13C27 8 30 6 33 6C33 9 32 12 30 15" fill="#5ce06e" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M28 15C33 18 33 24 27 30C21 36 11 41 9 39C7 37 12 27 18 21C22 17 25 14 28 15Z" fill="#ff822e" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M21 21L25 25M16 28L19 31" stroke="#c9490c" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M23 18C20 20 16 24 14 27" stroke="#ffd49c" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  haste: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M18 11C18 8 21 8 21 5M26 12C26 9 29 9 29 6" stroke="#85d68a" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M33 20H37.5C40 20 41.5 22 41.5 24.5C41.5 27.5 39.5 29.5 36.5 29.5H33" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <path d="M11 18H34V29C34 34.5 29.5 38.5 22.5 38.5C15.5 38.5 11 34.5 11 29V18Z" fill="#fff4dd" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="22.5" cy="18" rx="11.5" ry="3.6" fill="#77d674" stroke="${INK}" stroke-width="2.6"/>
    <path d="M18 26C20 29 25 29 27 26" stroke="#ff7db5" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`,

  area: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M15 15H33C37 19 38 28 35 35C33 39 29 40 24 40C19 40 15 39 13 35C10 28 11 19 15 15Z" fill="#ffbf3c" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M14 15C15 20 18 21 20 18C22 22 26 22 28 18C30 21 33 20 34 15" fill="#ffe678" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <rect x="14" y="10" width="20" height="6" rx="3" fill="#d48948" stroke="${INK}" stroke-width="2.8"/>
    <ellipse cx="24" cy="29" rx="6.5" ry="4.5" fill="#fff5cf" stroke="${INK}" stroke-width="2.2"/>
  </svg>`,

  swift: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M8 22L16 17L13 24L20 22" stroke="#6ee2ff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M14 28L18 17L26 21C29 22 33 24 38 25C40.5 25.5 41.5 28 41 30.5C40.5 33 38.5 34 36 34H15C13 34 12.5 31 14 28Z" fill="#52c9e8" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M13 33.5H40.5" stroke="#fff7e3" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M13 35.5H40.5" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M22 23L26 25M25 20.5L28.5 22.5" stroke="#fff7e3" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  multishot: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M24 26C24 33 26 38 30 41" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="17" cy="18" r="7.5" fill="#58d166" stroke="${INK}" stroke-width="2.8"/>
    <circle cx="31" cy="18" r="7.5" fill="#6ee07a" stroke="${INK}" stroke-width="2.8"/>
    <circle cx="17" cy="30" r="7.5" fill="#4bbf59" stroke="${INK}" stroke-width="2.8"/>
    <circle cx="31" cy="30" r="7.5" fill="#58d166" stroke="${INK}" stroke-width="2.8"/>
    <circle cx="24" cy="24" r="3.5" fill="#ffe66d" stroke="${INK}" stroke-width="2"/>
  </svg>`,

  magnet: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M24 8V12" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <path d="M15 26C15 18 18 12 24 12C30 12 33 18 33 26L37 33H11L15 26Z" fill="#ffd24c" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="24" cy="36" r="4" fill="#ff8f3a" stroke="${INK}" stroke-width="2.6"/>
    <path d="M19 19C20 16 22 15 24 15" stroke="#fff9d6" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M39 14L41 11M41 19L44 18M9 14L7 11" stroke="#b084ff" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`,

  snack: `<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M35 24L43 17V31L35 24Z" fill="#ff9f5a" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <ellipse cx="22" cy="24" rx="14" ry="10" fill="#ffb86b" stroke="${INK}" stroke-width="3"/>
    <circle cx="15" cy="22" r="2.2" fill="${INK}"/>
    <path d="M21 18C23 21 23 27 21 30M26 19C28 22 28 26 26 29" stroke="#c96a24" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  sound_on: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M6 12H11L18 7V25L11 20H6V12Z" fill="#f7b249" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M22 12C24 13.8 24 18.2 22 20" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M25.5 9C28.5 12.2 28.5 19.8 25.5 23" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
  </svg>`,

  sound_off: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M6 12H11L18 7V25L11 20H6V12Z" fill="#d9c6a5" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M22 12L28 20M28 12L22 20" stroke="#d94646" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`,

  pause: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="8" y="7" width="5.5" height="18" rx="2.5" fill="#fff6df" stroke="${INK}" stroke-width="2.4"/>
    <rect x="18.5" y="7" width="5.5" height="18" rx="2.5" fill="#fff6df" stroke="${INK}" stroke-width="2.4"/>
  </svg>`,

  play: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M10 7.5L25 16L10 24.5V7.5Z" fill="#fff8e6" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
  </svg>`,

  reroll: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M24.5 13A9 9 0 1 0 25 19" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M25.5 7.5V13.5H19.5" stroke="${INK}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  heart: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M16 26.5C16 26.5 5 19.5 5 12C5 8.2 8 5.5 11.5 5.5C13.8 5.5 15.3 6.8 16 8.3C16.7 6.8 18.2 5.5 20.5 5.5C24 5.5 27 8.2 27 12C27 19.5 16 26.5 16 26.5Z" fill="#ff5a7a" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <ellipse cx="11" cy="11" rx="2" ry="1.3" transform="rotate(-30 11 11)" fill="#ffd1dc"/>
  </svg>`,

  kills: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M7 16C7 10 11 6.5 16 6.5C21 6.5 25 10 25 16C20 17.5 12 17.5 7 16Z" fill="#e64539" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/>
    <circle cx="12.5" cy="11.5" r="2" fill="#fff4d6"/>
    <circle cx="19.5" cy="12" r="1.8" fill="#fff4d6"/>
    <rect x="11.5" y="16.5" width="9" height="8.5" rx="4" fill="#fff2d6" stroke="${INK}" stroke-width="2.3"/>
  </svg>`,

  crown: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M5 23L7.5 10L13.5 15.5L16 8L18.5 15.5L24.5 10L27 23H5Z" fill="#ffd447" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="16" cy="18.5" r="2" fill="#ff4d6d"/>
  </svg>`,

  sparkle: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M16 3L19.5 12.5L29 16L19.5 19.5L16 29L12.5 19.5L3 16L12.5 12.5L16 3Z" fill="#ffe156" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  </svg>`,

  trophy: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 7H23V14C23 18.2 19.8 21 16 21C12.2 21 9 18.2 9 14V7Z" fill="#ffd24c" stroke="${INK}" stroke-width="2.4"/>
    <path d="M9 10H5.5C5.5 14 7 16 9.5 16.5M23 10H26.5C26.5 14 25 16 22.5 16.5" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M16 21V25M11 25H21" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`,

  magnet_event: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 11V17C9 21 12 24 16 24C20 24 23 21 23 17V11" stroke="#ff5268" stroke-width="5.5" stroke-linecap="round"/>
    <path d="M9 11V17C9 21 12 24 16 24C20 24 23 21 23 17V11" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
    <rect x="6" y="7" width="6" height="5" rx="1.5" fill="#e8f6ff" stroke="${INK}" stroke-width="2"/>
    <rect x="20" y="7" width="6" height="5" rx="1.5" fill="#e8f6ff" stroke="${INK}" stroke-width="2"/>
  </svg>`,

  bolt: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M18 4L8 17.5H15.5L14 28L24 14.5H16.5L18 4Z" fill="#ffe14d" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
  </svg>`,

  leaf_left: `<svg viewBox="0 0 36 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M32 18C22 22 10 18 4 8C15 5 26 9 32 18Z" fill="#77cf4d" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M12 11C18 13 24 15 31 18" stroke="#468529" stroke-width="2" stroke-linecap="round"/>
  </svg>`,

  leaf_right: `<svg viewBox="0 0 36 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M4 18C14 22 26 18 32 8C21 5 10 9 4 18Z" fill="#77cf4d" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M24 11C18 13 12 15 5 18" stroke="#468529" stroke-width="2" stroke-linecap="round"/>
  </svg>`
};

export function uiIcon(name: UiIconName, className = 'ui-svg-icon'): string {
  return `<span class="${className}" aria-hidden="true">${ICONS[name]}</span>`;
}
