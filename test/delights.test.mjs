import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const clientSource = fs.readFileSync(path.join(root, 'client.js'), 'utf8')
const hostModule = await import(pathToFileURL(path.join(root, 'index.js')).href)
const key = 'dsh-interaction-delights:settings:v1'

function createStorage(initial = {}) {
  const data = new Map(Object.entries(initial))
  return {
    getItem(name) {
      return data.has(name) ? data.get(name) : null
    },
    setItem(name, value) {
      data.set(name, String(value))
    },
    removeItem(name) {
      data.delete(name)
    },
  }
}

function loadClient(storage = createStorage(), hooks = {}) {
  let definition
  const fakeWindow = Object.assign(new EventTarget(), {
    localStorage: storage,
    __ModuleLoader__: {
      load(value) {
        definition = value
      },
    },
  })
  new Function('window', clientSource)(fakeWindow)
  const React = {
    Fragment: Symbol('Fragment'),
    createElement(type, props, ...children) {
      return { type, props: props || {}, children }
    },
    useEffect() {},
    useLayoutEffect() {},
    useRef(value) {
      return { current: value }
    },
    useState(value) {
      return [value, () => {}]
    },
    ...hooks,
  }
  const mod = definition.factory(() => React)
  const registrations = new Map()
  const ctx = {
    locale: { getSnapshot: () => ({ active: 'zh-CN' }) },
    slots: {
      inject(slot, callback) {
        callback()
      },
      register(meta, render) {
        registrations.set(meta.id, render)
        return () => {}
      },
    },
  }
  mod.apply(ctx)
  return { mod, registrations, storage, fakeWindow }
}

function textOf(element) {
  if (element === null || element === undefined || element === false) return ''
  if (typeof element === 'string' || typeof element === 'number') return String(element)
  if (!element || typeof element !== 'object') return ''
  return (element.children || []).map(textOf).join('')
}

function renderTurnSeal(env, { reply = '', seq = 1, reducedMotion = false } = {}) {
  const children = Array.isArray(reply) ? reply : [{ kind: 'text', text: reply }]
  const snapshot =
    reply === null
      ? null
      : {
          locations: { getTurn: (turn) => (turn === 1 ? ['n1'] : []) },
          nodes: {
            get: (nodeKey) =>
              nodeKey === 'n1' ? { kind: 'assistant-step', data: { blocks: children } } : undefined,
          },
        }
  const wrap = env.registrations.get('turn-tail-delights')({
    sessionId: 'session-a',
    seq,
    turn: 1,
    useChat: (selector) => selector(snapshot),
    useMediaQuery: () => reducedMotion,
  })
  return wrap ? wrap.type(wrap.props) : null
}

test('settings default, sanitize, and persist', () => {
  const storage = createStorage({
    [key]: JSON.stringify({ quiet: 'yes', composer: false, duration: 'long', junk: 1 }),
  })
  const env = loadClient(storage)
  const api = env.mod.__testing
  assert.deepEqual(api.getSettings(), {
    quiet: false,
    displayMode: 'buddy',
    onlyRequests: false,
    companion: true,
    collaboration: true,
    receiptStats: false,
    whaleColor: 'blue',
    whaleSize: 'regular',
    outfit: 'none',
    whalePosition: null,
    trackHabits: false,
    packs: [],
    cooldown: 3,
    composer: false,
    promptEggs: true,
    stamps: true,
    fortune: true,
    pulses: true,
    confetti: true,
    duration: 'long',
    customTrigger: '',
    customStamp: '',
    customTone: 'classic',
    favoriteEgg: '',
  })
  api.updateSettings({ quiet: true, duration: 'short' })
  assert.equal(api.getSettings().quiet, true)
  assert.deepEqual(JSON.parse(storage.getItem(key)), api.getSettings())
  assert.equal(api.durationScale({ duration: 'short' }), 0.7)
  assert.equal(api.durationScale({ duration: 'long' }), 1.5)
  assert.deepEqual(api.sanitizeSettings({ quiet: false, composer: false, duration: 'wat' }), {
    quiet: false,
    displayMode: 'buddy',
    onlyRequests: false,
    companion: true,
    collaboration: true,
    receiptStats: false,
    whaleColor: 'blue',
    whaleSize: 'regular',
    outfit: 'none',
    whalePosition: null,
    trackHabits: false,
    packs: [],
    cooldown: 3,
    composer: false,
    promptEggs: true,
    stamps: true,
    fortune: true,
    pulses: true,
    confetti: true,
    duration: 'normal',
    customTrigger: '',
    customStamp: '',
    customTone: 'classic',
    favoriteEgg: '',
  })
})

