import { chatSignal, turnOutcome, createUseTurn } from '../src/turn.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { apply } from '../index.js'
import { createLedger, LEDGER_KEY, periodStart, totals } from '../src/ledger.js'
import { createActivity, companionState, crewFor } from '../src/activity.js'
import { presentation, rehearsal } from '../src/crew.js'
import { ticketContent } from '../src/ticket.js'
import { sanitizeSettings } from '../src/store.js'

function host() {
  let route
  const emit = {}
  apply({
    on: (name, fn) => {
      emit[name] = fn
    },
    effect: (fn) => fn(),
    webServer: {
      register: (r) => {
        route = r
      },
    },
  })
  assert.equal(route.auth, 'required')
  return { emit, snapshot: () => route.resource().json() }
}
function memory() {
  const map = new Map()
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) }
}
test('Observer reads numeric usage only, excludes content and distinguishes missing usage from zero', async () => {
  const { emit, snapshot } = host()
  const session = { id: 'a' }
  const send = (type, data = {}) => emit['session/event'](session, { type, data })
  send('turn/start')
  assert.equal(companionState(await snapshot(), 'a', Date.now()), 'thinking')
  send('tool/call', { parameters: 'private' })
  assert.equal(companionState(await snapshot(), 'a', Date.now()), 'tool')
  for (const usage of [
    { inputTokens: 22, outputTokens: 3, totalTokens: 25 },
    { inputTokens: 20, outputTokens: 10 },
    { totalTokens: 0 },
    { totalTokens: -2 },
    null,
  ])
    send('assistant/message', { content: 'private', usage })
  send('turn/end', { reason: { kind: 'completed' } })
  const data = await snapshot()
  assert.equal(data.driving.length, 0)
  assert.deepEqual(
    data.recent.filter((e) => e.kind === 'usage').map((e) => e.tokens),
    [25, 30, 0, null, null],
  )
  assert.equal(data.last.outcome, 'done')
  assert.equal(companionState(data, 'a', Date.now()), 'done')
  assert.equal(companionState(data, 'b', Date.now()), 'idle')
  assert.equal(JSON.stringify(data).includes('private'), false)
})
test('Overlapping sibling runs survive the recent buffer, and return in completion order by parent', async () => {
  const { emit, snapshot } = host()
  const begin = (id, parent = 'a') => emit['subagent/start']({ id: 'private', runId: id, parentSessionId: parent })
  begin('private1')
  begin('private1')
  begin('private2')
  begin('private3', 'b')
  for (let n = 0; n < 70; n++)
    emit['tools/result']({ agent: { session: { id: 'b' } } }, { value: { exitCode: 0 } })
  assert.equal(crewFor(await snapshot(), 'a', Date.now()).length, 2)
  const end = (id, stopReason) =>
    emit['subagent/end']({ runId: id, stopReason, lastAssistantMessage: ['private'] })
  end('private2', 'aborted')
  end('private1', 'completed')
  end('private1', 'completed')
  end('private3', 'error')
  const data = await snapshot()
  assert.equal(data.crew.length, 0)
  assert.deepEqual(
    crewFor(data, 'a', Date.now()).map((x) => x.outcome),
    ['cancel', 'done'],
  )
  assert.deepEqual(
    crewFor(data, 'b', Date.now()).map((x) => x.outcome),
    ['fail'],
  )
  assert.deepEqual(crewFor(data, 'a', Date.now() + 6000), [])
  assert.deepEqual(crewFor(data, null, Date.now()), [])
  assert.equal(JSON.stringify(data).includes('private'), false)
})
test('Preview and quiet settings do not manufacture actual agent records', () => {
  assert.equal(rehearsal(2800).members.length, 3)
  assert.equal(
    rehearsal(6000).members.some((m) => m.outcome === 'fail'),
    true,
  )
  assert.equal(rehearsal(9600), null)
  const data = { crew: [{ sessionId: 'a', key: 2 }], driving: [['a', 'tool']] }
  assert.deepEqual(presentation(data, 'a', 0, { quiet: true, collaboration: true }), { members: [], mood: 'idle' })
  assert.deepEqual(presentation(data, 'a', 0, { collaboration: false }), { members: [], mood: 'tool' })
  assert.equal(presentation(data, 'a', 0, { collaboration: true }).members.length, 1)
})
test('Opt-in, bounded history, per-window session privacy, restart-safe deduplication and clear', () => {
  const storage = memory()
  let now = new Date(2026, 11, 28, 14, 0).getTime()
  const a = createLedger(storage, () => now),
    b = createLedger(storage, () => now)
  const rows = [
    { kind: 'tool', ok: true },
    { kind: 'tool', ok: false },
    { kind: 'usage', tokens: 315 },
    { kind: 'usage', tokens: null },
    { kind: 'crew', outcome: 'start' },
    { kind: 'crew', outcome: 'done' },
    { kind: 'turn', duration: 8000 },
  ].map((e, i) => ({ ...e, seq: i + 1, sessionId: 'private-session', at: now + 9000 }))
  a.collect(rows, 'host', 7)
  assert.equal(storage.getItem(LEDGER_KEY), null)
  a.setEnabled(true)
  b.setEnabled(true)
  now += 9000
  a.collect(rows, 'host', 7)
  a.collect(rows, 'host', 7)
  b.collect(rows, 'host', 7)
  const t = a.summary('today')
  assert.deepEqual([t.tools, t.errors, t.tokens, t.missing, t.agents, t.done, t.ms], [2, 1, 315, 1, 1, 1, 8000])
  assert.equal(storage.getItem(LEDGER_KEY).includes('private-session'), false)
  assert.equal(a.summary('session', 'private-session').tools, 2)
  assert.equal(b.summary('session', 'private-session').tools, 2)
  assert.equal(a.summary('session', 'another').tools, 0)
  a.collect([rows[0]], 'reboot', 1)
  assert.equal(a.summary('today').tools, 3)
  a.setEnabled(false)
  a.collect([{ kind: 'egg', at: now }])
  assert.equal(a.summary('today').eggs, 0)
  a.setEnabled(true)
  for (let n = 0; n < 40; n++) {
    now += 86400000
    a.collect([{ kind: 'egg', at: now }])
  }
  assert.equal(Object.keys(JSON.parse(storage.getItem(LEDGER_KEY)).days).length, 35)
  a.clear()
  assert.deepEqual(a.summary('session', 'private-session'), totals())
  assert.deepEqual(a.summary('month'), totals())
})
test('Local calendar cutoffs include Monday and the first of each month', () => {
  assert.equal(periodStart('week', new Date(2027, 0, 3, 14)), '2026-12-28')
  assert.equal(periodStart('month', new Date(2027, 0, 3, 14)), '2027-01-01')
  assert.equal(periodStart('today', new Date(2027, 0, 3, 14)), '2027-01-03')
})
test('Private tickets hide calendar, amounts and activity awards. Missing usage is never shown as zero', () => {
  const row = totals({ tools: 53, agents: 8, tokens: 9276, samples: 1, missing: 1 })
  const ticket = (masked) => ticketContent(row, 'zh', 'today', new Date(2026, 11, 28), masked)
  assert.ok(JSON.stringify(ticket(false)).includes('9,276 *'))
  assert.doesNotMatch(JSON.stringify(ticket(true)), /2026|53|9,276|指挥官/)
  assert.equal(ticketContent(totals(), 'zh', 'today', new Date(), false).rows[6][1], '—')
})
test('Dock positions, skin and stats are validated separately', () => {
  assert.equal(sanitizeSettings({}).receiptStats, false)
  assert.deepEqual(sanitizeSettings({ whalePosition: [-1, 2] }).whalePosition, null)
  assert.deepEqual(sanitizeSettings({ whalePosition: [0.3, 0.6] }).whalePosition, [0.3, 0.6])
  assert.equal(sanitizeSettings({ whaleColor: 'custom-script' }).whaleColor, 'blue')
})

