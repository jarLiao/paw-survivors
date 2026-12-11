import { ActiveSkillId } from './types';

export interface SpriteEntry {
  canvas: HTMLCanvasElement;
  flashCanvas?: HTMLCanvasElement;
  w: number;
  h: number;
}

export interface StorybookAssets {
  meadowTile: HTMLCanvasElement;
  catHero: SpriteEntry;
  catWalk2?: SpriteEntry;
  catZoomies?: SpriteEntry;
  puppy: SpriteEntry;
  puppyEvo: SpriteEntry;
  mushroom: SpriteEntry;
  mushroomWalk2?: SpriteEntry;
  mushroomHit?: SpriteEntry;
  bunny: SpriteEntry;
  bunnyWalk2?: SpriteEntry;
  bunnyHit?: SpriteEntry;
  chonkMushroom: SpriteEntry;
  chonkWalk2?: SpriteEntry;
  chonkSlam?: SpriteEntry;
  bossShroom: SpriteEntry;
  bossWalk2?: SpriteEntry;
  bossSlam?: SpriteEntry;
  carrot: SpriteEntry;
  bone: SpriteEntry;
  boneEvo?: SpriteEntry;
  yarnBall: SpriteEntry;
  gemCyan: SpriteEntry;
  gemGold: SpriteEntry;
  gemPink: SpriteEntry;
  itemMagnet: SpriteEntry;
  itemHeart: SpriteEntry;
  itemChest: SpriteEntry;
  chestWood: SpriteEntry;
  chestSilver: SpriteEntry;
  chestGold: SpriteEntry;
  propHoneyPot: SpriteEntry;
  propCloverBush: SpriteEntry;
  uiJoyBase?: SpriteEntry;
  uiJoyKnob?: SpriteEntry;
  vfxCatSlash?: SpriteEntry;
  vfxCatEvoFlurry?: SpriteEntry;
  vfxBearSlam?: SpriteEntry;
  vfxBearRing?: SpriteEntry;
  vfxCarrotFlame?: SpriteEntry;
  vfxCarrotBurst?: SpriteEntry;
  badgeIcons: Record<ActiveSkillId, string>;
}

const INK = '#4b2d1b';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return [c, ctx];
}

function makeWhiteFlash(src: HTMLCanvasElement): HTMLCanvasElement {
  const [c, ctx] = createCanvas(src.width, src.height);
  ctx.drawImage(src, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, src.width, src.height);
  return c;
}

