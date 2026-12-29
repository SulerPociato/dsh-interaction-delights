import test from 'node:test'
import assert from 'node:assert/strict'
import { composerHit, promptAtDraft } from '../src/prompts.js'
import { stories, createSequence } from '../src/skits.js'
import { createReactions } from '../src/reactions.js'
import { sanitizeSettings } from '../src/store.js'
import { canPlay } from '../src/cooldown.js'

const settings = sanitizeSettings({})
const match = (phrase) => composerHit(phrase, settings)

test('All ten stories accept one-draft repetitions, even with no separator', () => {
  assert.equal(Object.keys(stories).length, 10)
  for (const [key, { word, frames }] of Object.entries(stories)) {
    for (const join of ['', ' ', '，', '！？ ', '…', '　', '、', '; ']) {
      for (const count of [1, 2, 3, frames.length, frames.length + 2]) {
        const hit = match('  ' + Array(count).fill(word).join(join) + '。 ')
        assert.equal(hit.prompt, key)
        assert.equal(hit.count, count)
        assert.equal(hit.token, word)
        assert.equal(hit.start, 2)
        const cue = createSequence().next(key, 0, hit.count)
        assert.equal(cue.step, Math.min(count, frames.length))
        assert.equal(cue.caption, frames[cue.step - 1].caption)
      }
    }
  }
})

test('Six coding reactions respect phrase position and retain original range offsets', () => {
  for (const [text, key, count, token] of [
    ['不是我来做 是你来做 你来做 你来做 你来做', 'delegate', 4, '你来做'],
    ['  這次請你來做，接著測試', 'delegate', 1, '你來做'],
    ['等一下，等一下！先别提交', 'wait', 2, '等一下'],
    ['我是說，我是說顯卡', 'correct', 2, '我是說'],
    ['🐳 只看這個，懂了沒？你懂我意思嗎？你懂我意思么？', 'understand', 2, '你懂我意思嗎'],
    [' 說人話！说人话，别只给公式', 'plain', 2, '說人話'],
    ['no，我自己找吧。', 'search', 1, '我自己找吧'],
    ['你確定嗎，真的嗎？你確定嗎？', null],
    ['请继续 继续吧 繼續', 'go', 3, '请继续'],
    ['你确定吗？你確定？再确认一下！', 'sure', 3, '你确定吗'],
    ['深度思考，再深入一点', 'deep', 2, '深度思考'],
    ['等一下，我是说你来做', 'wait', 1, '等一下'],
  ]) {
    const hit = match(text)
    if (!key) { assert.equal(hit, null); continue }
    assert.equal(hit?.prompt, key, text)
    assert.equal(hit.count, count)
    assert.equal(hit.token, token)
    assert.equal(text.slice(hit.start, hit.start + token.length), hit.token)
  }
})

test('Single jokes, pasted content, negation, unrelated text and quoted phrases are excluded', () => {
  for (const text of [
    '不用你来做', '没让你来做', '不是让你来做！', '别再让你来做', '不需要由你來做',
    '你来做饭', 'const a_你来做', '"你来做"', '解释一下「你来做」', 'console.log("等一下")',
    '他说人话了吗', '我要等一下', '你说我是说错了吗', '我自己找吧台', '你懂我意思吗这句话',
    '回滚回滚', '谁说你确定吗你确定吗', '等一下\n等一下', '等一下\uFFFC', '你来做'.repeat(54),
  ]) assert.equal(promptAtDraft(text), null, text)
  assert.equal(match('等一下，我改完了，等一下').count, 1)
  assert.equal(match('你来做，我来检查，你来做').count, 1)
})

