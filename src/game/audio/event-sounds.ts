import type { SoundName } from '../../content/audio';
import type { GameEvent } from '../../core/state';

/** Welche Klänge zu einem Ereignis gehören. */
export function soundsFor(event: GameEvent): readonly SoundName[] {
  switch (event.type) {
    case 'sword-swung':
      return ['sword1'];
    case 'arrow-shot':
      return ['bow'];
    case 'arrow-stopped':
      return ['arrowStopped'];
    case 'monster-alerted':
      return [event.kind];
    case 'monster-hit':
      return ['monsterHit'];
    case 'monster-defeated':
      return ['monsterDefeated'];
    case 'player-hurt':
      return ['playerHurt'];
    case 'player-fainted':
      return ['playerFainted'];
    case 'coin-collected':
      return ['coin'];
    case 'heart-collected':
      return ['heart'];
    case 'lever-pulled':
      return ['lever'];
    case 'block-pushed':
      return ['block'];
    case 'gate-opened':
      // Eine Schlosstür klackt, gelöste Rätsel und geräumte Räume klingen nach Erfolg.
      return event.by === 'key' ? ['lock', 'gate'] : ['gate', 'solved'];
    case 'chest-opened':
      return [({ coins: 'coins', key: 'key', heart: 'fullHeart' } as const)[event.content.kind]];
    case 'door-used':
      return ['door'];
    case 'goods-collected':
      return ['goods'];
    case 'talk-started':
      return ['talk'];
    case 'quest-solved':
      return ['reward'];
  }
}