function buildMeadowTile(): HTMLCanvasElement {
  const size = 512;
  const [c, ctx] = createCanvas(size, size);

  // Vibrant sunlit spring meadow base (B+ palette)
  ctx.fillStyle = '#8dc658';
  ctx.fillRect(0, 0, size, size);

  // Deterministic pseudo-random helper so tile is seamless & consistent
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Soft watercolor sunlit patches (wrap across tile borders for seamless tiling)
  const drawWrappedBlob = (x: number, y: number, r: number, color: string) => {
    for (let ox = -size; ox <= size; ox += size) {
      for (let oy = -size; oy <= size; oy += size) {
        const bx = x + ox;
        const by = y + oy;
        if (bx + r < 0 || bx - r > size || by + r < 0 || by - r > size) continue;
        const g = ctx.createRadialGradient(bx, by, r * 0.1, bx, by, r);
        g.addColorStop(0, color);
        g.addColorStop(1, 'rgba(141, 198, 88, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  for (let i = 0; i < 16; i++) {
    drawWrappedBlob(
      rand() * size,
      rand() * size,
      58 + rand() * 82,
      i % 2 === 0 ? 'rgba(186, 226, 108, 0.42)' : 'rgba(110, 173, 66, 0.30)'
    );
  }

  // Hand-drawn grass blade clusters
  for (let i = 0; i < 65; i++) {
    const gx = rand() * size;
    const gy = rand() * size;
    const blades = 2 + Math.floor(rand() * 2);
    ctx.strokeStyle = rand() > 0.45 ? 'rgba(84, 138, 48, 0.48)' : 'rgba(196, 232, 120, 0.55)';
    ctx.lineWidth = 2;
    for (let b = 0; b < blades; b++) {
      const lean = (b - (blades - 1) / 2) * 5 + (rand() - 0.5) * 3;
      const h = 7 + rand() * 7;
      ctx.beginPath();
      ctx.moveTo(gx + b * 3, gy);
      ctx.quadraticCurveTo(gx + b * 3 + lean * 0.5, gy - h * 0.6, gx + b * 3 + lean, gy - h);
      ctx.stroke();
    }
  }

  // Tiny hand-drawn storybook wildflowers
  const flowerColors = ['#fffdf2', '#ffe066', '#9ed9ff', '#ffb3cc'];
  for (let i = 0; i < 18; i++) {
    const fx = 16 + rand() * (size - 32);
    const fy = 16 + rand() * (size - 32);
    const petalColor = flowerColors[Math.floor(rand() * flowerColors.length)];
    const r = 3.2 + rand() * 1.8;

    // Tiny stem/leaves
    ctx.fillStyle = '#5f9c39';
    ctx.beginPath();
    ctx.ellipse(fx - 4, fy + 4, 3.5, 1.8, -0.4, 0, Math.PI * 2);
    ctx.ellipse(fx + 4, fy + 4, 3.5, 1.8, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // 5 petals
    ctx.fillStyle = petalColor;
    ctx.strokeStyle = 'rgba(75, 45, 27, 0.35)';
    ctx.lineWidth = 1;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * r, fy + Math.sin(a) * r, r * 0.68, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#ffb833';
    ctx.beginPath();
    ctx.arc(fx, fy, r * 0.52, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle warm storybook paper speckles
  for (let i = 0; i < 320; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 250, 220, 0.08)' : 'rgba(60, 95, 30, 0.06)';
    ctx.fillRect(rand() * size, rand() * size, 2, 2);
  }

  return c;
}

function buildCatHero(): SpriteEntry {
  const w = 132;
  const h = 132;
  const [c, ctx] = createCanvas(w, h);
  ctx.translate(w / 2, h / 2 + 12);

  // Tail curving playfully on left
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(-16, 18);
  ctx.bezierCurveTo(-40, 18, -42, -6, -32, -16);
  ctx.stroke();
  ctx.strokeStyle = '#f59c42';
  ctx.lineWidth = 7.5;
  ctx.stroke();
  // Tail stripe
  ctx.strokeStyle = '#c85a1c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-36, 4);
  ctx.lineTo(-29, 2);
  ctx.moveTo(-37, -6);
  ctx.lineTo(-30, -7);
  ctx.stroke();
  ctx.restore();

  // Stubby legs
  ctx.fillStyle = '#f3983d';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  for (const lx of [-10, 10]) {
    ctx.beginPath();
    ctx.roundRect(lx - 6.5, 20, 13, 14, 6);
    ctx.fill();
    ctx.stroke();
  }

  // Plump tabby body
  const bodyGrad = ctx.createRadialGradient(-4, 6, 4, 0, 10, 28);
  bodyGrad.addColorStop(0, '#ffbd63');
  bodyGrad.addColorStop(1, '#eb8630');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, 12, 21, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Soft cream tummy
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath();
  ctx.ellipse(1, 15, 11.5, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crossbody brown adventurer satchel strap + pouch
  ctx.strokeStyle = '#8b4d24';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(12, -2);
  ctx.lineTo(-14, 21);
  ctx.stroke();
  ctx.fillStyle = '#a8602c';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-24, 11, 14, 13, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f2c15a';
  ctx.beginPath();
  ctx.arc(-17, 17, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Right arm holding glowing star magic wand
  ctx.save();
  ctx.fillStyle = '#f7a348';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(20, 6, 8, 5.5, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Wand stick
  ctx.strokeStyle = '#7c4521';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(23, 5);
  ctx.lineTo(39, -22);
  ctx.stroke();

  // Wand star glow
  const starGlow = ctx.createRadialGradient(40, -24, 2, 40, -24, 16);
  starGlow.addColorStop(0, 'rgba(255, 245, 150, 0.95)');
  starGlow.addColorStop(0.5, 'rgba(255, 210, 60, 0.45)');
  starGlow.addColorStop(1, 'rgba(255, 210, 60, 0)');
  ctx.fillStyle = starGlow;
  ctx.beginPath();
  ctx.arc(40, -24, 16, 0, Math.PI * 2);
  ctx.fill();

  // 4-point golden star tip
  ctx.fillStyle = '#fff59d';
  ctx.strokeStyle = '#d98a12';
  ctx.lineWidth = 1.6;
  drawStar(ctx, 40, -24, 5, 8, 3.6);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Round chubby cat head
  const headGrad = ctx.createRadialGradient(-5, -18, 4, 0, -14, 28);
  headGrad.addColorStop(0, '#ffc46e');
  headGrad.addColorStop(1, '#ef8c34');
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.3;
  ctx.beginPath();
  ctx.ellipse(0, -13, 23, 18.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cat ears poking around wizard hat
  const drawEar = (dir: number) => {
    ctx.fillStyle = '#f59c42';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(dir * 9, -27);
    ctx.lineTo(dir * 22, -37);
    ctx.lineTo(dir * 22, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ff9fb8';
    ctx.beginPath();
    ctx.moveTo(dir * 12, -26);
    ctx.lineTo(dir * 19, -32);
    ctx.lineTo(dir * 19, -22);
    ctx.closePath();
    ctx.fill();
  };
  drawEar(-1);
  drawEar(1);

  // Cute tabby forehead stripes
  ctx.strokeStyle = '#c85a1c';
  ctx.lineWidth = 2.6;
  for (const sx of [-5, 0, 5]) {
    ctx.beginPath();
    ctx.moveTo(sx, -24);
    ctx.lineTo(sx, -18.5);
    ctx.stroke();
  }
  // Cheek stripes
  ctx.lineWidth = 2;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 16, -12);
    ctx.lineTo(dir * 22, -13);
    ctx.moveTo(dir * 16, -8);
    ctx.lineTo(dir * 22, -7);
    ctx.stroke();
  }

  // Rosy cheeks
  ctx.fillStyle = 'rgba(255, 120, 130, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-12, -8, 5, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(12, -8, 5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bright expressive eyes
  ctx.fillStyle = '#3b2012';
  ctx.beginPath();
  ctx.arc(-8.5, -13, 3.2, 0, Math.PI * 2);
  ctx.arc(8.5, -13, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-9.5, -14.2, 1.2, 0, Math.PI * 2);
  ctx.arc(7.5, -14.2, 1.2, 0, Math.PI * 2);
  ctx.fill();

  // Cute cat :3 mouth
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(-2.6, -9.2, 2.7, 0.15, Math.PI - 0.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(2.6, -9.2, 2.7, 0.1, Math.PI - 0.15);
  ctx.stroke();

  // Cozy hand-drawn wizard hat on top
  ctx.save();
  ctx.translate(0, -25);
  // Hat brim
  ctx.fillStyle = '#c8844c';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 1, 25, 7.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Hat cone
  const hatGrad = ctx.createLinearGradient(-12, -26, 12, 2);
  hatGrad.addColorStop(0, '#dda169');
  hatGrad.addColorStop(1, '#a96734');
  ctx.fillStyle = hatGrad;
  ctx.beginPath();
  ctx.moveTo(-15, 0);
  ctx.quadraticCurveTo(-8, -24, 5, -27);
  ctx.quadraticCurveTo(10, -14, 15, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Hat gold ribbon band
  ctx.strokeStyle = '#ffcf56';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-14, -2);
  ctx.quadraticCurveTo(0, 2, 14, -2);
  ctx.stroke();
  ctx.restore();

  return { canvas: c, w, h };
}

function buildPuppy(evolved: boolean): SpriteEntry {
  const w = 96;
  const h = 80;
  const [c, ctx] = createCanvas(w, h);
  ctx.translate(w / 2, h / 2 + 4);

  // Happy wagging tail
  ctx.strokeStyle = INK;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-19, 2);
  ctx.quadraticCurveTo(-30, -8, -26, -15);
  ctx.stroke();
  ctx.strokeStyle = evolved ? '#ffb84d' : '#f7d894';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Running legs
  ctx.fillStyle = evolved ? '#f6ab42' : '#fce3a8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  const legs = [
    [-16, 12, 0.5],
    [-8, 14, 0.25],
    [10, 14, -0.3],
    [18, 10, -0.55]
  ];
  for (const [lx, ly, rot] of legs) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Plump running puppy body
  const bodyGrad = ctx.createRadialGradient(0, -2, 4, 0, 4, 24);
  bodyGrad.addColorStop(0, evolved ? '#ffd17a' : '#fff5d6');
  bodyGrad.addColorStop(1, evolved ? '#f09e38' : '#efd08a');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(-2, 3, 20, 12.5, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(16, -6, 14, 12.5, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Floppy ear
  ctx.fillStyle = evolved ? '#d47c24' : '#deb466';
  ctx.beginPath();
  ctx.ellipse(8, -6, 6.2, 9.5, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cheek & happy tongue
  ctx.fillStyle = 'rgba(255, 130, 145, 0.5)';
  ctx.beginPath();
  ctx.arc(21, -2, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff7b9c';
  ctx.beginPath();
  ctx.ellipse(25, 1, 3, 4.2, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Nose
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(28, -5.5, 2.8, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  if (evolved) {
    // Cool Shiba sunglasses!
    ctx.fillStyle = '#1f2b3a';
    ctx.strokeStyle = '#ffe159';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(13, -12, 13, 6.5, 2.5);
    ctx.fill();
    ctx.stroke();
    // Specular shine
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(16, -10.5);
    ctx.lineTo(19, -7.5);
    ctx.stroke();
  } else {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(20, -8.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(20.8, -9.4, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  return { canvas: c, w, h };
}

function buildMushroom(scale = 1, hasCrown = false, isBoss = false): SpriteEntry {
  const w = Math.round(92 * scale);
  const h = Math.round(96 * scale);
  const [c, ctx] = createCanvas(w, h);
  ctx.translate(w / 2, h / 2 + 6 * scale);
  ctx.scale(scale, scale);

  // Cute stubby stem + feet
  ctx.fillStyle = '#fff1d6';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(-15, 0, 30, 24, 12);
  ctx.fill();
  ctx.stroke();

  // Grumpy eyes & furrowed brows
  ctx.fillStyle = '#381e12';
  ctx.beginPath();
  ctx.arc(-6, 11, 2.6, 0, Math.PI * 2);
  ctx.arc(6, 11, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-10, 6.5);
  ctx.lineTo(-3, 9);
  ctx.moveTo(10, 6.5);
  ctx.lineTo(3, 9);
  ctx.stroke();

  // Pouty frown
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 17.5, 3.6, Math.PI + 0.35, Math.PI * 2 - 0.35);
  ctx.stroke();

  // Vibrant cherry-red mushroom cap
  const capGrad = ctx.createRadialGradient(-8, -12, 4, 0, -4, 34);
  capGrad.addColorStop(0, isBoss ? '#ff5768' : '#ff6854');
  capGrad.addColorStop(0.7, isBoss ? '#cc243d' : '#df3d33');
  capGrad.addColorStop(1, isBoss ? '#991830' : '#b82a23');
  ctx.fillStyle = capGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-29, 3);
  ctx.bezierCurveTo(-31, -24, -14, -30, 0, -30);
  ctx.bezierCurveTo(14, -30, 31, -24, 29, 3);
  ctx.quadraticCurveTo(0, 9, -29, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Creamy mushroom spots
  ctx.fillStyle = '#fff5dc';
  const spots = [
    [-14, -12, 6.2, 5.2, -0.3],
    [13, -10, 5.8, 4.8, 0.3],
    [1, -21, 5.5, 4.2, 0],
    [-21, -2, 3.6, 3.2, -0.4],
    [21, -1, 3.6, 3.2, 0.4]
  ];
  for (const [sx, sy, rx, ry, rot] of spots) {
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
  }

  // Golden crown for Elite/Boss
  if (hasCrown) {
    ctx.save();
    ctx.translate(0, -31);
    ctx.rotate(-0.08);
    ctx.fillStyle = '#ffd54a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-12, 4);
    ctx.lineTo(-14, -10);
    ctx.lineTo(-5, -3);
    ctx.lineTo(0, -13);
    ctx.lineTo(5, -3);
    ctx.lineTo(14, -10);
    ctx.lineTo(12, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff4b72';
    ctx.beginPath();
    ctx.arc(0, -2, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return { canvas: c, flashCanvas: makeWhiteFlash(c), w, h };
}

function buildBunny(): SpriteEntry {
  const w = 88;
  const h = 94;
  const [c, ctx] = createCanvas(w, h);
  ctx.translate(w / 2, h / 2 + 8);

  // Cute puff tail
  ctx.fillStyle = '#4e4b7d';
  ctx.strokeStyle = '#252242';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(-19, 8, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tall fuzzy ears
  const drawEar = (x: number, rot: number) => {
    ctx.save();
    ctx.translate(x, -16);
    ctx.rotate(rot);
    ctx.fillStyle = '#444173';
    ctx.strokeStyle = '#23203d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -10, 6.5, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6f6aa8';
    ctx.beginPath();
    ctx.ellipse(0, -10, 2.8, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawEar(-8, -0.22);
  drawEar(7, 0.16);

  // Fluffy deep-indigo soot bunny body
  const grad = ctx.createRadialGradient(-5, -4, 4, 0, 2, 24);
  grad.addColorStop(0, '#625e9c');
  grad.addColorStop(0.7, '#3d3a69');
  grad.addColorStop(1, '#2b284d');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#23203d';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(0, 2, 20, 18.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Little feet
  ctx.fillStyle = '#333059';
  ctx.beginPath();
  ctx.ellipse(-9, 19, 5.5, 3.6, 0, 0, Math.PI * 2);
  ctx.ellipse(9, 19, 5.5, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Bright expressive golden-cream eyes
  ctx.fillStyle = '#fff5be';
  ctx.beginPath();
  ctx.arc(-6.5, 0, 3.6, 0, Math.PI * 2);
  ctx.arc(7.5, 0, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#23203d';
  ctx.beginPath();
  ctx.arc(-5.8, 0.2, 1.8, 0, Math.PI * 2);
  ctx.arc(8.2, 0.2, 1.8, 0, Math.PI * 2);
  ctx.fill();

  return { canvas: c, flashCanvas: makeWhiteFlash(c), w, h };
}

function buildCarrot(): SpriteEntry {
  const w = 64;
  const h = 34;
  const [c, ctx] = createCanvas(w, h);
  ctx.translate(w / 2, h / 2);

  // Lush emerald leafy tail (pointing left, tip pointing right along +X velocity!)
  ctx.fillStyle = '#38c750';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  for (const rot of [-0.45, 0, 0.45]) {
    ctx.save();
    ctx.translate(-14, 0);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(-7, 0, 8, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Plump glowing tangerine carrot body
  const grad = ctx.createLinearGradient(-14, -8, 18, 8);
  grad.addColorStop(0, '#ffae42');
  grad.addColorStop(0.5, '#ff7722');
  grad.addColorStop(1, '#e85214');
  ctx.fillStyle = grad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-14, -8.5);
  ctx.quadraticCurveTo(6, -8, 22, 0);
  ctx.quadraticCurveTo(6, 8, -14, 8.5);
  ctx.quadraticCurveTo(-18, 0, -14, -8.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Carrot ridge lines + glossy highlight
  ctx.strokeStyle = '#c4420e';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-6, -4.5);
  ctx.lineTo(-4, 0);
  ctx.moveTo(3, 1);
  ctx.lineTo(5, 5);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 245, 200, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, -4.5);
  ctx.lineTo(8, -2.5);
  ctx.stroke();

  return { canvas: c, w, h };
}

function buildBone(): SpriteEntry {
  const w = 58;
  const h = 34;
  const [c, ctx] = createCanvas(w, h);
  ctx.translate(w / 2, h / 2);

  // Soft sky-blue magical halo
  ctx.shadowColor = 'rgba(85, 215, 255, 0.85)';
  ctx.shadowBlur = 8;

  ctx.fillStyle = '#fffdf5';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;

  // Draw bone silhouette smoothly
  ctx.beginPath();
  ctx.moveTo(-12, -4.5);
  ctx.lineTo(12, -4.5);
  ctx.arc(15, -5.5, 5.2, Math.PI * 1.1, Math.PI * 0.45, false);
  ctx.arc(15, 5.5, 5.2, -Math.PI * 0.45, Math.PI * 0.9, false);
  ctx.lineTo(-12, 4.5);
  ctx.arc(-15, 5.5, 5.2, Math.PI * 0.1, Math.PI * 1.45, false);
  ctx.arc(-15, -5.5, 5.2, Math.PI * 0.55, Math.PI * 1.9, false);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.stroke();

  return { canvas: c, w, h };
}

function buildYarnBall(): SpriteEntry {
  const w = 44;
  const h = 44;
  const [c, ctx] = createCanvas(w, h);
  ctx.translate(w / 2, h / 2);

  const grad = ctx.createRadialGradient(-4, -4, 2, 0, 0, 14);
  grad.addColorStop(0, '#ffadd2');
  grad.addColorStop(1, '#ff599e');
  ctx.fillStyle = grad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 240, 248, 0.75)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(-4, -2, 9, -0.8, 1.3);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(5, 3, 9, 2.2, 4.3);
  ctx.stroke();

  return { canvas: c, w, h };
}

function buildGem(
  topColor: string,
  midColor: string,
  strokeColor: string,
  glowColor: string,
  shape: 'diamond' | 'star' | 'crystal',
  scale = 1
): SpriteEntry {
  const w = Math.round(48 * scale);
  const h = Math.round(48 * scale);
  const [c, ctx] = createCanvas(w, h);
  ctx.translate(w / 2, h / 2);
  ctx.scale(scale, scale);

  // Soft luminous colored outer glow so gems pop off the textured green meadow
  const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 21);
  halo.addColorStop(0, glowColor);
  halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fill();

  const drawShapePath = () => {
    if (shape === 'star') {
      drawStar(ctx, 0, 0, 5, 13.5, 6.8);
    } else if (shape === 'crystal') {
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.lineTo(10.5, -5);
      ctx.lineTo(8, 12);
      ctx.lineTo(0, 15.5);
      ctx.lineTo(-8, 12);
      ctx.lineTo(-10.5, -5);
      ctx.closePath();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -14.5);
      ctx.lineTo(10.5, -1);
      ctx.lineTo(0, 14.5);
      ctx.lineTo(-10.5, -1);
      ctx.closePath();
    }
  };

  // Crisp white sticker halo outer ring for ultra-high readability over grass & swarms!
  drawShapePath();
  ctx.strokeStyle = 'rgba(255, 253, 244, 0.95)';
  ctx.lineWidth = 6.2;
  ctx.stroke();

  const grad = ctx.createLinearGradient(0, -14, 0, 14);
  grad.addColorStop(0, topColor);
  grad.addColorStop(1, midColor);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Bright glossy facet specular highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  if (shape === 'star') {
    ctx.beginPath();
    ctx.arc(-2.5, -3, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -10.5);
    ctx.lineTo(5, -2.5);
    ctx.lineTo(0, 2);
    ctx.lineTo(-5, -2.5);
    ctx.closePath();
    ctx.fill();
  }

  return { canvas: c, w, h };
}

function buildItemMagnet(): SpriteEntry {
  const w = 64;
  const h = 64;
  const [c, ctx] = createCanvas(w, h);
  ctx.translate(w / 2, h / 2);

  // Radiant golden-sky magic badge disc behind magnet so it's impossible to miss
  const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 30);
  halo.addColorStop(0, 'rgba(130, 232, 255, 0.85)');
  halo.addColorStop(0.65, 'rgba(255, 234, 130, 0.45)');
  halo.addColorStop(1, 'rgba(255, 234, 130, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();

  // Plump cream storybook token backing
  ctx.fillStyle = '#fff9e6';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner bright cyan ring
  ctx.strokeStyle = '#5cdbf7';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.stroke();

  // Bold vivid crimson U-magnet
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10.5;
  ctx.beginPath();
  ctx.arc(0, 0, 10.5, Math.PI, 0, true);
  ctx.stroke();
  ctx.strokeStyle = '#ff4365';
  ctx.lineWidth = 5.8;
  ctx.stroke();

  // Shiny silver magnet tips
  ctx.fillStyle = '#eef8ff';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-14.5, -8, 8, 8, 2);
  ctx.roundRect(6.5, -8, 8, 8, 2);
  ctx.fill();
  ctx.stroke();

  // Tiny electric yellow spark on top
  ctx.fillStyle = '#ffe14d';
  drawStar(ctx, 0, -12, 4, 5, 2);
  ctx.fill();

  return { canvas: c, w, h };
}

function buildItemHeart(): SpriteEntry {
  const w = 62;
  const h = 62;
  const [c, ctx] = createCanvas(w, h);
  ctx.translate(w / 2, h / 2);

  // Soft rosy-pink healing aura
  const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 29);
  halo.addColorStop(0, 'rgba(255, 130, 175, 0.85)');
  halo.addColorStop(0.65, 'rgba(255, 210, 228, 0.45)');
  halo.addColorStop(1, 'rgba(255, 210, 228, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 29, 0, Math.PI * 2);
  ctx.fill();

  // Cream storybook token backing
  ctx.fillStyle = '#fff5f8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Plump glossy healing heart
  ctx.save();
  ctx.translate(0, 2);
  const grad = ctx.createRadialGradient(-4, -6, 2, 0, 0, 15);
  grad.addColorStop(0, '#ff8cb0');
  grad.addColorStop(1, '#f03e6b');
  ctx.fillStyle = grad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(0, 11);
  ctx.bezierCurveTo(-16, 1, -16, -13, -6.5, -13);
  ctx.bezierCurveTo(-2, -13, 0, -9, 0, -6.8);
  ctx.bezierCurveTo(0, -9, 2, -13, 6.5, -13);
  ctx.bezierCurveTo(16, -13, 16, 1, 0, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.beginPath();
  ctx.ellipse(-5.5, -6.5, 3.2, 2, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  return { canvas: c, w, h };
}

function buildItemChest(): SpriteEntry {
  const w = 64;
  const h = 64;
  const [c, ctx] = createCanvas(w, h);
  ctx.translate(w / 2, h / 2);

  const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 30);
  halo.addColorStop(0, 'rgba(255, 232, 110, 0.9)');
  halo.addColorStop(1, 'rgba(255, 200, 60, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();

  // Warm wooden chest body
  ctx.fillStyle = '#c47632';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-20, -14, 40, 30, 7);
  ctx.fill();
  ctx.stroke();

  // Golden bands & clasp
  ctx.fillStyle = '#ffd54a';
  ctx.fillRect(-14, -14, 5, 30);
  ctx.fillRect(9, -14, 5, 30);
  ctx.beginPath();
  ctx.roundRect(-5, -3, 10, 10, 3);
  ctx.fill();
  ctx.stroke();

  return { canvas: c, w, h };
}

function buildBadgeIcon(id: ActiveSkillId): string {
  const [c, ctx] = createCanvas(64, 64);
  ctx.translate(32, 32);

  if (id === 'cat_claw') {
    // Cute pink cat paw pad icon
    ctx.fillStyle = '#ff6ca8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 8, 12, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const toes = [
      [-13, -5, -0.35],
      [-4.5, -12, -0.1],
      [4.5, -12, 0.1],
      [13, -5, 0.35]
    ];
    for (const [tx, ty, rot] of toes) {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.6, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (id === 'bear_paw') {
    // Golden bear paw icon
    ctx.fillStyle = '#f5a623';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 9, 13.5, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const toes = [
      [-14, -4, -0.35],
      [-5, -12, -0.12],
      [5, -12, 0.12],
      [14, -4, 0.35]
    ];
    for (const [tx, ty, rot] of toes) {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.8, 6.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (id === 'carrot_split') {
    ctx.rotate(-0.65);
    const carrot = buildCarrot().canvas;
    ctx.drawImage(carrot, -28, -15, 56, 30);
  } else {
    ctx.rotate(-0.55);
    const bone = buildBone().canvas;
    ctx.drawImage(bone, -26, -15, 52, 30);
  }

  return c.toDataURL();
}

export function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerRadius: number,
  innerRadius: number
): void {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerRadius);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerRadius, cy + Math.sin(rot) * outerRadius);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerRadius, cy + Math.sin(rot) * innerRadius);
    rot += step;
  }
  ctx.closePath();
}

export function createStorybookAssets(): StorybookAssets {
  return {
    meadowTile: buildMeadowTile(),
    catHero: buildCatHero(),
    puppy: buildPuppy(false),
    puppyEvo: buildPuppy(true),
    mushroom: buildMushroom(1.0, false, false),
    bunny: buildBunny(),
    chonkMushroom: buildMushroom(1.32, true, false),
    bossShroom: buildMushroom(2.15, true, true),
    carrot: buildCarrot(),
    bone: buildBone(),
    yarnBall: buildYarnBall(),
    gemCyan: buildGem('#d4fbff', '#1eb2eb', '#184b68', 'rgba(72, 224, 255, 0.72)', 'diamond', 0.85),
    gemGold: buildGem('#fff8b0', '#f79f1f', '#6b3e06', 'rgba(255, 220, 74, 0.82)', 'star', 0.96),
    gemPink: buildGem('#ffe0f2', '#f24395', '#6e1740', 'rgba(255, 118, 190, 0.85)', 'crystal', 1.05),
    itemMagnet: buildItemMagnet(),
    itemHeart: buildItemHeart(),
    itemChest: buildItemChest(),
    chestWood: buildItemChest(),
    chestSilver: buildItemChest(),
    chestGold: buildItemChest(),
    propHoneyPot: buildItemHeart(),
    propCloverBush: buildItemMagnet(),
    badgeIcons: {
      cat_claw: buildBadgeIcon('cat_claw'),
      bear_paw: buildBadgeIcon('bear_paw'),
      dog_swirl: buildBadgeIcon('dog_swirl'),
      carrot_split: buildBadgeIcon('carrot_split')
    }
  };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

function imageToSpriteEntry(img: HTMLImageElement, logicalMax: number, withFlash: boolean): SpriteEntry {
  const [c, ctx] = createCanvas(img.naturalWidth, img.naturalHeight);
  ctx.drawImage(img, 0, 0);
  const scale = logicalMax / Math.max(img.naturalWidth, img.naturalHeight);
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round(img.naturalHeight * scale);
  return {
    canvas: c,
    flashCanvas: withFlash ? makeWhiteFlash(c) : undefined,
    w,
    h
  };
}

/**
 * Loads high-craft 2x Retina B+ hand-painted WebP sprites from ./sprites/ and hot-swaps them
 * into the live assets object (with automatic pure-white hit-flash silhouette generation).
 */
export async function loadHandPaintedSprites(assets: StorybookAssets): Promise<void> {
  const jobs: Array<Promise<void>> = [
    loadImage('./sprites/cat_hero.webp')
      .then((img) => {
        assets.catHero = imageToSpriteEntry(img, 86, false);
      })
      .catch(() => {}),
    loadImage('./sprites/cat_walk2.webp')
      .then((img) => {
        assets.catWalk2 = imageToSpriteEntry(img, 86, false);
      })
      .catch(() => {}),
    loadImage('./sprites/cat_zoomies.webp')
      .then((img) => {
        assets.catZoomies = imageToSpriteEntry(img, 90, false);
      })
      .catch(() => {}),
    loadImage('./sprites/puppy.webp')
      .then((img) => {
        assets.puppy = imageToSpriteEntry(img, 64, false);
      })
      .catch(() => {}),
    loadImage('./sprites/puppy_evo.webp')
      .then((img) => {
        assets.puppyEvo = imageToSpriteEntry(img, 70, false);
      })
      .catch(() => {}),
    loadImage('./sprites/mushroom.webp')
      .then((img) => {
        assets.mushroom = imageToSpriteEntry(img, 58, true);
      })
      .catch(() => {}),
    loadImage('./sprites/mushroom_walk2.webp')
      .then((img) => {
        assets.mushroomWalk2 = imageToSpriteEntry(img, 58, true);
      })
      .catch(() => {}),
    loadImage('./sprites/mushroom_hit.webp')
      .then((img) => {
        assets.mushroomHit = imageToSpriteEntry(img, 62, true);
      })
      .catch(() => {}),
    loadImage('./sprites/bunny.webp')
      .then((img) => {
        assets.bunny = imageToSpriteEntry(img, 56, true);
      })
      .catch(() => {}),
    loadImage('./sprites/bunny_walk2.webp')
      .then((img) => {
        assets.bunnyWalk2 = imageToSpriteEntry(img, 58, true);
      })
      .catch(() => {}),
    loadImage('./sprites/bunny_hit.webp')
      .then((img) => {
        assets.bunnyHit = imageToSpriteEntry(img, 60, true);
      })
      .catch(() => {}),
    loadImage('./sprites/ui_joy_base.webp')
      .then((img) => {
        assets.uiJoyBase = imageToSpriteEntry(img, 112, false);
      })
      .catch(() => {}),
    loadImage('./sprites/ui_joy_knob.webp')
      .then((img) => {
        assets.uiJoyKnob = imageToSpriteEntry(img, 50, false);
      })
      .catch(() => {}),
    loadImage('./sprites/vfx_cat_slash_arc.webp')
      .then((img) => {
        assets.vfxCatSlash = imageToSpriteEntry(img, 150, false);
      })
      .catch(() => {}),
    loadImage('./sprites/vfx_cat_evo_flurry.webp')
      .then((img) => {
        assets.vfxCatEvoFlurry = imageToSpriteEntry(img, 184, false);
      })
      .catch(() => {}),
    loadImage('./sprites/vfx_bear_slam.webp')
      .then((img) => {
        assets.vfxBearSlam = imageToSpriteEntry(img, 148, false);
      })
      .catch(() => {}),
    loadImage('./sprites/vfx_bear_ring.webp')
      .then((img) => {
        assets.vfxBearRing = imageToSpriteEntry(img, 184, false);
      })
      .catch(() => {}),
    loadImage('./sprites/vfx_carrot_flame.webp')
      .then((img) => {
        assets.vfxCarrotFlame = imageToSpriteEntry(img, 66, false);
      })
      .catch(() => {}),
    loadImage('./sprites/vfx_carrot_burst.webp')
      .then((img) => {
        assets.vfxCarrotBurst = imageToSpriteEntry(img, 92, false);
      })
      .catch(() => {}),
    loadImage('./sprites/boss_shroom.webp')
      .then((img) => {
        assets.bossShroom = imageToSpriteEntry(img, 146, true);
        assets.chonkMushroom = imageToSpriteEntry(img, 84, true);
      })
      .catch(() => {}),
    loadImage('./sprites/boss_walk2.webp')
      .then((img) => {
        assets.bossWalk2 = imageToSpriteEntry(img, 146, true);
        assets.chonkWalk2 = imageToSpriteEntry(img, 84, true);
      })
      .catch(() => {}),
    loadImage('./sprites/boss_slam.webp')
      .then((img) => {
        assets.bossSlam = imageToSpriteEntry(img, 152, true);
        assets.chonkSlam = imageToSpriteEntry(img, 88, true);
      })
      .catch(() => {}),
    loadImage('./sprites/proj_carrot.webp')
      .then((img) => {
        assets.carrot = imageToSpriteEntry(img, 46, false);
      })
      .catch(() => {}),
    loadImage('./sprites/proj_bone.webp')
      .then((img) => {
        assets.bone = imageToSpriteEntry(img, 42, false);
      })
      .catch(() => {}),
    loadImage('./sprites/proj_bone_evo.webp')
      .then((img) => {
        assets.boneEvo = imageToSpriteEntry(img, 48, false);
      })
      .catch(() => {}),
    loadImage('./sprites/proj_yarn.webp')
      .then((img) => {
        assets.yarnBall = imageToSpriteEntry(img, 36, false);
      })
      .catch(() => {}),
    loadImage('./sprites/gem_cyan.webp')
      .then((img) => {
        assets.gemCyan = imageToSpriteEntry(img, 28, false);
      })
      .catch(() => {}),
    loadImage('./sprites/gem_gold.webp')
      .then((img) => {
        assets.gemGold = imageToSpriteEntry(img, 32, false);
      })
      .catch(() => {}),
    loadImage('./sprites/gem_pink.webp')
      .then((img) => {
        assets.gemPink = imageToSpriteEntry(img, 36, false);
      })
      .catch(() => {}),
    loadImage('./sprites/item_magnet.webp')
      .then((img) => {
        assets.itemMagnet = imageToSpriteEntry(img, 48, false);
      })
      .catch(() => {}),
    loadImage('./sprites/item_heart.webp')
      .then((img) => {
        assets.itemHeart = imageToSpriteEntry(img, 46, false);
      })
      .catch(() => {}),
    loadImage('./sprites/chest_wood.webp')
      .then((img) => {
        const entry = imageToSpriteEntry(img, 54, false);
        assets.chestWood = entry;
        assets.itemChest = entry;
      })
      .catch(() => {}),
    loadImage('./sprites/chest_silver.webp')
      .then((img) => {
        assets.chestSilver = imageToSpriteEntry(img, 58, false);
      })
      .catch(() => {}),
    loadImage('./sprites/chest_gold.webp')
      .then((img) => {
        assets.chestGold = imageToSpriteEntry(img, 64, false);
      })
      .catch(() => {}),
    loadImage('./sprites/icon_s1_honey_pot.webp')
      .then((img) => {
        assets.propHoneyPot = imageToSpriteEntry(img, 52, true);
      })
      .catch(() => {}),
    loadImage('./sprites/icon_s1_clover.webp')
      .then((img) => {
        assets.propCloverBush = imageToSpriteEntry(img, 52, true);
      })
      .catch(() => {}),
    loadImage('./sprites/meadow_tile.webp')
      .then((img) => {
        const [c, ctx] = createCanvas(img.naturalWidth, img.naturalHeight);
        ctx.drawImage(img, 0, 0);
        assets.meadowTile = c;
      })
      .catch(() => {})
  ];

  await Promise.all(jobs);
}
