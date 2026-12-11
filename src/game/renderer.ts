import { GameEngine } from './engine';
import { drawStar, StorybookAssets } from './storybookArt';
import { BearStampVfx, ClawSlashVfx, Enemy } from './types';

export class StorybookRenderer {
  private readonly assets: StorybookAssets;

  constructor(assets: StorybookAssets) {
    this.assets = assets;
  }

  render(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const w = Math.max(1, engine.viewW);
    const h = Math.max(1, engine.viewH);

    // Self-heal canvas transform & composite state EVERY frame!
    // Prevents mobile/Retina (DPR >= 2) context resets from ever shrinking the map into a corner or leaving smeared pixels!
    const scaleX = ctx.canvas.width / w;
    const scaleY = ctx.canvas.height / h;
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    ctx.filter = 'none';

    ctx.save();

    // Camera centered on player + juicy micro screen shake (ONLY while actively playing — never while paused!)
    const activeShake = engine.mode === 'playing' ? engine.screenShake : 0;
    const shakeX = activeShake > 0 ? (Math.random() - 0.5) * activeShake * 1.4 : 0;
    const shakeY = activeShake > 0 ? (Math.random() - 0.5) * activeShake * 1.4 : 0;
    const px = Number.isFinite(engine.player.x) ? engine.player.x : 0;
    const py = Number.isFinite(engine.player.y) ? engine.player.y : 0;
    const camX = px - w / 2 + shakeX;
    const camY = py - h / 2 + shakeY;

    // 1. Infinite seamless sunlit B+ storybook meadow background
    this.drawMeadow(ctx, camX, camY, w, h);

    ctx.save();
    ctx.translate(-camX, -camY);

    // 2. Ground layer VFX: Boss Warning Telegraph, Honey pools, Bear-Paw Stamps, Bone Wind Ring, Hero Halo
    this.drawBossTelegraph(ctx, engine);
    this.drawBearStamps(ctx, engine);
    this.drawDogWindRing(ctx, engine);
    this.drawHeroAura(ctx, engine);
    this.drawCatClawTelegraph(ctx, engine);

    // 3. Collectible EXP Gems & Breakable Lawn Props (Honey Pots / Lucky Clover Bushes)
    this.drawGems(ctx, engine, camX, camY, w, h);
    this.drawLawnProps(ctx, engine, camX, camY, w, h);

    // 4. Y-sorted Characters (Enemies + Hero + Orbiting Puppies) for crisp storybook depth
    this.drawCharactersSorted(ctx, engine, camX, camY, w, h);

    // 4.5 High-value Special Drops (Magnets & Hearts with vertical loot beams, always readable above swarms!)
    this.drawSpecialDrops(ctx, engine, camX, camY, w, h);

    // 4.6 Hero underfoot HP bar drawn above enemy sprites so swarms never occlude it
    this.drawHeroHpBar(ctx, engine);

    // 5. Overhead Luminous Animal VFX: Pink Cat-Paw Slashes, Carrots, Bones, Yarn Balls, Boss Spores
    this.drawCatClawVfx(ctx, engine);
    this.drawProjectiles(ctx, engine);
    this.drawEnemySpores(ctx, engine);
    this.drawParticles(ctx, engine);
    this.drawFloatingTexts(ctx, engine);

    ctx.restore();

    // 6. Subtle warm sunlit vignette (keeps B+ storybook warmth without dimming vibrancy)
    const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.36, w / 2, h / 2, h * 0.62);
    vig.addColorStop(0, 'rgba(255, 252, 220, 0)');
    vig.addColorStop(1, 'rgba(62, 108, 34, 0.22)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // Hurt flash overlay
    if (engine.screenFlash > 0) {
      ctx.fillStyle = `rgba(255, 92, 118, ${engine.screenFlash * 0.28})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Boss Victory warm golden-white celebration flash!
    if (engine.victoryFlash > 0) {
      ctx.fillStyle = `rgba(255, 250, 224, ${(engine.victoryFlash * 0.72).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Cat Zoomies Fever joyful rainbow screen aura border + anime radial speed lines + combo banner!
    if (engine.zoomiesTimeLeft > 0) {
      const pulse = 0.55 + Math.sin(engine.timeSec * 12) * 0.22;
      const feverGrad = ctx.createRadialGradient(w / 2, h / 2, w * 0.34, w / 2, h / 2, h * 0.58);
      feverGrad.addColorStop(0, 'rgba(255, 215, 90, 0)');
      feverGrad.addColorStop(0.82, `rgba(255, 130, 195, ${(0.24 * pulse).toFixed(2)})`);
      feverGrad.addColorStop(1, `rgba(255, 224, 92, ${(0.46 * pulse).toFixed(2)})`);
      ctx.fillStyle = feverGrad;
      ctx.fillRect(0, 0, w, h);

      this.drawZoomiesSpeedLines(ctx, engine, w, h);
      if (engine.zoomiesCombo >= 3) {
        this.drawZoomiesComboBanner(ctx, engine, w);
      }
    }

    // 7. Off-screen directional pointer bubbles for Elites, Boss, Chests, Magnets & Hearts
    if (engine.mode === 'playing' && !engine.sandboxMode) {
      this.drawOffscreenItemPointers(ctx, engine, camX, camY, w, h);
    }

    // 8. Adorable B+ Paw-Print Virtual Joystick (bottom center or active touch position)
    if (engine.mode === 'playing' && !engine.sandboxMode) {
      this.drawPawJoystick(ctx, engine);
    }

    ctx.restore();
  }

  private drawMeadow(ctx: CanvasRenderingContext2D, camX: number, camY: number, w: number, h: number): void {
    // Always paint solid sunlit meadow base first so un-cleared/corrupted pixels can NEVER bleed through!
    ctx.fillStyle = '#90ca57';
    ctx.fillRect(0, 0, w, h);

    const tile = this.assets.meadowTile;
    if (!tile || tile.width < 16 || tile.height < 16) return;
    const ts = tile.width;
    const startX = -((camX % ts) + ts) % ts;
    const startY = -((camY % ts) + ts) % ts;

    for (let x = startX - ts; x < w + ts; x += ts) {
      for (let y = startY - ts; y < h + ts; y += ts) {
        ctx.drawImage(tile, x, y);
      }
    }
  }

  private drawHeroAura(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const { x, y, walkPhase } = engine.player;
    const isFever = engine.zoomiesTimeLeft > 0;
    const pulse = (1 + Math.sin(walkPhase * (isFever ? 1.6 : 0.7)) * 0.08) * engine.heroScale;

    // Warm golden (or vibrant sakura-gold Zoomies Fever!) positioning halo under the orange cat mage
    const grad = ctx.createRadialGradient(x, y + 18 * engine.heroScale, 6, x, y + 18 * engine.heroScale, 38 * pulse);
    if (isFever) {
      grad.addColorStop(0, 'rgba(255, 246, 170, 0.85)');
      grad.addColorStop(0.55, 'rgba(255, 118, 192, 0.55)');
      grad.addColorStop(1, 'rgba(110, 232, 255, 0)');
    } else {
      grad.addColorStop(0, 'rgba(255, 246, 170, 0.62)');
      grad.addColorStop(0.65, 'rgba(255, 220, 102, 0.34)');
      grad.addColorStop(1, 'rgba(255, 220, 102, 0)');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y + 18 * engine.heroScale, 38 * pulse, 19 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isFever ? 'rgba(255, 130, 200, 0.95)' : 'rgba(255, 244, 155, 0.85)';
    ctx.lineWidth = isFever ? 3.2 : 2.4;
    ctx.beginPath();
    ctx.ellipse(x, y + 18 * engine.heroScale, 26 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  /** D.1: Subtle forward pink-gold crescent pre-telegraph 46px ahead of lastMoveAngle right before Cat Claw fires */
  private drawCatClawTelegraph(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const alpha = engine.getCatClawPreTelegraphAlpha();
    if (alpha <= 0.001) return;

    const ang = engine.getMoveAngle();
    const cx = engine.player.x + Math.cos(ang) * 46;
    const cy = engine.player.y + Math.sin(ang) * 46;
    const r = 24;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.globalAlpha = alpha;

    // Tapered crescent silhouette along the forward arc
    const steps = 12;
    const startA = -0.82;
    const endA = 0.82;
    const ox = -12;
    const outerPts: Array<[number, number]> = [];
    const innerPts: Array<[number, number]> = [];
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const a = startA + (endA - startA) * u;
      const halfW = Math.sin(u * Math.PI) * 4.8;
      outerPts.push([ox + Math.cos(a) * (r + halfW), Math.sin(a) * (r + halfW)]);
      innerPts.push([ox + Math.cos(a) * (r - halfW), Math.sin(a) * (r - halfW)]);
    }

    const grad = ctx.createLinearGradient(ox + r * 0.4, -r, ox + r, r);
    grad.addColorStop(0, '#ff86be');
    grad.addColorStop(0.5, '#ffe378');
    grad.addColorStop(1, '#ff86be');

    ctx.beginPath();
    ctx.moveTo(outerPts[0][0], outerPts[0][1]);
    for (let s = 1; s <= steps; s++) ctx.lineTo(outerPts[s][0], outerPts[s][1]);
    for (let s = steps; s >= 0; s--) ctx.lineTo(innerPts[s][0], innerPts[s][1]);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Soft bright inner spine
    ctx.strokeStyle = 'rgba(255, 254, 240, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(ox, 0, r, -0.58, 0.58);
    ctx.stroke();

    ctx.restore();
  }

  /** A.5.1: 18 radial anime speed lines around the perimeter (inner radius >= 0.38 * min(w,h) for a crisp center!) */
  private drawZoomiesSpeedLines(ctx: CanvasRenderingContext2D, engine: GameEngine, w: number, h: number): void {
    const cx = w / 2;
    const cy = h / 2;
    const minDim = Math.min(w, h);
    const minInnerR = minDim * 0.38;
    const outerR = Math.hypot(cx, cy) + 28;
    const lineCount = 18;

    ctx.save();
    for (let i = 0; i < lineCount; i++) {
      const jitter = Math.sin(engine.timeSec * 14 + i * 2.1) * 0.028;
      const a = (i / lineCount) * Math.PI * 2 + jitter;
      const pulse = (Math.sin(engine.timeSec * 24 + i * 1.9) + 1) * 0.5;
      const innerR = minInnerR + (0.03 + pulse * 0.14) * minDim;
      const halfBaseW = 4.5 + pulse * 4.5;

      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const px = -sin;
      const py = cos;

      const tipX = cx + cos * innerR;
      const tipY = cy + sin * innerR;
      const baseX = cx + cos * outerR;
      const baseY = cy + sin * outerR;

      const alpha = 0.18 + pulse * 0.24;
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(255, 255, 255, ${alpha.toFixed(2)})`
          : `rgba(255, 236, 150, ${(alpha * 0.95).toFixed(2)})`;

      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(baseX + px * halfBaseW, baseY + py * halfBaseW);
      ctx.lineTo(baseX - px * halfBaseW, baseY - py * halfBaseW);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /** A.5.4: Dynamic centered Zoomies Bowling combo banner at y=148 (clear of top HUD!) */
  private drawZoomiesComboBanner(ctx: CanvasRenderingContext2D, engine: GameEngine, w: number): void {
    const n = engine.zoomiesCombo;
    const tier = n >= 20 ? 3 : n >= 10 ? 2 : 1;
    const label =
      tier === 3 ? `大橘全中狂飙 ×${n}!!` : tier === 2 ? `疯狂保龄球 ×${n}!` : `撞飞 ×${n}!`;

    const popBoost = engine.zoomiesComboPopTimer > 0 ? (engine.zoomiesComboPopTimer / 0.18) * 0.24 : 0;
    const elastic = tier === 3 ? 1 + Math.sin(engine.timeSec * 16) * 0.065 : 1 + Math.sin(engine.timeSec * 10) * 0.03;
    const scale = elastic + popBoost;
    const fontSize = tier === 3 ? 28 : tier === 2 ? 25 : 22;

    ctx.save();
    ctx.translate(w / 2, 148);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${fontSize}px "ZCOOL KuaiLe", "Fredoka", "PingFang SC", sans-serif`;

    // Warm shadow glow behind text
    ctx.shadowColor =
      tier === 3
        ? 'rgba(255, 92, 198, 0.85)'
        : tier === 2
          ? 'rgba(255, 130, 195, 0.72)'
          : 'rgba(255, 200, 60, 0.68)';
    ctx.shadowBlur = tier === 3 ? 16 : 10;

    ctx.lineJoin = 'round';
    ctx.lineWidth = tier === 3 ? 6.5 : 5.5;
    ctx.strokeStyle = tier === 3 ? '#591c4e' : '#5e2e10';
    ctx.strokeText(label, 0, 0);

    const textW = ctx.measureText(label).width;
    const grad = ctx.createLinearGradient(-textW * 0.5, -14, textW * 0.5, 14);
    if (tier === 3) {
      grad.addColorStop(0, '#ff6ec4');
      grad.addColorStop(0.28, '#ffe658');
      grad.addColorStop(0.56, '#62f2ff');
      grad.addColorStop(0.82, '#c892ff');
      grad.addColorStop(1, '#fff5a0');
    } else if (tier === 2) {
      grad.addColorStop(0, '#ff7bc0');
      grad.addColorStop(0.5, '#ffe066');
      grad.addColorStop(1, '#ff98c8');
    } else {
      grad.addColorStop(0, '#fff7b0');
      grad.addColorStop(0.55, '#ffd447');
      grad.addColorStop(1, '#ffaa38');
    }
    ctx.fillStyle = grad;
    ctx.fillText(label, 0, 0);

    // Subtle flanking sparkles for tier 2+
    if (tier >= 2) {
      ctx.shadowBlur = 0;
      const starR = tier === 3 ? 8.5 : 6.5;
      const starX = textW * 0.5 + 14;
      ctx.fillStyle = tier === 3 ? '#6ef2ff' : '#fff5a5';
      drawStar(ctx, -starX, -2, 4, starR, starR * 0.38);
      ctx.fill();
      ctx.fillStyle = tier === 3 ? '#ff7ad0' : '#ffe066';
      drawStar(ctx, starX, -2, 4, starR, starR * 0.38);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawDogWindRing(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const orbit = engine.dogOrbit;
    if (orbit.count <= 0) return;

    const { x, y } = engine.player;
    const isAurora = engine.auroraFusions.star_rainbow_claw;
    ctx.save();
    ctx.translate(x, y);

    // Turquoise -> Candy Rainbow Evo -> Prismatic Aurora Fusion sweeping wind ribbons!
    const boneCount = orbit.count;
    const rainbowOuter = isAurora
      ? [
          'rgba(255, 86, 198, 0.56)',
          'rgba(255, 224, 72, 0.56)',
          'rgba(74, 240, 255, 0.56)',
          'rgba(162, 114, 255, 0.56)',
          'rgba(104, 255, 186, 0.56)',
          'rgba(255, 148, 92, 0.56)'
        ]
      : [
          'rgba(255, 114, 182, 0.44)',
          'rgba(255, 214, 72, 0.44)',
          'rgba(74, 226, 255, 0.44)',
          'rgba(182, 132, 255, 0.44)'
        ];
    const rainbowInner = isAurora
      ? ['#ff5ac8', '#ffe659', '#4ef0ff', '#a87bff', '#6bffb8', '#ff9955']
      : ['#ff6fb8', '#ffd84d', '#4ae2ff', '#b684ff'];

    if (isAurora) {
      // Subtle prismatic aurora halo ring connecting all 6 orbital blades
      ctx.strokeStyle = 'rgba(130, 236, 255, 0.24)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, orbit.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (let i = 0; i < boneCount; i++) {
      const a = orbit.angle + (i * Math.PI * 2) / boneCount;
      const trailLen = isAurora ? 1.55 : orbit.evolved ? 1.75 : 1.35;

      ctx.strokeStyle = orbit.evolved ? rainbowOuter[i % rainbowOuter.length] : 'rgba(92, 232, 255, 0.34)';
      ctx.lineWidth = isAurora ? 24 : orbit.evolved ? 22 : 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, orbit.radius, a - trailLen, a);
      ctx.stroke();

      ctx.strokeStyle = orbit.evolved ? rainbowInner[i % rainbowInner.length] : 'rgba(130, 242, 255, 0.85)';
      ctx.lineWidth = isAurora ? 8.5 : orbit.evolved ? 7.5 : 5.5;
      ctx.beginPath();
      ctx.arc(0, 0, orbit.radius - 2, a - trailLen * 0.86, a);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.lineWidth = isAurora ? 3.1 : 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, orbit.radius + 3.5, a - trailLen * 0.62, a - 0.08);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawBearStamps(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const isAurora = engine.auroraFusions.honey_meteor_rain;
    for (const b of engine.bearVfx) {
      if (!b.active) continue;
      this.drawSingleBearStamp(ctx, b, isAurora);
    }
  }

  private drawSingleBearStamp(ctx: CanvasRenderingContext2D, b: BearStampVfx, isAurora = false): void {
    ctx.save();
    ctx.translate(b.x, b.y);

    // Persistent glowing honey pool for evolved Bear Paw (prismatic gold-aurora rim when fused!)
    if (b.honeyPoolLife > 0) {
      const poolAlpha = Math.min(1, b.honeyPoolLife / 0.8) * 0.68;
      const g = ctx.createRadialGradient(0, 0, b.radius * 0.15, 0, 0, b.radius);
      g.addColorStop(0, `rgba(255, 215, 72, ${poolAlpha})`);
      g.addColorStop(0.68, isAurora ? `rgba(255, 130, 200, ${poolAlpha * 0.72})` : `rgba(245, 166, 35, ${poolAlpha * 0.78})`);
      g.addColorStop(1, 'rgba(245, 166, 35, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, b.radius, b.radius * 0.76, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isAurora ? `rgba(116, 240, 255, ${poolAlpha})` : `rgba(255, 244, 170, ${poolAlpha})`;
      ctx.lineWidth = isAurora ? 3.8 : 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, b.radius * 0.9, b.radius * 0.68, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Hand-painted golden spinning aura ring over persistent honey pool (balanced alpha so late-game stays legible!)
      if (this.assets.vfxBearRing) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, b.honeyPoolLife / 0.8) * 0.42;
        ctx.globalCompositeOperation = 'lighter';
        const rw = Math.min(240, b.radius * 1.95);
        const rh = rw * (this.assets.vfxBearRing.h / this.assets.vfxBearRing.w);
        ctx.drawImage(this.assets.vfxBearRing.canvas, -rw / 2, -rh / 2, rw, rh);
        ctx.restore();
      }
    }

    if (b.life > 0) {
      const progress = 1 - b.life / b.maxLife;
      const alpha = progress < 0.72 ? 1 : (1 - progress) / 0.28;
      // Overhead falling-slam descent during first 14% of life for heavy impact weight!
      const dropPhase = Math.min(1, progress / 0.14);
      const dropOffsetY = (1 - dropPhase * dropPhase) * -86;
      const impactBounce =
        progress < 0.14
          ? 0.85 + dropPhase * 0.22
          : progress < 0.26
            ? 1.07 - ((progress - 0.14) / 0.12) * 0.07
            : 1 + (progress - 0.26) * 0.06;

      ctx.globalAlpha = Math.max(0, alpha);

      // Ground shockwave + radial crack lines appear the moment the paw lands!
      if (progress >= 0.1) {
        const landP = Math.min(1, (progress - 0.1) / 0.9);
        const ringR = b.radius * (0.42 + landP * 0.66);
        const glow = ctx.createRadialGradient(0, 0, ringR * 0.28, 0, 0, ringR);
        glow.addColorStop(0, 'rgba(255, 240, 140, 0.5)');
        glow.addColorStop(0.75, 'rgba(255, 198, 52, 0.42)');
        glow.addColorStop(1, 'rgba(255, 198, 52, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.ellipse(0, 0, ringR, ringR * 0.74, 0, 0, Math.PI * 2);
        ctx.fill();

        // Crisp golden jagged impact cracks radiating out from slam center
        ctx.save();
        ctx.strokeStyle = `rgba(181, 99, 18, ${(0.72 * (1 - landP * 0.7)).toFixed(2)})`;
        ctx.lineWidth = 2.6;
        for (let c = 0; c < 6; c++) {
          const ca = (c / 6) * Math.PI * 2 + 0.35;
          const cr1 = b.radius * 0.28;
          const cr2 = b.radius * (0.58 + landP * 0.24);
          const midA = ca + (c % 2 === 0 ? 0.14 : -0.14);
          ctx.beginPath();
          ctx.moveTo(Math.cos(ca) * cr1, Math.sin(ca) * cr1 * 0.74);
          ctx.lineTo(Math.cos(midA) * ((cr1 + cr2) * 0.5), Math.sin(midA) * ((cr1 + cr2) * 0.5) * 0.74);
          ctx.lineTo(Math.cos(ca) * cr2, Math.sin(ca) * cr2 * 0.74);
          ctx.stroke();
        }
        ctx.restore();

        ctx.strokeStyle = '#fff5a8';
        ctx.lineWidth = 5.2 * (1 - landP * 0.55);
        ctx.beginPath();
        ctx.ellipse(0, 0, ringR, ringR * 0.74, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#ffb82e';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, ringR * 0.82, ringR * 0.61, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Hand-painted golden spinning shockwave ring expanding on landing!
        if (this.assets.vfxBearRing) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, alpha * (1 - landP * 0.6) * 0.52);
          ctx.globalCompositeOperation = 'lighter';
          const rw = Math.min(250, ringR * 1.95);
          const rh = rw * (this.assets.vfxBearRing.h / this.assets.vfxBearRing.w);
          ctx.drawImage(this.assets.vfxBearRing.canvas, -rw / 2, -rh / 2 + 4, rw, rh);
          ctx.restore();
        }
      } else {
        // Brief ground shadow growing as paw slams down from above
        ctx.fillStyle = `rgba(60, 42, 16, ${(0.18 + dropPhase * 0.24).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, b.radius * (0.35 + dropPhase * 0.25), b.radius * (0.24 + dropPhase * 0.18), 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Big adorable glowing Golden Bear Paw Stamp descending & slamming down!
      ctx.save();
      ctx.translate(0, dropOffsetY);
      ctx.scale(impactBounce, impactBounce * 0.88);
      if (this.assets.vfxBearSlam) {
        const sp = this.assets.vfxBearSlam;
        const size = Math.min(176, b.radius * 1.28);
        const dw = size;
        const dh = size * (sp.h / sp.w);
        ctx.globalAlpha = Math.max(0, alpha * 0.82);
        ctx.drawImage(sp.canvas, -dw / 2, -dh / 2 - 6, dw, dh);
      } else {
        const pawUnit = b.radius * 0.38;
        ctx.shadowColor = 'rgba(255, 210, 60, 0.9)';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#ffcb47';
        ctx.strokeStyle = '#994f0c';
        ctx.lineWidth = 3.2;

        ctx.beginPath();
        ctx.ellipse(0, pawUnit * 0.38, pawUnit * 0.85, pawUnit * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const toes = [
          [-0.86, -0.25, -0.35],
          [-0.3, -0.68, -0.12],
          [0.3, -0.68, 0.12],
          [0.86, -0.25, 0.35]
        ];
        for (const [tx, ty, rot] of toes) {
          ctx.save();
          ctx.translate(tx * pawUnit, ty * pawUnit);
          ctx.rotate(rot);
          ctx.beginPath();
          ctx.ellipse(0, 0, pawUnit * 0.28, pawUnit * 0.36, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private drawCatClawVfx(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const isAurora = engine.auroraFusions.star_rainbow_claw;
    for (const c of engine.clawVfx) {
      if (!c.active) continue;
      this.drawSingleClawSlash(ctx, c, isAurora);
    }
  }

  private drawSingleClawSlash(ctx: CanvasRenderingContext2D, c: ClawSlashVfx, isAurora = false): void {
    const progress = 1 - c.life / c.maxLife;
    const alpha = progress < 0.52 ? 1 : (1 - progress) / 0.48;
    const sweep = Math.min(1, progress * 2.5);
    const tailTrim = Math.max(0, (progress - 0.28) * 1.45);

    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angle);
    ctx.globalAlpha = Math.max(0, alpha);

    // Layer hand-painted luminous pink cat-paw VFX frame (capped scale & airy alpha so late-game 4-Evo never whites out the screen!)
    const vfxSpr = c.isEvo ? this.assets.vfxCatEvoFlurry ?? this.assets.vfxCatSlash : this.assets.vfxCatSlash;
    if (vfxSpr) {
      ctx.save();
      const rawSc = (c.radius / 78) * (0.72 + sweep * 0.34);
      const sc = Math.min(c.isEvo ? 1.28 : 1.15, rawSc);
      ctx.scale(sc, sc);
      ctx.globalAlpha = Math.max(0, alpha * (c.isEvo ? 0.48 : 0.62));
      ctx.drawImage(vfxSpr.canvas, -vfxSpr.w * 0.42, -vfxSpr.h * 0.5, vfxSpr.w, vfxSpr.h);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, alpha * (c.isEvo ? 0.16 : 0.22));
      ctx.drawImage(vfxSpr.canvas, -vfxSpr.w * 0.42, -vfxSpr.h * 0.5, vfxSpr.w, vfxSpr.h);
      ctx.restore();
    }

    // Tapered razor-sharp pink-to-gold crescent claw blades matching icon_s1_cat_slash.webp!
    const count = c.clawCount;
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * (c.isEvo ? 19 : 22);
      const r = c.radius * (0.84 + (i % 2) * 0.11);
      const startA = -1.12 + tailTrim * 1.1;
      const endA = -1.12 + 2.24 * sweep;
      if (endA <= startA + 0.08) continue;

      const ox = -r * 0.5;
      const oy = offset * 0.52;
      const maxThickness = (c.isEvo ? 16 : 13) * (1 - progress * 0.32);

      // Build tapered crescent polygon (sharp needle tail -> lush thick middle -> sharp leading blade tip)
      const steps = 14;
      const outerPts: Array<[number, number]> = [];
      const innerPts: Array<[number, number]> = [];
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const ang = startA + (endA - startA) * u;
        const wProfile = Math.sin(u * Math.PI) * (0.45 + u * 0.55);
        const halfW = maxThickness * wProfile * 0.55;
        outerPts.push([ox + Math.cos(ang) * (r + halfW), oy + Math.sin(ang) * (r + halfW)]);
        innerPts.push([ox + Math.cos(ang) * (r - halfW), oy + Math.sin(ang) * (r - halfW)]);
      }

      const traceCrescent = () => {
        ctx.beginPath();
        ctx.moveTo(outerPts[0][0], outerPts[0][1]);
        for (let s = 1; s <= steps; s++) ctx.lineTo(outerPts[s][0], outerPts[s][1]);
        for (let s = steps; s >= 0; s--) ctx.lineTo(innerPts[s][0], innerPts[s][1]);
        ctx.closePath();
      };

      // Radiant pink-gold (or Prismatic Aurora!) blade gradient
      const sx = outerPts[0][0];
      const sy = outerPts[0][1];
      const ex = outerPts[steps][0];
      const ey = outerPts[steps][1];
      const grad = ctx.createLinearGradient(sx, sy, ex, ey);
      if (isAurora) {
        grad.addColorStop(0, 'rgba(98, 226, 255, 0.28)');
        grad.addColorStop(0.32, '#a87dff');
        grad.addColorStop(0.62, '#ff64c4');
        grad.addColorStop(0.86, '#ffe55c');
        grad.addColorStop(1, '#fffef4');
      } else {
        grad.addColorStop(0, c.isEvo ? 'rgba(255, 72, 165, 0.25)' : 'rgba(255, 92, 168, 0.22)');
        grad.addColorStop(0.45, c.isEvo ? '#ff5db1' : '#ff77b7');
        grad.addColorStop(0.82, '#ffe169');
        grad.addColorStop(1, '#fffef2');
      }

      ctx.shadowColor = isAurora
        ? 'rgba(102, 232, 255, 0.9)'
        : c.isEvo
          ? 'rgba(255, 92, 180, 0.85)'
          : 'rgba(255, 130, 195, 0.72)';
      ctx.shadowBlur = 10;
      traceCrescent();
      ctx.fillStyle = grad;
      ctx.fill();

      // Subtle warm storybook outline on outer slash edge
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(138, 42, 74, 0.52)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Luminous pure-white razor core highlight along blade spine
      ctx.strokeStyle = 'rgba(255, 255, 245, 0.92)';
      ctx.lineWidth = c.isEvo ? 3.2 : 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ox, oy, r, startA + (endA - startA) * 0.28, endA - 0.04);
      ctx.stroke();

      // Twinkling leading star glint at tip of center blade
      if (i === Math.floor(count / 2)) {
        const tipX = ox + Math.cos(endA) * r;
        const tipY = oy + Math.sin(endA) * r;
        ctx.fillStyle = '#fff9c4';
        drawStar(ctx, tipX, tipY, 4, (c.isEvo ? 11 : 8.5) * (1 - progress * 0.35), 3.2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawGems(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    camX: number,
    camY: number,
    w: number,
    h: number
  ): void {
    for (const g of engine.gems) {
      if (!g.active) continue;
      if (g.tier !== 'cyan' && g.tier !== 'gold' && g.tier !== 'pink') continue;
      if (g.x < camX - 44 || g.x > camX + w + 44 || g.y < camY - 44 || g.y > camY + h + 44) continue;

      const bob = Math.sin(g.bobPhase) * 3.8;
      const pulse = 1 + Math.sin(g.bobPhase * 1.4) * 0.06;
      const sprite =
        g.tier === 'cyan'
          ? this.assets.gemCyan
          : g.tier === 'gold'
            ? this.assets.gemGold
            : this.assets.gemPink;

      const shadowScale = Math.max(0.45, 1 - g.z / 180);
      ctx.fillStyle = 'rgba(38, 66, 20, 0.34)';
      ctx.beginPath();
      ctx.ellipse(g.x, g.y + 13, 10.5 * shadowScale, 4.8 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      const dw = sprite.w * pulse;
      const dh = sprite.h * pulse;
      ctx.drawImage(sprite.canvas, g.x - dw / 2, g.y - dh / 2 + bob - g.z, dw, dh);
    }
  }

  private drawLawnProps(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    camX: number,
    camY: number,
    w: number,
    h: number
  ): void {
    for (const lp of engine.lawnProps) {
      if (!lp.active) continue;
      if (lp.x < camX - 60 || lp.x > camX + w + 60 || lp.y < camY - 60 || lp.y > camY + h + 60) continue;

      const isHoney = lp.kind === 'honey_pot';
      const spr = isHoney ? this.assets.propHoneyPot : this.assets.propCloverBush;
      const pulse = (Math.sin(lp.bobPhase) + 1) * 0.5;
      const tilt = lp.wobble > 0 ? Math.sin(lp.wobble * 24) * 0.22 * lp.wobble : Math.sin(lp.bobPhase * 0.7) * 0.04;
      const sx = 1 + lp.wobble * 0.18;
      const sy = 1 - lp.wobble * 0.14;

      ctx.save();
      ctx.translate(lp.x, lp.y);

      ctx.strokeStyle = isHoney
        ? `rgba(255, 204, 58, ${(0.55 + pulse * 0.35).toFixed(2)})`
        : `rgba(116, 236, 134, ${(0.55 + pulse * 0.35).toFixed(2)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 14, 21 + pulse * 5, 10 + pulse * 2.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(42, 74, 24, 0.32)';
      ctx.beginPath();
      ctx.ellipse(0, 15, 18, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(tilt);
      ctx.scale(sx, sy);
      const img = lp.wobble > 0.72 && spr.flashCanvas ? spr.flashCanvas : spr.canvas;
      ctx.drawImage(img, -spr.w / 2, -spr.h / 2 - 4, spr.w, spr.h);

      const starS = 4 + pulse * 2.2;
      ctx.fillStyle = '#fff9c4';
      drawStar(ctx, 16, -18, 4, starS, starS * 0.38);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawSpecialDrops(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    camX: number,
    camY: number,
    w: number,
    h: number
  ): void {
    for (const g of engine.gems) {
      if (!g.active) continue;
      const isWood = g.tier === 'chest_wood';
      const isSilver = g.tier === 'chest_silver';
      const isGold = g.tier === 'chest_gold';
      const isChest = isWood || isSilver || isGold;
      if (g.tier !== 'magnet' && g.tier !== 'heart' && !isChest) continue;
      if (g.x < camX - 70 || g.x > camX + w + 70 || g.y < camY - 150 || g.y > camY + h + 70) continue;

      const isMagnet = g.tier === 'magnet';
      const bob = Math.sin(g.bobPhase * 1.3) * (isGold ? 7 : isSilver ? 6 : 5);
      const pulse = (Math.sin(g.bobPhase * 1.6) + 1) * 0.5;
      const sprite = isGold
        ? this.assets.chestGold
        : isSilver
          ? this.assets.chestSilver
          : isWood
            ? this.assets.chestWood
            : isMagnet
              ? this.assets.itemMagnet
              : this.assets.itemHeart;

      ctx.save();
      // 1. Tier-distinct ground aura & pulsing rings!
      if (isGold) {
        // Royal Gold Chest: golden-sakura radiant sun-halo + double pulsing rings
        const halo = ctx.createRadialGradient(g.x, g.y + 14, 6, g.x, g.y + 14, 46 + pulse * 14);
        halo.addColorStop(0, 'rgba(255, 240, 130, 0.72)');
        halo.addColorStop(0.55, 'rgba(255, 132, 194, 0.34)');
        halo.addColorStop(1, 'rgba(255, 215, 70, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.ellipse(g.x, g.y + 14, 46 + pulse * 14, (46 + pulse * 14) * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();

        const rOuter = 28 + pulse * 20;
        ctx.strokeStyle = `rgba(255, 214, 48, ${(0.95 - pulse * 0.45).toFixed(2)})`;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.ellipse(g.x, g.y + 14, rOuter, rOuter * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        const rInner = 19 + (1 - pulse) * 14;
        ctx.strokeStyle = `rgba(255, 118, 190, ${(0.82 - (1 - pulse) * 0.4).toFixed(2)})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(g.x, g.y + 14, rInner, rInner * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (isSilver) {
        // Starlight Silver Chest: frost-cyan double concentric starlight rings
        const halo = ctx.createRadialGradient(g.x, g.y + 14, 5, g.x, g.y + 14, 38 + pulse * 10);
        halo.addColorStop(0, 'rgba(210, 248, 255, 0.65)');
        halo.addColorStop(0.6, 'rgba(84, 214, 255, 0.32)');
        halo.addColorStop(1, 'rgba(84, 214, 255, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.ellipse(g.x, g.y + 14, 38 + pulse * 10, (38 + pulse * 10) * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();

        const rOuter = 24 + pulse * 16;
        ctx.strokeStyle = `rgba(92, 224, 255, ${(0.92 - pulse * 0.5).toFixed(2)})`;
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.ellipse(g.x, g.y + 14, rOuter, rOuter * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(240, 252, 255, ${(0.85 - pulse * 0.4).toFixed(2)})`;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.ellipse(g.x, g.y + 14, rOuter * 0.72, rOuter * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Wood Chest / Magnet / Heart: crisp single pulsing ring
        const ringR = (isWood ? 21 : 18) + pulse * (isWood ? 12 : 14);
        ctx.strokeStyle = isWood
          ? `rgba(245, 184, 68, ${(0.92 - pulse * 0.55).toFixed(2)})`
          : isMagnet
            ? `rgba(110, 232, 255, ${(1 - pulse * 0.65).toFixed(2)})`
            : `rgba(255, 118, 165, ${(1 - pulse * 0.65).toFixed(2)})`;
        ctx.lineWidth = isWood ? 3.4 : 3;
        ctx.beginPath();
        ctx.ellipse(g.x, g.y + 14, ringR, ringR * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 2. Tier-scaled vertical loot beam rising upward!
      const beamH = isGold ? 132 : isSilver ? 102 : isWood ? 74 : 66;
      const beamW = isGold ? 28 : isSilver ? 23 : isWood ? 18 : 16;
      const beamGrad = ctx.createLinearGradient(g.x, g.y + 10, g.x, g.y - beamH);
      if (isGold) {
        beamGrad.addColorStop(0, 'rgba(255, 224, 64, 0.78)');
        beamGrad.addColorStop(0.45, 'rgba(255, 146, 204, 0.38)');
        beamGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      } else if (isSilver) {
        beamGrad.addColorStop(0, 'rgba(128, 234, 255, 0.72)');
        beamGrad.addColorStop(0.55, 'rgba(220, 248, 255, 0.32)');
        beamGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      } else if (isWood) {
        beamGrad.addColorStop(0, 'rgba(248, 188, 72, 0.54)');
        beamGrad.addColorStop(1, 'rgba(255, 245, 200, 0)');
      } else if (isMagnet) {
        beamGrad.addColorStop(0, 'rgba(120, 236, 255, 0.52)');
        beamGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      } else {
        beamGrad.addColorStop(0, 'rgba(255, 130, 178, 0.52)');
        beamGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      }
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(g.x - beamW, g.y + 10);
      ctx.lineTo(g.x - beamW * 0.42, g.y - beamH);
      ctx.lineTo(g.x + beamW * 0.42, g.y - beamH);
      ctx.lineTo(g.x + beamW, g.y + 10);
      ctx.closePath();
      ctx.fill();

      // 2.5 Rising 4-point star sparkles for Silver (3 stars) and Gold (5 rainbow-gold stars)
      if (isSilver || isGold) {
        const starCount = isGold ? 5 : 3;
        const goldColors = ['#fff7a8', '#ff8ec8', '#7ceeff', '#ffe04d', '#ffffff'];
        for (let s = 0; s < starCount; s++) {
          const cycle = ((g.bobPhase * 0.35 + s / starCount) % 1 + 1) % 1;
          const sy = g.y + 6 - cycle * (beamH * 0.85);
          const sx = g.x + Math.sin(g.bobPhase * 1.4 + s * 2.1) * (beamW * 0.72);
          const starAlpha = Math.sin(cycle * Math.PI);
          const starSize = (isGold ? 6.2 : 4.8) * (0.65 + starAlpha * 0.5);
          ctx.save();
          ctx.globalAlpha = starAlpha * 0.95;
          ctx.fillStyle = isGold ? goldColors[s % goldColors.length] : s % 2 === 0 ? '#ffffff' : '#8ceeff';
          drawStar(ctx, sx, sy, 4, starSize, starSize * 0.38);
          ctx.fill();
          ctx.restore();
        }
      }

      // 3. Ground shadow (shrinks while airborne during parabolic chest pop!) + breathing sprite
      const shadowScale = Math.max(0.42, 1 - g.z / 220);
      ctx.fillStyle = 'rgba(38, 66, 20, 0.36)';
      ctx.beginPath();
      ctx.ellipse(
        g.x,
        g.y + 16,
        (isGold ? 24 : isChest ? 20 : 15) * shadowScale,
        (isGold ? 9.5 : isChest ? 8 : 6.5) * shadowScale,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      const scale = 1 + Math.sin(g.bobPhase * 1.6) * (isGold ? 0.1 : 0.08);
      const dw = sprite.w * scale;
      const dh = sprite.h * scale;
      ctx.drawImage(sprite.canvas, g.x - dw / 2, g.y - dh / 2 - 4 + bob - g.z, dw, dh);
      ctx.restore();
    }
  }

  private drawEdgePointer(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sy: number,
    w: number,
    h: number,
    arrowColor: string,
    bubbleBg: string,
    sprite: { canvas: HTMLCanvasElement; w: number; h: number },
    isThreat = false,
    haloColor?: string,
    borderColor?: string
  ): void {
    const padX = 34;
    const padTop = 108;
    const padBottom = 42;
    const cx = w / 2;
    const cy = h / 2;
    const angle = Math.atan2(sy - cy, sx - cx);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const maxX = w / 2 - padX;
    const maxY = h / 2 - (sin < 0 ? padTop : padBottom);
    const scale = Math.min(
      Math.abs(cos) > 0.001 ? maxX / Math.abs(cos) : 9999,
      Math.abs(sin) > 0.001 ? maxY / Math.abs(sin) : 9999
    );
    const px = cx + cos * scale;
    const py = cy + sin * scale;

    ctx.save();
    ctx.translate(px, py);

    // Optional radiant outer halo ring for Silver & Gold chests!
    if (haloColor) {
      ctx.save();
      ctx.strokeStyle = haloColor;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.arc(0, 0, 23.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Directional pointer triangle
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = arrowColor;
    ctx.strokeStyle = borderColor ?? (isThreat ? '#a82638' : '#7d4820');
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(16, -7.5);
    ctx.lineTo(16, 7.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Storybook circular bubble
    ctx.fillStyle = bubbleBg;
    ctx.strokeStyle = borderColor ?? (isThreat ? '#c43248' : '#8a5224');
    ctx.lineWidth = isThreat || haloColor ? 2.8 : 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Fit sprite proportionally inside 28x28 box
    const ratio = 28 / Math.max(sprite.w, sprite.h);
    const dw = sprite.w * ratio;
    const dh = sprite.h * ratio;
    ctx.drawImage(sprite.canvas, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }

  private drawOffscreenItemPointers(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    camX: number,
    camY: number,
    w: number,
    h: number
  ): void {
    // 1. Off-screen Special Drops (3-Tier Magic Chests, Magnets, Hearts)
    const pulseAlpha = (0.55 + Math.sin(engine.timeSec * 6) * 0.35).toFixed(2);
    for (const g of engine.gems) {
      const isChest = g.tier === 'chest_wood' || g.tier === 'chest_silver' || g.tier === 'chest_gold';
      if (!g.active || (g.tier !== 'magnet' && g.tier !== 'heart' && !isChest)) continue;
      const sx = g.x - camX;
      const sy = g.y - camY;
      if (sx > -6 && sx < w + 6 && sy > 70 && sy < h + 6) continue;

      if (g.tier === 'chest_gold') {
        this.drawEdgePointer(
          ctx,
          sx,
          sy,
          w,
          h,
          '#ffd026',
          '#fff3b8',
          this.assets.chestGold,
          false,
          `rgba(255, 118, 190, ${pulseAlpha})`,
          '#c25906'
        );
      } else if (g.tier === 'chest_silver') {
        this.drawEdgePointer(
          ctx,
          sx,
          sy,
          w,
          h,
          '#4ad8ff',
          '#e8faff',
          this.assets.chestSilver,
          false,
          `rgba(90, 224, 255, ${pulseAlpha})`,
          '#116a8a'
        );
      } else if (g.tier === 'chest_wood') {
        this.drawEdgePointer(
          ctx,
          sx,
          sy,
          w,
          h,
          '#f2b346',
          '#fff5dc',
          this.assets.chestWood,
          false,
          undefined,
          '#7a451a'
        );
      } else if (g.tier === 'magnet') {
        this.drawEdgePointer(ctx, sx, sy, w, h, '#4cd8f7', '#eefcff', this.assets.itemMagnet, false);
      } else {
        this.drawEdgePointer(ctx, sx, sy, w, h, '#ff5e8e', '#fff0f5', this.assets.itemHeart, false);
      }
    }

    // 2. Off-screen Crown Elites & Boss Mushroom King!
    for (const e of engine.enemies) {
      if (!e.active || (!e.isElite && !e.isBoss)) continue;
      const sx = e.x - camX;
      const sy = e.y - camY;
      if (sx > -16 && sx < w + 16 && sy > 60 && sy < h + 16) continue;

      const spr = e.isBoss ? this.assets.bossShroom : this.assets.chonkMushroom;
      this.drawEdgePointer(
        ctx,
        sx,
        sy,
        w,
        h,
        e.isBoss ? '#ff3858' : '#ff9838',
        e.isBoss ? '#ffe0e6' : '#fff0d6',
        spr,
        true
      );
    }
  }

  private drawBossTelegraph(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const t = engine.bossTelegraph;
    if (!t.active) return;
    const p = Math.min(1, t.timer / Math.max(0.01, t.duration));

    ctx.save();
    ctx.translate(t.x, t.y);

    // Outer crimson warning boundary
    ctx.fillStyle = `rgba(255, 58, 92, ${(0.12 + p * 0.16).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, t.radius, t.radius * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    // Expanding inner charge circle showing exact slam timing!
    const innerR = t.radius * p;
    ctx.fillStyle = `rgba(255, 72, 102, ${(0.24 + p * 0.28).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, innerR, innerR * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ff3858';
    ctx.lineWidth = 3.2;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.ellipse(0, 0, t.radius, t.radius * 0.78, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private drawEnemySpores(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const sp of engine.enemySpores) {
      if (!sp.active) continue;
      ctx.save();
      ctx.translate(sp.x, sp.y);

      // Luminous warning glow
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, sp.radius * 1.9);
      halo.addColorStop(0, 'rgba(218, 88, 255, 0.82)');
      halo.addColorStop(1, 'rgba(180, 48, 255, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, sp.radius * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // High-contrast purple spore core with white rim
      ctx.fillStyle = '#c842ff';
      ctx.strokeStyle = '#fff5ff';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, sp.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-2.5, -2.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawCharactersSorted(
    ctx: CanvasRenderingContext2D,
    engine: GameEngine,
    camX: number,
    camY: number,
    w: number,
    h: number
  ): void {
    type DrawItem = { y: number; draw: () => void };
    const list: DrawItem[] = [];

    // Visible enemies
    for (const e of engine.enemies) {
      if (!e.active) continue;
      if (e.x < camX - 90 || e.x > camX + w + 90 || e.y < camY - 90 || e.y > camY + h + 90) continue;
      list.push({
        y: e.y,
        draw: () => this.drawEnemy(ctx, e, engine)
      });
    }

    // Hero Orange Tabby Cat Mage
    list.push({
      y: engine.player.y,
      draw: () => this.drawHero(ctx, engine)
    });

    // Pure Orbiting Spinning Glowing Bones (refactored from orbiting dog!)
    if (engine.dogOrbit.count > 0) {
      const count = engine.dogOrbit.count;
      const boneSpr = engine.dogOrbit.evolved && this.assets.boneEvo ? this.assets.boneEvo : this.assets.bone;
      for (let i = 0; i < count; i++) {
        const a = engine.dogOrbit.angle + (i * Math.PI * 2) / count;
        const px = engine.player.x + Math.cos(a) * engine.dogOrbit.radius;
        const py = engine.player.y + Math.sin(a) * engine.dogOrbit.radius;
        const spinAngle = engine.dogOrbit.angle * 3.2 + i * 1.4;
        const sc = engine.dogOrbit.evolved ? 1.24 : 0.96;
        list.push({
          y: py,
          draw: () => {
            ctx.save();
            ctx.translate(px, py);
            // Soft cyan/rainbow glow behind orbiting bone
            ctx.fillStyle = engine.dogOrbit.evolved
              ? 'rgba(255, 190, 90, 0.38)'
              : 'rgba(110, 232, 255, 0.36)';
            ctx.beginPath();
            ctx.arc(0, 0, 18 * sc, 0, Math.PI * 2);
            ctx.fill();

            ctx.rotate(spinAngle);
            ctx.scale(sc, sc);
            ctx.drawImage(boneSpr.canvas, -boneSpr.w / 2, -boneSpr.h / 2, boneSpr.w, boneSpr.h);
            ctx.restore();
          }
        });
      }
    }

    list.sort((a, b) => a.y - b.y);
    for (const item of list) {
      item.draw();
    }
  }

  private drawHero(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const p = engine.player;
    const moving = Math.hypot(p.vx, p.vy) > 10;
    const isStep2 = moving && Math.sin(p.walkPhase) > 0;
    const spr =
      engine.zoomiesTimeLeft > 0 && this.assets.catZoomies
        ? this.assets.catZoomies
        : isStep2 && this.assets.catWalk2
          ? this.assets.catWalk2
          : this.assets.catHero;
    const sc = engine.heroScale;
    const bob = moving ? Math.abs(Math.sin(p.walkPhase)) * 5 * sc : Math.sin(p.walkPhase) * 1.6;
    const tilt = moving ? Math.sin(p.walkPhase) * (engine.zoomiesTimeLeft > 0 ? 0.13 : 0.08) : 0;

    ctx.save();
    ctx.translate(p.x, p.y);

    // Soft grounded shadow
    ctx.fillStyle = 'rgba(54, 88, 28, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 22 * sc, 22 * sc, 9 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    // Invulnerability blink (skip during Zoomies Fever)
    if (engine.zoomiesTimeLeft <= 0 && p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    ctx.translate(0, -bob);
    ctx.rotate(tilt);
    ctx.scale(p.facing < 0 ? -sc : sc, sc);

    ctx.drawImage(spr.canvas, -spr.w / 2, -spr.h / 2 - 12, spr.w, spr.h);
    ctx.restore();
  }

  private drawHeroHpBar(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    if (engine.mode !== 'playing' && engine.mode !== 'levelup' && engine.mode !== 'paused') return;
    const p = engine.player;
    const fullHp = p.hp >= p.maxHp;
    const barAlpha = fullHp && engine.hpBarHighlightTimer <= 0 ? 0.56 : 1;
    const bw = 48;
    const bh = 7;
    const bx = p.x - bw / 2;
    const by = p.y + 30 * engine.heroScale;
    const pct = Math.max(0, p.hp / p.maxHp);

    ctx.save();
    ctx.globalAlpha = barAlpha;
    ctx.fillStyle = '#703d1a';
    ctx.beginPath();
    ctx.roundRect(bx - 2, by - 2, bw + 4, bh + 4, 5.5);
    ctx.fill();

    ctx.fillStyle = '#4e2a14';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 4);
    ctx.fill();

    if (pct > 0) {
      const hpColor = pct > 0.5 ? '#58db6d' : pct > 0.25 ? '#ffc940' : '#ff5268';
      ctx.fillStyle = hpColor;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw * pct, bh, 3.5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.fillRect(bx + 2, by + 1, Math.max(0, bw * pct - 4), 2);
    }

    ctx.strokeStyle = 'rgba(75, 45, 27, 0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < p.maxHp; i++) {
      const sx = bx + (bw * i) / p.maxHp;
      ctx.beginPath();
      ctx.moveTo(sx, by);
      ctx.lineTo(sx, by + bh);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, engine: GameEngine): void {
    // True same-angle (3/4 front-right) 2-frame walk cycle + startled hit recoil / Boss slam windup pose!
    const isBowling = e.bowlingTimer > 0;
    const isPanicking = e.panicTimer > 0 && !isBowling;
    const isHitPose = e.hitFlash > 0.01 || e.squash > 0.16 || isBowling;
    const isStep2 = Math.sin(e.animPhase) > 0;
    const isBossTelegraphing = e.isBoss && engine.bossTelegraph.active;
    const spr =
      e.kind === 'mushroom'
        ? isHitPose && this.assets.mushroomHit
          ? this.assets.mushroomHit
          : isStep2 && this.assets.mushroomWalk2
            ? this.assets.mushroomWalk2
            : this.assets.mushroom
        : e.kind === 'bunny'
          ? isHitPose && this.assets.bunnyHit
            ? this.assets.bunnyHit
            : isStep2 && this.assets.bunnyWalk2
              ? this.assets.bunnyWalk2
              : this.assets.bunny
          : e.kind === 'chonk_mushroom'
            ? isHitPose && this.assets.chonkSlam
              ? this.assets.chonkSlam
              : isStep2 && this.assets.chonkWalk2
                ? this.assets.chonkWalk2
                : this.assets.chonkMushroom
            : (isBossTelegraphing || isHitPose) && this.assets.bossSlam
              ? this.assets.bossSlam
              : isStep2 && this.assets.bossWalk2
                ? this.assets.bossWalk2
                : this.assets.bossShroom;

    const hop = isBowling
      ? Math.sin(Math.min(1, e.bowlingTimer / 0.55) * Math.PI) * 14
      : Math.abs(Math.sin(e.animPhase)) * (e.kind === 'bunny' ? 6.5 : 3.2);
    const panicShakeX = isPanicking ? Math.sin(engine.timeSec * 45) * 2.5 : 0;
    const sx = 1 + e.squash * 0.28;
    const sy = 1 - e.squash * 0.24;
    const img = e.hitFlash > 0.045 && spr.flashCanvas ? spr.flashCanvas : spr.canvas;

    ctx.save();
    ctx.translate(e.x, e.y);

    // Shadow (shrinks slightly while airborne during bowling tumble)
    const shadowScale = isBowling ? Math.max(0.58, 1 - hop / 48) : 1;
    ctx.fillStyle = 'rgba(42, 74, 24, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, e.radius * 0.78, e.radius * 0.95 * shadowScale, e.radius * 0.42 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle icy/honey glow when slowed by Bear Paw
    if (e.slowTimer > 0) {
      ctx.fillStyle = 'rgba(255, 210, 70, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, e.radius * 0.72, e.radius * 1.12, e.radius * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (isBowling) {
      // A.5.3: 1 semi-transparent (alpha = 0.28) trailing afterimage behind bowling-pin monster
      const vSpd = Math.hypot(e.vx, e.vy);
      const trailX = vSpd > 1 ? -(e.vx / vSpd) * 14 : -10;
      const trailY = vSpd > 1 ? -(e.vy / vSpd) * 14 : 0;

      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.translate(trailX, trailY - hop - 6);
      ctx.rotate(e.bowlingAngle - e.bowlingSpin * 0.045);
      ctx.scale(e.facing, 1);
      ctx.drawImage(spr.canvas, -spr.w / 2, -spr.h / 2, spr.w, spr.h);
      ctx.restore();

      // Main spinning bowling-pin sprite rotated cleanly around its center
      ctx.save();
      ctx.translate(0, -hop - 6);
      ctx.rotate(e.bowlingAngle);
      ctx.scale(e.facing * sx, sy);
      ctx.drawImage(img, -spr.w / 2, -spr.h / 2, spr.w, spr.h);
      ctx.restore();
    } else {
      ctx.translate(panicShakeX, -hop);
      ctx.scale(e.facing * sx, sy);
      ctx.drawImage(img, -spr.w / 2, -spr.h / 2 - 6, spr.w, spr.h);
    }
    ctx.restore();

    // A.5.2: Cute rounded red/yellow "!" panic bubble floating above startled monsters
    if (isPanicking) {
      const bx = e.x + panicShakeX;
      const by = e.y - e.radius - 26 - hop + Math.sin(engine.timeSec * 18 + e.id) * 1.8;
      ctx.save();
      ctx.translate(bx, by);

      // Bubble body + cute bottom pointer
      ctx.fillStyle = '#fff5b8';
      ctx.strokeStyle = '#d93044';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-10, -11, 20, 19, 8);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-3.5, 7.5);
      ctx.lineTo(0, 12.5);
      ctx.lineTo(3.5, 7.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Bold cherry-red "!"
      ctx.fillStyle = '#d9283e';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 14px "Fredoka", "Nunito", sans-serif';
      ctx.fillText('!', 0, -1);
      ctx.restore();
    }

    // Mini rounded warm-oak HP bar for Elite enemies
    if (e.isElite && !e.isBoss && e.hp < e.maxHp) {
      const bw = 44;
      const bh = 6;
      const ex = e.x - bw / 2;
      const ey = e.y - e.radius - 18;
      ctx.save();
      ctx.fillStyle = '#703d1a';
      ctx.beginPath();
      ctx.roundRect(ex - 1.5, ey - 1.5, bw + 3, bh + 3, 4);
      ctx.fill();
      ctx.fillStyle = '#4c2614';
      ctx.beginPath();
      ctx.roundRect(ex, ey, bw, bh, 3);
      ctx.fill();
      const ratio = Math.max(0, e.hp / e.maxHp);
      if (ratio > 0) {
        ctx.fillStyle = '#ff5e76';
        ctx.beginPath();
        ctx.roundRect(ex, ey, bw * ratio, bh, 3);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const p of engine.projectiles) {
      if (!p.active) continue;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);

      if (p.kind === 'carrot' || p.kind === 'mini_carrot') {
        const sc = p.kind === 'mini_carrot' ? 0.68 : p.evolved ? 1.16 : 1;
        const tailLen = p.evolved ? 64 : 44;
        // Fiery luminous golden-orange comet tail behind carrot!
        const trail = ctx.createLinearGradient(-tailLen * sc, 0, -6 * sc, 0);
        if (p.evolved) {
          trail.addColorStop(0, 'rgba(255, 240, 120, 0)');
          trail.addColorStop(0.5, 'rgba(255, 206, 62, 0.65)');
          trail.addColorStop(1, 'rgba(255, 120, 38, 0.92)');
        } else {
          trail.addColorStop(0, 'rgba(255, 196, 70, 0)');
          trail.addColorStop(1, 'rgba(255, 148, 45, 0.78)');
        }
        ctx.fillStyle = trail;
        ctx.beginPath();
        ctx.moveTo(-tailLen * sc, 0);
        ctx.lineTo(-8 * sc, -(p.evolved ? 11.5 : 8) * sc);
        ctx.lineTo(-8 * sc, (p.evolved ? 11.5 : 8) * sc);
        ctx.closePath();
        ctx.fill();

        if (p.evolved && p.kind === 'carrot') {
          // Luminous emerald-gold helical ribbon trail for 飞天萝卜雨!
          ctx.strokeStyle = 'rgba(130, 248, 152, 0.85)';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (let rx = -54; rx <= -8; rx += 5) {
            const ry = Math.sin(rx * 0.24 + p.age * 28) * 8.5;
            if (rx === -54) ctx.moveTo(rx, ry);
            else ctx.lineTo(rx, ry);
          }
          ctx.stroke();
        }

        if (p.evolved && p.kind === 'carrot' && this.assets.vfxCarrotFlame) {
          // Hand-painted blazing flaming carrot sprite (oriented forward along +X!)
          ctx.save();
          ctx.rotate(-Math.PI * 0.75);
          const fSpr = this.assets.vfxCarrotFlame;
          ctx.drawImage(fSpr.canvas, -fSpr.w / 2, -fSpr.h / 2, fSpr.w, fSpr.h);
          ctx.restore();
        } else {
          ctx.scale(sc, sc);
          const spr = this.assets.carrot;
          ctx.drawImage(spr.canvas, -spr.w / 2, -spr.h / 2, spr.w, spr.h);
        }
      } else if (p.kind === 'bone') {
        const sc = p.radius > 15 ? 1.25 : 0.95;
        ctx.scale(sc, sc);
        const spr = this.assets.bone;
        ctx.drawImage(spr.canvas, -spr.w / 2, -spr.h / 2, spr.w, spr.h);
      } else {
        const spr = this.assets.yarnBall;
        ctx.drawImage(spr.canvas, -spr.w / 2, -spr.h / 2, spr.w, spr.h);
      }
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    for (const p of engine.particles) {
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);

      if (p.shape === 'puff') {
        const expand = 0.72 + (1 - alpha) * 0.75;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = 'rgba(75, 45, 27, 0.22)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * expand, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.shape === 'star') {
        ctx.fillStyle = p.color;
        drawStar(ctx, 0, 0, 4, p.size, p.size * 0.42);
        ctx.fill();
      } else if (p.shape === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * (1.4 - alpha * 0.5), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const f of engine.floatingTexts) {
      if (!f.active) continue;
      const alpha = Math.min(1, (f.life / f.maxLife) * 1.6);
      const pop = f.life > f.maxLife * 0.8 ? 1.22 : 1;
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = `700 ${Math.round(19 * f.scale * pop)}px "Fredoka", "ZCOOL KuaiLe", "PingFang SC", sans-serif`;
      ctx.lineWidth = 4.2;
      ctx.strokeStyle = f.stroke;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }

  private drawPawJoystick(ctx: CanvasRenderingContext2D, engine: GameEngine): void {
    const joy = engine.joystick;
    const cx = joy.active ? joy.originX : engine.viewW / 2;
    const cy = joy.active ? joy.originY : engine.viewH - 102;
    const outerR = 54;
    const knobX = joy.active ? joy.originX + joy.dx * 34 : cx;
    const knobY = joy.active ? joy.originY + joy.dy * 34 : cy;

    ctx.save();
    ctx.globalAlpha = joy.active ? 0.92 : 0.62;

    if (this.assets.uiJoyBase) {
      const bSpr = this.assets.uiJoyBase;
      ctx.drawImage(bSpr.canvas, cx - bSpr.w / 2, cy - bSpr.h / 2, bSpr.w, bSpr.h);
    } else {
      // Fallback soft translucent circle ring
      ctx.fillStyle = 'rgba(255, 250, 232, 0.22)';
      ctx.strokeStyle = 'rgba(255, 250, 232, 0.62)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 250, 232, 0.88)';
      const dirs = [
        [0, -outerR + 10, 0],
        [outerR - 10, 0, Math.PI / 2],
        [0, outerR - 10, Math.PI],
        [-outerR + 10, 0, -Math.PI / 2]
      ];
      for (const [ax, ay, rot] of dirs) {
        ctx.save();
        ctx.translate(cx + ax, cy + ay);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.moveTo(0, -4.5);
        ctx.lineTo(4.5, 3);
        ctx.lineTo(-4.5, 3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // Seamlessly integrated Zoomies Fever Energy Ring around the Paw Joystick outer rim!
    const isFever = engine.zoomiesTimeLeft > 0;
    const ratio = isFever
      ? Math.max(0, Math.min(1, engine.zoomiesTimeLeft / engine.zoomiesDuration))
      : Math.max(0, Math.min(1, engine.zoomiesCharge / 100));

    if (ratio > 0.01) {
      ctx.save();
      ctx.globalAlpha = isFever ? 0.98 : joy.active ? 0.94 : 0.82;
      const ringGrad = ctx.createLinearGradient(cx - outerR, cy - outerR, cx + outerR, cy + outerR);
      if (isFever) {
        ringGrad.addColorStop(0, '#ff549c');
        ringGrad.addColorStop(0.5, '#ffe14d');
        ringGrad.addColorStop(1, '#52e5ff');
      } else {
        ringGrad.addColorStop(0, '#ff8cc2');
        ringGrad.addColorStop(0.55, '#ffd447');
        ringGrad.addColorStop(1, '#6ce6ff');
      }
      ctx.strokeStyle = ringGrad;
      ctx.lineWidth = isFever ? 7.5 : 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, outerR + 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();
      ctx.restore();
    }

    // Hand-painted cream paw-print thumb knob!
    if (this.assets.uiJoyKnob) {
      const kSpr = this.assets.uiJoyKnob;
      ctx.drawImage(kSpr.canvas, knobX - kSpr.w / 2, knobY - kSpr.h / 2, kSpr.w, kSpr.h);
    } else {
      ctx.fillStyle = '#fff5e0';
      ctx.strokeStyle = '#9c6e46';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(knobX, knobY, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#c49068';
      ctx.beginPath();
      ctx.ellipse(knobX, knobY + 4, 8, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const [px, py] of [
        [-8.5, -3],
        [-3, -7.5],
        [3, -7.5],
        [8.5, -3]
      ]) {
        ctx.beginPath();
        ctx.arc(knobX + px, knobY + py, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}
