import { watchRuntime } from './runtime.js'
import { elapsed } from './monitor-ui.js'
import {
  createDesk,
  nextRequest,
  noticePose,
  boardView,
  progress,
  priority,
  describeJob,
  nextWarning,
} from './work-board.js'
// Select only host-listed, navigable sessions. Never follow another session's chat.
const missing = () => undefined
const identity = (value) => value
// Ignore catalog refreshes when all sessions are idle and read.
function selectWaiting(status) {
  if (!status?.size) return null
  for (const state of status.values()) {
    if (state.pendingInteraction || state.completionUnread || state.running) return status
  }
  return null
}
const label = (value) =>
  typeof value === 'string'
    ? value
        .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ')
        .trim()
        .slice(0, 96)
    : ''

function need(status, id, session) {
  const pending = status?.pendingInteraction
  if (pending) {
    if (pending.sessionId !== id) return
    if (pending.kind === 'plan-review') return 'plan'
    if (pending.kind === 'approval') return 'approval'
    return pending.kind === 'question' ? 'question' : 'request'
  }
  if (status?.completionUnread && status.completionFailed && !status.running && !session.running)
    return 'failure'
}

// Stop the warning clock while the host is waiting for the user. Keep total turn time intact.
function warningClock(job, previous, blocked, now) {
  if (!job?.phase || (!blocked && !previous)) return { job }
  const base = job.tool ? job.toolSince : job.last
  if (!Number.isFinite(base)) return { job }
  const same =
    previous && previous.base === base && previous.start === job.start && previous.tool === job.tool
  const paused = same ? previous.paused + Math.max(0, now - (previous.since ?? now)) : 0
  const hold = { base, start: job.start, tool: job.tool, paused, since: blocked ? now : null }
  const field = job.tool ? 'toolSince' : 'last'
  return { hold, job: { ...job, [field]: base + paused } }
}

// Only identity, timing and status facts survive a switch of the input slot.
export function attentionSnapshot(
  status,
  sessions,
  workspaces,
  previous = new Map(),
  now = Date.now(),
  work,
) {
  const seen = new Map(),
    rows = []
  const jobs = new Map((work || []).map((job) => [job.id, job]))
  if ((!status?.size && !work) || !sessions?.ids || !sessions.byId) return { seen, rows }
  const archived = new Set(workspaces?.archivedSessionIds)
  for (const id of sessions.ids) {
    if (!id || archived.has(id) || seen.has(id)) continue
    const session = sessions.byId[id]
    if (session?.id !== id || session.origin === 'subagent' || session.formatStatus === 'migration-required')
      continue
    const state = status?.get(id)
    const waiting = need(state, id, session)
    const old = previous.get(id)
    const { job, hold } = warningClock(jobs.get(id), old?.hold, !!state?.pendingInteraction, now)
    const extra = work && !waiting && !state?.pendingInteraction && progress(state, session, job, now)
    const kind = waiting || extra?.kind
    if (!kind) continue
    const key = state?.pendingInteraction?.key
    const since = old?.kind === kind && old.key === key ? old.since : now
    seen.set(id, { kind, key, since, ...(hold ? { hold } : {}) })
    const name = label(session.title) || label(session.displayTitle)
    rows.push({ id, kind, since, name: name === id ? '' : name, ...(extra?.job ? { job: extra.job } : {}) })
  }
  if (rows.length) {
    const projects = new Map()
    for (const workspace of workspaces?.items || []) {
      for (const id of workspace.sessionIds || []) if (seen.has(id)) projects.set(id, workspace)
    }
    const labels = new Set(),
      duplicates = new Set()
    for (const row of rows) {
      const ws = projects.get(row.id)
      row.project = label(ws?.title)
      if (typeof ws?.workspaceId === 'string' && ws.workspaceId) row.workspaceId = ws.workspaceId
      if (!sessions.byId[row.id].title && row.name === row.project) row.name = ''
      if (labels.has(row.name)) duplicates.add(row.name)
      labels.add(row.name)
    }
    for (const row of rows) {
      if (row.name && duplicates.has(row.name)) row.name = row.id.slice(-6) + ' · ' + row.name
    }
    rows.sort(
      (a, b) =>
        priority(a.kind) - priority(b.kind) ||
        (a.kind === 'done' ? b.job.end - a.job.end : 0) ||
        a.since - b.since ||
        a.id.localeCompare(b.id),
    )
  }
  return { seen, rows }
}

