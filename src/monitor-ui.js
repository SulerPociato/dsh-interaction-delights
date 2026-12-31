import { paintTicket } from './ticket.js'
import { projectsOf, boardView, groupOf, sampleBoard, LARGE_CHANGE } from './work-board.js'
const names = {
  running: ['执行中', 'Running'],
  done: ['已完成', 'Completed'],
  cancel: ['已取消', 'Cancelled'],
  fail: ['未完成', 'Failed'],
  approval: ['等待批准', 'Approval needed'],
  question: ['等待回答', 'Input needed'],
  active: ['正在运行', 'Running'],
  thinking: ['处理中', 'Processing'],
}
const clock = (n) => String(n).padStart(2, '0')
export function elapsed(ms) {
  const s = Math.max(0, Math.floor(ms / 1000))
  return (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + clock(Math.floor(s / 60) % 60) + ':' + clock(s % 60)
}
const number = (n) => (n == null ? '—' : n.toLocaleString('en-US'))
const delta = (n, sign) => (n == null ? '—' : sign + number(n))
const titleOf = (turn, prop) =>
  turn.outcome ||
  (prop === 'approval' ? 'approval' : prop === 'ask' ? 'question' : turn.active ? 'running' : 'thinking')

// Count each listed file once. An incomplete report cannot certify the rest of the turn.
export function reviewFiles(change) {
  if (change?.state !== 'ready') return null
  const flagged = [],
    ordinary = []
  for (const f of change.files) {
    if (f.outside || f.attention || f.binary || f.oversized) flagged.push(f)
    else ordinary.push(f)
  }
  return {
    flagged,
    ordered: [...flagged, ...ordinary],
    omitted: Math.max(0, change.total - change.files.length),
  }
}

// Render only aggregate facts. File names, paths and session identifiers stay out of the image.
export function turnTicket(turn, now, zh) {
  const t = (cn, en) => (zh ? cn : en)
  const report = reviewFiles(turn.changes)
  const change = turn.changes
  const total = (n) => (n == null ? '—' : number(n))
  const stamp = names[turn.outcome || 'running']?.[zh ? 0 : 1] || '—'
  return {
    header: t('本轮工作小票', 'Turn receipt'),
    date: t('小星鲸 · 仅含统计', 'Star Whale · Totals only'),
    rows: [
      [t('本轮用时', 'Elapsed'), elapsed((turn.end ?? now) - turn.start)],
      [t('工具调用', 'Tool calls'), total(turn.calls)],
      [t('成功 / 失败', 'OK / Failed'), total(turn.ok) + ' / ' + total(turn.failed)],
      [t('取消 / 无结果', 'Stopped / Unknown'), total(turn.cancelled) + ' / ' + total(turn.unknown)],
      [t('变更文件', 'Changed files'), report ? total(change.total) : '—'],
      [
        t('新增 / 删除行', 'Lines + / −'),
        report ? delta(change.added, '+') + ' / ' + delta(change.deleted, '−') : '—',
      ],
      [
        t('已列出 / 总数', 'Listed / Total'),
        report ? total(change.files.length) + ' / ' + total(change.total) : '—',
      ],
      [t('已列文件中需留意', 'Flagged in list'), report ? total(report.flagged.length) : '—'],
    ],
    caption: t('检查范围', 'Coverage'),
    title: !report
      ? t('未获取变更报告', 'No file report')
      : report.omitted
        ? t('仅部分文件', 'Partial list')
        : t('已列出全部变更', 'All files listed'),
    award: stamp,
    note: t('仅供回顾 · 可能包含手动编辑', 'May include manual edits'),
  }
}

export function receiptText(turn, zh) {
  const review = reviewFiles(turn.changes)
  const lines = [zh ? '本轮工作小票' : 'Turn receipt', summaryText(turn, zh, true)]
  if (review) {
    const n = review.flagged.length
    lines.push(zh ? '已列文件中建议检查 ' + n + ' 项' : 'Review ' + n + ' listed files')
    if (review.omitted)
      lines.push(zh ? '另有 ' + review.omitted + ' 个文件未列出' : 'Unlisted files: ' + review.omitted)
  }
  return lines.join('\n')
}

export function summaryText(turn, zh, totalsOnly = false) {
  const changes = turn.changes
  const duration = elapsed((turn.end ?? turn.last) - turn.start)
  const lines = [
    (zh ? '本轮工作' : 'Turn') + ' · ' + names[turn.outcome || 'active'][zh ? 0 : 1] + ' · ' + duration,
    zh
      ? '工具 ' +
        turn.calls +
        ' 次 · 成功 ' +
        turn.ok +
        ' · 失败 ' +
        turn.failed +
        ' · 取消 ' +
        turn.cancelled +
        ' · 无结果 ' +
        turn.unknown
      : 'Tools ' +
        turn.calls +
        ' · OK ' +
        turn.ok +
        ' · Failed ' +
        turn.failed +
        ' · Stopped ' +
        turn.cancelled +
        ' · Unknown ' +
        turn.unknown,
  ]
  if (changes.state === 'ready') {
    lines.push(
      (zh ? '本轮期间变更 ' : 'Files changed during turn ') +
        changes.total +
        ' · ' +
        delta(changes.added, '+') +
        ' ' +
        delta(changes.deleted, '−'),
    )
    if (totalsOnly) return lines.join('\n')
    for (const f of reviewFiles(changes).ordered) {
      const label =
        f.outside || f.attention === 'sensitive' ? (zh ? '[文件名已隐藏]' : '[name hidden]') : f.name
      lines.push(
        label + '  ' + (f.binary || f.oversized ? '—' : delta(f.added, '+') + ' ' + delta(f.deleted, '−')),
      )
    }
    if (changes.files.length < changes.total) lines.push(zh ? '文件列表已截断' : 'File list truncated')
  } else lines.push(zh ? '本轮暂无可用的变更报告' : 'No change report available')
  return lines.join('\n')
}

// No background collector in the UI. Only the open surface asks for this session.
export function followMonitor(win, sessionId, brief, deliver) {
  if (!sessionId) return
  let settling = 0,
    timer,
    watchdog,
    current,
    stopped = false
  const pause = () => {
    win.clearTimeout(timer)
    win.clearTimeout(watchdog)
    current?.abort()
    current = null
  }
  async function poll() {
    if (stopped || win.document.hidden || current) return
    const controller = (current = new AbortController())
    const timeout = (watchdog = win.setTimeout(() => controller.abort(), 4500))
    let next = 3200
    try {
      const res = await win.fetch('/api/dsh-interaction-delights/monitor', {
        cache: 'no-store',
        mode: 'same-origin',
        signal: controller.signal,
        headers: {
          'x-dsh-monitor-session': encodeURIComponent(sessionId),
          'x-dsh-monitor-view': brief ? 'brief' : 'report',
        },
      })
      if (!res.ok) throw Error()
      const data = await res.json()
      if (current !== controller) return
      if (controller.signal.aborted) throw Error()
      if (!Number.isFinite(data?.now) || !('turn' in data)) throw Error()
      // Turn transitions and workspace revisions restart this observer. Give late summaries
      // a bounded grace period, then release the timer even for empty or unsupported reports.
      const state = data.turn?.changes?.state
      if (data.turn && !data.turn.outcome) {
        next = 950
        settling = 0
      } else if (data.turn && ['pending', 'unavailable'].includes(state) && settling++ < 4) next = 950
      else next = null
      deliver(data)
    } catch {
      if (current === controller) deliver({ error: true })
    } finally {
      win.clearTimeout(timeout)
      if (!stopped && current === controller) {
        current = null
        if (!brief && next != null) timer = win.setTimeout(poll, next)
      }
    }
  }
  function visibility() {
    pause()
    if (!win.document.hidden) poll()
  }
  win.document.addEventListener('visibilitychange', visibility)
  if (brief) timer = win.setTimeout(poll, 380)
  else poll()
  return () => {
    stopped = true
    pause()
    win.document.removeEventListener('visibilitychange', visibility)
  }
}

function example() {
  const start = new Date(2026, 0, 1, 14, 32, 0).getTime()
  const files = [
    ['src/composer.js', 24, 8],
    ['src/prompts.css', 12, 4],
    ['test/prompts.test.mjs', 16, 0],
    ['package.json', 1, 1],
  ].map(([name, added, deleted]) => ({
    name,
    added,
    deleted,
    attention: name === 'package.json' ? 'config' : null,
  }))
  return {
    start,
    last: start + 47000,
    end: start + 47000,
    turn: 3,
    step: 6,
    calls: 8,
    ok: 7,
    failed: 1,
    cancelled: 0,
    unknown: 0,
    active: 0,
    outcome: 'done',
    changes: { state: 'ready', files, total: 4, added: 53, deleted: 13 },
  }
}

const marks = {
  pulse: 'M2 12h5l3-8 4 16 3-8h5',
  close: 'M6 6l12 12M18 6 6 18',
  collapse: 'M5 12h14',
  expand: 'M5 12h14M12 5v14',
  copy: 'M8 8h12v13H8zM16 5V3H4v13h1',
  board: 'M3 4h7v6H3zM14 4h7v10h-7zM3 14h7v6H3zM14 18h7v2h-7z',
  bell: 'M5 10a7 7 0 0 1 14 0c0 5 2 5 2 7H3c0-2 2-2 2-7Zm5 10q2 2 4 0',
  files: 'M4 5h6l2 3h8v12H4z',
  read: 'M6 3h8l4 4v14H6zM9 11h6M9 15h5',
  back: 'm15 5-7 7 7 7',
  next: 'M5 12h14m-6-6 6 6-6 6',
}
export function createMonitorUI({ createElement: h, useState, useEffect, useRef }) {
  function Mark({ name = 'pulse' }) {
    return h(
      'svg',
      {
        width: 17,
        height: 17,
        viewBox: '0 0 24 24',
        stroke: 'currentColor',
        fill: 'none',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      },
      h('path', { d: marks[name] || marks.pulse }),
    )
  }
  function Peek({ sessionId, title, language, xy, size }) {
    const [data, setData] = useState(null)
    const zh = language === 'zh'
    useEffect(() => followMonitor(window, sessionId, true, setData), [sessionId])
    if (!data) return null
    const turn = data.turn
    const left = Math.max(6, Math.min(window.innerWidth - 208, xy[0] + size / 2 - 101))
    const top = xy[1] > 139 ? xy[1] - 88 : xy[1] + size + 6
    return h(
      'div',
      { className: 'dshm dshm-peek', 'data-above': top < xy[1], role: 'tooltip', style: { left, top } },
      h('b', null, h(Mark), turn?.outcome ? names[turn.outcome][zh ? 0 : 1] : title),
      turn &&
        h(
          'span',
          null,
          elapsed((turn.end ?? data.now) - turn.start),
          ' · ',
          turn.calls,
          zh ? ' 次调用' : ' tools',
          ' · ',
          turn.failed,
          zh ? ' 次失败' : ' failed',
        ),
      h('small', null, zh ? '右键查看工作中心' : 'Right-click for work center'),
    )
  }
  function Monitor({ language, sessionId, liveProp, liveMood, close, view, initialReceipt = false }) {
    const zh = language === 'zh'
    const t = (cn, en) => (zh ? cn : en)
    const label = (k) => names[k]?.[zh ? 0 : 1] || '—'
    const [data, receive] = useState(null)
    const [demo, setDemo] = useState(false)
    const [sample] = useState(example)
    const [tab, setTab] = useState(initialReceipt ? 'files' : 'board')
    useEffect(() => {
      if (initialReceipt) setTab('files')
    }, [initialReceipt])
    const [filter, updateFilter] = useState(view.desk.filter)
    function setFilter(value) {
      if (!demo) view.desk.filter = value
      updateFilter(value)
    }
    const [flaggedOnly, setFlaggedOnly] = useState(false)
    const [mini, setMini] = useState(false)
    const [copied, setCopied] = useState('')
    const [retry, refresh] = useState(0)
    const box = useRef(null)
    const area = useRef(null)
    const [position, place] = useState(null)
    const dragging = useRef(null)
    const busy = liveMood === 'tool' || liveMood === 'thinking'
    useEffect(() => {
      if (tab !== 'files' || mini || demo) return
      receive(null)
      return followMonitor(window, sessionId, false, receive)
    }, [sessionId, retry, busy, tab, mini, demo, view.reportKey])
    useEffect(() => {
      if (demo && view.rows.length) {
        setDemo(false)
        setFilter('all')
        setTab('board')
      }
    }, [demo, view.rows.length])
    useEffect(() => {
      const reset = () => place(null)
      window.addEventListener('resize', reset)
      return () => window.removeEventListener('resize', reset)
    }, [])
    function dragStart(e) {
      if (e.button !== 0 || !e.isPrimary || e.target.closest('button')) return
      const rect = box.current.getBoundingClientRect()
      dragging.current = { id: e.pointerId, x: e.clientX - rect.left, y: e.clientY - rect.top }
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    function dragMove(e) {
      const d = dragging.current
      if (!d || d.id !== e.pointerId) return
      const width = box.current.offsetWidth
      place({
        left: Math.max(4, Math.min(window.innerWidth - width - 4, e.clientX - d.x)),
        top: Math.max(4, Math.min(window.innerHeight - 55, e.clientY - d.y)),
        right: 'auto',
      })
    }
    useEffect(() => {
      const panel = box.current
      const previous = document.activeElement
      panel?.focus({ preventScroll: true })
      const key = (e) => {
        if (
          e.key === 'Escape' &&
          !e.isComposing &&
          (panel.contains(document.activeElement) || document.activeElement === document.body)
        ) {
          e.preventDefault()
          e.stopPropagation()
          close()
        }
      }
      window.addEventListener('keydown', key, true)
      return () => {
        window.removeEventListener('keydown', key, true)
        if (
          (panel.contains(document.activeElement) || document.activeElement === document.body) &&
          previous?.isConnected
        )
          previous.focus?.({ preventScroll: true })
      }
    }, [])
    const turn = demo ? sample : data?.turn
    const style = position && {
      ...position,
      top: Math.min(
        position.top,
        Math.max(4, window.innerHeight - (mini ? 58 : Math.min(590, window.innerHeight - 8))),
      ),
    }
    const change = turn?.changes
    const review = reviewFiles(change)
    const now = turn?.end ?? data?.now
    const status = turn ? titleOf(turn, demo ? null : liveProp) : null
    const panelTitle = t('工作中心', 'Work center')
    useEffect(() => {
      setFlaggedOnly(false)
      setCopied('')
      if (area.current) area.current.scrollTop = 0
    }, [turn?.start, tab, demo])
    useEffect(() => {
      if (!copied) return
      const timer = setTimeout(() => setCopied(''), 2200)
      return () => clearTimeout(timer)
    }, [copied])
    function savePng() {
      try {
        const canvas = document.createElement('canvas')
        paintTicket(canvas, turnTicket(turn, now, zh), language, true)
        const link = document.createElement('a')
        link.href = canvas.toDataURL('image/png')
        link.download = 'Star-Whale-turn.png'
        link.click()
      } catch {
        setCopied(t('保存受限', 'Save blocked'))
      }
    }
    async function copy(stats = false) {
      try {
        await navigator.clipboard.writeText((stats ? receiptText : summaryText)({ ...turn, last: now }, zh))
        setCopied(stats ? t('已复制统计', 'Totals copied') : t('已复制摘要', 'Summary copied'))
      } catch {
        setCopied(t('复制受限', 'Copy blocked'))
      }
    }
    function button(name, title, click) {
      return h(
        'button',
        { type: 'button', className: 'dshm-icon', 'aria-label': title, title, onClick: click },
        h(Mark, { name }),
      )
    }
    function files() {
      const messages = {
        unsupported: t('当前 DSH 没有提供工作区变更服务。', 'Workspace recording is unavailable.'),
        unreported: t(
          'DSH 未上报本轮变更，无法确认文件是否改变。',
          'No report from DSH. File changes cannot be confirmed.',
        ),
        pending: t('正在等 DSH 汇总本轮文件变更。', 'Waiting for DSH to report changes for this turn.'),
        unavailable: t('变更摘要暂时不可用，可能已过期。', 'Summary not available. It may have expired.'),
      }
      if (change?.state !== 'ready')
        return h('p', { className: 'dshm-empty' }, messages[change?.state] || messages.unreported)
      const counts = (f) =>
        h(
          'div',
          { className: 'dshm-delta' },
          h('b', null, delta(f.added, '+')),
          h('b', null, delta(f.deleted, '−')),
        )
      return h(
        'div',
        null,
        h(
          'p',
          { className: 'dshm-note' },
          change.total >= LARGE_CHANGE
            ? t('涉及文件较多，请留意改动范围。', 'Many files changed. Check the scope.')
            : t('本轮工作区变更', 'Workspace changes this turn'),
        ),
        (flaggedOnly && review.flagged.length ? review.flagged : review.ordered).map((f, i) =>
          h(
            'div',
            { key: i, className: 'dshm-file' },
            h(Mark, { name: 'read' }),
            h(
              'div',
              null,
              h('span', { dir: 'auto', title: f.name }, f.name),
              f.outside && h('small', null, t('工作区外', 'Outside workspace')),
              f.attention &&
                h(
                  'small',
                  null,
                  f.attention === 'config' ? t('项目配置', 'Config') : t('敏感文件', 'Sensitive'),
                ),
            ),
            f.binary || f.oversized
              ? h('small', null, f.binary ? t('二进制', 'Binary') : t('文件过大', 'Too large'))
              : counts(f),
          ),
        ),
        change.total > change.files.length &&
          h(
            'p',
            { className: 'dshm-note' },
            t('还有 ', 'Omitted '),
            change.total - change.files.length,
            t(' 个文件未列出', ' files'),
          ),
      )
    }
    const groups = [
      ['waiting', t('等我', 'Waiting')],
      ['check', t('需留意', 'Check')],
      ['running', t('运行中', 'Running')],
      ['done', t('已完成', 'Done')],
    ]
    const allRows = demo ? sampleBoard(sample.end) : view.rows
    const desk = view.desk
    const [project, selectProject] = useState(desk.scope)
    const [, touch] = useState(0)
    const projects = projectsOf(allRows)
    const scope = projects.some((p) => p.id === project) ? project : ''
    const rows = scope ? allRows.filter((row) => row.workspaceId === scope) : allRows
    const muted = !demo && desk.muted.has(scope)
    const { counts, alerts } = boardView(rows, demo ? undefined : desk.muted)
    function changeProject(id) {
      if (!demo) desk.scope = id
      selectProject(id)
      setFilter('all')
    }
    function toggleMute() {
      if (!scope || demo) return
      if (muted) desk.muted.delete(scope)
      else desk.muted.add(scope)
      touch((n) => n + 1)
      setFilter('all')
    }
    function unmuteAll() {
      desk.muted.clear()
      touch((n) => n + 1)
    }
    function controls() {
      if (!projects.length && !desk.muted.size) return null
      return h(
        'div',
        { className: 'dshb-scope' },
        projects.length > 0 &&
          h(
            'select',
            {
              value: scope,
              'aria-label': t('按项目筛选', 'Filter by workspace'),
              onChange: (e) => changeProject(e.target.value),
            },
            h('option', { value: '' }, t('全部项目', 'All workspaces')),
            projects.map((p) =>
              h(
                'option',
                { key: p.id, value: p.id },
                p.name + (!demo && desk.muted.has(p.id) ? t(' · 静音', ' · Muted') : ''),
              ),
            ),
          ),
        !demo &&
          scope &&
          h(
            'button',
            { type: 'button', 'aria-pressed': muted, onClick: toggleMute },
            muted ? t('恢复提醒', 'Unmute') : t('静音此项目', 'Mute workspace'),
          ),
        !demo &&
          !scope &&
          desk.muted.size > 0 &&
          h(
            'button',
            { type: 'button', onClick: unmuteAll },
            t('全部恢复', 'Unmute all') + ' (' + desk.muted.size + ')',
          ),
        !demo &&
          scope &&
          h(
            'small',
            null,
            muted
              ? t(
                  '本窗口已静音，审批等请求仍保留在看板。',
                  'Muted in this window. Requests stay on the board.',
                )
              : t(
                  '静音将跳过此项目的举牌和待办跳转，含审批。',
                  'Mute skips alerts and next request, including approvals.',
                ),
          ),
      )
    }
    const selected =
      filter === 'alerts' ? (alerts.length ? 'alerts' : 'all') : counts[filter] ? filter : 'all'
    const visible =
      selected === 'all'
        ? rows
        : selected === 'alerts'
          ? alerts
          : rows.filter((row) => groupOf(row.kind) === selected)
    function board() {
      if (!rows.length)
        return h(
          'div',
          { className: 'dshm-standby' },
          controls(),
          h('div', { className: 'dshm-orbit' }, h(Mark, { name: 'board' })),
          h('strong', null, t('暂时没有活跃会话', 'All caught up')),
          h(
            'p',
            null,
            t(
              '这里汇总待处理请求、运行中的任务和后台完工提醒。',
              'Pending requests, running tasks and recent unread completions will appear here.',
            ),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'dshm-demo',
              onClick: () => {
                setFilter('all')
                setDemo(true)
              },
            },
            t('查看示例', 'Preview sample'),
            h(Mark, { name: 'next' }),
          ),
        )
      return h(
        'div',
        { className: 'dshb-main' },
        controls(),
        h(
          'div',
          { className: 'dshb-stats', role: 'group', 'aria-label': t('筛选会话', 'Filter sessions') },
          groups.map(([key, text]) =>
            h(
              'button',
              {
                type: 'button',
                key,
                'data-group': key,
                'aria-pressed': selected === key,
                disabled: !counts[key],
                onClick: () => setFilter(selected === key ? 'all' : key),
              },
              h('span', null, h('i'), text),
              h('b', null, counts[key]),
            ),
          ),
        ),
        h(
          'div',
          { className: 'dshb-label' },
          h(
            'b',
            null,
            selected === 'all'
              ? t('全部会话', 'All sessions')
              : selected === 'alerts'
                ? t('工作提醒', 'Updates')
                : groups.find((g) => g[0] === selected)[1],
            ' · ',
            visible.length,
          ),
          selected !== 'all'
            ? h('button', { type: 'button', onClick: () => setFilter('all') }, t('显示全部', 'Show all'))
            : h('small', null, t('优先显示待处理项', 'Requests first')),
        ),
        view.body({
          rows: visible,
          requests: rows,
          embedded: true,
          close,
          demo,
          showReceipt: () => setTab('files'),
          now: demo ? sample.end : view.now,
        }),
      )
    }
    function report() {
      if (!turn)
        return h(
          'div',
          { className: 'dshm-standby' },
          h(
            'strong',
            null,
            error
              ? t('暂时连不上工作中心', 'Work center offline')
              : loading
                ? t('正在连接', 'Connecting')
                : t('本会话还没有变更报告', 'No report for this session'),
          ),
          h(
            'p',
            null,
            error
              ? t('请检查 DSH 是否已重新加载插件。', 'Check that the plugin was reloaded.')
              : t('运行任务后可查看最近一轮的文件变更。', 'The latest turn’s changes will appear here.'),
          ),
          error &&
            h(
              'button',
              { type: 'button', className: 'dshm-demo', onClick: () => refresh(retry + 1) },
              t('重新连接', 'Retry'),
            ),
        )
      return h(
        'div',
        { className: 'dshm-main' },
        h(
          'div',
          { className: 'dshm-summary' },
          h(
            'div',
            { className: 'dshm-ticket' },
            h('strong', null, t('本轮工作小票', 'Turn receipt')),
            review
              ? h(
                  'button',
                  {
                    type: 'button',
                    disabled: !review.flagged.length,
                    'aria-pressed': flaggedOnly,
                    onClick: () => {
                      setFlaggedOnly(!flaggedOnly)
                      if (area.current) area.current.scrollTop = 0
                    },
                  },
                  flaggedOnly
                    ? t('显示全部', 'Show all')
                    : t('建议检查 ', 'Review ') + review.flagged.length + t(' 项', ' files'),
                )
              : h('small', null, t('文件统计未知', 'File totals unknown')),
          ),
          review &&
            h(
              'div',
              { className: 'dshm-totals' },
              h('b', null, change.total, t(' 个文件', ' files')),
              h('span', null, delta(change.added, '+')),
              h('span', null, delta(change.deleted, '−')),
            ),
          review?.omitted > 0 &&
            h(
              'small',
              { className: 'dshm-coverage' },
              t('检查范围仅覆盖已列出的 ', 'Review covers only ') +
                change.files.length +
                ' / ' +
                change.total +
                t(' 个文件', ' files'),
            ),

          h(
            'div',
            { className: 'dshm-top' },
            h('b', null, h('i'), label(status)),
            h('span', null, t('当前会话', 'Current session'), ' · ', elapsed(now - turn.start)),
          ),
          h(
            'div',
            { className: 'dshb-brief' },
            turn.turn != null && h('span', null, t('第 ' + turn.turn + ' 轮', 'Turn ' + turn.turn)),
            h('span', null, t('工具调用 ', 'Tools '), turn.calls),
            h('span', { 'data-error': turn.failed > 0 }, t('失败 ', 'Failed '), turn.failed),
            !demo &&
              h(
                'button',
                {
                  type: 'button',
                  className: 'dshm-png',
                  title: t('仅导出本轮统计，不含文件名和路径', 'Export totals only, without names or paths'),
                  onClick: savePng,
                },
                t('保存 PNG', 'Save PNG'),
              ),
          ),
        ),
        h('div', { className: 'dshm-scroll', ref: area, tabIndex: 0 }, files()),
      )
    }
    const error = !demo && data?.error
    const loading = sessionId && !data
    return h(
      'section',
      {
        ref: box,
        className: 'dshm dshm-panel',
        role: 'dialog',
        tabIndex: -1,
        style,
        'aria-label': panelTitle,
        'data-mini': mini,
        'data-sample': demo,
        'data-state': status || 'idle',
      },
      h(
        'header',
        {
          onPointerDown: dragStart,
          onPointerMove: dragMove,
          onLostPointerCapture: () => {
            dragging.current = null
          },
        },
        h('strong', null, h(Mark), panelTitle),
        demo && h('small', { className: 'dshm-sample' }, t('示例', 'Demo')),
        mini && h('span', null, rows.length, t(' 个会话', ' sessions')),
        h(
          'div',
          { className: 'dshm-actions' },
          !demo &&
            alerts.length > 0 &&
            h(
              'button',
              {
                type: 'button',
                className: 'dshq-badge',
                'aria-label': t('工作提醒 ', 'Updates ') + alerts.length,
                'aria-pressed': !mini && tab === 'board' && selected === 'alerts',
                onClick: () => {
                  setMini(false)
                  setTab('board')
                  setFilter(!mini && tab === 'board' && selected === 'alerts' ? 'all' : 'alerts')
                },
              },
              h(Mark, { name: 'bell' }),
              alerts.length,
            ),
          button(mini ? 'expand' : 'collapse', mini ? t('展开', 'Expand') : t('收起', 'Minimize'), () =>
            setMini(!mini),
          ),
          button('close', t('关闭工作中心', 'Close work center'), close),
        ),
      ),
      !mini &&
        h(
          'div',
          { className: 'dshm-tabs' },
          [
            ['board', t('会话看板', 'Sessions')],
            ['files', t('本轮小票', 'Turn receipt')],
          ].map(([key, name]) =>
            h(
              'button',
              { key, type: 'button', 'aria-pressed': tab === key, onClick: () => setTab(key) },
              h(Mark, { name: key }),
              name,
              key === 'files' && change?.state === 'ready' && h('small', null, change.total),
            ),
          ),
        ),
      !mini && (tab === 'board' ? board() : report()),
      !mini &&
        h(
          'footer',
          null,
          demo
            ? h(
                'button',
                {
                  type: 'button',
                  onClick: () => {
                    setDemo(false)
                    setFilter('all')
                    setTab('board')
                  },
                },
                h(Mark, { name: 'back' }),
                t('返回实时数据', 'Back to live'),
              )
            : h(
                'span',
                null,
                tab === 'board'
                  ? t('点击切换会话 · 完工提醒随已读清除', 'Select to open · Read to clear')
                  : h('span', { role: 'status' }, copied || t('可能含手动编辑', 'May include manual edits')),
              ),
          demo && h('span', null, t('模拟数据', 'Sample data')),
          tab === 'files' &&
            turn &&
            !demo &&
            h(
              'button',
              {
                type: 'button',
                onClick: () => copy(true),
                title: t('不含文件名、路径或会话名', 'No filenames, paths or session names'),
              },
              t('仅复制统计', 'Copy totals'),
            ),
          tab === 'files' &&
            turn &&
            !demo &&
            h(
              'button',
              {
                type: 'button',
                onClick: () => copy(false),
                title: t(
                  '摘要包含普通文件名，敏感及外部文件名会隐藏',
                  'Includes ordinary filenames. Sensitive and external names are hidden.',
                ),
              },
              h(Mark, { name: 'copy' }),
              t('复制摘要', 'Copy summary'),
            ),
        ),
    )
  }
  return { Monitor, Peek, Mark }
}
