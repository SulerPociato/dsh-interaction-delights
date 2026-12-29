import test from 'node:test'
import assert from 'node:assert/strict'
import { PROMPTS, composerHit, promptAtDraft, promptDelay, promptLine } from '../src/prompts.js'
import { createPromptArt } from '../src/prompt-art.js'
import { parsePack } from '../src/packs.js'
import { sanitizeSettings } from '../src/store.js'

test('Complete phrases and repeats respond promptly, including Traditional Chinese', () => {
  for (const text of ['你确定吗', '繼續', '你好！', '喵', '回滚', '你来做，你来做！', '等一下等一下，先看看']) {
    assert.equal(promptDelay(promptAtDraft(text)), 90, text)
  }
})

test('Openings leave a longer editing window without slowing down finished jokes', () => {
  for (const text of ['帮我写', '請幫我寫個測試', '等一下', '你来做', '说人话，我没听懂', '为什么']) {
    assert.equal(promptDelay(promptAtDraft(text)), 155, text)
  }
  assert.equal(promptDelay(promptAtDraft('为什么这么慢')), 90)
})

test('All Chinese prompts have an unambiguous match, two local captions and an illustration', () => {
  assert.equal(PROMPTS.filter((g) => !g.hidden).length, 12)
  const unique = new Set()
  const h = (name, attrs, ...children) => ({ name, attrs, children })
  const Art = createPromptArt(h)
  const old = globalThis.window
  try {
    globalThis.window = { innerWidth: 360, innerHeight: 670 }
    for (const { key, words, lines } of PROMPTS) {
      for (const word of words) {
        assert.ok(!unique.has(word), word)
        unique.add(word)
        assert.equal(promptAtDraft(word)?.prompt, key, word)
      }
      assert.equal(
        promptLine(key, () => 0),
        lines[0],
      )
      assert.equal(
        promptLine(key, () => 0.999),
        lines[1],
      )
      const sticker = Art({
        burst: {
          prompt: key,
          caption: lines[0],
          lines: [{ left: 312, right: 350, top: 400, bottom: 420, height: 20 }],
        },
      })
      assert.ok(sticker.attrs.style.left + sticker.attrs.style.maxWidth <= 360)
      assert.ok(!JSON.stringify(sticker).includes('http'))
    }
  } finally {
    globalThis.window = old
  }
})

test('Chinese prompts preserve exact offsets and use the longest applicable opening', () => {
  for (const [text, token, key] of [
    ['  請繼續！ ', '請繼續', 'go'],
    ['你好啊。', '你好啊', 'hello'],
    ['你是誰？', '你是誰', 'identity'],
    ['  請幫我寫幾行代碼', '請幫我寫', 'write'],
    ['请帮我翻译成英文', '请帮我翻译', 'translate'],
    ['寫一篇關於大海的文章', '寫一篇', 'write'],
    ['爲什麼天是藍的', '爲什麼', 'why'],
    ['用中文介紹一下', '用中文', 'han'],
    ['什麼是鯨魚', '什麼是', 'book'],
    ['你可以變成貓娘嗎？', '你可以變成貓娘嗎', 'cat'],
  ]) {
    const hit = promptAtDraft(text)
    assert.equal(hit?.prompt, key, text)
    assert.equal(hit.token, token)
    assert.equal(text.slice(hit.start, hit.start + token.length), token)
  }
})
test('No embedded short phrases, quoted text, pasted paragraphs, chips or long content', () => {
  for (const text of [
    '不要继续',
    '他说你好',
    '你好，帮我查一下',
    '“你是谁”',
    '中文件',
    '帮我写一行\n然后继续',
    '帮我写\uFFFC',
    '为什么' + '字'.repeat(200),
    'console.log("继续")',
    '谢谢你昨天的帮助',
    '',
  ]) {
    assert.equal(promptAtDraft(text), null, text)
  }
})
test('Prior triggers and personal packs override the new presets without invalidating them', () => {
  const manifest = parsePack({
    id: 'local.demo',
    name: 'Demo',
    license: 'MIT',
    author: 'Demo',
    version: '1.0.0',
    effects: [{ trigger: '继续', effect: 'whale' }],
  })
  const s = sanitizeSettings({
    customTrigger: '帮我写',
    customStamp: '旧设置',
    packs: [{ ...manifest, enabled: true }],
  })
  assert.ok(s.promptEggs)
  assert.equal(s.packs.length, 1)
  assert.equal(composerHit('继续', s).pack, manifest.id)
  assert.equal(composerHit('帮我写', s).kind, 'personal')
  assert.equal(composerHit('帮我写篇文章', s), null)
  assert.equal(composerHit('请帮我开工', s).kind, 'coffee')
  assert.equal(composerHit('你好', sanitizeSettings({ promptEggs: false })), null)
  assert.equal(composerHit('你好', sanitizeSettings({ promptEggs: 'bad' })).prompt, 'hello')
  assert.equal(
    composerHit('继续', sanitizeSettings({ packs: [{ ...manifest, enabled: false }] })).prompt,
    'go',
  )
})