test('reply-aware stamps choose the right label, tone, and state transition', () => {
  const env = loadClient()
  const api = env.mod.__testing
  const cases = [
    ['测试文件 55 个，673 条测试全部通过', 1, 'green', '全绿', 'green'],
    ['抓到 bug，问题出在权限校验', 2, 'caught', '抓到了', 'red'],
    ['已修复这个 bug', 3, 'patched', '已改', 'blue'],
    ['这里无法确认，待验证', 4, 'unsure', '存疑', 'amber'],
    ['已安装并启用', 5, 'done', '交卷', 'classic'],
    ['我已经记下了', 6, 'noted', '记下了', 'classic'],
    ['哈哈', 0, 'reviewed', '已阅', 'classic'],
    ['哈哈', 1, 'wrap', '收工', 'classic'],
    ['哈哈', 2, 'next', '下一把', 'classic'],
  ]
  for (const [reply, seq, stampKey, label, tone] of cases) {
    assert.equal(api.stampKeyForReply(reply, seq), stampKey)
    assert.equal(api.TURN_STAMP_WORDS.zh[stampKey], label)
    assert.equal(api.STAMP_TONES[stampKey] || 'classic', tone)
    const rendered = renderTurnSeal(env, { reply, seq })
    assert.equal(rendered.props['data-tone'], tone)
    assert.equal(textOf(rendered), label)
  }
  const green = renderTurnSeal(env, { reply: '测试全部通过' })
  assert.equal(green.props['data-tone'], 'green')
  assert.equal(textOf(green), '全绿')
})

test('failed, empty, and tool-only turns do not get a seal', () => {
  const env = loadClient()
  assert.equal(renderTurnSeal(env, { reply: null }), null)
  assert.equal(renderTurnSeal(env, { reply: [{ kind: 'tool-call' }] }), null)
  assert.equal(renderTurnSeal(env, { reply: [{ kind: 'reasoning', text: 'thinking' }] }), null)
  assert.equal(renderTurnSeal(env, { reply: [{ kind: 'text', text: 'hello' }] }).type, 'button')
  assert.notEqual(renderTurnSeal(env, { reply: [{ kind: 'image' }] }).type, undefined)
})

test('settings gate layers and switch stamps to static controls', () => {
  const env = loadClient()
  const api = env.mod.__testing
  api.updateSettings({ confetti: false })
  const noConfetti = renderTurnSeal(env, { reply: '已改好' })
  assert.equal(noConfetti.type, 'span')
  assert.equal(noConfetti.props['data-static'], '')
  assert.equal(noConfetti.props.onClick, undefined)
  api.updateSettings({ stamps: false })
  assert.equal(renderTurnSeal(env, { reply: '已改好' }), null)
  api.updateSettings({ stamps: true, quiet: true })
  assert.equal(renderTurnSeal(env, { reply: '已改好' }), null)
})

test('reduced-motion stamps are static and never buttons', () => {
  const env = loadClient()
  const rendered = renderTurnSeal(env, { reply: '已改好', reducedMotion: true })
  assert.equal(rendered.type, 'span')
  assert.equal(rendered.props['data-static'], '')
  assert.equal(rendered.props.onClick, undefined)
})

test('personal trigger must be trailing, valid, and not a built-in trigger', () => {
  const api = loadClient().mod.__testing
  assert.equal(api.isValidCustomTrigger('老板来了'), true)
  assert.equal(api.isValidCustomTrigger('tokens'), false)
  assert.equal(api.isValidCustomTrigger(''), true)
  assert.equal(api.triggerAtEnd('老板来了', '老板来了').kind, 'personal')
  assert.equal(api.triggerAtEnd('好了 老板来了', '老板来了').kind, 'personal')
  assert.equal(api.triggerAtEnd('x老板来了', '老板来了'), null)
  assert.equal(api.triggerAtEnd('老板来了。', '老板来了'), null)
  assert.equal(api.triggerAtEnd('tokens', 'tokens').kind, 'tokens')
  assert.equal(api.triggerAtEnd('ship it', '').kind, 'ship')
  assert.equal(api.triggerAtEnd('ship it', 'it').kind, 'ship')
  assert.equal(api.triggerAtEnd('swarm it', 'it').kind, 'swarm')
  assert.equal(api.triggerAtEnd('context window', 'window').kind, 'window')
  assert.equal(api.triggerAtEnd('deja vu', 'vu').kind, 'deja')
  assert.equal(api.triggerAtEnd('it', 'it').kind, 'personal')
})

