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
    const sameLine = lines.find(
      (line) => Math.abs((line.top + line.bottom) / 2 - middle) < Math.max(4, box.height * 0.4),
    )
    if (sameLine) {
      sameLine.left = Math.min(sameLine.left, box.left)
      sameLine.top = Math.min(sameLine.top, box.top)
      sameLine.right = Math.max(sameLine.right, box.right)
      sameLine.bottom = Math.max(sameLine.bottom, box.bottom)
      sameLine.width = sameLine.right - sameLine.left
      sameLine.height = sameLine.bottom - sameLine.top
    } else {
      lines.push({
        left: box.left,
        top: box.top,
        right: box.right,
        bottom: box.bottom,
        width: box.width,
        height: box.height,
      })
    }
  }

  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
    lines:
      lines.length > 0
        ? lines
        : [
            {
              left: rect.left,
              top: rect.top,
              right: rect.right,
              bottom: rect.bottom,
              width: rect.width,
              height: rect.height,
            },
          ],
    unit,
    glyphs,
  }
}

export { projectComposer, rangeForProjection, measureTrigger }
