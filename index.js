/**
 * Host half of the interaction-delights plugin.
 *
 * The visual effects live in client.js. This half watches live runtime
 * event streams and exposes a tiny, content-free summary at a local route so
 * the frame-wide Client overlay can show "tool settled" and "agent status" pills.
 */
import { createMonitor, mountMonitor } from './src/monitor.js'
import { turnOutcome, toolProp } from './src/turn.js'

export const inject = ['webServer']

const RUNTIME_PATH = '/api/dsh-interaction-delights/runtime'
const RECENT_LIMIT = 64

export function apply(ctx) {
  // The event log's sequence excludes step and tool starts. The response revision covers those too.
  let revision = 0
  const crew = new Map()
  const driving = new Map()
  const turns = new Map()
  const monitor = createMonitor()
  mountMonitor(ctx, monitor, crew, (id) => {
    revision++
    driving.delete(id)
    turns.delete(id)
  })
  let serial = 0
  const runtime = {
    boot: Date.now().toString(36),
    seq: 0,
    reports: 0,
    last: null,
    recent: [],
    stats: { tools: 0, toolsOk: 0, toolsError: 0, statusChanges: 0 },
  }

  const record = (event) => {
    revision++
    const item = { ...event, seq: ++runtime.seq, at: Date.now() }
    runtime.last = item
    runtime.recent.push(item)
    if (runtime.recent.length > RECENT_LIMIT) runtime.recent.shift()
    if (item.kind === 'tool') {
      runtime.stats.tools += 1
      if (item.ok) runtime.stats.toolsOk += 1
      else runtime.stats.toolsError += 1
    } else if (item.kind === 'status') {
      runtime.stats.statusChanges += 1
    }
  }

  const sessionIdOf = (agent) =>
    agent && agent.session && typeof agent.session.id === 'string' ? agent.session.id : null

  ctx.on('tools/result', (exec, result) => {
    const value = result && result.value
    const exitCode =
      value && typeof value === 'object' && typeof value.exitCode === 'number' ? value.exitCode : null
    const ok =
      !!result &&
      !result.isError &&
      !result.cancelled &&
      !result.canceled &&
      (exitCode === null || exitCode === 0)
    const sessionId = sessionIdOf(exec?.agent)
    const turn = turns.get(sessionId)
    monitor.result(sessionId, exec?.callId, ok, result?.cancelled || result?.canceled)
    const prop = turn?.pending.get(exec?.callId)
    if (!ok && turn) turn.failedAt = Date.now()
    settleTool(sessionId, exec?.callId)
    record({ kind: 'tool', ok, sessionId, ...(prop ? { prop } : {}) })
  })

  ctx.on('agent/status', ({ agent, status }) => {
    const sessionId = sessionIdOf(agent)
    // Status describes the driver. An open turn has more specific state.
    if (sessionId && !turns.has(sessionId)) {
      if (status === 'running') remember(driving, sessionId, 'thinking')
      else if (status === 'idle') driving.delete(sessionId)
    }
    record({ kind: 'status', status: String(status), sessionId })
  })

  // Only transient numeric counters, phase flags and ephemeral child numbers
  // leave this observer. Never forward model output, prompts or tool names.
  function remember(map, key, value) {
    map.delete(key)
    map.set(key, value)
    if (map.size > 128) map.delete(map.keys().next().value)
  }
  // The tools service and the session log may both report the same result.
  // Keep call IDs in memory only and wait for all parallel calls to settle.
  function settleTool(id, callId) {
    const turn = turns.get(id)
    if (!turn || !turn.pending.delete(callId) || turn.pending.size) return
    remember(driving, id, 'thinking')
  }
  ctx.on('agent/disposed', ({ agent }) => {
    const id = sessionIdOf(agent)
    revision++
    driving.delete(id)
    turns.delete(id)
  })
  ctx.on('session/event', (session, event) => {
    const sessionId = session?.id
    if (typeof sessionId !== 'string' || !event) return
    const data = event.data
    monitor.session(sessionId, event)
    switch (event.type) {
      case 'workspace/changes':
        runtime.reports++
        revision++
        break
      case 'turn/start':
        revision++
        remember(turns, sessionId, { since: Date.now(), pending: new Map(), failedAt: null })
        remember(driving, sessionId, 'thinking')
        break
      case 'step/end':
      case 'step/start':
        if (!turns.has(sessionId)) break
        revision++
        turns.get(sessionId).pending.clear()
        remember(driving, sessionId, 'thinking')
        break
      case 'tool/result':
        revision++
        settleTool(sessionId, data?.message?.toolCallId ?? data?.message?.source?.callId)
        break
      case 'tool/call':
        if (!turns.has(sessionId)) break
        revision++
        turns.get(sessionId).pending.set(data?.callId, toolProp(data?.name))
        remember(driving, sessionId, 'tool')
        break
      case 'assistant/message': {
        const usage = data?.usage
        const count = (n) => Number.isSafeInteger(n) && n >= 0
        const total = count(usage?.totalTokens)
          ? usage.totalTokens
          : count(usage?.inputTokens) && count(usage?.outputTokens)
            ? usage.inputTokens + usage.outputTokens
            : null
        record({ kind: 'usage', sessionId, tokens: count(total) ? total : null })
        break
      }
      case 'turn/end': {
        const turn = turns.get(sessionId)
        const begin = turn?.since
        const reason = data?.reason?.kind
        turns.delete(sessionId)
        driving.delete(sessionId)
        record({
          kind: 'turn',
          sessionId,
          duration: begin == null ? null : Math.max(0, Date.now() - begin),
          outcome: turnOutcome(reason),
          ...(turn?.failedAt && reason === 'completed' ? { recovered: true, failedAt: turn.failedAt } : {}),
        })
        break
      }
    }
  })
  // A run is a residency, not the child session. A resumed child gets a new
  // runId, and concurrent runs may finish in any order.
  ctx.on('subagent/start', (info) => {
    if (!info?.runId || !info.parentSessionId || crew.has(info.runId)) return
    const member = { key: ++serial, sessionId: info.parentSessionId, since: Date.now() }
    remember(crew, info.runId, member)
    const concurrent = [...crew.values()].filter((m) => m.sessionId === member.sessionId).length
    record({ kind: 'crew', ...member, outcome: 'start', concurrent })
  })
  ctx.on('subagent/end', (info) => {
    const member = crew.get(info?.runId)
    if (!member) return
    crew.delete(info.runId)
    const outcome =
      info.stopReason === 'completed' ? 'done' : info.stopReason === 'aborted' ? 'cancel' : 'fail'
    record({ kind: 'crew', ...member, outcome })
  })

  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: RUNTIME_PATH,
        auth: 'required',
        resource(request) {
          const version = runtime.boot + '.' + revision
          if (request?.headers?.get('x-dsh-runtime-version') === version)
            return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } })
          return new Response(
            JSON.stringify({
              ...runtime,
              version,
              work: monitor.live(driving),
              crew: [...crew.values()],
              driving: [...driving].map(([id, phase]) => {
                const prop = phase === 'tool' && [...(turns.get(id)?.pending.values() || [])].find(Boolean)
                return prop ? [id, phase, prop] : [id, phase]
              }),
            }),
            {
              status: 200,
              headers: {
                'content-type': 'application/json; charset=utf-8',
                'cache-control': 'no-store',
              },
            },
          )
        },
      }),
    'interaction-delights: runtime summary route',
  )
}
