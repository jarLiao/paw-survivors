import { ActiveSkillId, PassiveId } from './types';

export type PaintedIconKey = ActiveSkillId | PassiveId;

export const PAINTED_ICON_PATHS: Record<PaintedIconKey, string> = {
  // 4 Active Skills (Circular Medallions — distinct action silhouettes!)
  cat_claw: './sprites/icon_s1_cat_slash.webp',
  bear_paw: './sprites/icon_s1_bear_slam.webp',
  dog_swirl: './sprites/icon_s1_bone_swirl.webp',
  carrot_split: './sprites/icon_s1_carrot_split.webp',
  // 5 Passive Blessings (Rounded-Square Charm Tiles!)
  haste: './sprites/icon_s1_catnip.webp',
  area: './sprites/icon_s1_honey_pot.webp',
  swift: './sprites/icon_s1_sneaker.webp',
  multishot: './sprites/icon_s1_clover.webp',
  magnet: './sprites/icon_s1_bell.webp'
};

export function isPaintedIconKey(key: string): key is PaintedIconKey {
  return key in PAINTED_ICON_PATHS;
}

export function paintedIconHtml(key: PaintedIconKey, alt = ''): string {
  const src = PAINTED_ICON_PATHS[key];
  return `<img src="${src}" alt="${alt}" class="painted-icon-img" draggable="false" />`;
}