test('Baseline, tab visibility, clearing and quiet mode bound what gets recorded', () => {
  const win = { document: { hidden: false }, localStorage: memory(), setTimeout, clearTimeout }
  const settings = { receiptStats: true, quiet: false }
  const a = createActivity(
    { useState: () => [null, () => {}], useEffect: () => {} },
    { getSettings: () => settings },
    win,
  )
  const now = Date.now()
  const event = (seq) => ({ at: Date.now(), seq, kind: 'tool', ok: true, sessionId: 'my-session' })
  const report = (seq, previous) => a.accept({ boot: 'a', seq, recent: [event(seq)] }, previous)
  report(2, null)
  assert.equal(a.ledger.summary('today').tools, 0)
  report(3, 2)
  report(89, 3)
  assert.equal(a.ledger.summary('today').tools, 2)
  assert.equal(a.ledger.summary('today').gaps, 1)
  a.trigger('my-session', 'lamp')
  assert.equal(a.useActivity().checkOut, 'my-session')
  assert.ok(a.useActivity().promptTime >= now)
  a.dismiss()
  assert.equal(a.useActivity().checkOut, null)
  win.document.hidden = true
  a.reset()
  a.trigger('my-session', 'lamp')
  assert.equal(a.useActivity().checkOut, null)
  win.document.hidden = false
  report(95, null)
  assert.deepEqual(a.useActivity().snapshot.recent, [])
  settings.quiet = true
  a.trigger('my-session', 'coffee')
  assert.equal(a.ledger.summary('today').eggs, 1)
  assert.equal(a.ledger.summary('session', 'my-session').tools, 2)
  a.sync({ key: LEDGER_KEY, newValue: null })
  assert.equal(a.ledger.summary('session', 'my-session').tools, 0)
  a.reset()
})
test('Blocked storage still permits a temporary receipt, clipped to the tracking interval', () => {
  const ledger = createLedger(undefined, () => 1000)
  ledger.setEnabled(true)
  ledger.collect([
    { at: 800, kind: 'turn', duration: 200 },
    { at: 1350, kind: 'turn', duration: 825 },
  ])
  assert.equal(ledger.isPersistent(), false)
  assert.equal(ledger.summary('today').turns, 1)
  assert.equal(ledger.summary('today').ms, 350)
  ledger.clear()
  assert.deepEqual(ledger.summary('today'), totals())
})
test('Cancellation is distinct from failed turns and a disposed session stops driving the companion', async () => {
  const { emit, snapshot } = host()
  const session = { id: 'q' }
  const send = (type, kind) => emit['session/event'](session, { type, data: { reason: { kind } } })
  send('turn/start')
  emit['agent/disposed']({ agent: { session } })
  assert.equal(companionState(await snapshot(), 'q', Date.now()), 'idle')
  send('turn/end', 'aborted')
  assert.equal(companionState(await snapshot(), 'q', Date.now()), 'cancel')
  send('turn/end', 'error')
  assert.equal(companionState(await snapshot(), 'q', Date.now()), 'fail')
  assert.equal(companionState(await snapshot(), 'q', Date.now() + 5000), 'idle')
  assert.equal(sanitizeSettings({ whaleSize: 'bogus' }).whaleSize, 'regular')
})

