import { randomStamp } from './designer.js'
import PREFERENCES_CSS from './preferences.css'
import WORKSHOP_CSS from './workshop.css'
import PARTNER_CSS from './companion.css'
import DESK_CSS from './desk.css'
import { CHINESE } from './triggers.js'
import { canPlay } from './cooldown.js'
import { DELIGHT_LABELS } from './locale.js'
import CSS_TEXT from './styles.css'
import { DURATION_MS, createEffects } from './effects.js'
import { createSequence, showTime } from './skits.js'
import SKIT_CSS from './skits.css'
import REACTION_CSS from './reactions.css'
import { composerHit, promptDelay, promptLine } from './prompts.js'
import ATTENTION_CSS from './attention.css'
import MONITOR_CSS from './monitor.css'
import PROMPT_CSS from './prompts.css'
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
    const [chain] = useState(createSequence)
    const [composing, setComposing] = useState(false)
    const timers = useRef(new Set())
    const scan = useRef({ sessionId: null, initialized: false, signature: null })

    const draft = input && typeof input.draft === 'string' ? input.draft : ''
    const draftRev = input && typeof input.draftRev === 'number' ? input.draftRev : -1
    const enabled = !settings.quiet && settings.composer

    useEffect(() => {
      const start = (e) => {
        if (e.target?.closest?.('[data-composer-input]')) setComposing(true)
      }
      const end = () => setComposing(false)
      document.addEventListener('compositionstart', start, true)
      document.addEventListener('compositionend', end, true)
      return () => {
        document.removeEventListener('compositionstart', start, true)
        document.removeEventListener('compositionend', end, true)
        for (const timer of timers.current) window.clearTimeout(timer)
        timers.current.clear()
        const highlights = window.CSS && window.CSS.highlights
        if (highlights) for (const name of HIGHLIGHT_NAMES) highlights.delete(name)
      }
    }, [])

    useEffect(() => {
      let cancelled = false,
        pending
      const state = scan.current
      // A sticker belongs to a specific draft. Retire it immediately on the
      // next edit so the new text cannot slide underneath the previous cue.
      setBursts((prev) => (prev.some((b) => b.prompt) ? prev.filter((b) => !b.prompt) : prev))

      if (state.sessionId !== sessionId || !enabled || !settings.promptEggs) chain.reset()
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

      if (composing) return
      const frame = window.requestAnimationFrame(() => {
        if (cancelled) return
        const root = findComposerRoot()
        if (!root || !root.isConnected) return

        const projection = projectComposer(root)
        const hit = composerHit(projection.text, settings)
        const signature = hit?.prompt
          ? 'prompt:' + hit.prompt + ':' + (hit.count || 1)
          : hit ? hit.start + ':' + hit.token : null

        const changedMode = state.promptEggs !== settings.promptEggs
        state.promptEggs = settings.promptEggs
        if (!state.initialized || (changedMode && hit?.prompt)) {
          state.initialized = true
          state.signature = signature
          return
        }

        if (!hit) {
          state.signature = null
          if (projection.text.trim() === '') {
            chain.clearDraft()
            for (const timer of timers.current) window.clearTimeout(timer)
            timers.current.clear()
            const highlights = window.CSS && window.CSS.highlights
            if (highlights) for (const name of HIGHLIGHT_NAMES) highlights.delete(name)
            setBursts((previous) => (previous.length > 0 ? [] : previous))
          }
          return
        }

        if (state.signature === signature) return

        if (hit.prompt) {
          // Wait through word composition. Remeasure the current DOM to avoid
          // anchoring to stale text if the UI reflowed or input was cleared.
          pending = window.setTimeout(() => {
            if (cancelled || !root.isConnected || document.hidden) return
            const current = projectComposer(root)
            if (current.text === projection.text) play(current)
          }, promptDelay(hit))
        } else play(projection)

        function play(measuredRoot) {
          const measured = measureTrigger(measuredRoot, hit.start, hit.token)
          if (!measured) return
          state.signature = signature
          const now = performance.now()
          const cue = chain.next(hit.prompt, now, hit.count)
          if (!cue) return
          const cooldownKey = hit.prompt ? 'prompt:' + hit.prompt + ':' + cue.step : hit.kind
          if (!canPlay(lastPlay.current, cooldownKey, settings.cooldown, now)) return
          chain.commit(cue, now)
          recordHabit('trigger', hit.pack ? 'pack' : hit.kind)

          const duration = hit.prompt
            ? showTime(cue)
            : Object.values(CHINESE).includes(hit.kind)
              ? 1350
              : DURATION_MS
          activity.trigger(sessionId, hit.pack ? 'pack' : hit.kind, cue, duration)
          const id = ++sequence.current
          const personal = hit.prompt
            ? {
                prompt: hit.prompt,
                caption: cue.caption || promptLine(hit.prompt),
                art: cue.art,
                step: cue.step,
                total: cue.total,
                anchor: hit.more
                  ? Array.from(
                      rangeForProjection(
                        measuredRoot,
                        hit.start,
                        measuredRoot.text.length,
                      )?.getClientRects() || [],
                    ).at(-1)
                  : null,
              }
            : hit.pack
              ? { stamp: randomStamp(hit), tone: hit.tone }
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
        }
      })

      return () => {
        cancelled = true
        activity.cancelCue(sessionId)
        window.clearTimeout(pending)
        window.cancelAnimationFrame(frame)
      }
    }, [
      draft,
      draftRev,
      composing,
      sessionId,
      enabled,
      settings.customTrigger,
      settings.customStamp,
      settings.customTone,
      settings.packs,
      settings.promptEggs,
      settings.cooldown,
    ])

    const visible = settings.promptEggs ? bursts : bursts.filter((b) => !b.prompt)
    const latest = visible.at(-1)
    const activeLocale =
      locale && typeof locale.getSnapshot === 'function' ? locale.getSnapshot().active : 'en'
    const language = /^zh/i.test(activeLocale || '') ? 'zh' : 'en'

    return h(
      Portal,
      null,
      h(
        Fragment,
        null,
        h(
          'style',
          { 'data-dshc-style': '' },
          CSS_TEXT + DESK_CSS + PARTNER_CSS + WORKSHOP_CSS + PREFERENCES_CSS + PROMPT_CSS + SKIT_CSS + REACTION_CSS + MONITOR_CSS + ATTENTION_CSS,
        ),
        h(
          'div',
          { className: 'dshc-layer', 'aria-hidden': 'true' },
          visible.map((burst) => h(BurstView, { key: burst.id, burst })),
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
          latest?.caption || (latest ? DELIGHT_LABELS[language][latest.kind] : ''),
        ),
      ),
    )
  }
  return ComposerDelights
}
