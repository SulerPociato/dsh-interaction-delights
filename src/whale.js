// A little star whale, drawn at the rendered resolution. All parts use local
// coordinates so the tail, eyes and flippers can move independently.
export function createWhale({ createElement: h }) {
  const navy = '#112f5b',
    blue = '#579ef3',
    white = '#fffcf5'
  const path = (d, fill = 'none', props = {}) => h('path', { d, fill, ...props })
  const spot = (cx, cy, rx, ry, fill) => h('ellipse', { cx, cy, rx, ry, fill, stroke: 'none' })
  function Eye({ x, mode }) {
    return h(
      'g',
      { transform: 'translate(' + x + ' 0)' },
      mode === 'happy'
        ? path('M-3.4 1Q0 -5 3.4 1')
        : mode === 'sleep'
          ? path('M-3 -1Q0 3 3 -1')
          : mode === 'sad'
            ? path('M-3 -3L2 0L-3 3', 'none', { transform: x < 35 ? '' : 'scale(-1 1)' })
            : h(
                'g',
                { className: 'dshw-blink' },
                spot(0, 0, 3.45, 4.15, navy),
                spot(0.95, -1.5, 1.26, 1.26, 'white'),
              ),
    )
  }
  function Face({ mood }) {
    const happy = ['done', 'ticket', 'wave'].includes(mood)
    const sad = mood === 'fail' || mood === 'cancel'
    const mode = happy ? 'happy' : sad ? 'sad' : mood
    return h(
      'g',
      { transform: mood === 'thinking' ? 'translate(-2 45) rotate(-8 34 0)' : 'translate(0 49)' },
      spot(16, 5, 4.8, 2.45, '#ffacac'),
      spot(53, 5, 4.8, 2.45, '#ffacac'),
      h(Eye, { x: 22, mode }),
      h(Eye, { x: 47, mode }),
      happy
        ? h(
            'g',
            null,
            path('M29 1Q34 3 40 1Q39 10 34 9Q30 8 29 1Z', navy),
            spot(34.5, 6, 3.1, 1.8, '#ff919b'),
          )
        : sad
          ? path('M31 5Q34 1 38 5')
          : mood === 'thinking'
            ? spot(34, 4, 2.1, 2.7, navy)
            : path('M30 2Q34 7 39 2'),
      mood === 'typing' || mood === 'tool' ? path('M18 -8l6 3M51 -8l-6 3') : null,
    )
  }
  function Keyboard() {
    return h(
      'g',
      null,
      path('M6 76L11 68H60L65 76V84Q65 87 62 87H6Q3 87 3 84V80Q3 77 6 76Z', '#d8e2f7'),
      path('M4 79L11 68H60L65 79Z', white),
      path('M8 74H62M18 68L15 79M28 68L26 79M38 68V74M48 68L50 79M56 68L59 79', 'none', { strokeWidth: 1.4 }),
      path('M54 74H62L65 79H56Z', '#ffab42', { strokeWidth: 1.4 }),
      h(
        'g',
        { className: 'dshw-tap-left' },
        path('M14 69Q13 60 23 60Q31 60 31 66Q31 72 18 72Q15 72 14 69Z', blue),
      ),
      h(
        'g',
        { className: 'dshw-tap-right' },
        path('M40 67Q41 60 49 60Q58 61 57 70Q55 74 47 71Q40 71 40 67Z', blue),
      ),
    )
  }
  function Flippers({ mood }) {
    if (mood === 'typing' || mood === 'tool') return h(Keyboard)
    if (mood === 'ticket')
      return h(
        'g',
        null,
        path(
          'M20 60H53Q58 60 56 66L52 90L48 87L44 90L40 87L36 90L32 87L28 90L24 87L20 90L23 66Q23 62 20 60Z',
          white,
        ),
        path('M29 68H48M28 73H43', 'none', { stroke: '#a0afc5' }),
        path('M32 80l3 3 6-6', 'none', { stroke: '#ef8f28' }),
        path('M13 67Q23 58 28 65Q31 72 15 76M61 64Q47 60 47 69Q47 74 60 76', blue),
      )
    if (mood === 'thinking') return path('M61 63Q53 77 37 64Q29 55 42 55Q50 55 55 60', blue)
    const cheer = mood === 'done'
    const wave = mood === 'wave' || cheer
    return h(
      'g',
      null,
      wave
        ? h('g', { className: 'dshw-hello' }, path('M14 68Q1 60 3 49Q6 41 14 48Q20 54 19 61', blue))
        : mood === 'fail'
          ? path('M12 68Q7 58 13 54Q24 49 24 60Q23 66 17 69', blue)
          : null,
      cheer
        ? path('M51 64Q50 51 65 45Q76 43 71 56Q67 65 58 69', blue)
        : mood === 'fail'
          ? path('M51 70Q37 66 44 56Q50 48 57 59Q60 63 58 67', blue)
          : mood === 'sleep'
            ? path('M59 68Q53 78 42 73Q31 68 39 63Q44 60 55 62', blue)
            : path('M48 63Q44 77 53 81Q65 85 63 68Q62 64 60 62', blue, { className: 'dshw-fin' }),
    )
  }
  return function Whale({ mood, glasses }) {
    const asleep = mood === 'sleep'
    return h(
      'svg',
      {
        viewBox: '0 0 100 100',
        className: 'dshw-whale',
        fill: 'none',
        stroke: navy,
        strokeWidth: 2.25,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      },
      h(
        'g',
        { className: 'dshw-float' },
        h(
          'g',
          { className: 'dshw-tail' },
          path(
            'M69 60Q82 56 81 48Q72 45 74 32Q75 29 80 31Q87 33 88 39Q93 35 98 38Q99 50 89 52Q87 65 75 70Z',
            blue,
          ),
          path('M76 34Q81 33 85 40Q80 37 76 38Z', '#9fd4ff', { stroke: 'none' }),
        ),
        path(
          'M10 53C10 31 25 19 43 19C63 19 72 32 77 49Q80 55 84 52Q86 66 73 76Q63 84 40 83C21 83 10 72 10 53Z',
          blue,
        ),
        path('M11 58Q19 73 41 74Q72 77 84 54Q84 70 67 78Q55 84 33 82Q14 79 11 58Z', '#3781df', {
          stroke: 'none',
        }),
        path('M16 70C21 59 36 58 50 66Q68 76 81 64Q72 84 38 82Q24 81 16 70Z', white, { stroke: 'none' }),
        path('M19 34Q25 24 40 22Q47 22 40 26Q26 34 19 34Z', '#aaddff', { stroke: 'none' }),
        spot(18, 38, 2, 1.7, '#c0e6ff'),
        path('M61 30Q62 36 67 37Q62 38 61 44Q60 38 55 37Q60 36 61 30Z', '#ffe47c', {
          stroke: '#ffe47c',
          strokeWidth: 1.6,
        }),
        asleep
          ? null
          : h(
              'g',
              { className: 'dshw-spout', stroke: '#239bbb', strokeWidth: 1.2 },
              path('M43 16Q41 12 36 11C28 10 32 2 38 4Q45 6 43 16Z', '#46d4dc'),
              path('M47 16Q48 8 54 9Q60 13 53 14Q50 14 47 16Z', '#46d4dc'),
              spot(36, 6.8, 1.7, 1, 'white'),
            ),
        h(Face, { mood }),
        glasses,
        h(Flippers, { mood }),
      ),
    )
  }
}
