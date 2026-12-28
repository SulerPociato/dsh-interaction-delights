import { localDateKey } from './habits.js'
export const LEDGER_KEY = 'dsh-interaction-delights:receipts:v1'
const fields = [
  'turns',
  'tools',
  'errors',
  'agents',
  'done',
  'aborted',
  'failed',
  'tokens',
  'samples',
  'missing',
  'ms',
  'timed',
  'eggs',
  'gaps',
]
function safe(n) {
  return Number.isSafeInteger(n) && n >= 0 ? n : 0
}
export function totals(source = {}) {
  return Object.fromEntries(fields.map((k) => [k, safe(source?.[k])]))
}
function add(target, delta) {
  for (const k of fields) target[k] += safe(delta[k])
}

export function contribution(event, since) {
  switch (event.kind) {
    case 'tool':
      return { tools: 1, errors: event.ok ? 0 : 1 }
    case 'crew':
      if (event.outcome === 'start') return { agents: 1 }
      if (event.outcome === 'done') return { done: 1 }
      return event.outcome === 'cancel' ? { aborted: 1 } : { failed: 1 }
    case 'usage':
      return event.tokens == null ? { missing: 1 } : { tokens: safe(event.tokens), samples: 1 }
    case 'turn':
      return {
        turns: 1,
        timed: event.duration == null ? 0 : 1,
        ms: Math.min(safe(event.duration), Math.max(0, event.at - since)),
      }
    case 'egg':
      return { eggs: 1 }
    case 'gap':
      return { gaps: 1 }
    default:
      return null
  }
}

function read(storage) {
  try {
    const data = JSON.parse(storage.getItem(LEDGER_KEY))
    const days = Object.entries(data?.days || {})
      .filter(([d]) => /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-35)
      .map(([d, row]) => [d, totals(row)])
    return {
      days: Object.fromEntries(days),
      boot: typeof data?.boot === 'string' ? data.boot : '',
      seq: safe(data?.seq),
    }
  } catch {
    return { days: {}, boot: '', seq: 0 }
  }
}

export function periodStart(scope, now) {
  const d = new Date(now)
  if (scope === 'week') d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  if (scope === 'month') d.setDate(1)
  return localDateKey(d)
}

// Daily totals are shared between windows. Session keys and live task states
// are kept in memory and are never written into a receipt or its PNG.
export function createLedger(storage, clock = Date.now) {
  const sessions = new Map()
  let state = read(storage),
    persistent = !!storage,
    enabled = false,
    since = 0,
    lastBoot = '',
    lastSeq = 0
  function setEnabled(value) {
    if (!!value !== enabled) {
      enabled = !!value
      since = clock()
    }
  }
  function save() {
    const dates = Object.keys(state.days).sort()
    for (const k of dates.slice(0, -35)) delete state.days[k]
    try {
      storage.setItem(LEDGER_KEY, JSON.stringify(state))
    } catch {
      persistent = false
    }
  }
  function collect(events, boot, seq) {
    if (!enabled || !events.length) return
    if (persistent) state = read(storage)
    const globalAfter = boot === state.boot ? state.seq : 0
    const localAfter = boot === lastBoot ? lastSeq : 0
    let changed = false
    for (const e of events) {
      if (!Number.isSafeInteger(e.at) || e.at < since || e.at > clock() + 60000) continue
      const delta = contribution(e, since)
      if (!delta) continue
      if (e.sessionId && (!boot || e.seq > localAfter)) {
        if (!sessions.has(e.sessionId)) sessions.set(e.sessionId, totals())
        if (sessions.size > 80) sessions.delete(sessions.keys().next().value)
        add(sessions.get(e.sessionId), delta)
      }
      if (boot && e.seq <= globalAfter) continue
      const day = localDateKey(new Date(e.at))
      add((state.days[day] ??= totals()), delta)
      changed = true
    }
    if (boot) {
      lastBoot = boot
      lastSeq = Math.max(localAfter, seq)
      state.boot = boot
      state.seq = Math.max(globalAfter, seq)
    }
    if (changed) save()
  }
  function summary(scope, sessionId, now = new Date(clock())) {
    if (scope === 'session') return totals(sessions.get(sessionId))
    if (persistent) state = read(storage)
    const start = periodStart(scope, now),
      end = localDateKey(now),
      row = totals()
    for (const [date, one] of Object.entries(state.days)) {
      if (date >= start && date <= end) add(row, one)
    }
    return row
  }
  function clear(local = true) {
    sessions.clear()
    since = clock()
    state = { days: {}, boot: lastBoot, seq: lastSeq }
    if (local) save()
  }
  return { setEnabled, collect, summary, clear, isPersistent: () => persistent }
}
