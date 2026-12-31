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
  if (kind === 'done' || kind === 'running') return kind
  if (['failure', 'slow', 'quiet', 'retry'].includes(kind)) return 'check'
  return 'waiting'
}
export function priority(kind) {
  if (kind === 'done') return 4
  if (kind === 'running') return 3
  if (kind === 'failure') return 1
  return groupOf(kind) === 'check' ? 2 : 0
}

// The board is a complete inventory. A workspace mute only affects interruptions and shortcuts.
export function boardView(rows, muted = new Set(), onlyRequests = false) {
  const counts = { waiting: 0, check: 0, running: 0, done: 0 }
  const alerts = []
  const byGroup = { waiting: [], check: [], done: [] }
  for (const row of rows) {
    const group = groupOf(row.kind)
    counts[group]++
    if (group === 'running' || muted.has(row.workspaceId)) continue
    alerts.push(row)
    if (!onlyRequests || group === 'waiting') byGroup[group].push(row)
  }
  const group = ['waiting', 'check', 'done'].find((key) => byGroup[key].length)
  const notices = group ? byGroup[group] : []
  const tone = group === 'check' ? 'warning' : group
  return { counts, alerts, notices, group, tone }
}

// Keep the oldest first. When already on a pending request, continue after it and wrap.
export function nextRequest(rows, current, muted = new Set()) {
  const requests = rows.filter((row) => groupOf(row.kind) === 'waiting' && !muted.has(row.workspaceId))
  if (!requests.length) return
  const index = requests.findIndex((row) => row.id === current)
  return requests[(index + 1) % requests.length]
}

export function projectsOf(rows) {
  const projects = new Map()
  for (const { workspaceId, project } of rows)
    if (workspaceId && !projects.has(workspaceId)) projects.set(workspaceId, project)
  const labels = new Set(),
    duplicates = new Set()
  for (const title of projects.values()) {
    if (labels.has(title)) duplicates.add(title)
    labels.add(title)
  }
  return [...projects]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, name], index) => ({
      id,
      name: !name || duplicates.has(name) ? (name ? name + ' · ' : '') + '#' + (index + 1) : name,
    }))
}

// In-memory only. The DSH input slot can remount when navigating to a completed turn.
export function createDesk() {
  let destination
  return {
    muted: new Set(),
    scope: '',
    filter: 'all',
    requestReceipt(id, now = Date.now()) {
      destination = { id, until: now + 3000 }
    },
    receiptFor(id, now = Date.now()) {
      return !!destination && destination.id === id && now < destination.until
    },
    clearReceipt() {
      destination = undefined
    },
  }
}

export function noticePose(notices) {
  const row = notices[0]
  if (!row) return null
  if (groupOf(row.kind) === 'waiting') return 'thinking'
  if (row.kind === 'done') return 'done'
  if (row.kind === 'quiet' || row.kind === 'slow') return 'sleep'
  return 'fail'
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
      workspaceId: 'demo-payments',
      kind: 'approval',
      since: now - 46000,
    },
    {
      id: '2',
      name: ['修复构建脚本', 'Fix the build script'],
      project: 'web-client',
      workspaceId: 'demo-web-client',
      kind: 'retry',
      job: { start: now - 204000, errorKind: 'shell', errors: 3 },
    },
    {
      id: '3',
      name: ['整理账户设置页', 'Account preferences'],
      project: 'web-client',
      workspaceId: 'demo-web-client',
      kind: 'running',
      job: { start: now - 82000, tool: 'edit' },
    },
    {
      id: '4',
      name: ['更新接口文档', 'Update API docs'],
      project: 'docs',
      workspaceId: 'demo-docs',
      kind: 'done',
      job: { duration: 92000, end: now - 35000 },
    },
  ]
}
