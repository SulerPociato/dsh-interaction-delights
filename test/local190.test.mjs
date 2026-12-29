import test from 'node:test'
import assert from 'node:assert/strict'
import { apply } from '../index.js'
import { chatSignal, useWorkProp } from '../src/turn.js'
import { pickProp } from '../src/props.js'
import { createStore } from '../src/store.js'
import {
  growthEggs,
  advanceJournal,
  cleanJournal,
  journalEvent,
  fingerprint,
  coffeeProgress,
} from '../src/growth.js'
import { sanitizeHabits, resolvePersonalEgg } from '../src/habits.js'
import { ticketContent } from '../src/ticket.js'
import { totals } from '../src/ledger.js'
import { toManifest, toForm, newForm, randomStamp, compatibleCopy } from '../src/designer.js'
import { planInstall, validatePublicPack } from '../src/catalog.js'
import { sanitizePacks } from '../src/packs.js'
import { triggerAtEnd } from '../src/triggers.js'

test('Prop cues are phase-specific and approval takes precedence without reading request text', () => {
  const id = 'a'
  const turn = { status: 'open', steps: [{ status: 'open', step: 2 }] }
  const chat = {
    timeline: { turnOrder: [1], turns: new Map([[1, turn]]) },
    locations: { getStep: () => [1] },
    nodes: new Map([[1, { kind: 'tool-call', data: { root: { phase: 'start', name: 'apply_patch' } } }]]),
  }
  const api = {
    sessionId: id,
    useSessionStatus: (f) => f(new Map([[id, { pendingInteraction: { kind: 'approval' } }]])),
    useChat: (f) => f(chat),
  }
  assert.equal(useWorkProp(api, true), 'approval')
  assert.equal(useWorkProp(api, false), null)
  assert.equal(chatSignal(chat, true), 'glasses')
  const prop = (m, p = null, crew = [], data = null, long = false) =>
    pickProp(m, p, crew, data, id, long, 4000)
  assert.equal(prop('tool', 'approval', [{ outcome: 'done' }]), 'approval')
  assert.equal(
    prop('tool', null, [], {
      driving: [
        ['b', 'tool', 'lens'],
        ['a', 'tool', 'glasses'],
      ],
    }),
    'glasses',
  )
  assert.equal(prop('thinking', null, [], null, true), 'formula')
  assert.equal(prop('thinking', null, [{ outcome: 'done' }]), 'report')
  assert.equal(
    prop('thinking', null, [], { recent: [{ kind: 'tool', sessionId: id, at: 3100, ok: false }] }),
    'repair',
  )
  assert.equal(
    prop('thinking', null, [], { recent: [{ kind: 'tool', sessionId: 'b', at: 3100, ok: false }] }),
    null,
  )
  assert.equal(prop('done', null, [{ outcome: 'done' }]), null)
  assert.equal(prop('cancel', null, [{ outcome: 'done' }]), null)
})

test('Host exports prop categories only, concurrent crew counts are per parent and recovery is per turn', async () => {
  const events = {}
  let route
  apply({
    on: (k, fn) => (events[k] = fn),
    effect: (fn) => fn(),
    webServer: {
      register: (r) => {
        route = r
      },
    },
  })
  const session = { id: 'a' }
  const send = (type, data) => events['session/event'](session, { type, data })
  const snap = () => route.resource().json()
  send('turn/start')
  send('tool/call', { callId: 'private1', name: 'web_search', arguments: 'private' })
  send('tool/call', { callId: 'private2', name: 'edit', arguments: 'private' })
  assert.deepEqual((await snap()).driving, [['a', 'tool', 'lens']])
  events['tools/result']({ agent: { session }, callId: 'private1' }, { isError: true })
  assert.deepEqual((await snap()).driving, [['a', 'tool', 'glasses']])
  for (const [i, parentSessionId] of ['a', 'b', 'a', 'a'].entries())
    events['subagent/start']({ parentSessionId, runId: 'private' + i })
  const start = (await snap()).recent.filter((e) => e.kind === 'crew')
  assert.deepEqual(
    start.map((e) => e.concurrent),
    [1, 1, 2, 3],
  )
  assert.deepEqual(
    start.flatMap((e) => journalEvent(e, 0)),
    ['pod'],
  )
  send('turn/end', { reason: { kind: 'completed' } })
  const recovered = (await snap()).last
  assert.ok(journalEvent(recovered, 0).includes('recovery'))
  assert.ok(!journalEvent(recovered, recovered.failedAt + 1).includes('recovery'))
  send('turn/start')
  send('turn/end', { reason: { kind: 'completed' } })
  assert.ok(!(await snap()).last.recovered)
  send('turn/start')
  events['tools/result']({ agent: { session } }, { isError: true })
  send('turn/end', { reason: { kind: 'aborted' } })
  const data = await snap()
  assert.ok(!data.last.recovered)
  assert.doesNotMatch(JSON.stringify(data), /private|web_search|edit/)
})