test('Preview, custom expressions, packs and legacy suffixes retain priority', () => {
  assert.equal(composerHit('说人话说人话', { ...settings, promptEggs: false }), null)
  const personal = { ...settings, customTrigger: '等一下', customStamp: '提醒' }
  assert.equal(composerHit('等一下 等一下', personal).kind, 'personal')
  assert.equal(composerHit('等一下等一下！', personal), null)
  const pack = { id: 'check', enabled: true, effects: [{ trigger: '你来做', effect: 'whale' }] }
  assert.equal(composerHit('你来做 你来做', { ...settings, packs: [pack] }).pack, 'check')
  assert.equal(composerHit('你来做，你来做！', { ...settings, packs: [pack] }), null)
  assert.equal(match('我是说，终于好了').kind, 'firework')
  assert.equal(match('说人话，又报错了').kind, 'bug')
  const preview = createSequence()
  const live = createSequence()
  preview.commit(preview.next('wait', 0), 0)
  assert.equal(preview.next('wait', 1).step, 2)
  assert.equal(live.next('wait', 1, 1).step, 1)
})

test('Pauses, punctuation, deletion and partial repetitions never double-count earlier copies', () => {
  for (const [key, story] of Object.entries(stories)) {
    const chain = createSequence()
    for (let n = 1; n <= story.frames.length; n++) {
      const at = 600 * n
      const cue = chain.next(key, at, n)
      assert.equal(cue.step, n)
      chain.commit(cue, at)
      assert.equal(chain.next(key, at + 1, n), null)
      assert.equal(chain.next(key, at + 3, 1), null)
    }
    assert.equal(chain.next(key, 8000, 11), null)
    chain.clearDraft()
    assert.equal(chain.next(key, 9000, 1).step, 1)
  }
})

test('New copies extend a 90-second chain and a draft can only reach the last scene once', () => {
  const chain = createSequence()
  const play = (key, now, count) => {
    const cue = chain.next(key, now, count)
    chain.commit(cue, now)
    return cue.step
  }
  assert.equal(play('delegate', 0, 2), 2)
  chain.clearDraft()
  assert.equal(play('delegate', 89999, 1), 3)
  assert.equal(play('delegate', 90001, 2), 4)
  assert.equal(chain.next('delegate', 91001, 3), null)
  chain.clearDraft()
  assert.equal(play('delegate', 92001, 2), 2)
  chain.clearDraft()
  assert.equal(play('delegate', 182001, 2), 2)
  assert.equal(play('search', 183000, 1), 1)
  assert.equal(play('delegate', 184000, 1), 1)
  chain.reset()
  assert.equal(play('delegate', 185000, 2), 2)
})

test('Cooldown gates playback, independent of repeat count. Unplayed cues never advance', () => {
  const recent = new Map()
  const chain = createSequence()
  function play(count, at) {
    const cue = chain.next('wait', at, count)
    if (!cue || !canPlay(recent, cue.key + ':' + cue.step, 3, at)) return false
    chain.commit(cue, at)
    return cue.step
  }
  assert.equal(play(1, 0), 1)
  assert.equal(play(2, 400), 2)
  assert.equal(play(3, 810), 3)
  chain.clearDraft()
  assert.equal(play(1, 1510), false)
  assert.equal(play(1, 3100), 1)
  assert.equal(recent.size, 3)
})

test('23 miniature props use only fixed vector shapes on both buddy and sticker', () => {
  const draw = createReactions((tag, attrs, ...children) => ({ tag, attrs, children }))
  const ids = new Set()
  for (const s of Object.values(stories).filter((s) => s.match)) {
    for (const f of s.frames) {
      ids.add(f.art)
      assert.equal(f.art, f.motion)
      const buddy = draw(f.motion, true)
      const sticker = draw(f.art, false)
      assert.ok(buddy.children[0])
      assert.ok(sticker.children[0])
      assert.match(buddy.attrs.transform, /^translate\(/)
      assert.equal(sticker.attrs.transform, undefined)
      assert.doesNotMatch(JSON.stringify([buddy, sticker]), /http|blob:|data:image|script|onClick/)
    }
  }
  assert.equal(ids.size, 23)
  assert.equal(draw('roll', true), null)
  assert.equal(draw('__proto__', false), null)
})
