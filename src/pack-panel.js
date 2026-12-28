import example from '../packs/desk.json'
import { MAX_BYTES, parsePack } from './packs.js'
import { DELIGHT_LABELS } from './locale.js'

function download({ enabled, ...pack }) {
  const file = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = pack.id + '.json'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function createPackPanel({ createElement: h, useState, useRef }, { updateDelightSettings }, SettingSwitch) {
  return function PackPanel({ language, settings }) {
    const zh = language === 'zh'
    const [preview, setPreview] = useState(null)
    const [error, setError] = useState('')
    const input = useRef(null)
    const { packs, customTrigger } = settings
    const reasons = zh
      ? {
          invalid: '请检查 JSON 格式、必填字段和效果名称。',
          duplicate: '此包已安装，更新前请先移除旧版。',
          conflict: '触发词与内置词、专属词或其他彩蛋包冲突。',
          limit: '最多安装 8 个包。',
          size: '文件不能超过 16 KB。',
        }
      : {
          invalid: 'Check the JSON, required fields and effect names.',
          duplicate: 'Already installed. Remove the old version before updating.',
          conflict: 'A trigger conflicts with another trigger.',
          limit: 'Up to 8 packs.',
          size: 'File exceeds 16 KB.',
        }
    function update(next) {
      updateDelightSettings({ packs: next })
      setPreview(null)
      setError('')
    }
    function inspect(raw) {
      setError('')
      try {
        setPreview(parsePack(raw, packs, customTrigger))
      } catch (e) {
        setPreview(null)
        setError(reasons[e.message] || reasons.invalid)
      }
    }
    async function read(event) {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (!file) return
      setPreview(null)
      if (file.size > MAX_BYTES) return setError(reasons.size)
      try {
        inspect(JSON.parse(await file.text()))
      } catch {
        setError(reasons.invalid)
      }
    }
    const button = (name, onClick, primary = false) =>
      h(
        'button',
        {
          type: 'button',
          className: primary ? 'dshg-save' : 'dshg-reset',
          onClick,
        },
        name,
      )
    function card(pack, pending) {
      return h(
        'section',
        { className: 'dshg-profile dshg-pack', key: pack.id },
        h(
          'div',
          { className: 'dshg-card-head' },
          pack.name,
          pending
            ? h('span', { className: 'dshg-rarity' }, zh ? '预览' : 'Preview')
            : h(SettingSwitch, {
                label: pack.name,
                checked: pack.enabled,
                onChange: (enabled) => update(packs.map((p) => (p.id === pack.id ? { ...p, enabled } : p))),
              }),
        ),
        h('div', { className: 'dshg-row-hint' }, [pack.author, 'v' + pack.version, pack.license].join('  ·  ')),
        pack.effects.map((item) =>
          h(
            'div',
            { className: 'dshg-pack-effect', key: item.trigger },
            h('strong', null, item.trigger),
            item.effect === 'personal'
              ? h('span', { className: 'dshg-egg-badge', 'data-tone': item.tone }, item.stamp)
              : h('span', { className: 'dshg-row-hint' }, DELIGHT_LABELS[language][item.effect]),
          ),
        ),
        pending
          ? h(
              'div',
              { className: 'dshg-actions' },
              button(
                zh ? '安装并启用' : 'Install and enable',
                () => update([...packs, { ...pack, enabled: true }]),
                true,
              ),
              button(zh ? '取消' : 'Cancel', () => setPreview(null)),
            )
          : h(
              'div',
              { className: 'dshg-actions' },
              button(zh ? '导出 JSON' : 'Export JSON', () => download(pack)),
              button(zh ? '移除' : 'Remove', () => update(packs.filter((p) => p.id !== pack.id))),
            ),
      )
    }
    return h(
      'div',
      { className: 'dshg-packs' },
      h('h3', { className: 'dshg-group-title' }, zh ? '创作者彩蛋包' : 'Creator packs'),
      h(
        'p',
        { className: 'dshg-row-hint' },
        zh
          ? '从本地导入 JSON，预览后再安装。仅支持内置动画和文字印章，单个文件最多 16 KB。'
          : 'Preview local JSON before installing. Built-in effects and text badges only. Up to 16 KB.',
      ),
      h('input', { ref: input, hidden: true, type: 'file', accept: '.json,application/json', onChange: read }),
      h(
        'div',
        { className: 'dshg-actions' },
        button(zh ? '导入 JSON' : 'Import JSON', () => input.current.click(), true),
        button(zh ? '预览示例包' : 'Preview example', () => inspect(example)),
        button(zh ? '下载模板' : 'Get template', () => download(example)),
      ),
      error && h('p', { role: 'alert', className: 'dshg-message', 'data-error': true }, error),
      preview && card(preview, true),
      h('h3', { className: 'dshg-group-title' }, (zh ? '已安装 · ' : 'Installed · ') + packs.length),
      packs.map((p) => card(p, false)),
    )
  }
}