test('custom trigger and badge text are stored only as a complete pair', () => {
  const env = loadClient()
  const api = env.mod.__testing
  api.updateSettings({ customTrigger: '老板来了', customStamp: '摸鱼中', customTone: 'green' })
  assert.equal(api.getSettings().customTrigger, '老板来了')
  assert.equal(api.getSettings().customStamp, '摸鱼中')
  assert.equal(api.getSettings().customTone, 'green')
  api.updateSettings({ customTrigger: 'tokens' })
  assert.equal(api.getSettings().customTrigger, '')
  assert.equal(api.getSettings().customStamp, '')
  api.updateSettings({ customTrigger: '老板来了', customStamp: '', customTone: 'wat' })
  assert.equal(api.getSettings().customTrigger, '')
  assert.equal(api.getSettings().customTone, 'classic')
  assert.equal(api.getSettings().favoriteEgg, '')
})

test('habit store counts only local actions, computes streaks, unlocks eggs, and resets', () => {
  const env = loadClient(createStorage())
  const api = env.mod.__testing
  api.updateSettings({ trackHabits: true })
  api.resetHabits()
  const day1 = new Date(2026, 11, 26, 12, 0)
  const day2 = new Date(2026, 11, 27, 12, 0)
  const day3 = new Date(2026, 11, 28, 12, 0)
  api.recordHabit('visit', null, day1)
  api.recordHabit('visit', null, day2)
  api.recordHabit('visit', null, day3)
  for (let index = 0; index < 3; index++) api.recordHabit('stampClick', null, day3)
  for (let index = 0; index < 3; index++) api.recordHabit('trigger', 'tokens', day3)
  for (let index = 0; index < 2; index++) api.recordHabit('trigger', 'swarm', day3)
  let habits = api.getHabits()
  assert.equal(habits.daysSeen.length, 3)
  assert.equal(api.habitDayStreak(habits, day3), 3)
  assert.equal(api.habitTotalTriggers(habits), 5)
  assert.equal(api.habitTopTrigger(habits).name, 'tokens')
  assert.equal(api.habitTopHour(habits).hour, 12)
  assert.deepEqual(
    api
      .unlockedPersonalEggs(habits)
      .map((egg) => egg.id)
      .sort(),
    ['regular', 'stamp_addict', 'token_lover', 'trigger_hunter'],
  )
  api.recordHabit('quietOn', null, day3)
  api.recordHabit('quietOn', null, day3)
  const evening = new Date(2026, 11, 28, 20, 30)
  for (let index = 0; index < 3; index++) api.recordHabit('trigger', 'whale', evening)
  habits = api.getHabits()
  assert.equal(api.habitEveningCount(habits), 3)
  assert.equal(
    api.unlockedPersonalEggs(habits).some((egg) => egg.id === 'night_owl'),
    true,
  )
  assert.equal(
    api.unlockedPersonalEggs(habits).some((egg) => egg.id === 'quiet_walker'),
    true,
  )
  assert.equal(api.resolvePersonalEgg(api.getSettings(), habits).id, 'regular')
  api.updateSettings({ favoriteEgg: 'stamp_addict' })
  assert.equal(api.resolvePersonalEgg(api.getSettings(), habits).id, 'stamp_addict')
  const rendered = renderTurnSeal(env, { reply: '哈哈', seq: 0 })
  assert.equal(textOf(rendered), '再来一章')
  assert.equal(rendered.props['data-tone'], 'blue')
  assert.equal(JSON.parse(env.storage.getItem(api.HABITS_STORAGE_KEY)).stampClicks, 3)
  api.resetHabits()
  assert.equal(api.getHabits().daysSeen.length, 0)
  assert.equal(api.getHabits().stampClicks, 0)
  assert.deepEqual(api.getHabits().triggers, {})
  assert.equal(api.resolvePersonalEgg(api.getSettings(), api.getHabits()), null)
})

