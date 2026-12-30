// This module consumes only state and timing facts, never tool inputs or model output.
export const DONE_MS = 30 * 60000
export const SLOW_MS = 120000
export const SILENT_MS = 180000
export const RETRY_MS = 90000
export const LARGE_CHANGE = 15

// The runtime already carries recent end events. Keep only the newest known end per session.
// Running sessions supersede old completions, even during a delayed host status refresh.
export function workFacts(data, previous = [], now = 0) {
  const byId = new Map()
  for (const item of previous) if (item.end != null && item.end + DONE_MS > now) byId.set(item.id, item)
  for (const e of data.recent || []) {
    if (e.kind !== 'turn' || !e.sessionId) continue
    byId.delete(e.sessionId)
    if (e.outcome === 'done' && e.at + DONE_MS > now)
      byId.set(e.sessionId, { id: e.sessionId, end: e.at, duration: e.duration })
  }
  while (byId.size > 64) byId.delete(byId.keys().next().value)
  for (const [id, phase] of data.driving || []) byId.set(id, { id, phase })
  for (const job of data.work || []) byId.set(job.id, job)
  return [...byId.values()]
}

// Schedule one alarm at a real state transition, never a continuous background UI tick.
export function nextWarning(work, now) {
  let next = Infinity
  for (const job of work || []) {
    if (!job.phase || job.tool === 'ask') continue
    const boundary = job.tool ? job.toolSince + SLOW_MS : job.last + SILENT_MS
    if (boundary > now) next = Math.min(next, boundary)
    const until = job.errorAt + RETRY_MS + 1
    if (job.errors >= 3 && until > now) next = Math.min(next, until)
  }
  return next
}

export function warning(job, now) {
  if (!job || job.end != null || job.tool === 'ask') return
  if (job.errors >= 3 && now >= job.errorAt && now - job.errorAt <= RETRY_MS) return 'retry'
  if (job.tool && now - job.toolSince >= SLOW_MS) return 'slow'
  if (!job.tool && now - job.last >= SILENT_MS) return 'quiet'
}

// Do not treat a manual unread mark alone as evidence of a successful turn.
export function progress(state, session, job, now) {
  if (state?.running || session.running || job?.phase) {
    const live = job?.phase ? job : undefined
    return { kind: warning(live, now) || 'running', job: live }
  }
  if (
    state?.completionUnread &&
    !state.completionFailed &&
    job?.end != null &&
    now - job.end < DONE_MS &&
    now >= job.end
  )
    return { kind: 'done', job }
}

export function groupOf(kind) {
  if (kind === 'done') return 'done'
  if (['running', 'slow', 'quiet', 'retry'].includes(kind)) return 'running'
  return 'waiting'
}
export function priority(kind) {
  if (kind === 'done') return 4
  if (kind === 'running') return 3
  if (groupOf(kind) === 'running') return 2
  return kind === 'failure' ? 1 : 0
}

export function boardView(rows) {
  const counts = { waiting: 0, running: 0, done: 0 }
  const alerts = []
  for (const row of rows) {
    counts[groupOf(row.kind)]++
    if (row.kind !== 'running') alerts.push(row)
  }
  const tone = counts.waiting ? 'waiting' : alerts.length > counts.done ? 'warning' : 'done'
  return { counts, alerts, tone }
}

const activities = {
  read: ['读取文件', 'Reading'],
  search: ['搜索项目', 'Searching'],
  edit: ['修改文件', 'Editing'],
  web: ['网络工具', 'Web'],
  shell: ['执行命令', 'Command'],
  agent: ['调用助手', 'Delegating'],
  ask: ['请求输入', 'Requesting input'],
  other: ['工具执行中', 'Tool running'],
}
export function describeJob(row, zh) {
  const { kind, job } = row
  const tool = job?.tool || (job?.phase === 'tool' ? 'other' : null)
  const name = activities[tool]?.[zh ? 0 : 1]
  if (kind === 'running') return name || (zh ? '运行中' : 'Running')
  if (kind === 'slow') return (name || '') + (zh ? '已满 2 分钟' : ' · 2 min+')
  if (kind === 'quiet') return zh ? '3 分钟未见新步骤' : 'No new step for 3 min'
  if (kind === 'retry') {
    const label = activities[job.errorKind]?.[zh ? 0 : 1] || (zh ? '工具' : 'Tool')
    return zh ? label + '连续失败 ' + job.errors + ' 次' : label + ' · ' + job.errors + ' failures'
  }
}

export function sampleBoard(now) {
  return [
    {
      id: '1',
      name: ['确认支付回调方案', 'Verify payment flow'],
      project: 'payments',
      kind: 'approval',
      since: now - 46000,
    },
    {
      id: '2',
      name: ['修复构建脚本', 'Fix the build script'],
      project: 'web-client',
      kind: 'retry',
      job: { start: now - 204000, errorKind: 'shell', errors: 3 },
    },
    {
      id: '3',
      name: ['整理账户设置页', 'Account preferences'],
      project: 'web-client',
      kind: 'running',
      job: { start: now - 82000, tool: 'edit' },
    },
    {
      id: '4',
      name: ['更新接口文档', 'Update API docs'],
      project: 'docs',
      kind: 'done',
      job: { duration: 92000, end: now - 35000 },
    },
  ]
}
