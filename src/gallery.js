import { growthEggs, coffeeProgress } from './growth.js'
import { PERSONAL_EGGS, unlockedPersonalEggs, resolvePersonalEgg } from './habits.js'
import { stampKeyForReply, STAMP_TONES, TURN_STAMP_WORDS } from './stamps.js'

export function createGallery({ createElement: h, useState }, { updateDelightSettings }) {
  return function Gallery({ settings, habits, language, copy }) {
    const zh = language === 'zh'
    const [sample, setSample] = useState('')
    const stamp = stampKeyForReply(sample.trim(), 0)
    const unlocked = unlockedPersonalEggs(habits)
    const active = resolvePersonalEgg(settings, habits)
    const earned = habits.journal.earned
    const dated = growthEggs.slice().sort((a, b) => (earned[b.id] || '').localeCompare(earned[a.id] || ''))
    const count = dated.filter((egg) => earned[egg.id]).length
    const card = (egg) => {
      const found = unlocked.includes(egg)
      const equipped = active === egg
      const hidden = !found && egg.rarity === 'secret'
      const name = hidden ? (zh ? '隐藏成就' : 'Secret stamp') : egg.name[language]
      const hint =
        hidden && !growthEggs.includes(egg)
          ? zh
            ? '试试组合触发词'
            : 'Try a combination'
          : egg.hint[language]
      const date = earned[egg.id]
      const progress =
        egg.id === 'angler'
          ? Math.min(100, habits.triggers.fish || 0) + ' / 100'
          : egg.id === 'caffeine'
            ? coffeeProgress(habits.journal) + ' / 5'
            : egg.id === 'harbor' && habits.journal.pending.length
              ? zh
                ? '等待收录'
                : 'Pending'
              : ''
      return h(
        'button',
        {
          key: egg.id,
          type: 'button',
          className: 'dshg-egg',
          disabled: !found,
          'data-unlocked': found,
          'data-equipped': equipped,
          'data-rarity': egg.rarity || 'normal',
          'aria-pressed': equipped,
          title: hint,
          onClick: () => updateDelightSettings({ favoriteEgg: egg.id }),
        },
        h(
          'span',
          { className: 'dshg-card-head' },
          name,
          egg.rarity
            ? h(
                'span',
                { className: 'dshg-rarity' },
                egg.rarity === 'rare' ? (zh ? '稀有' : 'Rare') : zh ? '隐藏' : 'Secret',
              )
            : null,
        ),
        h(
          'span',
          { className: 'dshg-egg-badge', 'data-tone': egg.tone },
          hidden ? '？' : egg.badge[language],
        ),
        !found && progress && h('span', { className: 'dshg-journal-count' }, progress),
        h(
          'span',
          { className: 'dshg-egg-hint' },
          date && date + ' · ',
          equipped ? '✓ ' + copy.equipped : found ? copy.unlocked : hint,
        ),
      )
    }
    return h(
      'div',
      { className: 'dshg-gallery' },
      h(
        'section',
        { className: 'dshg-journal' },
        h(
          'div',
          { className: 'dshg-night' },
          h(
            'svg',
            { viewBox: '0 0 150 66', 'aria-hidden': true },
            h('path', { d: 'M0 49Q35 29 78 47T158 27V76H0Z', fill: '#68c5e9', opacity: 0.34 }),
            h('path', { d: 'M0 52Q34 62 73 48T157 51V76H0Z', fill: '#a7f6ec', opacity: 0.42 }),
            h('path', {
              d: 'M15 35L38 22L59 29L80 12L104 26L128 17',
              fill: 'none',
              stroke: '#bde9ff',
              strokeDasharray: '3 3',
            }),
            [
              [15, 35],
              [38, 22],
              [59, 29],
              [80, 12],
              [104, 26],
              [128, 17],
            ].map(([x, y], i) =>
              h('path', {
                key: i,
                transform: 'translate(' + x + ' ' + y + ')',
                d: 'M0 -7Q1 -1 6 0Q1 1 0 7Q-1 1 -6 0Q-1 -1 0 -7Z',
                fill: i < count ? '#ffe691' : '#c8eaff',
                opacity: i < count ? 1 : 0.55,
              }),
            ),
          ),
          h('strong', null, zh ? '鲸鱼成长日记' : 'Whale diary'),
          h('span', null, (zh ? '航行印章  ' : 'Voyage stamps  ') + count + ' / 6'),
        ),
        h(
          'p',
          { className: 'dshg-row-hint' },
          !settings.trackHabits
            ? zh
              ? '开启上方习惯统计后开始记录。'
              : 'Enable habit tracking above to start.'
            : zh
              ? '点已解锁的章用作回响章。按日期出的小票会印上本期新章。'
              : 'Pick an unlocked stamp. Dated receipts feature a new stamp from that period.',
        ),
        h('div', { className: 'dshg-eggs' }, dated.map(card)),
      ),

      h(
        'div',
        { className: 'dshg-card-head' },
        zh ? '我的回响章' : 'Signature stamps',
        h('span', null, unlocked.length + ' / ' + PERSONAL_EGGS.length),
      ),
      h('progress', {
        className: 'dshg-progress',
        value: unlocked.length,
        max: PERSONAL_EGGS.length,
        'aria-label': copy.unlockedTitle,
      }),
      unlocked.length > 0 && h('p', { className: 'dshg-row-hint' }, copy.equipHint),
      h(
        'div',
        { className: 'dshg-trial' },
        h('input', {
          className: 'dshg-input',
          value: sample,
          maxLength: 500,
          'aria-label': zh ? '本地试盖' : 'Stamp preview',
          placeholder: zh ? '输入一句回复试盖，不会发送或保存' : 'Try a reply locally. Nothing is saved.',
          onChange: (e) => setSample(e.target.value),
        }),
        h(
          'output',
          { 'aria-live': 'polite', className: 'dshg-egg-badge', 'data-tone': STAMP_TONES[stamp] },
          stamp && TURN_STAMP_WORDS[language][stamp],
        ),
      ),
      h(
        'div',
        { className: 'dshg-eggs' },
        PERSONAL_EGGS.filter((egg) => !growthEggs.includes(egg)).map(card),
      ),
      h('h3', { className: 'dshg-group-title' }, zh ? '回复印章' : 'Reply stamps'),
      h(
        'div',
        { className: 'dshg-outcomes' },
        Object.entries(TURN_STAMP_WORDS[language]).map(([key, word]) =>
          h('span', { key, className: 'dshg-egg-badge', 'data-tone': STAMP_TONES[key] }, word),
        ),
      ),
      h(
        'p',
        { className: 'dshg-row-hint' },
        zh
          ? '回复印章按文本推断，测试结论请以实际输出为准。'
          : 'Reply stamps use text cues. Refer to the test output for results.',
      ),
    )
  }
}