export function sessionNavigator(ctx) {
  let workspace
  ctx.inject?.(['uiWorkspace'], (scope) => {
    scope.effect(() => {
      workspace = scope.uiWorkspace
      return () => {
        workspace = undefined
      }
    })
  })
  return (id) => {
    if (!id || typeof workspace?.openSession !== 'function') return false
    workspace.openSession(id)
    return true
  }
}

export function signPosition([x, y], size, width, compact) {
  const w = Math.min(compact ? 72 : 126, width - 12)
  const left = Math.max(6, Math.min(width - w - 6, x + size / 2 - w / 2))
  const below = y < 51
  const handle = Math.max(14, Math.min(w - 14, x + size / 2 - left))
  return {
    below,
    style: { width: w, left: left - x, top: below ? size + 9 : -43, '--handle': handle + 'px' },
  }
}

export function panelPosition(rect, w, h, width, height) {
  const left = Math.max(8, Math.min(width - w - 8, rect.left + (rect.width - w) / 2))
  const y = rect.top >= h + 16 ? rect.top - h - 8 : rect.bottom + 8
  return { left, top: Math.max(8, Math.min(y, height - h - 8)) }
}

const kinds = {
  done: ['已完成', 'Completed'],
  approval: ['等待批准', 'Approval'],
  plan: ['审核计划', 'Plan review'],
  question: ['等待回答', 'Question'],
  request: ['等待响应', 'Request'],
  failure: ['执行失败', 'Failed'],
}
const paths = {
  running: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM10 8l6 4-6 4Z',
  done: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM8 12l3 3 5-6',
  slow: 'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM10 2h4m-2 0v4m0 4v4l3 2m3-8 2-2',
  quiet: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6v6l4 2',
  retry: 'M4 11a8 8 0 1 1 1 5M4 5v6h6m2-3v5m0 3v.1',
  bell: 'M5 10a7 7 0 0 1 14 0c0 5 2 5 2 7H3c0-2 2-2 2-7Zm5 10q2 2 4 0',
  approval: 'M12 2 4 5v6q0 7 8 11 8-4 8-11V5ZM8 12l3 3 5-6',
  plan: 'M7 3H5v18h14V3h-2M9 2h6v4H9ZM9 11h6m-6 5h4',
  question: 'M21 11a9 9 0 0 1-9 9H3l1.5-4A9 9 0 1 1 21 11ZM9.5 9a2.5 2.5 0 1 1 4 2l-1.5 1v.5m0 3v.1',
  failure: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v6m0 4v.1',
  close: 'm6 6 12 12M18 6 6 18',
  arrow: 'm9 5 7 7-7 7',
}

