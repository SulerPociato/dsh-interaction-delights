import { skitKey, stories, storyWords } from './skits.js'
import { triggerAtEnd } from './triggers.js'

// Common short messages and openings from a sample of WildChat-Chinese.
// Only curated forms and our own artwork/captions ship with the plugin.
export const PROMPTS = [
  { key: 'hello', words: ['你好', '你好啊', '你好呀', '您好'], lines: ['你好，冒个泡', '今天也在呀'] },
  { key: 'identity', words: ['你是谁', '你叫什么名字'], lines: ['我是你的搭档', '小鲸鱼，来报到'] },
  {
    key: 'go',
    words: ['继续', '请继续', '继续写', '请继续写', '接着写', '继续吧'],
    lines: ['小船接着开', '下一站，深海'],
  },
  {
    key: 'again',
    words: ['换一个', '再换一个', '再换一篇', '重新生成', '再来一个'],
    lines: ['再翻一张', '换条航线'],
  },
  { key: 'thanks', words: ['谢谢你', '谢谢', '多谢', '非常感谢'], lines: ['收到一颗心', '不客气呀'] },
  {
    key: 'write',
    words: ['帮我写', '写一篇', '写一个', '请写一篇', '请写一个', '请帮我写', '可以帮我写', '写一段'],
    opening: true,
    lines: ['笔尖有浪花', '墨水加满'],
  },
  {
    key: 'han',
    words: ['用中文', '说中文', '请用中文', '中文交流', '中文', '请说中文'],
    opening: true,
    lines: ['中文频道', '字里有海'],
  },
  { key: 'why', words: ['为什么', '请问为什么'], opening: true, lines: ['灵光一闪', '往深处想想'] },
  { key: 'help', words: ['请帮我', '可以帮我'], opening: true, lines: ['搭把鳍', '我来搭把手'] },
  {
    key: 'book',
    words: ['什么是', '介绍一下', '请介绍一下', '请问什么是'],
    opening: true,
    lines: ['翻开小百科', '潜入知识海'],
  },
  {
    key: 'role',
    words: ['假设你是', '假如你是', '你是一名', '你是一个'],
    opening: true,
    lines: ['好戏开场', '角色就位'],
  },
  {
    key: 'translate',
    words: ['中文翻译', '翻译成中文', '翻译成英文', '帮我翻译', '请帮我翻译', '翻译一下', '请翻译', '翻译'],
    opening: true,
    lines: ['换个说法', '跨海传话'],
  },
  { key: 'cat', words: ['你可以变成猫娘吗'], hidden: true, lines: ['喵？我是鲸呀', '借了两只猫耳'] },
]

