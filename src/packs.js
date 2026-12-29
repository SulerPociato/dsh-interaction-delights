import { CHINESE, normalizeTriggerText, triggerAtEnd, personalTriggerAtEnd } from './triggers.js'

export const MAX_BYTES = 16384
export const MAX_PACKS = 8
export const effects = new Set([
  'ship',
  'tokens',
  'swarm',
  'zerg',
  'megacook',
  'hallucinate',
  'window',
  'eureka',
  'whale',
  'deja',
  'personal',
  ...Object.values(CHINESE),
])
const tones = ['classic', 'green', 'blue', 'amber']
function fields(value, allowed) {
  return (
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).every((k) => allowed.includes(k))
  )
}
function text(value, max) {
  return (
    typeof value === 'string' &&
    value.trim() &&
    value.trim() === value &&
    Array.from(value).length <= max &&
    !/[\p{Cc}\p{Cf}\p{Cs}<>]/u.test(value)
  )
}

export function parsePack(raw, installed = [], customTrigger = '') {
  if (installed.length >= MAX_PACKS) throw Error('limit')
  return validatePack(raw, installed, customTrigger)
}

// Community validation is independent of the per-device installation limit.
export function validatePack(raw, installed = [], customTrigger = '') {
  if (
    !fields(raw, ['id', 'name', 'version', 'license', 'author', 'effects']) ||
    !text(raw.id, 48) ||
    !/^[a-z0-9]+(?:[.-][a-z0-9]+)+$/.test(raw.id) ||
    !text(raw.name, 30) ||
    !text(raw.version, 20) ||
    !/^\d+\.\d+\.\d+$/.test(raw.version) ||
    !text(raw.author, 32) ||
    !text(raw.license, 32) ||
    !Array.isArray(raw.effects) ||
    !raw.effects.length ||
    raw.effects.length > 12
  )
    throw Error('invalid')
  if (installed.some((p) => p.id === raw.id)) throw Error('duplicate')
  const seen = installed.flatMap((p) => p.effects.map((e) => e.trigger))
  if (customTrigger) seen.push(customTrigger)
  const list = raw.effects.map((item) => {
    const badge = item?.effect === 'personal'
    const captions = item?.captions
    const extended = captions !== undefined
    if (
      extended &&
      (!Array.isArray(captions) ||
        !captions.length ||
        captions.length > (badge ? 5 : 6) ||
        !captions.every((line) => text(line, 12)) ||
        !tones.includes(item.tone))
    )
      throw Error('invalid')
    if (
      !fields(item, [
        'trigger',
        'effect',
        ...(badge ? ['stamp', 'tone'] : []),
        ...(extended ? ['captions', 'tone'] : []),
      ]) ||
      !text(item.trigger, 24) ||
      /\s{2}|\u00a0/u.test(item.trigger) ||
      !effects.has(item.effect) ||
      (badge && (!text(item.stamp, 12) || !tones.includes(item.tone)))
    )
      throw Error('invalid')
    const word = item.trigger
    if (
      triggerAtEnd(word, '') ||
      !personalTriggerAtEnd(word, word) ||
      seen.some(
        (t) =>
          normalizeTriggerText(t) === normalizeTriggerText(word) ||
          personalTriggerAtEnd(t, word) ||
          personalTriggerAtEnd(word, t),
      )
    )
      throw Error('conflict')
    seen.push(word)
    return { ...item }
  })
  return { ...raw, effects: list }
}

// Never trust a previous localStorage write. Validate each pack independently.
export function sanitizePacks(value, customTrigger) {
  const result = []
  if (Array.isArray(value))
    for (const item of value.slice(0, MAX_PACKS)) {
      try {
        const { enabled, ...manifest } = item
        result.push({ ...parsePack(manifest, result, customTrigger), enabled: enabled === true })
      } catch {
        /* Skip a corrupt entry, leaving other packs usable. */
      }
    }
  return result
}
