// A prop can change without changing the turn state or the six-pose skin.
export const props = {
  lens: ['正在搜索', 'Searching', 'tool'],
  glasses: ['正在写代码', 'Writing code', 'tool'],
  formula: ['深入思考', 'Deep in thought', 'thinking'],
  approval: ['等你批准', 'Waiting for approval', 'thinking'],
  ask: ['等你回答', 'Waiting for input', 'thinking'],
  report: ['收到助手汇报', 'Report received', 'idle'],
  repair: ['排查问题', 'Troubleshooting', 'fail'],
}
export const propLabel = (prop, zh) => props[prop]?.[zh ? 0 : 1]

export function pickProp(mood, live, members, snapshot, id, long, now = Date.now()) {
  if (live === 'approval' || live === 'ask') return live
  if (mood === 'fail') return 'repair'
  if (mood === 'done' || mood === 'cancel' || mood === 'ticket') return null
  if (members.some((m) => m.outcome === 'done')) return 'report'
  if (mood === 'tool') return live || snapshot?.driving?.find((p) => p[0] === id && p[1] === 'tool')?.[2]
  if (mood !== 'thinking') return null
  const last = snapshot?.recent?.findLast(
    (e) => e.sessionId === id && (e.kind === 'tool' || e.kind === 'turn'),
  )
  if (last?.kind === 'tool' && now - last.at < 2200) {
    if (last.ok === false) return 'repair'
    if (last.prop === 'lens' || last.prop === 'glasses') return last.prop
  }
  return long ? 'formula' : null
}

export function createProp({ createElement: h }) {
  const path = (d, fill = 'none', attrs = {}) => h('path', { d, fill, ...attrs })
  const navy = '#153c6b',
    gold = '#ffbb50',
    blue = '#83e1fb',
    paper = '#fffdfa'
  const circle = (cx, cy, r, fill) => h('circle', { cx, cy, r, fill })
  return function Prop({ kind, skin }) {
    let art
    switch (kind) {
      case 'glasses':
        return h(
          'g',
          {
            'data-prop': kind,
            transform:
              skin === 'single'
                ? 'translate(83 15) scale(.83)'
                : skin
                  ? 'translate(48.1 44.8)'
                  : 'translate(34.5 49) scale(1.55)',
          },
          h(
            'g',
            { className: 'dshw-specs', stroke: navy, strokeWidth: 1.85 },
            circle(-7.5, 0, 6.6, '#c2f4ff34'),
            circle(7.5, 0, 6.6, '#c2f4ff34'),
            path('M-1 -1Q0 -2 1 -1M-14 -2l-3 -1M14 -2l3 -1'),
            path('M-12 -1l3 -3M3 -1l3 -3', 'none', { stroke: 'white', strokeWidth: 1.3 }),
          ),
        )
      case 'lens':
        art = h(
          'g',
          null,
          path('M6 6L16 16', 'none', { strokeWidth: 8 }),
          path('M6 6L16 16', 'none', { stroke: gold, strokeWidth: 4 }),
          circle(-2, -2, 11, '#b8f4ff'),
          path('M-9 -3Q-8 -9 -2 -9', 'none', { stroke: '#fff', strokeWidth: 3 }),
        )
        break
      case 'formula':
        art = h(
          'g',
          null,
          path('M-18 -11h36q4 0 4 5V7q0 4 -5 4H-5l-7 5 1-5h-7q-4 0 -4-4V-7q0-4 4-4Z', paper),
          h(
            'text',
            { x: 0, y: 5, fontSize: 14, fontWeight: 800, textAnchor: 'middle', stroke: 'none', fill: navy },
            'Σ x²',
          ),
        )
        break
      case 'ask':
      case 'approval':
        art = h(
          'g',
          null,
          path('M0 7v13', 'none', { strokeWidth: 6 }),
          path('M0 7v13', 'none', { stroke: gold, strokeWidth: 2 }),
          h('rect', {
            x: -15,
            y: -14,
            width: 30,
            height: 24,
            rx: 5,
            fill: kind === 'ask' ? '#bfaeff' : gold,
          }),
          path('M-4 -6q0 -6 7 -4q5 3 0 6l-3 2v2M0 4v.4', 'none', { strokeWidth: 3.3 }),
        )
        break
      case 'repair':
        art = path('M-1 -3Q-3 -16 9 -15L4 -9 9 -4 15 -10Q17 1 5 2L-8 15A4 4 0 0 1 -14 9Z', gold)
        break
      case 'report':
        art = h(
          'g',
          null,
          path('M-14 -12h21l7 7v20h-28Z', paper),
          path('M7 -12v7h7M-8 -5h7M-8 0h10'),
          path('M-4 7l4 4 8-9', 'none', { stroke: '#178269', strokeWidth: 3.2 }),
        )
        break
      default:
        return null
    }
    const pos =
      kind === 'formula'
        ? '75 14'
        : kind === 'repair'
          ? '16 72'
          : kind === 'report'
            ? '18 70'
            : kind === 'lens'
              ? '80 64'
              : '82 16'
    return h(
      'g',
      { transform: 'translate(' + pos + ')', stroke: navy, strokeWidth: 2.2 },
      h('g', { className: 'dshw-prop', 'data-prop': kind }, art),
    )
  }
}
