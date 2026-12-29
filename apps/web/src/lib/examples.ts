/**
 * Testnet accounts behind "Use example". Each inner list is one kind of result, and the next pick
 * always comes from another list than the current one, so good and bad results both show up.
 */
export function nextExample(groups: string[][], current: string): string {
  const others = groups.filter((group) => !group.includes(current))
  const pool = others.length ? others : groups
  const group = pool[Math.floor(Math.random() * pool.length)]
  return group[Math.floor(Math.random() * group.length)]
}
