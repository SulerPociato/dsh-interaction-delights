import { effects } from './packs.js'
import { LICENSES } from './catalog.js'

export const emptyEffect = () => ({ trigger: '', effect: 'firework', lines: '', tone: 'blue' })
export function newForm(zh) {
  return {
    name: zh ? '我的彩蛋' : 'My pack',
    author: '',
    id: 'whale.' + Math.random().toString(36).slice(2, 10),
    license: 'MIT',
    version: '1.0.0',
    effects: [{ ...emptyEffect(), trigger: zh ? '小小胜利' : 'small win' }],
  }
}
const allLines = (item) => [...(item.stamp ? [item.stamp] : []), ...(item.captions || [])]
export function randomStamp(item, random = Math.random) {
  const lines = allLines(item)
  return lines.length ? lines[Math.floor(random() * lines.length)] : undefined
}
export function toForm(pack) {
  return {
    ...pack,
    effects: pack.effects.map((item) => ({
      trigger: item.trigger,
      effect: item.effect,
      lines: allLines(item).join('\n'),
      tone: item.tone || 'blue',
    })),
  }
}
export function toManifest(form) {
  const { id, name, author, version, license } = form
  return {
    id: id.trim(),
    name: name.trim(),
    author: author.trim(),
    version: version.trim(),
    license,
    effects: form.effects.map(({ trigger, effect, tone, lines }) => {
      const captions = lines
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
      const item = { trigger: trigger.trim(), effect }
      if (effect === 'personal') {
        item.stamp = captions.shift() || ''
        item.tone = tone
      }
      if (captions.length) Object.assign(item, { captions, tone })
      return item
    }),
  }
}
// Keep the shared catalog readable by 1.8 clients without changing local exports.
export function compatibleCopy(pack) {
  if (!pack.effects.some((e) => e.captions)) return pack
  return {
    ...pack,
    effects: pack.effects.map(({ trigger, effect, stamp, tone }) =>
      effect === 'personal' ? { trigger, effect, stamp, tone } : { trigger, effect },
    ),
  }
}
const names = {
  personal: ['文字印章', 'Stamp'],
  firework: ['烟花', 'Fireworks'],
  whale: ['鲸鱼', 'Whale'],
  coffee: ['咖啡', 'Coffee'],
  fish: ['小鱼', 'Fish'],
  ship: ['火箭', 'Rocket'],
  lamp: ['关灯', 'Lamp'],
  wrench: ['扳手', 'Wrench'],
  bug: ['小虫', 'Bug'],
  buoy: ['救生圈', 'Lifebuoy'],
  stop: ['喊停', 'Stop'],
  swarm: ['鼠标群', 'Cursors'],
  zerg: ['虫群', 'Swarm'],
  tokens: ['金币', 'Coins'],
  megacook: ['热气', 'Heat'],
  hallucinate: ['闪烁', 'Glitch'],
  window: ['窗口', 'Window'],
  eureka: ['灯泡', 'Light'],
  deja: ['回声', 'Echo'],
}
export function createDesigner({ createElement: h, useRef, useEffect }) {
  return function Designer({ zh, form, index, change, select, quiet, play, button }) {
    const t = (cn, en) => (zh ? cn : en)
    const row = form.effects[index]
    const items = form.effects
    const patch = (delta) => change({ ...form, ...delta })
    const update = (delta) => patch({ effects: items.map((e, i) => (i === index ? { ...e, ...delta } : e)) })
    const field = (label, props, options = null) =>
      h(
        'label',
        null,
        label,
        h(
          options ? 'select' : 'input',
          { className: 'dshg-input', 'aria-label': label, ...props },
          options ? options.map(([value, name]) => h('option', { value, key: value }, name)) : undefined,
        ),
      )
    const meta = (key, label, maxLength) =>
      field(label, { value: form[key], maxLength, onChange: (e) => patch({ [key]: e.target.value }) })
    const preview = useRef(null)
    const item = toManifest(form).effects[index]
    const lines = allLines(item)
    const invalid =
      lines.length > 6 ||
      lines.some((line) => Array.from(line).length > 12 || /[\p{Cc}\p{Cf}<>]/u.test(line)) ||
      (row.effect === 'personal' && !lines.length)
    const canPlay = !quiet && !invalid && !!item.trigger
    useEffect(() => {
      if (!canPlay) return
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
      const timer = setTimeout(() => {
        const el = preview.current
        if (!el || !el.isConnected || !el.getClientRects().length) return
        const box = el.getBoundingClientRect(),
          body = el.closest('.dshg-body')?.getBoundingClientRect()
        if (body && box.top >= body.top && box.bottom <= body.bottom) el.click()
      }, 460)
      return () => clearTimeout(timer)
    }, [index, row, canPlay])
    return h(
      'div',
      { className: 'dshg-design' },
      h(
        'div',
        { className: 'dshg-form-pair' },
        meta('name', t('彩蛋包名称', 'Pack name'), 30),
        field(t('作者署名', 'Author'), {
          value: form.author,
          placeholder: t('填写昵称', 'Your name'),
          maxLength: 32,
          onChange: (e) => patch({ author: e.target.value }),
        }),
      ),
      h(
        'details',
        { className: 'dshg-details' },
        h(
          'summary',
          null,
          t('发布信息', 'Publishing'),
          h('span', { className: 'dshg-row-hint' }, form.id + ' · ' + form.license),
        ),
        meta('id', t('包 ID（如 sea.breeze）', 'ID (e.g. sea.breeze)'), 48),
        h(
          'div',
          { className: 'dshg-form-pair' },
          meta('version', t('版本', 'Version'), 20),
          field(
            t('许可证', 'License'),
            { value: form.license, onChange: (e) => patch({ license: e.target.value }) },
            LICENSES.map((s) => [s, s]),
          ),
        ),
      ),
      h(
        'div',
        { className: 'dshg-design-card' },
        h(
          'div',
          { className: 'dshg-design-tabs' },
          items.map((e, i) =>
            button(String(i + 1), () => select(i), false, {
              key: i,
              'aria-pressed': index === i,
              'aria-label': t('效果 ', 'Effect ') + (i + 1),
              title: e.trigger,
            }),
          ),
          items.length < 12 &&
            button(t('＋ 新增', '+ Add'), () => {
              patch({ effects: [...items, emptyEffect()] })
              select(items.length)
            }),
          items.length > 1 &&
            button(t('删除此项', 'Delete'), () => {
              patch({ effects: items.filter((e, i) => i !== index) })
              select(Math.max(0, index - 1))
            }),
        ),
        h(
          'div',
          { className: 'dshg-form-pair' },
          field(t('触发词', 'Trigger'), {
            value: row.trigger,
            placeholder: t('如 小小胜利', 'e.g. small win'),
            maxLength: 24,
            onChange: (e) => update({ trigger: e.target.value }),
          }),
          field(
            t('动画效果', 'Effect'),
            { value: row.effect, onChange: (e) => update({ effect: e.target.value }) },
            [...effects].map((k) => [k, names[k][zh ? 0 : 1]]),
          ),
        ),
        h(
          'label',
          null,
          t('随机文案', 'Random captions'),
          h('textarea', {
            rows: 2,
            value: row.lines,
            className: 'dshg-input',
            onChange: (e) => update({ lines: e.target.value }),
            maxLength: 180,
            placeholder:
              row.effect === 'personal'
                ? t('至少填写一句', 'Enter one or more lines')
                : t('选填，每行一句，每次随机出现一句', 'Optional, one per line'),
          }),
        ),
        h(
          'div',
          { className: 'dshg-colors', role: 'group', 'aria-label': t('印章样式', 'Stamp style') },
          ['classic', 'blue', 'green', 'amber'].map((tone, i) =>
            h(
              'button',
              {
                type: 'button',
                key: tone,
                'data-tone': tone,
                className: 'dshg-egg-badge',
                'aria-pressed': tone === row.tone,
                onClick: () => update({ tone }),
              },
              (zh ? ['朱砂', '海蓝', '松绿', '琥珀'] : ['Red', 'Blue', 'Green', 'Amber'])[i],
            ),
          ),
        ),
        h(
          'div',
          { className: 'dshg-row-hint', 'data-invalid': invalid },
          t(
            '最多 6 句，每句 12 字。文字印章至少填一句。',
            'Up to 6 lines of 12 characters. Stamps need a line.',
          ),
        ),
        h(
          'button',
          {
            ref: preview,
            type: 'button',
            className: 'dshg-live-preview',
            disabled: !canPlay,
            onClick: (e) => play(e, item),
            'aria-label': t('试播当前效果', 'Play current effect'),
          },
          h('strong', null, item.trigger || t('请输入触发词', 'Enter a trigger')),
          h('span', null, quiet ? t('暂停', 'Paused') : t('▷ 试播', '▷ Play')),
        ),
      ),
    )
  }
}
