import test from 'node:test'
import assert from 'node:assert/strict'
import { apply } from '../index.js'
import { watchRuntime } from '../src/runtime.js'
import { createActivity } from '../src/activity.js'
import { attentionSnapshot } from '../src/attention.js'
import { nextWarning, workFacts, DONE_MS, RETRY_MS, SILENT_MS, SLOW_MS } from '../src/work-board.js'
import { followMonitor } from '../src/monitor-ui.js'

const flush = () => new Promise((resolve) => setImmediate(resolve))
const noop = () => {}
function host() {
  const hooks = {},
    routes = {}
  apply({
    on: (k, f) => (hooks[k] = f),
    effect: (fn) => fn(),
    webServer: { register: (r) => (routes[r.path.split('/').pop()] = r) },
  })
  const session = { id: 'test' }
  const emit = (type, data = {}, seq = 1) => hooks['session/event'](session, { type, data, seq })
  const current = (version) =>
    routes.runtime.resource(
      new Request('http://localhost/test', { headers: version ? { 'x-dsh-runtime-version': version } : {} }),
    )
  return { current, emit, hooks, session, routes }
}

function clock(fetch) {
  const timers = new Map()
  let serial = 0
  const win = {
    document: new EventTarget(),
    fetch,
    setTimeout(fn, ms) {
      timers.set(++serial, { fn, ms })
      return serial
    },
    clearTimeout(id) {
      timers.delete(id)
    },
  }
  const tick = async (expected) => {
    assert.equal(timers.size, 1)
    const [[id, task]] = timers
    if (expected != null) assert.equal(task.ms, expected)
    timers.delete(id)
    await task.fn()
    return task.ms
  }
  const hide = (value) => {
    win.document.hidden = value
    win.document.dispatchEvent(new Event('visibilitychange'))
  }
  return { win, timers, tick, hide }
}

