import { createCostume } from './costumes.js'
import { createReactions } from './reactions.js'
import { createProp } from './props.js'
import { createWhale } from './whale.js'
import { useSkinUrl } from './skins.js'

const frames = {
  idle: 0,
  wave: 0,
  typing: 1,
  tool: 1,
  thinking: 2,
  cancel: 2,
  done: 3,
  ticket: 3,
  fail: 4,
  sleep: 5,
}
const palettes = { blue: ['#3382e9', '#9fdcff'], mint: ['#168a76', '#92efcc'], lilac: ['#8056d1', '#dcc2ff'] }

export function createActor(React) {
  const { createElement: h } = React
  const Costume = createCostume(h)
  const reaction = createReactions(h)
  const Whale = createWhale(React)
  const Prop = createProp(React)
  function Effects({ mood }) {
    const path = (d, attrs) => h('path', { d, ...attrs })
    const pop = (x, y, speed, i, child) =>
      h(
        'g',
        { key: i, transform: 'translate(' + x + ' ' + y + ')' },
        h(
          'g',
          {
            className: 'dshw-pop',
            style: { animationDuration: speed + 's', animationDelay: -0.29 * i + 's' },
          },
          child,
        ),
      )
    const dot = (r, fill) => h('circle', { cx: 0, cy: 0, r, fill })
    const star = (x, y, scale, i) =>
      pop(
        x,
        y,
        1.2,
        i,
        path('M0 -10Q1 -1 8 0Q1 1 0 10Q-1 1 -8 0Q-1 -1 0 -10Z', {
          fill: '#ffe174',
          stroke: '#cb8129',
          transform: 'scale(' + scale + ')',
        }),
      )
    switch (mood) {
      case 'ticket':
        return h(
          'g',
          { transform: 'rotate(12 85 21)' },
          path('M76 7h19v27l-4 -3 -3 3 -3 -3 -3 3 -3 -3 -3 3Z', { fill: 'white' }),
          path('M80 13h11m-11 4h8m-7 6 3 3 6-6', { strokeWidth: 2 }),
        )
      case 'wave':
        return pop(
          86,
          16,
          1.6,
          1,
          path('M0 7Q-13 -2 -7 -7Q-4 -10 0 -6Q4 -10 7 -7Q13 -2 0 7Z', { fill: '#ff98ac', stroke: '#ad496a' }),
        )
      case 'done':
        return [star(90, 18, 1, 1), star(12, 12, 0.68, 2), star(7, 32, 0.55, 3)]
      case 'typing':
      case 'thinking':
        return h(
          'g',
          null,
          path('M68 4q-6 0 -6 6v4q0 5 6 5h4l-1 5 7-5h14q6 0 6-6v-3q0-6-6-6Z', { fill: '#fff' }),
          [0, 1, 2].map((i) =>
            pop(72 + 8 * i, 12, mood === 'typing' ? 0.68 : 1.45, i, dot(1.65, 'currentColor')),
          ),
        )
      case 'tool':
        return h(
          'g',
          { transform: 'translate(86 14)' },
          h(
            'g',
            { className: 'dshw-spin' },
            dot(7, '#fff'),
            path('M0 -10v3M0 7v3M-10 0h3M7 0h3M-7 -7l2 2M5 5l2 2M7 -7l-2 2M-5 5l-2 2', { strokeWidth: 3.6 }),
            dot(2.5, 'var(--aura)'),
          ),
        )
      case 'fail':
        return pop(
          9,
          18,
          0.75,
          1,
          path('M-3 -7q0-4 3-4t3 4l-2 9h-2ZM-2 7a2 2 0 1 0 4 0a2 2 0 1 0 -4 0', {
            fill: '#ffb088',
            stroke: '#b54537',
          }),
        )
      case 'cancel':
        return h(
          'g',
          null,
          h('circle', { cx: 87, cy: 15, r: 8, fill: 'white' }),
          path('M83 15h8', { strokeWidth: 2.8 }),
        )
      case 'sleep':
        return [0, 1].map((i) =>
          pop(
            79 + 12 * i,
            19 - 10 * i,
            2.5,
            i,
            path('M-4 -4h8l-8 8h8', { strokeWidth: 2.6, transform: 'scale(' + (i ? 0.78 : 1) + ')' }),
          ),
        )
      default:
        return [pop(88, 20, 2.8, 1, dot(4.2, 'var(--aura)')), pop(82, 10, 3.3, 2, dot(2.1, 'white'))]
    }
  }
  return function Actor({ mood, color, skin, prop, outfit, cue }) {
    const url = useSkinUrl(React, skin?.blob)
    const pose = cue
      ? cue.motion === 'study'
        ? 'typing'
        : 'idle'
      : prop === 'glasses' || prop === 'lens'
        ? 'tool'
        : prop === 'approval' || prop === 'ask'
          ? 'thinking'
          : mood
    const frame = frames[pose] ?? 0
    const extra = cue && reaction(cue.motion, true)
    const wear = !prop && ['idle', 'typing', 'wave'].includes(pose) ? cue?.wear || outfit : null
    const accessory =
      wear && wear !== 'none'
        ? h(Costume, { kind: wear, layout: url && skin.layout, typing: pose === 'typing' })
        : null
    const specs = prop === 'glasses' && !url
    const [ink, aura] = palettes[color] || palettes.blue
    return h(
      'span',
      {
        key: cue?.serial,
        className: 'dshw-figure',
        'data-skit': cue?.motion,
        style: { color: ink, '--aura': aura },
        'aria-hidden': true,
      },
      url
        ? h('span', {
            className: 'dshw-sprite',
            style: {
              backgroundImage: 'url(' + url + ')',
              backgroundSize: skin.layout === 'single' ? 'contain' : '300% 200%',
              backgroundPosition:
                skin.layout === 'single' ? 'center' : (frame % 3) * 50 + '% ' + (frame >= 3 ? 100 : 0) + '%',
            },
          })
        : h(Whale, { mood: pose, glasses: specs ? h(Prop, { kind: prop }) : accessory }),
      h(
        'svg',
        {
          className: 'dshw-accents',
          viewBox: '0 0 100 100',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.45,
          strokeLinejoin: 'round',
          strokeLinecap: 'round',
        },
        prop
          ? specs
            ? null
            : h(Prop, { kind: prop, skin: url && skin.layout })
          : extra || h(Effects, { mood: pose }),
        url ? accessory : null,
        cue?.motion === 'hide'
          ? h(
              'g',
              { stroke: '#523a29', strokeWidth: 2.4 },
              h('path', { d: 'M15 48 H85 V95 H15Z', fill: '#dfa76a' }),
              h('path', { d: 'M15 48H85L96 63H59L50 48L41 63H4Z', fill: '#ffd594' }),
              h('path', { d: 'M38 78l4-4 4 4m-4-4v11m8-7 4-4 4 4m-4-4v11' }),
            )
          : null,
      ),
    )
  }
}