export function createAttention(React, activity, desk = createDesk()) {
  const { createElement: h, useState, useEffect, useLayoutEffect, useRef, useMemo } = React
  let observed = new Map()
  function glyph(kind) {
    return h(
      'svg',
      {
        viewBox: '0 0 24 24',
        width: 16,
        height: 16,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.85,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      },
      h('path', { d: paths[kind] || paths.bell }),
    )
  }
  function List({ rows, anchor, zh, sessionId, openSession, close, now, title, expand, showReceipt }) {
    const t = (cn, en) => (zh ? cn : en)
    const ref = useRef(null)
    useLayoutEffect(() => {
      const panel = ref.current
      const place = () => {
        const r = anchor.current?.getBoundingClientRect()
        if (!r) return
        const { left, top } = panelPosition(
          r,
          panel.offsetWidth,
          panel.offsetHeight,
          window.innerWidth,
          window.innerHeight,
        )
        panel.style.left = left + 'px'
        panel.style.top = top + 'px'
      }
      place()
      const observer = new ResizeObserver(place)
      observer.observe(panel)
      window.addEventListener('resize', place)
      const outside = (e) => {
        if (!panel.contains(e.target) && !anchor.current?.contains(e.target)) close()
      }
      const escape = (e) => {
        if (e.key === 'Escape' && !e.isComposing && panel.contains(e.target)) {
          e.preventDefault()
          e.stopPropagation()
          close()
          anchor.current?.focus({ preventScroll: true })
        }
      }
      window.addEventListener('pointerdown', outside, true)
      window.addEventListener('focusin', outside, true)
      window.addEventListener('keydown', escape, true)
      panel.focus({ preventScroll: true })
      return () => {
        observer.disconnect()
        window.removeEventListener('resize', place)
        window.removeEventListener('pointerdown', outside, true)
        window.removeEventListener('focusin', outside, true)
        window.removeEventListener('keydown', escape, true)
      }
    }, [anchor, close])
    return h(
      'section',
      {
        className: 'dshm dshq-panel',
        role: 'dialog',
        'aria-label': title,
        ref,
        tabIndex: -1,
        onPointerDown: (e) => e.stopPropagation(),
      },
      h(
        'div',
        { className: 'dshq-head' },
        glyph('bell'),
        h('strong', null, title),
        h('b', null, rows.length),
        h(
          'button',
          {
            type: 'button',
            'aria-label': t('关闭待处理列表', 'Close list'),
            onClick: () => {
              close()
              anchor.current?.focus({ preventScroll: true })
            },
          },
          glyph('close'),
        ),
      ),
      h(Rows, { rows, zh, sessionId, openSession, close, now, expand, showReceipt }),
    )
  }
  function Rows({
    rows,
    zh,
    sessionId,
    openSession,
    close,
    now,
    demo = false,
    embedded = false,
    expand,
    showReceipt,
    requests = rows,
  }) {
    const t = (cn, en) => (zh ? cn : en)
    // Repaint elapsed labels only while they are actually visible. Keep catalog filtering out of this tick.
    const [, redraw] = useState(0)
    const next = nextRequest(requests, sessionId, desk.muted)
    const ticking = !demo && rows.some((row) => row.job?.phase && row.job.start != null)
    useEffect(() => {
      if (!ticking) return
      const timer = setInterval(() => {
        if (!document.hidden) redraw((n) => n + 1)
      }, 1000)
      return () => clearInterval(timer)
    }, [ticking])
    const at = demo ? now : Date.now()
    const [opening, setOpening] = useState('')
    const [error, setError] = useState(false)
    useEffect(() => {
      if (!opening) return
      const timer = setTimeout(() => {
        desk.clearReceipt()
        setOpening('')
        setError(true)
      }, 3000)
      return () => clearTimeout(timer)
    }, [opening])
    function jump(id, receipt = false) {
      if (demo || opening) return
      if (id === sessionId) {
        if (receipt && showReceipt) showReceipt()
        else close()
        return
      }
      setError(false)
      try {
        if (receipt) desk.requestReceipt(id)
        else desk.clearReceipt()
        if (openSession(id)) {
          setOpening(id)
          return
        }
      } catch {}
      desk.clearReceipt()
      setError(true)
    }
    return h(
      React.Fragment,
      null,
      !demo &&
        (next || expand) &&
        h(
          'div',
          { className: 'dshq-quick' },
          next &&
            h(
              'button',
              {
                type: 'button',
                disabled: !!opening,
                onClick: () => jump(next.id),
                title: next.name || t('定位待处理会话', 'Open pending request'),
              },
              next.id === sessionId ? t('返回当前待办', 'Current request') : t('下一条待办', 'Next request'),
              glyph('arrow'),
            ),
          expand && h('button', { type: 'button', onClick: expand }, t('展开工作中心', 'Work center')),
        ),
      h(
        'div',
        { className: 'dshq-scroll' },
        rows.map((row) => {
          const { id, kind, project, since, job } = row
          const current = !demo && id === sessionId
          const time = new Date(since)
          const active = ['running', 'slow', 'quiet', 'retry'].includes(kind)
          const duration = active && job?.start != null ? at - job.start : job?.duration
          const clock =
            duration != null
              ? elapsed(duration)
              : active
                ? ''
                : kind === 'done'
                  ? t('已结束', 'Ended')
                  : [time.getHours(), time.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':')
          const title = (demo ? row.name[zh ? 0 : 1] : row.name) || t('会话 ', 'Session ') + id.slice(-6)
          const description = describeJob(row, zh) || kinds[kind][zh ? 0 : 1]
          const tip =
            duration != null
              ? t('本轮用时 ', 'Turn time ') + clock
              : active || !since
                ? ''
                : t('首次发现 ', 'First seen ') + time.toLocaleString()
          return h(
            'button',
            {
              key: id,
              type: 'button',
              className: 'dshq-row',
              'data-kind': kind,
              'aria-current': current ? 'true' : undefined,
              'aria-disabled': !!opening || demo,
              disabled: demo,
              title: [title, description, project, tip].filter(Boolean).join(' · '),
              onClick: () => jump(id, kind === 'done'),
            },
            h('i', null, glyph(kind)),
            h(
              'span',
              null,
              h('strong', { dir: 'auto' }, title),
              h(
                'small',
                null,
                h('b', null, description),
                !demo &&
                  desk.muted.has(row.workspaceId) &&
                  h('b', { className: 'dshq-muted' }, t('已静音', 'Muted')),
                project && h('span', { dir: 'auto' }, project),
                clock &&
                  h(
                    'time',
                    { title: tip },
                    duration != null ? t('用时 ', 'Time ') + clock : clock ? t('发现 ', 'At ') + clock : '',
                  ),
              ),
            ),
            !demo &&
              (opening === id
                ? '…'
                : kind === 'done'
                  ? h('em', null, t('看小票', 'Receipt'))
                  : current
                    ? h('em', null, t('当前', 'Here'))
                    : glyph('arrow')),
          )
        }),
      ),
      (error || !embedded) &&
        h(
          'div',
          { className: 'dshq-foot', role: 'status' },
          error
            ? t('未能切换，请从侧栏打开该会话。', 'Could not switch. Open the session in the sidebar.')
            : t('点击打开会话 · 不会自动批准或重试', 'Open a session · No automatic approval or retry'),
        ),
    )
  }

  return function Attention({
    useSessionStatus = missing,
    useSessions = missing,
    useWorkspaces = missing,
    Portal,
    sessionId,
    language,
    openSession,
    xy,
    size,
    mobile,
    renderBoard,
    compact = false,
    expand,
    showReceipt,
    onPose,
    settings,
  }) {
    const { snapshot } = activity.useActivity()
    const work = snapshot?.work
    const status = useSessionStatus(work?.length ? identity : selectWaiting)
    const list = useSessions(status || renderBoard || work?.length ? identity : missing)
    const workspaces = useWorkspaces(list ? identity : missing)
    const [open, setOpen] = useState(false)
    const [tick, advance] = useState(0)
    const close = useMemo(() => () => setOpen(false), [])
    const anchor = useRef(null)
    // Only when all passive tracking is off and the user explicitly opens the panel.
    const manual =
      !!renderBoard &&
      !settings.pulses &&
      !settings.companion &&
      !settings.receiptStats &&
      !settings.trackHabits
    useEffect(() => {
      if (!manual) return
      const stop = watchRuntime(
        window,
        () => sessionId,
        () => {},
        () => {},
        activity,
      )
      return () => {
        stop()
        activity.reset()
      }
    }, [manual, sessionId])
    const data = useMemo(() => {
      const now = Date.now()
      const result = attentionSnapshot(status, list, workspaces, observed, now, work || [])
      const view = boardView(result.rows, desk.muted, settings.onlyRequests)
      const deadline = nextWarning(
        result.rows.flatMap((row) => (row.job ? [row.job] : [])),
        now,
      )
      const fresh = view.notices.some((row) => {
        const old = observed.get(row.id)
        return old?.kind !== row.kind || old.key !== result.seen.get(row.id).key
      })
      return { ...result, ...view, now, deadline, fresh }
    }, [status, list, workspaces, work, tick, settings.onlyRequests])
    useEffect(() => {
      observed = data.seen
    }, [data])
    const { notices: rows, tone, now } = data
    const pose = tone === 'done' && data.counts.running ? null : noticePose(rows)
    useEffect(() => {
      onPose?.(pose)
    }, [onPose, pose])
    const [suppressReplay, setSuppressReplay] = useState(() => !!rows.length && !data.fresh)
    useEffect(() => {
      if (suppressReplay && (!rows.length || data.fresh)) setSuppressReplay(false)
    }, [suppressReplay, rows.length, data.fresh])
    useEffect(() => {
      if (!rows.length) close()
    }, [rows.length, close])
    const zh = language === 'zh'
    const shared = { zh, sessionId, openSession, now, showReceipt }
    const deadline = data.deadline
    useEffect(() => {
      if (!Number.isFinite(deadline)) return
      const timer = setTimeout(() => advance((n) => n + 1), Math.max(1, deadline - Date.now()))
      return () => clearTimeout(timer)
    }, [deadline])
    if (renderBoard) {
      const job = work?.find((item) => item.id === sessionId)
      const reportKey = [snapshot?.boot, snapshot?.reports, job?.start, job?.end].join('/')
      return renderBoard({ ...data, desk, reportKey, body: (props) => h(Rows, { ...shared, ...props }) })
    }
    const caption =
      tone === 'done'
        ? zh
          ? '已完工'
          : 'Done'
        : tone === 'warning'
          ? zh
            ? '需留意'
            : 'Check'
          : zh
            ? '等你处理'
            : 'Waiting'
    if (compact) {
      const idle = !rows.length
      const count = idle ? data.counts.running : rows.length
      const text = idle ? (count ? (zh ? '运行中' : 'Running') : zh ? '工作中心' : 'Work center') : caption
      return h(
        'button',
        {
          type: 'button',
          className: 'dshm dshq-compact',
          'data-tone': tone || 'idle',
          'aria-label': text + ' · ' + count,
          title: zh ? '打开工作中心' : 'Open work center',
          onClick: () => expand(idle ? 'all' : data.group),
        },
        glyph(tone === 'done' ? 'done' : tone === 'warning' ? 'slow' : 'bell'),
        !mobile && text,
        count > 0 && h('b', null, count > 99 ? '99+' : count),
      )
    }
    if (!rows.length) return null
    const sign = signPosition(xy, size, window.innerWidth, mobile)
    const title = caption
    const label = title + ' · ' + rows.length
    return h(
      React.Fragment,
      null,
      h(
        'button',
        {
          ref: anchor,
          type: 'button',
          className: 'dshq-sign',
          'data-repeat': suppressReplay,
          'data-tone': tone,
          'data-below': sign.below,
          style: sign.style,
          title: label,
          'aria-label': label,
          'aria-expanded': open,
          'aria-haspopup': 'dialog',
          onClick: (e) => {
            e.stopPropagation()
            setOpen((previous) => !previous)
          },
        },
        glyph(tone === 'done' ? 'done' : tone === 'warning' ? 'slow' : 'bell'),
        !mobile && h('span', null, caption),
        h('b', { key: rows.length }, rows.length > 99 ? '99+' : rows.length),
      ),
      open &&
        h(Portal, null, h(List, { ...shared, rows, title, anchor, close, expand: () => expand(data.group) })),
    )
  }
}
