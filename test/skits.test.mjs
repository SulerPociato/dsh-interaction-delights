import test from 'node:test'
import assert from 'node:assert/strict'
import { createSequence, idleCue, outfits, programmer, showTime, stories } from '../src/skits.js'
import { createActivity } from '../src/activity.js'
import { createCostume } from '../src/costumes.js'
import { createPromptArt } from '../src/prompt-art.js'
import { composerHit, promptAtDraft } from '../src/prompts.js'
import { sanitizeSettings } from '../src/store.js'
const h = (name, attrs, ...children) => ({ name, attrs, children })
const settings = sanitizeSettings({})
test('Each story advances after playback, loops and starts over at 90 seconds', () => {
  for (const [key, { word, frames }] of Object.entries(stories)) {
    assert.equal(composerHit(word, settings).prompt, key)
    const chain = createSequence()
    for (let i = 0; i < frames.length; i++) {
      const now = i * 4000
      const c = chain.next(key, now)
      assert.deepEqual(chain.next(key, now + 1), c)
      assert.equal(c.caption, frames[i].caption)
      assert.equal(c.step, i + 1)
      chain.commit(c, now)
    }
    const at = frames.length * 4000
    assert.equal(chain.next(key, at).step, 1)
    chain.commit(chain.next(key, at), at)
    assert.equal(chain.next(key, at + 89999).step, 2)
    assert.equal(chain.next(key, at + 90000).step, 1)
    assert.equal(chain.next(key, at - 1).step, 1)
    chain.commit(chain.next('roll', at + 5), at + 5)
    assert.equal(chain.next(key, at + 10).step, 1)
    chain.commit(chain.next(key, at + 11), at + 11)
    chain.reset()
    assert.equal(chain.next(key, at + 15).step, 1)
  }
})
test('Standalone jokes accept variants and punctuation and leave code and prose alone', () => {
  for (const [key, [word]] of Object.entries(programmer))
    assert.equal(composerHit(word, settings)?.prompt, key, word)
  for (const [phrase, key] of [
    ['你確定嗎？', 'sure'],
    ['最後改一次', 'final'],
    ['幫我回滾！', 'roll'],
    ['怎麼又報錯了', 'crash'],
    ['為什麼這麼慢？', 'slow'],
    ['這個需求很簡單', 'simple'],
    ['你又產生幻覺了', 'clones'],
    ['喵', 'cat'],
    ['汪', 'dog'],
    ['老闆來了', 'boss'],
    ['老闆走了', 'relax'],
    ['你是不是傻', 'phd'],
  ]) {
    const hit = promptAtDraft('  ' + phrase + '  ')
    assert.equal(hit.prompt, key, phrase)
    assert.equal(hit.start, 2)
    assert.ok(phrase.startsWith(hit.token))
  }
  for (const phrase of [
    '不要回滚',
    '回滚这个文件',
    '喵喵',
    'console.log("喵")',
    '喵\n汪',
    '解释一下最后改一次',
    '你确定吗，要不等等',
    '回滚\uFFFC',
  ])
    assert.equal(promptAtDraft(phrase), null, phrase)
  assert.equal(composerHit('又报错了', settings).kind, 'bug')
  assert.equal(composerHit('这下怎么又报错了', settings).kind, 'bug')
  assert.equal(composerHit('怎么又报错了', { ...settings, promptEggs: false }).kind, 'bug')
  assert.equal(composerHit('你确定吗', { ...settings, promptEggs: false }), null)
})
test('Custom phrases and packs outrank full skits, including the built-in bug suffix', () => {
  for (const word of ['怎么又报错了', '回滚', '最后改一次', '你确定吗']) {
    assert.equal(composerHit(word, { ...settings, customTrigger: word }).kind, 'personal')
    const pack = { id: 'demo', enabled: true, effects: [{ trigger: word, effect: 'whale' }] }
    assert.equal(composerHit(word, { ...settings, packs: [pack] }).pack, 'demo')
    assert.equal(composerHit(word + '！', { ...settings, packs: [pack] }), null)
  }
})
test('All scenes render offline SVG, bounded on narrow screens, with known costumes', () => {
  const old = globalThis.window
  const Art = createPromptArt(h)
  try {
    globalThis.window = { innerWidth: 265, innerHeight: 610 }
    const seq = createSequence()
    for (const key of [
      ...Object.keys(stories),
      ...Object.keys(programmer),
      'cat',
      'dog',
      'phd',
      'boss',
      'relax',
    ]) {
      const count = stories[key]?.frames.length || 1
      for (let i = 0; i < count; i++) {
        const c = seq.next(key, i)
        seq.commit(c, i)
        assert.ok(c.caption && c.art && c.motion)
        if (c.wear) assert.ok(Object.hasOwn(outfits, c.wear))
        assert.equal(showTime(c), 2450)
        const sticker = Art({
          burst: { prompt: key, ...c, lines: [{ left: 203, right: 235, top: 398, bottom: 418, height: 20 }] },
        })
        assert.ok(sticker.attrs.style.left + sticker.attrs.style.maxWidth <= 265)
        assert.ok(!JSON.stringify(sticker).includes('http'))
        assert.ok(sticker.children[0].children[0])
      }
    }
    assert.equal(showTime(seq.next('hello', 0)), 1540)
  } finally {
    globalThis.window = old
  }
})
test('Outfits keep old settings valid and render on the stock whale, custom sheet and single images', () => {
  for (const outfit of [undefined, 'toString', '__proto__', 'future', 3, {}])
    assert.equal(sanitizeSettings({ outfit }).outfit, 'none')
  for (const kind of Object.keys(outfits)) {
    assert.equal(sanitizeSettings({ outfit: kind }).outfit, kind)
    for (const layout of [null, 'sheet', 'single']) {
      const g = createCostume(h)({ kind, layout, typing: true })
      if (kind === 'none') assert.equal(g, null)
      else {
        assert.ok(g.children[0])
        assert.equal(g.attrs['data-costume'], kind)
      }
    }
  }
})
test('Real statuses, crew, approvals, quiet mode, disabled triggers and other sessions always win', () => {
  const c = { sessionId: 'test', motion: 'roll' }
  const check = (s = {}, id = 'test', state = 'idle', prop = null, crew = []) =>
    idleCue(c, id, { ...settings, ...s }, state, prop, crew)
  assert.equal(check(), c)
  for (const s of [{ quiet: true }, { companion: false }, { composer: false }, { promptEggs: false }])
    assert.equal(check(s), null)
  for (const driver of ['tool', 'thinking', 'done', 'fail', 'cancel'])
    assert.equal(check({}, 'test', driver), null)
  for (const prop of ['ask', 'approval', 'glasses', 'report'])
    assert.equal(check({}, 'test', 'idle', prop), null)
  assert.equal(check({}, 'other'), null)
  assert.equal(check({}, 'test', 'idle', null, [{}]), null)
})
test('Temporary costumes expire, cancel cleanly and carry no phrase or dialogue', () => {
  const tasks = new Map()
  let seq = 0
  const win = {
    document: { hidden: false },
    setTimeout(fn) {
      tasks.set(++seq, fn)
      return seq
    },
    clearTimeout(id) {
      tasks.delete(id)
    },
  }
  const a = createActivity(
    { useState: () => [0, () => {}], useEffect: () => {} },
    { getSettings: () => settings },
    win,
  )
  const read = () => a.useActivity().cue
  const play = () => a.trigger('s', 'prompt', createSequence().next('cat', 0), 2450)
  play()
  assert.deepEqual(read(), { sessionId: 's', serial: 1, motion: 'tilt', wear: 'ears' })
  a.cancelCue('other')
  assert.ok(read())
  play()
  assert.equal(tasks.size, 1)
  tasks.get(seq)()
  assert.equal(read(), null)
  play()
  a.reset()
  assert.equal(tasks.size, 0)
  assert.equal(read(), null)
  win.document.hidden = true
  play()
  assert.equal(read(), null)
})
