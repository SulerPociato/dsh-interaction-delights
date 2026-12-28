// Bounded by the number of effect types, never keyed by draft text.
export function canPlay(history, effect, seconds, now) {
  const previous = history.get(effect)
  if (seconds > 0 && previous !== undefined && now - previous < seconds * 1000) return false
  history.set(effect, now)
  return true
}
