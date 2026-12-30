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
      runtimeEventMatchesSession(e, sessionId) &&
      e.seq > lastSeq &&
      e.seq <= seq &&
      runtimePulseText(e, 'en'),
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
const IDLE = 12000

// A session status change interrupts idle backoff. Only one request may be in flight.
// Old clients/hosts still work without revision headers or the optional status service.
function watchRuntime(win, getSession, emit, clear, activity) {
  let boot = null,
    lastSeq = null,
    revision,
    busy = false
  let delay = FAST,
    timer,
    watchdog,
    request
  let stopped = false,
    pending = false,
    waking = false,
    session = getSession()
  function schedule(ms) {
    win.clearTimeout(timer)
    if (!stopped && !win.document.hidden) timer = win.setTimeout(poll, ms)
  }
  function wake() {
    if (stopped || win.document.hidden || waking) return
    delay = FAST
    if (request) pending = true
    else {
      waking = true
      schedule(35)
    }
  }
  async function poll() {
    waking = false
    if (stopped || win.document.hidden || request) return
    const controller = (request = new AbortController())
    const timeout = (watchdog = win.setTimeout(() => controller.abort(), 8000))
    try {
      const response = await win.fetch(RUNTIME_PATH, {
        cache: 'no-store',
        mode: 'same-origin',
        signal: controller.signal,
        headers: revision ? { 'x-dsh-runtime-version': revision } : {},
      })
      if (request !== controller) return
      if (!response.ok || controller.signal.aborted) throw Error()
      const data = response.status === 204 ? null : await response.json()
      if (request !== controller) return
      if (controller.signal.aborted) throw Error()
      if (session !== getSession()) {
        session = getSession()
        clear()
      }
      let changed = false
      if (data) {
        if (boot !== data.boot) {
          lastSeq = null
          boot = data.boot
        }
        const next = consumeRuntimeSnapshot(lastSeq, data, session)
        changed = lastSeq === null || data.seq !== lastSeq
        busy = !!(data.crew?.length || data.driving?.length)
        activity?.accept(data, lastSeq)
        for (const event of next.fresh) emit(event)
        lastSeq = next.lastSeq
        revision = data.version
      }
      const cap = activity?.wakeReady ? IDLE : activity ? 2800 : 5000
      delay = changed || busy ? FAST : Math.min(delay * 2, cap)
    } catch {
      if (request === controller) {
        revision = undefined
        activity?.offline?.()
        delay = Math.min(delay * 2, 5000)
      }
    } finally {
      win.clearTimeout(timeout)
      if (!stopped && request === controller) {
        request = null
        waking = pending
        schedule(waking ? 35 : delay)
        pending = false
      }
    }
  }
  function pause() {
    win.clearTimeout(timer)
    win.clearTimeout(watchdog)
    request?.abort()
    request = null
    lastSeq = null
    revision = undefined
    delay = FAST
    pending = false
    waking = false
  }
  function onVisibility() {
    pause()
    activity?.reset()
    clear()
    if (!win.document.hidden) poll()
  }
  const off = activity?.onWake?.(wake)
  win.document.addEventListener('visibilitychange', onVisibility)
  poll()
  return () => {
    stopped = true
    off?.()
    win.document.removeEventListener('visibilitychange', onVisibility)
    pause()
  }
}
export { runtimePulseText, consumeRuntimeSnapshot, runtimeEventMatchesSession, visiblePulses, watchRuntime }