test('runtime snapshots ignore stale seq values and deliver only new events', () => {
  const api = loadClient().mod.__testing
  const ev = (seq, extra = {}) => ({ seq, kind: 'tool', ok: true, ...extra })
  assert.deepEqual(api.consumeRuntimeSnapshot(null, { seq: 24, recent: [ev(24)], last: ev(24) }), {
    lastSeq: 24,
    fresh: [],
  })
  assert.deepEqual(api.consumeRuntimeSnapshot(24, { seq: 2, recent: [ev(2)], last: ev(2) }), {
    lastSeq: 2,
    fresh: [],
  })
  assert.deepEqual(
    api
      .consumeRuntimeSnapshot(2, { seq: 4, recent: [ev(2), ev(3), ev(4)], last: ev(4) })
      .fresh.map((item) => item.seq),
    [3, 4],
  )
  assert.deepEqual(
    api.consumeRuntimeSnapshot(2, { seq: 3, recent: [], last: ev(3) }).fresh.map((item) => item.seq),
    [3],
  )
  assert.equal(api.runtimePulseText({ kind: 'tool', ok: false }, 'zh'), '工具翻车')
  assert.equal(api.runtimePulseText({ kind: 'status', status: 'running' }, 'en'), 'Working')
})

test('runtime events are filtered to the active session', () => {
  const api = loadClient().mod.__testing
  assert.equal(api.runtimeEventMatchesSession({ sessionId: 'a' }, 'a'), true)
  assert.equal(api.runtimeEventMatchesSession({ sessionId: 'b' }, 'a'), false)
  assert.equal(api.runtimeEventMatchesSession({ sessionId: null }, 'a'), true)
  assert.equal(api.runtimeEventMatchesSession({ sessionId: 'a' }, null), true)
})

test('host summary counts tool success, non-zero exits, errors, and status by session', async () => {
  const listeners = new Map()
  let route
  const ctx = {
    on(name, handler) {
      listeners.set(name, handler)
      return () => {}
    },
    effect(callback) {
      callback()
      return () => {}
    },
    webServer: {
      register(value) {
        route = value
        return () => {}
      },
    },
  }
  hostModule.apply(ctx)
  assert.equal(route.path, '/api/dsh-interaction-delights/runtime')
  const tools = listeners.get('tools/result')
  const status = listeners.get('agent/status')
  const agent = (id) => ({ session: { id } })
  tools({ name: 'pwsh', agent: agent('session-a') }, { isError: false, value: { exitCode: 0 } })
  tools({ name: 'pwsh', agent: agent('session-a') }, { isError: false, value: { exitCode: 23 } })
  tools({ name: 'read', agent: agent('session-b') }, { isError: true })
  status({ agent: agent('session-b'), status: 'running' })
  status({ agent: agent('session-b'), status: 'idle' })
  const data = await (await route.resource()).json()
  assert.equal(data.seq, 5)
  assert.deepEqual(data.stats, { tools: 3, toolsOk: 1, toolsError: 2, statusChanges: 2 })
  assert.equal(data.recent.length, 5)
  assert.deepEqual(
    data.recent.map((item) => [item.kind, item.ok, item.status, item.sessionId]),
    [
      ['tool', true, undefined, 'session-a'],
      ['tool', false, undefined, 'session-a'],
      ['tool', false, undefined, 'session-b'],
      ['status', undefined, 'running', 'session-b'],
      ['status', undefined, 'idle', 'session-b'],
    ],
  )
  for (let index = 0; index < 70; index++)
    tools({ agent: agent('session-a') }, { isError: false, value: { exitCode: 0 } })
  assert.equal((await (await route.resource()).json()).recent.length, 64)
})

test('tracking is opt-in, pauses when quiet, and retains old progress until reset', () => {
  const storage = createStorage()
  const env = loadClient(storage)
  const api = env.mod.__testing
  assert.equal(api.getSettings().trackHabits, false)
  api.recordHabit('stampClick')
  assert.equal(storage.getItem(api.HABITS_STORAGE_KEY), null)
  api.updateSettings({ trackHabits: true })
  assert.equal(api.getHabits().totalVisits, 1)
  api.recordHabit('trigger', 'coffee')
  const baseline = storage.getItem(api.HABITS_STORAGE_KEY)
  api.updateSettings({ quiet: true })
  api.recordHabit('settingsOpen')
  const second = loadClient(storage).mod.__testing
  assert.equal(storage.getItem(api.HABITS_STORAGE_KEY), baseline)
  second.updateSettings({ trackHabits: false, quiet: false })
  second.recordHabit('visit')
  assert.equal(storage.getItem(api.HABITS_STORAGE_KEY), baseline)
  second.resetHabits()
  assert.equal(second.getHabits().totalVisits, 0)
})