const variants = new Map(
  [
    '誰谁',
    '麼么',
    '繼继',
    '續续',
    '請请',
    '寫写',
    '個个',
    '換换',
    '來来',
    '謝谢',
    '幫帮',
    '說说',
    '為为',
    '爲为',
    '問问',
    '紹绍',
    '設设',
    '譯译',
    '嗎吗',
    '變变',
    '貓猫',
    '誤误',
    '發发',
    '別别',
    '著着',
    '確确',
    '認认',
    '後后',
    '潛潜',
    '點点',
    '進进',
    '錯错',
    '報报',
    '動动',
    '碼码',
    '滾滚',
    '刪删',
    '庫库',
    '還还',
    '優优',
    '簡简',
    '單单',
    '產产',
    '覺觉',
    '闆板',
    '這这',
    '應应',
    '過过',
    '話话',
    '讓让',
    '給给',
    '該该',
    '沒没',
    '須须',
  ].map((pair) => [pair[0], pair[1]]),
)
const standalone = new Set(['中文', '说中文', '中文交流', '请说中文'])
const expressions = PROMPTS.flatMap((group) => group.words.map((word) => ({ word, group }))).sort(
  (a, b) => b.word.length - a.word.length,
)
const ending = /[。！？!?,.，…~～：:、；;]+$/u
// Fixed vocabulary only. Count adjacent copies and punctuation-separated runs,
// never separate mentions in a paragraph. Keep original offsets for DOM ranges.
const runs = Object.entries(stories).map(([key, story]) => {
  const words = key === 'go' ? PROMPTS.find((p) => p.key === key).words : storyWords(key)
  const form = '(?:' + [...words].sort((a, b) => b.length - a.length).join('|') + ')'
  const repeats = new RegExp(form + '(?:[\\s，。！？：；、…～,.!?:;~]*' + form + ')*', 'gu')
  return { key, match: story.match, repeats, word: new RegExp(form, 'gu') }
})
function isHandoff(text, start, end) {
  const before = text.slice(0, start).trimEnd()
  const after = text.slice(end)
  // Protect quoted examples, identifiers and negative instructions.
  if (/[\w./\\=]$/u.test(before) || /^[\w./\\=]/u.test(after)) return false
  if (/(?:不|没|别|无需|无须|禁止|不用|不需要|不要|不想|不该|不必|不希望|不是|没有)(?:再|让|由|请|是|交给|需要|叫|要|想|能|用|给|就|该|得|劳烦|\s)*$/u.test(before)) return false
  if (before && after && !/[，。！？：；、…,.!?:;~\s是由让请给该归交到次就]$/u.test(text[start - 1])) return false
  return !/^[饭菜梦客人秀题]/u.test(after)
}
function storyRun(text) {
  if (/[\x60“”「」『』"'《》<>]|https?:\/\/|=>/u.test(text)) return null
  let first = null
  for (const { key, match, repeats, word } of runs) {
    for (const found of text.matchAll(repeats)) {
      const start = found.index
      const end = start + found[0].length
      if (!match && (start || end !== text.length)) continue
      if (match === 'opening' && start) continue
      if (match === 'ending' && end !== text.length) continue
      if (match === 'handoff' && !isHandoff(text, start, end)) continue
      if (first && first.start <= start) break
      const copies = found[0].match(word)
      first = { prompt: key, start, length: copies[0].length, count: copies.length }
      if (!start) return first
      break
    }
  }
  return first
}
export function promptAtDraft(text) {
  if (text.length > 160 || /[\r\n\uFFFC]/.test(text)) return null
  const plain = text.trim().replace(ending, '').trimEnd()
  if (!plain) return null
  const beginning = Array.from(plain, (c) => variants.get(c) || c).join('')
  const exact = skitKey(beginning)
  const story = exact ? null : storyRun(beginning)
  if (exact || story)
    return {
      kind: 'prompt',
      prompt: exact || story.prompt,
      start: text.length - text.trimStart().length + (story?.start || 0),
      token: story ? plain.slice(story.start, story.start + story.length) : plain,
      more: !!story && story.start + story.length < plain.length,
      count: story?.count || (Object.hasOwn(stories, exact) ? 1 : undefined),
    }
  for (const { word, group } of expressions) {
    if (!beginning.startsWith(word)) continue
    const more = plain.length > word.length
    if (more && (!group.opening || standalone.has(word))) continue
    return {
      kind: 'prompt',
      prompt: group.key,
      start: text.length - text.trimStart().length,
      token: plain.slice(0, word.length),
      more,
    }
  }
  return null
}

// Keep existing pack validation and user-defined triggers independent of
// built-in prompts. Recheck the matched word for punctuation and longer drafts.
export function composerHit(text, settings) {
  const old = triggerAtEnd(text, settings.customTrigger, settings.packs)
  if (!settings.promptEggs || (old && old.kind !== 'bug')) return old
  const hit = promptAtDraft(text)
  if (!hit || (old && hit.prompt !== 'crash')) return old
  // Only the full joke can outrank the shorter built-in bug suffix.
  if (hit.prompt === 'crash') {
    const override = triggerAtEnd(hit.token, settings.customTrigger, settings.packs, {})
    return override ? (hit.token === text ? override : null) : hit
  }
  return triggerAtEnd(hit.token, settings.customTrigger, settings.packs) ? old : hit
}
// Let a sentence opening settle before showing a sticker. A repeated phrase
// already identifies the scene, even when it starts a longer request.
const openings = new Set(PROMPTS.filter((group) => group.opening).map((group) => group.key))
export function promptDelay(hit) {
  if (hit.count > 1) return 90
  const match = stories[hit.prompt]?.match
  return hit.more || openings.has(hit.prompt) || match === 'opening' || match === 'handoff' ? 155 : 90
}

export function promptLine(key, random = Math.random) {
  const lines = PROMPTS.find((group) => group.key === key)?.lines
  return lines?.[Math.floor(random() * lines.length)] || ''
}
