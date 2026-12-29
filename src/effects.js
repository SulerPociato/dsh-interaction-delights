import { createPromptArt } from './prompt-art.js'
import { CHINESE } from './triggers.js'
import { createDeskArt } from './desk-art.js'
const DURATION_MS = 700
export function createEffects({ createElement: h, Fragment }) {
  const DeskArt = createDeskArt(h)
  const PromptArt = createPromptArt(h)
  const BUG_SVG = `
    <svg viewBox="0 0 48 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g class="dshc-legs dshc-legs-b" fill="none" stroke="#5a1c2e" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round">
        <path d="M16 22 12 27.5 6.5 29"/>
        <path d="M25 23 25.5 28 20 30"/>
        <path d="M33 22 35 27.5 40 29.5"/>
      </g>
      <path d="M4 20Q8 14.5 14 15 16 10 22 11.5 29 8.5 34 12.5 41 13.5 43 18.5 43.5 21.5 38 23.5 31 26 21 24.2 11 25 4 20Z" fill="#8f3045" stroke="#35101f" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M10 20.7Q20 23.6 32 21.5 36 20.7 38.5 19.2 30 21.7 20 20.7 14 20 10 18.5Z" fill="#c25a45"/>
      <path d="M13 14Q10 10 11 6 15 8.5 17 12Z" fill="#d89352" stroke="#35101f" stroke-width="1" stroke-linejoin="round"/>
      <path d="M18 12Q17 6.5 20.5 3.5 23 8 23.4 11.6Z" fill="#d89352" stroke="#35101f" stroke-width="1" stroke-linejoin="round"/>
      <path d="M25.5 11.4Q27 6.5 31 4.5 31 8.8 30 12.6Z" fill="#a13a47" stroke="#35101f" stroke-width="1" stroke-linejoin="round"/>
      <path d="M35 13Q41 12 44.5 15.5 46.5 18 44.8 20.5L48 23Q43.5 23.2 40 22.3 36 21 34 16.5Z" fill="#b84b40" stroke="#35101f" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M41.5 20Q45 21.2 46.7 24.5 43.5 23.8 40.2 22.3Z" fill="#d89352" stroke="#35101f" stroke-width=".9" stroke-linejoin="round"/>
      <path d="M41 15.4Q43.5 13.2 46.4 13.7 44 15.8 43.3 17.7Z" fill="#d89352" stroke="#35101f" stroke-width=".9" stroke-linejoin="round"/>
      <path d="M35.8 15.5Q38 14.6 39.7 16.3 37.8 17.8 35.6 17.1Z" fill="#ffe070"/>
      <circle cx="37.5" cy="16.2" r=".9" fill="#4a1a1c"/>
      <g class="dshc-legs dshc-legs-a" fill="none" stroke="#6a2334" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M18 22.5 15 27 10 29.5"/>
        <path d="M26 23 28 27.8 33 30"/>
        <path d="M34 22Q33.8 25.5 36.5 27.7L39 29"/>
      </g>
      <g fill="#e0a45c">
        <circle cx="6.5" cy="29" r=".9"/><circle cx="10" cy="29.5" r=".9"/>
        <circle cx="20" cy="30" r=".9"/><circle cx="33" cy="30" r=".9"/>
        <circle cx="40" cy="29.5" r=".9"/><circle cx="39" cy="29" r=".8"/>
      </g>
    </svg>`

  function PointerArt() {
    return h(
      'svg',
      { viewBox: '0 0 16 20', 'aria-hidden': 'true', focusable: 'false' },
      h('path', {
        d: 'M0 0 0 17.1 4.8 12.8 8.4 19.9 11.5 18.4 8.1 11.4 14.4 10.8Z',
        fill: 'currentColor',
      }),
    )
  }

  function SteamArt() {
    return h(
      'svg',
      { viewBox: '0 0 12 20', 'aria-hidden': 'true', focusable: 'false' },
      h('path', {
        d: 'M6 18.5C10.5 15 1.5 11.5 6 7 8 5 6 2.5 4.5 1.5',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: '1.8',
        strokeLinecap: 'round',
      }),
    )
  }

  function SwarmEffect({ burst }) {
    return h(
      Fragment,
      null,
      burst.glyphs.map((glyph, index) => {
        const angle = ((-154 + index * 51 + (index % 2 ? 17 : 0)) * Math.PI) / 180
        const distance = burst.unit * (2.6 + ((index * 3) % 4) * 0.32)
        const dx = Math.cos(angle) * distance
        const dy = Math.sin(angle) * distance
        const turn = ((index % 3) - 1) * 12 + (index % 2 ? 16 : -16)
        const delay = index * 14
        const color = 'var(--dshc-swarm-' + (index % 7) + ')'

        return h(
          Fragment,
          { key: glyph.x + ':' + index },
          h(
            'span',
            {
              className: 'dshc-pointer',
              style: {
                left: glyph.x + 'px',
                top: glyph.y + 'px',
                color,
                '--dshc-dx': dx.toFixed(2) + 'px',
                '--dshc-dy': dy.toFixed(2) + 'px',
                '--dshc-turn': turn + 'deg',
                '--dshc-delay': delay + 'ms',
              },
            },
            h(PointerArt),
          ),
          h('span', {
            className: 'dshc-click-ring',
            style: {
              left: glyph.x + 'px',
              top: glyph.y + 'px',
              color,
              '--dshc-delay': delay + 'ms',
            },
          }),
        )
      }),
    )
  }

  function ZergEffect({ burst }) {
    const glyphs = burst.glyphs
    const spaceAt = burst.token.search(/\s/)
    const r = spaceAt - 1
    const order = [r, 0, glyphs.length - 1, r + 1]
    const params = [
      { edge: -1, run: 1.45, lag: 0 },
      { edge: 1, run: 1.45, lag: 0.21 },
      { edge: 1, run: 0.8, lag: 0.06 },
      { edge: -1, run: 0.55, lag: 0.14 },
    ]

    return h(
      Fragment,
      null,
      order.map((glyphIndex, index) => {
        const glyph = glyphs[glyphIndex]
        if (!glyph) return null
        const param = params[index]
        const style = {
          left: glyph.x + 'px',
          top: glyph.y + 'px',
          '--dshc-edge': String(param.edge),
          '--dshc-run': param.run + 'em',
          '--dshc-lag': String(param.lag),
          '--dshc-flip': index % 2 === 0 ? '1' : '-1',
        }
        return h(
          'span',
          { key: index, className: 'dshc-ling', style },
          h(
            'span',
            { className: 'dshc-ling-run' },
            h('span', {
              className: 'dshc-bug-art',
              dangerouslySetInnerHTML: { __html: BUG_SVG },
            }),
          ),
        )
      }),
    )
  }

  function linesOf(burst) {
    return Array.isArray(burst.lines) && burst.lines.length > 0
      ? burst.lines
      : [{ left: burst.left, top: burst.top, width: burst.width, height: burst.height }]
  }

  function MegacookEffect({ burst }) {
    const unit = burst.unit
    const steamGlyph = burst.glyphs[Math.max(0, Math.min(burst.glyphs.length - 1, 6))] ||
      burst.glyphs[burst.glyphs.length - 1] || {
        x: burst.left + burst.width,
        y: burst.top + burst.height / 2,
        top: burst.top,
        height: burst.height,
      }

    const sparks = []
    if (burst.glyphs.length > 0) {
      for (let index = 0; index < 14; index += 1) {
        const glyph = burst.glyphs[(index * 5 + 2) % burst.glyphs.length]
        const x = glyph.left + glyph.width * (0.18 + ((index * 37) % 62) / 100)
        const y = glyph.top + glyph.height * (0.16 + ((index * 13) % 46) / 100)
        const size = 2 + ((index * 7) % 5) * 0.48
        sparks.push({
          index,
          x,
          y,
          size,
          delay: 10 + ((index * 11) % 8) * 10,
          driftX: (((index * 17) % 21) - 10) * 0.14 * unit,
          driftY: -unit * (0.7 + ((index * 5) % 6) * 0.19),
          spin: (index % 2 ? 1 : -1) * (50 + ((index * 9) % 70)),
          color: 'var(--dshc-ember-' + (index % 4) + ')',
          round: index % 4 !== 0,
        })
      }
    }

    const wisps = [
      { tilt: -8, drift: -4 },
      { tilt: 2, drift: 1 },
      { tilt: 9, drift: 5 },
    ]
    const glowLines = linesOf(burst)

    return h(
      Fragment,
      null,
      glowLines.map((line, index) =>
        h('span', {
          key: 'glow-' + index,
          className: 'dshc-megacook-glow',
          style: {
            left: line.left - unit * 0.45 + 'px',
            top: line.top - unit * 0.24 + 'px',
            width: line.width + unit * 0.9 + 'px',
            height: line.height + unit * 0.5 + 'px',
          },
        }),
      ),
      h(
        'span',
        {
          className: 'dshc-steam',
          style: {
            left: steamGlyph.x + 'px',
            top: steamGlyph.top - steamGlyph.height * 0.18 + 'px',
          },
        },
        wisps.map((wisp, index) =>
          h(
            'span',
            {
              key: index,
              className: 'dshc-steam-wisp',
              style: {
                '--dshc-i': String(index),
                '--dshc-tilt': wisp.tilt + 'deg',
                '--dshc-drift': wisp.drift + 'px',
              },
            },
            h(SteamArt),
          ),
        ),
      ),
      sparks.map((spark) =>
        h('span', {
          key: spark.index,
          className: 'dshc-spark',
          style: {
            left: spark.x + 'px',
            top: spark.y + 'px',
            width: spark.size + 'px',
            height: spark.size + 'px',
            color: spark.color,
            borderRadius: spark.round ? '50%' : '1px',
            '--dshc-delay': spark.delay + 'ms',
            '--dshc-drift-x': spark.driftX.toFixed(2) + 'px',
            '--dshc-drift-y': spark.driftY.toFixed(2) + 'px',
            '--dshc-spin': spark.spin + 'deg',
          },
        }),
      ),
    )
  }

  function TokensEffect({ burst }) {
    const unit = burst.unit
    const coins = []
    if (burst.glyphs.length > 0) {
      for (let index = 0; index < 16; index += 1) {
        const glyph = burst.glyphs[(index * 5 + 1) % burst.glyphs.length]
        coins.push({
          index,
          x: glyph.left + glyph.width * (0.12 + ((index * 37) % 76) / 100),
          y: glyph.top + glyph.height * (0.55 + ((index * 17) % 35) / 100),
          size: unit * (0.8 + ((index * 3) % 4) * 0.12),
          rise: -unit * (1.8 + ((index * 7) % 5) * 0.42),
          drift: (((index * 13) % 17) - 8) * unit * 0.055,
          delay: (index % 6) * 20,
          spin: (index % 2 ? 1 : -1) * (120 + ((index * 11) % 160)),
        })
      }
    }

    return h(
      Fragment,
      null,
      linesOf(burst).map((line, index) =>
        h('span', {
          key: 'token-glow-' + index,
          className: 'dshc-tokens-glow',
          style: {
            left: line.left - unit * 0.38 + 'px',
            top: line.top - unit * 0.2 + 'px',
            width: line.width + unit * 0.76 + 'px',
            height: line.height + unit * 0.45 + 'px',
          },
        }),
      ),
      coins.map((coin) =>
        h(
          'span',
          {
            key: coin.index,
            className: 'dshc-coin-wrap',
            style: {
              left: coin.x + 'px',
              top: coin.y + 'px',
              width: coin.size + 'px',
              height: coin.size + 'px',
              '--dshc-dx': coin.drift.toFixed(2) + 'px',
              '--dshc-rise': coin.rise.toFixed(2) + 'px',
              '--dshc-delay': coin.delay + 'ms',
              '--dshc-spin': coin.spin + 'deg',
            },
          },
          h('span', { className: 'dshc-coin' }, 'T'),
        ),
      ),
    )
  }

  function HallucinateEffect({ burst }) {
    const unit = burst.unit
    const ghosts = []
    if (burst.glyphs.length > 0) {
      for (let index = 0; index < 10; index += 1) {
        const anchor = burst.glyphs[(index * 3 + 1) % burst.glyphs.length]
        const candidate = burst.token[(index * 5 + 2) % burst.token.length]
        ghosts.push({
          index,
          char: /\s/.test(candidate) ? '?' : candidate,
          x: anchor.left + anchor.width * (0.12 + ((index * 29) % 76) / 100),
          y: anchor.top + anchor.height * (0.15 + ((index * 17) % 70) / 100),
          dx: (((index * 13) % 19) - 9) * unit * 0.14,
          dy: -unit * (0.85 + ((index * 7) % 4) * 0.28),
          tilt: (index % 2 ? 1 : -1) * (8 + ((index * 3) % 14)),
          delay: (index % 5) * 24,
        })
      }
    }

    return h(
      Fragment,
      null,
      linesOf(burst).map((line, index) =>
        h('span', {
          key: 'hallu-glow-' + index,
          className: 'dshc-hallucinate-glow',
          style: {
            left: line.left - unit * 0.55 + 'px',
            top: line.top - unit * 0.32 + 'px',
            width: line.width + unit * 1.1 + 'px',
            height: line.height + unit * 0.64 + 'px',
          },
        }),
      ),
      ghosts.map((ghost) =>
        h(
          'span',
          {
            key: ghost.index,
            className: 'dshc-ghost',
            style: {
              left: ghost.x + 'px',
              top: ghost.y + 'px',
              color: 'var(--dshc-ghost-' + (ghost.index % 5) + ')',
              '--dshc-dx': ghost.dx.toFixed(2) + 'px',
              '--dshc-dy': ghost.dy.toFixed(2) + 'px',
              '--dshc-tilt': ghost.tilt + 'deg',
              '--dshc-delay': ghost.delay + 'ms',
            },
          },
          ghost.char,
        ),
      ),
    )
  }

  const ROCKET_SVG = `
    <svg viewBox="0 0 40 56" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g class="dshc-rocket-flame">
        <path d="M20 40C14 46 16 51 20 56 24 51 26 46 20 40Z" fill="#ff7a1a"/>
        <path d="M20 43C17.5 46 18 49.5 20 52 22 49.5 22.5 46 20 43Z" fill="#ffe27a"/>
      </g>
      <path d="M12.5 29C5 31 5 38.5 8.5 45L14 40Z" fill="#ff6b4a" stroke="#5b2b2f" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M27.5 29C35 31 35 38.5 31.5 45L26 40Z" fill="#ff6b4a" stroke="#5b2b2f" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M20 3C29 10 30.5 23 26 39L14 39C9.5 23 11 10 20 3Z" fill="#fff4df" stroke="#5b2b2f" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M20 3C23 6 25 9 26 12L14 12C15 9 17 6 20 3Z" fill="#ff6b4a" stroke="#5b2b2f" stroke-width="1.3" stroke-linejoin="round"/>
      <circle cx="20" cy="20" r="4.4" fill="#66d4ed" stroke="#5b2b2f" stroke-width="1.3"/>
      <path d="M15.7 35.5H24.3L25.3 39H14.7Z" fill="#d8c39f" stroke="#5b2b2f" stroke-width="1"/>
      <path d="M18 33.5C18 33.5 20 35 22 33.5" fill="none" stroke="#5b2b2f" stroke-width="1" stroke-linecap="round"/>
    </svg>`

  function ShipEffect({ burst }) {
    const unit = burst.unit
    const lastGlyph = burst.glyphs[burst.glyphs.length - 1] || {
      left: burst.left + burst.width - unit,
      top: burst.top,
      width: unit,
      height: burst.height,
    }
    const rocketX = lastGlyph.left + lastGlyph.width * 0.55
    const baseY = lastGlyph.top + lastGlyph.height * 0.25
    const puffs = [
      { dx: -0.55, dy: 0.3, delay: 70, size: 0.8 },
      { dx: 0.35, dy: 0.32, delay: 95, size: 0.95 },
      { dx: -0.2, dy: 0.55, delay: 120, size: 1.1 },
      { dx: 0.62, dy: 0.6, delay: 140, size: 0.75 },
      { dx: -0.85, dy: 0.28, delay: 105, size: 0.7 },
    ]

    return h(
      Fragment,
      null,
      puffs.map((puff, index) =>
        h('span', {
          key: 'puff-' + index,
          className: 'dshc-puff',
          style: {
            left: rocketX + 'px',
            top: baseY + 'px',
            width: unit * puff.size + 'px',
            height: unit * puff.size + 'px',
            '--dshc-dx': (unit * puff.dx).toFixed(2) + 'px',
            '--dshc-dy': (unit * puff.dy).toFixed(2) + 'px',
            '--dshc-delay': puff.delay + 'ms',
          },
        }),
      ),
      h(
        'span',
        { className: 'dshc-rocket', style: { left: rocketX + 'px', top: baseY + 'px' } },
        h('span', { className: 'dshc-rocket-art', dangerouslySetInnerHTML: { __html: ROCKET_SVG } }),
      ),
    )
  }

  function WindowEffect({ burst }) {
    const unit = burst.unit
    const line = linesOf(burst)[0]
    const width = unit * 11
    const height = unit * 5.6
    const gap = unit * 0.45
    let top = burst.top - height - gap
    if (top < 8) top = burst.top + burst.height + gap
    top = Math.max(8, Math.min(top, window.innerHeight - height - 8))
    const left = Math.max(8, Math.min(line.left + line.width / 2 - width / 2, window.innerWidth - width - 8))

    return h(
      'span',
      {
        className: 'dshc-mini-window',
        style: { left: left + 'px', top: top + 'px', width: width + 'px', height: height + 'px' },
      },
      h(
        'span',
        { className: 'dshc-mini-titlebar' },
        h('span', { className: 'dshc-mini-dot dshc-mini-dot-a' }),
        h('span', { className: 'dshc-mini-dot dshc-mini-dot-b' }),
        h('span', { className: 'dshc-mini-dot dshc-mini-dot-c' }),
        h('span', { className: 'dshc-mini-alert' }, '!'),
      ),
      h(
        'span',
        { className: 'dshc-mini-body' },
        h('span', { className: 'dshc-mini-line dshc-mini-line-a' }),
        h('span', { className: 'dshc-mini-line dshc-mini-line-b' }),
        h('span', { className: 'dshc-mini-progress' }, h('span', { className: 'dshc-mini-progress-fill' })),
      ),
    )
  }

  const BULB_SVG = `
    <svg viewBox="0 0 52 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g class="dshc-bulb-rays" fill="none" stroke="#f4ad1c" stroke-width="2.6" stroke-linecap="round">
        <path d="M26 1v6"/>
        <path d="M10 7l4 4"/>
        <path d="M42 7l-4 4"/>
        <path d="M3 26h6"/>
        <path d="M49 26h-6"/>
        <path d="M9 44l4-4"/>
        <path d="M43 44l-4-4"/>
      </g>
      <path d="M26 9C17 9 10 16 10 26 10 32 14 37 19 41V45H33V41C38 37 42 32 42 26 42 16 35 9 26 9Z" fill="#ffe27a" stroke="#6b4b12" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M20 26C22 23 24 23 26 26 27 29 30 30 32 27" fill="none" stroke="#d97706" stroke-width="1.8" stroke-linecap="round"/>
      <rect x="19" y="45" width="14" height="4" rx="1.5" fill="#b8a47c" stroke="#6b4b12" stroke-width="1.2"/>
      <rect x="20" y="50" width="12" height="4" rx="1.5" fill="#b8a47c" stroke="#6b4b12" stroke-width="1.2"/>
      <rect x="22" y="55" width="8" height="4" rx="1.5" fill="#b8a47c" stroke="#6b4b12" stroke-width="1.2"/>
      <path d="M20 17C22 13 25 12 29 12" fill="none" stroke="#fff7c2" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`

  function EurekaEffect({ burst }) {
    const unit = burst.unit
    const glyphs = burst.glyphs
    const anchor = glyphs[Math.floor(glyphs.length / 2)] || {
      x: burst.left + burst.width / 2,
      top: burst.top,
      width: 0,
      height: burst.height,
    }

    return h(
      Fragment,
      null,
      linesOf(burst).map((line, index) =>
        h('span', {
          key: 'eureka-glow-' + index,
          className: 'dshc-eureka-glow',
          style: {
            left: line.left - unit * 0.5 + 'px',
            top: line.top - unit * 0.35 + 'px',
            width: line.width + unit * 1 + 'px',
            height: line.height + unit * 0.7 + 'px',
          },
        }),
      ),
      h(
        'span',
        { className: 'dshc-bulb', style: { left: anchor.x + 'px', top: anchor.top - unit * 0.1 + 'px' } },
        h('span', { className: 'dshc-bulb-art', dangerouslySetInnerHTML: { __html: BULB_SVG } }),
      ),
    )
  }

  const WHALE_SVG = `
    <svg viewBox="0 0 96 58" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g class="dshc-whale-spout" fill="none" stroke="#67d5f5" stroke-width="2.2" stroke-linecap="round">
        <path d="M38 18C36 11 34 8 31 4"/>
        <path d="M38 18C39 11 42 8 45 4"/>
        <circle cx="33" cy="5" r="1.5" fill="#67d5f5" stroke="none"/>
        <circle cx="44" cy="4" r="1.5" fill="#67d5f5" stroke="none"/>
      </g>
      <path d="M15 32C11 28 8 22 8 15 14 17 20 22 25 27Z" fill="#4a8ee8" stroke="#1c3e77" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M15 32C11 36 9 41 9 47 15 44 21 39 25 35Z" fill="#4a8ee8" stroke="#1c3e77" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M17 32C24 20 42 14 59 17 76 20 85 28 91 37 82 41 73 44 61 46 43 49 27 43 17 37Z" fill="#4a8ee8" stroke="#1c3e77" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M25 37C38 44 57 46 80 39 72 44 63 47 54 48 41 49 31 44 25 37Z" fill="#c7e8ff"/>
      <circle cx="76" cy="31" r="2" fill="#172546"/>
      <circle cx="76.8" cy="30.2" r=".7" fill="#ffffff"/>
      <circle cx="65" cy="35" r="2.8" fill="#ffb3cf" opacity=".68"/>
      <path d="M78 37C81 39 85 39 88 36" fill="none" stroke="#1c3e77" stroke-width="1.4" stroke-linecap="round"/>
      <g class="dshc-whale-bubbles" fill="none" stroke="#67d5f5" stroke-width="1.2" opacity=".85">
        <circle cx="14" cy="11" r="2.3"/>
        <circle cx="8" cy="5" r="1.5"/>
        <circle cx="19" cy="4" r="1.2"/>
      </g>
    </svg>`

  function WhaleEffect({ burst }) {
    const unit = burst.unit
    const lines = linesOf(burst)
    const line = lines[0]
    return h(
      Fragment,
      null,
      lines.map((one, index) =>
        h('span', {
          key: 'whale-glow-' + index,
          className: 'dshc-whale-glow',
          style: {
            left: one.left - unit * 0.5 + 'px',
            top: one.top - unit * 0.35 + 'px',
            width: one.width + unit * 1 + 'px',
            height: one.height + unit * 0.7 + 'px',
          },
        }),
      ),
      h(
        'span',
        {
          className: 'dshc-whale',
          style: {
            left: line.left - unit * 4.4 + 'px',
            top: burst.top - unit * 1.55 + 'px',
          },
        },
        h('span', { className: 'dshc-whale-art', dangerouslySetInnerHTML: { __html: WHALE_SVG } }),
      ),
    )
  }

  function DejaEffect({ burst }) {
    const unit = burst.unit
    const lines = linesOf(burst)
    const echoes = []

    lines.forEach((line, lineIndex) => {
      for (let index = 0; index < 3; index += 1) {
        echoes.push(
          h('span', {
            key: 'echo-' + lineIndex + '-' + index,
            className: 'dshc-deja-echo',
            style: {
              left: line.left - unit * (0.28 + index * 0.14) + 'px',
              top: line.top - unit * (0.18 + index * 0.1) + 'px',
              width: line.width + unit * (0.56 + index * 0.28) + 'px',
              height: line.height + unit * (0.36 + index * 0.2) + 'px',
              '--dshc-delay': index * 70 + 'ms',
              '--dshc-tilt': (index - 1) * 0.6 + 'deg',
            },
          }),
        )
      }
    })

    return h(
      Fragment,
      null,
      lines.map((line, index) =>
        h('span', {
          key: 'deja-glow-' + index,
          className: 'dshc-deja-glow',
          style: {
            left: line.left - unit * 0.45 + 'px',
            top: line.top - unit * 0.25 + 'px',
            width: line.width + unit * 0.9 + 'px',
            height: line.height + unit * 0.5 + 'px',
          },
        }),
      ),
      echoes,
    )
  }

  function PersonalEffect({ burst }) {
    const unit = burst.unit
    const lines = linesOf(burst)
    const line = lines.at(-1)
    const width = (Array.from(burst.stamp || '').length + 2) * unit
    const beside = line.right + width + 12 < window.innerWidth
    const anchor = beside
      ? { x: line.right + width / 2 + 8, top: line.top + 1.9 * unit }
      : {
          x: Math.max(width / 2, Math.min(window.innerWidth - width / 2, line.left + line.width / 2)),
          top: line.top,
        }
    return h(
      Fragment,
      null,
      lines.map((line, index) =>
        h('span', {
          key: 'personal-glow-' + index,
          className: 'dshc-personal-glow',
          style: {
            left: line.left - unit * 0.55 + 'px',
            top: line.top - unit * 0.35 + 'px',
            width: line.width + unit * 1.1 + 'px',
            height: line.height + unit * 0.7 + 'px',
          },
        }),
      ),
      h(
        'span',
        {
          className: 'dshc-personal-badge',
          'data-tone': burst.tone || 'classic',
          style: { left: anchor.x + 'px', top: anchor.top - unit * 0.25 + 'px' },
        },
        burst.stamp || '我的彩蛋',
      ),
    )
  }

  function BurstView({ burst }) {
    let content
    if (burst.kind === 'prompt') content = h(PromptArt, { burst })
    else if (Object.values(CHINESE).includes(burst.kind)) content = h(DeskArt, { burst })
    else if (burst.kind === 'swarm') content = h(SwarmEffect, { burst })
    else if (burst.kind === 'zerg') content = h(ZergEffect, { burst })
    else if (burst.kind === 'tokens') content = h(TokensEffect, { burst })
    else if (burst.kind === 'hallucinate') content = h(HallucinateEffect, { burst })
    else if (burst.kind === 'ship') content = h(ShipEffect, { burst })
    else if (burst.kind === 'window') content = h(WindowEffect, { burst })
    else if (burst.kind === 'eureka') content = h(EurekaEffect, { burst })
    else if (burst.kind === 'whale') content = h(WhaleEffect, { burst })
    else if (burst.kind === 'deja') content = h(DejaEffect, { burst })
    else if (burst.kind === 'personal') content = h(PersonalEffect, { burst })
    else content = h(MegacookEffect, { burst })

    return h(
      'div',
      {
        className: 'dshc-burst dshc-burst-' + burst.kind,
        style: { fontSize: burst.unit + 'px', '--dshc-duration': (burst.duration || DURATION_MS) + 'ms' },
      },
      content,
      burst.stamp && burst.kind !== 'personal' ? h(PersonalEffect, { burst }) : null,
    )
  }
  return BurstView
}
export { DURATION_MS }
