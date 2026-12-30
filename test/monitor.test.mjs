import test from 'node:test'
import assert from 'node:assert/strict'
import { apply } from '../index.js'
import { createMonitor } from '../src/monitor.js'
import { elapsed, followMonitor, summaryText } from '../src/monitor-ui.js'

function rig() {
  let now = 1000
  const api = createMonitor(() => now)
  function emit(type, data = {}, seq = 1, id = 'A') {
    api.session(id, { type, data: { turn: 1, ...data }, seq })
  }
  const start = (callId, name = 'read', step = 1) =>
    emit('tool/call', { callId, name, step, arguments: 'PRIVATE_ARGUMENT' })
  const end = (callId, isError = false, step = 1) =>
    emit('tool/result', { message: { toolCallId: callId, isError, content: 'PRIVATE_BODY' }, step })
  const finish = (kind = 'completed') => emit('turn/end', { reason: { kind } })
  emit('turn/start')
  return {
    api,
    emit,
    start,
    end,
    finish,
    view: (workspace) => api.snapshot('A', workspace),
    tick: (n) => {
      now += n
    },
  }
}

test('Concurrent calls settle independently in start order with elapsed time and no command text', () => {
  const { api, emit, start, end, view, tick, finish } = rig()
  emit('step/start', { step: 1 })
  start('private-a', 'pwsh')
  tick(100)
  start('private-b', 'grep')
  tick(230)
  api.result('A', 'private-b', false, false)
  end('private-b')
  assert.equal(view().active, 1)
  assert.equal(view().failed, 1)
  assert.equal(view().rows[1].end - view().rows[1].start, 230)
  tick(90)
  end('private-a')
  api.result('A', 'private-a', true, false)
  finish()
  const data = view()
  assert.equal(data.outcome, 'done')
  assert.equal(data.ok, 1)
  assert.equal(data.calls, 2)
  assert.equal(data.active, 0)
  assert.deepEqual(
    data.rows.map((r) => [r.kind, r.status]),
    [
      ['shell', 'ok'],
      ['search', 'failed'],
    ],
  )
  assert.doesNotMatch(JSON.stringify(data), /private|pwsh|grep/i)
})

