// Per-session, bounded, in-memory view of the latest top-level turn.
// Tool arguments, result content and assistant messages never enter this model.
import { RETRY_MS } from './work-board.js'
import { turnOutcome } from './turn.js'

const MAX_SESSIONS = 64
const MAX_TOOLS = 120
const MAX_FILES = 80
const count = (v) => Number.isSafeInteger(v) && v >= 0
const kinds = new Map()
for (const [group, names] of Object.entries({
  read: 'read read_image read_file read_files view view_file open_file list ls list_dir list_files',
  search: 'search grep glob find find_files search_files rg code_search',
  edit: 'edit write str_replace_editor apply_patch edit_file write_file multi_edit replace replace_file batch_edit',
  shell:
    'shell exec exec_command run_terminal_cmd command run_command powershell pwsh bash terminal terminal_open terminal_send terminal_read terminal_signal terminal_close terminal_list',
  web: 'web_search web_fetch browser computer_use',
  ask: 'ask_user_question request_user_input',
  agent: 'subagent spawn_agent delegate task',
}))
  for (const name of names.split(' ')) kinds.set(name, group)

function fileInfo(file) {
  const path = typeof file.display === 'string' ? file.display : file.path
  if (typeof path !== 'string' || !path) return null
  const clean = path.replaceAll('\\', '/').replace(/[\p{Cc}\p{Cf}]/gu, '')
  const outside = /^(?:\/|~|[a-z]:)|(?:^|\/)\.\.(?:\/|$)/i.test(clean)
  const base = clean.split('/').pop()
  const attention = /^(\.env(?:\.|$)|\.npmrc$|id_(?:rsa|ed25519)$)|\.(?:pem|key|pfx)$/i.test(base)
    ? 'sensitive'
    : /^(?:package(?:-lock)?\.json|pnpm-lock\.yaml|yarn\.lock|pyproject\.toml|Cargo\.toml|go\.mod|cordis\.patch\.yml)$/i.test(
          base,
        )
      ? 'config'
      : null
  return {
    name: (outside ? base : clean).slice(-220),
    outside,
    attention,
    added: count(file.added) ? file.added : null,
    deleted: count(file.deleted) ? file.deleted : null,
    binary: !!file.binary,
    oversized: !!file.oversized,
  }
}

// The recorder writes its summary just AFTER emitting workspace/changes.
// Only resolve the announced sequence on demand. Never request a diff.
function changes(turn, workspace, now) {
  if (!workspace?.summary) return { state: 'unsupported' }
  if (turn.seq == null) return { state: turn.end == null || now - turn.end < 2500 ? 'pending' : 'unreported' }
  try {
    const report = workspace.summary(turn.id, turn.seq)
    if (!report || report.turn !== turn.turn || !Array.isArray(report.files)) return { state: 'unavailable' }
    const files = report.files.slice(0, MAX_FILES).map(fileInfo).filter(Boolean)
    return {
      state: 'ready',
      files,
      total: count(report.total) ? Math.max(report.total, files.length) : files.length,
      added: count(report.added) ? report.added : null,
      deleted: count(report.deleted) ? report.deleted : null,
    }
  } catch {
    return { state: 'unavailable' }
  }
}

