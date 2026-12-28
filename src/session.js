import { languageOf } from './locale.js'
import { resolvePersonalEgg } from './habits.js'
import {
  STAMP_TONES,
  STAMP_FALLBACK_KEYS,
  TURN_STAMP_WORDS,
  stampKeyForReply,
  replyTextForTurn,
  turnNumberOf,
} from './stamps.js'
const SESSION_FORTUNES = {
  zh: ['宜聊天', '宜写码', '宜摸鱼', '宜收工', '宜灵感'],
  en: ['Good for chat', 'Good for code', 'Good for a break', 'Good to wrap up', 'Good for ideas'],
}
function stringHash(value) {
  let hash = 2166136261
  for (const char of String(value || '')) {
    hash ^= char.codePointAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}
export function createSession(
  { createElement: h, useEffect, useState },
  { useDelightSettings, useDelightHabits, recordHabit },
  celebration,
) {
  let activeSessionId = null
  function SessionFortune({ sessionId, locale, useMobile }) {
    const language = languageOf(locale)
    const fortunes = SESSION_FORTUNES[language] || SESSION_FORTUNES.en
    const settings = useDelightSettings()
    const mobile = useMobile()
    const [offset, setOffset] = useState(0)
    const [pulse, setPulse] = useState(0)
    useEffect(() => {
      activeSessionId = sessionId
      return () => {
        if (activeSessionId === sessionId) activeSessionId = null
      }
    }, [sessionId])
    if (settings.quiet || !settings.fortune) return null
    const label = fortunes[(stringHash(sessionId) + offset) % fortunes.length]
    const hint = language === 'zh' ? '会话彩蛋：点一下换一签' : 'Session delight: click to draw another'
    return h(
      'button',
      {
        type: 'button',
        className: 'dshf-fortune',
        title: hint,
        'aria-label': label + ' · ' + hint,
        onClick: () => {
          recordHabit('fortuneClick')
          setOffset((value) => value + 1)
          setPulse((value) => value + 1)
        },
      },
      h('span', { key: pulse, className: 'dshf-fortune-star', 'aria-hidden': 'true' }, '✦'),
      mobile ? null : h('span', { className: 'dshf-fortune-text' }, label),
    )
  }
  function TurnSeal({ sessionId, seq, turn, locale, useChat, useMediaQuery }) {
    const language = languageOf(locale)
    const hint = language === 'zh' ? '彩蛋：点击再撒一次彩纸' : 'Delight: click to throw more confetti'
    const turnNumber = turnNumberOf(turn)
    const settings = useDelightSettings()
    const stampKey = useChat((snapshot) =>
      settings.quiet || !settings.stamps ? '' : stampKeyForReply(replyTextForTurn(snapshot, turnNumber), seq),
    )
    const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
    const habits = useDelightHabits()

    if (!stampKey || settings.quiet || !settings.stamps) return null
    const words = TURN_STAMP_WORDS[language] || TURN_STAMP_WORDS.en
    let word = words[stampKey] || words.reviewed
    let tone = STAMP_TONES[stampKey] || 'classic'
    const fallback = STAMP_FALLBACK_KEYS.includes(stampKey)
    if (fallback) {
      const personal = resolvePersonalEgg(settings, habits)
      if (personal) {
        word = personal.badge[language] || personal.badge.zh
        tone = personal.tone
      }
    }

    if (reducedMotion || !settings.confetti) {
      return h(
        'span',
        {
          className: 'dshd-seal',
          'data-static': '',
          'data-tone': tone,
          role: 'img',
          'aria-label': word,
          title: word,
        },
        h('span', { 'aria-hidden': 'true' }, word),
      )
    }

    return h(
      'button',
      {
        type: 'button',
        className: 'dshd-seal',
        'data-tone': tone,
        title: hint,
        'aria-label': word + ' · ' + hint,
        onClick: () => {
          recordHabit('stampClick')
          celebration.replay(sessionId, seq)
        },
      },
      h('span', { 'aria-hidden': 'true' }, word),
    )
  }
  return { TurnSeal, SessionFortune, getSession: () => activeSessionId }
}
export { SESSION_FORTUNES }
