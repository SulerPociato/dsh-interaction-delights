import assert from 'node:assert/strict'
import test from 'node:test'
import { attentionSnapshot, createAttention } from '../src/attention.js'
import { boardView, createDesk, nextRequest, noticePose, projectsOf } from '../src/work-board.js'
import { receiptText, reviewFiles, summaryText, turnTicket } from '../src/monitor-ui.js'
import { displaySettings, sanitizeSettings } from '../src/store.js'

const waiting = (id, kind = 'approval') => ({ id, kind, workspaceId: 'x' })
const mixed = [
  waiting('a'),
  waiting('b', 'failure'),
  waiting('c', 'slow'),
  waiting('f', 'running'),
  waiting('d', 'done'),
  waiting('e', 'done'),
]
test('Mixed work has one actionable request and five updates, not five requests', () => {
  const view = boardView(mixed)
  assert.deepEqual(view.counts, { waiting: 1, check: 2, running: 1, done: 2 })
  assert.equal(view.alerts.length, 5)
  assert.deepEqual(view.notices, [mixed[0]])
  assert.equal(noticePose(view.notices), 'thinking')
  assert.deepEqual(boardView(mixed.slice(1)).notices, mixed.slice(1, 3))
  assert.equal(boardView(mixed.slice(1)).tone, 'warning')
  assert.equal(boardView(mixed.slice(3)).tone, 'done')
  assert.equal(boardView([mixed[3]]).notices.length, 0)
})
test('Each warning and terminal state has a matching pose and priority', () => {
  for (const [kind, pose] of Object.entries({
    approval: 'thinking',
    question: 'thinking',
    plan: 'thinking',
    request: 'thinking',
    failure: 'fail',
    retry: 'fail',
    slow: 'sleep',
    quiet: 'sleep',
    done: 'done',
  })) {
    const v = boardView([waiting(kind, kind)])
    assert.equal(noticePose(v.notices), pose)
    assert.equal(v.group, pose === 'thinking' ? 'waiting' : pose === 'done' ? 'done' : 'check')
  }
  assert.equal(noticePose([]), null)
})
test('Request-only policy leaves every completion and warning on the board', () => {
  const v = boardView(mixed.slice(1), new Set(), true)
  assert.equal(v.notices.length, 0)
  assert.equal(v.alerts.length, 4)
  assert.equal(v.counts.done, 2)
  assert.equal(v.counts.check, 2)
})
test('Same-titled workspaces are distinct, mutes never depend on display names', () => {
  const sessions = { ids: ['a', 'b', 'c'], byId: { a: { id: 'a' }, b: { id: 'b' }, c: { id: 'c' } } }
  const items = ['a', 'b'].map((id) => ({ workspaceId: id, title: 'Project', sessionIds: [id] }))
  const states = new Map(
    sessions.ids.map((id) => [id, { pendingInteraction: { sessionId: id, kind: 'question' } }]),
  )
  const { rows } = attentionSnapshot(states, sessions, { items })
  const projects = projectsOf(rows)
  assert.equal(projects.length, 2)
  assert.notEqual(projects[0].name, projects[1].name)
  assert.deepEqual(projectsOf([...rows].reverse()), projects)
  const muted = new Set(['a'])
  assert.deepEqual(
    boardView(rows, muted).notices.map((row) => row.id),
    ['b', 'c'],
  )
  assert.equal(boardView(rows, muted).counts.waiting, 3)
  assert.equal(nextRequest(rows, 'c', muted).id, 'b')
  assert.equal(nextRequest(rows, 'b', muted).id, 'c')
  assert.equal(nextRequest(rows.slice(0, 1), 'z', muted), undefined)
  assert.equal(nextRequest(mixed.slice(1), 'a'), undefined)
})
test('Receipt handoff is only valid for the selected session for three seconds', () => {
  const desk = createDesk()
  desk.requestReceipt('a', 1)
  assert.equal(desk.receiptFor('wrong', 2), false)
  assert.equal(desk.receiptFor('a', 2999), true)
  assert.equal(desk.receiptFor('a', 3001), false)
  desk.requestReceipt('b', 2)
  desk.clearReceipt()
  assert.equal(desk.receiptFor('b', 2), false)
  assert.equal(createDesk().muted.size, 0)
})
test('Mode overrides do not change the stored preferences or enable tracking', () => {
  const old = sanitizeSettings({ confetti: false, stamps: true, whaleSize: 'large' })
  assert.equal(old.displayMode, 'buddy')
  assert.equal(old.onlyRequests, false)
  assert.equal(sanitizeSettings({ displayMode: 'legacy', onlyRequests: 'true' }).displayMode, 'buddy')
  for (const displayMode of ['work', 'compact']) {
    const raw = { ...old, displayMode }
    const mod = displaySettings(raw)
    assert.equal(mod.pulses, displayMode === 'work')
    for (const key of [
      'composer',
      'promptEggs',
      'fortune',
      'stamps',
      'collaboration',
      'confetti',
      'trackHabits',
      'receiptStats',
    ])
      assert.equal(mod[key], false, key)
    assert.deepEqual(displaySettings({ ...raw, displayMode: 'buddy' }), old)
  }
})

