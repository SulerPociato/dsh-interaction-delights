import { createActor } from './actor.js'
import { createPromptArt } from './prompt-art.js'
import { programmer, showTime, stories } from './skits.js'

// The theater owns its own cursor. No composer state, activity bus, skin writes
// or habit tracking. A render of the settings panel must not restart a scene.
export function previewScene(key, step = 1) {
  const story = stories[key]
  const total = story?.frames.length
  const frame = story ? story.frames[step - 1] : programmer[key][1]
  return { prompt: key, word: story?.word || programmer[key][0], step, total, ...frame }
}
export function startPreview(previous, key, action, now) {
  const total = stories[key]?.frames.length
  const same = previous.prompt === key
  const recent = same && now >= previous.at && now - previous.at < 90000
  let step = 1
  if (action === 'replay' && same) step = previous.step
  if (action === 'next' && total && recent) step = previous.step % total + 1
  return {
    ...previewScene(key, step),
    mode: action === 'all' && total ? 'all' : 'single',
    serial: previous.serial + 1,
    at: now,
  }
}
export function endPreview(scene) {
  return scene.mode === 'all' || scene.mode === 'single' ? { ...scene, mode: 'idle' } : scene
}
export function finishScene(scene, now) {
  if (scene.mode === 'all' && scene.step < scene.total) {
    return {
      ...previewScene(scene.prompt, scene.step + 1),
      mode: 'all',
      at: now,
      serial: scene.serial + 1,
    }
  }
  return endPreview(scene)
}

export function createTheater(React) {
  const { createElement: h, useState, useEffect, useRef } = React
  const Actor = createActor(React)
  const Sticker = createPromptArt(h)

  function Stage({ skin, settings, t, onPlay, interrupted }) {
    const [scene, setScene] = useState(() => ({ ...previewScene('sure'), mode: 'idle', serial: 0 }))
    const stage = useRef(null)
    const blocked = settings.quiet || interrupted
    const playing = !blocked && scene.mode !== 'idle'
    const all = playing && scene.mode === 'all'
    const matching = {
      opening: t('句首', 'Opening'),
      ending: t('句尾', 'Ending'),
      handoff: t('试试复读', 'Try repeating'),
    }
    useEffect(() => {
      // The parent opens before this content mounts. Bring the stage and
      // the first rows into view together without stealing keyboard focus.
      stage.current?.previousElementSibling?.scrollIntoView({ block: 'start' })
    }, [])
    useEffect(() => {
      if (blocked) setScene(endPreview)
    }, [blocked])
    useEffect(() => {
      if (!playing) return
      // Schedule from the rendered scene so slow frames never skip the next one.
      // The identity check also rejects a stale timeout after a rapid selection.
      const timer = window.setTimeout(() => {
        const now = performance.now()
        const hidden = document.hidden
        setScene((current) => {
          if (current !== scene) return current
          return hidden ? endPreview(current) : finishScene(current, now)
        })
      }, showTime(scene) + 100)
      const hide = () => {
        if (document.hidden) setScene(endPreview)
      }
      document.addEventListener('visibilitychange', hide)
      return () => {
        window.clearTimeout(timer)
        document.removeEventListener('visibilitychange', hide)
      }
    }, [scene, playing])

    function show(key, action) {
      if (settings.quiet || document.hidden) return
      onPlay()
      const now = performance.now()
      setScene((s) => startPreview(s, key, action, now))
      stage.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
    function row(key, word, detail) {
      return h(
        'button',
        {
          type: 'button',
          key,
          className: 'dshg-pack-effect',
          disabled: settings.quiet,
          'aria-pressed': scene.prompt === key,
          'aria-label': t('试播彩蛋 ', 'Preview skit ') + word,
          onClick: () => show(key, 'next'),
        },
        h('strong', null, word),
        h('span', { className: 'dshg-row-hint' }, detail),
        h('span', { className: 'dshg-play', 'aria-hidden': true }, '▷'),
      )
    }
    const progress = scene.total ? scene.step + ' / ' + scene.total : t('单幕', 'Single')
    return h(
      React.Fragment,
      null,
      !settings.quiet && h(
        'div',
        { className: 'dsht-pin', ref: stage },
        h(
          'div',
          { className: 'dsht-stage', 'data-show': scene.prompt, 'data-mode': playing ? scene.mode : 'idle' },
          h('div', { className: 'dsht-actor' },
            h(Actor, {
              skin, color: settings.whaleColor, outfit: settings.outfit,
              mood: 'idle', cue: playing ? scene : null,
            }),
          ),
          h(
            'div',
            { className: 'dsht-script' },
            h('div', { className: 'dsht-title' }, h('strong', null, scene.word),
              h('span', null, progress)),
            h('div', { role: 'status', 'aria-live': 'polite', 'aria-atomic': true, className: 'dsht-line' },
              playing
                ? h(Sticker, { key: scene.serial, burst: scene, inline: true })
                : h('span', null, scene.serial ? scene.caption : t('选择剧目，伙伴来演。', 'Choose a skit below.')),
            ),
            h(
              'div',
              { className: 'dsht-controls' },
              scene.total && h('button', {
                type: 'button',
                className: 'dsht-all',
                'data-running': all,
                onClick: () => all ? setScene(endPreview) : show(scene.prompt, 'all'),
              }, all ? t('停止连播', 'Stop') : t('整组连播', 'Play all')),
              h('button', {
                type: 'button',
                className: 'dsht-once',
                onClick: () => show(scene.prompt, 'replay'),
              }, scene.serial ? t('重播本幕', 'Replay') : t('试播本幕', 'Preview')),
            ),
          ),
        ),
      ),
      h('p', { className: 'dshg-row-hint' }, t(
        '点剧名逐幕试播。整组连播从第一幕开始，播完自动停止。试播不计入统计。',
        'Click a title to step through scenes. Play all runs once from scene 1. Previews do not count.',
      )),
      h('h3', { className: 'dshg-group-title' }, t('连续剧情', 'Stories')),
      ...Object.entries(stories).map(([key, s]) => row(key, s.word,
        s.frames.length + t(' 幕 · ', ' scenes · ') + (matching[s.match] || t('连续点击', 'Repeat')),
      )),
      h('p', { className: 'dshg-row-hint' }, t(
        '草稿里连写「你来做，你来做！」可直达第二幕。清空后 90 秒内再输入同组词可续播。',
        'Type 你来做，你来做！ for scene 2. Clear and retype within 90 seconds to continue.',
      )),
      h('h3', { className: 'dshg-group-title' }, t('程序员精神状态', 'Developer mood')),
      ...Object.entries(programmer).map(([key, [word, frame]]) => row(key, word, frame.caption)),
    )
  }
  return function Theater(props) {
    const [open, setOpen] = useState(false)
    const { t } = props
    return h(
      'details',
      {
        className: 'dshg-details dshp-skits',
        onToggle: (e) => setOpen(e.currentTarget.open),
      },
      h(
        'summary',
        null,
        t('原创小剧场', 'Original skits'),
        h('span', { className: 'dshg-row-hint' }, t('整组连播 · 程序员梗', 'Play all · Coding jokes')),
      ),
      open && h(Stage, props),
    )
  }
}
