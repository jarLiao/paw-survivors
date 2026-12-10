import { SoundFX } from './audio';
import { ACTIVE_SKILLS, ACTIVE_SKILL_ORDER, GAME_DURATION_SEC, PASSIVES, PASSIVE_ORDER } from './config';
import { SpatialHash } from './spatialHash';
import {
  ActiveSkillId,
  BearStampVfx,
  ClawSlashVfx,
  Enemy,
  EnemyKind,
  ExpGem,
  FloatingText,
  HudSnapshot,
  PassiveId,
  Projectile,
  SparkleParticle,
  UpgradeChoice
} from './types';
import { UiIconName } from './uiIcons';

export interface JoystickState {
  active: boolean;
  originX: number;
  originY: number;
  currentX: number;
  currentY: number;
  dx: number;
  dy: number;
  pointerId: number | null;
}

export interface DogOrbitState {
  angle: number;
  radius: number;
  count: number;
  evolved: boolean;
  hitCooldowns: Map<number, number>;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onLevelUp: (choices: UpgradeChoice[], level: number, rerollsLeft: number) => void;
  onGameOver: (victory: boolean, hud: HudSnapshot) => void;
  onToast: (message: string, icon: UiIconName) => void;
}

export class GameEngine {
  readonly sound = new SoundFX();
  private readonly callbacks: EngineCallbacks;
  private readonly hash = new SpatialHash(84);

  // Logical 9:16 portrait viewport dimensions
  readonly viewW = 450;
  readonly viewH = 800;

  // Game state
  mode: 'title' | 'playing' | 'levelup' | 'paused' | 'gameover' = 'title';
  timeSec = 0;
  kills = 0;
  evoCount = 0;
  rerollsLeft = 2;
  screenShake = 0;
  screenFlash = 0;
  hpBarHighlightTimer = 0;

  // Per-animal damage stats for the Adventure Journal
  damageBySkill: Record<ActiveSkillId, number> = {
    cat_claw: 0,
    bear_paw: 0,
    dog_swirl: 0,
    carrot_split: 0
  };

