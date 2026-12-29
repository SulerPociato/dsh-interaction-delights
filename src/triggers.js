const TRIGGER_RE =
  /(?:^|[^\p{L}\p{M}\p{N}\p{Cf}_])(megacook|(?:swarm|zerg)[ \u00A0]it|tokens|hallucinate|ship[ \u00A0]it|context[ \u00A0]window|eureka|whale|d[\u00E9e]j[\u00E0a][ \u00A0]vu)$/iu
export const CHINESE = {
  下班了: 'lamp',
  再改一次: 'wrench',
  终于好了: 'firework',
  救命: 'buoy',
  别再改了: 'stop',
  摸鱼: 'fish',
  又报错了: 'bug',
  开工: 'coffee',
}
const RESERVED_TRIGGERS = new Set([
  'megacook',
  'swarm it',
  'zerg it',
  'tokens',
  'hallucinate',
  'ship it',
  'context window',
  'eureka',
  'whale',
  'deja vu',
])
function normalizeTriggerText(value) {
  return String(value || '')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function clampText(value, max) {
  return Array.from(String(value || '').trim())
    .slice(0, max)
    .join('')
}

function isValidCustomTrigger(value) {
  const raw = String(value || '')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!raw) return true
  if (Array.from(raw).length > 24) return false
  return !RESERVED_TRIGGERS.has(normalizeTriggerText(raw))
}
function personalTriggerAtEnd(text, trigger) {
  const raw = String(trigger || '')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!raw || !isValidCustomTrigger(raw) || text.length < raw.length) return null
  const start = text.length - raw.length
  const tail = text
    .slice(start)
    .replace(/\u00A0/g, ' ')
    .toLowerCase()
  if (tail !== raw.toLowerCase()) return null
  if (start > 0 && /[\p{L}\p{M}\p{N}\p{Cf}_]/u.test(text[start - 1])) return null
  return { token: text.slice(start), kind: 'personal', start }
}

function triggerAtEnd(text, customTrigger, packs = [], chinese = CHINESE) {
  const match = TRIGGER_RE.exec(text)
  if (!match) {
    // Preserve custom triggers created before the Chinese vocabulary shipped.
    const personal = personalTriggerAtEnd(text, customTrigger)
    if (personal) return personal
    for (const [token, kind] of Object.entries(chinese)) {
      if (text.endsWith(token)) return { token, kind, start: text.length - token.length }
    }
    for (const pack of packs) {
      if (!pack.enabled) continue
      for (const item of pack.effects) {
        const hit = personalTriggerAtEnd(text, item.trigger)
        if (hit)
          return {
            ...hit,
            kind: item.effect,
            pack: pack.id,
            stamp: item.stamp,
            tone: item.tone,
            ...(item.captions ? { captions: item.captions } : {}),
          }
      }
    }
    return null
  }
  const token = match[1]
  const normalized = token
    .toLowerCase()
    .replace(/\u00A0/g, ' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
  const kinds = {
    megacook: 'megacook',
    'swarm it': 'swarm',
    'zerg it': 'zerg',
    tokens: 'tokens',
    hallucinate: 'hallucinate',
    'ship it': 'ship',
    'context window': 'window',
    eureka: 'eureka',
    whale: 'whale',
    'deja vu': 'deja',
  }
  const kind = kinds[normalized]
  if (!kind) return personalTriggerAtEnd(text, customTrigger)
  return {
    token,
    kind,
    start: text.length - token.length,
  }
}
export { isValidCustomTrigger, clampText, normalizeTriggerText, personalTriggerAtEnd, triggerAtEnd }
