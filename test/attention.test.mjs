import test from 'node:test'
import assert from 'node:assert/strict'
import { attentionSnapshot, panelPosition, sessionNavigator, signPosition } from '../src/attention.js'

function catalog(...ids) {
  return { ids, byId: Object.fromEntries(ids.map((id) => [id, { id, title: 'Task ' + id, running: false }])) }
}
const pending = (sessionId, kind = 'approval', key = kind) => ({
  pendingInteraction: { sessionId, kind, key },
})
const failure = { completionUnread: true, completionFailed: true }
const rows = (states, sessions = catalog(...Object.keys(states)), projects) =>
  attentionSnapshot(new Map(Object.entries(states)), sessions, projects).rows

test('Lists requests across sessions and projects, with only the effective request per session', () => {
  const data = rows(
    {
      a: { ...failure, ...pending('a'), running: true },
      b: pending('b', 'question'),
      c: pending('c', 'plan-review'),
    },
    catalog('b', 'c', 'a', 'b'),
    {
      items: [
        { sessionIds: ['a', 'b'], title: 'API' },
        { sessionIds: ['c'], title: 'Forms' },
      ],
    },
  )
  assert.deepEqual(
    data.map((r) => [r.id, r.kind, r.project]),
    [
      ['a', 'approval', 'API'],
      ['b', 'question', 'API'],
      ['c', 'plan', 'Forms'],
    ],
  )
})
test('Only unread failures are included and requests sort first', () => {
  const data = rows({
    a: failure,
    b: { completionUnread: true },
    c: { completionFailed: true },
    d: { ...failure, running: true },
    e: pending('e'),
  })
  assert.deepEqual(
    data.map((r) => r.kind),
    ['approval', 'failure'],
  )
  const sessions = catalog('a')
  sessions.byId.a.running = true
  assert.equal(rows({ a: failure }, sessions).length, 0)
})
test('Never links to archived, hidden, mismatched, migration or child-agent identities', () => {
  const list = catalog('a', 'b', 'c', 'd', 'e')
  list.byId.b.origin = 'subagent'
  list.byId.c.formatStatus = 'migration-required'
  list.byId.e.id = 'other'
  list.byId.f = { id: 'f' }
  assert.deepEqual(
    rows({ a: failure, b: failure, c: failure, d: pending('x'), e: failure, f: failure }, list, {
      archivedSessionIds: ['a'],
    }),
    [],
  )
})
test('A visible fork and future interaction kinds stay reachable without assuming approval', () => {
  const sessions = catalog('fork')
  Object.assign(sessions.byId.fork, { parentId: 'initial', origin: 'rewind' })
  assert.equal(rows({ fork: pending('fork', 'extension') }, sessions)[0].kind, 'request')
})
test('First observation follows the request identity across title refreshes, replacement and resolution', () => {
  const snap = (state, previous, now) =>
    attentionSnapshot(new Map([['a', state]]), catalog('a'), {}, previous, now)
  const first = snap(pending('a'), undefined, 15)
  const again = snap(pending('a'), first.seen, 40)
  assert.equal(again.rows[0].since, 15)
  const replacement = snap(pending('a', 'approval', 'another'), again.seen, 65)
  assert.equal(replacement.rows[0].since, 65)
  assert.equal(snap({}, replacement.seen, 100).seen.size, 0)
  assert.deepEqual([...first.seen.values()], [{ kind: 'approval', key: 'approval', since: 15 }])
})
test('Earlier observations precede new requests while a failed completion always comes last', () => {
  const prev = attentionSnapshot(
    new Map([
      ['z', pending('z')],
      ['a', failure],
    ]),
    catalog('a', 'z'),
    {},
    undefined,
    3,
  )
  const next = attentionSnapshot(
    new Map([
      ['z', pending('z')],
      ['a', failure],
      ['b', pending('b')],
    ]),
    catalog('a', 'b', 'z'),
    {},
    prev.seen,
    6,
  )
  assert.deepEqual(
    next.rows.map((row) => row.id),
    ['z', 'b', 'a'],
  )
})
test('No reading or copying interaction payloads, cwd or chat', () => {
  const list = catalog('a')
  const state = pending('a', 'question', 'opaque-id')
  const forbidden = {
    get() {
      throw Error('unexpected payload access')
    },
  }
  Object.defineProperty(state.pendingInteraction, 'questions', forbidden)
  Object.defineProperty(list.byId.a, 'cwd', forbidden)
  Object.defineProperty(list.byId.a, 'messages', forbidden)
  assert.deepEqual(Object.keys(rows({ a: state }, list)[0]).sort(), [
    'id',
    'kind',
    'name',
    'project',
    'since',
  ])
})
test('Bounds labels, strips directional controls and distinguishes identical names', () => {
  const ids = ['session-123456', 'session-456789']
  const list = catalog(...ids)
  for (const id of ids) list.byId[id].title = '\u202eTask\n' + '文'.repeat(200)
  const data = rows(Object.fromEntries(ids.map((id) => [id, failure])), list)
  assert.notEqual(data[0].name, data[1].name)
  assert.ok(data.every((r) => r.name.length <= 105 && !/[\u202e\n]/.test(r.name)))
})
test('An untitled session uses its short id instead of repeating the workspace name', () => {
  const list = catalog('a')
  list.byId.a = { id: 'a', displayTitle: 'Project' }
  const projects = { items: [{ title: 'Project', sessionIds: ['a'] }] }
  const [row] = rows({ a: failure }, list, projects)
  assert.equal(row.name, '')
  assert.equal(row.project, 'Project')
})
test('A missing catalog, status or optional navigation capability is safe', () => {
  assert.deepEqual(attentionSnapshot(undefined, undefined).rows, [])
  assert.deepEqual(attentionSnapshot(new Map([['a', failure]]), undefined).rows, [])
  assert.equal(sessionNavigator({})('a'), false)
})
test('Navigation is explicit, delegates exactly one id to the workspace and stops after unload', () => {
  const events = []
  let unload
  const open = sessionNavigator({
    inject(services, run) {
      assert.deepEqual(services, ['uiWorkspace'])
      run({
        effect(cb) {
          unload = cb()
        },
        uiWorkspace: { openSession: (id) => events.push(id) },
      })
    },
  })
  assert.deepEqual(events, [])
  assert.equal(open(''), false)
  assert.equal(open('selected'), true)
  unload()
  assert.equal(open('stale'), false)
  assert.deepEqual(events, ['selected'])
})
test('Placard keeps away from viewport edges and flips at the top for every buddy size', () => {
  for (const width of [280, 352, 1366])
    for (const size of [44, 56, 76, 62, 88, 118]) {
      for (const x of [4, width - size - 4])
        for (const y of [5, 80, 400]) {
          const { style, below } = signPosition([x, y], size, width, size < 60)
          assert.ok(style.left + x >= 6 && style.left + x + style.width <= width - 6)
          assert.ok(y + style.top >= 6)
          assert.equal(below, y === 5)
        }
    }
})
test('Floating list is clamped on narrow screens and placed above or below its anchor', () => {
  const anchor = { left: 290, width: 55, top: 25, bottom: 57 }
  assert.deepEqual(panelPosition(anchor, 336, 300, 352, 600), { left: 8, top: 65 })
  assert.deepEqual(panelPosition({ ...anchor, top: 560, bottom: 588 }, 336, 300, 352, 600), {
    left: 8,
    top: 252,
  })
  assert.equal(panelPosition(anchor, 336, 252, 352, 268).top, 8)
})
