import { PERSONAL_EGGS, unlockedPersonalEggs, resolvePersonalEgg } from './habits.js'
import { stampKeyForReply, STAMP_TONES, TURN_STAMP_WORDS } from './stamps.js'

export function createGallery({ createElement: h, useState }, { updateDelightSettings }) {
  return function Gallery({ settings, habits, language, copy }) {
    const zh = language === 'zh'
    const [sample, setSample] = useState('')
    const stamp = stampKeyForReply(sample.trim(), 0)
    const unlocked = unlockedPersonalEggs(habits)
    const active = resolvePersonalEgg(settings, habits)
    const card = (egg) => {
      const found = unlocked.includes(egg)
      const equipped = active === egg
      const hidden = !found && egg.rarity === 'secret'
      const name = hidden ? (zh ? '隐藏成就' : 'Secret stamp') : egg.name[language]
      const hint = hidden ? (zh ? '试试组合触发词' : 'Try a combination') : egg.hint[language]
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
        h('span', { className: 'dshg-egg-badge', 'data-tone': egg.tone }, hidden ? '？' : egg.badge[language]),
        h('span', { className: 'dshg-egg-hint' }, equipped ? '✓ ' + copy.equipped : found ? copy.unlocked : hint),
      )
    }
    return h(
      'div',
      { className: 'dshg-gallery' },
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
      h(
        'p',
        { className: 'dshg-row-hint' },
        settings.trackHabits
          ? copy.equipHint
          : zh
            ? '在「我的彩蛋」开启本地统计后可继续解锁。已解锁的章仍可使用。'
            : 'Enable local tracking in My eggs to unlock more. Your existing stamps remain available.',
      ),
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
      h('div', { className: 'dshg-eggs' }, PERSONAL_EGGS.map(card)),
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
