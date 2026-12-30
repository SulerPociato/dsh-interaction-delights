import { journalEvent } from './growth.js'
import { createLedger, LEDGER_KEY } from './ledger.js'

import { workFacts, DONE_MS } from './work-board.js'

export function crewFor(data, sessionId, now) {
  if (!sessionId) return []
  const active = (data?.crew || []).filter((m) => m.sessionId === sessionId)
  const finished = (data?.recent || []).filter(
    (e) =>
      e.kind === 'crew' &&
      e.sessionId === sessionId &&
      e.outcome !== 'start' &&
      e.at > now - 4200 &&
      !active.some((m) => m.key === e.key),
  )
  return [...active, ...finished]
}

export function companionState(data, sessionId, now) {
  if (!sessionId) return 'idle'
  const phase = data?.driving?.find((pair) => pair[0] === sessionId)?.[1]
  if (phase === 'tool' || phase === 'thinking') return phase
  // A tool result, a subagent return and a driver going idle are not turn boundaries.
  const end = data?.recent?.findLast(
    (e) => e.kind === 'turn' && e.sessionId === sessionId && now - e.at < 3600,
  )
  return end?.outcome || 'idle'
}

export function createActivity({ useState, useEffect }, store, win) {
  let storage
  try {
    storage = win.localStorage
  } catch {}
  const ledger = createLedger(storage)
  let journalSince = null
  const subscribers = new Set()
  const wakeListeners = new Set()
  let wakeReady = false
  function bindStatus(status) {
    if (!status?.subscribe) return
    const off = status.subscribe(() => {
      for (const fn of wakeListeners) fn()
    })
    wakeReady = true
    return () => {
      wakeReady = false
      off()
      for (const fn of wakeListeners) fn()
    }
  }
  let cue = null,
    cueTimer,
    cueSerial = 0
  let snapshot = null,
    revision = 0,
    checkOut = null,
    promptTime = 0,
    tick
  const signal = () => {
    revision++
    for (const fn of subscribers) fn(revision)
  }
  function useActivity() {
    const [, update] = useState(0)
    useEffect(() => {
      subscribers.add(update)
      update(revision)
      return () => subscribers.delete(update)
    }, [])
    return { snapshot, checkOut, promptTime, cue }
  }
  function setTracking() {
    const s = store.getSettings()
    if (!s.trackHabits || s.quiet || win.document.hidden) journalSince = null
    else journalSince ??= Date.now()
    ledger.setEnabled(s.receiptStats && !s.quiet && !win.document.hidden)
  }
  function accept(data, previous) {
    const now = Date.now()
    const boot = data.boot || 'legacy'
    const facts = workFacts(data, snapshot?.boot === boot ? snapshot.work : [], now)
    const events =
      previous === null ? [] : (data.recent || []).filter((e) => e.seq > previous && e.seq <= data.seq)
    if (events.length && events[0].seq > previous + 1)
      events.unshift({ kind: 'gap', seq: events[0].seq - 1, at: now })
    setTracking()
    ledger.collect(events, boot, data.seq)
    if (journalSince !== null) {
      for (const e of events)
        for (const kind of journalEvent(e, journalSince)) store.recordHabit(kind, null, new Date(e.at))
    }
    if (
      !data.version &&
      snapshot?.boot === boot &&
      snapshot.seq === data.seq &&
      JSON.stringify(snapshot.driving) === JSON.stringify(data.driving) &&
      JSON.stringify(snapshot.work) === JSON.stringify(facts)
    )
      return
    // The initial snapshot restores active children only. Old end states
    // shouldn't play again when a tab becomes visible.
    const recent =
      previous === null
        ? []
        : [...(snapshot?.recent || []), ...events].filter((e) => now - e.at < 4500).slice(-64)
    snapshot = {
      boot,
      reports: data.reports,
      seq: data.seq,
      crew: data.crew || [],
      driving: data.driving || [],
      recent,
      work: facts,
    }
    signal()
    win.clearTimeout(tick)
    function expire() {
      if (!snapshot) return
      const ttl = (e) => (e.kind === 'crew' ? 4200 : e.kind === 'tool' ? 2200 : 3600)
      const ages = snapshot.recent.map((e) => e.at + ttl(e) - Date.now())
      for (const item of snapshot.work) if (item.end != null) ages.push(item.end + DONE_MS - Date.now())
      if (!ages.length) return
      tick = win.setTimeout(
        () => {
          if (!snapshot) return
          snapshot = {
            ...snapshot,
            work: snapshot.work.filter((item) => item.end == null || item.end + DONE_MS > Date.now()),
            recent: snapshot.recent.filter((e) => e.at + ttl(e) > Date.now()),
          }
          signal()
          expire()
        },
        Math.max(1, Math.min(...ages) + 5),
      )
    }
    expire()
  }
  function dismiss() {
    checkOut = null
    promptTime = 0
    signal()
  }
  function cancelCue(id) {
    if (!cue || cue.sessionId !== id) return
    win.clearTimeout(cueTimer)
    cue = null
    signal()
  }
  function reset() {
    win.clearTimeout(cueTimer)
    cue = null
    ledger.setEnabled(false)
    journalSince = null
    checkOut = null
    promptTime = 0
    win.clearTimeout(tick)
    snapshot = null
    signal()
  }
  function trigger(sessionId, kind, scene, duration) {
    win.clearTimeout(cueTimer)
    cue = null
    if (scene?.motion && store.getSettings().companion && !win.document.hidden) {
      cue = { sessionId, serial: ++cueSerial, motion: scene.motion, wear: scene.wear }
      cueTimer = win.setTimeout(() => cancelCue(sessionId), duration)
    }
    setTracking()
    ledger.collect([{ kind: 'egg', sessionId, at: Date.now() }])
    if (kind === 'lamp' && !win.document.hidden) {
      checkOut = sessionId
      promptTime = Date.now()
    }
    signal()
  }
  function sync(e) {
    if (e.key !== LEDGER_KEY && e.key !== null) return
    try {
      if (!Object.keys(JSON.parse(e.newValue || '{}').days || {}).length) ledger.clear(false)
    } catch {}
    signal()
  }
  function resetJournalClock() {
    journalSince = null
    setTracking()
  }
  return {
    ledger,
    offline() {
      if (!snapshot?.work?.length) return
      snapshot = { ...snapshot, work: [] }
      signal()
    },
    bindStatus,
    get wakeReady() {
      return wakeReady
    },
    onWake(fn) {
      wakeListeners.add(fn)
      return () => wakeListeners.delete(fn)
    },
    resetJournalClock,
    cancelCue,
    trigger,
    dismiss,
    accept,
    reset,
    setTracking,
    useActivity,
    signal,
    sync,
  }
}