test('Unchanged runtime returns no body and non-log state changes invalidate the revision', async () => {
  const { current, emit, session, hooks } = host()
  const first = await current().json()
  let last = first
  async function check() {
    const same = current(last.version)
    assert.equal(same.status, 204)
    assert.equal(await same.text(), '')
    assert.equal(same.headers.get('cache-control'), 'no-store')
  }
  await check()
  for (const [type, data] of [
    ['turn/start', { turn: 1 }],
    ['step/start', { step: 1 }],
    ['tool/call', { name: 'edit', callId: 'c' }],
    ['tool/result', { message: { toolCallId: 'c' } }],
    ['step/end', {}],
    ['workspace/changes', {}],
  ]) {
    emit(type, data)
    const update = await current(last.version).json()
    assert.notEqual(update.version, last.version)
    assert.equal(update.seq, first.seq)
    last = update
    await check()
  }
  assert.equal(last.reports, 1)
  hooks['session/disposed'](session)
  assert.deepEqual((await current(last.version).json()).driving, [])
})
test('Backoff reaches 12 s with native status, wakes once for a burst and tracks fast work without a body', async () => {
  const { current, emit } = host()
  const codes = []
  let listener,
    accepts = 0
  const { win, tick, timers, hide } = clock(async (_, o) => {
    const res = current(o.headers['x-dsh-runtime-version'])
    codes.push(res.status)
    return res
  })
  const stop = watchRuntime(win, () => null, noop, noop, {
    wakeReady: true,
    onWake(fn) {
      listener = fn
      return () => {
        listener = null
      }
    },
    accept() {
      accepts++
    },
    reset: noop,
  })
  await flush()
  for (const ms of [700, 1400, 2800, 5600, 11200, 12000]) await tick(ms)
  assert.equal(accepts, 1)
  emit('turn/start')
  listener()
  listener()
  listener()
  await tick(35)
  await tick(700)
  await tick(700)
  assert.equal(accepts, 2)
  assert.deepEqual(codes.slice(-3), [200, 204, 204])
  hide(true)
  listener()
  assert.equal(timers.size, 0)
  hide(false)
  await flush()
  assert.equal(codes.at(-1), 200)
  stop()
  assert.equal(listener, null)
  assert.equal(timers.size, 0)
})
test('Missing optional status service retains the faster legacy fallback', async () => {
  const { win, tick } = clock(async () => Response.json({ boot: 'boot', seq: 0 }))
  const stop = watchRuntime(win, () => null, noop, noop, { accept: noop })
  await flush()
  for (const ms of [700, 1400, 2800, 2800, 2800]) await tick(ms)
  stop()
})
test('A missed response drops the validator and restores state on the next success', async () => {
  let calls = 0,
    offline = 0
  const headers = []
  const { win, tick } = clock(async (_, opts) => {
    headers.push(opts.headers['x-dsh-runtime-version'])
    if (++calls === 2) throw Error()
    return Response.json({ boot: 'boot', seq: 1, version: 'a' })
  })
  const stop = watchRuntime(win, () => null, noop, noop, { accept: noop, offline: () => offline++ })
  await flush()
  await tick()
  await tick()
  assert.deepEqual(headers, [undefined, 'a', undefined])
  assert.equal(offline, 1)
  stop()
})
test('Delayed replies cannot recreate timers after abort, including on a pending native wake', async () => {
  for (const report of [false, true]) {
    let settle, listener
    const { win, timers } = clock(
      () =>
        new Promise((resolve) => {
          settle = resolve
        }),
    )
    const fail = () => assert.fail('late response')
    const stop = report
      ? followMonitor(win, 'a', false, fail)
      : watchRuntime(win, () => null, noop, noop, {
          onWake(fn) {
            listener = fn
            return noop
          },
          accept: fail,
        })
    listener?.()
    assert.equal(timers.size, 1)
    stop()
    assert.equal(timers.size, 0)
    settle(Response.json({ now: 1, turn: null, seq: 1 }))
    await flush()
    assert.equal(timers.size, 0)
  }
})
test('Activity status subscription wakes watchers and releases them on disposal', () => {
  const { win } = clock(noop)
  const activity = createActivity({ useState: noop, useEffect: noop }, { getSettings: () => ({}) }, win)
  let notify,
    count = 0
  const off = activity.bindStatus({
    subscribe(fn) {
      notify = fn
      return () => {
        notify = null
      }
    },
  })
  const remove = activity.onWake(() => count++)
  assert.ok(activity.wakeReady)
  notify()
  remove()
  notify()
  off()
  assert.equal(count, 1)
  assert.equal(notify, null)
  assert.equal(activity.wakeReady, false)
})
test('No report polling remains after stable, empty or unsupported results', async () => {
  for (const turn of [
    null,
    ...['ready', 'unreported', 'unsupported'].map((state) => ({ outcome: 'done', changes: { state } })),
  ]) {
    const { win, timers } = clock(async () => Response.json({ now: 1, turn }))
    const stop = followMonitor(win, 'a', false, noop)
    await flush()
    assert.equal(timers.size, 0)
    stop()
  }
})
test('An active turn polls through late reports and then sleeps; transient unavailability is bounded', async () => {
  for (const sequence of [['active', 'pending', 'unavailable', 'ready'], Array(5).fill('unavailable')]) {
    let i = 0
    const { win, timers, tick } = clock(async () => {
      const state = sequence[i++]
      return Response.json({
        now: 1,
        turn: { outcome: state === 'active' ? null : 'done', changes: { state } },
      })
    })
    const stop = followMonitor(win, 'a', false, noop)
    await flush()
    for (let k = 1; k < sequence.length; k++) await tick(950)
    assert.equal(timers.size, 0)
    stop()
  }
})
test('The compact change report never enumerates a stored timeline', async () => {
  const { routes, emit } = host()
  emit('turn/start', { turn: 1 })
  for (let i = 0; i < 120; i++) emit('tool/call', { callId: String(i), name: 'edit' })
  for (const view of ['brief', 'report']) {
    const res = routes.monitor.resource(
      new Request('http://localhost/monitor', {
        headers: { 'x-dsh-monitor-view': view, 'x-dsh-monitor-session': 'test' },
      }),
    )
    const { turn } = await res.json()
    assert.equal(turn.active, 120)
    assert.equal('changes' in turn, view === 'report')
    for (const field of ['rows', 'tokens', 'partial']) assert.equal(field in turn, false)
  }
})
test('Expired completions disappear even when the recent log still contains them', () => {
  const item = { id: 'a', end: 100 }
  const raw = { recent: [{ kind: 'turn', sessionId: 'b', outcome: 'done', at: 101 }] }
  assert.deepEqual(
    workFacts(raw, [item], 100 + DONE_MS).map((r) => r.id),
    ['b'],
  )
  assert.deepEqual(workFacts(raw, [item], 101 + DONE_MS), [])
})
test('Only the next warning boundary schedules an update', () => {
  const slow = { phase: 'tool', tool: 'edit', toolSince: 10 }
  const retry = { phase: 'thinking', last: 15, errors: 3, errorAt: 12 }
  const ask = { phase: 'tool', tool: 'ask', toolSince: 0 }
  assert.equal(nextWarning([ask], 1), Infinity)
  assert.equal(nextWarning([slow, retry, ask], 40), 13 + RETRY_MS)
  assert.equal(nextWarning([slow, retry], 13 + RETRY_MS), 10 + SLOW_MS)
  assert.equal(nextWarning([slow, retry], 10 + SLOW_MS), 15 + SILENT_MS)
  assert.equal(nextWarning([slow, retry], 15 + SILENT_MS), Infinity)
})
test('Approval pauses only the observed tool timeout, including repeated status refreshes', () => {
  const list = { ids: ['s'], byId: { s: { id: 's' } } }
  const tool = { id: 's', start: 0, phase: 'tool', tool: 'shell', toolSince: 1000 }
  const pendingInteraction = { sessionId: 's', kind: 'approval', key: 'req' }
  let prev
  const see = (now, pending, job = tool) => {
    const { rows, seen } = attentionSnapshot(
      new Map([['s', pending ? { pendingInteraction } : {}]]),
      list,
      {},
      prev,
      now,
      [job],
    )
    prev = seen
    return rows[0]
  }
  assert.equal(see(11000, true).kind, 'approval')
  assert.equal(see(130000, true).kind, 'approval')
  const resumed = see(210000, false)
  assert.equal(resumed.kind, 'running')
  assert.equal(resumed.job.start, 0)
  assert.equal(nextWarning([resumed.job], 210000), 320000)
  assert.equal(see(320000, false).kind, 'slow')
  assert.equal(see(321000, false, { ...tool, toolSince: 321000 }).job.toolSince, 321000)
  assert.equal(tool.toolSince, 1000)
})
