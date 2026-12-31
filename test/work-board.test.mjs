import test from 'node:test'
import assert from 'node:assert/strict'
import { apply } from '../index.js'
import { createMonitor } from '../src/monitor.js'
import { attentionSnapshot } from '../src/attention.js'
import { boardView, workFacts, warning, progress, sampleBoard, describeJob } from '../src/work-board.js'
import { summaryText } from '../src/monitor-ui.js'

function setup() {
  let now = 100
  const m = createMonitor(() => now)
  const emit = (type, data) => m.session('id', { type, data })
  const start = (callId, name = 'bash') => emit('tool/call', { callId, name, arguments: 'PRIVATE' })
  const settle = (id, ok = false, cancel = false) => m.result('id', id, ok, cancel)
  emit('turn/start', { turn: 1 })
  const live = () => m.live(new Map([['id', 'tool']]))[0]
  return {
    start,
    settle,
    emit,
    live,
    advance: (n) => {
      now += n
    },
    alert: () => warning(live(), now),
  }
}
const unread = { completionUnread: true }
const event = (outcome = 'done', sessionId = 'a') => ({
  kind: 'turn',
  sessionId,
  outcome,
  at: 100,
  duration: 80,
})

test('Elapsed threshold includes exactly two minutes, clearing when the tool resolves', () => {
  const t = setup()
  t.start('x')
  t.advance(119999)
  assert.equal(t.alert(), undefined)
  t.advance(1)
  assert.equal(t.alert(), 'slow')
  t.settle('x', true)
  assert.equal(t.alert(), undefined)
})
test('A parallel tool does not reset the oldest running call timer', () => {
  const t = setup()
  t.start('a')
  t.advance(100000)
  t.start('b', 'edit')
  t.advance(21000)
  assert.equal(t.alert(), 'slow')
  t.settle('a', true)
  assert.equal(t.alert(), undefined)
  assert.equal(t.live().tool, 'edit')
})
test('An open question is not a slow tool, silence starts from the last observed event', () => {
  const t = setup()
  t.start('query', 'ask_user_question')
  t.advance(500000)
  assert.equal(t.alert(), undefined)
  t.settle('query', true)
  t.advance(179999)
  assert.equal(t.alert(), undefined)
  t.advance(1)
  assert.equal(t.alert(), 'quiet')
  t.emit('step/start', { step: 2 })
  assert.equal(t.alert(), undefined)
})
test('Retry streak uses result order and includes the exact 90-second boundary', () => {
  const t = setup()
  for (const id of ['a', 'b', 'c', 'd']) t.start(id)
  t.settle('d', true)
  t.settle('c')
  t.advance(50000)
  t.settle('b')
  assert.equal(t.alert(), undefined)
  t.advance(40000)
  t.settle('a')
  assert.equal(t.alert(), 'retry')
  assert.equal(t.live().errors, 3)
  t.advance(90001)
  assert.equal(t.alert(), undefined)
})
test('A success, cancellation, change of category or long gap interrupts a failure streak', () => {
  for (const variant of ['success', 'cancel', 'different', 'gap']) {
    const t = setup()
    t.start('a')
    t.settle('a')
    t.start('b', variant === 'different' ? 'edit' : 'bash')
    t.settle('b', variant === 'success', variant === 'cancel')
    if (variant === 'gap') t.advance(90001)
    t.start('c')
    t.settle('c')
    assert.equal(t.alert(), undefined, variant)
  }
})
test('Duplicate tool results count once. A corrected error is retained without a second tool', () => {
  const t = setup()
  for (const k of ['x', 'y']) {
    t.start(k)
    t.settle(k)
    t.settle(k)
  }
  assert.equal(t.alert(), undefined)
  t.start('z')
  t.settle('z', true)
  t.settle('z')
  assert.equal(t.alert(), 'retry')
  assert.doesNotMatch(JSON.stringify(t.live()), /PRIVATE|bash|callId|arguments/)
  t.emit('turn/end', { reason: { kind: 'completed' } })
  assert.equal(t.live(), undefined)
})
test('Only recent unread successful turns receive completion reminders', () => {
  const job = workFacts({ recent: [event()] })[0]
  assert.equal(progress(unread, {}, job, 101).kind, 'done')
  assert.equal(progress({}, {}, job, 101), undefined)
  assert.equal(progress(unread, {}, undefined, 101), undefined)
  assert.equal(progress(unread, {}, job, 1800100), undefined)
  assert.equal(progress(unread, {}, job, 90), undefined)
  assert.equal(progress({ ...unread, completionFailed: true }, {}, job, 101), undefined)
})
test('Cancellation, a later failure, and a new turn supersede previous success', () => {
  for (const reason of ['cancel', 'fail'])
    assert.deepEqual(workFacts({ recent: [event(), event(reason)] }), [])
  const list = workFacts({ recent: [event()], driving: [['a', 'thinking']] })
  assert.equal(progress(unread, {}, list[0], 122).kind, 'running')
  assert.deepEqual(workFacts({ recent: [] }, list), [])
})
test('Bounded completion evidence survives unrelated bursts without retaining tool payloads', () => {
  const recent = Array.from({ length: 92 }, (_, i) => ({ ...event('done', 's' + i), prompt: 'PRIVATE' }))
  const stored = workFacts({ recent })
  assert.equal(stored.length, 64)
  assert.equal(stored[0].id, 's28')
  assert.doesNotMatch(JSON.stringify(stored), /PRIVATE/)
  assert.deepEqual(workFacts({ recent: [{ kind: 'tool', sessionId: 'x' }] }, stored), stored)
})
test('Approval wins over running and warnings. Only host-listed non-archived top-level sessions appear', () => {
  const pendingInteraction = { sessionId: 'a', kind: 'approval', key: 'key' }
  const states = new Map([
    ['a', { running: true, pendingInteraction }],
    ['b', unread],
    ['c', unread],
    ['d', unread],
  ])
  const sessions = {
    ids: ['a', 'b', 'c', 'd'],
    byId: { a: { id: 'a' }, b: { id: 'b' }, c: { id: 'c', origin: 'subagent' }, d: { id: 'd' } },
  }
  const work = [
    { id: 'a', phase: 'tool', tool: 'edit', toolSince: 1 },
    ...['b', 'c', 'd', 'e'].map((id) => ({ id, end: 130000 })),
  ]
  const { rows } = attentionSnapshot(states, sessions, { archivedSessionIds: ['d'] }, new Map(), 150000, work)
  assert.deepEqual(
    rows.map((row) => [row.id, row.kind]),
    [
      ['a', 'approval'],
      ['b', 'done'],
    ],
  )
})
test('A native running session needs no timer to appear, and does not trigger a sign', () => {
  const row = progress({ running: true }, {}, null, 500)
  const view = boardView([row])
  assert.equal(view.counts.running, 1)
  assert.equal(view.alerts.length, 0)
  assert.equal(describeJob(row, true), '运行中')
})
test('The preview counts each session once, alerts skip simple running tasks', () => {
  const sample = sampleBoard(2000000)
  const view = boardView(sample)
  assert.deepEqual(view.counts, { waiting: 1, check: 1, running: 1, done: 1 })
  assert.equal(view.alerts.length, 3)
  assert.equal(view.tone, 'waiting')
  assert.equal(boardView(sample.slice(1)).tone, 'warning')
  assert.equal(boardView(sample.slice(2)).tone, 'done')
  assert.match(describeJob(sample[1], true), /执行命令连续失败 3 次/)
})
test('The report omits duplicate token details and traces while preserving the authenticated legacy view', async () => {
  const routes = {},
    hooks = {}
  apply({
    on: (key, fn) => {
      hooks[key] = fn
    },
    effect: (f) => f(),
    webServer: { register: (r) => (routes[r.path.split('/').pop()] = r) },
  })
  const emit = (type, data) => hooks['session/event']({ id: 's' }, { type, data })
  emit('turn/start', { turn: 1 })
  emit('tool/call', { callId: 'y', name: 'bash', arguments: 'PRIVATE' })
  const peek = async (view) =>
    (
      await routes.monitor
        .resource(
          new Request('http://localhost' + routes.monitor.path, {
            headers: { 'x-dsh-monitor-session': 's', 'x-dsh-monitor-view': view },
          }),
        )
        .json()
    ).turn
  const brief = await peek('report')
  assert.equal(brief.calls, 1)
  assert.ok(brief.changes)
  for (const k of ['tokens', 'partial', 'rows']) assert.ok(!(k in brief))
  assert.doesNotMatch(summaryText(brief, true), /PRIVATE|Token/)
  assert.equal((await peek('full')).rows.length, 1)
  const runtime = await routes.runtime.resource().json()
  assert.equal(runtime.work[0].tool, 'shell')
  assert.doesNotMatch(JSON.stringify(runtime), /PRIVATE|bash/)
  hooks['session/disposed']({ id: 's' })
  assert.deepEqual((await routes.runtime.resource().json()).work, [])
})
