import PREFERENCES_CSS from './preferences.css'
import WORKSHOP_CSS from './workshop.css'
import PARTNER_CSS from './companion.css'
import DESK_CSS from './desk.css'
import { CHINESE } from './triggers.js'
import { canPlay } from './cooldown.js'
import { DELIGHT_LABELS } from './locale.js'
import CSS_TEXT from './styles.css'
import { DURATION_MS, createEffects } from './effects.js'
import { triggerAtEnd } from './triggers.js'
import { projectComposer, measureTrigger, rangeForProjection } from './geometry.js'
const HIGHLIGHT_NAMES = [
  'dshc-megacook',
  'dshc-tokens',
  'dshc-hallucinate',
  'dshc-window',
  'dshc-whale',
  'dshc-deja',
]
const HIGHLIGHT_BY_KIND = {
  megacook: 'dshc-megacook',
  tokens: 'dshc-tokens',
  hallucinate: 'dshc-hallucinate',
  window: 'dshc-window',
  whale: 'dshc-whale',
  deja: 'dshc-deja',
}
function findComposerRoot() {
  const active = window.document.activeElement
  if (active && active.nodeType === 1) {
    const fromActive = active.closest('[data-composer-input]')
    if (fromActive && fromActive.getAttribute('contenteditable') === 'true') return fromActive
  }

  const roots = window.document.querySelectorAll('[data-composer-input]')
  for (const root of roots) {
    if (root.getAttribute('contenteditable') === 'true' && root.getClientRects().length > 0) return root
  }
  return roots.length === 1 ? roots[0] : null
}
export function createComposer(React, { useDelightSettings, recordHabit, activity }) {
  const { createElement: h, Fragment, useEffect, useRef, useState } = React
  const BurstView = createEffects(React)
  function ComposerDelights({ useInput, useDocumentPortal, sessionId, locale }) {
    const input = useInput((state) => state)
    const Portal = useDocumentPortal()
    const settings = useDelightSettings()
    const [bursts, setBursts] = useState([])
    const lastPlay = useRef(new Map())
    const sequence = useRef(0)
    const timers = useRef(new Set())
    const scan = useRef({ sessionId: null, initialized: false, signature: null })

    const draft = input && typeof input.draft === 'string' ? input.draft : ''
    const draftRev = input && typeof input.draftRev === 'number' ? input.draftRev : -1
    const enabled = !settings.quiet && settings.composer

    useEffect(() => {
      return () => {
        for (const timer of timers.current) window.clearTimeout(timer)
        timers.current.clear()
        const highlights = window.CSS && window.CSS.highlights
        if (highlights) for (const name of HIGHLIGHT_NAMES) highlights.delete(name)
      }
    }, [])

    useEffect(() => {
      let cancelled = false
      const state = scan.current

      if (state.sessionId !== sessionId) {
        lastPlay.current.clear()
        state.sessionId = sessionId
        state.initialized = false
        state.signature = null
        const highlights = window.CSS && window.CSS.highlights
        if (highlights) for (const name of HIGHLIGHT_NAMES) highlights.delete(name)
        for (const timer of timers.current) window.clearTimeout(timer)
        timers.current.clear()
        setBursts([])
      }

      if (!enabled) {
        state.initialized = false
        state.signature = null
        for (const timer of timers.current) window.clearTimeout(timer)
        timers.current.clear()
        const highlights = window.CSS && window.CSS.highlights
        if (highlights) for (const name of HIGHLIGHT_NAMES) highlights.delete(name)
        setBursts((previous) => (previous.length > 0 ? [] : previous))
        return undefined
      }

      const frame = window.requestAnimationFrame(() => {
        if (cancelled) return
        const root = findComposerRoot()
        if (!root || !root.isConnected) return

        const projection = projectComposer(root)
        const hit = triggerAtEnd(projection.text, settings.customTrigger, settings.packs)

        if (!state.initialized) {
          state.initialized = true
          state.signature = hit ? hit.start + ':' + hit.token : null
          return
        }

        if (!hit) {
          state.signature = null
          if (projection.text.trim() === '') {
            for (const timer of timers.current) window.clearTimeout(timer)
            timers.current.clear()
            const highlights = window.CSS && window.CSS.highlights
            if (highlights) for (const name of HIGHLIGHT_NAMES) highlights.delete(name)
            setBursts((previous) => (previous.length > 0 ? [] : previous))
          }
          return
        }

        const signature = hit.start + ':' + hit.token
        if (state.signature === signature) return

        const measured = measureTrigger(projection, hit.start, hit.token)
        if (!measured) return
        state.signature = signature
        if (!canPlay(lastPlay.current, hit.kind, settings.cooldown, performance.now())) return
        recordHabit('trigger', hit.pack ? 'pack' : hit.kind)
        activity.trigger(sessionId, hit.pack ? 'pack' : hit.kind)

        const duration = Object.values(CHINESE).includes(hit.kind) ? 1350 : DURATION_MS
        const id = ++sequence.current
        const personal = hit.pack
          ? { stamp: hit.stamp, tone: hit.tone }
          : hit.kind === 'personal'
            ? { stamp: settings.customStamp || '我的彩蛋', tone: settings.customTone || 'classic' }
            : {}
        setBursts((previous) => [
          ...previous.filter((burst) => burst.kind !== hit.kind),
          { id, duration, kind: hit.kind, token: hit.token, ...measured, ...personal },
        ])

        const highlightName = HIGHLIGHT_BY_KIND[hit.kind] || null
        let highlight = null
        if (highlightName) {
          const highlights = window.CSS && window.CSS.highlights
          const HighlightCtor = window.Highlight
          if (highlights && typeof HighlightCtor === 'function') {
            const range = rangeForProjection(projection, hit.start, projection.text.length)
            if (range) {
              highlight = new HighlightCtor(range)
              highlights.set(highlightName, highlight)
            }
          }
        }

        const timer = window.setTimeout(() => {
          timers.current.delete(timer)
          setBursts((previous) => previous.filter((burst) => burst.id !== id))
          if (highlight && highlightName) {
            const highlights = window.CSS && window.CSS.highlights
            if (highlights && highlights.get(highlightName) === highlight) highlights.delete(highlightName)
          }
        }, duration + 80)
        timers.current.add(timer)
      })

      return () => {
        cancelled = true
        window.cancelAnimationFrame(frame)
      }
    }, [
      draft,
      draftRev,
      sessionId,
      enabled,
      settings.customTrigger,
      settings.customStamp,
      settings.customTone,
      settings.packs,
      settings.cooldown,
    ])

    const latest = bursts.length > 0 ? bursts[bursts.length - 1] : null
    const activeLocale = locale && typeof locale.getSnapshot === 'function' ? locale.getSnapshot().active : 'en'
    const language = /^zh/i.test(activeLocale || '') ? 'zh' : 'en'

    return h(
      Portal,
      null,
      h(
        Fragment,
        null,
        h('style', { 'data-dshc-style': '' }, CSS_TEXT + DESK_CSS + PARTNER_CSS + WORKSHOP_CSS + PREFERENCES_CSS),
        h(
          'div',
          { className: 'dshc-layer', 'aria-hidden': 'true' },
          bursts.map((burst) => h(BurstView, { key: burst.id, burst })),
        ),
        h(
          'div',
          {
            className: 'dshc-live',
            role: 'status',
            'aria-live': 'polite',
            'aria-atomic': 'true',
            lang: language === 'zh' ? 'zh-CN' : 'en',
          },
          latest ? DELIGHT_LABELS[language][latest.kind] : '',
        ),
      ),
    )
  }
  return ComposerDelights
}
