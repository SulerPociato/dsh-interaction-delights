window.__ModuleLoader__.load({
  id: 'dsh-interaction-delights',
  factory(require) {
    const React = require('react')
    const { Fragment, useEffect, useRef, useState } = React
    const h = React.createElement

    const TRIGGER_RE = /(?:^|[^\p{L}\p{M}\p{N}\p{Cf}_])(megacook|(?:swarm|zerg)[ \u00A0]it|tokens|hallucinate|ship[ \u00A0]it|context[ \u00A0]window|eureka|whale|d[\u00E9e]j[\u00E0a][ \u00A0]vu)$/iu
    const DURATION_MS = 700
    const HIGHLIGHT_NAMES = ['dshc-megacook', 'dshc-tokens', 'dshc-hallucinate', 'dshc-window', 'dshc-whale', 'dshc-deja']
    const HIGHLIGHT_BY_KIND = {
      megacook: 'dshc-megacook',
      tokens: 'dshc-tokens',
      hallucinate: 'dshc-hallucinate',
      window: 'dshc-window',
      whale: 'dshc-whale',
      deja: 'dshc-deja',
    }

    const DELIGHT_LABELS = {
      en: {
        swarm: 'Swarm it: cursor pointers gather around the draft.',
        zerg: 'Zerg it: a squad of little bugs skitters across the word.',
        megacook: 'Megacook: the word sizzles and steams.',
        tokens: 'Tokens: golden tokens spill out around the word.',
        hallucinate: 'Hallucinate: the word glitches with phantom letters and question marks.',
        ship: 'Ship it: a little rocket launches from the word.',
        window: 'Context window: a tiny window opens and its meter fills up.',
        eureka: 'Eureka: a light bulb pops on above the word.',
        whale: 'Whale: a little whale swims past with bubbles and a spout.',
        deja: 'Deja vu: the word leaves echoing outlines behind it.',
        personal: 'Personal delight: your own trigger lit up.',
      },
      zh: {
        swarm: 'swarm it：一群鼠标指针聚到了草稿上。',
        zerg: 'zerg it：一队小虫沿着触发词爬过。',
        megacook: 'megacook：草稿里的文字炙热、冒烟了。',
        tokens: 'tokens：金币般的 token 从字上蹦出来。',
        hallucinate: 'hallucinate：文字闪过幽灵字母和问号。',
        ship: 'ship it：一枚小火箭从字上发射升空。',
        window: 'context window：字上打开了一扇小窗口，容量条慢慢撑满。',
        eureka: 'eureka：字上亮起一只小灯泡。',
        whale: 'whale：一头小鲸鱼吐着泡泡游过。',
        deja: 'deja vu：字的周围荡起似曾相识的回声轮廓。',
        personal: '我的彩蛋：你的专属触发词亮了。',
      },
    }

    const CHIP_SELECTOR = '[data-composer-chip], [data-composer-command], [data-composer-quote]'
    const ATOMIC = '\uFFFC'

    /**
     * Build DSH's detect-text projection from the mounted Lexical DOM: a
     * newline separates top-level blocks, line breaks become newlines, and
     * chips are one atomic U+FFFC instead of their visible label text. Each
     * character keeps a link back to its real text node for Range geometry.
     */
    function projectComposer(root) {
      let text = ''
      const segments = []

      function addText(node) {
        const value = node.nodeValue || ''
        if (!value) return
        const start = text.length
        text += value
        segments.push({ kind: 'text', start, end: text.length, node })
      }

      function addAtom(node) {
        const start = text.length
        text += ATOMIC
        segments.push({ kind: 'atom', start, end: text.length, node })
      }

      function addBreak(node) {
        const start = text.length
        text += '\n'
        segments.push({ kind: 'break', start, end: text.length, node })
      }

      function walk(element) {
        for (const child of element.childNodes) {
          if (child.nodeType === 3) addText(child)
          if (child.nodeType !== 1) continue
          if (child.matches(CHIP_SELECTOR)) {
            addAtom(child)
          } else if (child.tagName === 'BR') {
            addBreak(child)
          } else {
            walk(child)
          }
        }
      }

      let hadBlock = false
      for (const child of root.childNodes) {
        if (child.nodeType === 3) {
          addText(child)
          continue
        }
        if (child.nodeType !== 1) continue
        if (hadBlock) addBreak(null)
        walk(child)
        hadBlock = true
      }

      return { text, segments, document: root.ownerDocument, root }
    }

    function rangeForProjection(projection, start, end) {
      let startPoint = null
      let endPoint = null

      for (const segment of projection.segments) {
        if (segment.kind !== 'text') continue
        if (!startPoint && start >= segment.start && start < segment.end) {
          startPoint = { node: segment.node, offset: start - segment.start }
        }
        if (end > segment.start && end <= segment.end) {
          endPoint = { node: segment.node, offset: end - segment.start }
        }
      }

      if (!startPoint || !endPoint) return null
      const range = projection.document.createRange()
      range.setStart(startPoint.node, startPoint.offset)
      range.setEnd(endPoint.node, endPoint.offset)
      return range
    }

    function personalTriggerAtEnd(text, trigger) {
      const raw = String(trigger || '').replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim()
      if (!raw || !isValidCustomTrigger(raw) || text.length < raw.length) return null
      const start = text.length - raw.length
      const tail = text.slice(start).replace(/\u00A0/g, ' ').toLowerCase()
      if (tail !== raw.toLowerCase()) return null
      if (start > 0 && /[\p{L}\p{M}\p{N}\p{Cf}_]/u.test(text[start - 1])) return null
      return { token: text.slice(start), kind: 'personal', start }
    }

    function triggerAtEnd(text, customTrigger) {
      const match = TRIGGER_RE.exec(text)
      if (!match) return personalTriggerAtEnd(text, customTrigger)
      const token = match[1]
      const normalized = token.toLowerCase().replace(/\u00A0/g, ' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      const kinds = {
        megacook: 'megacook',
        'swarm it': 'swarm',
        'zerg it': 'zerg',
        tokens: 'tokens',
        hallucinate: 'hallucinate',
        'ship it': 'ship',
        'context window': 'window',
        eureka: 'eureka',
        whale: 'whale',
        'deja vu': 'deja',
      }
      const kind = kinds[normalized]
      if (!kind) return personalTriggerAtEnd(text, customTrigger)
      return {
        token,
        kind,
        start: text.length - token.length,
      }
    }

    function measureTrigger(projection, start, token) {
      const range = rangeForProjection(projection, start, start + token.length)
      if (!range) return null
      const rect = range.getBoundingClientRect()
      if (!rect.width && !rect.height) return null

      const view = projection.document.defaultView
      const unit = parseFloat(view.getComputedStyle(projection.root).fontSize) || 16
      const glyphs = []

      for (let offset = 0; offset < token.length; offset += 1) {
        if (/\s/.test(token[offset])) continue
        const charRange = rangeForProjection(projection, start + offset, start + offset + 1)
        const box = charRange ? charRange.getBoundingClientRect() : null
        if (box && (box.width || box.height)) {
          glyphs.push({
            ch: token[offset],
            x: box.left + box.width / 2,
            y: box.top + box.height / 2,
            left: box.left,
            top: box.top,
            width: box.width,
            height: box.height,
          })
        }
      }

      const lines = []
      for (const box of range.getClientRects()) {
        if (!box.width && !box.height) continue
        const middle = (box.top + box.bottom) / 2
        const sameLine = lines.find((line) => Math.abs((line.top + line.bottom) / 2 - middle) < Math.max(4, box.height * 0.4))
        if (sameLine) {
          sameLine.left = Math.min(sameLine.left, box.left)
          sameLine.top = Math.min(sameLine.top, box.top)
          sameLine.right = Math.max(sameLine.right, box.right)
          sameLine.bottom = Math.max(sameLine.bottom, box.bottom)
          sameLine.width = sameLine.right - sameLine.left
          sameLine.height = sameLine.bottom - sameLine.top
        } else {
          lines.push({ left: box.left, top: box.top, right: box.right, bottom: box.bottom, width: box.width, height: box.height })
        }
      }

      return {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        lines: lines.length > 0 ? lines : [{ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height }],
        unit,
        glyphs,
      }
    }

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
          const turn = (index % 3 - 1) * 12 + (index % 2 ? 16 : -16)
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
          h('span', {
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
          }, ghost.char),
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
          h(
            'span',
            { className: 'dshc-mini-progress' },
            h('span', { className: 'dshc-mini-progress-fill' }),
          ),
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
      const anchor = (burst.glyphs && burst.glyphs[Math.floor(burst.glyphs.length / 2)]) || {
        x: burst.left + burst.width / 2,
        top: burst.top,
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
      if (burst.kind === 'swarm') content = h(SwarmEffect, { burst })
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
          style: { fontSize: burst.unit + 'px', '--dshc-duration': DURATION_MS + 'ms' },
        },
        content,
      )
    }

    const CSS_TEXT = `
.dshc-layer {
  --dshc-swarm-0: #2563eb; --dshc-swarm-1: #c2410c; --dshc-swarm-2: #7c3aed; --dshc-swarm-3: #975a16; --dshc-swarm-4: #0f766e; --dshc-swarm-5: #be185d; --dshc-swarm-6: #4338ca;
  --dshc-ember-0: #a8200c; --dshc-ember-1: #c2410c; --dshc-ember-2: #b45309; --dshc-ember-3: #9a3412;
  --dshc-ghost-0: #0e7490; --dshc-ghost-1: #be185d; --dshc-ghost-2: #6d28d9; --dshc-ghost-3: #047857; --dshc-ghost-4: #a16207;
  --dshc-steam: #c2410c;
  --dshc-glow: radial-gradient(ellipse at center, rgba(255,146,46,.32) 0%, rgba(255,104,28,.14) 42%, rgba(255,104,28,0) 72%);
  --dshc-token-glow: radial-gradient(ellipse at center, rgba(255,205,75,.38) 0%, rgba(255,190,45,.15) 43%, rgba(255,190,45,0) 72%);
  --dshc-hallu-glow: radial-gradient(ellipse at center, rgba(139,92,246,.26) 0%, rgba(34,211,238,.12) 45%, rgba(34,211,238,0) 73%);
  --dshc-eureka-glow: radial-gradient(ellipse at center, rgba(255,222,90,.4) 0%, rgba(255,205,50,.14) 44%, rgba(255,205,50,0) 72%);
  --dshc-whale-glow: radial-gradient(ellipse at center, rgba(56,189,248,.26) 0%, rgba(56,189,248,.1) 44%, rgba(56,189,248,0) 72%);
  --dshc-deja-glow: radial-gradient(ellipse at center, rgba(244,114,182,.25) 0%, rgba(244,114,182,.1) 42%, rgba(244,114,182,0) 72%);
  --dshc-deja-ink: #be185d;
  --dshc-smoke: rgba(82, 94, 116, .38);
  position: fixed; inset: 0; z-index: 2147483000; overflow: hidden; pointer-events: none; user-select: none; -webkit-user-select: none;
}
body[data-ds-dark-theme] .dshc-layer {
  --dshc-swarm-0: #8fa8ff; --dshc-swarm-1: #ff8765; --dshc-swarm-2: #c39bff; --dshc-swarm-3: #f0b54b; --dshc-swarm-4: #63d9cf; --dshc-swarm-5: #ff8cb4; --dshc-swarm-6: #a6b4ff;
  --dshc-ember-0: #ffd166; --dshc-ember-1: #ff9f43; --dshc-ember-2: #ffb703; --dshc-ember-3: #ff7a45;
  --dshc-ghost-0: #67e8f9; --dshc-ghost-1: #f9a8d4; --dshc-ghost-2: #c4b5fd; --dshc-ghost-3: #6ee7b7; --dshc-ghost-4: #fde047;
  --dshc-steam: #ffb066;
  --dshc-glow: radial-gradient(ellipse at center, rgba(255,146,46,.42) 0%, rgba(255,104,28,.2) 42%, rgba(255,104,28,0) 72%);
  --dshc-token-glow: radial-gradient(ellipse at center, rgba(255,213,102,.4) 0%, rgba(255,190,45,.18) 43%, rgba(255,190,45,0) 72%);
  --dshc-hallu-glow: radial-gradient(ellipse at center, rgba(167,139,250,.34) 0%, rgba(34,211,238,.16) 45%, rgba(34,211,238,0) 73%);
  --dshc-eureka-glow: radial-gradient(ellipse at center, rgba(255,222,90,.42) 0%, rgba(255,205,50,.16) 44%, rgba(255,205,50,0) 72%);
  --dshc-whale-glow: radial-gradient(ellipse at center, rgba(56,189,248,.34) 0%, rgba(56,189,248,.14) 44%, rgba(56,189,248,0) 72%);
  --dshc-deja-glow: radial-gradient(ellipse at center, rgba(244,114,182,.34) 0%, rgba(244,114,182,.14) 42%, rgba(244,114,182,0) 72%);
  --dshc-deja-ink: #f9a8d4;
  --dshc-smoke: rgba(199, 210, 254, .32);
}
.dshc-burst { position: absolute; inset: 0; pointer-events: none; --dshc-duration: 700ms; }
.dshc-burst * { pointer-events: none; }
.dshc-live { position: fixed; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; pointer-events: none; }

/* swarm it — a flock of cursors */
.dshc-pointer { position: absolute; display: block; width: .96em; height: 1.2em; opacity: 1; transform-origin: 2px 2px; animation: dshc-swarm-fly calc(var(--dshc-duration) - var(--dshc-delay)) cubic-bezier(.22,.68,.3,1) var(--dshc-delay) both; }
.dshc-pointer > svg { display: block; width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 .06em .1em rgba(0,0,0,.22)); }
.dshc-pointer > svg path { stroke: var(--dsw-alias-bg-layer-1); stroke-width: 1.35px; stroke-linejoin: round; paint-order: stroke fill; }
.dshc-click-ring { position: absolute; display: block; width: 1.05em; height: 1.05em; border: 2px solid currentColor; border-radius: 50%; opacity: 0; box-shadow: 0 0 .3em currentColor; animation: dshc-swarm-ring 280ms cubic-bezier(.2,.7,.3,1) both; animation-delay: calc(320ms + var(--dshc-delay)); }
@keyframes dshc-swarm-fly {
  0% { opacity: 0; transform: translate(var(--dshc-dx), var(--dshc-dy)) rotate(var(--dshc-turn)) scale(.55); }
  9% { opacity: 1; }
  44% { transform: translate(calc(var(--dshc-dx) * .12), calc(var(--dshc-dy) * .12)) rotate(calc(var(--dshc-turn) * .15)) scale(.98); }
  52% { transform: translate(0, 0) rotate(0deg) scale(1); }
  57% { transform: translate(0, 0) rotate(0deg) scale(.8); }
  63% { transform: translate(0, 0) rotate(0deg) scale(1); }
  71% { opacity: 1; transform: translate(0, 0) rotate(0deg) scale(1); }
  100% { opacity: 0; transform: translate(calc(var(--dshc-dx) * .6), calc(var(--dshc-dy) * .6)) rotate(calc(var(--dshc-turn) * .6)) scale(.84); }
}
@keyframes dshc-swarm-ring {
  0% { opacity: 0; transform: translate(-50%, -50%) scale(.25); }
  25% { opacity: .8; }
  100% { opacity: 0; transform: translate(-50%, -50%) scale(1.6); }
}

/* zerg it — a squad of little bugs */
.dshc-ling { position: absolute; display: block; width: 1.78em; height: 1.18em; line-height: 0; translate: -50% -50%; }
.dshc-ling-run { display: block; width: 100%; height: 100%; translate: 0 calc(var(--dshc-edge) * .55em); animation: dshc-ling-scuttle calc(var(--dshc-duration) * (1 - var(--dshc-lag))) linear both; animation-delay: calc(var(--dshc-duration) * var(--dshc-lag)); }
.dshc-bug-art { display: block; width: 100%; height: 100%; filter: drop-shadow(0 .06em .12em rgba(20,0,0,.35)); scale: var(--dshc-flip) 1; }
body[data-ds-dark-theme] .dshc-bug-art { filter: brightness(1.45) saturate(1.05) drop-shadow(0 0 .1em rgba(255,180,110,.28)); }
.dshc-bug-art > svg { display: block; width: 100%; height: 100%; overflow: visible; }
.dshc-bug-art .dshc-legs { transform-box: fill-box; transform-origin: 50% 15%; animation: dshc-leg-wiggle 160ms steps(2, end) infinite alternate; }
.dshc-bug-art .dshc-legs-b { animation-delay: -80ms; }
@keyframes dshc-ling-scuttle {
  0% { opacity: 0; translate: 0 calc(var(--dshc-edge) * 1.5em); rotate: calc(var(--dshc-edge) * 42deg); }
  14% { opacity: 1; }
  30% { translate: calc(var(--dshc-run) * .28) calc(var(--dshc-edge) * .85em); rotate: calc(var(--dshc-edge) * 8deg); }
  52% { translate: calc(var(--dshc-run) * .55) calc(var(--dshc-edge) * .95em); rotate: calc(var(--dshc-edge) * -8deg); }
  74% { translate: calc(var(--dshc-run) * .82) calc(var(--dshc-edge) * .9em); rotate: calc(var(--dshc-edge) * -20deg); }
  80% { opacity: 1; }
  100% { opacity: 0; translate: var(--dshc-run) 0; rotate: calc(var(--dshc-edge) * -52deg); }
}
@keyframes dshc-leg-wiggle {
  from { transform: rotate(-4deg) translateY(0); }
  to { transform: rotate(5deg) translateY(-1px); }
}

/* megacook — sear the word and let it steam */
::highlight(dshc-megacook) { color: #b9420f; text-shadow: 0 0 .42em rgba(255,130,60,.28); }
body[data-ds-dark-theme] ::highlight(dshc-megacook) { color: #ffa64d; text-shadow: 0 0 .45em rgba(255,112,30,.42); }
::highlight(dshc-tokens) { color: #8a5a00; text-shadow: 0 0 .42em rgba(190,120,0,.3); }
body[data-ds-dark-theme] ::highlight(dshc-tokens) { color: #ffd166; text-shadow: 0 0 .45em rgba(255,200,80,.42); }
::highlight(dshc-hallucinate) { color: #6d28d9; text-shadow: -.055em 0 0 rgba(0,164,210,.55), .055em 0 0 rgba(224,36,118,.55); }
body[data-ds-dark-theme] ::highlight(dshc-hallucinate) { color: #d8b4fe; text-shadow: -.055em 0 0 rgba(103,232,249,.7), .055em 0 0 rgba(249,168,212,.7); }
::highlight(dshc-window) { color: #075985; text-shadow: 0 0 .42em rgba(50,140,220,.25); }
body[data-ds-dark-theme] ::highlight(dshc-window) { color: #8ed9ff; text-shadow: 0 0 .45em rgba(80,180,255,.4); }
::highlight(dshc-whale) { color: #075985; text-shadow: 0 0 .42em rgba(50,140,220,.24); }
body[data-ds-dark-theme] ::highlight(dshc-whale) { color: #8ed9ff; text-shadow: 0 0 .45em rgba(80,180,255,.4); }
::highlight(dshc-deja) { color: #be185d; text-shadow: 0 0 .45em rgba(244,114,182,.3); }
body[data-ds-dark-theme] ::highlight(dshc-deja) { color: #f9a8d4; text-shadow: 0 0 .45em rgba(244,114,182,.42); }
.dshc-megacook-glow { position: absolute; display: block; border-radius: 42%; background: var(--dshc-glow); filter: blur(.42em); opacity: 0; animation: dshc-megacook-glow var(--dshc-duration) ease-out both; }
@keyframes dshc-megacook-glow {
  0% { opacity: 0; scale: .7; }
  18% { opacity: 1; scale: 1; }
  55% { opacity: .82; }
  100% { opacity: 0; scale: 1.12; }
}
.dshc-steam { position: absolute; display: block; width: 0; height: 0; color: var(--dshc-steam); }
.dshc-steam-wisp { position: absolute; display: block; left: calc((var(--dshc-i) - 1) * .46em); top: 0; width: .85em; height: 1.28em; opacity: 0; animation: dshc-steam calc(var(--dshc-duration) * .78) ease-out both; animation-delay: calc(var(--dshc-i) * var(--dshc-duration) * .085); }
.dshc-steam-wisp > svg { display: block; width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 0 .18em rgba(255,140,45,.45)); }
@keyframes dshc-steam {
  0% { opacity: 0; transform: translate(-50%, .1em) rotate(var(--dshc-tilt)) scale(.55); }
  30% { opacity: .92; }
  100% { opacity: 0; transform: translate(calc(-50% + var(--dshc-drift)), -1.1em) rotate(calc(var(--dshc-tilt) * -1.2)) scale(1.08); }
}
.dshc-spark { position: absolute; display: block; background: currentColor; box-shadow: 0 0 .35em currentColor; opacity: 0; animation: dshc-ember calc(var(--dshc-duration) * .86) cubic-bezier(.18,.7,.4,1) both; animation-delay: var(--dshc-delay); }
@keyframes dshc-ember {
  0% { opacity: 0; transform: translate(-50%, -50%) translate(0, .1em) scale(.4); }
  14% { opacity: 1; }
  70% { opacity: .9; }
  100% { opacity: 0; transform: translate(-50%, -50%) translate(var(--dshc-drift-x), var(--dshc-drift-y)) scale(.3) rotate(var(--dshc-spin)); }
}

/* tokens — a tiny jackpot */
.dshc-tokens-glow { position: absolute; display: block; border-radius: 42%; background: var(--dshc-token-glow); filter: blur(.42em); opacity: 0; animation: dshc-tokens-aura var(--dshc-duration) ease-out both; }
@keyframes dshc-tokens-aura {
  0% { opacity: 0; scale: .7; }
  16% { opacity: 1; scale: 1; }
  60% { opacity: .85; }
  100% { opacity: 0; scale: 1.1; }
}
.dshc-coin-wrap { position: absolute; display: block; translate: -50% -50%; opacity: 0; animation: dshc-token-pop calc(var(--dshc-duration) - var(--dshc-delay)) cubic-bezier(.2,.65,.3,1) var(--dshc-delay) both; }
@keyframes dshc-token-pop {
  0% { opacity: 0; transform: translate(0, .25em) scale(.35) rotate(0deg); }
  12% { opacity: 1; }
  35% { transform: translate(calc(var(--dshc-dx) * .45), calc(var(--dshc-rise) * .7)) scale(1) rotate(calc(var(--dshc-spin) * .35)); }
  67% { opacity: 1; transform: translate(var(--dshc-dx), var(--dshc-rise)) scale(.95) rotate(calc(var(--dshc-spin) * .72)); }
  100% { opacity: 0; transform: translate(calc(var(--dshc-dx) * 1.1), calc(var(--dshc-rise) * .35)) scale(.6) rotate(var(--dshc-spin)); }
}
.dshc-coin { display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; border-radius: 50%; border: 1px solid #9a6500; background: radial-gradient(circle at 35% 30%, #fff6bd 0%, #ffd15c 38%, #e69b18 72%, #b87209 100%); box-shadow: inset 0 0 0 .1em rgba(255,255,255,.38), 0 .1em .22em rgba(92,58,0,.35); color: #633700; font-family: ui-sans-serif, system-ui, "Segoe UI", sans-serif; font-size: .56em; font-weight: 800; line-height: 1; }

/* hallucinate — phantom letters and chromatic flicker */
.dshc-hallucinate-glow { position: absolute; display: block; border-radius: 42%; background: var(--dshc-hallu-glow); filter: blur(.5em); opacity: 0; animation: dshc-hallucinate-aura var(--dshc-duration) ease-out both; }
@keyframes dshc-hallucinate-aura {
  0% { opacity: 0; scale: .8; }
  20% { opacity: 1; scale: 1; }
  70% { opacity: .65; scale: 1.04; }
  100% { opacity: 0; scale: 1.08; }
}
.dshc-ghost { position: absolute; display: block; font-weight: 600; line-height: 1; opacity: 0; text-shadow: 0 0 .35em currentColor; animation: dshc-ghost-float calc(var(--dshc-duration) - var(--dshc-delay)) cubic-bezier(.18,.66,.3,1) var(--dshc-delay) both; }
@keyframes dshc-ghost-float {
  0% { opacity: 0; transform: translate(-50%, -50%) scale(.55) rotate(var(--dshc-tilt)); }
  18% { opacity: .92; }
  65% { opacity: .8; }
  100% { opacity: 0; transform: translate(calc(-50% + var(--dshc-dx)), calc(-50% + var(--dshc-dy))) scale(1.2) rotate(calc(var(--dshc-tilt) * -1.2)); }
}

/* ship it — liftoff */
.dshc-rocket { position: absolute; display: block; width: 2.35em; height: 3.3em; margin: -3.3em 0 0 -1.175em; opacity: 0; transform-origin: 50% 100%; animation: dshc-rocket-launch var(--dshc-duration) cubic-bezier(.22,.7,.25,1) both; }
.dshc-rocket-art { display: block; width: 100%; height: 100%; filter: drop-shadow(0 .12em .22em rgba(0,0,0,.25)); }
.dshc-rocket-art > svg { display: block; width: 100%; height: 100%; overflow: visible; }
.dshc-rocket-flame { transform-box: fill-box; transform-origin: 50% 0; animation: dshc-rocket-burn 110ms steps(2, end) infinite alternate; }
.dshc-puff { position: absolute; display: block; border-radius: 50%; background: var(--dshc-smoke); filter: blur(.07em); opacity: 0; animation: dshc-puff calc(var(--dshc-duration) * .52) ease-out var(--dshc-delay) both; }
@keyframes dshc-rocket-launch {
  0% { opacity: 0; transform: translate(0, .55em) scale(.42) rotate(-5deg); }
  10% { opacity: 1; }
  24% { transform: translate(0, -.2em) scale(.9) rotate(5deg); }
  46% { transform: translate(.35em, -1.9em) scale(.95) rotate(4deg); }
  80% { opacity: 1; transform: translate(.95em, -3.7em) scale(.82) rotate(12deg); }
  100% { opacity: 0; transform: translate(1.5em, -5.4em) scale(.64) rotate(18deg); }
}
@keyframes dshc-rocket-burn {
  from { transform: scaleY(.7) scaleX(.9); }
  to { transform: scaleY(1.15) scaleX(1.06); }
}
@keyframes dshc-puff {
  0% { opacity: 0; transform: translate(-50%, -50%) scale(.45); }
  18% { opacity: .72; }
  100% { opacity: 0; transform: translate(calc(-50% + var(--dshc-dx)), calc(-50% + var(--dshc-dy))) scale(1.65); }
}

/* context window — a literal little window */
.dshc-mini-window { position: absolute; display: flex; flex-direction: column; overflow: hidden; border-radius: .85em; background: var(--dsw-alias-bg-layer-1, #fff); border: 1px solid var(--dsw-alias-border-l2, rgba(128,128,128,.45)); box-shadow: 0 .4em 1.1em rgba(0,0,0,.22), 0 .08em .25em rgba(0,0,0,.12); color: var(--dsw-alias-label-primary, #222); opacity: 0; transform-origin: 50% 110%; animation: dshc-window-pop var(--dshc-duration) cubic-bezier(.2,.8,.3,1) both; }
.dshc-mini-titlebar { display: flex; align-items: center; gap: .42em; padding: .42em .6em; background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,.1)); border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.25)); }
.dshc-mini-dot { display: block; width: .48em; height: .48em; border-radius: 50%; }
.dshc-mini-dot-a { background: #ff6058; }
.dshc-mini-dot-b { background: #febc2e; }
.dshc-mini-dot-c { background: #28c840; }
.dshc-mini-alert { display: flex; align-items: center; justify-content: center; margin-left: auto; width: 1.1em; height: 1.1em; border-radius: 50%; background: #ef4444; color: #fff; font-size: .66em; font-weight: 800; line-height: 1; opacity: 0; transform: scale(.4); animation: dshc-context-alert var(--dshc-duration) ease-out both; }
.dshc-mini-body { display: flex; flex: 1; flex-direction: column; justify-content: center; gap: .48em; padding: .65em .75em .7em; }
.dshc-mini-line { display: block; height: .3em; border-radius: .2em; background: var(--dsw-alias-border-l2, rgba(128,128,128,.35)); opacity: .55; }
.dshc-mini-line-a { width: 72%; }
.dshc-mini-line-b { width: 47%; }
.dshc-mini-progress { position: relative; display: block; height: .55em; margin-top: .08em; overflow: hidden; border-radius: 99px; background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,.16)); }
.dshc-mini-progress-fill { position: absolute; inset: 0; display: block; border-radius: inherit; background: linear-gradient(90deg, #3b82f6 0%, #f59e0b 58%, #ef4444 92%); transform-origin: 0 50%; animation: dshc-context-fill calc(var(--dshc-duration) * .84) cubic-bezier(.2,.8,.3,1) both; }
@keyframes dshc-window-pop {
  0% { opacity: 0; transform: translateY(.7em) scale(.72) rotate(-2deg); }
  14% { opacity: 1; }
  24% { transform: translateY(0) scale(1.02) rotate(.5deg); }
  32% { transform: translateY(0) scale(1) rotate(0deg); }
  74% { opacity: 1; }
  100% { opacity: 0; transform: translateY(-.45em) scale(.95) rotate(0deg); }
}
@keyframes dshc-context-fill {
  0% { transform: scaleX(.08); }
  32% { transform: scaleX(.42); }
  58% { transform: scaleX(.7); }
  82% { transform: scaleX(1); }
  88% { transform: scaleX(1.03); }
  100% { transform: scaleX(1); }
}
@keyframes dshc-context-alert {
  0%, 64% { opacity: 0; transform: scale(.4); }
  76%, 100% { opacity: 1; transform: scale(1); }
}

/* eureka — a bright idea */
.dshc-eureka-glow { position: absolute; display: block; border-radius: 42%; background: var(--dshc-eureka-glow); filter: blur(.45em); opacity: 0; animation: dshc-eureka-aura var(--dshc-duration) ease-out both; }
@keyframes dshc-eureka-aura {
  0% { opacity: 0; scale: .7; }
  18% { opacity: 1; scale: 1; }
  62% { opacity: .8; }
  100% { opacity: 0; scale: 1.12; }
}
.dshc-bulb { position: absolute; display: block; width: 3.25em; height: 4em; margin: -3.7em 0 0 -1.625em; opacity: 0; transform-origin: 50% 100%; animation: dshc-bulb-pop var(--dshc-duration) cubic-bezier(.2,.9,.3,1.2) both; }
.dshc-bulb-art { display: block; width: 100%; height: 100%; filter: drop-shadow(0 .12em .25em rgba(120,80,0,.25)); }
.dshc-bulb-art > svg { display: block; width: 100%; height: 100%; overflow: visible; }
.dshc-bulb-rays { transform-box: fill-box; transform-origin: 50% 42%; animation: dshc-bulb-rays var(--dshc-duration) ease-out both; }
@keyframes dshc-bulb-pop {
  0% { opacity: 0; transform: translateY(.55em) scale(.25) rotate(-8deg); }
  12% { opacity: 1; transform: translateY(.05em) scale(1.08) rotate(3deg); }
  22% { transform: translateY(0) scale(.95) rotate(-1deg); }
  32% { transform: translateY(0) scale(1) rotate(0deg); }
  72% { opacity: 1; transform: translateY(0) scale(1) rotate(0deg); }
  100% { opacity: 0; transform: translateY(-.35em) scale(.8) rotate(0deg); }
}
@keyframes dshc-bulb-rays {
  0% { opacity: 0; transform: scale(.4) rotate(-18deg); }
  18% { opacity: 1; }
  35% { transform: scale(1) rotate(0deg); }
  70% { opacity: 1; transform: scale(1.04) rotate(0deg); }
  100% { opacity: 0; transform: scale(1.2) rotate(8deg); }
}

/* whale — a small visitor from the deep */
.dshc-whale-glow { position: absolute; display: block; border-radius: 42%; background: var(--dshc-whale-glow); filter: blur(.45em); opacity: 0; animation: dshc-whale-aura var(--dshc-duration) ease-out both; }
@keyframes dshc-whale-aura {
  0% { opacity: 0; scale: .82; }
  24% { opacity: 1; scale: 1; }
  65% { opacity: .7; }
  100% { opacity: 0; scale: 1.08; }
}
.dshc-whale { position: absolute; display: block; width: 5.4em; height: 3.26em; opacity: 0; animation: dshc-whale-swim var(--dshc-duration) cubic-bezier(.22,.7,.4,1) both; }
.dshc-whale-art { display: block; width: 100%; height: 100%; filter: drop-shadow(0 .15em .25em rgba(0,50,100,.2)); }
.dshc-whale-art > svg { display: block; width: 100%; height: 100%; overflow: visible; }
.dshc-whale-spout { transform-box: fill-box; transform-origin: 50% 100%; animation: dshc-whale-spout 220ms ease-in-out infinite alternate; }
@keyframes dshc-whale-spout {
  from { transform: scale(.8, .7); opacity: .65; }
  to { transform: scale(1.06, 1.1); opacity: 1; }
}
@keyframes dshc-whale-swim {
  0% { opacity: 0; transform: translate(-1.1em, .55em) rotate(-4deg) scale(.8); }
  12% { opacity: 1; }
  30% { transform: translate(.4em, -.15em) rotate(2deg) scale(1); }
  62% { opacity: 1; transform: translate(3.3em, .25em) rotate(-2deg) scale(1); }
  100% { opacity: 0; transform: translate(9.6em, -.6em) rotate(2deg) scale(.98); }
}

/* deja vu — the outline lingers an echo too long */
.dshc-deja-glow { position: absolute; display: block; border-radius: 42%; background: var(--dshc-deja-glow); filter: blur(.45em); opacity: 0; animation: dshc-deja-aura var(--dshc-duration) ease-out both; }
@keyframes dshc-deja-aura {
  0% { opacity: 0; scale: .8; }
  22% { opacity: 1; scale: 1; }
  70% { opacity: .65; }
  100% { opacity: 0; scale: 1.08; }
}
.dshc-deja-echo { position: absolute; display: block; border: .1em solid var(--dshc-deja-ink); border-radius: .85em; opacity: 0; animation: dshc-deja-echo calc(var(--dshc-duration) - var(--dshc-delay)) cubic-bezier(.18,.65,.3,1) var(--dshc-delay) both; }
@keyframes dshc-deja-echo {
  0% { opacity: 0; transform: scale(.94) rotate(var(--dshc-tilt)); }
  20% { opacity: .65; }
  100% { opacity: 0; transform: scale(1.22) rotate(var(--dshc-tilt)); }
}

/* personal — a user-defined trigger prints the user's own badge */
.dshc-personal-glow {
  position: absolute;
  display: block;
  border-radius: 1em;
  background: radial-gradient(ellipse at center, rgba(255,205,75,.36) 0%, rgba(255,180,60,.13) 45%, rgba(255,180,60,0) 72%);
  pointer-events: none;
  animation: dshc-personal-glow var(--dshc-duration) ease-out both;
}
@keyframes dshc-personal-glow {
  0% { opacity: 0; transform: scale(.92); }
  20% { opacity: 1; transform: scale(1); }
  100% { opacity: 0; transform: scale(1.08); }
}
.dshc-personal-badge {
  position: absolute;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: .18em .65em;
  border: 1.5px solid #7a1f18;
  border-radius: .65em;
  background: #b3261e;
  color: #fff8f0;
  font-size: .78em;
  font-weight: 800;
  line-height: 1.45;
  letter-spacing: .06em;
  white-space: nowrap;
  box-shadow: 0 .18em .55em rgba(0,0,0,.25), inset 0 0 0 1px rgba(255,255,255,.24);
  transform-origin: 50% 100%;
  animation: dshc-personal-pop var(--dshc-duration) cubic-bezier(.2,.85,.3,1.35) both;
}
.dshc-personal-badge[data-tone="green"] { background: #0b6b3a; border-color: #074725; }
.dshc-personal-badge[data-tone="blue"] { background: #1f4d9c; border-color: #12316b; }
.dshc-personal-badge[data-tone="amber"] { background: #7a4b00; border-color: #4d2f00; }
@keyframes dshc-personal-pop {
  0% { opacity: 0; transform: translate(-50%, -70%) rotate(-8deg) scale(.4); }
  24% { opacity: 1; transform: translate(-50%, -120%) rotate(3deg) scale(1.08); }
  70% { opacity: 1; transform: translate(-50%, -125%) rotate(-3deg) scale(1); }
  100% { opacity: 0; transform: translate(-50%, -160%) rotate(2deg) scale(.96); }
}

/* turn-tail seal + frame-wide confetti: the first non-composer stages */
.dshd-seal {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  align-self: flex-start;
  width: fit-content;
  min-height: 28px;
  margin-inline-end: 6px;
  padding: 2px 10px;
  --dshd-fill: #b3261e;
  --dshd-edge: #7a1f18;
  --dshd-edge-dark: #de8178;
  border: 1.5px solid var(--dshd-edge);
  border-radius: 7px;
  color: #fff8f0;
  background: var(--dshd-fill);
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.24), 0 1px 2px rgba(0,0,0,.22);
  font: inherit;
  font-size: 12px;
  font-weight: 750;
  line-height: 20px;
  letter-spacing: .08em;
  cursor: pointer;
  user-select: none;
  transform: rotate(-4deg);
  animation: dshd-stamp-in 440ms cubic-bezier(.2,.85,.3,1.35) both;
}
.dshd-seal[data-tone="green"] { --dshd-fill: #0b6b3a; --dshd-edge: #074725; --dshd-edge-dark: #7dd3a0; }
.dshd-seal[data-tone="blue"] { --dshd-fill: #1f4d9c; --dshd-edge: #12316b; --dshd-edge-dark: #9ab8ff; }
.dshd-seal[data-tone="amber"] { --dshd-fill: #7a4b00; --dshd-edge: #4d2f00; --dshd-edge-dark: #e3bd77; }
.dshd-seal:hover { transform: rotate(0deg) scale(1.06); filter: saturate(1.15); }
.dshd-seal:active { transform: scale(.95); }
.dshd-seal:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe); outline-offset: 2px; transform: rotate(0deg); }
body[data-ds-dark-theme] .dshd-seal { border-color: var(--dshd-edge-dark); }
.dshd-seal[data-static] { cursor: default; }
.dshd-seal[data-static]:hover { transform: rotate(-4deg); filter: none; }
@keyframes dshd-stamp-in {
  0% { opacity: 0; transform: rotate(-4deg) scale(2.1); }
  60% { opacity: 1; transform: rotate(-4deg) scale(.94); }
  100% { opacity: 1; transform: rotate(-4deg) scale(1); }
}
.dshd-overlay { position: fixed; inset: 0; z-index: 90; overflow: hidden; pointer-events: none; }
.dshd-burst { position: absolute; inset: 0; }
.dshd-confetti {
  position: absolute;
  top: -5vh;
  left: var(--dshd-x);
  width: .55rem;
  height: .9rem;
  border-radius: .18rem;
  background: var(--dshd-color);
  opacity: 0;
  transform-origin: center;
  animation: dshd-confetti-fall var(--dshd-dur) cubic-bezier(.2,.65,.35,1) var(--dshd-delay) both;
}
.dshd-confetti[data-shape="dot"] { width: .52rem; height: .52rem; border-radius: 50%; }
.dshd-confetti[data-shape="diamond"] { width: .7rem; height: .7rem; border-radius: .1rem; }
@keyframes dshd-confetti-fall {
  0% { opacity: 0; transform: translate3d(0, -6vh, 0) rotate(0deg) scale(.4); }
  12% { opacity: 1; }
  100% { opacity: .9; transform: translate3d(var(--dshd-drift), 108vh, 0) rotate(var(--dshd-spin)) scale(1); }
}

/* session-level fortune chip in the title-adjacent action row */
.dshf-fortune {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 28px;
  padding: 0 9px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.32));
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit;
  font-size: 12px;
  line-height: 20px;
  letter-spacing: .02em;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color .16s ease, border-color .16s ease, color .16s ease;
}
.dshf-fortune:hover {
  color: var(--dsw-alias-label-primary, #111827);
  background: var(--dsw-alias-bg-layer-1, rgba(127,127,127,.1));
  border-color: var(--dsw-alias-border-l2, rgba(127,127,127,.52));
}
.dshf-fortune:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe); outline-offset: 2px; }
.dshf-fortune-star { display: inline-block; color: var(--dsw-alias-state-warn-primary, #c28b00); animation: dshf-twinkle 520ms ease-out both; }
@keyframes dshf-twinkle {
  0% { opacity: .45; transform: rotate(-35deg) scale(.7); }
  55% { opacity: 1; transform: rotate(145deg) scale(1.4); }
  100% { opacity: 1; transform: rotate(360deg) scale(1); }
}

/* runtime-event pills in the frame overlay */
.dshd-pulses {
  position: fixed;
  right: 18px;
  bottom: 22px;
  z-index: 91;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  pointer-events: none;
}
.dshd-pulse {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.38));
  border-radius: 999px;
  color: var(--dsw-alias-label-primary, #111827);
  background: var(--dsw-alias-bg-overlay, #ffffff);
  box-shadow: 0 4px 14px rgba(0, 0, 0, .15);
  font-size: 12px;
  line-height: 20px;
  white-space: nowrap;
  animation: dshd-pulse-in var(--dshd-pulse-dur, 2.4s) ease both;
}
.dshd-pulse-dot { width: 6px; height: 6px; border-radius: 50%; flex: 0 0 auto; background: var(--dsw-alias-state-success-primary, #15803d); }
.dshd-pulse[data-ok="false"] .dshd-pulse-dot { background: var(--dsw-alias-state-error-primary, #dc2626); }
@keyframes dshd-pulse-in {
  0% { opacity: 0; transform: translateY(8px) scale(.96); }
  12% { opacity: 1; transform: none; }
  82% { opacity: 1; transform: none; }
  100% { opacity: 0; transform: translateY(-4px); }
}

/* persistent settings entry and dialog, built only from host theme tokens */
.dshg-button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 8px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit;
  font-size: 12px;
  line-height: 20px;
  white-space: nowrap;
  cursor: pointer;
}
.dshg-button:hover, .dshg-button[aria-expanded="true"] {
  color: var(--dsw-alias-label-primary, #111827);
  background: var(--dsw-alias-bg-layer-1, rgba(127,127,127,.1));
  border-color: var(--dsw-alias-border-l1, rgba(127,127,127,.3));
}
.dshg-button:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe); outline-offset: 2px; }
.dshg-button-icon { font-size: 13px; line-height: 1; }
.dshg-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  background: rgba(15, 23, 42, .42);
  backdrop-filter: blur(3px);
}
.dshg-panel {
  width: min(368px, calc(100vw - 24px));
  height: min(560px, calc(100vh - 24px));
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  padding: 16px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.3));
  border-radius: 14px;
  background: var(--dsw-alias-bg-overlay, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  box-shadow: 0 18px 48px rgba(0, 0, 0, .28);
  font: inherit;
}
.dshg-head { display: flex; align-items: flex-start; justify-content: space-between; flex: 0 0 auto; gap: 12px; margin-bottom: 12px; }
.dshg-title { margin: 0; font-size: 15px; font-weight: 700; line-height: 22px; }
.dshg-subtitle { margin: 3px 0 0; color: var(--dsw-alias-label-secondary, #6b7280); font-size: 12px; line-height: 18px; }
.dshg-close {
  flex: 0 0 auto;
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
}
.dshg-close:hover { color: var(--dsw-alias-label-primary, #111827); background: var(--dsw-alias-bg-layer-1, rgba(127,127,127,.1)); }
.dshg-close:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe); outline-offset: 2px; }
.dshg-group { margin-top: 12px; }
.dshg-group-title {
  margin: 0 0 4px;
  padding: 0 2px;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 11px;
  font-weight: 700;
  line-height: 17px;
  letter-spacing: .08em;
}
.dshg-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 2px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.22));
}
.dshg-row:first-of-type { border-top: 0; }
.dshg-row-copy { min-width: 0; }
.dshg-row-title { color: var(--dsw-alias-label-primary, #111827); font-size: 13px; font-weight: 600; line-height: 19px; }
.dshg-row-hint { color: var(--dsw-alias-label-secondary, #6b7280); font-size: 11px; line-height: 17px; }
.dshg-switch {
  position: relative;
  flex: 0 0 auto;
  width: 38px;
  height: 22px;
  padding: 0;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.55));
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2, rgba(127,127,127,.22));
  cursor: pointer;
  transition: background-color .15s ease, border-color .15s ease;
}
.dshg-switch::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--dsw-alias-bg-overlay, #ffffff);
  box-shadow: 0 1px 3px rgba(0, 0, 0, .28);
  transition: transform .15s ease;
}
.dshg-switch[aria-checked="true"] {
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
}
.dshg-switch[aria-checked="true"]::after { transform: translateX(16px); }
.dshg-switch:focus-visible, .dshg-seg-btn:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe);
  outline-offset: 2px;
}
.dshg-segment {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  margin-top: 2px;
  padding: 3px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.25));
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1, rgba(127,127,127,.06));
}
.dshg-seg-btn {
  min-height: 30px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
}
.dshg-seg-btn[aria-pressed="true"] {
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  color: #ffffff;
  font-weight: 700;
}
.dshg-footer {
  display: flex;
  justify-content: space-between;
  flex: 0 0 auto;
  gap: 8px;
  margin-top: 14px;
  padding-top: 10px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.22));
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 11px;
  line-height: 17px;
}
.dshg-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  flex: 0 0 auto;
  gap: 4px;
  margin-bottom: 12px;
  padding: 3px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.25));
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1, rgba(127,127,127,.06));
}
.dshg-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-right: 2px;
}
.dshg-tab {
  min-height: 30px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.dshg-tab[aria-selected="true"] {
  background: var(--dsw-alias-bg-overlay, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  box-shadow: 0 1px 4px rgba(0, 0, 0, .14);
}
.dshg-tab:focus-visible, .dshg-egg:focus-visible, .dshg-save:focus-visible, .dshg-reset:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe);
  outline-offset: 2px;
}
.dshg-profile {
  margin-top: 6px;
  padding: 10px 12px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.24));
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1, rgba(127,127,127,.06));
}
.dshg-profile-line {
  color: var(--dsw-alias-label-primary, #111827);
  font-size: 12px;
  line-height: 20px;
}
.dshg-reset {
  min-height: 28px;
  margin-top: 8px;
  padding: 0 9px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.3));
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}
.dshg-reset:hover { color: var(--dsw-alias-label-primary, #111827); background: var(--dsw-alias-bg-layer-2, rgba(127,127,127,.12)); }
.dshg-eggs { display: grid; gap: 6px; margin-top: 8px; }
.dshg-egg {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  box-sizing: border-box;
  padding: 8px 10px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.25));
  border-radius: 10px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
}
.dshg-egg[data-unlocked="true"] { cursor: pointer; }
.dshg-egg[data-unlocked="true"]:hover { background: var(--dsw-alias-bg-layer-1, rgba(127,127,127,.08)); }
.dshg-egg[data-unlocked="false"] { opacity: .55; cursor: default; }
.dshg-egg[data-equipped="true"] {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  box-shadow: inset 0 0 0 1px var(--dsw-alias-brand-primary, #4d6bfe);
  background: var(--dsw-alias-bg-layer-1, rgba(127,127,127,.08));
}
.dshg-egg-main { display: flex; align-items: center; gap: 8px; min-width: 0; }
.dshg-egg-name { color: var(--dsw-alias-label-primary, #111827); font-size: 13px; font-weight: 600; white-space: nowrap; }
.dshg-egg-badge {
  display: inline-flex;
  align-items: center;
  padding: 1px 6px;
  border-radius: 6px;
  background: #b3261e;
  color: #fff8f0;
  font-size: 11px;
  font-weight: 700;
  line-height: 18px;
  white-space: nowrap;
}
.dshg-egg-badge[data-tone="green"] { background: #0b6b3a; }
.dshg-egg-badge[data-tone="blue"] { background: #1f4d9c; }
.dshg-egg-badge[data-tone="amber"] { background: #7a4b00; }
.dshg-egg-hint { max-width: 48%; color: var(--dsw-alias-label-secondary, #6b7280); font-size: 11px; line-height: 16px; text-align: right; }
.dshg-field { display: flex; flex-direction: column; gap: 4px; margin-top: 8px; }
.dshg-field-label { color: var(--dsw-alias-label-secondary, #6b7280); font-size: 12px; line-height: 18px; }
.dshg-input {
  box-sizing: border-box;
  width: 100%;
  min-height: 32px;
  padding: 4px 8px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.45));
  border-radius: 8px;
  outline: none;
  background: var(--dsw-alias-bg-layer-1, rgba(127,127,127,.08));
  color: var(--dsw-alias-label-primary, #111827);
  font: inherit;
  font-size: 13px;
}
.dshg-input:focus { border-color: var(--dsw-alias-brand-primary, #4d6bfe); }
.dshg-input::placeholder { color: var(--dsw-alias-label-secondary, #6b7280); opacity: .72; }
.dshg-tone-segment { grid-template-columns: repeat(4, 1fr); }
.dshg-tone-btn { display: inline-flex; align-items: center; justify-content: center; gap: 4px; white-space: nowrap; }
.dshg-tone-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #b3261e; }
.dshg-tone-dot[data-tone="green"] { background: #0b6b3a; }
.dshg-tone-dot[data-tone="blue"] { background: #1f4d9c; }
.dshg-tone-dot[data-tone="amber"] { background: #7a4b00; }
.dshg-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.dshg-save {
  min-height: 30px;
  padding: 0 12px;
  border: 0;
  border-radius: 8px;
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  color: #ffffff;
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}
.dshg-save:hover { filter: brightness(1.06); }
.dshg-message { margin-top: 8px; color: var(--dsw-alias-label-secondary, #6b7280); font-size: 11px; line-height: 17px; }
.dshg-message[data-error="true"] { color: var(--dsw-alias-state-error-primary, #b3261e); }

@media (prefers-reduced-motion: reduce) {
  .dshc-pointer { animation: none !important; transform: none !important; opacity: 1 !important; }
  .dshc-click-ring { display: none !important; }
  .dshc-ling-run { animation: none !important; translate: 0 calc(var(--dshc-edge) * .55em) !important; rotate: none !important; opacity: 1 !important; }
  .dshc-bug-art .dshc-legs { animation: none !important; }
  .dshc-megacook-glow { animation: none !important; opacity: .55 !important; scale: 1 !important; }
  .dshc-steam-wisp { animation: none !important; opacity: .8 !important; transform: translate(-50%, -1em) rotate(var(--dshc-tilt)); }
  .dshc-spark { display: none !important; }
  .dshc-tokens-glow { animation: none !important; opacity: .5 !important; scale: 1 !important; }
  .dshc-coin-wrap { animation: none !important; opacity: 1 !important; transform: translate(calc(var(--dshc-dx) * .5), calc(var(--dshc-rise) * .55)) scale(.85) !important; }
  .dshc-hallucinate-glow { animation: none !important; opacity: .45 !important; scale: 1 !important; }
  .dshc-ghost { animation: none !important; opacity: .75 !important; transform: translate(-50%, -50%) !important; }
  .dshc-rocket { animation: none !important; opacity: 1 !important; transform: none !important; }
  .dshc-rocket-flame { animation: none !important; }
  .dshc-puff { display: none !important; }
  .dshc-mini-window { animation: none !important; opacity: 1 !important; transform: none !important; }
  .dshc-mini-progress-fill { animation: none !important; transform: scaleX(1) !important; }
  .dshc-mini-alert { animation: none !important; opacity: 1 !important; transform: none !important; }
  .dshc-eureka-glow { animation: none !important; opacity: .5 !important; scale: 1 !important; }
  .dshc-bulb { animation: none !important; opacity: 1 !important; transform: none !important; }
  .dshc-bulb-rays { animation: none !important; opacity: 1 !important; transform: none !important; }
  .dshc-whale-glow { animation: none !important; opacity: .5 !important; scale: 1 !important; }
  .dshc-whale { animation: none !important; opacity: 1 !important; transform: translate(1em, .1em) !important; }
  .dshc-whale-spout { animation: none !important; }
  .dshc-deja-glow { animation: none !important; opacity: .45 !important; scale: 1 !important; }
  .dshc-deja-echo { animation: none !important; opacity: .55 !important; transform: none !important; }
  .dshc-personal-glow { animation: none !important; opacity: .5 !important; transform: none !important; }
  .dshc-personal-badge { animation: none !important; opacity: 1 !important; transform: translate(-50%, -115%) rotate(-3deg) !important; }
}
@media (prefers-reduced-motion: reduce) {
  .dshd-seal { animation: none !important; transform: none !important; }
  .dshd-overlay { display: none !important; }
  .dshf-fortune-star { animation: none !important; }
  .dshd-pulse { animation: none !important; }
  .dshg-switch, .dshg-switch::after { transition: none !important; }
}
`

    const PLUGIN_VERSION = '1.4.1'
    const SETTINGS_STORAGE_KEY = 'dsh-interaction-delights:settings:v1'
    const HABITS_STORAGE_KEY = 'dsh-interaction-delights:habits:v1'
    const DEFAULT_SETTINGS = Object.freeze({
      quiet: false,
      composer: true,
      stamps: true,
      fortune: true,
      pulses: true,
      confetti: true,
      duration: 'normal',
      customTrigger: '',
      customStamp: '',
      customTone: 'classic',
      favoriteEgg: '',
    })
    const DURATION_SCALES = Object.freeze({ short: 0.7, normal: 1, long: 1.5 })
    const CUSTOM_TONES = ['classic', 'green', 'blue', 'amber']
    const RESERVED_TRIGGERS = new Set([
      'megacook', 'swarm it', 'zerg it', 'tokens', 'hallucinate',
      'ship it', 'context window', 'eureka', 'whale', 'deja vu',
    ])
    const PERSONAL_EGGS = [
      {
        id: 'regular',
        tone: 'classic',
        name: { zh: '常客章', en: 'Regular' },
        badge: { zh: '又见面了', en: 'Back again' },
        hint: { zh: '来过 3 天', en: 'Visit on 3 different days' },
        unlocked: (habits) => habits.daysSeen.length >= 3,
      },
      {
        id: 'stamp_addict',
        tone: 'blue',
        name: { zh: '盖章上瘾', en: 'Stamp happy' },
        badge: { zh: '再来一章', en: 'One more' },
        hint: { zh: '点印章 3 次', en: 'Click a stamp 3 times' },
        unlocked: (habits) => habits.stampClicks >= 3,
      },
      {
        id: 'token_lover',
        tone: 'amber',
        name: { zh: '白饭续碗', en: 'Rice refill' },
        badge: { zh: '白饭+1', en: 'Rice +1' },
        hint: { zh: '触发 tokens 3 次', en: 'Trigger tokens 3 times' },
        unlocked: (habits) => (habits.triggers.tokens || 0) >= 3,
      },
      {
        id: 'trigger_hunter',
        tone: 'green',
        name: { zh: '彩蛋猎手', en: 'Egg hunter' },
        badge: { zh: '彩蛋猎人', en: 'Egg hunter' },
        hint: { zh: '任意触发 5 次', en: 'Fire any trigger 5 times' },
        unlocked: (habits) => habitTotalTriggers(habits) >= 5,
      },
      {
        id: 'night_owl',
        tone: 'classic',
        name: { zh: '夜猫子', en: 'Night owl' },
        badge: { zh: '该歇会儿了', en: 'Time to rest' },
        hint: { zh: '19 点后操作 3 次', en: '3 actions after 19:00' },
        unlocked: (habits) => habitEveningCount(habits) >= 3,
      },
      {
        id: 'quiet_walker',
        tone: 'blue',
        name: { zh: '摸鱼侦探', en: 'Break detective' },
        badge: { zh: '摸鱼中', en: 'On a break' },
        hint: { zh: '开启安静模式 2 次', en: 'Enter quiet mode twice' },
        unlocked: (habits) => habits.quietOn >= 2,
      },
    ]
    const HABITS_DAYS_LIMIT = 90
    const DEFAULT_HABITS = Object.freeze({
      version: 1,
      daysSeen: [],
      totalVisits: 0,
      stampClicks: 0,
      fortuneClicks: 0,
      settingsOpens: 0,
      quietOn: 0,
      triggers: {},
      activeHours: Array.from({ length: 24 }, () => 0),
    })
    const SETTINGS_COPY = {
      zh: {
        button: '彩蛋设置',
        title: '交互彩蛋设置',
        subtitle: '所有开关只保存在这台设备，随时可以再打开。',
        quiet: '安静模式',
        quietHint: '全部彩蛋暂停，只保留这个设置入口。',
        layers: '图层',
        composer: '输入框彩蛋',
        composerHint: '草稿末尾的触发词动画',
        stamps: '回合印章',
        stampsHint: '按回复内容选章、按状态配色',
        fortune: '会话签',
        fortuneHint: '会话标题旁的“宜聊天 / 宜摸鱼”小签',
        pulses: '运行回执',
        pulsesHint: '工具收工 / 工具翻车 / 运功中',
        confetti: '点击印章撒彩纸',
        confettiHint: '关闭后印章照常显示，但不能点',
        duration: '彩蛋时长',
        durationHint: '影响彩纸和运行回执停留的时间',
        short: '短',
        normal: '标准',
        long: '长',
        close: '关闭',
        tabs: { layers: '图层', mine: '我的彩蛋' },
        profile: '本地画像',
        profileHint: '只统计操作次数，不读聊天或工具内容，全部留在本机。',
        visits: '来过 {days} 天 · 连续 {streak} 天',
        actions: '触发 {triggers} 次 · 点章 {clicks} 次',
        topTrigger: '最常触发：{name}（{count} 次）',
        topHour: '最常来的时段：{hour} 点',
        noHabits: '还没有足够的数据，先随便玩玩。',
        unlockedTitle: '习惯解锁的专属章',
        unlocked: '已解锁',
        locked: '未解锁',
        equipHint: '点一枚已解锁的章，替换“已阅 / 收工 / 下一把”这类中性章。',
        equipped: '我的回响章',
        customTitle: '自定义专属彩蛋',
        customHint: '在输入框末尾输入你的触发词，就会弹出你自己的印章。',
        customTriggerLabel: '专属触发词',
        customTriggerPlaceholder: '例如：老板来了',
        customStampLabel: '专属印章文字',
        customStampPlaceholder: '例如：摸鱼中',
        customToneLabel: '印章颜色',
        toneClassic: '朱红',
        toneGreen: '翠绿',
        toneBlue: '靛蓝',
        toneAmber: '琥珀',
        saveCustom: '保存我的彩蛋',
        saved: '已保存',
        customNeedBoth: '触发词和印章文字要一起填，或一起留空。',
        customReserved: '这是内置触发词，换一个只属于你的吧。',
        customTooLong: '触发词最多 24 个字符，印章文字最多 12 个。',
        resetHabits: '清空习惯数据',
        resetDone: '已清空',
        footer: 'Interaction delights · 本机设置',
      },
      en: {
        button: 'Delight settings',
        title: 'Interaction delight settings',
        subtitle: 'Everything here is stored on this device and can be changed any time.',
        quiet: 'Quiet mode',
        quietHint: 'Pause every delight layer and keep only this settings entry.',
        layers: 'Layers',
        composer: 'Composer triggers',
        composerHint: 'Draft-ending trigger animations',
        stamps: 'Turn stamps',
        stampsHint: 'Reply-aware stamps with semantic colors',
        fortune: 'Session fortune',
        fortuneHint: 'The little 宜… chip beside the session title',
        pulses: 'Runtime receipts',
        pulsesHint: 'Tool wrapped / Tool tripped / Working',
        confetti: 'Confetti on stamp click',
        confettiHint: 'When off, stamps still show but do not accept clicks',
        duration: 'Delight duration',
        durationHint: 'Scales how long confetti and runtime receipts stay visible',
        short: 'Short',
        normal: 'Normal',
        long: 'Long',
        close: 'Close',
        tabs: { layers: 'Layers', mine: 'My eggs' },
        profile: 'Local profile',
        profileHint: 'Only action counts are stored here. No chat or tool content is read, and nothing leaves this device.',
        visits: 'Seen on {days} days · {streak}-day streak',
        actions: '{triggers} triggers · {clicks} stamp clicks',
        topTrigger: 'Top trigger: {name} ({count}×)',
        topHour: 'Usual hour: {hour}:00',
        noHabits: 'Not enough data yet. Go press something.',
        unlockedTitle: 'Habit-unlocked stamps',
        unlocked: 'Unlocked',
        locked: 'Locked',
        equipHint: 'Click an unlocked stamp to replace neutral stamps such as Reviewed / Wrapped / Next up.',
        equipped: 'My signature stamp',
        customTitle: 'Custom personal delight',
        customHint: 'End your draft with your own trigger to pop your own badge.',
        customTriggerLabel: 'Personal trigger',
        customTriggerPlaceholder: 'e.g. boss is here',
        customStampLabel: 'Badge text',
        customStampPlaceholder: 'e.g. on a break',
        customToneLabel: 'Badge color',
        toneClassic: 'Vermilion',
        toneGreen: 'Green',
        toneBlue: 'Blue',
        toneAmber: 'Amber',
        saveCustom: 'Save my delight',
        saved: 'Saved',
        customNeedBoth: 'Fill in both the trigger and the badge text, or clear both.',
        customReserved: 'That is a built-in trigger. Pick one that is yours.',
        customTooLong: 'Trigger max is 24 characters; badge text max is 12.',
        resetHabits: 'Clear habit data',
        resetDone: 'Cleared',
        footer: 'Interaction delights · local settings',
      },
    }

    function normalizeTriggerText(value) {
      return String(value || '')
        .replace(/\u00A0/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
    }

    function clampText(value, max) {
      return Array.from(String(value || '').trim()).slice(0, max).join('')
    }

    function isValidCustomTrigger(value) {
      const raw = String(value || '').replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim()
      if (!raw) return true
      if (Array.from(raw).length > 24) return false
      return !RESERVED_TRIGGERS.has(normalizeTriggerText(raw))
    }

    function sanitizeSettings(raw) {
      const value = raw && typeof raw === 'object' ? raw : {}
      const next = { ...DEFAULT_SETTINGS }
      for (const key of ['quiet', 'composer', 'stamps', 'fortune', 'pulses', 'confetti']) {
        if (typeof value[key] === 'boolean') next[key] = value[key]
      }
      if (value.duration === 'short' || value.duration === 'normal' || value.duration === 'long') {
        next.duration = value.duration
      }
      const trigger = String(value.customTrigger || '').replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim()
      const stamp = clampText(value.customStamp, 12)
      if (trigger && stamp && isValidCustomTrigger(trigger)) {
        next.customTrigger = trigger
        next.customStamp = stamp
      } else {
        next.customTrigger = ''
        next.customStamp = ''
      }
      next.customTone = CUSTOM_TONES.includes(value.customTone) ? value.customTone : 'classic'
      next.favoriteEgg = PERSONAL_EGGS.some((egg) => egg.id === value.favoriteEgg) ? value.favoriteEgg : ''
      return next
    }

    let currentSettings = (() => {
      try {
        return sanitizeSettings(JSON.parse(window.localStorage.getItem(SETTINGS_STORAGE_KEY) || 'null'))
      } catch {
        return { ...DEFAULT_SETTINGS }
      }
    })()
    let activeSessionId = null
    const settingsSubscribers = new Set()

    function updateDelightSettings(patch) {
      const next = sanitizeSettings({ ...currentSettings, ...patch })
      if (JSON.stringify(next) === JSON.stringify(currentSettings)) return
      currentSettings = next
      try { window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next)) } catch {}
      for (const listener of [...settingsSubscribers]) {
        try { listener() } catch {}
      }
    }

    function useDelightSettings() {
      const [value, setValue] = useState(currentSettings)
      useEffect(() => {
        const sync = () => setValue(currentSettings)
        settingsSubscribers.add(sync)
        sync()
        return () => { settingsSubscribers.delete(sync) }
      }, [])
      return value
    }

    function durationScale(settings) {
      return DURATION_SCALES[settings && settings.duration] || 1
    }

    function cloneDefaultHabits() {
      return {
        ...DEFAULT_HABITS,
        daysSeen: [],
        triggers: {},
        activeHours: Array.from({ length: 24 }, () => 0),
      }
    }

    function sanitizeHabits(raw) {
      const value = raw && typeof raw === 'object' ? raw : {}
      const seen = Array.isArray(value.daysSeen)
        ? [...new Set(value.daysSeen.filter((day) => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)))]
          .sort()
          .slice(-HABITS_DAYS_LIMIT)
        : []
      const triggers = {}
      if (value.triggers && typeof value.triggers === 'object') {
        for (const [key, count] of Object.entries(value.triggers)) {
          if (typeof count === 'number' && Number.isFinite(count) && count > 0) triggers[String(key)] = Math.floor(count)
        }
      }
      const count = (input) => (typeof input === 'number' && Number.isFinite(input) && input > 0 ? Math.floor(input) : 0)
      const activeHours = Array.from({ length: 24 }, (_, hour) => {
        const source = value.activeHours
        return Array.isArray(source) ? count(source[hour]) : 0
      })
      return {
        version: 1,
        daysSeen: seen,
        totalVisits: count(value.totalVisits),
        stampClicks: count(value.stampClicks),
        fortuneClicks: count(value.fortuneClicks),
        settingsOpens: count(value.settingsOpens),
        quietOn: count(value.quietOn),
        triggers,
        activeHours,
      }
    }

    function localDateKey(date) {
      return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0'),
      ].join('-')
    }

    function habitTotalTriggers(habits) {
      return Object.values(habits.triggers || {}).reduce((sum, value) => sum + (Number(value) || 0), 0)
    }

    function habitEveningCount(habits) {
      return (habits.activeHours || []).slice(19).reduce((sum, value) => sum + (Number(value) || 0), 0)
    }

    function habitDayStreak(habits, now = new Date()) {
      const seen = new Set(habits.daysSeen || [])
      const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      let streak = 0
      while (seen.has(localDateKey(cursor))) {
        streak += 1
        cursor.setDate(cursor.getDate() - 1)
      }
      return streak
    }

    function habitTopHour(habits) {
      let top = null
      let best = 0
      for (const [hour, value] of (habits.activeHours || []).entries()) {
        if (value > best) {
          best = value
          top = hour
        }
      }
      return top === null ? null : { hour: top, count: best }
    }

    function habitTopTrigger(habits) {
      const entries = Object.entries(habits.triggers || {}).sort((a, b) => b[1] - a[1])
      return entries.length > 0 ? { name: entries[0][0], count: entries[0][1] } : null
    }

    function unlockedPersonalEggs(habits) {
      return PERSONAL_EGGS.filter((egg) => {
        try { return egg.unlocked(habits) } catch { return false }
      })
    }

    function resolvePersonalEgg(settings, habits) {
      const unlocked = unlockedPersonalEggs(habits)
      if (unlocked.length === 0) return null
      return unlocked.find((egg) => egg.id === settings.favoriteEgg) || unlocked[0]
    }

    let currentHabits = (() => {
      try {
        return sanitizeHabits(JSON.parse(window.localStorage.getItem(HABITS_STORAGE_KEY) || 'null'))
      } catch {
        return cloneDefaultHabits()
      }
    })()
    const habitSubscribers = new Set()

    function writeHabits(next) {
      if (JSON.stringify(next) === JSON.stringify(currentHabits)) return
      currentHabits = next
      try { window.localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(next)) } catch {}
      for (const listener of [...habitSubscribers]) {
        try { listener() } catch {}
      }
    }

    function recordHabit(kind, detail = null, now = new Date()) {
      const next = {
        ...currentHabits,
        daysSeen: currentHabits.daysSeen.slice(),
        triggers: { ...currentHabits.triggers },
        activeHours: currentHabits.activeHours.slice(),
      }
      const hour = now.getHours()
      if (hour >= 0 && hour < 24) next.activeHours[hour] += 1
      if (kind === 'visit') {
        next.totalVisits += 1
        const day = localDateKey(now)
        if (!next.daysSeen.includes(day)) {
          next.daysSeen.push(day)
          next.daysSeen.sort()
          if (next.daysSeen.length > HABITS_DAYS_LIMIT) next.daysSeen = next.daysSeen.slice(-HABITS_DAYS_LIMIT)
        }
      } else if (kind === 'stampClick') {
        next.stampClicks += 1
      } else if (kind === 'fortuneClick') {
        next.fortuneClicks += 1
      } else if (kind === 'settingsOpen') {
        next.settingsOpens += 1
      } else if (kind === 'quietOn') {
        next.quietOn += 1
      } else if (kind === 'trigger') {
        const key = String(detail || 'other')
        next.triggers[key] = (next.triggers[key] || 0) + 1
      } else {
        return
      }
      writeHabits(next)
    }

    function resetHabitStore() {
      writeHabits(cloneDefaultHabits())
    }

    function useDelightHabits() {
      const [value, setValue] = useState(currentHabits)
      useEffect(() => {
        const sync = () => setValue(currentHabits)
        habitSubscribers.add(sync)
        sync()
        return () => { habitSubscribers.delete(sync) }
      }, [])
      return value
    }

    let visitRecorded = false

    const TURN_STAMP_WORDS = {
      zh: {
        green: '全绿',
        caught: '抓到了',
        patched: '已改',
        unsure: '存疑',
        done: '交卷',
        noted: '记下了',
        reviewed: '已阅',
        wrap: '收工',
        next: '下一把',
      },
      en: {
        green: 'All green',
        caught: 'Caught it',
        patched: 'Patched',
        unsure: 'Unsure',
        done: 'Done',
        noted: 'Noted',
        reviewed: 'Reviewed',
        wrap: 'Wrapped',
        next: 'Next up',
      },
    }
    const STAMP_FALLBACK_KEYS = ['reviewed', 'wrap', 'next']
    const STAMP_TONES = { green: 'green', patched: 'blue', unsure: 'amber', caught: 'red' }
    const SESSION_FORTUNES = {
      zh: ['宜聊天', '宜写码', '宜摸鱼', '宜收工', '宜灵感'],
      en: ['Good for chat', 'Good for code', 'Good for a break', 'Good to wrap up', 'Good for ideas'],
    }
    const RUNTIME_PATH = '/api/dsh-interaction-delights/runtime'
    // Content signals win over the neutral fallback. Keep stronger outcomes first
    // so "fixed it, all tests pass" stamps as all green rather than patched.
    const STAMP_RULES = [
      {
        key: 'green',
        pattern: /(?:全部通过|全绿|测试(?:文件|用例)?[^\n]{0,24}(?:通过|全过)|(?:test files?|tests?)[^\n]{0,30}passed|all (?:tests? )?pass(?:ed)?|typecheck[^\n]{0,12}pass|green across)/i,
      },
      {
        key: 'caught',
        pattern: /(?:抓到了|抓到(?:了)?[^\n]{0,14}(?:bug|问题)|发现(?:了)?[^\n]{0,14}(?:bug|漏洞)|问题出在|根因|定位到|found the (?:bug|issue)|caught (?:the|a) bug|root cause)/i,
      },
      {
        key: 'patched',
        pattern: /(?:已改|改好了|改好|已修改|已修复|修好了|已修好|修了|改进去|改成|加进去|替换成|已更新|patched|fixed|updated)/i,
      },
      {
        key: 'unsure',
        pattern: /(?:不确定|无法确认|不能确定|待确认|待验证|未验证|尚未验证|还没验证|存疑|not sure|uncertain|unverified|cannot confirm|can't confirm)/i,
      },
      {
        key: 'done',
        pattern: /(?:交卷|完成|搞定|做好了|已安装|已启用|已生成|已发布|已交付|装上了|done|completed|shipped|installed|ready)/i,
      },
      {
        key: 'noted',
        pattern: /(?:记下了|记下|收到|记住了|已记录|noted|got it|acknowledged)/i,
      },
    ]
    const CONFETTI_COLORS = ['#ff6b6b', '#ffb84d', '#4d6bfe', '#3ec1a6', '#b06bff', '#ff8fc7']

    // A click on a turn-tail seal crosses from the session-scoped slot to the
    // root-scoped overlay through this tiny in-module bus.
    const celebration = (() => {
      const listeners = new Set()
      let serial = 0
      return {
        subscribe(listener) {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
        replay(sessionId, seq) {
          const event = { type: 'replay', id: ++serial, sessionId, seq }
          for (const listener of [...listeners]) {
            try { listener(event) } catch {}
          }
        },
      }
    })()

    function languageOf(locale) {
      const active = locale && typeof locale.getSnapshot === 'function'
        ? locale.getSnapshot().active
        : (locale && locale.active) || 'en'
      return /^zh/i.test(active || '') ? 'zh' : 'en'
    }

    function stringHash(value) {
      let hash = 2166136261
      for (const char of String(value || '')) {
        hash ^= char.codePointAt(0)
        hash = Math.imul(hash, 16777619)
      }
      return hash >>> 0
    }

    function SessionFortune({ sessionId, locale, useMobile }) {
      const language = languageOf(locale)
      const fortunes = SESSION_FORTUNES[language] || SESSION_FORTUNES.en
      const settings = useDelightSettings()
      const mobile = useMobile()
      const [offset, setOffset] = useState(0)
      const [pulse, setPulse] = useState(0)
      useEffect(() => {
        activeSessionId = sessionId
        return () => { if (activeSessionId === sessionId) activeSessionId = null }
      }, [sessionId])
      if (settings.quiet || !settings.fortune) return null
      const label = fortunes[(stringHash(sessionId) + offset) % fortunes.length]
      const hint = language === 'zh' ? '会话彩蛋：点一下换一签' : 'Session delight: click to draw another'
      return h(
        'button',
        {
          type: 'button',
          className: 'dshf-fortune',
          title: hint,
          'aria-label': label + ' · ' + hint,
          onClick: () => {
            recordHabit('fortuneClick')
            setOffset((value) => value + 1)
            setPulse((value) => value + 1)
          },
        },
        h('span', { key: pulse, className: 'dshf-fortune-star', 'aria-hidden': 'true' }, '✦'),
        mobile ? null : h('span', { className: 'dshf-fortune-text' }, label),
      )
    }

    function SettingSwitch({ label, checked, onChange }) {
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': checked,
        'aria-label': label,
        className: 'dshg-switch',
        onClick: () => onChange(!checked),
      })
    }

    function fillTemplate(template, values) {
      return String(template || '').replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ''))
    }

    function PersonalEggsPanel({ copy, language, settings, habits, updateSettings }) {
      const [triggerDraft, setTriggerDraft] = useState(settings.customTrigger)
      const [stampDraft, setStampDraft] = useState(settings.customStamp)
      const [toneDraft, setToneDraft] = useState(settings.customTone)
      const [message, setMessage] = useState('')
      const [messageError, setMessageError] = useState(false)
      const [resetDone, setResetDone] = useState(false)

      useEffect(() => {
        setTriggerDraft(settings.customTrigger)
        setStampDraft(settings.customStamp)
        setToneDraft(settings.customTone)
      }, [settings.customTrigger, settings.customStamp, settings.customTone])

      const unlocked = unlockedPersonalEggs(habits)
      const unlockedIds = new Set(unlocked.map((egg) => egg.id))
      const active = resolvePersonalEgg(settings, habits)
      const triggerTotal = habitTotalTriggers(habits)
      const topTrigger = habitTopTrigger(habits)
      const topHour = habitTopHour(habits)
      const topName = topTrigger
        ? (topTrigger.name === 'personal' ? (language === 'zh' ? '专属彩蛋' : 'Personal delight') : topTrigger.name)
        : ''
      const stats = [
        fillTemplate(copy.visits, { days: habits.daysSeen.length, streak: habitDayStreak(habits) }),
        fillTemplate(copy.actions, { triggers: triggerTotal, clicks: habits.stampClicks }),
      ]
      if (topTrigger) stats.push(fillTemplate(copy.topTrigger, { name: topName, count: topTrigger.count }))
      if (topHour) stats.push(fillTemplate(copy.topHour, { hour: topHour.hour }))

      const eggRows = PERSONAL_EGGS.map((egg) => {
        const isUnlocked = unlockedIds.has(egg.id)
        const equipped = isUnlocked && active && active.id === egg.id
        return h(
          'button',
          {
            key: egg.id,
            type: 'button',
            className: 'dshg-egg',
            'data-unlocked': isUnlocked,
            'data-equipped': equipped,
            'aria-pressed': equipped,
            disabled: !isUnlocked,
            title: isUnlocked ? copy.equipHint : egg.hint[language],
            onClick: () => { if (isUnlocked) updateSettings({ favoriteEgg: egg.id }) },
          },
          h(
            'span',
            { className: 'dshg-egg-main' },
            h('span', { className: 'dshg-egg-name' }, egg.name[language] || egg.name.en),
            h('span', { className: 'dshg-egg-badge', 'data-tone': egg.tone }, egg.badge[language] || egg.badge.en),
          ),
          h(
            'span',
            { className: 'dshg-egg-hint' },
            isUnlocked ? (equipped ? copy.equipped : copy.unlocked) : egg.hint[language],
          ),
        )
      })

      const saveCustom = () => {
        const trigger = triggerDraft.replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim()
        const stamp = stampDraft.trim()
        if (!trigger && !stamp) {
          updateSettings({ customTrigger: '', customStamp: '', customTone: toneDraft })
          setMessage(copy.saved)
          setMessageError(false)
          return
        }
        if (!trigger || !stamp) {
          setMessage(copy.customNeedBoth)
          setMessageError(true)
          return
        }
        if (Array.from(trigger).length > 24 || Array.from(stamp).length > 12) {
          setMessage(copy.customTooLong)
          setMessageError(true)
          return
        }
        if (!isValidCustomTrigger(trigger)) {
          setMessage(copy.customReserved)
          setMessageError(true)
          return
        }
        updateSettings({ customTrigger: trigger, customStamp: stamp, customTone: toneDraft })
        setMessage(copy.saved)
        setMessageError(false)
      }

      const toneLabels = {
        classic: copy.toneClassic,
        green: copy.toneGreen,
        blue: copy.toneBlue,
        amber: copy.toneAmber,
      }

      return h(
        Fragment,
        null,
        h(
          'div',
          { className: 'dshg-group' },
          h('h3', { className: 'dshg-group-title' }, copy.profile),
          h('p', { className: 'dshg-row-hint' }, copy.profileHint),
          h(
            'div',
            { className: 'dshg-profile' },
            stats.map((line, index) => h('div', { key: index, className: 'dshg-profile-line' }, line)),
            h(
              'button',
              {
                type: 'button',
                className: 'dshg-reset',
                onClick: () => {
                  resetHabitStore()
                  setResetDone(true)
                  setMessage('')
                  setMessageError(false)
                },
              },
              resetDone ? copy.resetDone : copy.resetHabits,
            ),
          ),
        ),
        h(
          'div',
          { className: 'dshg-group' },
          h('h3', { className: 'dshg-group-title' }, copy.unlockedTitle),
          h('p', { className: 'dshg-row-hint' }, copy.equipHint),
          h('div', { className: 'dshg-eggs' }, eggRows),
        ),
        h(
          'div',
          { className: 'dshg-group' },
          h('h3', { className: 'dshg-group-title' }, copy.customTitle),
          h('p', { className: 'dshg-row-hint' }, copy.customHint),
          h(
            'label',
            { className: 'dshg-field' },
            h('span', { className: 'dshg-field-label' }, copy.customTriggerLabel),
            h('input', {
              className: 'dshg-input',
              type: 'text',
              value: triggerDraft,
              maxLength: 24,
              placeholder: copy.customTriggerPlaceholder,
              onChange: (event) => { setMessage(''); setTriggerDraft(event.target.value) },
            }),
          ),
          h(
            'label',
            { className: 'dshg-field' },
            h('span', { className: 'dshg-field-label' }, copy.customStampLabel),
            h('input', {
              className: 'dshg-input',
              type: 'text',
              value: stampDraft,
              maxLength: 12,
              placeholder: copy.customStampPlaceholder,
              onChange: (event) => { setMessage(''); setStampDraft(event.target.value) },
            }),
          ),
          h(
            'div',
            { className: 'dshg-field' },
            h('span', { className: 'dshg-field-label' }, copy.customToneLabel),
            h(
              'div',
              { className: 'dshg-segment dshg-tone-segment', role: 'group', 'aria-label': copy.customToneLabel },
              CUSTOM_TONES.map((tone) => h(
                'button',
                {
                  key: tone,
                  type: 'button',
                  className: 'dshg-seg-btn dshg-tone-btn',
                  'aria-pressed': toneDraft === tone,
                  onClick: () => { setToneDraft(tone); setMessage('') },
                },
                h('span', { className: 'dshg-tone-dot', 'data-tone': tone, 'aria-hidden': 'true' }),
                toneLabels[tone],
              )),
            ),
          ),
          h(
            'div',
            { className: 'dshg-actions' },
            h('button', { type: 'button', className: 'dshg-save', onClick: saveCustom }, copy.saveCustom),
          ),
          message
            ? h(
              'div',
              {
                className: 'dshg-message',
                'data-error': String(messageError),
                role: 'status',
                'aria-live': 'polite',
              },
              message,
            )
            : null,
        ),
      )
    }

    function DelightsSettingsButton({ locale, useDocumentPortal, useMobile }) {
      const language = languageOf(locale)
      const copy = SETTINGS_COPY[language] || SETTINGS_COPY.en
      const settings = useDelightSettings()
      const habits = useDelightHabits()
      const Portal = useDocumentPortal()
      const mobile = useMobile()
      const [open, setOpen] = useState(false)
      const [tab, setTab] = useState('layers')
      const buttonRef = useRef(null)
      const dialogRef = useRef(null)
      const previousFocusRef = useRef(null)

      useEffect(() => {
        if (!open) return undefined
        const dialog = dialogRef.current
        if (dialog && typeof dialog.focus === 'function') dialog.focus()
        const onKey = (event) => {
          if (event.key === 'Escape') {
            setOpen(false)
            return
          }
          if (event.key !== 'Tab' || !dialog) return
          const focusables = Array.from(
            dialog.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'),
          ).filter((element) => element.getAttribute('aria-hidden') !== 'true' && element.getClientRects().length > 0)
          if (focusables.length === 0) {
            event.preventDefault()
            dialog.focus()
            return
          }
          const active = window.document.activeElement
          const activeIndex = focusables.indexOf(active)
          if (activeIndex === -1) {
            event.preventDefault()
            ;(event.shiftKey ? focusables[focusables.length - 1] : focusables[0]).focus()
            return
          }
          if (!event.shiftKey && activeIndex === focusables.length - 1) {
            event.preventDefault()
            focusables[0].focus()
          } else if (event.shiftKey && activeIndex === 0) {
            event.preventDefault()
            focusables[focusables.length - 1].focus()
          }
        }
        window.addEventListener('keydown', onKey)
        return () => {
          window.removeEventListener('keydown', onKey)
          const previous = previousFocusRef.current
          if (previous && previous.isConnected && typeof previous.focus === 'function') previous.focus()
          else if (buttonRef.current && buttonRef.current.isConnected && typeof buttonRef.current.focus === 'function') buttonRef.current.focus()
        }
      }, [open])

      const toggleRow = (key, title, hint) => h(
        'div',
        { className: 'dshg-row', key },
        h(
          'div',
          { className: 'dshg-row-copy' },
          h('div', { className: 'dshg-row-title' }, title),
          h('div', { className: 'dshg-row-hint' }, hint),
        ),
        h(SettingSwitch, {
          label: title,
          checked: settings[key],
          onChange: (checked) => {
            if (key === 'quiet' && checked) recordHabit('quietOn')
            updateDelightSettings({ [key]: checked })
          },
        }),
      )

      const durations = ['short', 'normal', 'long']
      return h(
        Fragment,
        null,
        h(
          'button',
          {
            type: 'button',
            className: 'dshg-button',
            title: copy.button,
            'aria-label': copy.button,
            'aria-expanded': open,
            ref: buttonRef,
            onClick: () => {
              const next = !open
              if (next) previousFocusRef.current = window.document.activeElement
              setOpen(next)
              if (next) recordHabit('settingsOpen')
            },
          },
          h('span', { className: 'dshg-button-icon', 'aria-hidden': 'true' }, '⚙'),
          mobile ? null : h('span', null, copy.button),
        ),
        open ? h(
          Portal,
          null,
          h(
            'div',
            { className: 'dshg-backdrop', onClick: () => setOpen(false) },
            h(
              'section',
              {
                className: 'dshg-panel',
                role: 'dialog',
                'aria-modal': true,
                'aria-label': copy.title,
                tabIndex: -1,
                ref: dialogRef,
                onClick: (event) => event.stopPropagation(),
              },
              h(
                'div',
                { className: 'dshg-head' },
                h(
                  'div',
                  null,
                  h('h2', { className: 'dshg-title' }, copy.title),
                  h('p', { className: 'dshg-subtitle' }, copy.subtitle),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'dshg-close',
                    title: copy.close,
                    'aria-label': copy.close,
                    onClick: () => setOpen(false),
                  },
                  '×',
                ),
              ),
              h(
                'div',
                {
                  className: 'dshg-tabs',
                  role: 'tablist',
                  onKeyDown: (event) => {
                    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
                    event.preventDefault()
                    const next = tab === 'layers' ? 'mine' : 'layers'
                    setTab(next)
                    window.setTimeout(() => {
                      const target = dialogRef.current && dialogRef.current.querySelector('#dshg-tab-' + next)
                      if (target && typeof target.focus === 'function') target.focus()
                    }, 0)
                  },
                },
                ['layers', 'mine'].map((key) => h(
                  'button',
                  {
                    key,
                    type: 'button',
                    role: 'tab',
                    className: 'dshg-tab',
                    'aria-selected': tab === key,
                    'aria-controls': 'dshg-panel-' + key,
                    id: 'dshg-tab-' + key,
                    tabIndex: tab === key ? 0 : -1,
                    onClick: () => setTab(key),
                  },
                  copy.tabs[key],
                )),
              ),
              h(
                'div',
                {
                  role: 'tabpanel',
                  className: 'dshg-body',
                  id: 'dshg-panel-' + tab,
                  'aria-labelledby': 'dshg-tab-' + tab,
                },
                tab === 'mine'
                  ? h(PersonalEggsPanel, {
                      copy,
                      language,
                      settings,
                      habits,
                      updateSettings: updateDelightSettings,
                    })
                  : h(
                    Fragment,
                    null,
                    h('div', { className: 'dshg-group' }, toggleRow('quiet', copy.quiet, copy.quietHint)),
                    h(
                      'div',
                      { className: 'dshg-group' },
                      h('h3', { className: 'dshg-group-title' }, copy.layers),
                      toggleRow('composer', copy.composer, copy.composerHint),
                      toggleRow('stamps', copy.stamps, copy.stampsHint),
                      toggleRow('fortune', copy.fortune, copy.fortuneHint),
                      toggleRow('pulses', copy.pulses, copy.pulsesHint),
                      toggleRow('confetti', copy.confetti, copy.confettiHint),
                    ),
                    h(
                      'div',
                      { className: 'dshg-group' },
                      h('h3', { className: 'dshg-group-title' }, copy.duration),
                      h('p', { className: 'dshg-row-hint' }, copy.durationHint),
                      h(
                        'div',
                        { className: 'dshg-segment', role: 'group', 'aria-label': copy.duration },
                        durations.map((value) => h(
                          'button',
                          {
                            key: value,
                            type: 'button',
                            className: 'dshg-seg-btn',
                            'aria-pressed': settings.duration === value,
                            onClick: () => updateDelightSettings({ duration: value }),
                          },
                          copy[value],
                        )),
                      ),
                    ),
                  ),
              ),
              h(
                'div',
                { className: 'dshg-footer' },
                h('span', null, copy.footer),
                h('span', null, 'v' + PLUGIN_VERSION),
              ),
            ),
          ),
        ) : null,
      )
    }

    function stampKeyForReply(reply, seq) {
      if (!reply) return ''
      for (const rule of STAMP_RULES) {
        if (rule.pattern.test(reply)) return rule.key
      }
      const index = Math.abs(Number(seq) || 0) % STAMP_FALLBACK_KEYS.length
      return STAMP_FALLBACK_KEYS[index]
    }

    function turnNumberOf(turn) {
      if (typeof turn === 'number') return turn
      if (turn && typeof turn === 'object' && typeof turn.turn === 'number') return turn.turn
      return null
    }

    // Mirrors the Chat layer's definition of a real reply: the Turn's last
    // content node must be an assistant-step with a user-facing block. Merely
    // arriving at turnTail also happens for failed, cancelled, and empty turns.
    function replyTextForTurn(snapshot, turn) {
      if (!snapshot || !snapshot.locations || !snapshot.nodes || turn === null) return ''
      let keys
      try { keys = snapshot.locations.getTurn(turn) } catch { return '' }
      if (!keys || keys.length === 0) return ''
      let last = null
      for (let index = keys.length - 1; index >= 0; index--) {
        let node
        try { node = snapshot.nodes.get(keys[index]) } catch { node = null }
        if (!node || node.kind === 'turn-tail' || node.kind === 'turn-process') continue
        last = node
        break
      }
      if (!last || last.kind !== 'assistant-step' || !last.data || !Array.isArray(last.data.blocks)) return ''
      const parts = []
      let hasReply = false
      for (const block of last.data.blocks) {
        if (!block) continue
        if (block.kind === 'reasoning' || block.kind === 'tool-call') continue
        if (block.kind === 'text') {
          if (typeof block.text === 'string' && block.text.trim() !== '') {
            hasReply = true
            parts.push(block.text)
          }
        } else {
          hasReply = true
        }
      }
      // Non-text user-facing blocks still count as a reply; keep the marker
      // truthy so stamp selection falls back instead of dropping the turn.
      return hasReply ? (parts.join('\n') || ' ') : ''
    }

    function TurnSeal({ sessionId, seq, turn, locale, useChat, useMediaQuery }) {
      const language = languageOf(locale)
      const hint = language === 'zh' ? '彩蛋：点击再撒一次彩纸' : 'Delight: click to throw more confetti'
      const turnNumber = turnNumberOf(turn)
      const stampKey = useChat((snapshot) => stampKeyForReply(replyTextForTurn(snapshot, turnNumber), seq))
      const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
      const settings = useDelightSettings()
      const habits = useDelightHabits()

      if (!stampKey || settings.quiet || !settings.stamps) return null
      const words = TURN_STAMP_WORDS[language] || TURN_STAMP_WORDS.en
      let word = words[stampKey] || words.reviewed
      let tone = STAMP_TONES[stampKey] || 'classic'
      const fallback = STAMP_FALLBACK_KEYS.includes(stampKey)
      if (fallback) {
        const personal = resolvePersonalEgg(settings, habits)
        if (personal) {
          word = personal.badge[language] || personal.badge.zh
          tone = personal.tone
        }
      }

      if (reducedMotion || !settings.confetti) {
        return h(
          'span',
          {
            className: 'dshd-seal',
            'data-static': '',
            'data-tone': tone,
            role: 'img',
            'aria-label': word,
            title: word,
          },
          h('span', { 'aria-hidden': 'true' }, word),
        )
      }

      return h(
        'button',
        {
          type: 'button',
          className: 'dshd-seal',
          'data-tone': tone,
          title: hint,
          'aria-label': word + ' · ' + hint,
          onClick: () => {
            recordHabit('stampClick')
            celebration.replay(sessionId, seq)
          },
        },
        h('span', { 'aria-hidden': 'true' }, word),
      )
    }

    function ConfettiLayer({ burst, scale }) {
      const seed = Number(burst.id) || 1
      const factor = Number(scale) > 0 ? Number(scale) : 1
      return h(
        'div',
        { className: 'dshd-burst' },
        Array.from({ length: 18 }, (_, index) => {
          const value = (seed * 37 + index * 61 + 13) % 997
          const style = {
            '--dshd-x': ((value % 94) + 3) + 'vw',
            '--dshd-drift': ((((value * 13) % 19) - 9)) + 'vw',
            '--dshd-delay': Math.round((index % 5) * 55 * factor) + 'ms',
            '--dshd-dur': Math.round((1250 + ((value * 7) % 550)) * factor) + 'ms',
            '--dshd-spin': (((value * 29) % 900) + 360) + 'deg',
            '--dshd-color': CONFETTI_COLORS[(index + seed) % CONFETTI_COLORS.length],
          }
          return h('i', {
            key: index,
            className: 'dshd-confetti',
            'data-shape': ['bar', 'dot', 'bar', 'diamond'][index % 4],
            style,
          })
        }),
      )
    }

    function runtimePulseText(event, language) {
      if (!event) return ''
      if (event.kind === 'tool') {
        if (event.ok) return language === 'zh' ? '工具收工' : 'Tool wrapped'
        return language === 'zh' ? '工具翻车' : 'Tool tripped'
      }
      if (event.kind === 'status') {
        if (event.status === 'running') return language === 'zh' ? '运功中' : 'Working'
        return language === 'zh' ? '收功了' : 'Settled'
      }
      return ''
    }

    function consumeRuntimeSnapshot(lastSeq, data) {
      const seq = Number(data && data.seq) || 0
      if (lastSeq === null || seq < lastSeq) return { lastSeq: seq, fresh: [] }
      if (seq === lastSeq) return { lastSeq, fresh: [] }
      const recent = data && Array.isArray(data.recent) ? data.recent : []
      const fresh = recent.filter((event) => Number(event.seq) > lastSeq)
      if (fresh.length === 0 && data && data.last) fresh.push(data.last)
      return { lastSeq: seq, fresh: fresh.slice(-3) }
    }

    function runtimeEventMatchesSession(event, sessionId) {
      if (!event || !event.sessionId || !sessionId) return true
      return event.sessionId === sessionId
    }

    function FrameDelights({ locale }) {
      const settings = useDelightSettings()
      const [bursts, setBursts] = useState([])
      const [pulses, setPulses] = useState([])
      const timers = useRef(new Set())
      const serial = useRef(0)

      useEffect(() => {
        const unsubscribe = celebration.subscribe((event) => {
          if (currentSettings.quiet || !currentSettings.confetti) return
          const scale = durationScale(currentSettings)
          const id = (++serial.current) + '-' + event.id
          setBursts((previous) => [...previous.slice(-2), { id, event, scale }])
          const timer = window.setTimeout(() => {
            timers.current.delete(timer)
            setBursts((previous) => previous.filter((burst) => burst.id !== id))
          }, Math.round(1900 * scale))
          timers.current.add(timer)
        })
        return () => {
          unsubscribe()
          for (const timer of timers.current) window.clearTimeout(timer)
          timers.current.clear()
        }
      }, [])

      useEffect(() => {
        if (settings.quiet || !settings.pulses) return undefined
        let cancelled = false
        let pollTimer = null
        let lastSeq = null

        const addPulse = (event) => {
          if (currentSettings.quiet || !currentSettings.pulses) return
          if (!runtimeEventMatchesSession(event, activeSessionId)) return
          const baseLifetime = event && event.ok === false ? 6000 : 2400
          const lifetime = Math.round(baseLifetime * durationScale(currentSettings))
          const id = 'p' + (++serial.current)
          setPulses((previous) => [...previous.slice(-1), { id, event, lifetime }])
          const timer = window.setTimeout(() => {
            timers.current.delete(timer)
            setPulses((previous) => previous.filter((pulse) => pulse.id !== id))
          }, lifetime)
          timers.current.add(timer)
        }

        const poll = async () => {
          try {
            const response = await window.fetch(RUNTIME_PATH, { cache: 'no-store' })
            if (response.ok) {
              const data = await response.json()
              const snapshot = consumeRuntimeSnapshot(lastSeq, data)
              lastSeq = snapshot.lastSeq
              for (const event of snapshot.fresh) addPulse(event)
            }
          } catch {}
          if (!cancelled) pollTimer = window.setTimeout(poll, 700)
        }

        poll()
        return () => {
          cancelled = true
          if (pollTimer !== null) window.clearTimeout(pollTimer)
        }
      }, [settings.quiet, settings.pulses])

      if (settings.quiet || (bursts.length === 0 && pulses.length === 0)) return null
      const language = languageOf(locale)
      return h(
        Fragment,
        null,
        bursts.length > 0
          ? h(
            'div',
            { className: 'dshd-overlay', 'aria-hidden': 'true' },
            bursts.map((burst) => h(ConfettiLayer, { key: burst.id, burst: burst.event, scale: burst.scale })),
          )
          : null,
        pulses.length > 0
          ? h(
            'div',
            { className: 'dshd-pulses', role: 'status', 'aria-live': 'polite' },
            pulses.map((pulse) => h(
              'div',
              {
                key: pulse.id,
                className: 'dshd-pulse',
                'data-ok': String(pulse.event.ok !== false),
                style: { '--dshd-pulse-dur': (pulse.lifetime / 1000) + 's' },
              },
              h('span', { className: 'dshd-pulse-dot', 'aria-hidden': 'true' }),
              h('span', null, runtimePulseText(pulse.event, language)),
            )),
          )
          : null,
      )
    }

    function findComposerRoot() {
      const active = window.document.activeElement
      if (active && active.nodeType === 1) {
        const fromActive = active.closest('[data-composer-input]')
        if (fromActive && fromActive.getAttribute('contenteditable') === 'true') return fromActive
      }

      const roots = window.document.querySelectorAll('[data-composer-input]')
      for (const root of roots) {
        if (root.getAttribute('contenteditable') === 'true' && root.getClientRects().length > 0) return root
      }
      return roots.length === 1 ? roots[0] : null
    }

    function ComposerDelights({ useInput, useDocumentPortal, sessionId, locale }) {
      const input = useInput((state) => state)
      const Portal = useDocumentPortal()
      const settings = useDelightSettings()
      const [bursts, setBursts] = useState([])
      const sequence = useRef(0)
      const timers = useRef(new Set())
      const scan = useRef({ sessionId: null, initialized: false, signature: null })

      const draft = input && typeof input.draft === 'string' ? input.draft : ''
      const draftRev = input && typeof input.draftRev === 'number' ? input.draftRev : -1
      const enabled = !settings.quiet && settings.composer

      useEffect(() => {
        return () => {
          for (const timer of timers.current) window.clearTimeout(timer)
          timers.current.clear()
          const highlights = window.CSS && window.CSS.highlights
          if (highlights) for (const name of HIGHLIGHT_NAMES) highlights.delete(name)
        }
      }, [])

      useEffect(() => {
        let cancelled = false
        const state = scan.current

        if (state.sessionId !== sessionId) {
          state.sessionId = sessionId
          state.initialized = false
          state.signature = null
          const highlights = window.CSS && window.CSS.highlights
          if (highlights) for (const name of HIGHLIGHT_NAMES) highlights.delete(name)
          for (const timer of timers.current) window.clearTimeout(timer)
          timers.current.clear()
          setBursts([])
        }

        if (!enabled) {
          state.initialized = false
          state.signature = null
          for (const timer of timers.current) window.clearTimeout(timer)
          timers.current.clear()
          const highlights = window.CSS && window.CSS.highlights
          if (highlights) for (const name of HIGHLIGHT_NAMES) highlights.delete(name)
          setBursts((previous) => (previous.length > 0 ? [] : previous))
          return undefined
        }

        const frame = window.requestAnimationFrame(() => {
          if (cancelled) return
          const root = findComposerRoot()
          if (!root || !root.isConnected) return

          const projection = projectComposer(root)
          const hit = triggerAtEnd(projection.text, settings.customTrigger)

          if (!state.initialized) {
            state.initialized = true
            state.signature = hit ? hit.start + ':' + hit.token : null
            return
          }

          if (!hit) {
            state.signature = null
            if (projection.text.trim() === '') {
              for (const timer of timers.current) window.clearTimeout(timer)
              timers.current.clear()
              const highlights = window.CSS && window.CSS.highlights
              if (highlights) for (const name of HIGHLIGHT_NAMES) highlights.delete(name)
              setBursts((previous) => (previous.length > 0 ? [] : previous))
            }
            return
          }

          const signature = hit.start + ':' + hit.token
          if (state.signature === signature) return

          const measured = measureTrigger(projection, hit.start, hit.token)
          if (!measured) return
          state.signature = signature
          recordHabit('trigger', hit.kind)

          const id = ++sequence.current
          const personal = hit.kind === 'personal'
            ? { stamp: settings.customStamp || '我的彩蛋', tone: settings.customTone || 'classic' }
            : {}
          setBursts((previous) => [
            ...previous.filter((burst) => burst.kind !== hit.kind),
            { id, kind: hit.kind, token: hit.token, ...measured, ...personal },
          ])

          const highlightName = HIGHLIGHT_BY_KIND[hit.kind] || null
          let highlight = null
          if (highlightName) {
            const highlights = window.CSS && window.CSS.highlights
            const HighlightCtor = window.Highlight
            if (highlights && typeof HighlightCtor === 'function') {
              const range = rangeForProjection(projection, hit.start, projection.text.length)
              if (range) {
                highlight = new HighlightCtor(range)
                highlights.set(highlightName, highlight)
              }
            }
          }

          const timer = window.setTimeout(() => {
            timers.current.delete(timer)
            setBursts((previous) => previous.filter((burst) => burst.id !== id))
            if (highlight && highlightName) {
              const highlights = window.CSS && window.CSS.highlights
              if (highlights && highlights.get(highlightName) === highlight) highlights.delete(highlightName)
            }
          }, DURATION_MS + 80)
          timers.current.add(timer)
        })

        return () => {
          cancelled = true
          window.cancelAnimationFrame(frame)
        }
      }, [draft, draftRev, sessionId, enabled, settings.customTrigger, settings.customStamp, settings.customTone])

      const latest = bursts.length > 0 ? bursts[bursts.length - 1] : null
      const activeLocale = locale && typeof locale.getSnapshot === 'function'
        ? locale.getSnapshot().active
        : 'en'
      const language = /^zh/i.test(activeLocale || '') ? 'zh' : 'en'

      return h(
        Portal,
        null,
        h(
          Fragment,
          null,
          h('style', { 'data-dshc-style': '' }, CSS_TEXT),
          h(
            'div',
            { className: 'dshc-layer', 'aria-hidden': 'true' },
            bursts.map((burst) => h(BurstView, { key: burst.id, burst })),
          ),
          h(
            'div',
            {
              className: 'dshc-live',
              role: 'status',
              'aria-live': 'polite',
              'aria-atomic': 'true',
              lang: language === 'zh' ? 'zh-CN' : 'en',
            },
            latest ? DELIGHT_LABELS[language][latest.kind] : '',
          ),
        ),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        if (!visitRecorded) {
          visitRecorded = true
          recordHabit('visit')
        }
        ctx.slots.inject('conversation.input.overlay', () =>
          ctx.slots.register(
            {
              name: 'conversation.input.overlay',
              id: 'composer-trigger-delights',
              order: 50,
              label: 'Composer trigger delights',
            },
            (props) => h(ComposerDelights, { ...props, locale: ctx.locale }),
          ),
        )
        ctx.slots.inject('conversation.chat.turnTail', () =>
          ctx.slots.register(
            {
              name: 'conversation.chat.turnTail',
              id: 'turn-tail-delights',
              order: 25,
              label: 'Turn seal delights',
            },
            (props) => h(TurnSeal, { ...props, locale: ctx.locale }),
          ),
        )
        ctx.slots.inject('conversation.session.header.actions', () =>
          ctx.slots.register(
            {
              name: 'conversation.session.header.actions',
              id: 'session-fortune-delights',
              order: 30,
              label: 'Session fortune',
            },
            (props) => h(SessionFortune, { key: props.sessionId, ...props, locale: ctx.locale }),
          ),
        )
        ctx.slots.inject('conversation.input.right', () =>
          ctx.slots.register(
            {
              name: 'conversation.input.right',
              id: 'delights-settings',
              order: 70,
              label: 'Delight settings',
            },
            (props) => h(DelightsSettingsButton, { ...props, locale: ctx.locale }),
          ),
        )
        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register(
            {
              name: 'shell.overlay',
              id: 'frame-delights',
              order: 110,
              label: 'Frame confetti delights',
            },
            () => h(FrameDelights, { locale: ctx.locale }),
          ),
        )
      },
      __testing: {
        PLUGIN_VERSION,
        SETTINGS_STORAGE_KEY,
        DEFAULT_SETTINGS,
        sanitizeSettings,
        durationScale,
        stampKeyForReply,
        replyTextForTurn,
        TURN_STAMP_WORDS,
        STAMP_TONES,
        runtimePulseText,
        consumeRuntimeSnapshot,
        runtimeEventMatchesSession,
        personalTriggerAtEnd,
        triggerAtEnd,
        HABITS_STORAGE_KEY,
        PERSONAL_EGGS,
        isValidCustomTrigger,
        normalizeTriggerText,
        sanitizeHabits,
        getHabits: () => currentHabits,
        recordHabit,
        resetHabits: resetHabitStore,
        habitTotalTriggers,
        habitEveningCount,
        habitDayStreak,
        habitTopHour,
        habitTopTrigger,
        unlockedPersonalEggs,
        resolvePersonalEgg,
        SESSION_FORTUNES,
        SETTINGS_COPY,
        getSettings: () => currentSettings,
        updateSettings: updateDelightSettings,
        resetSettings: () => updateDelightSettings({ ...DEFAULT_SETTINGS }),
      },
    }
  },
})
