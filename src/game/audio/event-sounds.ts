import type { SoundName } from '../../content/audio';
import type { GameEvent } from '../../core/state';

const DEED_SOUNDS = {
  talk: [],
  visit: [],
  wake: ['solved'],
  // The fanfare belongs to the heart container that is left behind.
  victory: ['solved'],
  curse: ['blast'],
} as const satisfies Record<Extract<GameEvent, { type: 'deed-done' }>['how'], readonly SoundName[]>;

/** Which sounds belong to an event. */
export function soundsFor(event: GameEvent): readonly SoundName[] {
  switch (event.type) {
    case 'weapon-swung':
      return ['sword1'];
    case 'arrow-shot':
      return ['bow'];
    case 'arrow-stopped':
      return ['arrowStopped'];
    case 'monster-alerted':
      return [event.kind];
    case 'monster-hit':
      return ['monsterHit'];
    case 'boss-opened':
      return ['crumble', 'solved'];
    case 'boss-changed':
      return [event.kind, 'blast'];
    case 'blow-blocked':
      return ['clang'];
    case 'monster-crumbled':
      return ['crumble'];
    case 'monster-defeated':
      return ['monsterDefeated'];
    case 'monster-mastered':
      return ['reward'];
    case 'player-hurt':
      return ['playerHurt'];
    case 'player-fainted':
      return ['playerFainted'];
    case 'coin-collected':
      return ['coin'];
    case 'heart-collected':
      return ['heart'];
    case 'object-broken':
      if (event.kind === 'crate') return ['crack'];
      return [event.kind === 'pot' || event.kind === 'icicle' ? 'shatter' : 'rustle'];
    case 'boomerang-thrown':
      return ['bow'];
    case 'boomerang-bounced':
      return ['arrowStopped'];
    case 'boomerang-caught':
      return ['lift'];
    case 'scene-lit':
    case 'lantern-flashed':
      return ['fire'];
    case 'hook-shot':
      return ['bow'];
    case 'hook-caught':
      return ['lock'];
    case 'shot-returned':
    case 'hook-bounced':
      return ['arrowStopped'];
    // Clack, and the mouth is shut.
    case 'bomb-eaten':
      return ['clang'];
    case 'heap-glazed':
      return ['solved'];
    case 'ball-burst':
    case 'shot-downed':
      return ['rustle'];
    case 'cups-placed':
      return ['lift'];
    case 'cup-opened':
    case 'glass-burst':
      return ['shatter'];
    case 'bomb-placed':
      return ['lift'];
    case 'bomb-burst':
      return ['blast'];
    case 'obstacle-cleared':
      return ({ boulder: ['shatter', 'solved'], boards: ['crack', 'solved'], peg: ['block'], 'notched-tree': ['crack', 'block', 'solved'] } as const)[event.kind];
    case 'pot-lifted':
      return ['lift'];
    case 'pot-thrown':
      return ['sword1'];
    case 'lever-pulled':
      return ['lever'];
    case 'vane-turned':
      return ['creak'];
    case 'hen-teased':
    case 'hen-bumped':
      return ['cluck1'];
    case 'flock-called':
      return ['crow'];
    case 'block-pushed':
      return ['block'];
    case 'gate-opened':
      // A key door clicks, solved puzzles and cleared rooms have a little tune of their own.
      return event.by === 'key' ? ['lock', 'gate'] : ['gate', 'puzzle'];
    case 'chest-opened':
      return [({ coins: 'coins', key: 'key', heart: 'fullHeart', container: 'reward', gear: 'reward', costume: 'reward' } as const)[event.content.kind]];
    case 'shot-thrown':
      return ['sword1'];
    case 'shot-stopped':
      return [];
    case 'shield-blocked':
      return [event.shield === 'wood' ? 'arrowStopped' : 'clang'];
    case 'shield-burned':
      return ['fire'];
    case 'gear-found':
      return ['reward'];
    case 'costume-changed':
    case 'gear-equipped':
      return ['lift'];
    case 'costume-completed':
      // After the sound of the piece itself.
      return ['puzzle'];
    case 'armor-held':
      return ['clang'];
    case 'armor-ready':
      return ['lift'];
    case 'spell-spread':
      return [];
    case 'ware-bought':
      return ['coins', 'reward'];
    case 'ware-refused':
      return ['block'];
    case 'spell-cast':
      return [event.staff];
    case 'spell-ended':
      return event.staff === 'fire' ? ['blast'] : [];
    case 'crystal-lit':
    case 'torch-lit':
      return ['lever'];
    case 'monster-bound':
      return [event.by === 'ice' ? 'floe' : 'rustle'];
    case 'player-splashed':
      return ['splash'];
    case 'water-frozen':
      return ['floe'];
    case 'bush-grown':
      return ['rustle'];
    case 'trophy-collected':
      return ['reward'];
    case 'portal-opened':
      return ['floe'];
    case 'portal-used':
      return ['ice'];
    case 'door-used':
    case 'stairs-used':
      return ['door'];
    case 'floor-cracked':
      return ['crack'];
    case 'player-fell':
      return ['fall'];
    case 'player-landed':
      // A room further down is a discovery, not a mistake.
      return event.from === 'water' ? [] : [event.from === 'above' ? 'block' : 'playerHurt'];
    case 'goods-collected':
      return [event.kind === 'key' ? 'key' : 'goods'];
    case 'talk-started':
      return ['talk'];
    case 'deed-done':
      return DEED_SOUNDS[event.how];
    case 'quest-solved':
    case 'collection-rewarded':
      return ['reward'];
    case 'rod-cast':
    case 'rod-swung':
    case 'net-swung':
      return ['sword1'];
    case 'float-landed':
      return ['goods'];
    case 'float-nudged':
      return [];
    case 'fish-bit':
      return ['splash'];
    case 'fish-escaped':
      return [];
    case 'line-pulled-in':
      return ['lift'];
    case 'species-caught':
      return event.isNew ? ['solved'] : ['goods'];
    case 'basket-sold':
      return ['coins'];
  }
}