test('Only turn/end completes the companion, even if the driver changes status between tool calls', async () => {
  const { emit, snapshot } = host()
  const session = { id: 'active' },
    agent = { session }
  const send = (type, data = {}) => emit['session/event'](session, { type, data })
  const status = (status) => emit['agent/status']({ agent, status })
  const result = (callId, ok = true) => emit['tools/result']({ agent, callId }, { isError: !ok })
  const mood = async () => companionState(await snapshot(), session.id, Date.now())
  result('orphan')
  assert.equal(await mood(), 'idle')
  status('running')
  assert.equal(await mood(), 'thinking')
  send('turn/start')
  send('step/start')
  send('tool/call', { callId: 'private1' })
  send('tool/call', { callId: 'private2' })
  status('idle')
  result('private2')
  send('tool/result', { message: { toolCallId: 'private2' } })
  status('running')
  assert.equal(await mood(), 'tool')
  assert.doesNotMatch(JSON.stringify(await snapshot()), /private/)
  send('tool/result', { message: { toolCallId: 'private1' } })
  assert.equal(await mood(), 'thinking')
  result('private1')
  send('step/end')
  send('step/start')
  send('tool/call', { callId: 'private3' })
  result('private3', false)
  assert.equal(await mood(), 'thinking')
  assert.equal((await snapshot()).stats.toolsError, 1)
  send('step/end')
  send('step/start')
  send('assistant/message', { usage: { totalTokens: 3 } })
  send('step/end')
  assert.equal(await mood(), 'thinking')
  send('turn/end', { reason: { kind: 'completed' } })
  status('idle')
  assert.equal(await mood(), 'done')
  result('late', false)
  assert.equal(await mood(), 'done')
  send('turn/start')
  assert.equal(await mood(), 'thinking')
  send('turn/end', { reason: { kind: 'aborted' } })
  result('late')
  assert.equal(await mood(), 'cancel')
  assert.deepEqual(
    (await snapshot()).recent.filter((e) => e.kind === 'turn').map((e) => e.outcome),
    ['done', 'cancel'],
  )
})

