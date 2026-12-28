export function turnOutcome(reason) {
  return reason === 'completed' ? 'done' : reason === 'aborted' ? 'cancel' : 'fail'
}

// DSH publishes turn boundaries and in-flight tools in the Chat slot. Read
// the current step only. Do not subscribe to text, arguments or tool output.
export function chatSignal(chat) {
  const timeline = chat?.timeline
  const number = timeline?.turnOrder?.at(-1)
  if (number == null) return null
  const turn = timeline.turns?.get(number)
  if (turn?.end) return turn.end
  if (turn?.status !== 'open') return null
  const step = turn.steps?.at(-1)
  if (step?.status === 'open') {
    const keys = chat.locations?.getStep?.(number, step.step) || []
    for (const key of keys) {
      const node = chat.nodes?.get(key)
      if (node?.kind === 'tool-call' && node.data?.root?.phase === 'start') return 'tool'
    }
  }
  return 'thinking'
}

const unavailable = () => null
export function createUseTurn({ useState, useRef, useEffect }) {
  return function useTurn(
    { sessionId, useInput = unavailable, useSession = unavailable, useChat = unavailable },
    enabled,
  ) {
    const sending = useInput((s) => enabled && s?.phase === 'sending')
    const running = useSession((s) => enabled && !!(s?.running || s?.awaitingFirstTurn))
    const signal = useChat((s) => (enabled ? chatSignal(s) : null))
    const phase = typeof signal === 'string' ? signal : null
    const end = signal?.type === 'turn/end' ? signal : null
    const seenOpen = useRef(null)
    const [result, setResult] = useState(null)
    useEffect(() => {
      // Only react to a close after actually seeing this session open.
      // A session selected from history also contains a recent turn/end.
      const followed = seenOpen.current === sessionId
      seenOpen.current = phase ? sessionId : null
      const remaining = end ? Math.min(3600, end.time + 3600 - Date.now()) : 0
      if (!enabled || !followed || !end || !(remaining > 0) || document.hidden) {
        setResult(null)
        return
      }
      setResult({ sessionId, seq: end.seq, mood: turnOutcome(end.data?.reason?.kind) })
      const timer = setTimeout(() => setResult(null), remaining)
      return () => clearTimeout(timer)
    }, [sessionId, enabled, phase, end?.seq, end?.time])
    if (!enabled) return null
    if (phase) return phase
    if (sending || running) return 'thinking'
    if (end && result?.sessionId === sessionId && result?.seq === end.seq) return result.mood
    return null
  }
}
