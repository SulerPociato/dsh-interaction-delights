import { crewFor, companionState } from './activity.js'

// A local storyboard for the preview button. It never reaches the Host,
// the real runtime snapshot, or the activity ledger.
export function rehearsal(t) {
  if (t < 0 || t >= 9500) return null
  const members = [
    ['done', 3800],
    ['fail', 5700],
    ['done', 7300],
  ].flatMap(([outcome, end], i) =>
    t >= i * 780 + 700 && t < end + 2000 ? [{ key: i + 1, outcome: t < end ? 'start' : outcome }] : [],
  )
  return { members, mood: t < 700 ? 'thinking' : t < 7500 ? 'tool' : 'done' }
}

export function presentation(snapshot, id, now, settings, liveMood) {
  if (settings.quiet) return { members: [], mood: 'idle' }
  return {
    members: settings.collaboration ? crewFor(snapshot, id, now) : [],
    mood: liveMood ?? companionState(snapshot, id, now),
  }
}

export function createCrew({ createElement: h }) {
  const colors = [
    ['#97e2d6', '#27776f'],
    ['#c9baff', '#7157ae'],
    ['#ffcb8b', '#a25822'],
  ]
  // Each assistant carries its own small document on the way back.
  function Helper({ member, index, distance, language }) {
    const [fill, stroke] = colors[(member.key - 1) % 3]
    const result = member.outcome || 'start'
    const zh = language === 'zh'
    const label = {
      start: zh ? '工作中' : 'Working',
      done: zh ? '完成' : 'Done',
      fail: zh ? '异常' : 'Error',
      cancel: zh ? '取消' : 'Stopped',
    }[result]
    const path = (d, attrs = {}) => h('path', { d, ...attrs })
    return h(
      'span',
      {
        className: 'dshw-helper',
        'data-result': result,
        style: { '--i': index, '--accent': stroke, '--distance': distance },
        role: 'img',
        'aria-label': (zh ? '助手 ' : 'Agent ') + member.key + ' · ' + label,
      },
      h(
        'svg',
        {
          viewBox: '0 0 66 58',
          fill: 'none',
          stroke,
          strokeWidth: 2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h(
          'g',
          { className: 'dshw-swim' },
          path('M21 31 C8 32 4 22 5 17 Q15 16 18 23 Q19 14 27 14 Q33 24 21 31Z', { fill }),
          path('M15 30 C17 38 22 12 39 12 C52 12 61 21 61 34 C61 46 51 50 38 50 C20 50 14 40 15 30Z', { fill }),
          path('M25 46 Q43 31 58 41 Q55 50 38 49 Q30 49 25 46Z', { fill: '#fff', stroke: 'none' }),
          path('M34 12 Q27 4 32 3 Q36 2 34 12 M39 10 Q40 3 44 6 Q46 8 39 10', { fill: '#7cdaef', stroke: 'none' }),
          result === 'fail'
            ? path('M31 28l5 4m0 -4l-5 4m21 -4l4 4m0 -4l-4 4')
            : h(
                'g',
                { fill: stroke, stroke: 'none' },
                h('circle', { cx: 34, cy: 30, r: 2.55 }),
                h('circle', { cx: 54, cy: 30, r: 2.55 }),
              ),
          path(result === 'fail' ? 'M41 35q3 -4 6 0' : 'M41 33q3 4 6 0'),
          path('M23 32 Q14 37 24 42 Q31 45 32 37', { fill }),
        ),
        h(
          'g',
          { className: 'dshw-note' },
          path('M30 38h21l5 5v13H30Z', { fill: '#fff' }),
          result === 'start'
            ? path('M35 44h14m-14 5h9')
            : result === 'done'
              ? path('M38 47l4 4 7-8', { stroke: '#15976f', strokeWidth: 3 })
              : result === 'cancel'
                ? path('M38 47h10', { stroke: '#6d7591' })
                : path('M40 44l6 6m0 -6l-6 6', { stroke: '#db534f', strokeWidth: 3 }),
        ),
      ),
    )
  }
  return function Crew({ members, language }) {
    const live = members.filter((m) => !m.outcome || m.outcome === 'start')
    const returned = members.filter((m) => m.outcome && m.outcome !== 'start')
    const display = [
      ...live.slice(0, returned.length ? 2 : 3),
      ...returned.slice(-(3 - Math.min(live.length, 2))),
    ].slice(0, 3)
    return h(
      'span',
      { className: 'dshw-crew' },
      members.length > display.length
        ? h('span', { className: 'dshw-more' }, '+' + (members.length - display.length))
        : null,
      display.map((member, index) =>
        h(Helper, { key: member.key, index, distance: display.length - index, member, language }),
      ),
    )
  }
}