test('Live Chat follows open steps, parallel tools and the final reply without waiting for polling', () => {
  const step = { step: 7, status: 'open' }
  const turn = { turn: 3, status: 'open', steps: [step] }
  const roots = [{ phase: 'preparing' }, { phase: 'start' }]
  const chat = {
    timeline: { turnOrder: [2, 3], turns: new Map([[3, turn]]) },
    locations: {
      getStep: (t, s) => {
        assert.deepEqual([t, s], [3, 7])
        return [0, 1]
      },
    },
    nodes: { get: (i) => ({ kind: 'tool-call', data: { root: roots[i] } }) },
  }
  assert.equal(chatSignal(null), null)
  assert.equal(chatSignal(chat), 'tool')
  roots[1] = { kind: 'tool-result', isError: true }
  assert.equal(chatSignal(chat), 'thinking')
  roots[0] = { phase: 'start' }
  assert.equal(chatSignal(chat), 'tool')
  step.status = 'closed'
  assert.equal(chatSignal(chat), 'thinking')
  const state = { recent: [{ at: Date.now(), sessionId: 'current', kind: 'turn', outcome: 'done' }] }
  assert.equal(presentation(state, 'current', Date.now(), {}, chatSignal(chat)).mood, 'thinking')
  turn.end = { type: 'turn/end', time: Date.now(), seq: 9, data: { reason: { kind: 'completed' } } }
  turn.status = 'closed'
  assert.equal(chatSignal(chat), turn.end)
  assert.deepEqual(['completed', 'aborted', 'error', 'blocked', 'max-tokens', undefined].map(turnOutcome), [
    'done',
    'cancel',
    'fail',
    'fail',
    'fail',
    'fail',
  ])
})
test('Sending and live session activity animate immediately, independent of draft revisions and host polling', () => {
  const useTurn = createUseTurn({
    useRef: () => ({ current: null }),
    useState: () => [null, () => {}],
    useEffect: () => {},
  })
  const read = (phase, running, enabled = true) =>
    useTurn(
      { sessionId: 'a', useInput: (select) => select({ phase }), useSession: (select) => select({ running }) },
      enabled,
    )
  assert.equal(read('sending', false), 'thinking')
  assert.equal(read('plain', true), 'thinking')
  assert.equal(read('plain', false), null)
  assert.equal(read('submitting', false), null)
  assert.equal(read('sending', true, false), null)
})
