import { SoundFX } from './audio';
import {
  ACTIVE_SKILLS,
  ACTIVE_SKILL_ORDER,
  AURORA_FUSIONS,
  AURORA_FUSION_ORDER,
  GAME_DURATION_SEC,
  PASSIVES,
  PASSIVE_ORDER
} from './config';
import { SpatialHash } from './spatialHash';
import {
  ActiveSkillId,
  AuroraFusionId,
  BearStampVfx,
  BossTelegraph,
  ChestOpenPayload,
  ChestTier,
  ClawSlashVfx,
  Enemy,
  EnemyKind,
  EnemySpore,
  ExpGem,
  FloatingText,
  HudSnapshot,
  LawnProp,
  PassiveId,
  Projectile,
  RarityTier,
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
  onChestOpen: (payload: ChestOpenPayload) => void;
  onGameOver: (victory: boolean, hud: HudSnapshot) => void;
  onToast: (message: string, icon: UiIconName) => void;
}

export class GameEngine {
  readonly sound = new SoundFX();
  private readonly callbacks: EngineCallbacks;
  private readonly hash = new SpatialHash(84);

  // Dynamic portrait viewport dimensions (viewH stays 800; viewW adapts to mobile aspect ratio!)
  viewW = 450;
  viewH = 800;

  // Game state
  mode: 'title' | 'playing' | 'levelup' | 'chest' | 'paused' | 'gameover' = 'title';
  timeSec = 0;
  kills = 0;
  evoCount = 0;
  auroraCount = 0;
  rerollsLeft = 2;
  screenShake = 0;
  screenFlash = 0;
  victoryFlash = 0;
  hpBarHighlightTimer = 0;
  private pendingLevelUps = 0;
  victoryStage: 'none' | 'slowmo' | 'chest_pickup' | 'awaiting_chest_claim' | 'finishing' = 'none';
  private victoryTimer = 0;

  // Hero #1 (Orange Tabby Cat Mage) Zoomies Fever State
  zoomiesCharge = 0; // 0..100 normalized
  zoomiesTimeLeft = 0;
  readonly zoomiesDuration = 4.8;
  private zoomiesTriggerCount = 0;
  zoomiesCombo = 0;
  zoomiesComboPopTimer = 0;
  private zoomiesBrakeDone = false;
  heroScale = 1.0;
  private ramHitCooldowns = new Map<number, number>();
  private lastMoveAngle = 0;
  private bonusDamageStacks = 0;

