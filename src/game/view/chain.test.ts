import { describe, expect, it } from 'vitest';
import { chainLinks, LINK_LENGTH } from './chain';

const GRIP = 9;

describe('chainLinks', () => {
  it('leaves no gap between hook, links and grip at any distance', () => {
    for (let reach = 20; reach <= 112; reach++) {
      const links = chainLinks(reach, GRIP);
      // The shank reaches back 5 pixels from the middle of the hook.
      expect(reach - 5 - ((links[0] ?? 0) + LINK_LENGTH / 2)).toBeLessThanOrEqual(0);
      links.slice(1).forEach((link, index) => {
        expect((links[index] ?? 0) - link).toBe(LINK_LENGTH);
      });
      expect((links.at(-1) ?? reach) - LINK_LENGTH / 2).toBeLessThanOrEqual(GRIP);
    }
  });

  it('never sticks out behind the grip', () => {
    for (let reach = 0; reach <= 112; reach++) {
      chainLinks(reach, GRIP).forEach((link) => {
        expect(link + LINK_LENGTH / 2).toBeGreaterThan(GRIP);
      });
    }
  });

  it('shows no link while the hook is still at the grip', () => {
    expect(chainLinks(7, GRIP)).toEqual([]);
  });
});
