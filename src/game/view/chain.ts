/** Pixels from one link to the next. Each is exactly that long, so the chain has no gaps. */
export const LINK_LENGTH = 6;
/** From the middle of the hook back to the link whose outline meets the end of the shank. */
const SHANK = 7;

/**
 * Distances from the hand at which links sit while the hook is `reach` away. They hang on the hook and
 * move with it, the last one slips into the grip that ends at `grip`.
 */
export function chainLinks(reach: number, grip: number): number[] {
  const links: number[] = [];
  for (let at = reach - SHANK; at + LINK_LENGTH / 2 > grip; at -= LINK_LENGTH) links.push(at);
  return links;
}