  // Dynamic AI Director (DDA) & Golden 30s Onboarding state
  private killBuckets = [0, 0, 0, 0, 0];
  private killBucketIdx = 0;
  private killBucketTimer = 0;
  private directorTimer = 0;
  directorState: 'overkill' | 'balanced' | 'struggling' = 'balanced';
  private overkillSustainSec = 0;
  private lastSwarmRushSec = -999;
  private swarmRushAlt = 0;
  private bossAddTimer = 0;
  onboardingPhase: 0 | 1 | 2 | 3 | 4 = 0;
  private onboardingMagnetSpawned = false;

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
  auroraFusions: Record<AuroraFusionId, boolean> = {
    star_rainbow_claw: false,
    honey_meteor_rain: false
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
  readonly lawnProps: LawnProp[] = [];
  readonly floatingTexts: FloatingText[] = [];
  readonly particles: SparkleParticle[] = [];
  readonly enemySpores: EnemySpore[] = [];
  private hitstopTimer = 0;
  private propSpawnTimer = 22;

  bossTelegraph: BossTelegraph = {
    active: false,
    x: 0,
    y: 0,
    radius: 118,
    timer: 0,
    duration: 1.15
  };
  private bossSkillCd = 3.2;
  private waveEventsDone = new Set<string>();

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
        isBoss: false,
        panicTimer: 0,
        bowlingTimer: 0,
        bowlingSpin: 0,
        bowlingAngle: 0,
        bowlingDepth: 0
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
    for (let i = 0; i < 360; i++) {
      this.gems.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        z: 0,
        vz: 0,
        bounces: 0,
        value: 1,
        tier: 'cyan',
        magnetized: false,
        bobPhase: Math.random() * Math.PI * 2
      });
    }
    for (let i = 0; i < 12; i++) {
      this.lawnProps.push({
        active: false,
        kind: 'honey_pot',
        x: 0,
        y: 0,
        hp: 2,
        maxHp: 2,
        radius: 22,
        wobble: 0,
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
    for (let i = 0; i < 64; i++) {
      this.enemySpores.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 10,
        life: 0,
        damage: 1
      });
    }
  }

  private clearPools(): void {
    for (const e of this.enemies) e.active = false;
    for (const p of this.projectiles) p.active = false;
    for (const c of this.clawVfx) c.active = false;
    for (const b of this.bearVfx) b.active = false;
    for (const g of this.gems) g.active = false;
    for (const lp of this.lawnProps) lp.active = false;
    for (const t of this.floatingTexts) t.active = false;
    for (const s of this.particles) s.active = false;
    for (const sp of this.enemySpores) sp.active = false;
    this.bossTelegraph.active = false;
  }

  setupTitleScene(): void {
    this.clearPools();
    this.mode = 'title';
    this.player.x = 0;
    this.player.y = 0;
    this.player.facing = 1;
    this.heroScale = 1.0;
    this.zoomiesTimeLeft = 0;
    this.zoomiesCombo = 0;
    this.zoomiesComboPopTimer = 0;
    this.zoomiesBrakeDone = false;
    // Ambient glowing spinning bones gently orbiting the Cat Mage on title showcase
    this.dogOrbit.count = 2;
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
    this.sound.startBgm();
    this.sound.setBgmMode(false, false);
    this.clearPools();
    this.mode = 'playing';
    this.timeSec = 0;
    this.kills = 0;
    this.evoCount = 0;
    this.auroraCount = 0;
    this.rerollsLeft = 2;
    this.screenShake = 0;
    this.screenFlash = 0;
    this.victoryFlash = 0;
    this.hitstopTimer = 0;
    this.propSpawnTimer = 22;
    this.hpBarHighlightTimer = 0;
    this.pendingLevelUps = 0;
    this.victoryStage = 'none';
    this.victoryTimer = 0;
    this.zoomiesCharge = 65;
    this.zoomiesTimeLeft = 0;
    this.zoomiesTriggerCount = 0;
    this.zoomiesCombo = 0;
    this.zoomiesComboPopTimer = 0;
    this.zoomiesBrakeDone = false;
    this.heroScale = 1.0;
    this.lastMoveAngle = 0;
    this.bonusDamageStacks = 0;
    this.killBuckets.fill(0);
    this.killBucketIdx = 0;
    this.killBucketTimer = 0;
    this.directorTimer = 0;
    this.directorState = 'balanced';
    this.overkillSustainSec = 0;
    this.lastSwarmRushSec = -999;
    this.swarmRushAlt = 0;
    this.bossAddTimer = 0;
    this.onboardingPhase = 0;
    this.onboardingMagnetSpawned = false;
    this.spawnTimer = 0;
    this.ramHitCooldowns.clear();
    this.eliteSpawnedAt.clear();
    this.waveEventsDone.clear();
    this.bossSpawned = false;
    this.activeBoss = null;
    this.bossSkillCd = 3.0;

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
    this.auroraFusions = {
      star_rainbow_claw: false,
      honey_meteor_rain: false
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

    // Phase 0: Golden 30s zero-text breadcrumb opening (no opening magnet!)
    const breadcrumbGems: Array<[number, number]> = [
      [78, -8],
      [122, -16],
      [166, -12],
      [208, 4]
    ];
    for (const [gx, gy] of breadcrumbGems) {
      this.spawnGem(gx, gy, 1, 'cyan', false);
    }
    const welcomeMushrooms: Array<[number, number]> = [
      [235, -30],
      [252, 18],
      [225, 48]
    ];
    for (const [mx, my] of welcomeMushrooms) {
      const e = this.spawnEnemyAt('mushroom', mx, my, 1);
      if (e) {
        e.maxHp = 12;
        e.hp = 12;
        e.speed = 34;
        e.xpValue = 1;
      }
    }

    this.emitHud();
  }

  /** Dynamically adapts logical viewW to CSS aspect ratio (keeps viewH = 800, zero mobile squish!) */
  resizeViewport(cssW: number, cssH: number): void {
    if (cssW <= 0 || cssH <= 0) return;
    const aspect = cssW / cssH;
    this.viewH = 800;
    this.viewW = Math.round(Math.max(320, Math.min(680, 800 * aspect)));
  }

  /** Clears held keys & virtual joystick (called on window blur / tab switch so controls never stick!) */
  clearInputs(): void {
    this.keys.clear();
    this.joystick.active = false;
    this.joystick.pointerId = null;
    this.joystick.dx = 0;
    this.joystick.dy = 0;
  }

  togglePause(): void {
    if (this.mode === 'playing') {
      this.clearInputs();
      this.screenShake = 0;
      this.mode = 'paused';
    } else if (this.mode === 'paused') {
      this.mode = 'playing';
    }
  }

  /** Sandbox helper for Art Bible Live VFX Showcase */
  public sandboxMode = false;
  private sandboxMotion: 'idle' | 'run' | 'zoomies' = 'idle';

  enterVfxSandbox(): void {
    this.sandboxMode = true;
    this.clearPools();
    this.mode = 'playing';
    this.player.x = 0;
    this.player.y = 20;
    this.player.hp = 6;
    this.player.maxHp = 6;
    this.player.level = 5;
    this.zoomiesTimeLeft = 0;
    this.zoomiesCombo = 0;
    this.zoomiesComboPopTimer = 0;
    this.zoomiesBrakeDone = false;
    this.heroScale = 1.0;
    this.dogOrbit.count = 0;
    this.activeLevels = { cat_claw: 0, bear_paw: 0, dog_swirl: 0, carrot_split: 0 };
    this.evolvedSkills = { cat_claw: false, bear_paw: false, dog_swirl: false, carrot_split: false };
    this.auroraFusions = { star_rainbow_claw: false, honey_meteor_rain: false };
    this.respawnSandboxTargets();
  }

  respawnSandboxTargets(): void {
    for (const e of this.enemies) e.active = false;
    this.activeBoss = null;
    this.bossTelegraph.active = false;
    const spots: Array<[EnemyKind, number, number]> = [
      ['mushroom', -120, -90],
      ['mushroom', 120, -85],
      ['bunny', -135, 75],
      ['bunny', 135, 80],
      ['mushroom', 0, -140],
      ['mushroom', 95, -135]
    ];
    for (const [k, x, y] of spots) {
      const e = this.spawnEnemyAt(k, x, y, 4);
      if (e) e.speed = 14;
    }
  }

  setSandboxHeroMotion(motion: 'idle' | 'run' | 'zoomies'): void {
    this.sandboxMotion = motion;
    this.zoomiesCombo = 0;
    this.zoomiesComboPopTimer = 0;
    this.zoomiesBrakeDone = false;
    if (motion === 'zoomies') {
      this.zoomiesTimeLeft = 999;
      this.sound.playZoomiesStart();
    } else {
      this.zoomiesTimeLeft = 0;
    }
  }

  triggerSandboxSkill(id: ActiveSkillId, evolved: boolean): void {
    this.sound.unlock();
    if (this.countActiveEnemies() < 3) this.respawnSandboxTargets();
    this.activeLevels[id] = 5;
    this.evolvedSkills[id] = evolved;
    if (id === 'cat_claw') {
      this.castCatClaw(5, evolved);
    } else if (id === 'bear_paw') {
      this.castBearPaw(5, evolved);
    } else if (id === 'carrot_split') {
      this.castCarrotSplit(5, evolved);
    } else if (id === 'dog_swirl') {
      this.dogOrbit.evolved = evolved;
      this.dogOrbit.count = evolved ? 4 : 3;
      this.dogOrbit.radius = evolved ? 98 : 82;
      this.castDogBones(5, evolved);
    }
  }

  triggerSandboxBossSlam(): void {
    this.sound.unlock();
    for (const e of this.enemies) e.active = false;
    const boss = this.spawnEnemyAt('boss_shroom', 0, -110, 1);
    if (boss) {
      boss.speed = 8;
      this.activeBoss = boss;
      this.bossTelegraph.active = true;
      this.bossTelegraph.x = boss.x;
      this.bossTelegraph.y = boss.y;
      this.bossTelegraph.radius = 115;
      this.bossTelegraph.timer = 0;
      this.bossTelegraph.duration = 1.15;
    }
  }

  /** Sandbox helper: showcase all 3 chest tiers (Wood / Silver / Gold) with live parabolic drop bounce! */
  spawnSandboxChests(): void {
    this.sound.unlock();
    for (const g of this.gems) g.active = false;
    for (const lp of this.lawnProps) lp.active = false;
    for (const e of this.enemies) e.active = false;
    this.activeBoss = null;
    this.bossTelegraph.active = false;
    this.spawnGem(-116, -68, 0, 'chest_wood', true);
    this.spawnGem(0, -108, 0, 'chest_silver', true);
    this.spawnGem(116, -68, 0, 'chest_gold', true);
  }

  /** Sandbox helper: spawn breakable Honey Pot & Lucky Clover Bush right in front of hero! */
  spawnSandboxProps(): void {
    this.sound.unlock();
    for (const lp of this.lawnProps) lp.active = false;
    this.spawnLawnProp('honey_pot', -88, -72);
    this.spawnLawnProp('clover_bush', 88, -72);
  }

  updateSandbox(dt: number): void {
    const safeDt = Math.min(dt, 0.05);
    this.timeSec += safeDt;
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - safeDt * 28);
    if (this.screenFlash > 0) this.screenFlash = Math.max(0, this.screenFlash - safeDt * 2.6);

    // Gentle idle/run animation on the spot so hero stays centered in the showcase canvas
    this.player.x = 0;
    this.player.y = 24;
    if (this.sandboxMotion === 'idle') {
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.walkPhase += safeDt * 3.2;
    } else {
      this.player.vx = 120;
      this.player.vy = 0;
      this.player.walkPhase += safeDt * (this.sandboxMotion === 'zoomies' ? 14 : 11);
    }

    this.updateZoomies(safeDt);
    this.rebuildSpatialHash();
    if (this.dogOrbit.count > 0) {
      this.dogOrbit.angle += (this.dogOrbit.evolved ? 4.8 : 3.2) * safeDt;
    }
    this.updateGemBouncePhysics(safeDt);
    this.updateLawnProps(safeDt);
    this.updateProjectiles(safeDt);
    this.updateVfx(safeDt);
    this.updateEnemies(safeDt);
    this.updateBossBehavior(safeDt);
    this.updateEnemySpores(safeDt);
    this.updateParticlesAndTexts(safeDt);

    // Keep player healthy & dummy targets populated in sandbox mode
    this.player.hp = this.player.maxHp;
    if (this.sandboxMode && !this.activeBoss && this.countActiveEnemies() < 2) {
      this.respawnSandboxTargets();
    }
  }

  /** Debug / showcase helper: trigger an instant level up (key L) */
  debugForceLevelUp(): void {
    if (this.mode !== 'playing') return;
    this.player.xp = this.player.xpNeeded;
    this.queueLevelUpsFromXp();
    this.flushPendingLevelUp();
  }

  /** Debug helper: spawn & immediately defeat Boss to test cinematic victory slow-mo + final Gold Chest */
  debugTestBossVictory(): void {
    if (this.mode !== 'playing') return;
    this.bossSpawned = true;
    const boss = this.spawnEnemyAt('boss_shroom', this.player.x, this.player.y - 120, 1);
    if (boss) {
      this.activeBoss = boss;
      this.killEnemy(boss);
    }
  }

  /** Debug / showcase helper: trigger Cat Zoomies Fever immediately (key Z) */
  debugTriggerZoomies(): void {
    if (this.mode !== 'playing' || this.zoomiesTimeLeft > 0) return;
    this.zoomiesCharge = 100;
    this.triggerZoomies();
  }

  /** Debug / showcase helper: cycle Wood -> Silver -> Gold Magic Chest Slot Machine (key C) */
  private debugChestCycle = 0;
  private debugAuroraToggle = 0;

  debugOpenChest(): void {
    if (this.mode !== 'playing') return;
    const tiers: ChestTier[] = ['wood', 'silver', 'gold'];
    const tier = tiers[this.debugChestCycle % tiers.length];
    this.debugChestCycle += 1;
    this.openMagicChest(tier, false);
  }

  /** Debug / showcase helper (key A in ?dev=1): alternates guaranteed Aurora 5-lane Gold Chest & Wood->Silver Pre-Upgrade! */
  debugTriggerAuroraChest(): void {
    if (this.mode !== 'playing') return;
    const step = this.debugAuroraToggle % 2;
    this.debugAuroraToggle += 1;
    if (step === 0) {
      // Ensure Cat Claw + Dog Swirl are evolved so the 5-lane Gold Chest guarantees 「🌈 星虹风暴爪」!
      this.activeLevels.cat_claw = 5;
      this.passiveLevels.haste = Math.max(1, this.passiveLevels.haste);
      this.evolvedSkills.cat_claw = true;
      this.activeLevels.dog_swirl = 5;
      this.passiveLevels.swift = Math.max(1, this.passiveLevels.swift);
      this.evolvedSkills.dog_swirl = true;
      this.evoCount = Math.max(this.evoCount, 2);
      this.auroraFusions.star_rainbow_claw = false;
      this.emitHud();
      this.openMagicChest('gold', false);
    } else {
      // Force Wood -> Silver Pre-Upgrade dramatic golden reveal BEFORE reels spin!
      this.openMagicChest('wood', true);
    }
  }

  private computeChoiceRarity(
    kind: 'active' | 'passive',
    currentLv: number,
    id: string,
    maxLv: number,
    bonusLevels = 1,
    activeSnapshot: Record<ActiveSkillId, number> = this.activeLevels,
    passiveSnapshot: Record<PassiveId, number> = this.passiveLevels
  ): RarityTier {
    if (bonusLevels >= 2) return 'legendary';
    const nextLv = Math.min(maxLv, currentLv + bonusLevels);
    if (nextLv >= maxLv) return 'epic';
    // Picking the missing puzzle piece that links an Evolution pair feels exciting -> Epic!
    if (kind === 'active') {
      const def = ACTIVE_SKILLS[id as ActiveSkillId];
      if (currentLv === 0 && passiveSnapshot[def.evoPassive] > 0) return 'epic';
    } else {
      const def = PASSIVES[id as PassiveId];
      if (currentLv === 0 && def.evoFor && activeSnapshot[def.evoFor] > 0) return 'epic';
    }
    if (currentLv === 0 || nextLv >= 3) return 'rare';
    return 'common';
  }

  private formatLevelBadge(currentLv: number, maxLv: number, bonusLevels = 1): string {
    const nextLv = Math.min(maxLv, currentLv + bonusLevels);
    if (bonusLevels >= 2) return `Lv.${currentLv}→${nextLv} 暴击!`;
    if (currentLv === 0) return 'NEW!';
    if (nextLv >= maxLv) return `MAX Lv.${maxLv}`;
    return `Lv.${currentLv}→${nextLv}`;
  }

  private openMagicChest(originalTier: ChestTier, forceUpgrade?: boolean): void {
    // Pre-Spin Lucky Chest Upgrade: upgrade happens DURING the opening chest animation, NEVER after reels stop!
    let finalTier: ChestTier = originalTier;
    if (forceUpgrade === true) {
      finalTier = originalTier === 'wood' ? 'silver' : 'gold';
    } else if (forceUpgrade === undefined) {
      const roll = Math.random();
      if (originalTier === 'wood') {
        if (roll < 0.04) finalTier = 'gold';
        else if (roll < 0.20) finalTier = 'silver';
      } else if (originalTier === 'silver') {
        if (roll < 0.16) finalTier = 'gold';
      }
    }
    const didUpgrade = finalTier !== originalTier;
    const rewardCount = finalTier === 'gold' ? 5 : finalTier === 'silver' ? 3 : 1;
    const rewards: UpgradeChoice[] = [];

    // Temporarily clone progression levels to roll cohesive non-overflowing chest rewards
    const simActive = { ...this.activeLevels };
    const simEvo = { ...this.evolvedSkills };
    const simAurora = { ...this.auroraFusions };
    const simPassive = { ...this.passiveLevels };

    for (let r = 0; r < rewardCount; r++) {
      let picked: UpgradeChoice | null = null;

      // 1. TOP PRIORITY: Dual-Evolution Mythic Aurora Fusion (🌈 极光合体)!
      for (const aid of AURORA_FUSION_ORDER) {
        const def = AURORA_FUSIONS[aid];
        if (!simAurora[aid] && simEvo[def.skills[0]] && simEvo[def.skills[1]]) {
          simAurora[aid] = true;
          const s1 = ACTIVE_SKILLS[def.skills[0]].evoName;
          const s2 = ACTIVE_SKILLS[def.skills[1]].evoName;
          picked = {
            kind: 'aurora',
            id: aid,
            title: def.name,
            subtitle: `双进化极光合体（${s1} × ${s2}）`,
            description: def.desc,
            compactDescription: def.compactDesc,
            accent: def.accent,
            badgeBg: def.badgeBg,
            badgeText: '极光合体',
            iconKey: def.primaryIcon,
            rarity: 'aurora',
            levelBadge: '🌈 极光合体',
            isEvo: true,
            isAurora: true
          };
          break;
        }
      }

      // 2. Next priority: Ready Magic Evolution (🟡 鎏金传说)!
      if (!picked) {
        for (const id of ACTIVE_SKILL_ORDER) {
          const def = ACTIVE_SKILLS[id];
          if (simActive[id] >= 5 && !simEvo[id] && simPassive[def.evoPassive] >= 1) {
            simEvo[id] = true;
            picked = {
              kind: 'evolution',
              id,
              title: def.evoName,
              subtitle: `魔法进化（${def.name} + ${PASSIVES[def.evoPassive].name}）`,
              description: def.evoDesc,
              compactDescription: def.evoCompactDesc,
              accent: def.accent,
              badgeBg: def.badgeBg,
              badgeText: '魔法进化',
              iconKey: id,
              rarity: 'legendary',
              levelBadge: '★ 魔法进化',
              isEvo: true
            };
            break;
          }
        }
      }

      // 3. Regular Skills & Passives (with ~14% Lucky +2 Double-Level Legendary Crit!)
      if (!picked) {
        const cands: Array<UpgradeChoice & { _nextLv?: number }> = [];
        for (const id of ACTIVE_SKILL_ORDER) {
          const lv = simActive[id];
          if (lv < 5) {
            const def = ACTIVE_SKILLS[id];
            const bonusLevels = lv >= 1 && lv <= 3 && Math.random() < 0.14 ? 2 : 1;
            const nextLv = Math.min(5, lv + bonusLevels);
            const rarity = this.computeChoiceRarity('active', lv, id, 5, bonusLevels, simActive, simPassive);
            const levelBadge = this.formatLevelBadge(lv, 5, bonusLevels);
            const fullDesc =
              bonusLevels >= 2
                ? `${def.levelCompactDescs[lv]} + ${def.levelCompactDescs[nextLv - 1]}`
                : def.levelDescs[nextLv - 1] ?? def.desc;
            const compactDesc = def.levelCompactDescs[nextLv - 1] ?? def.levelCompactDescs[0];
            cands.push({
              kind: 'active',
              id,
              title: def.name,
              subtitle:
                bonusLevels >= 2
                  ? `幸运连升！Lv.${lv} → Lv.${nextLv}`
                  : lv === 0
                    ? '解锁魔法技能'
                    : `Lv.${lv} → Lv.${nextLv}`,
              description: fullDesc,
              compactDescription: compactDesc,
              accent: def.accent,
              badgeBg: def.badgeBg,
              badgeText: lv === 0 ? '新技能' : `Lv.${nextLv}`,
              iconKey: id,
              rarity,
              levelBadge,
              bonusLevels,
              _nextLv: nextLv
            });
          }
        }
        for (const pid of PASSIVE_ORDER) {
          const lv = simPassive[pid];
          const def = PASSIVES[pid];
          if (lv < def.maxLevel) {
            const bonusLevels = lv >= 1 && lv <= def.maxLevel - 2 && Math.random() < 0.14 ? 2 : 1;
            const nextLv = Math.min(def.maxLevel, lv + bonusLevels);
            const rarity = this.computeChoiceRarity('passive', lv, pid, def.maxLevel, bonusLevels, simActive, simPassive);
            const levelBadge = this.formatLevelBadge(lv, def.maxLevel, bonusLevels);
            cands.push({
              kind: 'passive',
              id: pid,
              title: def.name,
              subtitle:
                bonusLevels >= 2
                  ? `幸运连升！Lv.${lv} → Lv.${nextLv}`
                  : lv === 0
                    ? '强化宝物 · 全局增益'
                    : `Lv.${lv} → Lv.${nextLv}`,
              description: bonusLevels >= 2 ? `连升 2 级！${def.desc}（×2）` : def.desc,
              compactDescription: def.compactDesc,
              accent: def.accent,
              badgeBg: def.badgeBg,
              badgeText: lv === 0 ? '新宝物' : `宝物 Lv.${nextLv}`,
              iconKey: pid,
              rarity,
              levelBadge,
              bonusLevels,
              _nextLv: nextLv
            });
          }
        }

        if (cands.length > 0) {
          // Prefer distinct items inside the same chest so players get exciting variety & never see Lv.1->2 before NEW!
          const seenKeys = new Set(rewards.map((rw) => `${rw.kind}:${rw.id}`));
          const distinctCands = cands.filter((c) => !seenKeys.has(`${c.kind}:${c.id}`));
          const pickFrom = distinctCands.length > 0 ? distinctCands : cands;
          picked = pickFrom[Math.floor(Math.random() * pickFrom.length)];
          const gain = picked.bonusLevels ?? 1;
          if (picked.kind === 'active') {
            simActive[picked.id as ActiveSkillId] = Math.min(5, simActive[picked.id as ActiveSkillId] + gain);
          } else if (picked.kind === 'passive') {
            const pid = picked.id as PassiveId;
            simPassive[pid] = Math.min(PASSIVES[pid].maxLevel, simPassive[pid] + gain);
          }
        } else {
          picked = {
            kind: 'heal',
            id: 'power_candy',
            title: '星光魔力糖',
            subtitle: '满级传说祝福',
            description: '本局所有魔法技能伤害永久 +8%（可无限叠加）',
            compactDescription: '全技能伤害永久 +8%',
            accent: '#e08b14',
            badgeBg: '#fff0c4',
            badgeText: '传说强化',
            iconKey: 'area',
            rarity: 'legendary',
            levelBadge: '伤害 +8%'
          };
        }
      }
      rewards.push(picked);
    }

    // Place the single highest-rarity prize on the final dramatic lane (or center for 3-lane) for peak excitement!
    if (rewards.length > 1) {
      const rank: Record<RarityTier, number> = { common: 0, rare: 1, epic: 2, legendary: 3, aurora: 4 };
      let bestIdx = 0;
      for (let i = 1; i < rewards.length; i++) {
        if (rank[rewards[i].rarity ?? 'common'] > rank[rewards[bestIdx].rarity ?? 'common']) {
          bestIdx = i;
        }
      }
      const showcaseIdx = rewards.length - 1;
      if (bestIdx !== showcaseIdx) {
        const tmp = rewards[showcaseIdx];
        rewards[showcaseIdx] = rewards[bestIdx];
        rewards[bestIdx] = tmp;
      }
    }

    if (this.victoryStage === 'slowmo' || this.victoryStage === 'chest_pickup') {
      this.victoryStage = 'awaiting_chest_claim';
    }
    this.mode = 'chest';
    this.clearInputs();
    this.sound.setBgmMode(this.zoomiesTimeLeft > 0, true);
    this.callbacks.onChestOpen({ originalTier, finalTier, didUpgrade, rewards });
  }

  applyChestRewards(rewards: UpgradeChoice[]): void {
    for (const r of rewards) {
      this.applyUpgrade(r, false);
    }
    if (this.victoryStage === 'awaiting_chest_claim') {
      this.victoryStage = 'finishing';
      this.victoryTimer = 0.65;
      this.mode = 'playing';
      this.sound.setBgmMode(false, false);
      this.emitHud();
      return;
    }
    if (this.flushPendingLevelUp()) {
      this.sound.setBgmMode(this.zoomiesTimeLeft > 0, true);
      return;
    }
    this.mode = 'playing';
    this.sound.setBgmMode(this.zoomiesTimeLeft > 0, false);
    this.emitHud();
  }

  /** Returns the player's ACTUAL remaining unmaxed skills/passives + Evo & Aurora teasers across all 5 tiers! */
  getAvailableReelPool(): Array<{
    iconKey: ActiveSkillId | PassiveId | 'snack';
    title: string;
    badgeBg: string;
    isPassive: boolean;
    rarity: RarityTier;
    levelBadge?: string;
  }> {
    const tiles: Array<{
      iconKey: ActiveSkillId | PassiveId | 'snack';
      title: string;
      badgeBg: string;
      isPassive: boolean;
      rarity: RarityTier;
      levelBadge?: string;
    }> = [];

    for (const aid of AURORA_FUSION_ORDER) {
      const def = AURORA_FUSIONS[aid];
      if (!this.auroraFusions[aid] && (this.evolvedSkills[def.skills[0]] || this.evolvedSkills[def.skills[1]])) {
        tiles.push({
          iconKey: def.primaryIcon,
          title: def.name,
          badgeBg: def.badgeBg,
          isPassive: false,
          rarity: 'aurora',
          levelBadge: '🌈 极光'
        });
      }
    }

    for (const id of ACTIVE_SKILL_ORDER) {
      const def = ACTIVE_SKILLS[id];
      const lv = this.activeLevels[id];
      const evolved = this.evolvedSkills[id];
      if (!evolved && lv >= 3) {
        tiles.push({
          iconKey: id,
          title: def.evoName,
          badgeBg: def.badgeBg,
          isPassive: false,
          rarity: 'legendary',
          levelBadge: '★ 进化'
        });
      }
      if (lv < 5) {
        const rarity = this.computeChoiceRarity('active', lv, id, 5);
        tiles.push({
          iconKey: id,
          title: def.name,
          badgeBg: def.badgeBg,
          isPassive: false,
          rarity,
          levelBadge: this.formatLevelBadge(lv, 5)
        });
      }
    }

    for (const pid of PASSIVE_ORDER) {
      const p = PASSIVES[pid];
      const lv = this.passiveLevels[pid];
      if (lv < p.maxLevel) {
        const rarity = this.computeChoiceRarity('passive', lv, pid, p.maxLevel);
        tiles.push({
          iconKey: pid,
          title: p.name,
          badgeBg: p.badgeBg,
          isPassive: true,
          rarity,
          levelBadge: this.formatLevelBadge(lv, p.maxLevel)
        });
      }
    }

    // Always include at least 1 unowned Magic Evolution teaser for thrilling near-miss slides!
    if (!tiles.some((t) => t.rarity === 'legendary')) {
      const candidateEvo = ACTIVE_SKILL_ORDER.find((id) => !this.evolvedSkills[id]) ?? 'cat_claw';
      const def = ACTIVE_SKILLS[candidateEvo];
      tiles.push({
        iconKey: candidateEvo,
        title: def.evoName,
        badgeBg: def.badgeBg,
        isPassive: false,
        rarity: 'legendary',
        levelBadge: '★ 进化'
      });
    }

    return tiles;
  }

  private getZoomiesThreshold(): number {
    return Math.min(260, 100 + this.zoomiesTriggerCount * 45);
  }

  private addZoomiesCharge(rawPoints: number): void {
    if (this.zoomiesTimeLeft > 0) return;
    const scaled = (rawPoints / this.getZoomiesThreshold()) * 100;
    this.zoomiesCharge = Math.min(100, this.zoomiesCharge + scaled);
    if (this.zoomiesCharge >= 100) {
      this.triggerZoomies();
    }
  }

  private triggerZoomies(): void {
    this.zoomiesCharge = 0;
    this.zoomiesTriggerCount += 1;
    this.zoomiesTimeLeft = this.zoomiesDuration;
    this.zoomiesCombo = 0;
    this.zoomiesComboPopTimer = 0;
    this.zoomiesBrakeDone = false;
    if (!this.sandboxMode && this.onboardingPhase < 2) {
      this.onboardingPhase = 2;
    }

    // A.1.2: Stop any in-flight magnetized gems from sneaking in and popping level-up modals during Zoomies!
    if (this.victoryStage === 'none') {
      for (const g of this.gems) {
        if (g.active && g.magnetized) g.magnetized = false;
      }
    }

    // A.2.1: Startle visible non-Boss monsters with "!" panic timer
    const halfW = this.viewW / 2 + 30;
    const halfH = this.viewH / 2 + 30;
    for (const e of this.enemies) {
      if (!e.active || e.hp <= 0 || e.isBoss) continue;
      if (Math.abs(e.x - this.player.x) <= halfW && Math.abs(e.y - this.player.y) <= halfH) {
        e.panicTimer = 0.85 + Math.random() * 0.35;
      }
    }

    // A.3: Spawn a bowling-pin triangle of fragile mushrooms ahead of the hero's travel direction
    if (!this.sandboxMode && this.victoryStage === 'none') {
      this.spawnZoomiesBowlingFormation();
    }

    this.hitstopTimer = 0.042;
    this.screenShake = 7;
    this.sound.playZoomiesStart();
    this.callbacks.onToast('橘猫疯跑时刻！移速与攻速飙升，主动撞飞怪群（留心躲 Boss 技）！', 'sparkle');
    // Burst celebratory rainbow sparkles around the cat
    const colors = ['#ff7db5', '#ffe14d', '#54e0ff', '#9c7bff', '#ffffff'];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const spd = 85 + Math.random() * 110;
      this.spawnParticle(
        this.player.x,
        this.player.y,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        7 + Math.random() * 4,
        colors[i % colors.length],
        0.65,
        'star'
      );
    }
    this.emitHud();
  }

  private spawnZoomiesBowlingFormation(): void {
    const t = this.timeSec;
    const hpScale = (1 + t / 70 + (t > 160 ? (t - 160) / 80 : 0)) * 0.65;
    const ang = this.lastMoveAngle;
    const fx = Math.cos(ang);
    const fy = Math.sin(ang);
    const px = -fy;
    const py = fx;
    const dist = Math.max(this.viewW, this.viewH) * 0.5 + 36;
    const apexX = this.player.x + fx * dist;
    const apexY = this.player.y + fy * dist;
    const rows = this.activeBoss?.active ? 3 : 4; // 6 pins during Boss fight, 10 pins normally
    const rowStep = 34;
    const colStep = 38;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c <= r; c++) {
        const ex = apexX + fx * (r * rowStep) + px * ((c - r * 0.5) * colStep);
        const ey = apexY + fy * (r * rowStep) + py * ((c - r * 0.5) * colStep);
        const spawned = this.spawnEnemyAt('mushroom', ex, ey, hpScale);
        if (!spawned) return;
      }
    }
  }

  getMoveAngle(): number {
    return this.lastMoveAngle;
  }

  getCatClawPreTelegraphAlpha(): number {
    if (
      this.mode !== 'playing' ||
      this.sandboxMode ||
      this.activeLevels.cat_claw <= 0 ||
      this.evolvedSkills.cat_claw
    ) {
      return 0;
    }
    const rem = this.skillTimers.cat_claw;
    if (rem <= 0 || rem > 0.22) return 0;
    return Math.max(0, Math.min(0.38, (1 - rem / 0.22) * 0.38));
  }

  getRollingKps(): number {
    let sum = 0;
    for (let i = 0; i < 5; i++) sum += this.killBuckets[i];
    return sum / Math.min(5, Math.max(1, this.timeSec));
  }

  private getExpectedKps(t: number): number {
    return 0.55 + (t / 300) * 3.0;
  }

  getFloorCount(t = this.timeSec): number {
    return Math.min(130, Math.floor(14 + t * 0.28 + this.evoCount * 14 + this.auroraCount * 22));
  }

  private countActiveExpGems(): number {
    let n = 0;
    for (const g of this.gems) {
      if (g.active && (g.tier === 'cyan' || g.tier === 'gold' || g.tier === 'pink')) n++;
    }
    return n;
  }

  private spawnOnboardingPhase1Wave(): void {
    const rx = this.viewW / 2 + 46;
    const ry = this.viewH / 2 + 46;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const e = this.spawnEnemyAt('mushroom', this.player.x + Math.cos(a) * rx, this.player.y + Math.sin(a) * ry, 1);
      if (e) {
        e.maxHp = 16;
        e.hp = 16;
        e.speed = 46;
        e.xpValue = 1;
      }
    }
  }

  private spawnOnboardingMagnet(): void {
    if (this.onboardingMagnetSpawned || this.sandboxMode || this.victoryStage !== 'none') return;
    this.onboardingMagnetSpawned = true;
    if (this.onboardingPhase < 3) this.onboardingPhase = 3;

    const side = Math.random() > 0.5 ? 1 : -1;
    const ang = this.lastMoveAngle + side * (0.28 + Math.random() * 0.22);
    const dist = 145 + Math.random() * 30;
    const maxX = Math.max(120, this.viewW * 0.4);
    const maxY = Math.max(140, this.viewH * 0.34);
    const ox = Math.max(-maxX, Math.min(maxX, Math.cos(ang) * dist));
    const oy = Math.max(-maxY, Math.min(maxY, Math.sin(ang) * dist));
    const mx = this.player.x + ox;
    const my = this.player.y + oy;

    const gem = this.spawnGem(mx, my, 0, 'magnet', true);
    if (gem) {
      const len = Math.hypot(ox, oy) || 1;
      gem.vx = (ox / len) * 26;
      gem.vy = (oy / len) * 26;
      gem.z = 8;
      gem.vz = 210;
      gem.bounces = 1;
    }
    this.spawnParticle(mx, my, 0, 0, 36, '#6ce6ff', 0.45, 'ring');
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
    const feverHaste = this.zoomiesTimeLeft > 0 ? 0.74 : 1;
    return Math.pow(0.88, this.passiveLevels.haste) * feverHaste;
  }
  getAreaMult(): number {
    return 1 + this.passiveLevels.area * 0.16;
  }
  getDamageMult(): number {
    return (1 + this.passiveLevels.multishot * 0.12) * (1 + this.bonusDamageStacks * 0.08);
  }
  getBonusCount(): number {
    return Math.floor((this.passiveLevels.multishot + 1) / 2);
  }
  getMoveSpeed(): number {
    const feverMult = this.zoomiesTimeLeft > 0 ? 1.48 : 1;
    return this.player.baseSpeed * (1 + this.passiveLevels.swift * 0.1) * feverMult;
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

    if (this.mode !== 'playing') {
      this.sound.setBgmMode(this.zoomiesTimeLeft > 0, true);
      return;
    }

    this.sound.setBgmMode(this.zoomiesTimeLeft > 0, false);
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - safeDt);
      if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - safeDt * 22);
      this.updateParticlesAndTexts(safeDt * 0.45);
      return;
    }

    // Cinematic Boss Victory Phase: 1.65s slow-mo + white flash -> pick up Royal Gold Chest -> Victory Journal!
    const simDt = this.victoryStage === 'slowmo' ? safeDt * 0.24 : safeDt;
    if (this.victoryFlash > 0) {
      this.victoryFlash = Math.max(0, this.victoryFlash - safeDt * 1.1);
    }
    if (this.victoryStage === 'slowmo') {
      this.victoryTimer -= safeDt;
      if (this.victoryTimer <= 0) {
        this.victoryStage = 'chest_pickup';
      }
    } else if (this.victoryStage === 'chest_pickup') {
      const hasChestOnGround = this.gems.some(
        (g) => g.active && (g.tier === 'chest_gold' || g.tier === 'chest_silver' || g.tier === 'chest_wood')
      );
      if (!hasChestOnGround) {
        this.victoryStage = 'finishing';
        this.victoryTimer = 0.5;
      }
    } else if (this.victoryStage === 'finishing') {
      this.victoryTimer -= safeDt;
      if (this.victoryTimer <= 0) {
        this.victoryStage = 'none';
        this.finishGame(true);
        return;
      }
    }

    if (this.victoryStage === 'none') {
      this.timeSec += simDt;
    }
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - safeDt * 28);
    if (this.screenFlash > 0) this.screenFlash = Math.max(0, this.screenFlash - safeDt * 2.6);
    if (this.hpBarHighlightTimer > 0) this.hpBarHighlightTimer = Math.max(0, this.hpBarHighlightTimer - safeDt);
    if (this.player.invulnTimer > 0) this.player.invulnTimer = Math.max(0, this.player.invulnTimer - simDt);

    this.updatePlayerMovement(simDt);
    this.updateZoomies(simDt);
    if (this.victoryStage === 'none') {
      if (!this.sandboxMode) {
        this.updateDirector(simDt);
      }
      this.updateSpawner(simDt);
    }
    this.rebuildSpatialHash();
    if (this.victoryStage === 'none') {
      this.updateSkills(simDt);
    }
    this.updateDogOrbit(simDt);
    this.updateLawnProps(simDt);
    this.updateProjectiles(simDt);
    this.updateVfx(simDt);
    this.updateEnemies(simDt);
    this.updateBossBehavior(simDt);
    this.updateEnemySpores(simDt);
    this.updateGems(simDt);
    this.updateParticlesAndTexts(simDt);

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
    if (moving) {
      this.lastMoveAngle = Math.atan2(iy, ix);
    }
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

  private updateDirector(dt: number): void {
    // Rolling 5-second kill bucket counter (zero GC)
    this.killBucketTimer += dt;
    while (this.killBucketTimer >= 1.0) {
      this.killBucketTimer -= 1.0;
      this.killBucketIdx = (this.killBucketIdx + 1) % 5;
      this.killBuckets[this.killBucketIdx] = 0;
    }

    const t = this.timeSec;

    // Phase 3 fallback: if past 22s without triggering first Zoomies and >=8 EXP gems lie on lawn, pop highlight magnet
    if (
      !this.onboardingMagnetSpawned &&
      t >= 22 &&
      this.zoomiesTimeLeft <= 0 &&
      this.countActiveExpGems() >= 8
    ) {
      this.spawnOnboardingMagnet();
    }
    if (t >= 25 && this.onboardingPhase < 4) {
      this.onboardingPhase = 4;
    }

    // Recompute DDA director state every 0.5s
    this.directorTimer += dt;
    if (this.directorTimer < 0.5) return;
    const stepDt = this.directorTimer;
    this.directorTimer = 0;

    if (t < 25) {
      this.directorState = 'balanced';
      this.overkillSustainSec = 0;
      return;
    }

    const activeCount = this.countActiveEnemies();
    const maxAllowed = Math.min(210, Math.floor(24 + t * 0.72));
    const floorCount = this.getFloorCount(t);
    const rollingKps = this.getRollingKps();
    const expected = this.getExpectedKps(t);

    if (
      this.player.hp <= 2 ||
      (t >= 45 && activeCount >= maxAllowed * 0.72 && rollingKps < expected * 0.62)
    ) {
      this.directorState = 'struggling';
    } else if (activeCount < floorCount || rollingKps > expected * 1.45) {
      this.directorState = 'overkill';
    } else {
      this.directorState = 'balanced';
    }

    // B.2.2 Overkill Swarm Rush: reward strong builds with juicy fragile formations!
    if (t >= 45 && !this.activeBoss?.active && this.victoryStage === 'none' && rollingKps > expected * 1.55) {
      this.overkillSustainSec += stepDt;
      if (this.overkillSustainSec >= 4.0 && t - this.lastSwarmRushSec >= 22) {
        this.overkillSustainSec = 0;
        this.lastSwarmRushSec = t;
        this.spawnOverkillSwarmRush();
      }
    } else {
      this.overkillSustainSec = 0;
    }
  }

  private spawnOverkillSwarmRush(): void {
    const t = this.timeSec;
    const hpScale = (1 + t / 70 + (t > 160 ? (t - 160) / 80 : 0)) * 0.78;
    const useRing = this.swarmRushAlt % 2 === 1;
    this.swarmRushAlt += 1;

    if (!useRing) {
      // Alternating wave A: Left + Right pincer of 8 + 8 fragile bunnies (16 total)
      const edgeX = this.viewW / 2 + 58;
      for (const side of [-1, 1]) {
        for (let i = 0; i < 8; i++) {
          const row = i % 4;
          const col = Math.floor(i / 4);
          this.spawnEnemyAt(
            'bunny',
            this.player.x + side * (edgeX + col * 36),
            this.player.y + (row - 1.5) * 62,
            hpScale
          );
        }
      }
      this.callbacks.onToast('割草超频狂潮！双侧脆皮兔群涌来，尽情收割！', 'bolt');
    } else {
      // Alternating wave B: 18 fragile mushrooms encirclement ring
      const rx = this.viewW / 2 + 56;
      const ry = this.viewH / 2 + 56;
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        this.spawnEnemyAt(
          'mushroom',
          this.player.x + Math.cos(a) * rx,
          this.player.y + Math.sin(a) * ry,
          hpScale
        );
      }
      this.callbacks.onToast('割草超频狂潮！脆皮蘑菇大圈来袭，疯狂割草！', 'kills');
    }
  }

  private updateSpawner(dt: number): void {
    const t = this.timeSec;

    // Phase 0 Golden 30s: pause regular spawner until Lv.2 selection (Phase 1) or t >= 6s anti-softlock
    if (!this.sandboxMode && this.onboardingPhase === 0 && t < 6) {
      return;
    }

    // Curated 5-minute signature wave events (all spawn cleanly outside the live camera viewport!)
    if (t >= 35 && !this.waveEventsDone.has('wave_bunny_35')) {
      this.waveEventsDone.add('wave_bunny_35');
      const hpScale = (1 + t / 70) * 0.85;
      const side = Math.random() > 0.5 ? 1 : -1;
      const edgeX = this.viewW / 2 + 58;
      for (let i = 0; i < 10; i++) {
        const row = i % 5;
        const col = Math.floor(i / 5);
        this.spawnEnemyAt(
          'bunny',
          this.player.x + side * (edgeX + col * 36),
          this.player.y + (row - 2) * 54,
          hpScale
        );
      }
      this.callbacks.onToast('毛球兔小队整齐冲锋！用新伙伴技能迎击！', 'bolt');
    }

    if (t >= 60 && !this.waveEventsDone.has('ring_60')) {
      this.waveEventsDone.add('ring_60');
      const hpScale = 1 + t / 70;
      const rx = this.viewW / 2 + 56;
      const ry = this.viewH / 2 + 56;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        this.spawnEnemyAt('mushroom', this.player.x + Math.cos(a) * rx, this.player.y + Math.sin(a) * ry, hpScale);
      }
      this.callbacks.onToast('蘑菇合围圈来袭！撕开缺口或用疯跑撞飞它们！', 'kills');
    }

    if (t >= 150 && !this.waveEventsDone.has('bunny_150')) {
      this.waveEventsDone.add('bunny_150');
      const hpScale = 1 + t / 70;
      const side = Math.random() > 0.5 ? 1 : -1;
      const edgeX = this.viewW / 2 + 64;
      for (let i = 0; i < 16; i++) {
        const row = i % 4;
        const col = Math.floor(i / 4);
        this.spawnEnemyAt(
          'bunny',
          this.player.x + side * (edgeX + col * 38),
          this.player.y + (row - 1.5) * 68,
          hpScale
        );
      }
      this.callbacks.onToast('毛球兔极速冲锋潮！注意走位躲避突袭！', 'bolt');
    }

    const eliteTimes = [60, 130, 200];
    for (const et of eliteTimes) {
      if (t >= et && !this.eliteSpawnedAt.has(et)) {
        this.eliteSpawnedAt.add(et);
        const pt = this.pickOffscreenSpawnPoint(72);
        const scale = 1 + t / 120;
        this.spawnEnemyAt('chonk_mushroom', pt.x, pt.y, scale);
        this.callbacks.onToast('皇冠精英菇出没！击败必掉【魔法宝箱】与大量宝石', 'crown');
      }
    }

    if (t >= GAME_DURATION_SEC - 40 && !this.bossSpawned) {
      this.bossSpawned = true;
      this.bossAddTimer = 6.0;
      // Spawn Boss strictly outside top edge of camera so it marches dramatically onto the lawn!
      const bossX = this.player.x + (Math.random() - 0.5) * (this.viewW * 0.36);
      const bossY = this.player.y - this.viewH / 2 - 88;
      const boss = this.spawnEnemyAt('boss_shroom', bossX, bossY, 1);
      this.activeBoss = boss;
      this.screenShake = 9;
      this.callbacks.onToast('最终 Boss「巨型暴躁菇王」驾到！击败它守护草坪', 'crown');
      this.emitHud();
    }

    const activeCount = this.countActiveEnemies();
    const hpScale = 1 + t / 70 + (t > 160 ? (t - 160) / 80 : 0);

    // B.2.3 Boss fight anti-lull side reinforcements (3 + 3 fragile mushrooms every 6s when evo >= 1 & mobs < 12)
    if (!this.sandboxMode && this.activeBoss?.active && this.evoCount >= 1 && activeCount < 12) {
      this.bossAddTimer -= dt;
      if (this.bossAddTimer <= 0) {
        this.bossAddTimer = 6.0;
        const edgeX = this.viewW / 2 + 58;
        for (const side of [-1, 1]) {
          for (let i = 0; i < 3; i++) {
            this.spawnEnemyAt(
              'mushroom',
              this.player.x + side * (edgeX + i * 16),
              this.player.y + (i - 1) * 56,
              hpScale * 0.75
            );
          }
        }
      }
    }

    const baseMaxAllowed = Math.min(210, Math.floor(24 + t * 0.72));
    const baseInterval = Math.max(0.14, 0.85 - t * 0.0024);
    const baseBurst = t > 180 ? 3 : t > 75 ? 2 : 1;
    const floorCount = this.getFloorCount(t);

    let effectiveInterval = baseInterval;
    let effectiveBurst = baseBurst;
    let effectiveMaxAllowed = baseMaxAllowed;
    let hpMult = 1.0;
    let bunnyChance = t > 22 ? Math.min(0.52, 0.22 + t / 420) : 0;

    if (!this.sandboxMode && this.directorState === 'struggling') {
      effectiveInterval = baseInterval * 1.28;
      effectiveMaxAllowed = Math.floor(baseMaxAllowed * 0.85);
      bunnyChance *= 0.65;
    } else if (!this.sandboxMode && t >= 25 && activeCount < floorCount) {
      effectiveInterval = Math.max(0.085, baseInterval * 0.42);
      effectiveBurst = baseBurst + (activeCount < floorCount * 0.55 ? 3 : 1);
      effectiveMaxAllowed = Math.max(baseMaxAllowed, floorCount);
      hpMult = 0.85;
    }

    if (this.spawnTimer > effectiveInterval) {
      this.spawnTimer = effectiveInterval;
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && activeCount < effectiveMaxAllowed) {
      this.spawnTimer = effectiveInterval;

      for (let i = 0; i < effectiveBurst; i++) {
        const pt = this.pickOffscreenSpawnPoint(64);
        const kind: EnemyKind = bunnyChance > 0 && Math.random() < bunnyChance ? 'bunny' : 'mushroom';
        this.spawnEnemyAt(kind, pt.x, pt.y, hpScale * hpMult);
      }
    }
  }

  /** Picks a random spawn position strictly outside the live camera viewport rectangle (+margin)! */
  pickOffscreenSpawnPoint(margin = 64): { x: number; y: number } {
    const halfW = this.viewW / 2;
    const halfH = this.viewH / 2;
    const jitter = Math.random() * 44;
    const topSpan = this.viewW + margin * 2;
    const sideSpan = this.viewH + margin * 2;
    const totalPerim = (topSpan + sideSpan) * 2;
    let pick = Math.random() * totalPerim;

    // 0: Top edge
    if (pick < topSpan) {
      return {
        x: this.player.x - halfW - margin + pick,
        y: this.player.y - halfH - margin - jitter
      };
    }
    pick -= topSpan;
    // 1: Bottom edge
    if (pick < topSpan) {
      return {
        x: this.player.x - halfW - margin + pick,
        y: this.player.y + halfH + margin + jitter
      };
    }
    pick -= topSpan;
    // 2: Left edge
    if (pick < sideSpan) {
      return {
        x: this.player.x - halfW - margin - jitter,
        y: this.player.y - halfH - margin + pick
      };
    }
    pick -= sideSpan;
    // 3: Right edge
    return {
      x: this.player.x + halfW + margin + jitter,
      y: this.player.y - halfH - margin + pick
    };
  }

  private countActiveEnemies(): number {
    let n = 0;
    for (const e of this.enemies) {
      if (e.active && e.hp > 0) n++;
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
    slot.panicTimer = 0;
    slot.bowlingTimer = 0;
    slot.bowlingSpin = 0;
    slot.bowlingAngle = 0;
    slot.bowlingDepth = 0;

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
      if (e.active && e.hp > 0) this.hash.insert(e);
    }
  }

  private updateSkills(dt: number): void {
    const cdMult = this.getCooldownMult();

    if (this.activeLevels.cat_claw > 0) {
      this.skillTimers.cat_claw -= dt;
      // Phase 0 polish: hold the very first opening slash ready until a welcome mushroom enters strike range
      // so players walking right at any reaction time cleanly slice the welcome pack instead of whiffing on empty grass!
      if (
        !this.sandboxMode &&
        this.onboardingPhase === 0 &&
        this.kills === 0 &&
        this.timeSec < 4.5 &&
        this.skillTimers.cat_claw <= 0.08
      ) {
        const hasCloseTarget = this.hash
          .query(this.player.x, this.player.y, 122)
          .some((e) => e.active && e.hp > 0 && Math.hypot(e.x - this.player.x, e.y - this.player.y) <= 122);
        if (!hasCloseTarget) {
          this.skillTimers.cat_claw = 0.08;
        }
      }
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
    // Forward directional high-crit reaper: slashes along hero's movement/facing direction!
    // Leaves the back exposed until Lv.4 backhand, rewarding active kiting & positioning.
    const baseAngle = this.lastMoveAngle;
    const isAurora = this.auroraFusions.star_rainbow_claw;

    const area = this.getAreaMult();
    const dmg = Math.round((20 + lv * 7) * (evo ? 1.55 : 1) * (isAurora ? 1.38 : 1) * this.getDamageMult());
    const radius = (isAurora ? 138 : evo ? 120 : 80 + lv * 7) * area;

    const angles = evo
      ? [baseAngle, baseAngle + Math.PI * 0.66, baseAngle - Math.PI * 0.66]
      : lv >= 4 || this.getBonusCount() > 0
        ? [baseAngle, baseAngle + Math.PI]
        : [baseAngle];

    this.sound.playClaw();

    const auroraColors = ['#ff74c6', '#ffe45e', '#56e6ff', '#b284ff'];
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
        vfx.maxLife = isAurora ? 0.48 : evo ? 0.42 : 0.34;
        vfx.life = vfx.maxLife;
        vfx.isEvo = evo;
        vfx.clawCount = isAurora ? 5 : evo ? 4 : 3;
      }

      const hitRadius = radius * 0.76;
      this.damageLawnPropsInRadius(cx, cy, hitRadius);
      const nearby = this.hash.query(cx, cy, hitRadius + 40);
      for (const e of nearby) {
        if (!e.active) continue;
        const d = Math.hypot(e.x - cx, e.y - cy);
        if (d <= hitRadius + e.radius) {
          const isCrit = Math.random() < this.getCritChance() + (isAurora ? 0.24 : 0.14);
          const finalDmg = isCrit ? Math.round(dmg * 1.75) : dmg;
          if (this.zoomiesTimeLeft > 0 && !this.sandboxMode && !e.isElite && !e.isBoss && e.bowlingTimer <= 0) {
            const bdx = e.x - this.player.x;
            const bdy = e.y - this.player.y;
            const bd = Math.hypot(bdx, bdy) || 1;
            this.triggerZoomiesBowlingHit(e, bdx / bd, bdy / bd, finalDmg, isCrit, 'cat_claw');
          } else {
            this.damageEnemy(e, finalDmg, isCrit, Math.cos(ang) * 110, Math.sin(ang) * 110, 'cat_claw');
          }
        }
      }

      for (let s = 0; s < (isAurora ? 10 : evo ? 8 : 5); s++) {
        const sa = ang + (Math.random() - 0.5) * 1.1;
        const sd = radius * (0.25 + Math.random() * 0.65);
        this.spawnParticle(
          this.player.x + Math.cos(sa) * sd,
          this.player.y + Math.sin(sa) * sd,
          Math.cos(sa) * 45,
          Math.sin(sa) * 45,
          5 + Math.random() * 4,
          isAurora ? auroraColors[s % auroraColors.length] : s % 2 === 0 ? '#ff9ad0' : '#fff5a5',
          0.44,
          'star'
        );
      }
    }

    if (isAurora) {
      // Mythic Aurora Fusion 「星虹风暴爪」: unleash a 6-way boomerang aurora yarn-star nova!
      for (let i = 0; i < 6; i++) {
        const a = baseAngle + (i / 6) * Math.PI * 2;
        this.spawnProjectile({
          kind: 'yarn_ball',
          sourceSkill: 'cat_claw',
          x: this.player.x,
          y: this.player.y,
          vx: Math.cos(a) * 370,
          vy: Math.sin(a) * 370,
          radius: 17,
          damage: Math.round(dmg * 0.92),
          pierce: 6,
          maxLife: 1.7,
          spin: 13,
          splitCount: 0,
          returnToPlayer: true,
          evolved: true
        });
      }
    } else if (evo) {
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
    const isAurora = this.auroraFusions.honey_meteor_rain;
    const count = (evo ? 2 : lv >= 4 ? 2 : 1) + (this.getBonusCount() > 0 ? 1 : 0);
    const area = this.getAreaMult();
    const radius = (isAurora ? 136 : evo ? 122 : 80 + lv * 10) * area;
    const dmg = Math.round((32 + lv * 11) * (evo ? 1.55 : 1) * (isAurora ? 1.35 : 1) * this.getDamageMult());

    this.sound.playBearSlam();
    this.screenShake = Math.max(this.screenShake, isAurora ? 8 : evo ? 6.5 : 4.2);

    // Smart cluster-seeking AI: score visible enemies by nearby pack density + Elite/Boss priority
    // so Bear Paw ALWAYS smashes the juiciest mob pack instead of whiffing on a lone corner mushroom!
    const visible: Enemy[] = [];
    for (const e of this.enemies) {
      if (!e.active || e.hp <= 0) continue;
      if (Math.abs(e.x - this.player.x) < 230 && Math.abs(e.y - this.player.y) < 340) {
        visible.push(e);
      }
    }
    const scoredTargets = visible.map((e) => {
      const pack = this.hash.query(e.x, e.y, radius * 0.92);
      let score = 0;
      for (const n of pack) {
        if (!n.active) continue;
        score += n.isBoss ? 5 : n.isElite ? 3 : 1;
      }
      // Bonus for rescuing player from close threats
      const dHero = Math.hypot(e.x - this.player.x, e.y - this.player.y);
      if (dHero < 140) score += 2.2;
      return { e, score };
    });
    scoredTargets.sort((a, b) => b.score - a.score);

    const pickedCoords: Array<[number, number]> = [];
    for (let i = 0; i < count; i++) {
      let tx = this.player.x + (Math.random() - 0.5) * 200;
      let ty = this.player.y + (Math.random() - 0.5) * 220;
      if (scoredTargets.length > 0) {
        const chosen =
          scoredTargets.find((cand) =>
            pickedCoords.every(([px, py]) => Math.hypot(cand.e.x - px, cand.e.y - py) > radius * 0.72)
          ) ?? scoredTargets[i % scoredTargets.length];
        tx = chosen.e.x;
        ty = chosen.e.y;
        pickedCoords.push([tx, ty]);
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
        stamp.honeyPoolLife = isAurora ? 4.0 : evo ? 3.2 : 0;
        stamp.honeyTick = 0.25;
        stamp.damagePerTick = Math.round(dmg * (isAurora ? 0.44 : 0.36));
      }

      this.damageLawnPropsInRadius(tx, ty, radius);
      const nearby = this.hash.query(tx, ty, radius + 40);
      for (const e of nearby) {
        if (!e.active) continue;
        const dx = e.x - tx;
        const dy = e.y - ty;
        const d = Math.hypot(dx, dy);
        if (d <= radius + e.radius) {
          const push = d > 1 ? 220 / d : 0;
          e.slowTimer = Math.max(e.slowTimer, evo ? 3.2 : 2.1 + lv * 0.15);
          const isCrit = Math.random() < this.getCritChance() * 0.8;
          this.damageEnemy(e, isCrit ? Math.round(dmg * 1.5) : dmg, isCrit, dx * push, dy * push, 'bear_paw');
        }
      }

      // Mythic Aurora Fusion 「蜜焰流星雨」: every Bear slam erupts 4 blazing aurora meteor carrots!
      if (isAurora) {
        const baseRot = Math.random() * Math.PI * 0.5;
        for (let m = 0; m < 4; m++) {
          const ma = baseRot + (m / 4) * Math.PI * 2;
          this.spawnProjectile({
            kind: 'carrot',
            sourceSkill: 'carrot_split',
            x: tx + Math.cos(ma) * 14,
            y: ty + Math.sin(ma) * 14,
            vx: Math.cos(ma) * 440,
            vy: Math.sin(ma) * 440,
            radius: 15,
            damage: Math.round(dmg * 0.72),
            pierce: 3,
            maxLife: 1.5,
            spin: 0,
            splitCount: 4,
            evolved: true
          });
        }
      }

      // Golden honey burst droplets & sparkles
      const auroraColors = ['#ff78c4', '#ffe14d', '#54e0ff', '#ff9933'];
      for (let s = 0; s < (isAurora ? 16 : 12); s++) {
        const a = (s / (isAurora ? 16 : 12)) * Math.PI * 2 + Math.random() * 0.3;
        const spd = 72 + Math.random() * 88;
        this.spawnParticle(
          tx + Math.cos(a) * radius * 0.3,
          ty + Math.sin(a) * radius * 0.28,
          Math.cos(a) * spd,
          Math.sin(a) * spd - 24,
          s % 3 === 0 ? 7.5 : 5.5 + Math.random() * 3,
          isAurora ? auroraColors[s % auroraColors.length] : s % 3 === 0 ? '#ffbb29' : s % 2 === 0 ? '#ffd84d' : '#fff7be',
          0.56,
          s % 3 === 0 ? 'circle' : 'star'
        );
      }
    }
  }

  private castCarrotSplit(lv: number, evo: boolean): void {
    const isAurora = this.auroraFusions.honey_meteor_rain;
    // Long-range Boss & Elite sniper! Prioritizes Boss/Elite within 520px, else nearest threat.
    let target: Enemy | null = null;
    let bestScore = -Infinity;
    for (const e of this.enemies) {
      if (!e.active || e.hp <= 0) continue;
      const d = Math.hypot(e.x - this.player.x, e.y - this.player.y);
      if (d > 520) continue;
      const priority = (e.isBoss ? 1200 : e.isElite ? 600 : 0) - d;
      if (priority > bestScore) {
        bestScore = priority;
        target = e;
      }
    }
    const baseAngle = target
      ? Math.atan2(target.y - this.player.y, target.x - this.player.x)
      : this.lastMoveAngle;

    const count = (isAurora ? 7 : evo ? 5 : lv >= 4 ? 4 : lv >= 2 ? 3 : 2) + this.getBonusCount();
    const dmg = Math.round((22 + lv * 7) * (evo ? 1.45 : 1) * (isAurora ? 1.3 : 1) * this.getDamageMult());
    const spread = isAurora ? 0.14 : 0.16;
    const speed = isAurora ? 520 : evo ? 460 : lv >= 3 ? 410 : 375;
    const pierce = isAurora ? 4 : evo ? 3 : lv >= 3 ? 3 : 2;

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
        radius: isAurora ? 15 : 13,
        damage: dmg,
        pierce,
        maxLife: 1.75,
        spin: 0,
        splitCount: isAurora ? 5 : evo ? 4 : 2,
        evolved: evo || isAurora
      });
    }
  }

  private castDogBones(lv: number, evo: boolean): void {
    const count = (evo ? 4 : lv >= 3 ? 3 : 2) + this.getBonusCount();
    const dmg = Math.round((15 + lv * 5) * (evo ? 1.5 : 1) * this.getDamageMult());
    const dogX = this.player.x + Math.cos(this.dogOrbit.angle) * this.dogOrbit.radius;
    const dogY = this.player.y + Math.sin(this.dogOrbit.angle) * this.dogOrbit.radius;

    for (let i = 0; i < count; i++) {
      const a = this.dogOrbit.angle + (i / count) * Math.PI * 2;
      const speed = evo ? 330 : 275;
      this.spawnProjectile({
        kind: 'bone',
        sourceSkill: 'dog_swirl',
        x: dogX,
        y: dogY,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        radius: evo ? 17 : 13,
        damage: dmg,
        pierce: evo || lv >= 3 ? 5 : 2,
        maxLife: evo ? 1.85 : 1.4,
        spin: 12,
        splitCount: 0,
        returnToPlayer: evo || lv >= 3
      });
    }
  }

  private updateZoomies(dt: number): void {
    const targetScale = this.zoomiesTimeLeft > 0 ? 1.55 : 1.0;
    this.heroScale += (targetScale - this.heroScale) * Math.min(1, dt * 8.5);
    if (this.zoomiesComboPopTimer > 0) {
      this.zoomiesComboPopTimer = Math.max(0, this.zoomiesComboPopTimer - dt);
    }

    for (const [eid, cd] of this.ramHitCooldowns) {
      if (cd - dt <= 0) this.ramHitCooldowns.delete(eid);
      else this.ramHitCooldowns.set(eid, cd - dt);
    }

    if (this.zoomiesTimeLeft <= 0) return;

    // A.4: Final 0.28s Safety Brake Shockwave (prevents contact hit the instant Giant Cat shrinks back!)
    if (this.zoomiesTimeLeft <= 0.28 && !this.zoomiesBrakeDone && !this.sandboxMode) {
      this.zoomiesBrakeDone = true;
      this.sound.playZoomiesBrake();
      this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.45);
      this.spawnParticle(this.player.x, this.player.y, 0, 0, 130, '#ffe14d', 0.36, 'ring');
      this.spawnParticle(this.player.x, this.player.y, 0, 0, 92, '#ff7db5', 0.3, 'ring');
      const brakeColors = ['#ff7db5', '#ffe14d', '#54e0ff', '#a884ff', '#7bf58e', '#ffffff'];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + Math.random() * 0.2;
        const spd = 175 + Math.random() * 95;
        this.spawnParticle(
          this.player.x + Math.cos(a) * 18,
          this.player.y + Math.sin(a) * 18,
          Math.cos(a) * spd,
          Math.sin(a) * spd,
          i % 2 === 0 ? 11 : 7,
          brakeColors[i % brakeColors.length],
          0.46,
          i % 2 === 0 ? 'puff' : 'star'
        );
      }
      for (const e of this.enemies) {
        if (!e.active || e.hp <= 0 || e.isBoss) continue;
        const dx = e.x - this.player.x;
        const dy = e.y - this.player.y;
        const d = Math.hypot(dx, dy);
        if (d <= 180) {
          const nx = d > 0.5 ? dx / d : Math.cos(e.id);
          const ny = d > 0.5 ? dy / d : Math.sin(e.id);
          const mult = e.isElite ? 0.25 : 1;
          e.knockVx += nx * 340 * mult;
          e.knockVy += ny * 340 * mult;
        }
      }
    }

    this.zoomiesTimeLeft = Math.max(0, this.zoomiesTimeLeft - dt);

    // Phase 3 Golden 30s: the moment first Zoomies finishes, pop the highlight Magnet in front of the player!
    if (this.zoomiesTimeLeft === 0 && !this.sandboxMode) {
      if (!this.onboardingMagnetSpawned && this.victoryStage === 'none') {
        this.spawnOnboardingMagnet();
      }
      return;
    }

    // Rainbow stardust trail while zooming! (No auto-clear screen blasts — earn kills by active bowling-ram & faster skills!)
    if (Math.random() < 0.72) {
      const colors = ['#ff7db5', '#ffe14d', '#54e0ff', '#a884ff'];
      this.spawnParticle(
        this.player.x + (Math.random() - 0.5) * 34,
        this.player.y + 12 + (Math.random() - 0.5) * 18,
        -this.player.vx * 0.25 + (Math.random() - 0.5) * 40,
        -this.player.vy * 0.25 + (Math.random() - 0.5) * 40,
        6 + Math.random() * 4,
        colors[Math.floor(Math.random() * colors.length)],
        0.48,
        'star'
      );
    }
  }

  private updateDogOrbit(dt: number): void {
    const lv = this.activeLevels.dog_swirl;
    if (lv <= 0) {
      this.dogOrbit.count = 0;
      return;
    }
    const evo = this.evolvedSkills.dog_swirl;
    const isAurora = this.auroraFusions.star_rainbow_claw;
    this.dogOrbit.evolved = evo || isAurora;
    // 360-degree Iron-Wall Knockback Shield: 3 -> 4 -> 5 evolved -> 6 Mythic Aurora Blades!
    this.dogOrbit.count = isAurora ? 6 : evo ? 5 : lv >= 4 ? 4 : 3;
    this.dogOrbit.radius = (isAurora ? 114 : evo ? 104 : 78 + lv * 5) * this.getAreaMult();
    const angSpeed = isAurora ? 6.2 : evo ? 5.1 : 3.4 + lv * 0.32;
    this.dogOrbit.angle += angSpeed * dt;

    for (const [eid, cd] of this.dogOrbit.hitCooldowns) {
      if (cd - dt <= 0) this.dogOrbit.hitCooldowns.delete(eid);
      else this.dogOrbit.hitCooldowns.set(eid, cd - dt);
    }

    const dmg = Math.round((14 + lv * 5) * (evo ? 1.55 : 1) * (isAurora ? 1.42 : 1) * this.getDamageMult());
    for (let i = 0; i < this.dogOrbit.count; i++) {
      const a = this.dogOrbit.angle + (i * Math.PI * 2) / this.dogOrbit.count;
      const px = this.player.x + Math.cos(a) * this.dogOrbit.radius;
      const py = this.player.y + Math.sin(a) * this.dogOrbit.radius;

      if (Math.random() < (isAurora ? 0.55 : 0.35)) {
        const colors = isAurora
          ? ['#ff66c4', '#ffe14d', '#54e8ff', '#a87dff', '#7dffb2']
          : evo
            ? ['#ff78b4', '#ffd84d', '#54e0ff', '#9c7bff']
            : ['#7ceeff', '#ffffff'];
        this.spawnParticle(
          px + (Math.random() - 0.5) * 10,
          py + (Math.random() - 0.5) * 10,
          -Math.sin(a) * 26,
          Math.cos(a) * 26,
          (isAurora ? 5.2 : 4) + Math.random() * 2.5,
          colors[Math.floor(Math.random() * colors.length)],
          0.36,
          'star'
        );
      }

      const nearby = this.hash.query(px, py, 48);
      for (const e of nearby) {
        if (!e.active) continue;
        if (this.dogOrbit.hitCooldowns.has(e.id)) continue;
        const dx = e.x - this.player.x;
        const dy = e.y - this.player.y;
        const dBone = Math.hypot(e.x - px, e.y - py);
        if (dBone <= 26 + e.radius) {
          this.dogOrbit.hitCooldowns.set(e.id, isAurora ? 0.18 : 0.24);
          const dHero = Math.hypot(dx, dy) || 1;
          // Massive radial outward knockback so Spinning Bone is the ultimate anti-swarm safety shield!
          const kbImpulse = isAurora ? 420 : evo ? 380 : 300;
          if (this.zoomiesTimeLeft > 0 && !this.sandboxMode && !e.isElite && !e.isBoss && e.bowlingTimer <= 0) {
            this.triggerZoomiesBowlingHit(
              e,
              dx / dHero,
              dy / dHero,
              dmg,
              isAurora && Math.random() < 0.35,
              'dog_swirl'
            );
          } else {
            this.damageEnemy(
              e,
              dmg,
              isAurora && Math.random() < 0.35,
              (dx / dHero) * kbImpulse,
              (dy / dHero) * kbImpulse,
              'dog_swirl'
            );
          }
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
    evolved?: boolean;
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
    p.evolved = opts.evolved;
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

      if (p.kind === 'carrot' && Math.random() < (p.evolved ? 0.85 : 0.46)) {
        this.spawnParticle(
          p.x - Math.cos(p.angle) * 16,
          p.y - Math.sin(p.angle) * 16,
          (Math.random() - 0.5) * 28,
          (Math.random() - 0.5) * 28,
          p.evolved ? 5.2 : 3.8,
          p.evolved
            ? Math.random() > 0.45
              ? '#ffe14d'
              : Math.random() > 0.5
                ? '#7bf58e'
                : '#ff7b2e'
            : Math.random() > 0.5
              ? '#ffbe44'
              : '#ff7b2e',
          p.evolved ? 0.34 : 0.24,
          p.evolved ? 'star' : 'circle'
        );
      }

      this.damageLawnPropsInRadius(p.x, p.y, p.radius + 6);
      const nearby = this.hash.query(p.x, p.y, p.radius + 36);
      for (const e of nearby) {
        if (!e.active || p.hitIds.has(e.id)) continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d <= p.radius + e.radius) {
          p.hitIds.add(e.id);
          const finalDmg = p.crit ? Math.round(p.damage * 1.55) : p.damage;
          // Distinct weapon identities: Bones push heavily (210), Carrots have ZERO knockback (pure sniper DPS!)
          const kb = p.kind === 'bone' ? 210 : p.kind === 'carrot' || p.kind === 'mini_carrot' ? 0 : 65;
          const vlen = Math.hypot(p.vx, p.vy) || 1;
          this.damageEnemy(e, finalDmg, p.crit, (p.vx / vlen) * kb, (p.vy / vlen) * kb, p.sourceSkill);

          if (p.kind === 'carrot' && p.splitCount > 0) {
            const baseA = Math.atan2(p.vy, p.vx);
            const splits = p.splitCount;
            // Crisp citrus-gold petal starburst ring on carrot split!
            this.spawnParticle(p.x, p.y, 0, 0, p.evolved ? 34 : 24, p.evolved ? '#ffe052' : '#ff9f43', 0.3, 'ring');
            for (let k = 0; k < (p.evolved ? 8 : 5); k++) {
              const ka = (k / (p.evolved ? 8 : 5)) * Math.PI * 2 + Math.random() * 0.4;
              const kspd = 65 + Math.random() * 65;
              this.spawnParticle(
                p.x,
                p.y,
                Math.cos(ka) * kspd,
                Math.sin(ka) * kspd,
                p.evolved ? 6.2 : 4.8,
                k % 3 === 0 ? '#74e87e' : k % 2 === 0 ? '#ffe14d' : '#ff8438',
                0.38,
                'star'
              );
            }
            // Smart chain-split: seek nearby enemies first, fall back to fan angles!
            const splitTargets = this.hash
              .query(p.x, p.y, 195)
              .filter((cand) => cand.active && cand.id !== e.id)
              .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
            for (let s = 0; s < splits; s++) {
              const spread = splits === 2 ? (s === 0 ? -0.58 : 0.58) : (s - (splits - 1) / 2) * 0.54;
              const smartTarget = splitTargets[s];
              const sa = smartTarget ? Math.atan2(smartTarget.y - p.y, smartTarget.x - p.x) : baseA + spread;
              this.spawnProjectile({
                kind: 'mini_carrot',
                sourceSkill: 'carrot_split',
                x: p.x,
                y: p.y,
                vx: Math.cos(sa) * (p.evolved ? 380 : 340),
                vy: Math.sin(sa) * (p.evolved ? 380 : 340),
                radius: p.evolved ? 10 : 9,
                damage: Math.max(10, Math.round(p.damage * 0.72)),
                pierce: p.evolved ? 2 : 1,
                maxLife: p.evolved ? 0.72 : 0.6,
                spin: 0,
                splitCount: 0,
                evolved: p.evolved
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
      if (!e.active || e.hp <= 0 || exclude.has(e.id)) continue;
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

  private updateBossBehavior(dt: number): void {
    const boss = this.activeBoss;
    if (!boss || !boss.active) {
      this.bossTelegraph.active = false;
      return;
    }

    if (this.bossTelegraph.active) {
      // Boss pauses to charge leap-slam warning circle!
      boss.vx = 0;
      boss.vy = 0;
      this.bossTelegraph.x = boss.x;
      this.bossTelegraph.y = boss.y;
      this.bossTelegraph.timer += dt;

      if (this.bossTelegraph.timer >= this.bossTelegraph.duration) {
        this.bossTelegraph.active = false;
        this.sound.playBearSlam();
        this.screenShake = Math.max(this.screenShake, 8);
        boss.squash = 1.0;

        // Slam AoE check against player (Boss red-circle slams STILL punish careless positioning even during Zoomies!)
        const dPlayer = Math.hypot(this.player.x - boss.x, this.player.y - boss.y);
        if (dPlayer <= this.bossTelegraph.radius && this.player.invulnTimer <= 0) {
          this.hurtPlayer(2);
        }

        // Unleash a dodgeable ring of 10 glowing purple spore orbs!
        const orbCount = 10;
        const baseA = Math.atan2(this.player.y - boss.y, this.player.x - boss.x);
        for (let i = 0; i < orbCount; i++) {
          const a = baseA + (i / orbCount) * Math.PI * 2;
          const sp = this.enemySpores.find((s) => !s.active);
          if (!sp) break;
          sp.active = true;
          sp.x = boss.x + Math.cos(a) * 28;
          sp.y = boss.y + Math.sin(a) * 28;
          sp.vx = Math.cos(a) * 145;
          sp.vy = Math.sin(a) * 145;
          sp.radius = 10;
          sp.life = 4.2;
          sp.damage = 1;
        }
      }
      return;
    }

    this.bossSkillCd -= dt;
    if (this.bossSkillCd <= 0) {
      this.bossSkillCd = 4.6;
      this.bossTelegraph.active = true;
      this.bossTelegraph.x = boss.x;
      this.bossTelegraph.y = boss.y;
      this.bossTelegraph.radius = 122;
      this.bossTelegraph.timer = 0;
      this.bossTelegraph.duration = 1.15;
    }
  }

  private updateEnemySpores(dt: number): void {
    for (const sp of this.enemySpores) {
      if (!sp.active) continue;
      sp.life -= dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      if (sp.life <= 0) {
        sp.active = false;
        continue;
      }

      const d = Math.hypot(sp.x - this.player.x, sp.y - this.player.y);
      if (d <= sp.radius + this.player.radius - 3) {
        sp.active = false;
        if (this.player.invulnTimer <= 0) {
          this.hurtPlayer(sp.damage);
        }
      }
    }
  }

  private hurtPlayer(amount: number): void {
    if (this.victoryStage !== 'none' || amount <= 0) return;
    const prevHp = this.player.hp;
    this.player.hp = Math.max(0, this.player.hp - amount);
    this.player.invulnTimer = 0.85;
    this.hpBarHighlightTimer = 2.4;
    this.screenShake = 8;
    this.screenFlash = 0.7;
    this.sound.playPlayerHurt();
    this.spawnFloatingText(this.player.x, this.player.y - 26, `-${amount}`, '#ff4d6d', '#4b2d1b', true);
    if (this.player.hp < prevHp && this.player.hp > 0 && !this.sandboxMode) {
      this.addZoomiesCharge(12);
    }
    this.emitHud();

    if (this.player.hp <= 0) {
      this.finishGame(false);
    }
  }

  private updateEnemies(dt: number): void {
    const ramDmg = Math.round((28 + this.player.level * 5) * this.getDamageMult());

    for (const e of this.enemies) {
      if (!e.active) continue;

      e.animPhase += dt * (e.kind === 'bunny' ? 11 : 7.5);
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.squash > 0) e.squash = Math.max(0, e.squash - dt * 5.2);
      if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
      if (e.panicTimer > 0) e.panicTimer = Math.max(0, e.panicTimer - dt);

      const dx = this.player.x - e.x;
      const dy = this.player.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;

      // A.2.3: Bowling tumble flight + low damping + 2-layer Domino Strike chain collisions
      if (e.bowlingTimer > 0) {
        e.bowlingTimer = Math.max(0, e.bowlingTimer - dt);
        e.bowlingAngle += e.bowlingSpin * dt;

        const damp = Math.pow(0.14, dt);
        e.vx = e.knockVx;
        e.vy = e.knockVy;
        e.knockVx *= damp;
        e.knockVy *= damp;
        e.x += e.vx * dt;
        e.y += e.vy * dt;

        if (Math.random() < 0.35) {
          this.spawnParticle(
            e.x + (Math.random() - 0.5) * 14,
            e.y + (Math.random() - 0.5) * 14,
            -e.vx * 0.14 + (Math.random() - 0.5) * 40,
            -e.vy * 0.14 + (Math.random() - 0.5) * 40,
            5 + Math.random() * 2.5,
            Math.random() > 0.5 ? '#ffe14d' : '#ff8ec8',
            0.36,
            'star'
          );
        }

        const knockSpeed = Math.hypot(e.knockVx, e.knockVy);
        if (e.bowlingDepth === 1 && knockSpeed > 130) {
          const dominoHits = this.hash.query(e.x, e.y, e.radius + 32);
          const invSpd = 1 / knockSpeed;
          const perpX = -e.knockVy * invSpd;
          const perpY = e.knockVx * invSpd;
          const dominoDmg = Math.round(ramDmg * 0.65);

          for (const other of dominoHits) {
            if (
              other === e ||
              !other.active ||
              other.hp <= 0 ||
              other.isBoss ||
              other.isElite ||
              other.bowlingTimer > 0
            ) {
              continue;
            }
            if (Math.hypot(other.x - e.x, other.y - e.y) <= e.radius + other.radius + 6) {
              const jitter = (Math.random() - 0.5) * 140;
              other.bowlingTimer = 0.4;
              other.bowlingDepth = 2; // Strictly capped at depth 2 — zero infinite recursion!
              other.bowlingSpin = -e.bowlingSpin * 0.9;
              other.panicTimer = 0;
              other.knockVx = e.knockVx * 0.76 + perpX * jitter;
              other.knockVy = e.knockVy * 0.76 + perpY * jitter;

              this.zoomiesCombo += 1;
              this.zoomiesComboPopTimer = 0.18;
              this.sound.playBowlingStrike(this.zoomiesCombo);

              const mx = (e.x + other.x) * 0.5;
              const my = (e.y + other.y) * 0.5;
              for (let s = 0; s < 4; s++) {
                const sa = (s / 4) * Math.PI * 2 + Math.random() * 0.5;
                const sSpd = 65 + Math.random() * 60;
                this.spawnParticle(mx, my, Math.cos(sa) * sSpd, Math.sin(sa) * sSpd, 5.5, '#ffe14d', 0.36, 'star');
              }

              this.damageEnemy(other, dominoDmg, false, 0, 0, 'cat_claw', true);
              if (other.hp <= 0) {
                other.bowlingTimer = 0.28;
              }
            }
          }
        }

        if (e.hp <= 0 && (e.bowlingTimer <= 0 || dist > 680)) {
          this.finishBowlingKill(e);
          continue;
        }
        if (e.bowlingTimer <= 0) {
          e.bowlingDepth = 0;
          e.bowlingAngle = 0;
          e.bowlingSpin = 0;
        }
        if (!e.isBoss && dist > 680) {
          e.active = false;
        }
        continue;
      }

      if (e.hp <= 0) {
        this.finishBowlingKill(e);
        continue;
      }

      const slowMult = e.slowTimer > 0 ? 0.45 : 1;
      const panicMult = e.panicTimer > 0 ? 0.8 : 1;

      let sepX = 0;
      let sepY = 0;
      const neighbors = this.hash.query(e.x, e.y, e.radius * 2.1);
      let checked = 0;
      for (const other of neighbors) {
        if (other === e || !other.active || other.hp <= 0) continue;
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

      e.vx = (dx / dist) * e.speed * slowMult * panicMult + sepX + e.knockVx;
      e.vy = (dy / dist) * e.speed * slowMult * panicMult + sepY + e.knockVy;
      e.knockVx *= Math.pow(0.03, dt);
      e.knockVy *= Math.pow(0.03, dt);

      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (Math.abs(dx) > 4) e.facing = dx > 0 ? 1 : -1;

      if (!e.isBoss && dist > 680) {
        e.active = false;
        continue;
      }

      // During Zoomies Fever: Giant Cat actively rams regular enemies away like bowling pins!
      if (this.zoomiesTimeLeft > 0) {
        const ramRadius = this.player.radius * this.heroScale + e.radius + 12;
        if (dist < ramRadius && !this.ramHitCooldowns.has(e.id)) {
          this.ramHitCooldowns.set(e.id, 0.28);
          const nx = -dx / dist;
          const ny = -dy / dist;
          this.screenShake = Math.max(this.screenShake, 3.2);

          if (!e.isElite && !e.isBoss) {
            this.triggerZoomiesBowlingHit(e, nx, ny, ramDmg, true, 'cat_claw');
          } else if (e.isElite && !e.isBoss) {
            this.zoomiesCombo += 1;
            this.zoomiesComboPopTimer = 0.18;
            this.sound.playBowlingStrike(this.zoomiesCombo);
            this.damageEnemy(e, ramDmg, true, nx * 380, ny * 380, 'cat_claw');
          } else {
            this.damageEnemy(e, ramDmg, true, nx * 380, ny * 380, 'cat_claw');
          }
        }
        continue;
      }

      if (dist < e.radius + this.player.radius - 4 && this.player.invulnTimer <= 0) {
        this.hurtPlayer(e.damage);
        if (this.player.hp <= 0) return;
      }
    }
  }

  private triggerZoomiesBowlingHit(
    e: Enemy,
    nx: number,
    ny: number,
    dmg: number,
    crit: boolean,
    source: ActiveSkillId
  ): void {
    this.zoomiesCombo += 1;
    this.zoomiesComboPopTimer = 0.18;
    e.bowlingTimer = 0.55;
    e.bowlingDepth = 1;
    e.bowlingSpin = (nx >= 0 ? 1 : -1) * (13 + Math.random() * 4);
    e.panicTimer = 0;
    e.knockVx = nx * 460;
    e.knockVy = ny * 460;
    this.sound.playBowlingStrike(this.zoomiesCombo);
    this.damageEnemy(e, dmg, crit, 0, 0, source, true);
    if (e.hp <= 0) {
      // Brief KO bowling spin so 1-shot pins visibly tumble & trigger depth-2 domino chains before popping!
      e.bowlingTimer = 0.34;
      this.spawnBowlingStarburst(e.x, e.y, nx, ny, 3);
    }
  }

  private spawnBowlingStarburst(x: number, y: number, dirX: number, dirY: number, count = 6): void {
    const colors = ['#ff7db5', '#ffe14d', '#54e0ff', '#a884ff', '#7bf58e', '#ff9955'];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.45;
      const spd = 70 + Math.random() * 85;
      this.spawnParticle(
        x,
        y,
        Math.cos(a) * spd + dirX * 55,
        Math.sin(a) * spd + dirY * 55,
        5.5 + Math.random() * 3.5,
        colors[i % colors.length],
        0.48,
        'star'
      );
    }
  }

  private finishBowlingKill(e: Enemy): void {
    const spd = Math.hypot(e.knockVx, e.knockVy);
    const nx = spd > 1 ? e.knockVx / spd : 0;
    const ny = spd > 1 ? e.knockVy / spd : 0;
    this.spawnBowlingStarburst(e.x, e.y, nx, ny, 6);
    this.killEnemy(e, nx * 18, ny * 18);
  }

  private damageEnemy(
    e: Enemy,
    amount: number,
    crit: boolean,
    knockX: number,
    knockY: number,
    source: ActiveSkillId,
    deferBowlingDeath = false
  ): void {
    if (!e.active || e.hp <= 0) return;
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
      if (deferBowlingDeath) {
        e.hp = 0;
      } else {
        this.killEnemy(e);
      }
    }
  }

  private killEnemy(e: Enemy, dropOffsetX = 0, dropOffsetY = 0): void {
    e.active = false;
    this.kills += 1;
    if (!this.sandboxMode) {
      this.killBuckets[this.killBucketIdx] += 1;
    }
    const chargePoints = e.isElite ? 8.5 : !this.sandboxMode && this.zoomiesTriggerCount === 0 ? 5.5 : 1.0;
    this.addZoomiesCharge(chargePoints);

    // Fairy-tale white smoke poof cloud + popping golden stars!
    const puffCount = e.isElite ? 7 : 4;
    for (let i = 0; i < puffCount; i++) {
      const a = (i / puffCount) * Math.PI * 2 + Math.random() * 0.6;
      const spd = 22 + Math.random() * 34;
      this.spawnParticle(
        e.x + (Math.random() - 0.5) * 14,
        e.y + (Math.random() - 0.5) * 12,
        Math.cos(a) * spd,
        Math.sin(a) * spd - 14,
        (e.isElite ? 16 : 11) + Math.random() * 5,
        '#fffaf0',
        0.44,
        'puff'
      );
    }
    const burstColor = e.kind === 'bunny' ? '#9c97f2' : '#ff8a75';
    for (let i = 0; i < (e.isElite ? 10 : 5); i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 55 + Math.random() * 80;
      this.spawnParticle(
        e.x,
        e.y,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        5 + Math.random() * 3.5,
        i % 2 === 0 ? '#fff28c' : burstColor,
        0.46,
        'star'
      );
    }

    if (e.isBoss && !this.sandboxMode) {
      // Cinematic Boss Victory Sequence: 1.65s slow-mo + golden white flash + clear mobs + Victory Royal Gold Chest!
      this.victoryStage = 'slowmo';
      this.victoryTimer = 1.65;
      this.victoryFlash = 1.0;
      this.screenShake = 11;
      this.bossTelegraph.active = false;
      this.sound.playLevelUp(true);

      // Clear all remaining normal monsters & hostile spores so player celebrates safely!
      for (const sp of this.enemySpores) sp.active = false;
      for (const other of this.enemies) {
        if (!other.active) continue;
        other.active = false;
        for (let p = 0; p < 3; p++) {
          this.spawnParticle(other.x, other.y, (Math.random() - 0.5) * 60, -24, 12, '#fffaf0', 0.5, 'puff');
        }
      }

      // Clamp Victory Gold Chest within 135px of hero so it lands right in front of the player!
      const dx = e.x - this.player.x;
      const dy = e.y - this.player.y;
      const dist = Math.hypot(dx, dy) || 1;
      const clamped = Math.min(dist, 135);
      const cx = this.player.x + (dx / dist) * clamped;
      const cy = this.player.y + (dy / dist) * clamped;
      this.spawnGem(cx, cy, 0, 'chest_gold', true);

      // Celebratory gold/pink gem fountain + auto-magnetize ALL EXP gems across the lawn!
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        this.spawnGem(cx + Math.cos(a) * 38, cy + Math.sin(a) * 38, 4, i % 2 === 0 ? 'gold' : 'pink', true);
      }
      for (const g of this.gems) {
        const isChest = g.tier === 'chest_wood' || g.tier === 'chest_silver' || g.tier === 'chest_gold';
        if (g.active && !isChest && g.tier !== 'heart') g.magnetized = true;
      }

      this.callbacks.onToast('菇王被击败啦！快捡起终极【皇家金宝箱】领取胜利大奖！', 'trophy');
      this.emitHud();
    } else if (e.isElite) {
      // Crisp 38ms micro-hitstop + juicy pop on Crown Elite takedown!
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.038);
      this.screenShake = Math.max(this.screenShake, 6.5);
      // 3-Tier Magic Chest drop progression: early Wood -> mid Silver -> late/Boss Gold!
      const chestTier: ExpGem['tier'] =
        e.isBoss || this.timeSec >= 195
          ? 'chest_gold'
          : this.timeSec >= 100
            ? 'chest_silver'
            : Math.random() < 0.25
              ? 'chest_silver'
              : 'chest_wood';
      this.spawnGem(e.x, e.y, 0, chestTier, true);
      if (this.player.hp < this.player.maxHp) {
        this.spawnGem(e.x + 26, e.y - 14, 0, 'heart', true);
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        this.spawnGem(e.x + Math.cos(a) * 32, e.y + Math.sin(a) * 32, 4, i % 2 === 0 ? 'gold' : 'pink', true);
      }
      const chestLabel =
        chestTier === 'chest_gold'
          ? '皇家金宝箱（必出五连超级大奖！）'
          : chestTier === 'chest_silver'
            ? '星辉银宝箱（必出三连幸运大奖！）'
            : '魔法木宝箱';
      this.callbacks.onToast(`皇冠精英掉落了【${chestLabel}】！快去捡起抽大奖！`, 'trophy');
    } else {
      const tier = e.xpValue >= 4 ? 'pink' : e.xpValue >= 2 ? 'gold' : 'cyan';
      this.spawnGem(e.x + dropOffsetX, e.y + dropOffsetY, e.xpValue, tier, true);
      // Small lucky chance to drop a heart or magnet (hold random magnets until onboarding highlight magnet / 25s)
      const r = Math.random();
      if (r < 0.015 && (this.onboardingMagnetSpawned || this.timeSec >= 25)) {
        this.spawnGem(e.x + dropOffsetX + 12, e.y + dropOffsetY, 0, 'magnet', true);
      } else if (r < 0.028 && this.player.hp < this.player.maxHp) {
        this.spawnGem(e.x + dropOffsetX - 12, e.y + dropOffsetY, 0, 'heart', true);
      }
    }
  }

  private spawnLawnProp(kind: LawnProp['kind'], x: number, y: number): void {
    const slot = this.lawnProps.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.kind = kind;
    slot.x = x;
    slot.y = y;
    slot.hp = 2;
    slot.maxHp = 2;
    slot.radius = 22;
    slot.wobble = 0.6;
    slot.bobPhase = Math.random() * Math.PI * 2;
  }

  private updateLawnProps(dt: number): void {
    for (const lp of this.lawnProps) {
      if (!lp.active) continue;
      lp.bobPhase += dt * 3.4;
      if (lp.wobble > 0) lp.wobble = Math.max(0, lp.wobble - dt * 4.5);

      // Zoomies giant cat smashes right through lawn props!
      if (this.zoomiesTimeLeft > 0) {
        const d = Math.hypot(lp.x - this.player.x, lp.y - this.player.y);
        if (d <= lp.radius + this.player.radius * this.heroScale) {
          this.hitLawnProp(lp, 2);
        }
      }
    }

    if (this.sandboxMode || this.mode !== 'playing') return;

    const lowHp = this.player.hp <= 2;
    if (lowHp && this.propSpawnTimer > 12) {
      this.propSpawnTimer = 12;
    }

    this.propSpawnTimer -= dt;
    if (this.propSpawnTimer <= 0) {
      this.propSpawnTimer = lowHp ? 12 : 26 + Math.random() * 8;
      let activeCount = 0;
      for (const lp of this.lawnProps) {
        if (!lp.active) continue;
        if (Math.hypot(lp.x - this.player.x, lp.y - this.player.y) > 760) {
          lp.active = false;
        } else {
          activeCount++;
        }
      }
      if (activeCount < 3) {
        const a = lowHp ? this.lastMoveAngle + (Math.random() - 0.5) * 1.2 : Math.random() * Math.PI * 2;
        const dist = lowHp ? 210 + Math.random() * 60 : 250 + Math.random() * 90;
        const kind: LawnProp['kind'] = Math.random() < (lowHp ? 0.8 : 0.52) ? 'honey_pot' : 'clover_bush';
        this.spawnLawnProp(kind, this.player.x + Math.cos(a) * dist, this.player.y + Math.sin(a) * dist);
      }
    }
  }

  private damageLawnPropsInRadius(x: number, y: number, radius: number): void {
    for (const lp of this.lawnProps) {
      if (!lp.active || lp.wobble > 0.38) continue;
      if (Math.hypot(lp.x - x, lp.y - y) <= radius + lp.radius) {
        this.hitLawnProp(lp, 1);
      }
    }
  }

  private hitLawnProp(lp: LawnProp, dmg: number): void {
    lp.hp -= dmg;
    lp.wobble = 1.0;
    this.sound.playHit(false);
    if (lp.hp <= 0) {
      lp.active = false;
      this.sound.playDropBounce(false);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        this.spawnParticle(
          lp.x,
          lp.y,
          Math.cos(a) * 58,
          Math.sin(a) * 58 - 18,
          8 + Math.random() * 4,
          lp.kind === 'honey_pot' ? '#ffcf48' : '#7ae884',
          0.46,
          i % 2 === 0 ? 'star' : 'puff'
        );
      }
      this.spawnFloatingText(
        lp.x,
        lp.y - 18,
        lp.kind === 'honey_pot' ? '蜂蜜惊喜！' : '幸运草惊喜！',
        '#ffe14d',
        '#4b2d1b',
        true
      );
      if (!this.sandboxMode) {
        this.addZoomiesCharge(6);
      }
      const heartChance = this.player.hp <= 2 ? 0.85 : 0.62;
      if (this.player.hp < this.player.maxHp && Math.random() < heartChance) {
        this.spawnGem(lp.x, lp.y, 0, 'heart', true);
      } else if (Math.random() < 0.48) {
        this.spawnGem(lp.x, lp.y, 0, 'magnet', true);
      } else {
        this.spawnGem(lp.x - 10, lp.y, 4, 'pink', true);
        this.spawnGem(lp.x + 10, lp.y, 4, 'pink', true);
      }
    }
  }

  private freeGemSlotByMerging(): ExpGem | null {
    const px = this.player.x;
    const py = this.player.y;

    // Pass 1: Merge the 2 farthest ordinary cyan/gold EXP gems into a single pink gem
    let far1: ExpGem | null = null;
    let far1D2 = -1;
    let far2: ExpGem | null = null;
    let far2D2 = -1;
    for (const g of this.gems) {
      if (!g.active || (g.tier !== 'cyan' && g.tier !== 'gold')) continue;
      const d2 = (g.x - px) ** 2 + (g.y - py) ** 2;
      if (d2 > far1D2) {
        far2 = far1;
        far2D2 = far1D2;
        far1 = g;
        far1D2 = d2;
      } else if (d2 > far2D2) {
        far2 = g;
        far2D2 = d2;
      }
    }
    if (far1 && far2) {
      far1.value += far2.value;
      far1.tier = 'pink';
      far2.active = false;
      return far2;
    }

    // Pass 2: Fallback merging 2 farthest ordinary EXP gems (cyan/gold/pink); NEVER touch chests, magnets, or hearts!
    far1 = null;
    far1D2 = -1;
    far2 = null;
    far2D2 = -1;
    for (const g of this.gems) {
      if (!g.active || (g.tier !== 'cyan' && g.tier !== 'gold' && g.tier !== 'pink')) continue;
      const d2 = (g.x - px) ** 2 + (g.y - py) ** 2;
      if (d2 > far1D2) {
        far2 = far1;
        far2D2 = far1D2;
        far1 = g;
        far1D2 = d2;
      } else if (d2 > far2D2) {
        far2 = g;
        far2D2 = d2;
      }
    }
    if (far1 && far2) {
      far1.value += far2.value;
      far1.tier = 'pink';
      far2.active = false;
      return far2;
    }
    return null;
  }

  private spawnGem(x: number, y: number, value: number, tier: ExpGem['tier'], pop = false): ExpGem | null {
    let slot = this.gems.find((g) => !g.active) ?? null;
    if (!slot) {
      slot = this.freeGemSlotByMerging();
    }
    if (!slot) return null;
    const isChest = tier === 'chest_wood' || tier === 'chest_silver' || tier === 'chest_gold';
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.value = value;
    slot.tier = tier;
    slot.magnetized = false;
    slot.bobPhase = Math.random() * Math.PI * 2;

    if (pop) {
      const a = Math.random() * Math.PI * 2;
      const spd = isChest ? 28 : 42 + Math.random() * 44;
      slot.vx = Math.cos(a) * spd;
      slot.vy = Math.sin(a) * spd;
      slot.z = 3;
      slot.vz = isChest ? 265 : 125 + Math.random() * 55;
      slot.bounces = isChest ? 2 : 1;
    } else {
      slot.vx = 0;
      slot.vy = 0;
      slot.z = 0;
      slot.vz = 0;
      slot.bounces = 0;
    }
    return slot;
  }

  private updateGemBouncePhysics(dt: number): void {
    const gravity = 820;
    for (const g of this.gems) {
      if (!g.active) continue;
      g.bobPhase += dt * 4.5;
      if (g.z > 0 || g.vz > 0) {
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        g.vz -= gravity * dt;
        g.z += g.vz * dt;
        if (g.z <= 0) {
          g.z = 0;
          const isChest = g.tier === 'chest_wood' || g.tier === 'chest_silver' || g.tier === 'chest_gold';
          if (g.bounces > 0) {
            if (isChest && g.bounces === 2) {
              this.sound.playDropBounce(true);
              this.screenShake = Math.max(this.screenShake, g.tier === 'chest_gold' ? 5 : 3.2);
              const burstColor =
                g.tier === 'chest_gold' ? '#ffd638' : g.tier === 'chest_silver' ? '#62e0ff' : '#f5b844';
              this.spawnParticle(g.x, g.y + 8, 0, 0, g.tier === 'chest_gold' ? 42 : 30, burstColor, 0.36, 'ring');
              for (let s = 0; s < (g.tier === 'chest_gold' ? 10 : 6); s++) {
                const sa = (s / (g.tier === 'chest_gold' ? 10 : 6)) * Math.PI * 2;
                this.spawnParticle(
                  g.x,
                  g.y,
                  Math.cos(sa) * 76,
                  Math.sin(sa) * 52 - 22,
                  5.8,
                  s % 2 === 0 ? burstColor : '#ffffff',
                  0.45,
                  'star'
                );
              }
            }
            g.vz = Math.abs(g.vz) * (isChest ? 0.44 : 0.38);
            g.vx *= 0.52;
            g.vy *= 0.52;
            g.bounces -= 1;
          } else {
            g.vz = 0;
            g.vx = 0;
            g.vy = 0;
          }
        }
      }
    }
  }

  private updateGems(dt: number): void {
    this.updateGemBouncePhysics(dt);
    // A.1.1: Zero interruptions during Zoomies Fever (no magnetizing, no flying pull, no pickups!)
    if (this.zoomiesTimeLeft > 0 && this.victoryStage === 'none') {
      return;
    }
    const pickupR = this.getPickupRadius();
    const xpMult = 1 + this.passiveLevels.magnet * 0.12;

    for (const g of this.gems) {
      if (this.mode !== 'playing') break;
      if (!g.active) continue;

      const dx = this.player.x - g.x;
      const dy = this.player.y - g.y;
      const d = Math.hypot(dx, dy) || 1;

      const isChest = g.tier === 'chest_wood' || g.tier === 'chest_silver' || g.tier === 'chest_gold';
      if (d <= pickupR && !isChest) {
        g.magnetized = true;
      }

      if (g.magnetized) {
        const pullSpeed = 480;
        g.x += (dx / d) * pullSpeed * dt;
        g.y += (dy / d) * pullSpeed * dt;
      }

      if (d <= (isChest ? 34 : 24)) {
        g.active = false;
        if (isChest) {
          const chestTier: ChestTier =
            g.tier === 'chest_gold' ? 'gold' : g.tier === 'chest_silver' ? 'silver' : 'wood';
          this.openMagicChest(chestTier);
          return;
        } else if (g.tier === 'magnet') {
          this.sound.playLevelUp(false);
          this.callbacks.onToast('全屏星光磁铁发动！经验宝石统统飞过来啦', 'magnet_event');
          for (const other of this.gems) {
            const otherIsChest =
              other.tier === 'chest_wood' || other.tier === 'chest_silver' || other.tier === 'chest_gold';
            if (other.active && other.tier !== 'heart' && !otherIsChest) other.magnetized = true;
          }
        } else if (g.tier === 'heart') {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
          this.hpBarHighlightTimer = 2.0;
          this.sound.playLevelUp(false);
          this.spawnFloatingText(this.player.x, this.player.y - 26, '+1 体力', '#ff6ca8', '#4b2d1b', true);
        } else {
          this.sound.playGem();
          this.player.xp += g.value * xpMult;
          this.queueLevelUpsFromXp();
          if (this.pendingLevelUps > 0 && this.victoryStage === 'none') {
            this.flushPendingLevelUp();
            return;
          }
        }
      }
    }
  }

  /** Consumes all overflow XP into pendingLevelUps so multi-gem frames NEVER swallow a level-up! */
  private queueLevelUpsFromXp(): void {
    while (this.player.xp >= this.player.xpNeeded) {
      this.player.xp -= this.player.xpNeeded;
      this.player.level += 1;
      this.player.xpNeeded = Math.round(5 + this.player.level * 4.2 + Math.pow(this.player.level, 1.32));
      this.pendingLevelUps += 1;
    }
  }

  /** Pops exactly one queued level-up modal if available; returns true when modal opened. */
  private flushPendingLevelUp(): boolean {
    if (this.pendingLevelUps <= 0 || this.victoryStage !== 'none') return false;
    this.pendingLevelUps -= 1;

    const choices = this.buildUpgradeChoices();
    const hasEvo = choices.some((c) => c.isEvo);
    this.sound.playLevelUp(hasEvo);
    this.mode = 'levelup';
    this.clearInputs();
    this.emitHud();
    this.callbacks.onLevelUp(choices, this.player.level, this.rerollsLeft);
    return true;
  }

  private buildUpgradeChoices(): UpgradeChoice[] {
    const pool: UpgradeChoice[] = [];

    // 0. TOP PRIORITY: Dual-Evolution Mythic Aurora Fusions (🌈 极光合体)!
    for (const aid of AURORA_FUSION_ORDER) {
      const def = AURORA_FUSIONS[aid];
      if (
        !this.auroraFusions[aid] &&
        this.evolvedSkills[def.skills[0]] &&
        this.evolvedSkills[def.skills[1]]
      ) {
        const s1 = ACTIVE_SKILLS[def.skills[0]].evoName;
        const s2 = ACTIVE_SKILLS[def.skills[1]].evoName;
        pool.push({
          kind: 'aurora',
          id: aid,
          title: def.name,
          subtitle: `双进化极光合体（${s1} × ${s2}）`,
          description: def.desc,
          accent: def.accent,
          badgeBg: def.badgeBg,
          badgeText: '极光合体',
          iconKey: def.primaryIcon,
          rarity: 'aurora',
          levelBadge: '🌈 极光合体',
          isEvo: true,
          isAurora: true
        });
      }
    }

    // 1. Magic Evolutions (🟡 鎏金传说)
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
          subtitle: `魔法进化（${def.name} + ${PASSIVES[def.evoPassive].name}）`,
          description: def.evoDesc,
          accent: def.accent,
          badgeBg: def.badgeBg,
          badgeText: '魔法进化',
          iconKey: id,
          rarity: 'legendary',
          levelBadge: '★ 魔法进化',
          isEvo: true
        });
      }
    }

    for (const id of ACTIVE_SKILL_ORDER) {
      const lv = this.activeLevels[id];
      if (lv < 5) {
        const def = ACTIVE_SKILLS[id];
        const rarity = this.computeChoiceRarity('active', lv, id, 5);
        pool.push({
          kind: 'active',
          id,
          title: def.name,
          subtitle: lv === 0 ? '解锁魔法技能' : `Lv.${lv} → Lv.${lv + 1}`,
          description: def.levelDescs[lv] ?? def.desc,
          accent: def.accent,
          badgeBg: def.badgeBg,
          badgeText: lv === 0 ? '新技能' : `Lv.${lv + 1}`,
          iconKey: id,
          rarity,
          levelBadge: this.formatLevelBadge(lv, 5),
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

    const passiveSubMap: Record<PassiveId, string> = {
      haste: '强化宝物 · 技能加速',
      area: '强化宝物 · 范围扩大',
      swift: '强化宝物 · 移速暴击',
      multishot: '强化宝物 · 数量伤害',
      magnet: '强化宝物 · 吸取经验'
    };
    for (const pid of PASSIVE_ORDER) {
      const def = PASSIVES[pid];
      const lv = this.passiveLevels[pid];
      if (lv < def.maxLevel) {
        const evoActive = def.evoFor;
        const rarity = this.computeChoiceRarity('passive', lv, pid, def.maxLevel);
        pool.push({
          kind: 'passive',
          id: pid,
          title: def.name,
          subtitle: lv === 0 ? passiveSubMap[pid] : `Lv.${lv} → Lv.${lv + 1}`,
          description: def.desc,
          accent: def.accent,
          badgeBg: def.badgeBg,
          badgeText: lv === 0 ? '新宝物' : `宝物 Lv.${lv + 1}`,
          iconKey: pid,
          rarity,
          levelBadge: this.formatLevelBadge(lv, def.maxLevel),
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

    // C.1 Phase 1: Lv.2 strictly offers the 3 unowned active partner skills (no passives!)
    if (!this.sandboxMode && this.player.level === 2) {
      const starterTrio: ActiveSkillId[] = ['bear_paw', 'dog_swirl', 'carrot_split'];
      const trioCards = starterTrio
        .map((id) => pool.find((c) => c.kind === 'active' && c.id === id && this.activeLevels[id] === 0))
        .filter((c): c is UpgradeChoice => Boolean(c));
      if (trioCards.length === 3) {
        return trioCards;
      }
    }

    const chosen: UpgradeChoice[] = [];
    const auroras = pool.filter((c) => c.kind === 'aurora');
    if (auroras.length > 0) {
      chosen.push(auroras[0]);
    }
    const evos = pool.filter((c) => c.kind === 'evolution');
    if (evos.length > 0 && chosen.length < 3) {
      chosen.push(evos[0]);
    }

    // B.3.2: Hidden smart pity card for players still without an Evolution at t >= 45s (never steals Aurora/Evo slots!)
    if (
      !this.sandboxMode &&
      this.timeSec >= 45 &&
      this.evoCount === 0 &&
      (this.directorState === 'struggling' || this.player.level >= 7) &&
      chosen.length < 3 &&
      Math.random() < 0.65
    ) {
      let topActive: ActiveSkillId | null = null;
      let topLv = 0;
      for (const id of ACTIVE_SKILL_ORDER) {
        const lv = this.activeLevels[id];
        if (lv > 0 && !this.evolvedSkills[id]) {
          const missingPassive = this.passiveLevels[ACTIVE_SKILLS[id].evoPassive] === 0;
          if (lv < 5 || missingPassive) {
            if (
              lv > topLv ||
              (lv === topLv &&
                topActive !== null &&
                this.passiveLevels[ACTIVE_SKILLS[id].evoPassive] > 0 &&
                this.passiveLevels[ACTIVE_SKILLS[topActive].evoPassive] === 0)
            ) {
              topLv = lv;
              topActive = id;
            }
          }
        }
      }
      if (topActive) {
        const def = ACTIVE_SKILLS[topActive];
        let pityCard: UpgradeChoice | undefined;
        if (this.activeLevels[topActive] >= 5) {
          pityCard = pool.find((c) => c.kind === 'passive' && c.id === def.evoPassive && !chosen.includes(c));
        } else {
          const unownedPassive =
            this.passiveLevels[def.evoPassive] === 0
              ? pool.find((c) => c.kind === 'passive' && c.id === def.evoPassive && !chosen.includes(c))
              : undefined;
          const activeCard = pool.find((c) => c.kind === 'active' && c.id === topActive && !chosen.includes(c));
          pityCard =
            this.activeLevels[topActive] >= 4 && unownedPassive && Math.random() < 0.5
              ? unownedPassive
              : activeCard ?? unownedPassive;
        }
        if (pityCard) {
          chosen.push(pityCard);
        }
      }
    }

    if (this.player.level <= 4) {
      const newActives = pool.filter((c) => c.kind === 'active' && c.badgeText === '新技能');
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

    const lateRewards: UpgradeChoice[] = [
      {
        kind: 'heal',
        id: 'snack',
        title: '香酥小鱼干大餐',
        subtitle: '草坪补给点心',
        description: '恢复 2 点体力，并用星光冲击波震开贴身小怪',
        accent: '#ef5b9c',
        badgeBg: '#ffe0ed',
        badgeText: '回血补给',
        iconKey: 'snack',
        rarity: 'rare',
        levelBadge: '+2 体力'
      },
      {
        kind: 'heal',
        id: 'power_candy',
        title: '星光魔力糖',
        subtitle: '满级进阶祝福',
        description: '本局所有魔法技能伤害永久 +8%（可无限叠加）',
        accent: '#e08b14',
        badgeBg: '#fff0c4',
        badgeText: '传说强化',
        iconKey: 'area',
        rarity: 'legendary',
        levelBadge: '伤害 +8%'
      },
      {
        kind: 'heal',
        id: 'fever_tea',
        title: '元气猫薄荷茶',
        subtitle: '疯跑能量补给',
        description: '恢复 1 点体力，并立刻为疯跑时刻充能 +50%',
        accent: '#4ea854',
        badgeBg: '#dff7dc',
        badgeText: '疯跑充能',
        iconKey: 'haste',
        rarity: 'epic',
        levelBadge: '充能 +50%'
      }
    ];
    let lateIdx = 0;
    while (chosen.length < 3) {
      chosen.push(lateRewards[lateIdx % lateRewards.length]);
      lateIdx += 1;
    }

    return chosen;
  }

  applyUpgrade(choice: UpgradeChoice, resumePlaying = true): void {
    if (choice.kind === 'aurora') {
      const aid = choice.id as AuroraFusionId;
      if (!this.auroraFusions[aid]) {
        this.auroraFusions[aid] = true;
        this.auroraCount += 1;
      }
      this.screenShake = 10;
      const def = AURORA_FUSIONS[aid];
      this.callbacks.onToast(`极光合体！「${def.name}」震撼降临魔法草坪！`, 'sparkle');
      const colors = ['#ff66c4', '#ffe14d', '#54e8ff', '#a87dff', '#7dffb2'];
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        const spd = 95 + Math.random() * 130;
        this.spawnParticle(
          this.player.x,
          this.player.y,
          Math.cos(a) * spd,
          Math.sin(a) * spd,
          7.5 + Math.random() * 4,
          colors[i % colors.length],
          0.8,
          'star'
        );
      }
    } else if (choice.kind === 'evolution') {
      const id = choice.id as ActiveSkillId;
      this.evolvedSkills[id] = true;
      this.evoCount += 1;
      this.screenShake = 8;
      this.callbacks.onToast(`魔法进化！「${ACTIVE_SKILLS[id].evoName}」绚丽登场！`, 'sparkle');
    } else if (choice.kind === 'active') {
      const id = choice.id as ActiveSkillId;
      const gain = choice.bonusLevels ?? 1;
      this.activeLevels[id] = Math.min(5, this.activeLevels[id] + gain);
      this.skillTimers[id] = 0.08;
    } else if (choice.kind === 'passive') {
      const pid = choice.id as PassiveId;
      const gain = choice.bonusLevels ?? 1;
      this.passiveLevels[pid] = Math.min(PASSIVES[pid].maxLevel, this.passiveLevels[pid] + gain);
    } else if (choice.id === 'power_candy') {
      this.bonusDamageStacks += 1;
      this.spawnFloatingText(this.player.x, this.player.y - 26, '伤害 +8%!', '#ffe14d', '#6b3814', true);
    } else if (choice.id === 'fever_tea') {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
      this.hpBarHighlightTimer = 1.8;
      this.addZoomiesCharge(this.getZoomiesThreshold() * 0.5);
      this.spawnFloatingText(this.player.x, this.player.y - 26, '疯跑 +50%!', '#74e87e', '#4b2d1b', true);
    } else {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 2);
      this.hpBarHighlightTimer = 2.0;
      for (const e of this.enemies) {
        if (!e.active || e.hp <= 0) continue;
        const dx = e.x - this.player.x;
        const dy = e.y - this.player.y;
        const d = Math.hypot(dx, dy);
        if (d < 180 && d > 1) {
          e.knockVx += (dx / d) * 260;
          e.knockVy += (dy / d) * 260;
        }
      }
    }

    // C.1 Phase 1: after first Lv.2 selection, spawn 7 gentle fragile mushrooms offscreen around the hero!
    if (!this.sandboxMode && this.onboardingPhase === 0 && this.player.level >= 2) {
      this.onboardingPhase = 1;
      this.spawnOnboardingPhase1Wave();
    }

    if (resumePlaying) {
      if (this.flushPendingLevelUp()) {
        return;
      }
      this.mode = 'playing';
      this.emitHud();
    }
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
      auroraCount: this.auroraCount,
      auroraFusions: { ...this.auroraFusions },
      rerollsLeft: this.rerollsLeft,
      zoomiesCharge: this.zoomiesCharge,
      zoomiesTimeLeft: this.zoomiesTimeLeft,
      zoomiesDuration: this.zoomiesDuration,
      skills: ACTIVE_SKILL_ORDER.map((id) => {
        const lv = this.activeLevels[id];
        const evolved = this.evolvedSkills[id];
        const auroraFused = AURORA_FUSION_ORDER.some(
          (aid) => this.auroraFusions[aid] && AURORA_FUSIONS[aid].skills.includes(id)
        );
        const passiveOwned = this.passiveLevels[ACTIVE_SKILLS[id].evoPassive] > 0;
        const maxCd = Math.max(0.05, this.skillMaxCds[id]);
        const cdProgress = lv > 0 ? Math.max(0, Math.min(1, this.skillTimers[id] / maxCd)) : 0;
        return {
          id,
          level: lv,
          evolved,
          auroraFused,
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
