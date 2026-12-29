// Wearables are vector overlays. They never change a skin blob or its atlas.
export function createCostume(h) {
  const navy = '#162c54',
    cream = '#fff4d6',
    gold = '#ffc545',
    pink = '#ff92ae',
    ice = '#b3f1ff'
  const path = (d, fill = 'none', stroke = navy, strokeWidth = 2.3) =>
    h('path', { d, stroke, fill, strokeWidth })
  const mirror = (draw) => [1, -1].map((n) => h('g', { key: n, transform: 'scale(' + n + ' 1)' }, draw()))
  function piece(kind) {
    switch (kind) {
      case 'ears':
        return mirror(() =>
          h(
            'g',
            null,
            path('M9 15 Q17 3 24 2 Q26 7 25 24 Q17 16 9 15', '#465b9e'),
            path('M15 14 L22 7 L22 18 Z', pink, 'none'),
          ),
        )
      case 'dog':
        return mirror(() =>
          h(
            'g',
            null,
            path('M13 9 C24 0 39 12 34 29 Q32 35 24 24 Q25 15 13 9', '#db9966'),
            path('M26 13 Q32 17 31 24', 'none', cream),
          ),
        )
      case 'hardhat':
        return h(
          'g',
          null,
          path('M-23 19 Q-22 2 0 3 Q22 3 23 19 Z', gold),
          path('M-5 13 L-5 3 Q0 0 5 3 L5 13', '#ffdc70'),
          path('M-26 19 Q0 15 26 19 L26 23 Q0 20 -26 23Z', gold),
          path('M-17 13l4-5', 'none', cream, 3),
        )
      case 'cap':
        return h(
          'g',
          null,
          path('M-16 12v10q16-5 32 0V12Z', '#4966a1'),
          path('M-29 10L0 2l29 8L0 18Z', '#304377'),
          path('M0 9L24 12V24', 'none', gold),
          path('M24 21L21 28H27Z', gold, navy, 1),
        )
      case 'shades':
        return h(
          'g',
          null,
          path('M-23 -4H23M-3 0Q0 -3 3 0'),
          mirror(() =>
            h(
              'g',
              null,
              path('M1 -5Q11 -7 18 -5 Q18 7 11 7 Q3 8 1 -5', '#162034'),
              path('M8 0l3-3m0 6 4-4', 'none', ice, 1.6),
            ),
          ),
        )
      case 'mask':
        return h(
          'g',
          null,
          path('M-22 0h44', 'none', navy, 5),
          path('M-18 -6Q0 -10 18 -6Q23 11 6 8Q0 2 -6 8Q-23 11 -18 -6', '#5ee0ec99'),
          path('M-13 1l4-4M7 2l5-6', 'none', 'white', 2.7),
          path('M12 12Q24 18 24 5V-11', 'none', navy, 5.5),
          path('M12 12Q24 18 24 5V-11', 'none', '#ffbb43', 3),
        )
    }
  }
  return function Costume({ kind, layout, typing }) {
    if (!kind || kind === 'none') return null
    const eyes = kind === 'shades' || kind === 'mask'
    // A single arbitrary image has no known facial landmarks. Use a corner badge.
    const transform =
      layout === 'single'
        ? 'translate(78 ' + (eyes ? 17 : 4) + ') scale(.68)'
        : layout
          ? 'translate(' + (typing ? 48 : 53) + ' ' + (eyes ? (typing ? 45 : 41) : typing ? 4 : 0) + ')'
          : eyes
            ? 'translate(34.5 49) scale(1.39 1.15)'
            : 'translate(41 2) scale(1.14 1.12)'
    return h(
      'g',
      { 'data-costume': kind, transform, strokeLinecap: 'round', strokeLinejoin: 'round' },
      piece(kind),
    )
  }
}
