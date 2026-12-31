import { outfits, idleCue } from './skits.js'
import { props, propLabel, pickProp } from './props.js'
import { createSkinPicker, useSkinView } from './skins.js'
import { presentation, rehearsal, createCrew } from './crew.js'
import { createActor } from './actor.js'
const moods = {
  zh: {
    idle: '陪你开工',
    thinking: '思考中',
    tool: '工具执行中',
    typing: '敲键盘',
    done: '已完成',
    fail: '遇到问题',
    cancel: '已取消',
    sleep: '打个盹',
    ticket: '下班小票',
    wave: '你好呀',
  },
  en: {
    idle: 'Ready',
    thinking: 'Thinking',
    tool: 'Using tools',
    typing: 'Typing',
    done: 'Finished',
    fail: 'Needs attention',
    cancel: 'Cancelled',
    sleep: 'Resting',
    ticket: 'Receipt',
    wave: 'Hi there',
  },
}
const clamp = (x, max) => Math.max(4, Math.min(x, Math.max(max - 4, 4)))
function dock(anchor, position, size) {
  const maxX = window.innerWidth - size,
    maxY = window.innerHeight - size
  if (position) return [clamp(position[0] * maxX, maxX), clamp(position[1] * maxY, maxY)]
  const input = window.document.querySelector('[data-composer-input][contenteditable="true"]')
  const rect = input?.getBoundingClientRect()
  const bar = anchor?.getBoundingClientRect()
  return [
    clamp((rect?.right || bar?.right || maxX) - size + Math.round(size * 0.18), maxX),
    clamp((rect?.top || bar?.top - 60 || maxY) - size - 20, maxY),
  ]
}
export function createCompanion(React, store) {
  const { useState, useRef, useEffect, createElement: h } = React
  const SkinPicker = createSkinPicker(React)
  const Crew = createCrew(React),
    Actor = createActor(React)
  const { activity, updateDelightSettings: update } = store
  function useLongThought(mood, live) {
    const [long, setLong] = useState(false)
    useEffect(() => {
      setLong(false)
      if (mood !== 'thinking' || live) return
      const timer = setTimeout(() => setLong(true), 10000)
      return () => clearTimeout(timer)
    }, [mood, live])
    return long
  }
  function sceneText(mood, members, lang) {
    if (!members.length) return moods[lang][mood]
    const zh = lang === 'zh'
    const n = members.filter((m) => !m.outcome || m.outcome === 'start').length
    const result = [n ? (zh ? n + ' 位协作中' : n + ' working') : '']
    for (const [outcome, word] of Object.entries(
      zh
        ? { done: '完成', fail: '异常', cancel: '取消' }
        : { done: 'done', fail: 'failed', cancel: 'stopped' },
    )) {
      const count = members.filter((m) => m.outcome === outcome).length
      if (count) result.push(count + ' ' + word)
    }
    return result.filter(Boolean).join(' · ')
  }
  function Partner({
    skin,
    liveMood,
    liveProp,
    sessionId,
    settings,
    openPage,
    watch,
    Peek,
    attention,
    showMonitor,
    useInput,
    buttonRef,
    mobile,
    language,
  }) {
    const zh = language === 'zh'
    const { snapshot, checkOut, promptTime, cue } = activity.useActivity()
    const [notice, setNotice] = useState(null)
    const revision = useInput((s) => s?.draftRev ?? s?.draft?.length ?? 0)
    const [typing, setTyping] = useState(false),
      [sleep, setSleep] = useState(false),
      [wave, setWave] = useState(false)
    const first = useRef(true)
    const [, refresh] = useState(0)
    const { members, mood: driver } = presentation(snapshot, sessionId, Date.now(), settings, liveMood)
    const size = (mobile ? { small: 44, regular: 56, large: 76 } : { small: 62, regular: 88, large: 118 })[
      settings.whaleSize
    ]
    const [xy, setXY] = useState(() => dock(buttonRef.current, settings.whalePosition, size))
    const [carried, setCarried] = useState(false)
    const drag = useRef(null),
      suppress = useRef(false)
    const offer =
      driver === 'idle' &&
      !liveProp &&
      !!promptTime &&
      checkOut === sessionId &&
      Date.now() - promptTime < 10000
    useEffect(() => {
      if (!promptTime) return
      const timer = setTimeout(() => refresh(Date.now()), Math.max(0, 10020 - (Date.now() - promptTime)))
      return () => clearTimeout(timer)
    }, [promptTime])
    useEffect(() => {
      if (first.current) {
        first.current = false
        return
      }
      setTyping(true)
      const end = setTimeout(() => setTyping(false), 1500)
      return () => clearTimeout(end)
    }, [revision])
    useEffect(() => {
      setSleep(false)
      if (driver !== 'idle') return
      const pending = setTimeout(() => setSleep(true), 90000)
      return () => clearTimeout(pending)
    }, [revision, driver, wave])
    useEffect(() => {
      const place = () => {
        if (drag.current) return
        const next = dock(buttonRef.current, settings.whalePosition, size)
        setXY((prev) => (prev[0] === next[0] && prev[1] === next[1] ? prev : next))
      }
      place()
      const observer = new ResizeObserver(place)
      const input = document.querySelector('[data-composer-input]')
      for (const node of [input, input?.parentElement, buttonRef.current?.parentElement, document.body])
        if (node) observer.observe(node)
      window.addEventListener('resize', place)
      const t = setTimeout(place, 420)
      return () => {
        clearTimeout(t)
        observer.disconnect()
        window.removeEventListener('resize', place)
      }
    }, [settings.whalePosition, size])
    function openTicket() {
      openPage('ticket')
    }
    function move(e) {
      const p = drag.current
      if (!p || p.id !== e.pointerId) return
      if (Math.abs(e.clientX - p.x) + Math.abs(e.clientY - p.y) < 5 && !suppress.current) return
      if (!suppress.current) setCarried(true)
      suppress.current = true
      const next = [
        clamp(p.xy[0] + e.clientX - p.x, window.innerWidth - size),
        clamp(p.xy[1] + e.clientY - p.y, window.innerHeight - size),
      ]
      p.pending = next
      setXY(next)
    }
    function release(e) {
      const p = drag.current
      if (!p || p.id !== e.pointerId) return
      drag.current = null
      setCarried(false)
      if (!p?.pending) return
      if (e.type !== 'pointerup') {
        setXY(p.xy)
        return
      }
      update({
        whalePosition: p.pending.map((v, i) =>
          Math.min(1, v / Math.max(1, (i ? window.innerHeight : window.innerWidth) - size)),
        ),
      })
    }
    const mood = offer
      ? 'ticket'
      : driver !== 'idle'
        ? driver
        : members.some((m) => !m.outcome || m.outcome === 'start')
          ? 'thinking'
          : typing
            ? 'typing'
            : wave
              ? 'wave'
              : sleep
                ? 'sleep'
                : 'idle'
    const prop = pickProp(mood, liveProp, members, snapshot, sessionId, useLongThought(mood, liveProp))
    const signal = watch ? null : notice
    const acting =
      !signal && settings.displayMode === 'buddy' && !offer && !carried
        ? idleCue(cue, sessionId, settings, driver, liveProp || prop, members)
        : null
    const waiting = prop === 'approval' || prop === 'ask'
    const title =
      (waiting || !members.length) && prop ? propLabel(prop, zh) : sceneText(mood, members, language)
    const left = xy[0] > (window.innerWidth - size) / 2
    const space = left ? xy[0] : window.innerWidth - xy[0] - size
    return h(
      'div',
      {
        className: 'dshw-dock',
        style: {
          width: size,
          height: size,
          left: xy[0],
          top: xy[1],
          '--available': Math.max(0, space - 5) + 'px',
        },
        'data-carried': carried,
        'data-side': left ? 'left' : 'right',
        'data-mood': signal || mood,
      },
      h(
        'button',
        {
          className: 'dshw-actor',
          type: 'button',
          'aria-description': zh
            ? '拖动换位置，右键打开工作中心'
            : 'Drag to move, right-click for work center',
          onContextMenu: (e) => {
            e.preventDefault()
            e.stopPropagation()
            if (!carried) showMonitor()
          },
          'aria-label': zh ? '打开伙伴面板' : 'Open buddy',
          onPointerDown: (e) => {
            if (e.button !== 0 || !e.isPrimary || drag.current) return
            drag.current = { x: e.clientX, y: e.clientY, xy, id: e.pointerId }
            suppress.current = false
            e.currentTarget.setPointerCapture(e.pointerId)
          },
          onPointerMove: move,
          onPointerUp: release,
          onPointerCancel: release,
          onLostPointerCapture: release,
          onDragStart: (e) => e.preventDefault(),
          onPointerEnter: () => setWave(true),
          onPointerLeave: () => setWave(false),
          onClick: (e) => {
            if (suppress.current && e.detail !== 0) {
              suppress.current = false
              return
            }
            if (offer) openTicket()
            else openPage('partner')
          },
        },
        h(Actor, {
          mood: signal || mood,
          prop: signal ? (signal === 'thinking' && waiting ? prop : null) : prop,
          skin,
          cue: acting,
          outfit: settings.outfit,
          color: settings.whaleColor,
        }),
      ),
      !watch && attention({ xy, size, onPose: setNotice }),
      wave && !carried && !watch && !mobile && h(Peek, { sessionId, title, language, xy, size }),
      offer
        ? h(
            'button',
            { type: 'button', className: 'dshw-offer', onClick: openTicket },
            zh ? '查看下班小票' : 'View receipt',
          )
        : members.length
          ? h(
              'span',
              { className: 'dshw-fleet', 'data-small': space < 170 },
              h(Crew, { members, language }),
              h('span', { className: 'dshw-count', role: 'status' }, title),
            )
          : prop || !['idle', 'typing', 'wave', 'sleep'].includes(mood)
            ? h('span', { className: 'dshw-state' }, title)
            : null,
    )
  }
  function PartnerPanel({ skins, liveMood, liveProp, sessionId, settings, language, toggleRow }) {
    const zh = language === 'zh'
    const { snapshot } = activity.useActivity()
    const [start, setStart] = useState(null),
      [elapsed, setElapsed] = useState(0)
    const [pose, setPose] = useState(null)
    const [draft, setDraft] = useState(null)
    const draftView = useSkinView(React, draft)
    useEffect(() => {
      if (start === null) return
      const interval = setInterval(() => {
        const n = Date.now() - start
        setElapsed(n)
        if (n >= 9500) setStart(null)
      }, 180)
      return () => clearInterval(interval)
    }, [start])
    const preview = start !== null ? rehearsal(elapsed) : null
    const live = presentation(snapshot, sessionId, Date.now(), settings, liveMood)
    const manual = props[pose]
    const members = preview ? preview.members : pose ? [] : live.members
    const mood = preview
      ? preview.mood
      : manual?.[2] ||
        pose ||
        (live.mood === 'idle' && members.some((m) => !m.outcome || m.outcome === 'start')
          ? 'thinking'
          : live.mood)
    const long = useLongThought(mood, liveProp)
    const prop = manual
      ? pose
      : pose || (settings.quiet && !preview)
        ? null
        : pickProp(mood, preview ? null : liveProp, members, preview ? null : snapshot, sessionId, long)
    return h(
      'section',
      { className: 'dshw-options' },
      h(
        'div',
        { className: 'dshw-stage', 'data-mood': mood },
        h(
          'span',
          { className: 'dshw-mode' },
          preview || pose || draft ? (zh ? '本地预览' : 'Preview') : zh ? '当前会话' : 'Live session',
        ),
        h(
          'div',
          { className: 'dshw-cast' },
          members.length ? h(Crew, { members, language }) : null,
          h(Actor, {
            mood,
            prop,
            skin: draftView || skins.view,
            outfit: settings.outfit,
            color: settings.whaleColor,
          }),
        ),
        h(
          'div',
          { className: 'dshw-caption', 'aria-live': 'polite' },
          prop && !members.length ? propLabel(prop, zh) : sceneText(mood, members, language),
        ),
      ),
      h(
        'details',
        {
          className: 'dshg-details dshw-demo',
          onToggle: (e) => {
            if (!e.currentTarget.open) {
              setPose(null)
              setStart(null)
            }
          },
        },
        h(
          'summary',
          null,
          zh ? '动作预览' : 'Preview poses',
          h('span', { className: 'dshg-row-hint' }, zh ? '动作、道具与协作' : 'Poses, props and teamwork'),
        ),
        h(
          'div',
          { className: 'dshw-poses' },
          ['idle', 'typing', 'thinking', 'fail', 'done', 'sleep', ...Object.keys(props)].map((id) =>
            h(
              'button',
              {
                key: id,
                className: 'dshg-reset',
                type: 'button',
                'aria-pressed': pose === id,
                onClick: () => {
                  setStart(null)
                  setPose(pose === id ? null : id)
                },
              },
              propLabel(id, zh) || moods[language][id],
            ),
          ),
        ),
        h(
          'div',
          { className: 'dshw-actions' },
          h(
            'button',
            {
              type: 'button',
              className: 'dshg-save',
              onClick: () => {
                setPose(null)
                setElapsed(0)
                setStart(start === null ? Date.now() : null)
              },
            },
            preview ? (zh ? '停止预览' : 'Stop') : zh ? '预演多 Agent 协作' : 'Preview teamwork',
          ),
        ),
      ),
      toggleRow(
        'companion',
        zh ? '显示伙伴或状态条' : 'Show companion or status bar',
        zh
          ? '可拖动伙伴，极简模式在输入栏显示状态'
          : 'Drag the whale. Minimal mode adds a status bar by the input.',
      ),
      toggleRow(
        'collaboration',
        zh ? '多 Agent 动画' : 'Agent animations',
        zh ? '在伙伴身边显示协作中的助手' : 'Show helpers next to your whale.',
      ),
      h(
        'details',
        { className: 'dshg-details dshw-look' },
        h(
          'summary',
          null,
          zh ? '伙伴外观' : 'Appearance',
          h('span', { className: 'dshg-row-hint' }, zh ? '换图、装扮与大小' : 'Image, outfits and size'),
        ),
        h(
          'div',
          { className: 'dshw-poses dshw-outfits', role: 'group', 'aria-label': zh ? '装扮' : 'Outfits' },
          Object.entries(outfits).map(([id, labels]) =>
            h(
              'button',
              {
                key: id,
                type: 'button',
                className: 'dshg-reset',
                'aria-pressed': id === settings.outfit,
                onClick: (event) => {
                  setStart(null)
                  setPose('idle')
                  update({ outfit: id })
                  event.currentTarget
                    .closest('.dshw-options')
                    ?.querySelector('.dshw-stage')
                    ?.scrollIntoView({ block: 'nearest' })
                },
              },
              labels[zh ? 0 : 1],
            ),
          ),
        ),
        skins.active !== undefined && h(SkinPicker, { zh, skins, draft, setDraft }),
        h(
          'div',
          { className: 'dshw-actions' },
          h('span', { className: 'dshg-row-hint' }, zh ? '大小' : 'Size'),
          h(
            'div',
            { className: 'dshg-segment dshw-sizes' },
            ['small', 'regular', 'large'].map((key, i) =>
              h(
                'button',
                {
                  type: 'button',
                  key,
                  className: 'dshg-seg-btn',
                  'aria-pressed': settings.whaleSize === key,
                  onClick: () => update({ whaleSize: key }),
                },
                zh ? ['小', '标准', '大'][i] : ['S', 'M', 'L'][i],
              ),
            ),
          ),
          h(
            'button',
            { className: 'dshg-reset', type: 'button', onClick: () => update({ whalePosition: null }) },
            zh ? '回到输入框旁' : 'Reset position',
          ),
        ),
        h(
          'div',
          { className: 'dshw-actions' },
          h('span', { className: 'dshg-row-hint' }, zh ? '光晕' : 'Glow'),
          ['blue', 'mint', 'lilac'].map((c, i) =>
            h('button', {
              type: 'button',
              key: c,
              className: 'dshw-skin',
              'aria-label': zh ? ['海蓝光晕', '薄荷光晕', '丁香光晕'][i] : c + ' aura',
              'aria-pressed': settings.whaleColor === c,
              onClick: () => update({ whaleColor: c }),
              style: { background: ['#499dfc', '#47bdae', '#a58bf7'][i] },
            }),
          ),
        ),
      ),
    )
  }
  return { Partner, PartnerPanel }
}