export function createMonitor(clock = Date.now) {
  const sessions = new Map()
  // Match by tool category in result order. Native corrections do not create a second result.
  function live(driving) {
    const work = []
    for (const [id, phase] of driving) {
      const turn = sessions.get(id)
      if (!turn || turn.end != null) continue
      const { start, last, rows } = turn
      const job = { id, phase, start, last }
      const active = rows.find((r) => r.status === 'running')
      if (active) {
        job.tool = active.kind
        job.toolSince = active.start
      }
      const settled = turn.settled
      const latest = settled.at(-1)
      if (latest?.status === 'failed' && latest.kind !== 'other' && latest.kind !== 'ask') {
        let errors = 0
        for (let i = settled.length - 1; i >= 0; i--) {
          const row = settled[i]
          if (row.status !== 'failed' || row.kind !== latest.kind || latest.end - row.end > RETRY_MS) break
          errors++
        }
        if (errors >= 3) Object.assign(job, { errors, errorAt: latest.end, errorKind: latest.kind })
      }
      work.push(job)
    }
    return work
  }
  function finish(t, row, status, now) {
    if (row.status !== 'running') {
      // A native non-zero exit can arrive after a generic successful session event.
      if (row.status !== 'ok' || !['failed', 'cancelled'].includes(status)) return
      t.ok--
    } else {
      t.active--
      row.end = Math.max(row.start, now)
      t.settled.push(row)
      if (t.settled.length > MAX_TOOLS) t.settled.shift()
    }
    t[status]++
    row.status = status
    t.last = now
  }
  function closePending(t, now, status) {
    for (const row of t.lookup.values()) if (row.status === 'running') finish(t, row, status, now)
    t.lookup.clear()
  }
  function session(id, event) {
    const type = event?.type
    const d = event?.data
    if (!id || typeof id !== 'string') return
    if (type !== 'turn/start' && !sessions.has(id)) return
    const now = clock()
    if (type === 'turn/start') {
      sessions.delete(id)
      if (sessions.size >= MAX_SESSIONS) sessions.delete(sessions.keys().next().value)
      sessions.set(id, {
        id,
        turn: count(d?.turn) ? d.turn : null,
        start: now,
        last: now,
        end: null,
        outcome: null,
        lookup: new Map(),
        rows: [],
        settled: [],
        step: 0,
        calls: 0,
        active: 0,
        ok: 0,
        failed: 0,
        cancelled: 0,
        unknown: 0,
        tokens: 0,
        samples: 0,
        missing: 0,
        seq: null,
      })
      return
    }
    const t = sessions.get(id)
    if (count(d?.turn) && t.turn !== null && t.turn !== d.turn) return
    if (type === 'workspace/changes') {
      if (count(event.seq) && event.seq > (t.seq ?? -1)) t.seq = event.seq
      return
    }
    if (t.end != null) return
    switch (type) {
      case 'step/start':
        closePending(t, now, 'unknown')
        t.step = count(d?.step) ? d.step : t.step + 1
        break
      case 'step/end':
        closePending(t, now, 'unknown')
        break
      case 'tool/call': {
        if (d?.callId != null && t.lookup.get(d.callId)?.status === 'running') return
        const row = {
          n: ++t.calls,
          step: count(d?.step) ? d.step : t.step,
          start: now,
          end: null,
          kind: kinds.get(d?.name) || 'other',
          status: 'running',
        }
        t.active++
        t.rows.push(row)
        t.lookup.set(d?.callId ?? Symbol(), row)
        if (t.rows.length > MAX_TOOLS) {
          const removed = t.rows.shift()
          if (removed.status === 'running') finish(t, removed, 'unknown', now)
          for (const [key, item] of t.lookup) if (item === removed) t.lookup.delete(key)
        }
        break
      }
      case 'tool/result': {
        const m = d?.message
        const row = t.lookup.get(m?.toolCallId ?? m?.source?.callId)
        if (!row || (count(d?.step) && row.step && row.step !== d.step)) return
        finish(t, row, m?.isError || d?.error ? 'failed' : 'ok', now)
        return
      }
      case 'assistant/message': {
        const u = d?.usage
        const total = count(u?.totalTokens)
          ? u.totalTokens
          : count(u?.inputTokens) && count(u?.outputTokens)
            ? u.inputTokens + u.outputTokens
            : null
        if (count(total)) {
          t.tokens += total
          t.samples++
        } else t.missing++
        break
      }
      case 'turn/end':
        t.outcome = turnOutcome(d?.reason?.kind)
        closePending(t, now, t.outcome === 'cancel' ? 'cancelled' : 'unknown')
        t.end = now
        break
      default:
        return
    }
    t.last = now
  }
  function result(id, callId, ok, cancelled) {
    const t = sessions.get(id)
    if (!t || t.end != null || callId == null) return
    const row = t.lookup.get(callId)
    if (row) finish(t, row, cancelled ? 'cancelled' : ok ? 'ok' : 'failed', clock())
  }
  function snapshot(id, workspace, brief = false, compact = false) {
    const t = sessions.get(id)
    if (!t) return null
    const {
      turn,
      start,
      last,
      end,
      outcome,
      step,
      calls,
      active,
      ok,
      failed,
      cancelled,
      unknown,
      samples,
      missing,
    } = t
    return {
      turn,
      start,
      last,
      end,
      outcome,
      step,
      calls,
      active,
      ok,
      failed,
      cancelled,
      unknown,
      ...(compact ? {} : { tokens: samples ? t.tokens : null, partial: !!missing }),
      ...(brief || compact ? {} : { rows: t.rows.map((row) => ({ ...row })) }),
      ...(brief ? {} : { changes: changes(t, workspace, clock()) }),
    }
  }
  return { session, result, live, snapshot, dispose: (id) => sessions.delete(id) }
}

export function mountMonitor(ctx, monitor, crew, dispose) {
  ctx.on('session/disposed', (session) => {
    monitor.dispose(session?.id)
    dispose?.(session?.id)
  })
  let workspace = null
  // An optional service. Hosts without workspace recording still get tool timing.
  ctx.inject?.(['workspaceChanges'], (scope) => {
    scope.effect(() => {
      workspace = scope.workspaceChanges
      return () => {
        workspace = null
      }
    })
  })
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        auth: 'required',
        path: '/api/dsh-interaction-delights/monitor',
        resource(request) {
          const headers = { 'cache-control': 'no-store' }
          let id
          try {
            id = decodeURIComponent(request?.headers?.get('x-dsh-monitor-session') || '')
          } catch {}
          if (!id || id.length > 512 || /[\p{Cc}]/u.test(id))
            return new Response(null, { status: 400, headers })
          const view = request.headers.get('x-dsh-monitor-view')
          const turn = monitor.snapshot(
            id,
            workspace,
            view === 'brief',
            view === 'brief' || view === 'report',
          )
          const helpers = [...crew.values()].filter((m) => m.sessionId === id).length
          return Response.json({ turn, helpers, now: Date.now() }, { headers })
        },
      }),
    'interaction-delights: per-session monitor',
  )
}
