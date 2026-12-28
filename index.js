/**
 * Host half of the interaction-delights plugin.
 *
 * The visual effects live in client.js. This half watches two live runtime
 * event streams and exposes a tiny, content-free summary at a local route so
 * the frame-wide Client overlay can show "tool settled" and "agent status" pills.
 */
export const inject = ['webServer']

const RUNTIME_PATH = '/api/dsh-interaction-delights/runtime'
const RECENT_LIMIT = 64

export function apply(ctx) {
  const runtime = {
    seq: 0,
    last: null,
    recent: [],
    stats: { tools: 0, toolsOk: 0, toolsError: 0, statusChanges: 0 },
  }

  const record = (event) => {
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
      !!result && !result.isError && !result.cancelled && !result.canceled && (exitCode === null || exitCode === 0)
    record({ kind: 'tool', ok, sessionId: sessionIdOf(exec && exec.agent) })
  })

  ctx.on('agent/status', ({ agent, status }) => {
    record({ kind: 'status', status: String(status), sessionId: sessionIdOf(agent) })
  })

  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: RUNTIME_PATH,
        auth: 'anonymous',
        resource() {
          return new Response(JSON.stringify(runtime), {
            status: 200,
            headers: {
              'content-type': 'application/json; charset=utf-8',
              'cache-control': 'no-store',
            },
          })
        },
      }),
    'interaction-delights: runtime summary route',
  )
}
