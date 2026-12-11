import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

/**
 * Computes approximate CJK em-width of a UI copy string:
 * - Full-width CJK / punctuation = 1.0
 * - ASCII digits / letters / spaces = 0.54
 */
function visualWidth(str) {
  let w = 0;
  for (const ch of str) {
    const code = ch.codePointAt(0) ?? 0;
    if (code <= 0x7f) {
      w += ch === ' ' ? 0.35 : 0.54;
    } else if (ch === '·') {
      w += 0.45;
    } else {
      w += 1.0;
    }
  }
  return Number(w.toFixed(2));
}

const configPath = path.join(rootDir, 'src/game/config.ts');
const configSrc = fs.readFileSync(configPath, 'utf8');

const errors = [];

function checkPattern(label, regex, maxWidth) {
  let match;
  while ((match = regex.exec(configSrc)) !== null) {
    const val = match[1];
    const w = visualWidth(val);
    if (w > maxWidth) {
      errors.push(`[${label}] "${val}" 视觉宽度 ${w} 超过上限 ${maxWidth}（容易触发省略号截断！）`);
    }
  }
}

// 1. Naming rules: regular skills/passives <= 3 chars; Evo & Aurora <= 5 chars
const activeSection = configSrc.split('export const PASSIVES')[0] ?? '';
const passiveSection = (configSrc.split('export const PASSIVES')[1] ?? '').split('export const ACTIVE_SKILL_ORDER')[0] ?? '';
const auroraSection = configSrc.split('export const AURORA_FUSIONS')[1] ?? '';

for (const m of activeSection.matchAll(/\bname:\s*'([^']+)'/g)) {
  const w = visualWidth(m[1]);
  if (w > 3.2) errors.push(`[主动技能名] "${m[1]}" 超过 3 字规范`);
}
for (const m of passiveSection.matchAll(/\bname:\s*'([^']+)'/g)) {
  const w = visualWidth(m[1]);
  if (w > 3.2) errors.push(`[强化宝物名] "${m[1]}" 超过 3 字规范`);
}
for (const m of activeSection.matchAll(/\bevoName:\s*'([^']+)'/g)) {
  const w = visualWidth(m[1]);
  if (w > 5.2) errors.push(`[魔法进化名] "${m[1]}" 超过 5 字规范`);
}
for (const m of auroraSection.matchAll(/\bname:\s*'([^']+)'/g)) {
  const w = visualWidth(m[1]);
  if (w > 5.2) errors.push(`[极光合体名] "${m[1]}" 超过 5 字规范`);
}

// 2. Compact copy width guard (calibrated on live 390px mobile 2-column card: <= 9.0 visual width = ZERO ellipsis!)
const MAX_COMPACT_WIDTH = 9.0;
checkPattern('compactDesc', /\bcompactDesc:\s*'([^']+)'/g, MAX_COMPACT_WIDTH);
checkPattern('evoCompactDesc', /\bevoCompactDesc:\s*'([^']+)'/g, MAX_COMPACT_WIDTH);

const levelCompactBlocks = configSrc.matchAll(/\blevelCompactDescs:\s*\[([\s\S]*?)\]/g);
for (const blk of levelCompactBlocks) {
  for (const item of blk[1].matchAll(/'([^']+)'/g)) {
    const val = item[1];
    const w = visualWidth(val);
    if (w > MAX_COMPACT_WIDTH) {
      errors.push(`[levelCompactDescs] "${val}" 视觉宽度 ${w} 超过半宽卡上限 ${MAX_COMPACT_WIDTH}`);
    }
  }
}

// 3. Anti-pattern guard: forbid manual .slice() copy chopping in UI files!
const uiFiles = ['src/main.ts', 'src/game/chestRoulette.ts'];
for (const rel of uiFiles) {
  const src = fs.readFileSync(path.join(rootDir, rel), 'utf8');
  if (/description\.slice\s*\(/.test(src) || /effectText\.slice\s*\(/.test(src)) {
    errors.push(`[禁止硬截断] ${rel} 中检测到对技能描述使用 .slice()，请改用 config.ts 中的 compact 字段！`);
  }
}

if (errors.length > 0) {
  console.error('\n❌ 文案长度与命名规范校验失败：');
  for (const err of errors) console.error('  -', err);
  console.error('');
  process.exit(1);
}

console.log('✅ 文案规范校验通过：命名、半宽短句（≤9.0字宽，适配390px手机双列零省略号）、零硬截断均达标！');