test('rare and hidden stamps unlock, equip, respect outcomes, and clear', () => {
  const env = loadClient()
  const api = env.mod.__testing
  api.updateSettings({ trackHabits: true })
  for (const name of ['whale', 'ship', 'fish', 'bug', 'firework', 'wrench', 'lamp', 'coffee'])
    api.recordHabit('trigger', name)
  assert.equal(api.unlockedPersonalEggs(api.getHabits()).filter((e) => e.rarity).length, 4)
  api.updateSettings({ favoriteEgg: 'day_shift' })
  assert.equal(textOf(renderTurnSeal(env, { reply: '哈哈' })), '准点收工')
  assert.equal(textOf(renderTurnSeal(env, { reply: '测试未全部通过' })), '未通过')
  assert.equal(textOf(renderTurnSeal(env, { reply: '已修复，效果待验证' })), '存疑')
  api.resetHabits()
  assert.deepEqual(api.unlockedPersonalEggs(api.getHabits()), [])
})

test('bundle, metadata, custom pack and old settings survive reload', () => {
  const storage = createStorage({
    [key]: JSON.stringify({ composer: false, customTrigger: '开工', customStamp: '你好' }),
  })
  const api = loadClient(storage).mod.__testing
  const pack = JSON.parse(fs.readFileSync(path.join(root, 'packs/desk.json'), 'utf8'))
  api.updateSettings({ packs: [{ ...pack, enabled: true }], cooldown: 10 })
  const next = loadClient(storage).mod.__testing
  assert.equal(
    next.PLUGIN_VERSION,
    JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version,
  )
  assert.equal(next.getSettings().customStamp, '你好')
  assert.equal(next.getSettings().composer, false)
  assert.equal(next.getSettings().cooldown, 10)
  assert.equal(next.triggerAtEnd('休息一下', '', next.getSettings().packs).stamp, '充电中')
})

test('another window can pause tracking, clear progress, and detach', () => {
  const { mod, fakeWindow } = loadClient()
  const api = mod.__testing
  const stop = api.observeStorage()
  const send = (key, value) =>
    fakeWindow.dispatchEvent(Object.assign(new Event('storage'), { key, newValue: JSON.stringify(value) }))
  api.updateSettings({ trackHabits: true })
  api.recordHabit('trigger', 'coffee')
  send(key, { trackHabits: false })
  api.recordHabit('trigger', 'coffee')
  assert.equal(api.getHabits().triggers.coffee, 1)
  send(api.HABITS_STORAGE_KEY, null)
  assert.equal(api.habitTotalTriggers(api.getHabits()), 0)
  stop()
  send(key, { trackHabits: true })
  assert.equal(api.getSettings().trackHabits, false)
})

test('Settings expose the request policy and mode on General and move secondary controls behind links', () => {
  const states = []
  let cursor = 0
  const env = loadClient(createStorage(), {
    useState(initial) {
      const index = cursor++
      if (!(index in states)) states[index] = initial
      return [
        states[index],
        (value) => {
          states[index] = value
        },
      ]
    },
  })
  env.fakeWindow.document = { activeElement: null }
  const widget = env.registrations.get('delights-settings')({
    useMobile: () => false,
    useDocumentPortal: () => 'portal',
  })
  function render() {
    cursor = 0
    const elements = []
    function visit(node) {
      if (Array.isArray(node)) return node.forEach(visit)
      if (!node?.props) return
      elements.push(node.props)
      node.children.forEach(visit)
    }
    visit(widget.type(widget.props))
    return elements
  }
  const click = (id) =>
    render()
      .find((p) => p.id === id)
      .onClick()
  const labels = () =>
    render()
      .filter((p) => typeof p.checked === 'boolean')
      .map((p) => p.label)
  const open = () =>
    render()
      .find((p) => p.className === 'dshg-button')
      .onClick()
  open()
  assert.deepEqual(
    render()
      .filter((p) => p.role === 'tab')
      .map((p) => p.id),
    ['dshg-tab-layers', 'dshg-tab-partner', 'dshg-tab-ticket', 'dshg-tab-packs'],
  )
  assert.deepEqual(labels(), ['安静模式', '仅在等我回应时举牌', '输入彩蛋', '回复印章'])
  click('dshg-link-effects')
  assert.deepEqual(labels(), ['会话签', '运行回执', '点击印章撒彩纸'])
  assert.equal(render().filter((p) => p.role === 'group').length, 2)
  click('dshg-back')
  for (const id of ['mine', 'album']) {
    click('dshg-link-' + id)
    assert.equal(render().find((p) => p.role === 'dialog')['data-page'], id)
    click('dshg-back')
  }
  click('dshg-tab-partner')
  render()
    .find((p) => p.className === 'dshg-close')
    .onClick()
  open()
  assert.equal(render().find((p) => p.role === 'dialog')['data-page'], 'layers')
  assert.equal(env.storage.getItem(key), null)
})