  // Player state (world coordinates)
  player = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    facing: 1,
    radius: 20,
    hp: 6,
    maxHp: 6,
    invulnTimer: 0,
    walkPhase: 0,
    xp: 0,
    level: 1,
    xpNeeded: 5,
    baseSpeed: 162
  };

  // Skills & passives
  activeLevels: Record<ActiveSkillId, number> = {
    cat_claw: 1,
    bear_paw: 0,
    dog_swirl: 0,
    carrot_split: 0
  };
  evolvedSkills: Record<ActiveSkillId, boolean> = {
    cat_claw: false,
    bear_paw: false,
    dog_swirl: false,
    carrot_split: false
  };
  passiveLevels: Record<PassiveId, number> = {
    haste: 0,
    area: 0,
    swift: 0,
    multishot: 0,
    magnet: 0
  };

  // Skill cooldown timers
  private skillTimers: Record<ActiveSkillId, number> = {
    cat_claw: 0.25,
    bear_paw: 0.4,
    dog_swirl: 0.6,
    carrot_split: 0.35
  };
  private skillMaxCds: Record<ActiveSkillId, number> = {
    cat_claw: 1.38,
    bear_paw: 2.65,
    dog_swirl: 1.45,
    carrot_split: 1.25
  };

  // Dog orbit helper entity state
  dogOrbit: DogOrbitState = {
    angle: 0,
    radius: 78,
    count: 0,
    evolved: false,
    hitCooldowns: new Map()
  };

  // Pools
  readonly enemies: Enemy[] = [];
  readonly projectiles: Projectile[] = [];
  readonly clawVfx: ClawSlashVfx[] = [];
  readonly bearVfx: BearStampVfx[] = [];
  readonly gems: ExpGem[] = [];
  readonly floatingTexts: FloatingText[] = [];
  readonly particles: SparkleParticle[] = [];

  // Input
  readonly keys = new Set<string>();
  readonly joystick: JoystickState = {
    active: false,
    originX: 225,
    originY: 690,
    currentX: 225,
    currentY: 690,
    dx: 0,
    dy: 0,
    pointerId: null
  };

  private nextEnemyId = 1;
  private spawnTimer = 0;
  private eliteSpawnedAt = new Set<number>();
  private bossSpawned = false;
  private activeBoss: Enemy | null = null;
  private hudTimer = 0;
  private sparkleTrailTimer = 0;
  private titleTime = 0;

  constructor(callbacks: EngineCallbacks) {
    this.callbacks = callbacks;
    this.initPools();
    this.setupTitleScene();
  }

  private initPools(): void {
    for (let i = 0; i < 260; i++) {
      this.enemies.push({
        active: false,
        id: 0,
        kind: 'mushroom',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 18,
        hp: 10,
        maxHp: 10,
        speed: 60,
        damage: 1,
        xpValue: 1,
        hitFlash: 0,
        squash: 0,
        animPhase: 0,
        facing: 1,
        slowTimer: 0,
        knockVx: 0,
        knockVy: 0,
        isElite: false,
        isBoss: false
      });
    }
    for (let i = 0; i < 220; i++) {
      this.projectiles.push({
        active: false,
        kind: 'carrot',
        sourceSkill: 'carrot_split',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 12,
        damage: 10,
        pierce: 1,
        life: 0,
        maxLife: 1,
        angle: 0,
        spin: 0,
        crit: false,
        splitCount: 0,
        hitIds: new Set(),
        age: 0
      });
    }
    for (let i = 0; i < 36; i++) {
      this.clawVfx.push({
        active: false,
        x: 0,
        y: 0,
        angle: 0,
        radius: 90,
        life: 0,
        maxLife: 0.34,
        isEvo: false,
        clawCount: 3
      });
    }
    for (let i = 0; i < 24; i++) {
      this.bearVfx.push({
        active: false,
        x: 0,
        y: 0,
        radius: 85,
        life: 0,
        maxLife: 0.65,
        isEvo: false,
        honeyPoolLife: 0,
        honeyTick: 0,
        damagePerTick: 0
      });
    }
    for (let i = 0; i < 280; i++) {
      this.gems.push({
        active: false,
        x: 0,
        y: 0,
        value: 1,
        tier: 'cyan',
        magnetized: false,
        bobPhase: Math.random() * Math.PI * 2
      });
    }
    for (let i = 0; i < 120; i++) {
      this.floatingTexts.push({
        active: false,
        x: 0,
        y: 0,
        vy: -45,
        text: '',
        color: '#ffffff',
        stroke: '#4b2d1b',
        scale: 1,
        life: 0,
        maxLife: 0.65,
        crit: false
      });
    }
    for (let i = 0; i < 260; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 6,
        color: '#fff59d',
        life: 0,
        maxLife: 0.5,
        shape: 'star',
        rotation: 0,
        rotSpeed: 2
      });
    }
  }

  private clearPools(): void {
    for (const e of this.enemies) e.active = false;
    for (const p of this.projectiles) p.active = false;
    for (const c of this.clawVfx) c.active = false;
    for (const b of this.bearVfx) b.active = false;
    for (const g of this.gems) g.active = false;
    for (const t of this.floatingTexts) t.active = false;
    for (const s of this.particles) s.active = false;
  }

  setupTitleScene(): void {
    this.clearPools();
    this.mode = 'title';
    this.player.x = 0;
    this.player.y = 0;
    this.player.facing = 1;
    this.dogOrbit.count = 1;
    this.dogOrbit.evolved = false;
    this.dogOrbit.radius = 84;
    this.dogOrbit.angle = 0.6;

    // Lively outer ring of storybook mushrooms & bunnies in the sunny meadow
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.25;
      const dist = 160 + (i % 2) * 32;
      this.spawnEnemyAt(i % 2 === 0 ? 'mushroom' : 'bunny', Math.cos(a) * dist, Math.sin(a) * dist, 1);
    }
    // A few glittering gems + a glowing magnet & heart on the lawn
    const gemSpots: Array<[number, number, ExpGem['tier']]> = [
      [-115, -75, 'cyan'],
      [120, -60, 'gold'],
      [-95, 105, 'pink'],
      [115, 95, 'magnet'],
      [-135, 35, 'heart']
    ];
    for (const [gx, gy, tier] of gemSpots) {
      this.spawnGem(gx, gy, 1, tier);
    }
  }

  startNewGame(): void {
    this.sound.unlock();
    this.clearPools();
    this.mode = 'playing';
    this.timeSec = 0;
    this.kills = 0;
    this.evoCount = 0;
    this.rerollsLeft = 2;
    this.screenShake = 0;
    this.screenFlash = 0;
    this.hpBarHighlightTimer = 0;
    this.eliteSpawnedAt.clear();
    this.bossSpawned = false;
    this.activeBoss = null;

    this.damageBySkill = {
      cat_claw: 0,
      bear_paw: 0,
      dog_swirl: 0,
      carrot_split: 0
    };

    this.player.x = 0;
    this.player.y = 0;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.facing = 1;
    this.player.hp = 6;
    this.player.maxHp = 6;
    this.player.invulnTimer = 0;
    this.player.xp = 0;
    this.player.level = 1;
    this.player.xpNeeded = 5;

    this.activeLevels = {
      cat_claw: 1,
      bear_paw: 0,
      dog_swirl: 0,
      carrot_split: 0
    };
    this.evolvedSkills = {
      cat_claw: false,
      bear_paw: false,
      dog_swirl: false,
      carrot_split: false
    };
    this.passiveLevels = {
      haste: 0,
      area: 0,
      swift: 0,
      multishot: 0,
      magnet: 0
    };
    this.skillTimers = {
      cat_claw: 0.25,
      bear_paw: 0.5,
      dog_swirl: 0.7,
      carrot_split: 0.35
    };
    this.dogOrbit.hitCooldowns.clear();
    this.dogOrbit.count = 0;
    this.dogOrbit.evolved = false;

    // Welcome ring of cute mushrooms so action begins immediately + a glowing magnet nearby to showcase drops
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      this.spawnEnemyAt('mushroom', Math.cos(a) * 230, Math.sin(a) * 230, 1);
    }
    this.spawnGem(145, -130, 0, 'magnet');

    this.callbacks.onToast('萌宠魔法草坪开战！收集宝石解锁四大动物特效', 'cat_claw');
    this.emitHud();
  }

  togglePause(): void {
    if (this.mode === 'playing') {
      this.mode = 'paused';
    } else if (this.mode === 'paused') {
      this.mode = 'playing';
    }
  }

  /** Debug / showcase helper: trigger an instant level up (key L) */
  debugForceLevelUp(): void {
    if (this.mode !== 'playing') return;
    this.player.xp = this.player.xpNeeded;
    this.checkLevelUp();
  }

  rerollLevelUpChoices(): UpgradeChoice[] | null {
    if (this.mode !== 'levelup' || this.rerollsLeft <= 0) return null;
    this.rerollsLeft -= 1;
    this.sound.playGem();
    const choices = this.buildUpgradeChoices();
    this.emitHud();
    return choices;
  }

  // Computed multipliers
  getCooldownMult(): number {
    return Math.pow(0.88, this.passiveLevels.haste);
  }
  getAreaMult(): number {
    return 1 + this.passiveLevels.area * 0.16;
  }
  getDamageMult(): number {
    return 1 + this.passiveLevels.multishot * 0.12;
  }
  getBonusCount(): number {
    return Math.floor((this.passiveLevels.multishot + 1) / 2);
  }
  getMoveSpeed(): number {
    return this.player.baseSpeed * (1 + this.passiveLevels.swift * 0.1);
  }
  getCritChance(): number {
    const base = 0.16 + this.passiveLevels.swift * 0.05;
    return this.activeLevels.cat_claw >= 3 ? base + 0.14 : base;
  }
  getPickupRadius(): number {
    return 86 * (1 + this.passiveLevels.magnet * 0.35);
  }

  update(dt: number): void {
    const safeDt = Math.min(dt, 0.05);

    if (this.mode === 'title') {
      this.titleTime += safeDt;
      this.player.walkPhase += safeDt * 3.4;
      this.dogOrbit.angle += safeDt * 2.1;
      for (const e of this.enemies) {
        if (!e.active) continue;
        e.animPhase += safeDt * 4.5;
      }
      for (const g of this.gems) {
        if (!g.active) continue;
        g.bobPhase += safeDt * 3.6;
      }
      if (Math.random() < 0.25) {
        const a = this.dogOrbit.angle;
        this.spawnParticle(
          Math.cos(a) * this.dogOrbit.radius + (Math.random() - 0.5) * 10,
          Math.sin(a) * this.dogOrbit.radius + (Math.random() - 0.5) * 10,
          -Math.sin(a) * 20,
          Math.cos(a) * 20,
          4.5,
          Math.random() > 0.5 ? '#80efff' : '#fff5a5',
          0.42,
          'star'
        );
      }
      this.updateParticlesAndTexts(safeDt);
      return;
    }

    if (this.mode !== 'playing') return;

    this.timeSec += safeDt;
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - safeDt * 28);
    if (this.screenFlash > 0) this.screenFlash = Math.max(0, this.screenFlash - safeDt * 2.6);
    if (this.hpBarHighlightTimer > 0) this.hpBarHighlightTimer = Math.max(0, this.hpBarHighlightTimer - safeDt);
    if (this.player.invulnTimer > 0) this.player.invulnTimer = Math.max(0, this.player.invulnTimer - safeDt);

    this.updatePlayerMovement(safeDt);
    this.updateSpawner(safeDt);
    this.rebuildSpatialHash();
    this.updateSkills(safeDt);
    this.updateDogOrbit(safeDt);
    this.updateProjectiles(safeDt);
    this.updateVfx(safeDt);
    this.updateEnemies(safeDt);
    this.updateGems(safeDt);
    this.updateParticlesAndTexts(safeDt);

    if (this.bossSpawned && this.activeBoss && !this.activeBoss.active) {
      this.finishGame(true);
      return;
    }

    this.hudTimer += safeDt;
    if (this.hudTimer >= 0.08) {
      this.hudTimer = 0;
      this.emitHud();
    }
  }

  private updatePlayerMovement(dt: number): void {
    let ix = 0;
    let iy = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

    if (this.joystick.active) {
      ix = this.joystick.dx;
      iy = this.joystick.dy;
    } else if (ix !== 0 || iy !== 0) {
      const len = Math.hypot(ix, iy);
      ix /= len;
      iy /= len;
    }

    const spd = this.getMoveSpeed();
    this.player.vx = ix * spd;
    this.player.vy = iy * spd;
    this.player.x += this.player.vx * dt;
    this.player.y += this.player.vy * dt;

    if (Math.abs(ix) > 0.08) {
      this.player.facing = ix > 0 ? 1 : -1;
    }

    const moving = Math.hypot(ix, iy) > 0.08;
    this.player.walkPhase += dt * (moving ? 11 : 3.2);

    if (moving) {
      this.sparkleTrailTimer -= dt;
      if (this.sparkleTrailTimer <= 0) {
        this.sparkleTrailTimer = 0.16;
        this.spawnParticle(
          this.player.x + (Math.random() - 0.5) * 18,
          this.player.y + 18,
          (Math.random() - 0.5) * 20,
          -12 - Math.random() * 14,
          4 + Math.random() * 2,
          '#fff49c',
          0.38,
          'star'
        );
      }
    }
  }

  private updateSpawner(dt: number): void {
    const t = this.timeSec;

    const eliteTimes = [60, 130, 200];
    for (const et of eliteTimes) {
      if (t >= et && !this.eliteSpawnedAt.has(et)) {
        this.eliteSpawnedAt.add(et);
        const angle = Math.random() * Math.PI * 2;
        const dist = 340;
        const scale = 1 + t / 120;
        this.spawnEnemyAt('chonk_mushroom', this.player.x + Math.cos(angle) * dist, this.player.y + Math.sin(angle) * dist, scale);
        this.callbacks.onToast('皇冠精英菇出没！击败必掉全屏磁铁与大量宝石', 'crown');
      }
    }

    if (t >= GAME_DURATION_SEC - 40 && !this.bossSpawned) {
      this.bossSpawned = true;
      const boss = this.spawnEnemyAt('boss_shroom', this.player.x, this.player.y - 360, 1);
      this.activeBoss = boss;
      this.screenShake = 9;
      this.callbacks.onToast('最终 Boss「巨型暴躁菇王」驾到！击败它守护草坪', 'crown');
      this.emitHud();
    }

    const activeCount = this.countActiveEnemies();
    const maxAllowed = Math.min(210, Math.floor(24 + t * 0.72));
    const spawnInterval = Math.max(0.14, 0.85 - t * 0.0024);

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && activeCount < maxAllowed) {
      this.spawnTimer = spawnInterval;
      const burst = t > 180 ? 3 : t > 75 ? 2 : 1;
      const hpScale = 1 + t / 70 + (t > 160 ? (t - 160) / 80 : 0);

      for (let i = 0; i < burst; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 310 + Math.random() * 140;
        const ex = this.player.x + Math.cos(angle) * dist;
        const ey = this.player.y + Math.sin(angle) * dist;
        const kind: EnemyKind =
          t > 22 && Math.random() < Math.min(0.52, 0.22 + t / 420) ? 'bunny' : 'mushroom';
        this.spawnEnemyAt(kind, ex, ey, hpScale);
      }
    }
  }

  private countActiveEnemies(): number {
    let n = 0;
    for (const e of this.enemies) {
      if (e.active) n++;
    }
    return n;
  }

  private spawnEnemyAt(kind: EnemyKind, x: number, y: number, hpScale: number): Enemy | null {
    const slot = this.enemies.find((e) => !e.active);
    if (!slot) return null;

    slot.active = true;
    slot.id = this.nextEnemyId++;
    slot.kind = kind;
    slot.x = x;
    slot.y = y;
    slot.vx = 0;
    slot.vy = 0;
    slot.hitFlash = 0;
    slot.squash = 0;
    slot.animPhase = Math.random() * Math.PI * 2;
    slot.facing = x < this.player.x ? 1 : -1;
    slot.slowTimer = 0;
    slot.knockVx = 0;
    slot.knockVy = 0;

    if (kind === 'mushroom') {
      slot.radius = 19;
      slot.maxHp = Math.round(22 * hpScale);
      slot.speed = 54 + Math.random() * 12;
      slot.damage = 1;
      slot.xpValue = 1;
      slot.isElite = false;
      slot.isBoss = false;
    } else if (kind === 'bunny') {
      slot.radius = 16;
      slot.maxHp = Math.round(16 * hpScale);
      slot.speed = 82 + Math.random() * 16;
      slot.damage = 1;
      slot.xpValue = 2;
      slot.isElite = false;
      slot.isBoss = false;
    } else if (kind === 'chonk_mushroom') {
      slot.radius = 28;
      slot.maxHp = Math.round(240 * hpScale);
      slot.speed = 64;
      slot.damage = 1;
      slot.xpValue = 16;
      slot.isElite = true;
      slot.isBoss = false;
    } else {
      slot.radius = 48;
      slot.maxHp = 2600;
      slot.speed = 70;
      slot.damage = 2;
      slot.xpValue = 60;
      slot.isElite = true;
      slot.isBoss = true;
    }
    slot.hp = slot.maxHp;
    return slot;
  }

  private rebuildSpatialHash(): void {
    this.hash.clear();
    for (const e of this.enemies) {
      if (e.active) this.hash.insert(e);
    }
  }

  private findNearestEnemy(maxDist: number, x = this.player.x, y = this.player.y): Enemy | null {
    let best: Enemy | null = null;
    let bestD2 = maxDist * maxDist;
    for (const e of this.enemies) {
      if (!e.active) continue;
      const dx = e.x - x;
      const dy = e.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = e;
      }
    }
    return best;
  }

  private updateSkills(dt: number): void {
    const cdMult = this.getCooldownMult();

    if (this.activeLevels.cat_claw > 0) {
      this.skillTimers.cat_claw -= dt;
      if (this.skillTimers.cat_claw <= 0) {
        const lv = this.activeLevels.cat_claw;
        const evo = this.evolvedSkills.cat_claw;
        const baseCd = evo ? 0.85 : lv >= 3 ? 1.15 : 1.38;
        this.skillMaxCds.cat_claw = baseCd * cdMult;
        this.skillTimers.cat_claw = this.skillMaxCds.cat_claw;
        this.castCatClaw(lv, evo);
      }
    }

    if (this.activeLevels.bear_paw > 0) {
      this.skillTimers.bear_paw -= dt;
      if (this.skillTimers.bear_paw <= 0) {
        const lv = this.activeLevels.bear_paw;
        const evo = this.evolvedSkills.bear_paw;
        const baseCd = evo ? 1.85 : lv >= 3 ? 2.25 : 2.65;
        this.skillMaxCds.bear_paw = baseCd * cdMult;
        this.skillTimers.bear_paw = this.skillMaxCds.bear_paw;
        this.castBearPaw(lv, evo);
      }
    }

    if (this.activeLevels.carrot_split > 0) {
      this.skillTimers.carrot_split -= dt;
      if (this.skillTimers.carrot_split <= 0) {
        const lv = this.activeLevels.carrot_split;
        const evo = this.evolvedSkills.carrot_split;
        const baseCd = evo ? 0.68 : lv >= 5 ? 0.92 : 1.25;
        this.skillMaxCds.carrot_split = baseCd * cdMult;
        this.skillTimers.carrot_split = this.skillMaxCds.carrot_split;
        this.castCarrotSplit(lv, evo);
      }
    }

    if (this.activeLevels.dog_swirl > 0) {
      this.skillTimers.dog_swirl -= dt;
      if (this.skillTimers.dog_swirl <= 0) {
        const lv = this.activeLevels.dog_swirl;
        const evo = this.evolvedSkills.dog_swirl;
        const baseCd = evo ? 0.95 : 1.45;
        this.skillMaxCds.dog_swirl = baseCd * cdMult;
        this.skillTimers.dog_swirl = this.skillMaxCds.dog_swirl;
        this.castDogBones(lv, evo);
      }
    }
  }

  private castCatClaw(lv: number, evo: boolean): void {
    const nearest = this.findNearestEnemy(340);
    const baseAngle = nearest
      ? Math.atan2(nearest.y - this.player.y, nearest.x - this.player.x)
      : this.player.facing > 0
        ? 0
        : Math.PI;

    const area = this.getAreaMult();
    const dmg = Math.round((19 + lv * 7) * (evo ? 1.55 : 1) * this.getDamageMult());
    const radius = (evo ? 128 : 88 + lv * 9) * area;

    const angles = evo
      ? [baseAngle, baseAngle + Math.PI * 0.66, baseAngle - Math.PI * 0.66]
      : lv >= 4 || this.getBonusCount() > 0
        ? [baseAngle, baseAngle + Math.PI]
        : [baseAngle];

    this.sound.playClaw();

    for (const ang of angles) {
      const cx = this.player.x + Math.cos(ang) * (radius * 0.56);
      const cy = this.player.y + Math.sin(ang) * (radius * 0.56);

      const vfx = this.clawVfx.find((v) => !v.active);
      if (vfx) {
        vfx.active = true;
        vfx.x = cx;
        vfx.y = cy;
        vfx.angle = ang;
        vfx.radius = radius * 0.72;
        vfx.maxLife = evo ? 0.42 : 0.34;
        vfx.life = vfx.maxLife;
        vfx.isEvo = evo;
        vfx.clawCount = evo ? 4 : 3;
      }

      const hitRadius = radius * 0.76;
      const nearby = this.hash.query(cx, cy, hitRadius + 40);
      for (const e of nearby) {
        if (!e.active) continue;
        const d = Math.hypot(e.x - cx, e.y - cy);
        if (d <= hitRadius + e.radius) {
          const isCrit = Math.random() < this.getCritChance();
          this.damageEnemy(
            e,
            isCrit ? Math.round(dmg * 1.65) : dmg,
            isCrit,
            Math.cos(ang) * 120,
            Math.sin(ang) * 120,
            'cat_claw'
          );
        }
      }

      for (let s = 0; s < (evo ? 8 : 5); s++) {
        const sa = ang + (Math.random() - 0.5) * 1.1;
        const sd = radius * (0.25 + Math.random() * 0.65);
        this.spawnParticle(
          this.player.x + Math.cos(sa) * sd,
          this.player.y + Math.sin(sa) * sd,
          Math.cos(sa) * 45,
          Math.sin(sa) * 45,
          5 + Math.random() * 4,
          s % 2 === 0 ? '#ff9ad0' : '#fff5a5',
          0.42,
          'star'
        );
      }
    }

    if (evo) {
      for (let i = 0; i < 3; i++) {
        const a = baseAngle + ((i - 1) * Math.PI) / 3;
        this.spawnProjectile({
          kind: 'yarn_ball',
          sourceSkill: 'cat_claw',
          x: this.player.x,
          y: this.player.y,
          vx: Math.cos(a) * 320,
          vy: Math.sin(a) * 320,
          radius: 15,
          damage: Math.round(dmg * 0.85),
          pierce: 4,
          maxLife: 1.5,
          spin: 9,
          splitCount: 0
        });
      }
    }
  }

  private castBearPaw(lv: number, evo: boolean): void {
    const count = (evo ? 2 : lv >= 4 ? 2 : 1) + (this.getBonusCount() > 0 ? 1 : 0);
    const area = this.getAreaMult();
    const radius = (evo ? 116 : 74 + lv * 10) * area;
    const dmg = Math.round((28 + lv * 10) * (evo ? 1.5 : 1) * this.getDamageMult());

    this.sound.playBearSlam();
    this.screenShake = Math.max(this.screenShake, evo ? 6.5 : 4.2);

    const visible: Enemy[] = [];
    for (const e of this.enemies) {
      if (!e.active) continue;
      if (Math.abs(e.x - this.player.x) < 220 && Math.abs(e.y - this.player.y) < 330) {
        visible.push(e);
      }
    }

    for (let i = 0; i < count; i++) {
      let tx = this.player.x + (Math.random() - 0.5) * 240;
      let ty = this.player.y + (Math.random() - 0.5) * 280;
      if (visible.length > 0) {
        const pick = visible[Math.floor(Math.random() * visible.length)];
        tx = pick.x + (Math.random() - 0.5) * 24;
        ty = pick.y + (Math.random() - 0.5) * 24;
      }

      const stamp = this.bearVfx.find((b) => !b.active);
      if (stamp) {
        stamp.active = true;
        stamp.x = tx;
        stamp.y = ty;
        stamp.radius = radius;
        stamp.maxLife = 0.72;
        stamp.life = stamp.maxLife;
        stamp.isEvo = evo;
        stamp.honeyPoolLife = evo ? 3.2 : 0;
        stamp.honeyTick = 0.25;
        stamp.damagePerTick = Math.round(dmg * 0.36);
      }

      const nearby = this.hash.query(tx, ty, radius + 40);
      for (const e of nearby) {
        if (!e.active) continue;
        const dx = e.x - tx;
        const dy = e.y - ty;
        const d = Math.hypot(dx, dy);
        if (d <= radius + e.radius) {
          const push = d > 1 ? 160 / d : 0;
          e.slowTimer = Math.max(e.slowTimer, evo ? 2.6 : 1.6);
          const isCrit = Math.random() < this.getCritChance() * 0.8;
          this.damageEnemy(e, isCrit ? Math.round(dmg * 1.5) : dmg, isCrit, dx * push, dy * push, 'bear_paw');
        }
      }

      for (let s = 0; s < 10; s++) {
        const a = (s / 10) * Math.PI * 2 + Math.random() * 0.3;
        const spd = 65 + Math.random() * 75;
        this.spawnParticle(
          tx + Math.cos(a) * radius * 0.35,
          ty + Math.sin(a) * radius * 0.35,
          Math.cos(a) * spd,
          Math.sin(a) * spd,
          6 + Math.random() * 4,
          s % 2 === 0 ? '#ffd84d' : '#fff5ad',
          0.55,
          'star'
        );
      }
    }
  }

  private castCarrotSplit(lv: number, evo: boolean): void {
    const nearest = this.findNearestEnemy(440);
    const baseAngle = nearest
      ? Math.atan2(nearest.y - this.player.y, nearest.x - this.player.x)
      : Math.random() * Math.PI * 2;

    const count = (evo ? 5 : 1 + Math.floor(lv / 2) + (lv >= 4 ? 1 : 0)) + this.getBonusCount();
    const dmg = Math.round((15 + lv * 5) * (evo ? 1.45 : 1) * this.getDamageMult());
    const spread = 0.22;
    const speed = evo ? 430 : lv >= 3 ? 380 : 340;
    const pierce = evo ? 2 : lv >= 3 ? 2 : 1;

    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * spread;
      const a = baseAngle + offset;
      this.spawnProjectile({
        kind: 'carrot',
        sourceSkill: 'carrot_split',
        x: this.player.x + Math.cos(a) * 18,
        y: this.player.y + Math.sin(a) * 18,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        radius: 13,
        damage: dmg,
        pierce,
        maxLife: 1.5,
        spin: 0,
        splitCount: evo ? 3 : 2
      });
    }
  }

  private castDogBones(lv: number, evo: boolean): void {
    const count = (evo ? 4 : lv >= 3 ? 3 : 2) + this.getBonusCount();
    const dmg = Math.round((16 + lv * 6) * (evo ? 1.5 : 1) * this.getDamageMult());
    const dogX = this.player.x + Math.cos(this.dogOrbit.angle) * this.dogOrbit.radius;
    const dogY = this.player.y + Math.sin(this.dogOrbit.angle) * this.dogOrbit.radius;

    for (let i = 0; i < count; i++) {
      const a = this.dogOrbit.angle + (i / count) * Math.PI * 2;
      const speed = evo ? 330 : 270;
      this.spawnProjectile({
        kind: 'bone',
        sourceSkill: 'dog_swirl',
        x: dogX,
        y: dogY,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        radius: evo ? 17 : 13,
        damage: dmg,
        pierce: evo || lv >= 4 ? 5 : 2,
        maxLife: evo ? 1.85 : 1.35,
        spin: 12,
        splitCount: 0,
        returnToPlayer: evo || lv >= 4
      });
    }
  }

  private updateDogOrbit(dt: number): void {
    const lv = this.activeLevels.dog_swirl;
    if (lv <= 0) {
      this.dogOrbit.count = 0;
      return;
    }
    const evo = this.evolvedSkills.dog_swirl;
    this.dogOrbit.evolved = evo;
    this.dogOrbit.count = evo ? 2 : 1;
    this.dogOrbit.radius = (evo ? 96 : 74 + lv * 5) * this.getAreaMult();
    const angSpeed = evo ? 4.4 : 2.8 + lv * 0.25;
    this.dogOrbit.angle += angSpeed * dt;

    for (const [eid, cd] of this.dogOrbit.hitCooldowns) {
      if (cd - dt <= 0) this.dogOrbit.hitCooldowns.delete(eid);
      else this.dogOrbit.hitCooldowns.set(eid, cd - dt);
    }

    const dmg = Math.round((14 + lv * 6) * (evo ? 1.65 : 1) * this.getDamageMult());
    for (let i = 0; i < this.dogOrbit.count; i++) {
      const a = this.dogOrbit.angle + i * Math.PI;
      const px = this.player.x + Math.cos(a) * this.dogOrbit.radius;
      const py = this.player.y + Math.sin(a) * this.dogOrbit.radius;

      if (Math.random() < 0.45) {
        const colors = evo ? ['#ff78b4', '#ffd84d', '#54e0ff', '#9c7bff'] : ['#7ceeff', '#ffffff'];
        this.spawnParticle(
          px + (Math.random() - 0.5) * 14,
          py + (Math.random() - 0.5) * 14,
          -Math.sin(a) * 28,
          Math.cos(a) * 28,
          4 + Math.random() * 3,
          colors[Math.floor(Math.random() * colors.length)],
          0.35,
          'star'
        );
      }

      const nearby = this.hash.query(px, py, 46);
      for (const e of nearby) {
        if (!e.active) continue;
        if (this.dogOrbit.hitCooldowns.has(e.id)) continue;
        const dx = e.x - px;
        const dy = e.y - py;
        const d = Math.hypot(dx, dy);
        if (d <= 28 + e.radius) {
          this.dogOrbit.hitCooldowns.set(e.id, 0.35);
          const push = d > 1 ? 150 / d : 0;
          this.damageEnemy(e, dmg, false, dx * push, dy * push, 'dog_swirl');
        }
      }
    }
  }

  private spawnProjectile(opts: {
    kind: Projectile['kind'];
    sourceSkill: ActiveSkillId;
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    damage: number;
    pierce: number;
    maxLife: number;
    spin: number;
    splitCount: number;
    returnToPlayer?: boolean;
  }): void {
    const p = this.projectiles.find((slot) => !slot.active);
    if (!p) return;
    p.active = true;
    p.kind = opts.kind;
    p.sourceSkill = opts.sourceSkill;
    p.x = opts.x;
    p.y = opts.y;
    p.vx = opts.vx;
    p.vy = opts.vy;
    p.radius = opts.radius;
    p.damage = opts.damage;
    p.pierce = opts.pierce;
    p.life = opts.maxLife;
    p.maxLife = opts.maxLife;
    p.angle = Math.atan2(opts.vy, opts.vx);
    p.spin = opts.spin;
    p.crit = Math.random() < this.getCritChance();
    p.splitCount = opts.splitCount;
    p.returnToPlayer = opts.returnToPlayer;
    p.age = 0;
    p.hitIds.clear();
  }

  private updateProjectiles(dt: number): void {
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.life -= dt;
      p.age += dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }

      if (p.returnToPlayer && p.age > 0.42) {
        const dx = this.player.x - p.x;
        const dy = this.player.y - p.y;
        const d = Math.hypot(dx, dy) || 1;
        p.vx += (dx / d) * 850 * dt;
        p.vy += (dy / d) * 850 * dt;
        const spd = Math.hypot(p.vx, p.vy);
        if (spd > 420) {
          p.vx = (p.vx / spd) * 420;
          p.vy = (p.vy / spd) * 420;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.spin !== 0) {
        p.angle += p.spin * dt;
      } else {
        p.angle = Math.atan2(p.vy, p.vx);
      }

      if (p.kind === 'carrot' && Math.random() < 0.42) {
        this.spawnParticle(
          p.x - Math.cos(p.angle) * 14,
          p.y - Math.sin(p.angle) * 14,
          (Math.random() - 0.5) * 20,
          (Math.random() - 0.5) * 20,
          3.8,
          Math.random() > 0.5 ? '#ffbe44' : '#ff7b2e',
          0.24,
          'circle'
        );
      }

      const nearby = this.hash.query(p.x, p.y, p.radius + 36);
      for (const e of nearby) {
        if (!e.active || p.hitIds.has(e.id)) continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d <= p.radius + e.radius) {
          p.hitIds.add(e.id);
          const finalDmg = p.crit ? Math.round(p.damage * 1.55) : p.damage;
          const kb = p.kind === 'bone' ? 140 : 65;
          const vlen = Math.hypot(p.vx, p.vy) || 1;
          this.damageEnemy(e, finalDmg, p.crit, (p.vx / vlen) * kb, (p.vy / vlen) * kb, p.sourceSkill);

          if (p.kind === 'carrot' && p.splitCount > 0) {
            const baseA = Math.atan2(p.vy, p.vx);
            const splits = p.splitCount;
            for (let s = 0; s < splits; s++) {
              const delta = splits === 2 ? (s === 0 ? -0.58 : 0.58) : (s - 1) * 0.62;
              const sa = baseA + delta;
              this.spawnProjectile({
                kind: 'mini_carrot',
                sourceSkill: 'carrot_split',
                x: p.x,
                y: p.y,
                vx: Math.cos(sa) * 320,
                vy: Math.sin(sa) * 320,
                radius: 9,
                damage: Math.max(8, Math.round(p.damage * 0.65)),
                pierce: 1,
                maxLife: 0.55,
                spin: 0,
                splitCount: 0
              });
            }
            p.splitCount = 0;
          }

          if (p.kind === 'yarn_ball' && p.pierce > 1) {
            const next = this.findOtherEnemy(p.x, p.y, p.hitIds, 260);
            if (next) {
              const na = Math.atan2(next.y - p.y, next.x - p.x);
              p.vx = Math.cos(na) * 350;
              p.vy = Math.sin(na) * 350;
            }
          }

          p.pierce -= 1;
          if (p.pierce <= 0) {
            p.active = false;
            break;
          }
        }
      }
    }
  }

  private findOtherEnemy(x: number, y: number, exclude: Set<number>, maxDist: number): Enemy | null {
    let best: Enemy | null = null;
    let bestD2 = maxDist * maxDist;
    for (const e of this.enemies) {
      if (!e.active || exclude.has(e.id)) continue;
      const d2 = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = e;
      }
    }
    return best;
  }

  private updateVfx(dt: number): void {
    for (const c of this.clawVfx) {
      if (!c.active) continue;
      c.life -= dt;
      if (c.life <= 0) c.active = false;
    }

    for (const b of this.bearVfx) {
      if (!b.active) continue;
      if (b.life > 0) b.life -= dt;

      if (b.honeyPoolLife > 0) {
        b.honeyPoolLife -= dt;
        b.honeyTick -= dt;
        if (b.honeyTick <= 0) {
          b.honeyTick = 0.38;
          const nearby = this.hash.query(b.x, b.y, b.radius + 32);
          for (const e of nearby) {
            if (!e.active) continue;
            if (Math.hypot(e.x - b.x, e.y - b.y) <= b.radius + e.radius) {
              e.slowTimer = Math.max(e.slowTimer, 0.9);
              this.damageEnemy(e, b.damagePerTick, false, 0, 0, 'bear_paw');
            }
          }
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * b.radius * 0.75;
          this.spawnParticle(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r, 0, -25, 6, '#ffd859', 0.45, 'ring');
        }
      }

      if (b.life <= 0 && b.honeyPoolLife <= 0) {
        b.active = false;
      }
    }
  }

  private updateEnemies(dt: number): void {
    for (const e of this.enemies) {
      if (!e.active) continue;

      e.animPhase += dt * (e.kind === 'bunny' ? 11 : 7.5);
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.squash > 0) e.squash = Math.max(0, e.squash - dt * 5.2);
      if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);

      const dx = this.player.x - e.x;
      const dy = this.player.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const slowMult = e.slowTimer > 0 ? 0.45 : 1;

      let sepX = 0;
      let sepY = 0;
      const neighbors = this.hash.query(e.x, e.y, e.radius * 2.1);
      let checked = 0;
      for (const other of neighbors) {
        if (other === e || !other.active) continue;
        const ox = e.x - other.x;
        const oy = e.y - other.y;
        const od2 = ox * ox + oy * oy;
        const minD = e.radius + other.radius;
        if (od2 > 0.01 && od2 < minD * minD) {
          const od = Math.sqrt(od2);
          const push = (minD - od) / minD;
          sepX += (ox / od) * push * 90;
          sepY += (oy / od) * push * 90;
          checked++;
          if (checked >= 6) break;
        }
      }

      e.vx = (dx / dist) * e.speed * slowMult + sepX + e.knockVx;
      e.vy = (dy / dist) * e.speed * slowMult + sepY + e.knockVy;
      e.knockVx *= Math.pow(0.03, dt);
      e.knockVy *= Math.pow(0.03, dt);

      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (Math.abs(dx) > 4) e.facing = dx > 0 ? 1 : -1;

      if (!e.isBoss && dist > 680) {
        e.active = false;
        continue;
      }

      if (dist < e.radius + this.player.radius - 4 && this.player.invulnTimer <= 0) {
        this.player.hp = Math.max(0, this.player.hp - e.damage);
        this.player.invulnTimer = 0.85;
        this.hpBarHighlightTimer = 2.4;
        this.screenShake = 8;
        this.screenFlash = 0.7;
        this.sound.playPlayerHurt();
        this.spawnFloatingText(this.player.x, this.player.y - 26, `-${e.damage}`, '#ff4d6d', '#4b2d1b', true);
        this.emitHud();

        if (this.player.hp <= 0) {
          this.finishGame(false);
          return;
        }
      }
    }
  }

  private damageEnemy(
    e: Enemy,
    amount: number,
    crit: boolean,
    knockX: number,
    knockY: number,
    source: ActiveSkillId
  ): void {
    const dealt = Math.min(Math.max(0, e.hp), amount);
    this.damageBySkill[source] += dealt;

    e.hp -= amount;
    e.hitFlash = 0.1;
    e.squash = 1.0;
    const kbResist = e.isBoss ? 0.06 : e.isElite ? 0.25 : 1;
    e.knockVx += knockX * kbResist;
    e.knockVy += knockY * kbResist;

    this.sound.playHit(crit);
    this.spawnFloatingText(
      e.x + (Math.random() - 0.5) * 16,
      e.y - e.radius - 6,
      crit ? `${amount}!` : `${amount}`,
      crit ? '#ffe14d' : '#ffffff',
      crit ? '#b83227' : '#4b2d1b',
      crit
    );

    if (e.hp <= 0) {
      this.killEnemy(e);
    }
  }

  private killEnemy(e: Enemy): void {
    e.active = false;
    this.kills += 1;

    const burstColor = e.kind === 'bunny' ? '#928de8' : '#ff8a75';
    for (let i = 0; i < (e.isElite ? 14 : 6); i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 85;
      this.spawnParticle(
        e.x,
        e.y,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        5 + Math.random() * 4,
        i % 2 === 0 ? burstColor : '#fff7cc',
        0.42,
        i % 2 === 0 ? 'circle' : 'star'
      );
    }

    if (e.isElite) {
      this.spawnGem(e.x, e.y, 0, 'magnet');
      if (this.player.hp < this.player.maxHp) {
        this.spawnGem(e.x + 18, e.y - 12, 0, 'heart');
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        this.spawnGem(e.x + Math.cos(a) * 26, e.y + Math.sin(a) * 26, 4, i % 2 === 0 ? 'gold' : 'pink');
      }
    } else {
      const tier = e.xpValue >= 4 ? 'pink' : e.xpValue >= 2 ? 'gold' : 'cyan';
      this.spawnGem(e.x, e.y, e.xpValue, tier);
      // Small lucky chance to drop a heart or magnet (slightly more rewarding & visible!)
      const r = Math.random();
      if (r < 0.015) {
        this.spawnGem(e.x + 12, e.y, 0, 'magnet');
      } else if (r < 0.028 && this.player.hp < this.player.maxHp) {
        this.spawnGem(e.x - 12, e.y, 0, 'heart');
      }
    }
  }

  private spawnGem(x: number, y: number, value: number, tier: ExpGem['tier']): void {
    const slot = this.gems.find((g) => !g.active);
    if (!slot) return;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.value = value;
    slot.tier = tier;
    slot.magnetized = false;
    slot.bobPhase = Math.random() * Math.PI * 2;
  }

  private updateGems(dt: number): void {
    const pickupR = this.getPickupRadius();
    const xpMult = 1 + this.passiveLevels.magnet * 0.12;

    for (const g of this.gems) {
      if (!g.active) continue;
      g.bobPhase += dt * 4.5;

      const dx = this.player.x - g.x;
      const dy = this.player.y - g.y;
      const d = Math.hypot(dx, dy) || 1;

      if (d <= pickupR) {
        g.magnetized = true;
      }

      if (g.magnetized) {
        const pullSpeed = 480;
        g.x += (dx / d) * pullSpeed * dt;
        g.y += (dy / d) * pullSpeed * dt;
      }

      if (d <= 24) {
        g.active = false;
        if (g.tier === 'magnet') {
          this.sound.playLevelUp(false);
          this.callbacks.onToast('全屏星光磁铁发动！经验宝石统统飞过来啦', 'magnet_event');
          for (const other of this.gems) {
            if (other.active && other.tier !== 'heart') other.magnetized = true;
          }
        } else if (g.tier === 'heart') {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
          this.hpBarHighlightTimer = 2.0;
          this.sound.playLevelUp(false);
          this.spawnFloatingText(this.player.x, this.player.y - 26, '+1 体力', '#ff6ca8', '#4b2d1b', true);
        } else {
          this.sound.playGem();
          this.player.xp += g.value * xpMult;
          this.checkLevelUp();
        }
      }
    }
  }

  private checkLevelUp(): void {
    if (this.player.xp < this.player.xpNeeded) return;
    this.player.xp -= this.player.xpNeeded;
    this.player.level += 1;
    this.player.xpNeeded = Math.round(5 + this.player.level * 4.2 + Math.pow(this.player.level, 1.32));

    const choices = this.buildUpgradeChoices();
    const hasEvo = choices.some((c) => c.isEvo);
    this.sound.playLevelUp(hasEvo);
    this.mode = 'levelup';
    this.emitHud();
    this.callbacks.onLevelUp(choices, this.player.level, this.rerollsLeft);
  }

  private buildUpgradeChoices(): UpgradeChoice[] {
    const pool: UpgradeChoice[] = [];

    for (const id of ACTIVE_SKILL_ORDER) {
      const def = ACTIVE_SKILLS[id];
      if (
        this.activeLevels[id] >= 5 &&
        !this.evolvedSkills[id] &&
        this.passiveLevels[def.evoPassive] >= 1
      ) {
        pool.push({
          kind: 'evolution',
          id,
          title: def.evoName,
          subtitle: `超武觉醒（${def.name} + ${PASSIVES[def.evoPassive].name}）`,
          description: def.evoDesc,
          accent: def.accent,
          badgeBg: def.badgeBg,
          badgeText: '超武觉醒',
          iconKey: id,
          isEvo: true
        });
      }
    }

    for (const id of ACTIVE_SKILL_ORDER) {
      const lv = this.activeLevels[id];
      if (lv < 5) {
        const def = ACTIVE_SKILLS[id];
        pool.push({
          kind: 'active',
          id,
          title: def.name,
          subtitle: lv === 0 ? '解锁新萌宠技能' : `Lv.${lv} → Lv.${lv + 1}`,
          description: def.levelDescs[lv] ?? def.desc,
          accent: def.accent,
          badgeBg: def.badgeBg,
          badgeText: lv === 0 ? '新萌宠' : `Lv.${lv + 1}`,
          iconKey: id,
          evoHint: {
            activeId: id,
            passiveId: def.evoPassive,
            activeOwned: true,
            passiveOwned: this.passiveLevels[def.evoPassive] > 0,
            evoName: def.evoName
          }
        });
      }
    }

    for (const pid of PASSIVE_ORDER) {
      const def = PASSIVES[pid];
      const lv = this.passiveLevels[pid];
      if (lv < def.maxLevel) {
        const evoActive = def.evoFor;
        pool.push({
          kind: 'passive',
          id: pid,
          title: def.name,
          subtitle: lv === 0 ? '萌宠祝福道具' : `Lv.${lv} → Lv.${lv + 1}`,
          description: def.desc,
          accent: def.accent,
          badgeBg: def.badgeBg,
          badgeText: `被动 ${lv + 1}`,
          iconKey: pid,
          evoHint: evoActive
            ? {
                activeId: evoActive,
                passiveId: pid,
                activeOwned: this.activeLevels[evoActive] > 0,
                passiveOwned: true,
                evoName: ACTIVE_SKILLS[evoActive].evoName
              }
            : undefined
        });
      }
    }

    const chosen: UpgradeChoice[] = [];
    const evos = pool.filter((c) => c.kind === 'evolution');
    if (evos.length > 0) {
      chosen.push(evos[0]);
    }

    if (this.player.level <= 4) {
      const newActives = pool.filter((c) => c.kind === 'active' && c.badgeText === '新萌宠');
      if (newActives.length > 0 && chosen.length < 3) {
        const pick = newActives[Math.floor(Math.random() * newActives.length)];
        chosen.push(pick);
      }
    }

    const remaining = pool.filter((c) => !chosen.includes(c));
    while (chosen.length < 3 && remaining.length > 0) {
      const idx = Math.floor(Math.random() * remaining.length);
      chosen.push(remaining.splice(idx, 1)[0]);
    }

    while (chosen.length < 3) {
      chosen.push({
        kind: 'heal',
        id: 'snack',
        title: '香酥小鱼干大餐',
        subtitle: '草坪补给点心',
        description: '恢复 2 点体力，并用星光冲击波震开贴身小怪',
        accent: '#ef5b9c',
        badgeBg: '#ffe0ed',
        badgeText: '补给',
        iconKey: 'snack'
      });
    }

    return chosen;
  }

  applyUpgrade(choice: UpgradeChoice): void {
    if (choice.kind === 'evolution') {
      const id = choice.id as ActiveSkillId;
      this.evolvedSkills[id] = true;
      this.evoCount += 1;
      this.screenShake = 8;
      this.callbacks.onToast(`超武觉醒！「${ACTIVE_SKILLS[id].evoName}」全屏特效拉满！`, 'sparkle');
    } else if (choice.kind === 'active') {
      const id = choice.id as ActiveSkillId;
      this.activeLevels[id] = Math.min(5, this.activeLevels[id] + 1);
      this.skillTimers[id] = 0.08;
    } else if (choice.kind === 'passive') {
      const pid = choice.id as PassiveId;
      this.passiveLevels[pid] = Math.min(PASSIVES[pid].maxLevel, this.passiveLevels[pid] + 1);
    } else {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 2);
      this.hpBarHighlightTimer = 2.0;
      for (const e of this.enemies) {
        if (!e.active) continue;
        const dx = e.x - this.player.x;
        const dy = e.y - this.player.y;
        const d = Math.hypot(dx, dy);
        if (d < 180 && d > 1) {
          e.knockVx += (dx / d) * 260;
          e.knockVy += (dy / d) * 260;
        }
      }
    }

    this.mode = 'playing';
    this.emitHud();
  }

  private spawnFloatingText(
    x: number,
    y: number,
    text: string,
    color: string,
    stroke: string,
    crit: boolean
  ): void {
    const slot = this.floatingTexts.find((f) => !f.active);
    if (!slot) return;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vy = crit ? -62 : -44;
    slot.text = text;
    slot.color = color;
    slot.stroke = stroke;
    slot.scale = crit ? 1.25 : 0.95;
    slot.maxLife = crit ? 0.72 : 0.56;
    slot.life = slot.maxLife;
    slot.crit = crit;
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    color: string,
    maxLife: number,
    shape: SparkleParticle['shape']
  ): void {
    const slot = this.particles.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vx = vx;
    slot.vy = vy;
    slot.size = size;
    slot.color = color;
    slot.maxLife = maxLife;
    slot.life = maxLife;
    slot.shape = shape;
    slot.rotation = Math.random() * Math.PI * 2;
    slot.rotSpeed = (Math.random() - 0.5) * 6;
  }

  private updateParticlesAndTexts(dt: number): void {
    for (const f of this.floatingTexts) {
      if (!f.active) continue;
      f.life -= dt;
      f.y += f.vy * dt;
      f.vy *= 0.94;
      if (f.life <= 0) f.active = false;
    }
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.rotation += p.rotSpeed * dt;
      if (p.life <= 0) p.active = false;
    }
  }

  private finishGame(victory: boolean): void {
    this.mode = 'gameover';
    if (victory) this.sound.playLevelUp(true);
    const snap = this.getHudSnapshot();
    this.callbacks.onHudUpdate(snap);
    this.callbacks.onGameOver(victory, snap);
  }

  getHudSnapshot(): HudSnapshot {
    return {
      timeSec: this.timeSec,
      targetSec: GAME_DURATION_SEC,
      level: this.player.level,
      xp: this.player.xp,
      xpNeeded: this.player.xpNeeded,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      kills: this.kills,
      evoCount: this.evoCount,
      rerollsLeft: this.rerollsLeft,
      skills: ACTIVE_SKILL_ORDER.map((id) => {
        const lv = this.activeLevels[id];
        const evolved = this.evolvedSkills[id];
        const passiveOwned = this.passiveLevels[ACTIVE_SKILLS[id].evoPassive] > 0;
        const maxCd = Math.max(0.05, this.skillMaxCds[id]);
        const cdProgress = lv > 0 ? Math.max(0, Math.min(1, this.skillTimers[id] / maxCd)) : 0;
        return {
          id,
          level: lv,
          evolved,
          accent: ACTIVE_SKILLS[id].accent,
          damage: Math.round(this.damageBySkill[id]),
          cooldownProgress: cdProgress,
          evoLinked: lv > 0 && passiveOwned,
          evoReady: lv >= 5 && !evolved && passiveOwned
        };
      }),
      passives: PASSIVE_ORDER.filter((pid) => this.passiveLevels[pid] > 0).map((pid) => ({
        id: pid,
        level: this.passiveLevels[pid]
      })),
      boss:
        this.activeBoss && this.activeBoss.active
          ? {
              name: '巨型暴躁菇王',
              hp: Math.max(0, this.activeBoss.hp),
              maxHp: this.activeBoss.maxHp
            }
          : null
    };
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate(this.getHudSnapshot());
  }
}
