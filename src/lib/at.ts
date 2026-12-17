/**
 * Reads an index that the caller knows is in range, and fails loudly if it
 * isn't. Puzzle grids are fixed-size, so an out-of-range read is a bug, never
 * a case to handle.
 */
export function at<T>(items: readonly T[], index: number): T {
  const item = items[index];
  if (item === undefined) throw new RangeError(`Index ${index} is out of range (${items.length})`);
  return item;
}
