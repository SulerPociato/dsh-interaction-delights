import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { stampKeyForReply } from '../src/stamps.js'
import { canPlay } from '../src/cooldown.js'
import { parsePack, sanitizePacks } from '../src/packs.js'
import { CHINESE, triggerAtEnd } from '../src/triggers.js'
import { consumeRuntimeSnapshot, visiblePulses, watchRuntime } from '../src/runtime.js'
import { sanitizeSettings } from '../src/store.js'

const sample = JSON.parse(fs.readFileSync(new URL('../packs/desk.json', import.meta.url)))

test('negative, tentative and conditional replies do not celebrate', () => {
  for (const [expected, cases] of Object.entries({
    failed: [
      '测试未全部通过。',
      '测试没有全部通过，还有两个用例失败。',
      '并非所有测试都通过了。',
      '测试并未全绿，还有 2 个失败。',
      'Not all tests passed.',
      'No tests passed.',
      '8 tests passed, 1 failed',
      '部分测试通过',
    ],
    unsure: [
      '测试全部通过，但构建时还有报错',
      '没有完成。',
      '还不确定测试是否全部通过。',
      '已修复，但尚未验证。',
      'I am not sure this is fixed.',
      'not yet completed',
      '这个问题还没有修好',
    ],
    reviewed: [
      '如果测试全部通过，就可以发布。',
      'If all tests pass, ship it.',
      '测试全绿了吗？',
      '> 全部通过',
      String.fromCharCode(96) + '全部通过' + String.fromCharCode(96),
    ],
    green: [
      '测试全部通过，没有测试失败',
      'All tests passed, 0 failed',
      '测试全部通过。',
      'All tests passed.',
      'typecheck passed',
      '全部通过，0 个失败',
    ],
  }))
    for (const sentence of cases) assert.equal(stampKeyForReply(sentence, 0), expected, sentence)
})

test('Chinese trigger endings, custom trigger migration, punctuation and existing English', () => {
  assert.equal(Object.keys(CHINESE).length, 8)
  for (const [word, kind] of Object.entries(CHINESE)) {
    assert.equal(triggerAtEnd('今天' + word).kind, kind)
    assert.equal(triggerAtEnd(word + '。'), null)
  }
  assert.equal(triggerAtEnd('开工', '开工').kind, 'personal')
  assert.equal(triggerAtEnd('ship it', 'it').kind, 'ship')
})

test('cooldown is per effect, accepts exact boundary and can be disabled', () => {
  const times = new Map()
  assert.ok(canPlay(times, 'fish', 3, 0))
  assert.ok(!canPlay(times, 'fish', 3, 2999))
  assert.ok(canPlay(times, 'lamp', 3, 2999))
  assert.ok(canPlay(times, 'fish', 3, 3000))
  assert.ok(canPlay(times, 'fish', 0, 3001))
  assert.equal(sanitizeSettings({ cooldown: -1 }).cooldown, 3)
})

test('local pack lifecycle, matching, opt-in and storage validation', () => {
  const manifest = parsePack(sample)
  const disabled = sanitizePacks([manifest])
  assert.equal(triggerAtEnd('休息一下', '', disabled), null)
  const packs = sanitizeSettings({ packs: [{ ...manifest, enabled: true }] }).packs
  assert.equal(triggerAtEnd('休息一下', '', packs).stamp, '充电中')
  assert.equal(triggerAtEnd('来杯拿铁', '', packs).kind, 'coffee')
  assert.equal(triggerAtEnd('休息一下', '', []), null)
  assert.throws(() => parsePack(sample, packs), /duplicate/)
  assert.throws(() => parsePack({ ...sample, id: 'desk.other' }, packs), /conflict/)
  assert.throws(() => parsePack(sample, [], '休息一下'), /conflict/)
  assert.deepEqual(sanitizePacks([null, { junk: true }, ...packs]), packs)
})

test('pack validation rejects unexpected fields, reserved phrases and excessive data', () => {
  for (const item of [
    { effect: 'ship', trigger: '开工' },
    { effect: 'ship', trigger: 'TOKENS' },
    { effect: 'unknown', trigger: 'hello' },
    { effect: 'personal', trigger: 'test', tone: 'red', stamp: 'hello' },
    { effect: 'personal', trigger: 'test', tone: 'blue', stamp: 'x'.repeat(13) },
    { effect: 'fish', trigger: '123', script: 'invalid' },
    { effect: 'ship', trigger: 'x'.repeat(25) },
  ])
    assert.throws(() => parsePack({ ...sample, effects: [item] }))
  assert.throws(() => parsePack({ ...sample, src: 'external' }))
  assert.throws(() => parsePack({ ...sample, effects: Array(13).fill(sample.effects[0]) }))
  assert.throws(() => parsePack({ ...sample, effects: [sample.effects[0], sample.effects[0]] }))
  assert.throws(() => parsePack(sample, Array(8).fill(sample)), /limit/)
})

test('the active failure survives a burst of events and is not displaced by successes', () => {
  const recent = ['a', 'b', 'b', 'b', 'b'].map((sessionId, index) => ({
    kind: 'tool',
    sessionId,
    seq: index + 1,
    ok: index !== 0,
  }))
  const a = consumeRuntimeSnapshot(0, { seq: 5, recent }, 'a')
  assert.deepEqual(a, { lastSeq: 5, fresh: [recent[0]] })
  const crowded = recent.map((e) => ({ ...e, sessionId: 'a' }))
  assert.deepEqual(
    consumeRuntimeSnapshot(0, { seq: 5, recent: crowded }, 'a').fresh.map((e) => e.seq),
    [1, 5],
  )
  const pulses = crowded.reduce((prev, event) => visiblePulses(prev, { event }), [])
  assert.deepEqual(
    pulses.map((p) => p.event.seq),
    [1, 5],
  )
  assert.deepEqual(consumeRuntimeSnapshot(5, { seq: 5, recent }, 'a').fresh, [])
})

test('adaptive polling backs off, wakes up, skips stale history and releases listeners', async () => {
  const timers = new Map(),
    document = new EventTarget(),
    emitted = []
  let data = { seq: 0 },
    n = 0
  const win = {
    document,
    setTimeout(fn, ms) {
      timers.set(++n, { fn, ms })
      return n
    },
    clearTimeout(id) {
      timers.delete(id)
    },
    fetch: async () => ({ ok: true, json: async () => data }),
  }
  const flush = () => new Promise((r) => setImmediate(r))
  const stop = watchRuntime(
    win,
    () => 'a',
    (e) => emitted.push(e),
    () => {},
  )
  await flush()
  async function tick(ms) {
    assert.equal(timers.size, 1)
    const [[id, t]] = timers
    assert.equal(t.ms, ms)
    timers.delete(id)
    await t.fn()
  }
  await tick(700)
  await tick(1400)
  await tick(2800)
  data = { seq: 1, last: { seq: 1, kind: 'tool', sessionId: 'a', ok: false } }
  await tick(5000)
  assert.equal(emitted.length, 1)
  await tick(700)
  document.hidden = true
  document.dispatchEvent(new Event('visibilitychange'))
  assert.equal(timers.size, 0)
  data = { seq: 2, last: { seq: 2, kind: 'tool', sessionId: 'a', ok: true } }
  document.hidden = false
  document.dispatchEvent(new Event('visibilitychange'))
  await flush()
  assert.equal(emitted.length, 1)
  stop()
  document.dispatchEvent(new Event('visibilitychange'))
  assert.equal(timers.size, 0)
})
