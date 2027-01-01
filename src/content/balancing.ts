import type { SimulationConfig } from '../core/simulation';

/** Visible section in pixels: 16 x 14 tiles. */
export const SCREEN = { width: 256, height: 224 } as const;

export const BALANCING: Omit<SimulationConfig, 'places' | 'start'> = {
  playerSize: 12,
  playerSpeed: 88,
  coinReach: 12,
  scrollSeconds: 0.6,
  scrollDistance: 14,
  doorSeconds: 0.35,
  combat: {
    maxHealth: 8,
    playerHitSize: 8,
    invulnerableSeconds: 1.4,
    knockSeconds: 0.14,
    knockSpeed: 170,
    weapons: {
      sword: { seconds: 0.28, reach: 24, width: 28, damage: 1, knock: 1 },
      longsword: { seconds: 0.4, reach: 34, width: 36, damage: 2, knock: 1 },
      hammer: { seconds: 0.5, reach: 20, width: 20, damage: 1, knock: 2 },
      axe: { seconds: 0.35, reach: 24, width: 18, damage: 1, knock: 1 },
    },
    bowSeconds: 0.35,
    arrowSpeed: 210,
    arrowSize: 6,
    arrowRange: 160,
    monsterHurtSeconds: 0.3,
    monsterKnockSpeed: 90,
    leash: 72,
    heartChance: 0.35,
    coinChance: 0.4,
    heartSeconds: 12,
    // Slow enough to turn towards it or to step aside.
    shotSpeed: 84,
    shotSize: 6,
    shotRange: 112,
    dazeSeconds: { wood: 0.5, metal: 1, mirror: 1 },
    shieldChance: 1 / 3,
    shieldAfter: 3,
    shieldAfterFire: 2,
    monsters: {
      // Hops along slowly, the first monster on the meadows near the village.
      slime: {
        size: 12, health: 1, speed: 30, chaseSpeed: 42, sight: 56,
        restSeconds: 0.8, windupSeconds: 0.5, walkSeconds: 0.45, movement: 'any', sleeps: false,
      },
      // Sleeps in the forest. Whoever keeps a distance is left alone.
      log: {
        size: 14, health: 2, speed: 28, chaseSpeed: 40, sight: 44,
        restSeconds: 0.2, windupSeconds: 0.7, walkSeconds: 0.7, movement: 'any', sleeps: true,
        weakness: { to: 'axe', damage: 2 },
      },
      crab: {
        size: 12, health: 1, speed: 36, chaseSpeed: 62, sight: 64,
        restSeconds: 0.7, windupSeconds: 0.5, walkSeconds: 0.7, movement: 'sideways', sleeps: false,
      },
      // Charges straight ahead and is slow for a moment afterwards.
      stoneling: {
        size: 14, health: 3, speed: 18, chaseSpeed: 84, sight: 80,
        restSeconds: 1.1, windupSeconds: 0.7, walkSeconds: 0.7, movement: 'straight', sleeps: false,
      },
      bat: {
        size: 10, health: 1, speed: 44, chaseSpeed: 54, sight: 72,
        restSeconds: 0.5, windupSeconds: 0.4, walkSeconds: 0.8, movement: 'any', sleeps: false,
        fleesLight: true,
      },
      frostling: {
        size: 12, health: 2, speed: 26, chaseSpeed: 48, sight: 64,
        restSeconds: 0.8, windupSeconds: 0.5, walkSeconds: 0.55, movement: 'any', sleeps: false,
      },
      scorpion: {
        size: 12, health: 2, speed: 34, chaseSpeed: 66, sight: 72,
        restSeconds: 0.7, windupSeconds: 0.6, walkSeconds: 0.6, movement: 'sideways', sleeps: false,
      },
      // Keeps its place and throws glowing coal. Wooden shields burn on it.
      ember: {
        size: 12, health: 2, speed: 18, chaseSpeed: 24, sight: 88,
        restSeconds: 1.1, windupSeconds: 0.8, walkSeconds: 0.5, movement: 'straight', sleeps: false,
        throws: true, isHot: true,
      },
      // Throws sticks. Falls apart when hit and gets up again, unless the hammer hits it.
      rattler: {
        size: 12, health: 3, speed: 24, chaseSpeed: 34, sight: 84,
        restSeconds: 1, windupSeconds: 0.7, walkSeconds: 0.5, movement: 'any', sleeps: false,
        throws: true, crumbleSeconds: 2, weakness: { to: 'hammer', damage: 3 },
      },
      // Guardians are slow and wind up for long. What lies in their own land hurts them most.
      treant: {
        size: 24, health: 8, speed: 20, chaseSpeed: 58, sight: 130,
        restSeconds: 1.3, windupSeconds: 0.9, walkSeconds: 0.9, movement: 'straight', sleeps: false,
        weakness: { to: 'arrow', damage: 2 }, isGuardian: true,
      },
      golem: {
        size: 24, health: 12, speed: 18, chaseSpeed: 64, sight: 130,
        restSeconds: 1.3, windupSeconds: 0.9, walkSeconds: 1, movement: 'straight', sleeps: false,
        weakness: { to: 'fire', damage: 4 }, isGuardian: true,
      },
      // Throws snowballs. The hook dazes it.
      yeti: {
        size: 24, health: 12, speed: 24, chaseSpeed: 40, sight: 140,
        restSeconds: 1.1, windupSeconds: 0.9, walkSeconds: 0.6, movement: 'any', sleeps: false,
        throws: true, weakness: { to: 'fire', damage: 3 }, isGuardian: true,
      },
      // Keeps her place. Only her own spell, thrown back by the mirror, does anything to her.
      witch: {
        size: 16, health: 3, speed: 0, chaseSpeed: 0, sight: 150,
        restSeconds: 1.2, windupSeconds: 1, walkSeconds: 0.2, movement: 'any', sleeps: false,
        throws: true, onlyBy: 'shot', isGuardian: true,
      },
    },
  },
  magic: {
    staffSeconds: 0.35,
    spellSpeed: 170,
    spellSize: 12,
    spellRange: 104,
    fireDamage: 2,
    blastRadius: 18,
    iceSeconds: 4,
    floeSeconds: 7,
    brittle: 2,
    iceWidth: 20,
    vineSeconds: 5,
    vineRadius: 30,
    maxBushes: 3,
  },
  items: {
    handSeconds: 0.25,
    bombSeconds: 2,
    bombRadius: 28,
    bombDamage: 2,
    boomerangSpeed: 150,
    boomerangRange: 80,
    boomerangSize: 10,
    stunSeconds: 2,
    lanternRadius: 72,
    fleeSeconds: 1.6,
    hookSpeed: 230,
    hookRange: 96,
    hookSize: 10,
    pullSpeed: 190,
    smallSize: 12,
  },
  breaking: { throwSpeed: 170, throwRange: 72, throwSize: 10, lootChance: { bush: 0.3, grass: 0.12, pot: 0.5, withered: 0.1, icicle: 0.1 } },
  fall: { fallSeconds: 0.6, crackSeconds: 0.45 },
  roaming: { speed: 26, radius: 2, restSeconds: 1.8 },
  talk: { reach: 26, width: 18, holdSeconds: 0.4 },
  puzzle: { pushSeconds: 0.25, revealSeconds: 1.2 },
};
