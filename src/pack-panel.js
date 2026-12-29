import example from '../packs/desk.json'
import { MAX_BYTES } from './packs.js'
import { newer, fetchCatalog, planInstall, SUBMISSION_URL, validatePublicPack, LICENSES } from './catalog.js'
import { DELIGHT_LABELS } from './locale.js'
import { createEffects } from './effects.js'
import { measureTrigger, projectComposer } from './geometry.js'

function serialize({ enabled, ...pack }) {
  return JSON.stringify(pack, null, 2)
}

function download(pack) {
  const file = new Blob([serialize(pack)], { type: 'application/json' })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = pack.id + '.json'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function createPackPanel(React, store, SettingSwitch) {
  const { createElement: h, useState, useRef, useEffect } = React
  const Burst = createEffects(React)
  return function PackPanel({ language, settings }) {
    const zh = language === 'zh'
    const t = (cn, en) => (zh ? cn : en)
    const { packs, customTrigger } = settings
    const [tab, setTab] = useState('local')
    const [preview, setPreview] = useState(null)
    const [error, setError] = useState('')
    const [draft, setDraft] = useState('')
    const dirty = useRef(false)
    const [submission, setSubmission] = useState(null)
    const [copied, setCopied] = useState('')
    const [burst, setBurst] = useState(null)
    const input = useRef(null)
    const editor = useRef(null)
    const timer = useRef()
    const serial = useRef(0)
    const request = useRef(null)
    const [catalog, setCatalog] = useState(null)
    const [loading, setLoading] = useState(false)
    const [failed, setFailed] = useState(false)
    const [query, setQuery] = useState('')
    const [expanded, setExpanded] = useState('')
    const reasons = {
      invalid: t('请检查 JSON、必填字段和效果名称。', 'Check JSON, fields and effects.'),
      duplicate: t('同一 ID 已安装相同或更高版本。', 'Same or newer version already installed.'),
      conflict: t('触发词与内置词、专属词或其他彩蛋包冲突。', 'A trigger conflicts with an existing trigger.'),
      limit: t('最多安装 8 个包。', 'Up to 8 installed packs.'),
      size: t('文件不能超过 16 KB。', 'File exceeds 16 KB.'),
      identity: t('同一 ID 的作者或许可证不一致，无法覆盖。', 'Author or license mismatch for this ID.'),
      license: t('投稿支持的许可证有 ', 'Supported licenses include ') + LICENSES.join(', '),
      version: t('请使用三段数字版本号，去掉多余的前导零。', 'Use three version numbers without leading zeros.'),
    }
    const reason = (e) => reasons[e.message] || reasons.invalid
    const button = (name, onClick, primary = false, props = {}) =>
      h(
        'button',
        {
          type: 'button',
          className: primary ? 'dshg-save' : 'dshg-reset',
          onClick,
          ...props,
        },
        name,
      )
    const hint = (message) => h('p', { className: 'dshg-row-hint' }, message)
    const actions = (...children) => h('div', { className: 'dshg-actions' }, ...children)
    const alert = (message) =>
      message && h('p', { role: 'alert', className: 'dshg-message', 'data-error': true }, message)

    useEffect(
      () => () => {
        request.current?.abort()
        clearTimeout(timer.current)
      },
      [],
    )
    function navigate(next) {
      setTab(next)
      setError('')
      setBurst(null)
      setCopied('')
    }
    function inspect(raw) {
      setPreview(planInstall(raw, store.getSettings().packs, store.getSettings().customTrigger).pack)
      setError('')
    }
    async function read(event) {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (!file) return
      setPreview(null)
      if (file.size > MAX_BYTES) return setError(reasons.size)
      try {
        inspect(JSON.parse(await file.text()))
      } catch (e) {
        setError(reason(e))
      }
    }
    function update(next) {
      store.updateDelightSettings({ packs: next })
      setPreview(null)
      setError('')
    }
    function install(pack) {
      const current = store.getSettings()
      try {
        update(planInstall(pack, current.packs, current.customTrigger).next)
      } catch (e) {
        setError(reason(e))
      }
    }
    async function refresh() {
      if (request.current) return
      setLoading(true)
      setError('')
      setFailed(false)
      const controller = new AbortController()
      request.current = controller
      try {
        setCatalog(await fetchCatalog(controller.signal))
      } catch {
        setFailed(true)
      } finally {
        request.current = null
        setLoading(false)
      }
    }

    function play(event, item) {
      const node = event.currentTarget.querySelector('strong')
      const measured = measureTrigger(projectComposer(node), 0, item.trigger)
      if (!measured || settings.quiet) return
      clearTimeout(timer.current)
      setBurst({
        id: ++serial.current,
        kind: item.effect,
        token: item.trigger,
        stamp: item.stamp,
        tone: item.tone,
        ...measured,
      })
      timer.current = setTimeout(() => setBurst(null), 1550)
    }
    function effects(pack) {
      return pack.effects.map((item) =>
        h(
          'button',
          {
            type: 'button',
            className: 'dshg-pack-effect',
            key: item.trigger,
            onClick: (event) => play(event, item),
            disabled: settings.quiet,
            'aria-label': t('试播 ', 'Play ') + item.trigger,
          },
          h('strong', null, item.trigger),
          item.effect === 'personal'
            ? h('span', { className: 'dshg-egg-badge', 'data-tone': item.tone }, item.stamp)
            : h('span', { className: 'dshg-row-hint' }, DELIGHT_LABELS[language][item.effect]),
          h('span', { className: 'dshg-play', 'aria-hidden': true }, settings.quiet ? '' : '▷'),
        ),
      )
    }
    function card(pack, control, body, buttons) {
      return h(
        'section',
        { className: 'dshg-profile dshg-pack', key: pack.id },
        h('div', { className: 'dshg-card-head' }, h('span', null, pack.name), control),
        h('div', { className: 'dshg-row-hint' }, [pack.author, 'v' + pack.version, pack.license].join('  ·  ')),
        h('div', { className: 'dshg-row-hint' }, pack.id),
        body,
        buttons,
      )
    }
    const tag = (label) => h('span', { className: 'dshg-rarity' }, label)
    const previous = (p) => packs.find((pack) => pack.id === p.id)
    const installLabel = (p) =>
      previous(p) ? t('更新至 ', 'Update to ') + 'v' + p.version : t('安装并启用', 'Install and enable')
    function edit(text) {
      dirty.current = true
      setDraft(text)
      setSubmission(null)
      setCopied('')
      setError('')
    }
    function submit(pack) {
      if (
        dirty.current &&
        draft.trim() &&
        (!submission || serialize(submission) !== serialize(pack)) &&
        !window.confirm(t('替换尚未保存的创作草稿？', 'Replace your current draft?'))
      )
        return
      navigate('create')
      edit(serialize(pack))
      dirty.current = false
      validate(serialize(pack))
    }
    function validate(text) {
      try {
        if (new TextEncoder().encode(text).length > MAX_BYTES) throw Error('size')
        const pack = validatePublicPack(JSON.parse(text))
        setSubmission(pack)
        setError('')
      } catch (e) {
        setSubmission(null)
        setError(reason(e))
      }
    }
    async function copy() {
      try {
        await navigator.clipboard.writeText(serialize(submission))
        setCopied(t('已复制，请粘贴到投稿表单。', 'Copied. Paste into the submission form.'))
      } catch {
        editor.current?.select()
        setCopied(t('请手动复制已选中的 JSON。', 'Copy the selected JSON manually.'))
      }
    }
    function local() {
      return h(
        React.Fragment,
        null,
        hint(
          t(
            '本地导入或试播，单包最多 16 KB。更新时保留原开关。',
            'Import and preview offline. Up to 16 KB. Updates preserve enablement.',
          ),
        ),
        h('input', { ref: input, hidden: true, type: 'file', accept: '.json,application/json', onChange: read }),
        actions(
          button(t('导入 JSON', 'Import JSON'), () => input.current.click(), true),
          button(t('预览示例包', 'Preview example'), () => {
            try {
              inspect(example)
            } catch (e) {
              setPreview(null)
              setError(reason(e))
            }
          }),
          button(t('下载模板', 'Get template'), () => download(example)),
        ),
        alert(error),
        preview &&
          card(
            preview,
            tag(t('预览', 'Preview')),
            effects(preview),
            actions(
              button(installLabel(preview), () => install(preview), true),
              button(t('投稿到 GitHub', 'Submit to GitHub'), () => submit(preview)),
              button(t('取消', 'Cancel'), () => setPreview(null)),
            ),
          ),
        h('h3', { className: 'dshg-group-title' }, t('已安装 · ', 'Installed · ') + packs.length + ' / 8'),
        !packs.length &&
          hint(t('从社区广场安装作品，或导入本地文件。', 'Browse Community or make a pack in Create.')),
        packs.map((pack) =>
          card(
            pack,
            h(SettingSwitch, {
              label: pack.name,
              checked: pack.enabled,
              onChange: (enabled) => update(packs.map((p) => (p.id === pack.id ? { ...p, enabled } : p))),
            }),
            h(
              'details',
              { className: 'dshg-details' },
              h(
                'summary',
                null,
                t('试播与管理', 'Preview and manage'),
                h('span', { className: 'dshg-row-hint' }, pack.effects.length + t(' 个效果', ' effects')),
              ),
              effects(pack),
              actions(
                button(t('导出 JSON', 'Export JSON'), () => download(pack)),
                button(t('投稿到 GitHub', 'Submit to GitHub'), () => submit(pack)),
                button(t('移除', 'Remove'), () => update(packs.filter((p) => p.id !== pack.id))),
              ),
            ),
          ),
        ),
      )
    }

    function listing(pack) {
      const current = previous(pack)
      const open = expanded === pack.id
      let blocked
      try {
        planInstall(pack, packs, customTrigger)
      } catch (e) {
        blocked = e.message
      }
      const badge = current
        ? blocked === 'duplicate'
          ? t('已安装', 'Installed')
          : t('本地 ', 'Local ') + 'v' + current.version
        : pack.effects.length + t(' 个效果', ' effects')
      return card(
        pack,
        tag(badge),
        h(
          React.Fragment,
          null,
          open ? effects(pack) : hint(pack.effects.map((e) => e.trigger).join('  ·  ')),
          blocked && blocked !== 'duplicate' && hint(reasons[blocked] || reasons.invalid),
        ),
        actions(
          button(
            open ? t('收起', 'Hide') : t('预览效果', 'Preview'),
            () => setExpanded(open ? '' : pack.id),
            false,
            { 'aria-expanded': open },
          ),
          !blocked && button(installLabel(pack), () => install(pack), true),
        ),
      )
    }
    function community() {
      const upgrades =
        catalog?.filter((p) => {
          const old = previous(p)
          return old && newer(p.version, old.version)
        }) || []
      const search = query.trim().toLowerCase()
      const filtered = catalog?.filter((p) =>
        [p.id, p.name, p.author, ...p.effects.map((e) => e.trigger)].some((v) => v.toLowerCase().includes(search)),
      )
      const placeholder = t('搜索包名、作者或触发词', 'Search name, author or trigger')
      return h(
        React.Fragment,
        null,
        hint(
          t(
            '手动从 GitHub 加载目录。安装后可离线使用，更新保留开关。',
            'Fetch the public catalog from GitHub on demand. Installed packs work offline. Updates preserve enablement.',
          ),
        ),
        actions(
          button(
            loading
              ? t('加载中…', 'Loading…')
              : catalog
                ? t('刷新并检查更新', 'Check for updates')
                : t('加载社区彩蛋包', 'Load community packs'),
            refresh,
            true,
            { disabled: loading },
          ),
          catalog &&
            h(
              'span',
              { className: 'dshg-row-hint', role: 'status' },
              filtered.length +
                t(' 个作品', ' packs') +
                (upgrades.length ? ' · ' + upgrades.length + t(' 个新版本', ' new versions') : ''),
            ),
        ),
        failed &&
          alert(
            t(
              '无法读取或验证社区目录，请重试。已安装的包不受影响。',
              'Could not load or verify the catalog. Retry later. Installed packs are safe.',
            ),
          ),
        alert(error),
        catalog &&
          h('input', {
            type: 'search',
            className: 'dshg-input',
            placeholder,
            'aria-label': placeholder,
            value: query,
            onChange: (e) => setQuery(e.target.value),
          }),
        filtered?.length === 0 && hint(t('没有匹配的作品。', 'No matching packs.')),
        filtered?.sort((a, b) => Number(upgrades.includes(b)) - Number(upgrades.includes(a))).map(listing),
      )
    }
    function create() {
      return h(
        React.Fragment,
        null,
        hint(
          t(
            '填写自己的 ID、署名和触发词。草稿只保留到关闭面板，请及时下载。',
            'Use your ID, author and triggers. Download your draft before leaving this panel.',
          ),
        ),
        h('textarea', {
          ref: editor,
          className: 'dshg-input',
          value: draft,
          onChange: (e) => edit(e.target.value),
          'aria-label': t('彩蛋包 JSON', 'Pack JSON'),
          spellCheck: false,
          rows: 6,
          placeholder: t('粘贴 JSON，或使用下方模板', 'Paste JSON or use the template below'),
        }),
        actions(
          button(t('校验并预览', 'Validate and preview'), () => validate(draft), true, {
            disabled: !draft.trim(),
          }),
          !draft &&
            button(t('使用模板', 'Use template'), () =>
              edit(
                serialize({
                  ...example,
                  id: 'example.pack',
                  name: t('我的彩蛋', 'My pack'),
                  author: 'YourName',
                  effects: [{ trigger: t('小小胜利', 'small win'), effect: 'firework' }],
                }),
              ),
            ),
        ),
        alert(error),
        submission &&
          card(
            submission,
            tag(t('格式通过', 'Valid')),
            effects(submission),
            actions(
              button(t('下载 JSON', 'Save JSON'), () => download(submission)),
              button(t('复制 JSON', 'Copy JSON'), copy, true),
              h(
                'a',
                { target: '_blank', rel: 'noopener noreferrer', href: SUBMISSION_URL },
                t('GitHub 投稿表单 ↗', 'GitHub form ↗'),
              ),
            ),
          ),
        copied && h('p', { className: 'dshg-message', role: 'status' }, copied),
        submission &&
          h(
            'div',
            { className: 'dshg-submit' },
            hint(
              t(
                '将 JSON 粘贴到 GitHub 的 Pack JSON 栏，保留标题前缀 [Pack]，填写名称和版本并确认授权。提交后内容会公开，审核通过后上架。',
                'Paste into Pack JSON, keep [Pack] in the title, add name and version, and confirm rights. Issues are public. Publication requires approval.',
              ),
            ),
          ),
      )
    }
    return h(
      'div',
      { className: 'dshg-packs' },
      h(
        'div',
        { className: 'dshg-segment', role: 'group', 'aria-label': t('彩蛋工坊', 'Pack workshop') },
        [
          ['local', t('我的彩蛋包', 'My packs')],
          ['community', t('社区广场', 'Community')],
          ['create', t('创作投稿', 'Create')],
        ].map(([key, label]) =>
          h(
            'button',
            {
              key,
              type: 'button',
              className: 'dshg-seg-btn',
              'aria-pressed': tab === key,
              onClick: () => navigate(key),
            },
            label,
          ),
        ),
      ),
      settings.quiet && hint(t('安静模式下暂停试播。', 'Preview playback is paused in quiet mode.')),
      tab === 'local' ? local() : tab === 'community' ? community() : create(),
      burst &&
        !settings.quiet &&
        h('div', { className: 'dshc-layer', 'aria-hidden': true }, h(Burst, { key: burst.id, burst })),
    )
  }
}
