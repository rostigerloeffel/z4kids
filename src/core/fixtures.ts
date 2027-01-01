import type { Place, Point } from './place';
import type { Gear, MonsterTraits, SimulationConfig } from './state';

export const EMPTY_GRID: Place['solid'] = Array.from({ length: 10 }, () =>
  Array.from({ length: 20 }, () => false),
);

/** Empty place with 20 x 10 tiles of 10 pixels. */
export function createPlace(place: Partial<Place> = {}): Place {
  return {
    tileSize: 10,
    solid: EMPTY_GRID,
    low: EMPTY_GRID,
    water: EMPTY_GRID,
    soil: EMPTY_GRID,
    scenes: [{ x: 0, y: 0, width: 200, height: 100 }],
    coins: [],
    doors: [],
    monsters: [],
    switches: [],
    gates: [],
    blocks: [],
    chests: [],
    goods: [],
    breakables: [],
    obstacles: [],
    pits: [],
    cracks: [],
    drops: [],
    dark: [],
    hidden: [],
    posts: [],
    beams: [],
    villagers: [],
    ...place,
  };
}

const TRAITS: MonsterTraits = {
  size: 10,
  health: 1,
  speed: 20,
  chaseSpeed: 40,
  sight: 60,
  restSeconds: 0.5,
  windupSeconds: 0.4,
  walkSeconds: 0.5,
  movement: 'any',
  sleeps: false,
};

export function createConfig(
  places: SimulationConfig['places'],
  position: Point = { x: 100, y: 50 },
): SimulationConfig {
  return {
    places,
    start: { place: 'field', position, facing: 'down' },
    playerSize: 10,
    playerSpeed: 60,
    coinReach: 10,
    scrollSeconds: 0.5,
    scrollDistance: 8,
    doorSeconds: 0.3,
    combat: {
      maxHealth: 6,
      playerHitSize: 8,
      invulnerableSeconds: 1,
      knockSeconds: 0.1,
      knockSpeed: 100,
      weapons: {
        sword: { seconds: 0.2, reach: 20, width: 20, damage: 1, knock: 1 },
        longsword: { seconds: 0.3, reach: 30, width: 30, damage: 2, knock: 1 },
        hammer: { seconds: 0.4, reach: 16, width: 16, damage: 1, knock: 2 },
        axe: { seconds: 0.3, reach: 20, width: 14, damage: 1, knock: 1 },
      },
      bowSeconds: 0.2,
      arrowSpeed: 200,
      arrowSize: 4,
      arrowRange: 150,
      monsterHurtSeconds: 0.2,
      monsterKnockSpeed: 50,
      leash: 80,
      heartChance: 0,
      coinChance: 0,
      heartSeconds: 5,
      shotSpeed: 100,
      shotSize: 4,
      shotRange: 100,
      dazeSeconds: { wood: 0.3, metal: 0.8, mirror: 0.8 },
      shieldChance: 0,
      shieldAfter: 3,
      shieldAfterFire: 2,
      monsters: {
        slime: TRAITS,
        log: { ...TRAITS, health: 2, sleeps: true },
        crab: { ...TRAITS, movement: 'sideways' },
        stoneling: { ...TRAITS, health: 3, movement: 'straight' },
        bat: { ...TRAITS, fleesLight: true },
        frostling: TRAITS,
        scorpion: TRAITS,
        ember: { ...TRAITS, movement: 'straight', throws: true, isHot: true },
        rattler: { ...TRAITS, health: 3, crumbleSeconds: 1, weakness: { to: 'hammer', damage: 3 } },
        treant: { ...TRAITS, health: 4, weakness: { to: 'arrow', damage: 2 }, isGuardian: true },
        golem: { ...TRAITS, isGuardian: true },
        yeti: { ...TRAITS, isGuardian: true },
        witch: { ...TRAITS, speed: 0, chaseSpeed: 0, health: 2, throws: true, onlyBy: 'shot', isGuardian: true },
      },
    },
    magic: {
      staffSeconds: 0.2,
      spellSpeed: 200,
      spellSize: 8,
      spellRange: 80,
      fireDamage: 2,
      blastRadius: 15,
      iceSeconds: 2,
      floeSeconds: 6,
      brittle: 2,
      iceWidth: 12,
      vineSeconds: 2,
      vineRadius: 20,
      maxBushes: 3,
    },
    items: { handSeconds: 0.2, bombSeconds: 1, bombRadius: 18, bombDamage: 2, boomerangSpeed: 100, boomerangRange: 50, boomerangSize: 6, stunSeconds: 1, lanternRadius: 40, fleeSeconds: 1, hookSpeed: 200, hookRange: 70, hookSize: 6, pullSpeed: 150, smallSize: 10 },
    breaking: { throwSpeed: 100, throwRange: 40, throwSize: 6, lootChance: { bush: 0, grass: 0, pot: 0, withered: 0, icicle: 0 } },
    fall: { fallSeconds: 0.5, crackSeconds: 0.3 },
    roaming: { speed: 20, radius: 2, restSeconds: 0.5 },
    talk: { reach: 16, width: 10, holdSeconds: 0.2 },
    puzzle: { pushSeconds: 0.2, revealSeconds: 0.5 },
  };
}

export const WITH_BOW: Gear = { owned: ['sword', 'bow'], weapon: 'sword', item: 'bow' };
