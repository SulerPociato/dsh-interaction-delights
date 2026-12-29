import { canPlay } from './cooldown.js'
import { languageOf } from './locale.js'
import { durationScale } from './store.js'
import { growthEggs } from './growth.js'
import { runtimePulseText, watchRuntime, visiblePulses } from './runtime.js'
const CONFETTI_COLORS = ['#ff6b6b', '#ffb84d', '#4d6bfe', '#3ec1a6', '#b06bff', '#ff8fc7']

// A click on a turn-tail seal crosses from the session-scoped slot to the
// root-scoped overlay through this tiny in-module bus.
const celebration = (() => {
  const listeners = new Set()
  let serial = 0
  return {
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    replay(sessionId, seq) {
      const event = { type: 'replay', id: ++serial, sessionId, seq }
      for (const listener of [...listeners]) {
        try {
          listener(event)
        } catch {}
      }
    },
  }
})()
export function createOverlay(
  { createElement: h, Fragment, useState, useRef, useEffect },
  { useDelightSettings, useDelightHabits, getSettings, observeStorage, activity },
  getSession,
) {
  function ConfettiLayer({ burst, scale }) {
    const seed = Number(burst.id) || 1
    const factor = Number(scale) > 0 ? Number(scale) : 1
    return h(
      'div',
      { className: 'dshd-burst' },
      Array.from({ length: 18 }, (_, index) => {
        const value = (seed * 37 + index * 61 + 13) % 997
        const style = {
          '--dshd-x': (value % 94) + 3 + 'vw',
          '--dshd-drift': ((value * 13) % 19) - 9 + 'vw',
          '--dshd-delay': Math.round((index % 5) * 55 * factor) + 'ms',
          '--dshd-dur': Math.round((1250 + ((value * 7) % 550)) * factor) + 'ms',
          '--dshd-spin': ((value * 29) % 900) + 360 + 'deg',
          '--dshd-color': CONFETTI_COLORS[(index + seed) % CONFETTI_COLORS.length],
        }
        return h('i', {
          key: index,
          className: 'dshd-confetti',
          'data-shape': ['bar', 'dot', 'bar', 'diamond'][index % 4],
          style,
        })
      }),
    )
  }
  function FrameDelights({ locale }) {
    useEffect(observeStorage, [])
    const settings = useDelightSettings()
    const { journal } = useDelightHabits()
    const seen = useRef(journal)
    const [awards, setAwards] = useState([])
    useEffect(() => {
      const fresh = growthEggs.filter((e) => journal.earned[e.id] && !seen.current.earned[e.id])
      seen.current = journal
      if (!settings.trackHabits || settings.quiet || !Object.keys(journal.earned).length) setAwards([])
      else if (fresh.length && !document.hidden) setAwards(fresh)
    }, [journal, settings.trackHabits, settings.quiet])
    useEffect(() => {
      if (!awards.length) return
      const timer = setTimeout(() => setAwards([]), 3500)
      return () => clearTimeout(timer)
    }, [awards])
    useEffect(() => {
      window.addEventListener('storage', activity.sync)
      return () => window.removeEventListener('storage', activity.sync)
    }, [])
    useEffect(() => activity.setTracking(), [settings.receiptStats, settings.quiet, settings.trackHabits])
    const [bursts, setBursts] = useState([])
    const [pulses, setPulses] = useState([])
    const timers = useRef(new Set())
    const lastPlay = useRef(new Map())
    const serial = useRef(0)

    useEffect(() => {
      const unsubscribe = celebration.subscribe((event) => {
        if (getSettings().quiet || !getSettings().confetti) return
        if (!canPlay(lastPlay.current, 'confetti', getSettings().cooldown, performance.now())) return
        const scale = durationScale(getSettings())
        const id = ++serial.current + '-' + event.id
        setBursts((previous) => [...previous.slice(-2), { id, event, scale }])
        const timer = window.setTimeout(
          () => {
            timers.current.delete(timer)
            setBursts((previous) => previous.filter((burst) => burst.id !== id))
          },
          Math.round(1900 * scale),
        )
        timers.current.add(timer)
      })
      return () => {
        unsubscribe()
        for (const timer of timers.current) window.clearTimeout(timer)
        timers.current.clear()
      }
    }, [])

    useEffect(() => {
      if (settings.quiet || !settings.confetti) setBursts([])
    }, [settings.quiet, settings.confetti])

    useEffect(() => {
      setPulses([])
      if (
        settings.quiet ||
        !(settings.pulses || settings.companion || settings.receiptStats || settings.trackHabits)
      )
        return
      const addPulse = (event) => {
        if (getSettings().quiet || !getSettings().pulses) return
        const baseLifetime = event && event.ok === false ? 6000 : 2400
        const lifetime = Math.round(baseLifetime * durationScale(getSettings()))
        const id = 'p' + ++serial.current
        setPulses((previous) => visiblePulses(previous, { id, event, lifetime }))
        const timer = window.setTimeout(() => {
          timers.current.delete(timer)
          setPulses((previous) => previous.filter((pulse) => pulse.id !== id))
        }, lifetime)
        timers.current.add(timer)
      }

      const stop = watchRuntime(
        window,
        getSession,
        addPulse,
        () => setPulses([]),
        settings.companion || settings.receiptStats || settings.trackHabits ? activity : null,
      )
      return () => {
        stop()
        activity.reset()
      }
    }, [
      settings.quiet,
      settings.pulses || settings.companion || settings.receiptStats || settings.trackHabits,
      settings.companion || settings.receiptStats || settings.trackHabits,
    ])

    if (settings.quiet || (!awards.length && bursts.length === 0 && pulses.length === 0)) return null
    const language = languageOf(locale)
    return h(
      Fragment,
      null,
      awards.length > 0 &&
        h(
          'div',
          { className: 'dshg-award', role: 'status' },
          language === 'zh' ? '成长日记 · 新印章  ' : 'New stamp · ',
          awards.map((e) => e.name[language]).join(' · '),
        ),
      bursts.length > 0
        ? h(
            'div',
            { className: 'dshd-overlay', 'aria-hidden': 'true' },
            bursts.map((burst) =>
              h(ConfettiLayer, { key: burst.id, burst: burst.event, scale: burst.scale }),
            ),
          )
        : null,
      settings.pulses && pulses.length > 0
        ? h(
            'div',
            { className: 'dshd-pulses', role: 'status', 'aria-live': 'polite' },
            pulses.map((pulse) =>
              h(
                'div',
                {
                  key: pulse.id,
                  className: 'dshd-pulse',
                  'data-ok': String(pulse.event.ok !== false),
                  style: { '--dshd-pulse-dur': pulse.lifetime / 1000 + 's' },
                },
                h('span', { className: 'dshd-pulse-dot', 'aria-hidden': 'true' }),
                h('span', null, runtimePulseText(pulse.event, language)),
              ),
            ),
          )
        : null,
    )
  }
  return FrameDelights
}
export { celebration }