test('Generic success followed by a native non-zero exit counts one failure, not two tools', () => {
  const { api, start, end, view } = rig()
  start('a')
  end('a')
  api.result('A', 'a', false, false)
  api.result('A', 'a', false, false)
  assert.equal(view().failed, 1)
  assert.equal(view().ok, 0)
  assert.equal(view().calls, 1)
})
test('No missing or interrupted result is reported as a success', () => {
  const { api, start, finish, end, view, emit } = rig()
  start('1', 'some_private_name')
  emit('step/end')
  start('2', 'bash', 2)
  start('3', 'edit', 2)
  api.result('A', '2', false, true)
  finish('aborted')
  end('3', false, 2)
  assert.deepEqual(
    view().rows.map((r) => r.status),
    ['unknown', 'cancelled', 'cancelled'],
  )
  assert.equal(view().cancelled, 2)
  assert.equal(view().outcome, 'cancel')
  assert.equal(view().rows[0].kind, 'other')
})
test('Repeated call IDs in later steps, stale results, duplicates and cross-session events are isolated', () => {
  const { api, start, end, emit, view } = rig()
  start('1')
  start('1')
  end('1', true)
  emit('step/end')
  emit('step/start', { step: 2 })
  start('1', 'write', 2)
  end('1', false, 1)
  emit('turn/start', {}, 1, 'B')
  api.result('B', '1', true)
  assert.equal(view().active, 1)
  end('1', false, 2)
  assert.equal(view().ok, 1)
  assert.equal(view().failed, 1)
  assert.equal(api.snapshot('B').calls, 0)
  assert.equal(api.snapshot('C'), null)
  emit('turn/start', { turn: 2 })
  emit('turn/end', { turn: 1, reason: { kind: 'completed' } })
  assert.equal(view().calls, 0)
  assert.equal(view().end, null)
  api.dispose('A')
  assert.equal(view(), null)
})
test('Usage contains reported numbers only and missing counts remain unknown', () => {
  const { emit, view } = rig()
  assert.equal(view().tokens, null)
  for (const usage of [
    { totalTokens: 22, inputTokens: 99, outputTokens: 18 },
    { inputTokens: 10, outputTokens: 6 },
    undefined,
    { totalTokens: -7 },
  ])
    emit('assistant/message', { message: { content: 'PRIVATE' }, usage })
  assert.equal(view().tokens, 38)
  assert.equal(view().partial, true)
  assert.doesNotMatch(JSON.stringify(view()), /PRIVATE/)
})
test('Workspace report is lazy, can arrive after the turn, and uses the latest matching revision only', () => {
  const { api, view, emit, finish, tick } = rig()
  let reads = 0
  const service = {
    summary(id, seq) {
      assert.equal(id, 'A')
      assert.equal(seq, 12)
      reads++
      return {
        turn: 1,
        cwd: 'C:/PRIVATE',
        snapshot: { before: 'PRIVATE' },
        total: 1,
        added: 10,
        deleted: 2,
        files: [{ path: 'C:/PRIVATE/a', display: 'src/a.js', added: 10, deleted: 2 }],
      }
    },
    diff: () => assert.fail('must not open file contents'),
  }
  assert.equal(view().changes.state, 'unsupported')
  assert.equal(view(service).changes.state, 'pending')
  finish()
  assert.equal(view(service).changes.state, 'pending')
  tick(3500)
  assert.equal(view(service).changes.state, 'unreported')
  emit('workspace/changes', {}, 12)
  emit('workspace/changes', {}, 9)
  emit('workspace/changes', { turn: 2 }, 16)
  assert.equal(api.snapshot('A', service, true).changes, undefined)
  assert.equal(reads, 0)
  const data = view(service)
  assert.equal(reads, 1)
  assert.equal(data.changes.state, 'ready')
  assert.doesNotMatch(JSON.stringify(data), /PRIVATE/)
  assert.match(summaryText(data, true), /src\/a\.js/)
  assert.equal(
    view({
      summary() {
        throw Error('gone')
      },
    }).changes.state,
    'unavailable',
  )
  assert.equal(view({ summary: () => ({ turn: 9, files: [] }) }).changes.state, 'unavailable')
})
test('Copies mask sensitive and out-of-root filenames and omit binary content', () => {
  const { view, emit } = rig()
  emit('workspace/changes', {}, 111)
  const data = view({
    summary: () => ({
      turn: 1,
      files: [
        { display: 'C:\\SecretFolder\\MyDocument.bin', binary: true, added: 0, deleted: 0 },
        { display: 'src/.env.local', added: 8, deleted: 3 },
        { display: '../etc/local.pem', oversized: true },
        { display: 'package.json', added: 2, deleted: 2 },
        { display: 'src/test\u202e.js', added: 1, deleted: 1 },
      ],
    }),
  })
  const items = data.changes.files
  assert.equal(items[0].outside, true)
  assert.equal(items[1].attention, 'sensitive')
  assert.equal(items[2].oversized, true)
  assert.equal(items[3].attention, 'config')
  assert.equal(items[4].name, 'src/test.js')
  assert.doesNotMatch(JSON.stringify(data), /SecretFolder/)
  for (const zh of [true, false]) assert.doesNotMatch(summaryText(data, zh), /MyDocument|\.env|local.pem/)
})
test('Turn totals survive a bounded tail, and limits apply across sessions and files', () => {
  const { api, start, end, view, emit } = rig()
  for (let i = 0; i < 160; i++) {
    start(String(i))
    end(String(i))
  }
  emit('workspace/changes', {}, 80)
  const result = view({
    summary: () => ({ turn: 1, total: 200, files: Array(150).fill({ display: 'file' }) }),
  })
  assert.equal(result.calls, 160)
  assert.equal(result.ok, 160)
  assert.equal(result.rows.length, 120)
  assert.equal(result.changes.total, 200)
  assert.equal(result.changes.files.length, 80)
  for (let i = 0; i < 64; i++) emit('turn/start', {}, 1, 's' + i)
  assert.equal(api.snapshot('A'), null)
})
test('Host route is authenticated and private. Existing runtime has no paths, tool names or added events', async () => {
  const hooks = {},
    routes = {}
  const workspaceChanges = {
    summary: () => ({ turn: 1, files: [{ display: 'project-only.js', added: 3, deleted: 0 }] }),
  }
  const scope = { workspaceChanges, effect: (f) => f() }
  apply({
    on: (key, f) => {
      hooks[key] = f
    },
    effect: (f) => f(),
    inject: (keys, f) => {
      f(scope)
    },
    webServer: {
      register: (r) => {
        routes[r.path.split('/').pop()] = r
      },
    },
  })
  const r = routes.monitor
  assert.equal(r.auth, 'required')
  const get = (id, brief = false) =>
    r.resource(
      new Request('http://localhost' + r.path, {
        headers: { 'x-dsh-monitor-session': id, 'x-dsh-monitor-view': brief ? 'brief' : 'full' },
      }),
    )
  assert.equal(get('').status, 400)
  assert.equal(get('%zz').status, 400)
  const session = { id: 's1' }
  const event = (type, data = {}) =>
    hooks['session/event'](session, { type, data: { turn: 1, ...data }, seq: 3 })
  event('turn/start')
  event('tool/call', { callId: 'one', name: 'bash' })
  hooks['tools/result']({ callId: 'one', agent: { session } }, { value: { exitCode: 3, stdout: 'secret' } })
  event('tool/result', { message: { toolCallId: 'one' } })
  event('workspace/changes')
  hooks['subagent/start']({ runId: '1', parentSessionId: 's1' })
  const response = get('s1')
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const d = await response.json()
  assert.equal(d.helpers, 1)
  assert.equal(d.turn.failed, 1)
  assert.equal(d.turn.changes.files[0].name, 'project-only.js')
  assert.equal((await get('s1', true).json()).turn.rows, undefined)
  assert.equal((await get('s2').json()).turn, null)
  assert.doesNotMatch(JSON.stringify(d), /secret|bash|s1/)
  const state = await routes.runtime.resource().json()
  assert.equal(state.seq, 2)
  assert.doesNotMatch(JSON.stringify(state), /project-only|secret|bash/)
  hooks['session/disposed'](session)
  assert.equal((await get('s1').json()).turn, null)
})
test('Polling aborts on hide or unmount, ignores late data, and never starts without a session', async () => {
  let resume,
    listener,
    requests = 0,
    draws = 0,
    signal
  const win = {
    document: {
      hidden: false,
      addEventListener: (_, f) => {
        listener = f
      },
      removeEventListener: () => {
        listener = null
      },
    },
    setTimeout,
    clearTimeout,
    fetch: (url, init) => {
      signal = init.signal
      assert.equal(init.mode, 'same-origin')
      assert.ok(url.endsWith('/monitor'))
      assert.equal(init.headers['x-dsh-monitor-session'], 's%2F1')
      requests++
      return new Promise((r) => {
        resume = () => r(Response.json({ turn: null, now: 1 }))
      })
    },
  }
  followMonitor(win, '', false, () => assert.fail())
  assert.equal(requests, 0)
  const off = followMonitor(win, 's/1', false, () => draws++)
  win.document.hidden = true
  listener()
  assert.equal(signal.aborted, true)
  resume()
  await new Promise((r) => setImmediate(r))
  assert.equal(draws, 0)
  win.document.hidden = false
  listener()
  assert.equal(requests, 2)
  off()
  resume()
  await new Promise((r) => setImmediate(r))
  assert.equal(draws, 0)
  assert.equal(listener, null)
  assert.equal(signal.aborted, true)
})
test('Elapsed clock never wraps at an hour or goes negative', () => {
  assert.equal(elapsed(-3), '00:00')
  assert.equal(elapsed(12345), '00:12')
  assert.equal(elapsed(3723000), '1:02:03')
})