test('Five calendar days, no double counts, broken streak and permanent unlock', () => {
  const h = sanitizeHabits(null)
  const on = (d) => new Date(2026, 11, d, 12)
  for (const d of [25, 25, 26, 28, 28]) h.journal = advanceJournal(h, 'trigger', 'coffee', on(d))
  assert.equal(coffeeProgress(h.journal, on(28)), 1)
  assert.equal(coffeeProgress(h.journal, on(30)), 0)
  for (const d of [29, 30, 31, 32, 35]) h.journal = advanceJournal(h, 'trigger', 'coffee', on(d))
  assert.equal(h.journal.earned.caffeine, '2027-01-01')
  assert.equal(h.journal.streak, 1)
  assert.equal(resolvePersonalEgg({ favoriteEgg: 'caffeine' }, h).badge.zh, '满杯出发')
  assert.deepEqual(
    cleanJournal({
      earned: { unexpected: 1, pod: '2026-02-31' },
      last: 'bad',
      streak: 7,
      pending: ['not a digest'],
    }),
    cleanJournal(),
  )
})

test('New stamps require local habit opt-in, pause with quiet mode and clear with history', () => {
  const values = new Map()
  globalThis.window = { localStorage: { setItem: (k, v) => values.set(k, v), getItem: (k) => values.get(k) } }
  try {
    const s = createStore({})
    s.recordHabit('pod')
    assert.equal(values.size, 0)
    s.updateDelightSettings({ trackHabits: true })
    s.recordHabit('pod')
    s.updateDelightSettings({ quiet: true })
    s.recordHabit('recovery')
    assert.deepEqual(Object.keys(s.getHabits().journal.earned), ['pod'])
    s.updateDelightSettings({ quiet: false })
    for (let i = 0; i < 100; i++) s.recordHabit('trigger', 'fish')
    assert.ok(s.getHabits().journal.earned.angler)
    s.resetHabitStore()
    assert.deepEqual(s.getHabits().journal, cleanJournal())
  } finally {
    delete globalThis.window
  }
})
test('Midnight boundaries, monthly and masked ticket handling', () => {
  const d = (hour) => new Date(2026, 11, 28, hour)
  const event = (h) => ({ at: +d(h), kind: 'turn', outcome: 'done' })
  assert.deepEqual(journalEvent(event(0), 0), ['midnight'])
  assert.deepEqual(journalEvent(event(5), 0), [])
  const h = sanitizeHabits(null)
  h.journal = advanceJournal(h, 'midnight', null, d(2))
  const stamp = (scope, mask, now = d(12)) => ticketContent(totals(), 'zh', scope, now, mask, h).award
  assert.equal(stamp('today', false), '午夜潜航')
  assert.equal(stamp('month', true), undefined)
  assert.equal(stamp('session', false), undefined)
  assert.equal(stamp('today', false, new Date(2026, 11, 29)), undefined)
})

function design() {
  const form = newForm(true)
  form.author = 'test'
  form.effects[0].lines = '心愿成真\n顺利'
  form.effects.push({ trigger: '出发啦', effect: 'personal', tone: 'green', lines: '航行中\n靠岸' })
  return toManifest(form)
}
test('Visual packs survive JSON, reload, local install and random selection, with a separate 1.8 copy', () => {
  const pack = validatePublicPack(design())
  assert.deepEqual(toManifest(toForm(pack)), pack)
  const installed = sanitizePacks(planInstall(pack, []).next)
  const hit = triggerAtEnd('出发啦', '', installed)
  assert.equal(
    randomStamp(hit, () => 0),
    '航行中',
  )
  assert.equal(
    randomStamp(hit, () => 0.99),
    '靠岸',
  )
  assert.equal(
    randomStamp(triggerAtEnd('小小胜利', '', installed), () => 0.5),
    '顺利',
  )
  const legacy = validatePublicPack(compatibleCopy(pack))
  assert.deepEqual(legacy.effects[0], { trigger: '小小胜利', effect: 'firework' })
  assert.equal(legacy.effects[1].stamp, '航行中')
  assert.equal(legacy.effects[1].captions, undefined)
  assert.deepEqual(pack.effects[1].captions, ['靠岸'])
  assert.throws(() => planInstall(pack, [], '小小胜利'), /conflict/)
})
test('No script fields, malformed or excess captions, or undeclared colors', () => {
  const pack = design()
  for (const delta of [
    { captions: [] },
    { captions: 'bad' },
    { captions: ['<script>'] },
    { captions: ['a'.repeat(13)] },
    { captions: Array(6).fill('ok') },
    { captions: ['\u202e'] },
    { tone: 'url(foo)' },
    { url: 'x' },
  ]) {
    assert.throws(() => validatePublicPack({ ...pack, effects: [{ ...pack.effects[1], ...delta }] }))
  }
})
test('Publication award needs a matching manifest, no stored text, order independent', async () => {
  const pack = compatibleCopy(design()),
    h = sanitizeHabits(null),
    today = new Date()
  const mark = await fingerprint(pack)
  h.journal = advanceJournal(h, 'submission', mark, today)
  h.journal = advanceJournal(h, 'listed', await fingerprint({ ...pack, version: '1.0.1' }), today)
  assert.ok(!h.journal.earned.harbor)
  assert.doesNotMatch(JSON.stringify(h.journal), /航行中|出发啦|test/)
  h.journal = advanceJournal(
    h,
    'listed',
    await fingerprint(Object.fromEntries(Object.entries(pack).reverse())),
    today,
  )
  assert.ok(growthEggs.find((e) => e.id === 'harbor').unlocked(h))
  assert.deepEqual(h.journal.pending, [])
})
