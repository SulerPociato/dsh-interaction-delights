// Small hand-drawn glyphs use the same coordinate system as the draft range.
export function createDeskArt(h) {
  const path = (d, fill = 'none', props = {}) => h('path', { d, fill, ...props })
  const dot = (cx, cy, r, fill) => h('circle', { cx, cy, r, fill })
  const ink = '#25385a'
  const cream = '#fff7df'
  const coral = '#ff7357'
  const gold = '#ffc84e'
  const blue = '#6ebdff'
  const mint = '#65d5b0'
  const art = {
    coffee: () => [
      path('M40 27 Q55 24 52 34 Q51 41 41 41', cream),
      path('M12 25 H44 Q45 50 28 50 Q11 50 12 25Z', mint),
      path('M10 51 H49'),
      path('M24 33 Q21 29 19 33 Q18 36 24 40 Q30 36 29 33 Q27 29 24 33', cream),
      path('M21 19 C26 12 16 12 22 5 M30 20 C37 13 26 12 32 5 M39 19 Q44 16 39 11', 'none', {
        className: 'dshx-steam',
        stroke: '#dc8549',
      }),
    ],
    lamp: () => [
      path('M10 51H44 M18 50L10 28L32 13', 'none', { strokeWidth: 5 }),
      path('M29 28L20 51H58L47 22Z', gold, { stroke: 'none', className: 'dshx-light' }),
      dot(10, 28, 4, cream),
      dot(41, 25, 6, cream),
      path('M24 32 Q22 16 34 11 Q43 7 52 21 Z', coral),
    ],
    wrench: () => [
      path('M12 49L32 29 Q27 12 43 10L38 20L44 25L54 19Q53 36 38 35L20 55Q10 59 12 49Z', blue),
      dot(18, 50, 2, cream),
      path('M13 28L5 23 M20 24L18 15 M10 36H3', 'none', { stroke: coral }),
    ],
    buoy: () => [
      h('circle', { cx: 32, cy: 32, r: 22, strokeWidth: 16, stroke: ink }),
      h('circle', { cx: 32, cy: 32, r: 22, strokeWidth: 11, stroke: cream }),
      h('circle', {
        cx: 32,
        cy: 32,
        r: 22,
        strokeWidth: 11,
        stroke: coral,
        strokeDasharray: '17.28 17.28',
        strokeLinecap: 'butt',
      }),
    ],
    stop: () => [
      path(
        'M20 50L8 33Q6 25 13 27L20 34V14Q24 6 28 14V27V8Q32 1 36 8V27V12Q40 5 44 13V28V19Q48 12 52 19V38Q52 48 44 52V58H23V53Z',
        gold,
      ),
      path('M22 34Q35 32 33 44 M14 16L8 10 M8 21L3 20'),
    ],
    fish: () => [
      path('M18 31L4 20V45L18 35Q37 56 55 32Q37 10 18 31Z', coral),
      path('M34 26Q29 32 34 39L23 33Z', gold),
      dot(44, 31, 2, ink),
      dot(54, 16, 3, blue),
      dot(47, 8, 2, blue),
    ],
    bug: () => [
      path('M19 39L9 36 M20 45L10 49 M44 39L54 36 M44 45L54 49 M24 28L16 14 M40 28L48 14'),
      dot(16, 14, 3, gold),
      dot(48, 14, 3, gold),
      path('M16 53V37C16 15 48 15 48 37V53Z', coral),
      dot(26, 35, 4, cream),
      dot(38, 35, 4, cream),
      path('M29 44Q32 41 35 44 M8 53H56'),
    ],
    firework: () =>
      Array.from({ length: 16 }, (_, i) =>
        h(
          'g',
          { key: i, transform: 'rotate(' + i * 22.5 + ' 32 32)' },
          path(i % 2 ? 'M32 17V12' : 'M32 12V4', 'none', {
            stroke: [coral, blue, mint, gold][i % 4],
            strokeWidth: 3.5,
          }),
        ),
      ),
  }
  return function DeskArt({ burst }) {
    const line = burst.lines.at(-1)
    const size = burst.unit * (burst.kind === 'firework' ? 5 : 3.3)
    // Keep the toolbar above single-line drafts visible. Use the line above
    // only when there is no room to the right of the last glyph.
    const room = burst.kind === 'fish' ? 1.6 * size : 0.72 * size
    const beside = line.right + 2 * room + 12 < window.innerWidth
    const x = beside
      ? line.right + room + 10
      : Math.max(room, Math.min(window.innerWidth - room, line.left + line.width / 2))
    const top = beside
      ? line.top + (line.height - size) / 2 + 3
      : line.top > size * 1.5
        ? line.top - size - 5
        : line.top + line.height + 6
    return h(
      'svg',
      {
        className: 'dshx-art dshx-' + burst.kind,
        viewBox: '0 0 64 64',
        fill: 'none',
        stroke: ink,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        strokeWidth: 2.6,
        style: { left: x - size / 2, top, width: size, height: size },
        'aria-hidden': true,
      },
      ...art[burst.kind](),
    )
  }
}
