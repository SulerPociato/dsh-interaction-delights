import { skitArt } from './skit-art.js'
import { createReactions } from './reactions.js'
// The sticker lives outside the editable DOM. All paths are local SVG.
export function createPromptArt(h) {
  const reaction = createReactions(h)
  const ink = '#173a61',
    white = '#fffcf4',
    blue = '#68bdff',
    mint = '#50d9bd',
    coral = '#ff8083',
    gold = '#ffd15e'
  const path = (d, fill = 'none', stroke = ink, w = 2.5) => h('path', { d, fill, stroke, strokeWidth: w })
  const disk = (cx, cy, r, fill, stroke = ink) => h('circle', { cx, cy, r, fill, stroke })
  const box = (x, y, width, height, fill, rx = 4) => h('rect', { x, y, width, height, rx, fill })
  const label = (x, y, text, size = 16, fill = ink) =>
    h('text', { x, y, fill, stroke: 'none', fontSize: size, fontWeight: 900, textAnchor: 'middle' }, text)
  const move = (motion, ...body) => h('g', { className: 'dshp-' + motion }, ...body)
  const art = {
    ...skitArt({ h, path, box, disk, label, move, ink, white, blue, mint, gold, coral }),
    hello: () =>
      h(
        'g',
        null,
        move(
          'rock',
          path(
            'M35 24Q30 20 31 15Q38 14 40 19Q43 14 46 16Q46 24 39 25C40 39 10 43 5 32C1 20 9 11 20 11Q32 11 35 24Z',
            blue,
          ),
          path('M6 30Q17 25 30 32Q21 40 9 34Z', white, 'none'),
          path('M10 23q2-4 4 0m8 0q2-4 4 0m-10 3q2 3 4 0'),
        ),
        move('float', path('M19 9Q9 4 15 2Q20 1 19 9M22 9Q24 1 28 5Q29 8 22 9', mint, ink, 1.7)),
      ),
    identity: () =>
      move(
        'rock',
        box(4, 11, 40, 29, blue),
        box(7, 14, 34, 23, white),
        box(18, 5, 12, 11, gold, 3),
        disk(17, 23, 4, mint),
        path('M10 33q7-11 14 0', mint),
        path('M26 22h10m-10 5h7m-7 5h9'),
      ),
    go: () =>
      h(
        'g',
        null,
        move(
          'sail',
          path('M6 27h37l-9 11H15Z', coral),
          path('M23 4L9 23h14ZM27 10v13h11Z', white),
          path('M23 4h10l-3 3 3 3H23Z', gold),
        ),
        path('M3 38q5 6 11 0q5 6 10 0q5 6 10 0q6 6 11 0', 'none', '#227ec2', 3),
      ),
    again: () =>
      h(
        'g',
        null,
        box(9, 8, 21, 28, blue),
        move('flip', box(17, 12, 23, 29, white), path('M28 16l3 7 6 3-6 3-3 7-3-7-5-3 5-3Z', gold)),
      ),
    thanks: () =>
      h(
        'g',
        null,
        box(5, 16, 38, 25, white),
        move('float', path('M24 29C2 17 14 2 24 12C34 2 46 17 24 29Z', coral)),
        path('M5 17l19 14 19-14v23H5Z', '#ffdbbb'),
        path('M6 40l12-13m24 13L30 27'),
      ),
    write: () =>
      h(
        'g',
        null,
        box(4, 7, 30, 35, white),
        path('M10 15h16M10 21h11M10 34q3-6 5-2t7-2', 'none', '#4180b6'),
        move(
          'scribble',
          path('M20 30l2-9L37 6q3-3 6 0t0 6L28 28Z', gold),
          path('M22 21l6 7m5-18 6 6M20 30l3-4 2 2Z', ink),
        ),
      ),
    han: () =>
      h(
        'g',
        null,
        path('M5 35h38', 'none', coral, 4),
        move(
          'press',
          path('M12 26v-7h6q4-4 1-7C12 0 36 0 29 12q-3 4 1 7h6v7Z', gold),
          box(8, 22, 32, 9, coral),
          label(24, 29, '中', 10, white),
        ),
      ),
    why: () =>
      h(
        'g',
        null,
        path('M18 33C16 27 10 25 10 17C10 0 38 0 38 17C38 25 32 27 30 33Z', gold),
        box(18, 33, 12, 6, blue, 2),
        path('M21 43h6'),
        label(24, 27, '?', 22),
        move('shine', path('M6 10L3 7M42 10l3-3M5 20H2M43 20h3M7 28l-3 3M41 28l3 3', 'none', '#e59221', 3)),
      ),
    help: () =>
      move(
        'rock',
        disk(24, 24, 19, white),
        path('M24 10v28M10 24h28', 'none', coral, 9),
        disk(24, 24, 9, blue),
      ),
    book: () =>
      h(
        'g',
        null,
        path('M24 13Q15 6 4 10v27q10-3 20 3q10-6 20-3V10q-11-4-20 3Z', white),
        path('M24 13v27M9 17l9 2M9 23l9 2M30 19l9-2M30 25l9-2'),
        move('page', path('M24 39V13Q30 5 39 4v27q-10 1-15 8Z', mint)),
      ),
    role: () =>
      move(
        'rock',
        path('M7 12Q24 4 41 12C50 30 29 33 26 25h-4C19 33-2 30 7 12Z', '#c6a4ff'),
        path('M10 17q9-3 10 5q-7 4-10-5M38 17q-9-3-10 5q7 4 10-5', white),
        path('M38 30l5 12'),
        path('M20 35q4 6 8 0'),
      ),
    translate: () =>
      h(
        'g',
        null,
        box(4, 5, 25, 26, blue),
        label(16, 24, '文', 16),
        move('float', box(20, 18, 24, 25, white), label(32, 37, 'A', 18)),
      ),
    cat: () =>
      move(
        'rock',
        path('M7 21L6 6l13 8h10l13-8-1 15q10 20-17 21Q-3 41 7 21Z', white),
        path('M11 14l4 3-4 1ZM37 14l-4 3 4 1Z', coral, coral),
        path('M12 26q3-5 6 0m12 0q3-5 6 0M18 31q3 5 6 0q3 5 6 0M3 28l6 2m-6 5 6-2m36-5-6 2m6 5-6-2'),
      ),
  }
  function position(burst) {
    const { caption } = burst
    const line = burst.anchor || burst.lines.at(-1)
    const width = Math.min(
      Math.max(152, caption.length * 14 + 65 + (burst.total ? 28 : 0)),
      window.innerWidth - 12,
    )
    const beside = line.right + width + 12 < window.innerWidth
    const left = beside ? line.right + 9 : Math.max(6, Math.min(window.innerWidth - width - 6, line.left))
    const y = beside ? line.top + line.height / 2 - 19 : line.top > 58 ? line.top - 50 : line.bottom + 6
    return { left, top: Math.max(5, Math.min(window.innerHeight - 46, y)), maxWidth: width }
  }
  return function PromptArt({ burst, inline = false }) {
    const { prompt, caption } = burst
    return h(
      'span',
      {
        className: 'dshp-sticker',
        'data-prompt': prompt,
        'data-step': burst.step,
        'data-art': burst.art,
        style: inline ? undefined : position(burst),
      },
      h(
        'svg',
        {
          viewBox: '0 0 48 48',
          stroke: ink,
          strokeWidth: 2.5,
          fill: 'none',
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        reaction(burst.art, false) || art[burst.art || prompt](),
      ),
      h('span', null, caption),
      burst.total && !inline ? h('small', null, burst.step + '/' + burst.total) : null,
    )
  }
}
