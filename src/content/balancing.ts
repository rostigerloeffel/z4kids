import type { SimulationConfig } from '../core/simulation';

/** Visible section in pixels: 16 x 14 tiles. */
export const SCREEN = { width: 256, height: 224 } as const;

/** What all bosses have in common: they see everything in their room and announce every attack. */
const BOSS = {
  speed: 18, chaseSpeed: 40, sight: 260, restSeconds: 1.3, windupSeconds: 1, walkSeconds: 1,
  movement: 'any', sleeps: false,
} as const;

export const BALANCING: Omit<SimulationConfig, 'places' | 'start'> = {
  playerSize: 12,
  playerSpeed: 88,
  sight: SCREEN,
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
      longsword: { seconds: 0.4, windup: 0.05, reach: 34, width: 36, damage: 2, knock: 1 },
      hammer: { seconds: 0.5, windup: 0.15, reach: 20, width: 20, damage: 1, knock: 2 },
      axe: { seconds: 0.35, windup: 0.1, reach: 24, width: 18, damage: 1, knock: 1 },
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
    masteryAfter: 10,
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
      // Bosses. Each has a trick, the better part of it is the item found right before. Half of the health is a phase.
      // The tips belong to the trick: whoever changes one changes the other.
      // Rooted to the spot: arrows belong into its open mouth, and they shoot its acorns out of the air. Then it tears
      // its roots out and runs into walls.
      treant: {
        ...BOSS, size: 24, health: 12,
        phases: [
          {
            speed: 0, chaseSpeed: 0, throws: true, shots: 3, windupSeconds: 1.7, restSeconds: 1, walkSeconds: 0.3,
            rounds: 3, outburst: { kind: 'rain', warnSeconds: 0.9, beats: 6, beatSeconds: 0.5 },
            onlyBy: 'arrow', onlyWhile: 'windup', onlyTowards: 'up',
            tips: [
              'Macht nichts! Schau mal: Beim Ausholen reißt er den Mund weit auf.',
              'Nimm {bow} Stell dich vor ihn und schieß ihm in den Mund!',
            ],
          },
          {
            movement: 'straight', chaseSpeed: 100, windupSeconds: 1, walkSeconds: 4, opensBy: 'crash', openSeconds: 2.6, rounds: 2,
            tips: [
              'Jetzt rennt er immer geradeaus. Bremsen kann er nicht!',
              'Stell dich vor eine Wand und lauf weg! Rumms, dann schlag zu.',
            ],
          },
        ],
      },
      // A castle of sand with a wooden gate. Once fire has burnt the gate, blows get inside. Then it falls into heaps
      // with flags, and fire has to burn all of them.
      golem: {
        ...BOSS, size: 24, health: 12,
        phases: [
          {
            chaseSpeed: 34, walkSeconds: 1.2, opensBy: 'fire', openSeconds: 3,
            rounds: 2, outburst: { kind: 'volley', warnSeconds: 0.9, beats: 3, beatSeconds: 1 },
            tips: [
              'Schau auf ihr Tor! Es ist aus Holz. Was brennt wohl gut?',
              'Verbrenn das Tor mit {fire} Dann schlag zu!',
            ],
          },
          {
            opensBy: 'fire', heaps: { count: 3, reach: { x: 66, y: 17 }, size: 20, speed: 92, slideSeconds: 1.1, restSeconds: 0.8 },
            rounds: 2, outburst: { kind: 'whirl', warnSeconds: 1.2, beats: 1, beatSeconds: 3.2 },
            tips: [
              'Schau mal: Jeder Haufen hat eine Fahne aus Stoff!',
              'Nimm {fire} und verbrenn alle drei Fahnen!',
            ],
          },
        ],
      },
      // Three balls of snow. The hook pulls out one after the other, blows only count at the loose one. What is left
      // rolls around until it gets dizzy.
      yeti: {
        ...BOSS, size: 24, health: 12,
        phases: [
          {
            speed: 0, chaseSpeed: 0, throws: true, windupSeconds: 1.1, opensBy: 'hook',
            balls: { waitSeconds: 2.4, rollSpeed: 64 },
            rounds: 2, outburst: {
              kind: 'hop', warnSeconds: 0.9, beats: 3, beatSeconds: 1.1, spots: [{ x: -56, y: -6 }, { x: 56, y: -6 }, { x: 0, y: 0 }],
            },
            tips: [
              'Schau auf seine Kugeln! Die sitzen ganz locker.',
              'Zieh mit {hook} eine Kugel zu dir! Hau drauf, bevor sie wegrollt.',
            ],
          },
          {
            movement: 'roll', chaseSpeed: 96, walkSeconds: 3.4, opensBy: 'hook', openSeconds: 2.6, rounds: 2, getsDizzy: true,
            tips: [
              'Er rollt und rollt. Davon wird ihm bestimmt schwindlig!',
              'Weich ihm aus, bis er Sterne sieht. Dann schlag zu!',
            ],
          },
        ],
      },
      // Lives in a treasure chest. It sees nothing with a pot over its eyes. Without its chest it hides below one of
      // three others and shuffles them.
      hermit: {
        ...BOSS, size: 22, health: 12,
        phases: [
          {
            movement: 'sideways', chaseSpeed: 46, walkSeconds: 1, opensBy: 'pot', openSeconds: 3.4,
            rounds: 2, outburst: { kind: 'slide', warnSeconds: 0.9, beats: 1, beatSeconds: 3.2, speed: 120 },
            tips: [
              'Ihre Truhe ist zu hart. Aber schau mal, was für große Augen!',
              'Heb {pot} auf und wirf! Sitzt sie auf den Augen, schlag zu!',
            ],
          },
          {
            chaseSpeed: 90, restSeconds: 0.9, windupSeconds: 0.9, throws: true, shots: 3, opensBy: 'pot', openSeconds: 3.4, rounds: 2,
            cups: { count: 3, gap: 42, swaps: 4, swapSeconds: 0.7, waitSeconds: 6 },
            tips: [
              'Lass die Truhe mit der Krabbe nicht aus den Augen!',
              'Hau auf die richtige Truhe! Oder wirf {pot}, wenn sie spuckt.',
            ],
          },
        ],
      },
      // Sits in a cart between glowing coal and rushes from tunnel to tunnel. A bomb on the rails stops it. Later it
      // has fallen out of its cart, is hungry for coal and swallows whatever lies in front of it.
      engine: {
        ...BOSS, size: 24, health: 18, isHot: true,
        phases: [
          {
            chaseSpeed: 130, windupSeconds: 1.4, opensBy: 'bomb', openSeconds: 3.4, rounds: 3,
            train: {
              cartsAhead: 1, cartsBehind: 1, gap: 31, awaySeconds: 1.6,
              tunnels: [{ x: -80, y: -20 }, { x: 0, y: -84 }, { x: 96, y: -20 }],
            },
            tips: [
              'Hörst du es pfeifen? Schau, aus welchem Tunnel sie kommt!',
              'Leg {bombs} auf die Schienen und geh weg! Dann schlag zu.',
            ],
          },
          {
            chaseSpeed: 92, walkSeconds: 1.6, restSeconds: 1.1, windupSeconds: 1.1, opensBy: 'bomb', openSeconds: 3, eatsBombs: true,
            rounds: 3, outburst: { kind: 'ring', warnSeconds: 1, beats: 2, beatSeconds: 1.1 },
            tips: [
              'Ohne Kohle hat sie Hunger! Jetzt frisst sie alles, was vor ihr liegt.',
              'Rennt sie los, leg ihr {bombs} vor die Nase! Dann schlag zu.',
            ],
          },
        ],
      },
      // Keeps her place. Only her own spell, thrown back by the mirror, does anything to her. Later one has to find
      // her among her mirror images first and turn towards her.
      witch: {
        ...BOSS, size: 18, health: 4, speed: 0, chaseSpeed: 0, restSeconds: 1.2, throws: true, shotRange: 200, onlyBy: 'shot',
        // In the second phase she rests until her spell could have come back.
        phases: [
          {
            tips: [
              'Ihr Zauber ist stark. Was, wenn er zu ihr zurückfliegt?',
              'Schau sie an und bleib stehen. {mirror} wirft den Zauber zurück!',
            ],
          },
          {
            restSeconds: 1.4, walkSeconds: 0.1, blinks: [{ x: -40, y: -80 }, { x: 40, y: -80 }, { x: -56, y: 48 }, { x: 56, y: 48 }],
            tips: [
              'So viele Hexen! Nur über der echten steht ein Ausrufezeichen.',
              'Such das Ausrufezeichen und dreh dich hin! {mirror} hilft dir.',
            ],
          },
        ],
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
  costumes: {
    lootReach: 56,
    lootSpeed: 130,
    armorSeconds: 20,
    alertness: 0.5,
    // Two tiles and a half, so that a group falls into it.
    spellRadius: 44,
  },
  collecting: {
    weights: { common: 6, uncommon: 3, rare: 1.5 },
    missingFactor: 2,
    prices: { common: 1, uncommon: 2, rare: 5 },
    firstCatchCoins: 3,
  },
  fishing: {
    castTiles: 3,
    castSeconds: 0.45,
    waitSeconds: [1.5, 4],
    nibbleSeconds: 0.7,
    // Enough time for a child that is still looking for the key.
    biteSeconds: 1.6,
    escapeSeconds: 0.8,
    showSeconds: 1,
    handSeconds: 0.35,
  },
  insects: {
    count: [2, 4],
    tilesPerInsect: 90,
    arrivalSeconds: 10,
    arrivalDistance: 96,
    restSeconds: [2.5, 6],
    flight: [32, 80],
    // Slower than the player in any case.
    speed: 36,
    fleeSpeed: 64,
    bend: [0.18, 0.4],
    perchChance: 0.7,
    curiosity: 0.6,
    // The net reaches common ones before they notice. Rare ones want somebody who stops when they twitch.
    shyness: {
      common: { distance: 14, hesitateSeconds: 0.8 },
      uncommon: { distance: 34, hesitateSeconds: 0.55 },
      rare: { distance: 56, hesitateSeconds: 0.4 },
    },
    size: 14,
    net: { seconds: 0.35, liftSeconds: 0.2, reach: 30, width: 34, showSeconds: 1 },
  },
  breaking: { throwSpeed: 170, throwRange: 72, throwSize: 10, lootChance: { bush: 0.3, grass: 0.12, pot: 0.5, crate: 0.5, withered: 0.1, icicle: 0.1 } },
  fall: { fallSeconds: 0.7, dropSeconds: 0.35, crackSeconds: 0.45 },
  roaming: { speed: 26, radius: 2, restSeconds: 1.8 },
  hens: {
    size: 12,
    restSeconds: [1.2, 3.5],
    walkSeconds: [0.5, 1.2],
    speed: 20,
    hurrySpeed: 60,
    // Slower than the player, so that a child catches up with them.
    fleeSpeed: 72,
    radius: 40,
    shyness: 20,
    fleeSeconds: 1.1,
    graceSeconds: 0.5,
    patience: 6,
    flock: { seconds: 7, delaySeconds: 0.8, everySeconds: 0.14, speed: 135, distance: 170, spread: 60, restSeconds: 1 },
  },
  // One tile beside the basin.
  spring: { reach: 56, seconds: 0.5 },
  talk: { reach: 26, width: 18, holdSeconds: 0.4, tipSeconds: 1.5 },
  puzzle: { pushSeconds: 0.25, panSpeed: 400, panSeconds: [0.5, 1.2], holdSeconds: 0.9 },
};