const files = [
  { name: 'ordinarySecret.js', added: 1, deleted: 1 },
  { name: '.env.name', attention: 'sensitive', outside: true },
  { name: 'configSecret', attention: 'config' },
  { name: 'blobSecret', binary: true },
  { name: 'hugeSecret', oversized: true },
]
const turn = {
  sessionId: 'secretProject',
  title: 'secretTitle',
  start: 0,
  end: 192000,
  outcome: 'done',
  calls: 21,
  ok: 19,
  failed: 2,
  cancelled: 0,
  unknown: 0,
  changes: { state: 'ready', files, total: 95, added: 301, deleted: 7 },
}
test('Review puts flags first, counts a file once and discloses partial coverage', () => {
  const report = reviewFiles(turn.changes)
  assert.deepEqual(report.flagged, files.slice(1))
  assert.equal(report.ordered.at(-1), files[0])
  assert.equal(report.omitted, 90)
  assert.equal(files[0].name, 'ordinarySecret.js')
  assert.match(summaryText(turn, true), /ordinarySecret/)
  assert.doesNotMatch(summaryText(turn, true), /\.env\.name/)
})
test('Both plain text totals and the PNG model omit every name, ID and path', () => {
  for (const zh of [true, false]) {
    const png = turnTicket(turn, 999999, zh)
    const text = receiptText(turn, zh)
    assert.doesNotMatch(text + JSON.stringify(png), /secret|\.env/i)
    assert.match(text, /03:12/)
    assert.match(text, /90/)
    assert.equal(png.rows.length, 8)
    assert.equal(png.rows[6][1], '5 / 95')
    assert.equal(png.rows[7][1], '4')
    assert.match(png.title, /部分|Partial/)
  }
})
test('Unavailable and missing reports never imply zero changes', () => {
  for (const state of ['unavailable', 'unreported', 'unsupported', 'pending']) {
    const data = { ...turn, changes: { state } }
    assert.equal(reviewFiles(data.changes), null)
    assert.match(receiptText(data, false), /No change report/)
    assert.equal(turnTicket(data, 500000, true).rows[4][1], '—')
  }
})
test('Rendered sign count, tooltip and mobile accessible name use the highest priority bucket', () => {
  const React = {
    createElement: (tag, attrs, ...children) => ({ tag, attrs, children }),
    useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
    useMemo: (f) => f(),
    useRef: () => ({}),
    useEffect: () => {},
    useLayoutEffect: () => {},
  }
  const now = Date.now()
  const status = new Map([
    ['a', { pendingInteraction: { sessionId: 'a', kind: 'approval' } }],
    ['b', { completionUnread: true, completionFailed: true }],
    ['c', { running: true }],
    ['f', { running: true }],
    ['d', { completionUnread: true }],
    ['e', { completionUnread: true }],
  ])
  const sessions = {
    ids: [...status.keys()],
    byId: Object.fromEntries([...status.keys()].map((id) => [id, { id }])),
  }
  const work = [
    { id: 'c', phase: 'tool', tool: 'edit', toolSince: now - 121000 },
    { id: 'f', phase: 'tool', tool: 'read', toolSince: now - 200 },
    { id: 'd', end: now - 1000 },
    { id: 'e', end: now - 500 },
  ]
  const render = createAttention(React, { useActivity: () => ({ snapshot: { work } }) })
  const prev = globalThis.window
  try {
    globalThis.window = { innerWidth: 900 }
    for (const mobile of [true, false]) {
      const props = {
        language: 'zh',
        mobile,
        settings: {},
        useSessions: () => sessions,
        useSessionStatus: () => status,
        xy: [300, 360],
        size: 56,
      }
      const sign = render(props).children[0]
      assert.equal(sign.attrs['aria-label'], '等你处理 · 1')
      assert.equal(sign.attrs.title, sign.attrs['aria-label'])
      assert.equal(sign.children[2].children[0], 1)
      assert.equal(render({ ...props, compact: true }).attrs['aria-label'], sign.attrs['aria-label'])
    }
  } finally {
    if (prev === undefined) delete globalThis.window
    else globalThis.window = prev
  }
})
