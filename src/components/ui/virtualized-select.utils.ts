/**
 * Find the next enabled option for a list navigation key, wrapping arrow navigation.
 * @param options Options in their displayed order.
 * @param activeIndex Current index, or -1 when no option is active.
 * @param key Keyboard navigation key.
 * @returns The next enabled index, or -1 when none exists.
 */
export function getNextEnabledOptionIndex(
  options: readonly { disabled?: boolean }[],
  activeIndex: number,
  key: string,
): number {
  const indices = options?.flatMap((option, index) => (option?.disabled ? [] : [index])) ?? [];
  const position = indices.indexOf(activeIndex);
  switch (key) {
    case "Home":
      return indices[0] ?? -1;
    case "End":
      return indices[indices.length - 1] ?? -1;
    case "ArrowUp":
      return indices[position > 0 ? position - 1 : indices.length - 1] ?? -1;
    case "ArrowDown":
      return indices[(position + 1) % indices.length] ?? -1;
    default:
      return activeIndex;
  }
}
