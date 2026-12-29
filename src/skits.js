// Only fixed scene ids, local playback state and timestamps. No draft storage.
export const outfits = {
  none: ['原样', 'Original'],
  ears: ['猫耳', 'Cat ears'],
  dog: ['狗耳', 'Puppy ears'],
  shades: ['墨镜', 'Shades'],
  hardhat: ['安全帽', 'Hard hat'],
  mask: ['潜水镜', 'Goggles'],
  cap: ['博士帽', 'Cap'],
}

const scene = (caption, art, motion, wear) => ({ caption, art, motion, wear })
// Each of these miniatures plays on the sticker and on the idle companion.
// The activity bus only needs the fixed motion id, never any matched text.
const beat = (caption, motion, wear) => scene(caption, motion, motion, wear)
export const stories = {
  sure: {
    word: '你确定吗',
    frames: [
      scene('嗯！', 'check', 'nod'),
      scene('应该……', 'sweat', 'shiver'),
      scene('容我翻翻书', 'book', 'study'),
      scene('我重新组织一下语言', 'helmet', 'duck', 'hardhat'),
      scene('本鲸暂不接受采访', 'box', 'hide'),
    ],
  },
  final: {
    word: '最后改一次',
    frames: [
      scene('好的！', 'write', 'nod'),
      scene('最后一次.jpg', 'picture', 'tilt'),
      scene('最终版_v3', 'file', 'study'),
      scene('最终版_v4_真的最后', 'stack', 'shiver'),
      scene('最终版_v5_打死不改', 'pile', 'duck', 'hardhat'),
      scene('辞职信，最终版', 'letter', 'quit'),
    ],
  },
  go: {
    word: '继续',
    frames: [
      scene('小船接着开', 'go', 'rock'),
      scene('装上小马达', 'motor', 'shiver'),
      scene('换快艇！', 'speed', 'rush', 'shades'),
      scene('潜艇就位', 'sub', 'dive', 'mask'),
      scene('出发，星辰大海！', 'rocket', 'launch'),
    ],
  },
  deep: {
    word: '深度思考',
    frames: [
      scene('深度增加了', 'reef', 'dive', 'mask'),
      scene('水压有点大', 'sub', 'dive', 'mask'),
      scene('咦，发光水母！', 'jelly', 'rock', 'mask'),
      scene('谁的触手？', 'squid', 'shiver', 'mask'),
      scene('到马里亚纳海沟了，还要多深？', 'sign', 'surface', 'mask'),
    ],
  },
  delegate: {
    word: '你来做',
    match: 'handoff',
    frames: [
      beat('好嘞！', 'takeKeys'),
      beat('哦，我来。', 'returnKeys'),
      beat('明白，主语是我', 'tapKeys', 'hardhat'),
      beat('已排除您本人', 'smokeKeys', 'hardhat'),
    ],
  },
  wait: {
    word: '等一下',
    match: 'opening',
    frames: [
      beat('帽子还在往前', 'brake', 'hardhat'),
      beat('尾巴也刹住了', 'skid', 'hardhat'),
      beat('这回下锚了', 'park'),
    ],
  },
  correct: {
    word: '我是说',
    match: 'opening',
    frames: [
      beat('刚才那页折个角', 'tug'),
      beat('倒回上一个逗号', 'rewind'),
      beat('这次钉在正题上', 'pin'),
    ],
  },
  understand: {
    word: '你懂我意思吗',
    aliases: ['你懂我意思么'],
    match: 'ending',
    frames: [
      beat('懂了！', 'compass'),
      beat('大概懂了……', 'doubt'),
      beat('点头是会的', 'map'),
      beat('原来北边在上面', 'turnMap'),
      beat('地图怎么又反了', 'lost'),
    ],
  },
  plain: {
    word: '说人话',
    match: 'opening',
    frames: [
      beat('长话短鲸', 'squeeze'),
      beat('我再对折一下', 'fold'),
      beat('省下的字养鱼', 'origami'),
      beat('嗯。', 'period'),
      beat('……', 'dots'),
    ],
  },
  search: {
    word: '我自己找吧',
    match: 'ending',
    frames: [
      beat('那我照着。', 'torch'),
      beat('线索在这边？', 'trace'),
      beat('给你留盏灯', 'lightStar'),
    ],
  },
}
export const programmer = {
  crash: ['怎么又报错了', scene('注意落锅', 'pan', 'duck', 'hardhat')],
  diff: ['你改了什么', scene('我可以解释', 'tool', 'hideTool')],
  ghost: ['之前明明能用', scene('它曾经活过', 'ghost', 'shiver')],
  hands: ['不要动我的代码', scene('我没碰！', 'hands', 'hands')],
  rewrite: ['全部重写', scene('这里没我的位置了', 'case', 'quit')],
  roll: ['回滚', scene('滚完了', 'roll', 'roll')],
  escape: ['删库跑路', scene('护照带了吗？', 'case', 'rush', 'shades')],
  slow: ['为什么这么慢', scene('涡轮增压中', 'rocket', 'launch')],
  simple: ['这个需求很简单', scene('这句话我听过', 'tank', 'dive', 'mask')],
  clones: ['你又产生幻觉了', scene('哪个我？', 'ghost', 'echo')],
  polish: ['帮我优化一下', scene('物理优化中', 'keyboard', 'polish')],
  missing: ['我代码呢', scene('你先别急', 'fish', 'fish')],
}
const secret = {
  cat: ['喵', scene('喵？我是鲸呀', 'cat', 'tilt', 'ears')],
  dog: ['汪', scene('汪！尾巴都摇了', 'dog', 'rock', 'dog')],
  boss: ['老板来了', scene('一直在忙！', 'keyboard', 'study')],
  relax: ['老板走了', scene('放松一下', 'drink', 'rock', 'shades')],
  phd: ['你是不是傻', scene('请尊重我的学历', 'book', 'tilt', 'cap')],
}
const names = new Map([
  ...Object.entries(stories).map(([key, s]) => [s.word, key]),
  ...Object.entries(stories).flatMap(([key, s]) => (s.aliases || []).map((word) => [word, key])),
  ...Object.entries({ ...programmer, ...secret }).map(([key, [word]]) => [word, key]),
  ['再深入一点', 'deep'],
  ['你确定', 'sure'],
  ['再确认一下', 'sure'],
  ['怎么又出错了', 'crash'],
  ['不要动我代码', 'hands'],
  ['回滚一下', 'roll'],
  ['帮我回滚', 'roll'],
  ['我的代码呢', 'missing'],
])
export const skitKey = (phrase) => names.get(phrase)
export const storyWords = (key) => [...names].filter(([, id]) => id === key).map(([word]) => word)
export function createSequence() {
  let last = null
  function next(key, now, count) {
    const frames = Object.hasOwn(stories, key) ? stories[key].frames : null
    if (!frames) return { key, step: 1, ...(programmer[key] || secret[key])?.[1] }
    const fresh = last?.key === key && now >= last.at && now - last.at < 90000
    // A pause halfway through typing "A A A" may already have played A.
    // Count only the added copies. Editing punctuation or deleting a copy
    // must not advance a story. Only a new draft can loop past the finale.
    const within = fresh && count && last.count
    if (within && (count <= last.count || last.step === frames.length)) return null
    const offset = within ? last.step - last.count : fresh ? last.step % frames.length : 0
    const step = Math.min(frames.length, offset + (count || 1))
    return { key, step, total: frames.length, count, ...frames[step - 1] }
  }
  return {
    next,
    commit(cue, at) {
      last = cue?.total ? { key: cue.key, step: cue.step, at, count: cue.count } : null
    },
    clearDraft() {
      if (last) last.count = undefined
    },
    reset() {
      last = null
    },
  }
}
export function idleCue(cue, id, settings, driver, prop, members) {
  if (
    !cue ||
    cue.sessionId !== id ||
    !settings.companion ||
    !settings.composer ||
    !settings.promptEggs ||
    settings.quiet
  )
    return null
  if (driver !== 'idle' || prop || members.length) return null
  return cue
}
export const showTime = (cue) => (cue?.motion ? 2450 : 1540)
