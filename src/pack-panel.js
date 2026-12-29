import { createSequence, showTime } from './skits.js'
import { createTheater } from './theater.js'
import { PROMPTS, promptLine } from './prompts.js'
import { fingerprint } from './growth.js'
import { createDesigner, newForm, toManifest, toForm, randomStamp, compatibleCopy } from './designer.js'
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
  const Theater = createTheater(React)
  const Designer = createDesigner(React)
  return function PackPanel({ language, settings, skin }) {
    const zh = language === 'zh'
    const t = (cn, en) => (zh ? cn : en)
    const { packs, customTrigger } = settings
    const [tab, setTab] = useState('local')
    const [preview, setPreview] = useState(null)
    const [error, setError] = useState('')
    const [draft, setDraft] = useState('')
    const [form, setForm] = useState(() => newForm(zh))
    const [index, select] = useState(0)
    const [visual, setVisual] = useState(true)
    const dirty = useRef(false)
    const [submission, setSubmission] = useState(null)
    const [copied, setCopied] = useState('')
    const [rehearsal] = useState(createSequence)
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
      conflict: t(
        '触发词与内置词、专属词或其他彩蛋包冲突。',
        'A trigger conflicts with an existing trigger.',
      ),
      limit: t('最多安装 8 个包。', 'Up to 8 installed packs.'),
      size: t('文件不能超过 16 KB。', 'File exceeds 16 KB.'),
      identity: t('同一 ID 的作者或许可证不一致，无法覆盖。', 'Author or license mismatch for this ID.'),
      license: t('投稿支持的许可证有 ', 'Supported licenses include ') + LICENSES.join(', '),
      version: t(
        '请使用三段数字版本号，去掉多余的前导零。',
        'Use three version numbers without leading zeros.',
      ),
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
    function clearBurst() {
      clearTimeout(timer.current)
      setBurst(null)
    }
    function navigate(next) {
      setTab(next)
      setError('')
      clearBurst()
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
        return true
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
        const list = await fetchCatalog(controller.signal)
        setCatalog(list)
        const habits = store.getHabits()
        const pending = habits.journal.pending
        if (store.getSettings().trackHabits && pending.length && !store.getSettings().quiet) {
          const marks = await Promise.all(list.map(fingerprint)).catch(() => [])
          const match = marks.find((key) => pending.includes(key))
          if (match && !controller.signal.aborted) store.recordHabit('listed', match)
        }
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
      const now = performance.now()
      const cue = rehearsal.next(item.prompt, now)
      rehearsal.commit(cue, now)
      setBurst({
        id: ++serial.current,
        kind: item.effect,
        ...(item.prompt
          ? {
              prompt: item.prompt,
              caption: cue.caption || promptLine(item.prompt),
              art: cue.art,
              step: cue.step,
              total: cue.total,
              duration: showTime(cue),
            }
          : {}),
        token: item.trigger,
        stamp: randomStamp(item),
        tone: item.tone,
        ...measured,
      })
      timer.current = setTimeout(() => setBurst(null), showTime(cue) + 40)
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
        h(
          'div',
          { className: 'dshg-row-hint' },
          [pack.author, 'v' + pack.version, pack.license].join('  ·  '),
        ),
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
      setVisual(false)
      select(0)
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
    async function copy(pack) {
      try {
        await navigator.clipboard.writeText(serialize(pack))
        setCopied(t('已复制，请粘贴到投稿表单。', 'Copied. Paste into the submission form.'))
      } catch {
        const box = document.createElement('textarea')
        box.value = serialize(pack)
        box.setAttribute('readonly', '')
        box.style.cssText = 'position:fixed;left:-10000px'
        document.body.appendChild(box)
        box.select()
        let ok = false
        try {
          ok = document.execCommand('copy')
        } catch {
        } finally {
          box.remove()
        }
        setCopied(
          ok
            ? t('已复制', 'Copied')
            : t(
                '剪贴板不可用，请下载 JSON 后手动复制。',
                'Clipboard unavailable. Save JSON and copy manually.',
              ),
        )
      }
    }
    function prompts() {
      const label = t('中文提示词与趣味彩蛋', 'Chinese prompts and skits')
      const groups = PROMPTS.filter((g) => !g.hidden)
      return h(
        'section',
        { className: 'dshp-prompts' },
        h(
          'div',
          { className: 'dshg-card-head' },
          label,
          h(SettingSwitch, {
            label,
            checked: settings.promptEggs,
            onChange: (promptEggs) => store.updateDelightSettings({ promptEggs }),
          }),
        ),
        h(
          'details',
          { className: 'dshg-details' },
          h(
            'summary',
            null,
            t('查看与试播', 'Phrases and previews'),
            h(
              'span',
              { className: 'dshg-row-hint' },
              t('常用说法 · ', 'Everyday phrases · ') + groups.length + t(' 组', ' groups'),
            ),
          ),
          hint(
            t(
              '选词参考 WildChat-Chinese 的 GPT-3.5 和 GPT-4 对话样本，另含手写变体。用简繁体输入后稍停，专属词和已启用的彩蛋包优先。',
              'Selected from a WildChat-Chinese sample (GPT-3.5 and GPT-4), with added variants. Pause after typing. Custom triggers and packs take priority.',
            ),
          ),
          ...[false, true].map((opening) =>
            h(
              'div',
              { key: String(opening) },
              h(
                'h3',
                { className: 'dshg-group-title' },
                opening ? t('句首可接内容', 'At the start of a request') : t('单独输入', 'Standalone'),
              ),
              groups
                .filter((g) => !!g.opening === opening)
                .map(({ key, words, lines }) =>
                  h(
                    'button',
                    {
                      type: 'button',
                      key,
                      className: 'dshg-pack-effect',
                      disabled: settings.quiet,
                      'data-playing': burst?.prompt === key && !settings.quiet,
                      'aria-label': t('试播提示词 ', 'Preview phrase ') + words[0],
                      onClick: (e) => play(e, { trigger: words[0], effect: 'prompt', prompt: key }),
                    },
                    h('strong', null, words[0]),
                    h(
                      'span',
                      { className: 'dshg-row-hint' },
                      key === 'han'
                        ? t(
                            '请用中文 · 单独输入「中文」「说中文」等也可',
                            '请用中文 · Standalone 中文 or 说中文',
                          )
                        : words.slice(1).join('、') || lines[0],
                    ),
                    h('span', { className: 'dshg-play', 'aria-hidden': true }, '▷'),
                  ),
                ),
            ),
          ),
        ),
        h(Theater, { settings, skin, t, interrupted: !!burst, onPlay: clearBurst }),
      )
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
        h('input', {
          ref: input,
          hidden: true,
          type: 'file',
          accept: '.json,application/json',
          onChange: read,
        }),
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
        prompts(),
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
        [p.id, p.name, p.author, ...p.effects.map((e) => e.trigger)].some((v) =>
          v.toLowerCase().includes(search),
        ),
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
      const raw = toManifest(form)
      const active = visual ? serialize(raw) : draft
      function change(next) {
        setForm(next)
        edit(serialize(toManifest(next)))
      }
      function toggle() {
        const text = active || serialize(raw)
        if (visual) {
          setDraft(text)
        } else if (text !== serialize(raw)) {
          try {
            if (new TextEncoder().encode(text).length > MAX_BYTES) throw Error('size')
            const pack = validatePublicPack(JSON.parse(text))
            setForm(toForm(pack))
            select(0)
          } catch (e) {
            setError(reason(e))
            return
          }
        }
        setVisual(!visual)
        setError('')
        setCopied('')
      }
      let pack = submission,
        problem = '',
        blocked = ''
      if (visual) {
        try {
          pack = validatePublicPack(raw)
        } catch (e) {
          pack = null
          problem =
            !raw.name || !raw.author
              ? t('填写包名和作者即可导出。', 'Enter a name and author to export.')
              : e.message === 'invalid'
                ? t('检查发布信息、触发词与文案长度。', 'Check publishing fields, triggers and captions.')
                : reason(e)
        }
      }
      if (pack) {
        try {
          planInstall(pack, packs, customTrigger)
        } catch (e) {
          blocked = reason(e)
        }
      }
      const publicPack = pack && compatibleCopy(pack)
      const extended = Boolean(pack && pack !== publicPack)
      const publicJson = publicPack && serialize(publicPack)
      const url =
        publicPack &&
        SUBMISSION_URL +
          '&title=' +
          encodeURIComponent('[Pack] ' + publicPack.name + ' v' + publicPack.version)
      const filled = url + '&manifest=' + encodeURIComponent(publicJson)
      const compact = filled.length <= 6500
      const track = store.getSettings().trackHabits && !settings.quiet
      function prepare() {
        if (!compact) copy(publicPack)
        if (track) {
          if (catalog?.some((p) => p.id === publicPack.id && !newer(publicPack.version, p.version))) return
          const previous = store.getHabits().journal
          fingerprint(publicPack)
            .then((mark) => {
              if (store.getHabits().journal === previous) store.recordHabit('submission', mark)
            })
            .catch(() => {})
        }
      }
      return h(
        React.Fragment,
        null,
        h(
          'div',
          { className: 'dshg-design-top' },
          hint(t('草稿仅保留在本面板，记得安装或导出。', 'Save or install before leaving this panel.')),
          button(visual ? t('编辑 JSON', 'Edit JSON') : t('可视化编辑', 'Visual editor'), toggle),
        ),
        visual
          ? h(Designer, { zh, form, index, select, change, quiet: settings.quiet, play, button })
          : h(
              React.Fragment,
              null,
              h('textarea', {
                ref: editor,
                className: 'dshg-input',
                value: draft,
                onChange: (e) => edit(e.target.value),
                'aria-label': t('彩蛋包 JSON', 'Pack JSON'),
                spellCheck: false,
                rows: 6,
              }),
              actions(
                button(t('校验并预览', 'Validate and preview'), () => validate(draft), true, {
                  disabled: !draft.trim(),
                }),
                !draft &&
                  button(t('使用模板', 'Use template'), () =>
                    edit(serialize({ ...example, id: 'example.pack', author: 'YourName' })),
                  ),
              ),
            ),
        alert(error),
        problem && hint(problem),
        pack &&
          h(
            React.Fragment,
            null,
            !visual && card(pack, tag(t('格式通过', 'Valid')), effects(pack)),
            blocked && hint(blocked),
            actions(
              !blocked &&
                button(
                  previous(pack) ? installLabel(pack) : t('安装到本地', 'Install locally'),
                  () => {
                    if (install(pack))
                      setCopied(t('已安装，可在「我的彩蛋包」管理。', 'Installed. Manage it in My packs.'))
                  },
                  true,
                ),
              button(t('下载 JSON', 'Save JSON'), () => download(pack)),
              button(t('复制 JSON', 'Copy JSON'), () => copy(pack)),
            ),
            h(
              'details',
              { className: 'dshg-details dshg-publish' },
              h(
                'summary',
                null,
                t('投稿到 GitHub', 'Submit to GitHub'),
                h('span', { className: 'dshg-row-hint' }, t('公开 · 需审核', 'Public · reviewed')),
              ),
              extended &&
                hint(
                  t(
                    '为兼容旧版，投稿副本只保留动画或文字印章的首句。本地作品保留全部文案。',
                    'The current catalog accepts basic effects. This copy keeps animations or the first stamp line, omitting extra captions. Local exports stay complete.',
                  ),
                ),
              extended && effects(publicPack),
              hint(
                t(
                  '点击后将作品带入 GitHub 公开投稿表单。请核对内容与署名，确认授权后自行提交。',
                  'Opens the public GitHub form with your pack. Check the contents, confirm rights and submit on GitHub.',
                ),
              ),
              !compact &&
                hint(
                  t(
                    '内容较长，打开时将复制 JSON，请手动粘贴。',
                    'Long pack. Paste the copied JSON into the form.',
                  ),
                ),
              track &&
                hint(
                  t(
                    '本地记住投稿指纹。审核上架后，手动刷新社区广场解锁印章。',
                    'A local fingerprint checks for a match on your next Community refresh.',
                  ),
                ),
              actions(
                h(
                  'a',
                  {
                    target: '_blank',
                    rel: 'noopener noreferrer',
                    href: compact ? filled : url,
                    onClick: prepare,
                  },
                  extended
                    ? t('带入兼容版投稿 ↗', 'Submit compatible copy ↗')
                    : t('GitHub 投稿表单 ↗', 'GitHub form ↗'),
                ),
                extended && button(t('复制兼容版', 'Copy compatible JSON'), () => copy(publicPack)),
              ),
            ),
          ),
        copied && h('p', { className: 'dshg-message', role: 'status' }, copied),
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
