import { periodReward } from './growth.js'
import { localDateKey } from './habits.js'
import { periodStart } from './ledger.js'
const scopes = ['today', 'session', 'week', 'month']
const labels = {
  zh: ['今日', '本会话', '本周', '本月'],
  en: ['Today', 'Session', 'Week', 'Month'],
}
function elapsed(ms) {
  const sec = Math.floor(ms / 1000)
  if (ms > 0 && sec === 0) return '< 1 s'
  return [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
}
export function ticketContent(data, language, scope, now, masked, habits) {
  const zh = language === 'zh'
  const num = (n) => n.toLocaleString('en-US')
  const pick = (cn, en) => (zh ? cn : en)
  const start = periodStart(scope, now)
  const date = localDateKey(now)
  const dateText =
    scope === 'session'
      ? pick('当前窗口 · 本会话', 'This window · Session')
      : start === date
        ? date
        : start + ' – ' + date
  const rows = [
    [pick('已结束回合', 'Closed turns'), num(data.turns)],
    [pick('回合累计用时', 'Turn time'), data.timed ? elapsed(data.ms) : '—'],
    [pick('工具调用', 'Tool results'), num(data.tools)],
    [
      pick('成功 / 异常', 'OK / Error'),
      num(data.tools - data.errors < 0 ? 0 : data.tools - data.errors) + ' / ' + num(data.errors),
    ],
    [pick('助手启动', 'Agent starts'), num(data.agents)],
    [
      pick('完成 / 取消 / 异常', 'Done / Stop / Error'),
      [data.done, data.aborted, data.failed].map(num).join(' / '),
    ],
    [
      pick('已上报 Tokens', 'Reported tokens'),
      data.samples ? num(data.tokens) + (data.missing ? ' *' : '') : '—',
    ],
    [pick('触发彩蛋', 'Draft effects'), num(data.eggs)],
  ]
  const title =
    data.agents >= 2
      ? pick('鲸群指挥官', 'Pod captain')
      : data.tools >= 10
        ? pick('工具达人', 'Tool expert')
        : data.eggs >= 3
          ? pick('彩蛋探险家', 'Egg explorer')
          : data.turns > 0
            ? pick('深海探索者', 'Deep diver')
            : pick('轻装出发', 'Ready to dive')
  const award = masked || scope === 'session' ? null : periodReward(habits, start, date)
  return {
    header: labels[language][scopes.indexOf(scope)] + pick('下班小票', ' receipt'),
    date: masked ? pick('隐藏明细', 'Private copy') : dateText,
    rows: masked ? rows.map(([title]) => [title, '•••']) : rows,
    award: award?.name[language],
    title: masked ? pick('辛苦了', 'Nice work') : title,
    note: data.gaps
      ? pick('仅含已观察事件 · 有缺口', 'Partial · events missed')
      : pick('仅含已观察事件', 'Observed events only'),
  }
}

// Preview and download use the very same locally painted pixels.
export function paintTicket(canvas, model, lang, blue) {
  const zh = lang === 'zh'
  const ink = blue ? '#163f71' : '#2f2d29',
    faded = blue ? '#446792' : '#776857',
    accent = blue ? '#2057e4' : '#c64527'
  const paper = blue ? '#eef7ff' : '#fff9ec'
  const W = 340,
    H = 448,
    Z = 3
  canvas.width = W * Z
  canvas.height = H * Z
  const c = canvas.getContext('2d')
  c.scale(Z, Z)
  c.beginPath()
  c.moveTo(0, 0)
  for (let i = 0; i < 34; i++) {
    c.lineTo(i * 10 + 5, 4)
    c.lineTo(i * 10 + 10, 0)
  }
  c.lineTo(W, H)
  for (let i = 34; i > 0; i--) {
    c.lineTo(i * 10 - 5, H - 4)
    c.lineTo(i * 10 - 10, H)
  }
  c.closePath()
  c.fillStyle = paper
  c.fill()
  function text(t, x, y, size, weight = 500, align = 'left', color = ink, mono = false, limit = 290) {
    c.font =
      weight + ' ' + size + 'px ' + (mono ? 'Consolas, monospace' : '"Segoe UI","Microsoft YaHei",sans-serif')
    c.fillStyle = color
    c.textAlign = align
    c.fillText(t, x, y, limit)
  }
  function line(y) {
    c.strokeStyle = faded
    c.lineWidth = 0.8
    c.setLineDash([4, 3])
    c.beginPath()
    c.moveTo(22, y)
    c.lineTo(318, y)
    c.stroke()
    c.setLineDash([])
  }
  c.strokeStyle = accent
  c.lineWidth = 2.6
  c.lineCap = 'round'
  for (let y of [22, 28]) {
    c.beginPath()
    c.moveTo(148, y)
    for (let x = 148; x < 190; x += 14) c.bezierCurveTo(x + 6, y - 7, x + 8, y + 7, x + 14, y)
    c.stroke()
  }
  text('D S H   /   S T U D I O', 170, 46, 10, 700, 'center', faded, true)
  text(model.header, 170, 75, 23, 800, 'center')
  text(model.date, 170, 95, 12, 500, 'center', faded)
  line(108)
  model.rows.forEach(([name, val], i) => {
    text(name, 24, 131 + 23 * i, 13, 500, 'left', ink, false, 147)
    text(val, 316, 131 + 23 * i, 14, 700, 'right', ink, true, 149)
  })
  line(308)
  text(model.caption || (zh ? '本期称号' : 'YOUR TITLE'), 24, 332, 11, 600, 'left', faded)
  text(model.title, 24, 357, 20, 800, 'left', ink, false, 190)
  c.save()
  c.translate(269, 339)
  c.rotate(-0.13)
  c.strokeStyle = accent
  c.lineWidth = 2
  c.strokeRect(-43, -17, 86, 34)
  c.lineWidth = 0.8
  c.strokeRect(-40, -14, 80, 28)
  text(model.award || (zh ? '已 收 工' : 'OFF DUTY'), 0, 6, 16, 800, 'center', accent, false, 74)
  c.restore()
  c.fillStyle = ink
  // Decorative pattern only. No identifiers are encoded.
  for (let x = 45, n = 0; x < 292; n++) {
    const w = [1, 2, 4, 1, 1, 3, 2, 1, 5, 2, 1][n % 11]
    c.fillRect(x, 378, w, 23)
    x += w + [2, 1, 3, 2, 4][n % 5]
  }
  text(model.note, 170, 424, 11, 500, 'center', faded)
}
export function createTicket({ createElement: h, useRef, useState, useEffect }, store) {
  return function Ticket({ sessionId, settings, habits, language, toggleRow, showReceipt }) {
    const zh = language === 'zh',
      { ledger } = store.activity
    store.activity.useActivity()
    const [scope, setScope] = useState('today'),
      [blue, setBlue] = useState(false),
      [masked, setMasked] = useState(false)
    const [confirm, setConfirm] = useState(false),
      [message, setMessage] = useState('')
    const canvas = useRef(null)
    const now = new Date()
    const data = ledger.summary(scope, sessionId, now)
    const model = ticketContent(
      data,
      language,
      scope,
      now,
      masked,
      settings.trackHabits && !settings.quiet ? habits : null,
    )
    useEffect(() => {
      paintTicket(canvas.current, model, language, blue)
    }, [JSON.stringify(model), language, blue])
    function download() {
      // Repaint synchronously in case the privacy checkbox just changed.
      paintTicket(canvas.current, model, language, blue)
      const link = document.createElement('a')
      link.href = canvas.current.toDataURL('image/png')
      link.download = 'DSH-' + scope + (masked ? '-private' : '-' + localDateKey(now)) + '.png'
      link.click()
    }
    return h(
      'section',
      { className: 'dshw-ticket' },
      !settings.quiet &&
        sessionId &&
        h(
          'button',
          { type: 'button', className: 'dshg-reset', onClick: showReceipt },
          zh ? '本轮工作小票 · 无需开启历史统计' : 'Turn receipt · No tracking needed',
        ),
      toggleRow(
        'receiptStats',
        zh ? '记录小票数据' : 'Track receipts',
        settings.quiet
          ? zh
            ? '安静模式已暂停记录'
            : 'Paused in quiet mode'
          : zh
            ? '仅在开启期间记录。本机按日汇总，保留最近 35 个有记录的日期。'
            : 'Keep the last 35 recorded dates on this device.',
      ),
      h(
        'div',
        { className: 'dshg-segment dshw-scopes' },
        scopes.map((id, i) =>
          h(
            'button',
            {
              key: id,
              type: 'button',
              className: 'dshg-seg-btn',
              'aria-pressed': scope === id,
              onClick: () => setScope(id),
            },
            labels[language][i],
          ),
        ),
      ),
      h(
        'div',
        { className: 'dshw-ticket-actions' },
        h(
          'button',
          { type: 'button', className: 'dshg-reset', onClick: () => setBlue(!blue) },
          blue ? (zh ? '暖白纸' : 'Cream') : zh ? '海盐蓝' : 'Blue',
        ),
        h(
          'label',
          null,
          h('input', { type: 'checkbox', checked: masked, onChange: (e) => setMasked(e.target.checked) }),
          zh ? '隐藏明细' : 'Hide figures',
        ),
        h(
          'button',
          { type: 'button', className: 'dshg-save', onClick: download },
          zh ? '保存 PNG' : 'Save PNG',
        ),
      ),
      h(
        'div',
        { className: 'dshw-paper' },
        h('canvas', {
          ref: canvas,
          role: 'img',
          'aria-label': [
            model.header,
            model.date,
            ...model.rows.map((r) => r.join(' ')),
            model.title,
            model.award,
          ]
            .filter(Boolean)
            .join(' · '),
        }),
      ),
      !ledger.isPersistent() &&
        h(
          'p',
          { role: 'alert' },
          zh ? '本地写入失败，本次仅保留在内存。' : 'Storage unavailable. Memory only.',
        ),
      h(
        'details',
        {
          className: 'dshg-details',
          onToggle: (e) => {
            if (!e.currentTarget.open) setConfirm(false)
          },
        },
        h('summary', null, zh ? '统计说明与数据管理' : 'About receipt data'),
        h(
          'p',
          { className: 'dshg-row-hint' },
          zh
            ? '按日汇总可见窗口内观察到的所有会话。本会话仅计当前窗口，刷新后归零。用时按回合累加，并发可重叠。— 为未上报，* 为部分上报。'
            : 'Dates cover all sessions observed in visible windows. Session totals reset on reload. Concurrent turns may overlap. — unavailable, * partial.',
        ),
        h(
          'button',
          {
            className: 'dshg-reset',
            type: 'button',
            onClick: () => {
              if (!confirm) {
                setConfirm(true)
                return
              }
              ledger.clear()
              store.activity.signal()
              setConfirm(false)
              setMessage(zh ? '已清空' : 'Cleared')
            },
          },
          confirm
            ? zh
              ? '确认清空所有小票记录'
              : 'Confirm clear all'
            : zh
              ? '清空小票数据'
              : 'Clear receipt data',
        ),
        confirm
          ? h(
              'button',
              { type: 'button', className: 'dshg-reset', onClick: () => setConfirm(false) },
              zh ? '取消' : 'Cancel',
            )
          : h('span', { role: 'status', className: 'dshg-row-hint' }, message),
      ),
    )
  }
}
