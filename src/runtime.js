const RUNTIME_PATH = '/api/dsh-interaction-delights/runtime'
function runtimePulseText(event, language) {
  if (!event) return ''
  if (event.kind === 'tool') {
    if (event.ok) return language === 'zh' ? '工具收工' : 'Tool wrapped'
    return language === 'zh' ? '工具翻车' : 'Tool tripped'
  }
  if (event.kind === 'status' && ['running', 'idle'].includes(event.status)) {
    if (event.status === 'running') return language === 'zh' ? '运功中' : 'Working'
    return language === 'zh' ? '收功了' : 'Settled'
  }
  return ''
}

function runtimeEventMatchesSession(event, sessionId) {
  return !!event && (!sessionId || !event.sessionId || event.sessionId === sessionId)
}

function consumeRuntimeSnapshot(lastSeq, data, sessionId) {
  const seq = data?.seq
  if (!Number.isSafeInteger(seq) || seq < 0) return { lastSeq, fresh: [] }
  if (lastSeq === null || seq <= lastSeq) return { lastSeq: seq, fresh: [] }
  const recent = Array.isArray(data.recent) && data.recent.length ? data.recent : [data.last]
  const relevant = recent.filter(
    (e) =>
      runtimeEventMatchesSession(e, sessionId) && e.seq > lastSeq && e.seq <= seq && runtimePulseText(e, 'en'),
  )
  // Filter first. Keep a failure visible even when many successes follow it.
  const latest = relevant.at(-1)
  const priority = relevant.findLast((e) => e.ok === false)
  const fresh = priority && priority !== latest ? [priority, latest] : relevant.slice(-2)
  return { lastSeq: seq, fresh }
}

function visiblePulses(previous, next) {
  const failure = previous.findLast((p) => p.event.ok === false)
  const other = next.event.ok === false ? previous.at(-1) : failure || previous.at(-1)
  return other ? [other, next] : [next]
}

const FAST = 700
const IDLE = 5000
function watchRuntime(win, getSession, emit, clear, activity) {
  let boot = null
  let lastSeq = null
  let delay = FAST
  let timer, request
  let stopped = false
  let session = getSession()

  async function poll() {
    if (stopped || win.document.hidden) return
    const controller = new AbortController()
    request = controller
    const timeout = win.setTimeout(() => controller.abort(), 8000)
    try {
      const response = await win.fetch(RUNTIME_PATH, { cache: 'no-store', signal: controller.signal })
      if (!response.ok) throw new Error('Runtime summary unavailable')
      const data = await response.json()
      if (request !== controller || controller.signal.aborted) return
      if (session !== getSession()) {
        session = getSession()
        clear()
      }
      if (boot !== data.boot) {
        lastSeq = null
        boot = data.boot
      }
      activity?.accept(data, lastSeq)
      const snapshot = consumeRuntimeSnapshot(lastSeq, data, session)
      delay =
        lastSeq === null || data.seq !== lastSeq || data.crew?.length || data.driving?.length
          ? FAST
          : Math.min(delay * 2, activity ? 2800 : IDLE)
      lastSeq = snapshot.lastSeq
      for (const event of snapshot.fresh) emit(event)
    } catch {
      if (request === controller) delay = Math.min(delay * 2, IDLE)
    } finally {
      win.clearTimeout(timeout)
      if (!stopped && request === controller) {
        request = null
        timer = win.setTimeout(poll, delay)
      }
    }
  }
  function pause() {
    win.clearTimeout(timer)
    request?.abort()
    request = null
    lastSeq = null
    delay = FAST
  }
  function onVisibility() {
    pause()
    activity?.reset()
    clear()
    if (!win.document.hidden) poll()
  }
  win.document.addEventListener('visibilitychange', onVisibility)
  poll()
  return () => {
    stopped = true
    win.document.removeEventListener('visibilitychange', onVisibility)
    pause()
  }
}
export { runtimePulseText, consumeRuntimeSnapshot, runtimeEventMatchesSession, visiblePulses, watchRuntime }
