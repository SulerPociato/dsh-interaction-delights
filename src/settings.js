import { createDesk } from './work-board.js'
import { createAttention } from './attention.js'
import { createMonitorUI } from './monitor-ui.js'
import { createUseSkins } from './skins.js'
import { createUseTurn, useWorkProp } from './turn.js'
import { createTicket } from './ticket.js'
import { createCompanion } from './companion.js'
import { createGallery } from './gallery.js'
import { createPackPanel } from './pack-panel.js'
import { sanitizePacks } from './packs.js'
import { CHINESE } from './triggers.js'
import { languageOf, SETTINGS_COPY } from './locale.js'
import {
  PERSONAL_EGGS,
  unlockedPersonalEggs,
  habitTotalTriggers,
  habitTopTrigger,
  habitTopHour,
  habitDayStreak,
} from './habits.js'
import { isValidCustomTrigger } from './triggers.js'
import { CUSTOM_TONES, displaySettings } from './store.js'
import { version as PLUGIN_VERSION } from '../package.json'
export function createSettings(React, store) {
  const { createElement: h, Fragment, useEffect, useRef, useState } = React
  const { useDelightSettings, useDelightHabits, updateDelightSettings, recordHabit, resetHabitStore } = store
  function SettingSwitch({ label, checked, onChange }) {
    return h('button', {
      type: 'button',
      role: 'switch',
      'aria-checked': checked,
      'aria-label': label,
      className: 'dshg-switch',
      onClick: () => onChange(!checked),
    })
  }

  const Gallery = createGallery(React, store)
  const PackPanel = createPackPanel(React, store, SettingSwitch)
  const useTurn = createUseTurn(React)
  const useSkins = createUseSkins(React)
  const Ticket = createTicket(React, store)
  const desk = createDesk()
  const Attention = createAttention(React, store.activity, desk)
  const { Monitor, Peek, Mark } = createMonitorUI(React)
  const { Partner, PartnerPanel } = createCompanion(React, store)
  const tabs = ['layers', 'partner', 'ticket', 'packs']

  function fillTemplate(template, values) {
    return String(template || '').replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ''))
  }

  function HabitPanel({ copy, language, settings, habits, toggleRow }) {
    const [resetDone, setResetDone] = useState(false)
    const triggerTotal = habitTotalTriggers(habits)
    const topTrigger = habitTopTrigger(habits)
    const topHour = habitTopHour(habits)
    const topName = topTrigger
      ? topTrigger.name === 'personal'
        ? language === 'zh'
          ? '专属彩蛋'
          : 'Personal delight'
        : topTrigger.name === 'prompt'
          ? language === 'zh'
            ? '中文提示词'
            : 'Chinese prompts'
          : topTrigger.name
      : ''
    const stats = [
      fillTemplate(copy.visits, { days: habits.daysSeen.length, streak: habitDayStreak(habits) }),
      fillTemplate(copy.actions, { triggers: triggerTotal, clicks: habits.stampClicks }),
    ]
    if (topTrigger) stats.push(fillTemplate(copy.topTrigger, { name: topName, count: topTrigger.count }))
    if (topHour) stats.push(fillTemplate(copy.topHour, { hour: topHour.hour }))

    return h(
      'section',
      { className: 'dshg-tracking' },
      toggleRow(
        'trackHabits',
        copy.track,
        settings.quiet ? copy.profileHint + ' ' + copy.paused : copy.profileHint,
      ),
      resetDone ||
        habits.daysSeen.length ||
        triggerTotal ||
        habits.stampClicks ||
        Object.keys(habits.journal.earned).length ||
        habits.journal.pending.length
        ? h(
            'details',
            { className: 'dshg-details' },
            h('summary', null, copy.profile),
            stats.map((line, i) => h('div', { key: i, className: 'dshg-profile-line' }, line)),
            h(
              'button',
              {
                type: 'button',
                className: 'dshg-reset',
                onClick: () => {
                  resetHabitStore()
                  store.activity.resetJournalClock()
                  setResetDone(true)
                },
              },
              resetDone ? copy.resetDone : copy.resetHabits,
            ),
          )
        : null,
    )
  }

  function PersonalEggsPanel({ copy, language, settings, updateSettings }) {
    const [triggerDraft, setTriggerDraft] = useState(settings.customTrigger)
    const [stampDraft, setStampDraft] = useState(settings.customStamp)
    const [toneDraft, setToneDraft] = useState(settings.customTone)
    const [message, setMessage] = useState('')
    const [messageError, setMessageError] = useState(false)

    useEffect(() => {
      setTriggerDraft(settings.customTrigger)
      setStampDraft(settings.customStamp)
      setToneDraft(settings.customTone)
    }, [settings.customTrigger, settings.customStamp, settings.customTone])

    const saveCustom = () => {
      const trigger = triggerDraft
        .replace(/\u00A0/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
      const stamp = stampDraft.trim()
      if (!trigger && !stamp) {
        updateSettings({ customTrigger: '', customStamp: '', customTone: toneDraft })
        setMessage(copy.saved)
        setMessageError(false)
        return
      }
      if (!trigger || !stamp) {
        setMessage(copy.customNeedBoth)
        setMessageError(true)
        return
      }
      if (Array.from(trigger).length > 24 || Array.from(stamp).length > 12) {
        setMessage(copy.customTooLong)
        setMessageError(true)
        return
      }
      if (sanitizePacks(settings.packs, trigger).length !== settings.packs.length) {
        setMessage(language === 'zh' ? '触发词与彩蛋包冲突。' : 'Trigger conflicts with a pack.')
        setMessageError(true)
        return
      }
      if (
        !isValidCustomTrigger(trigger) ||
        (Object.hasOwn(CHINESE, trigger) && trigger !== settings.customTrigger)
      ) {
        setMessage(copy.customReserved)
        setMessageError(true)
        return
      }
      updateSettings({ customTrigger: trigger, customStamp: stamp, customTone: toneDraft })
      setMessage(copy.saved)
      setMessageError(false)
    }

    const toneLabels = {
      classic: copy.toneClassic,
      green: copy.toneGreen,
      blue: copy.toneBlue,
      amber: copy.toneAmber,
    }

    return h(
      Fragment,
      null,
      h(
        'div',
        { className: 'dshg-group' },
        h('p', { className: 'dshg-row-hint' }, copy.customHint),
        h(
          'label',
          { className: 'dshg-field' },
          h('span', { className: 'dshg-field-label' }, copy.customTriggerLabel),
          h('input', {
            className: 'dshg-input',
            type: 'text',
            value: triggerDraft,
            maxLength: 24,
            placeholder: copy.customTriggerPlaceholder,
            onChange: (event) => {
              setMessage('')
              setTriggerDraft(event.target.value)
            },
          }),
        ),
        h(
          'label',
          { className: 'dshg-field' },
          h('span', { className: 'dshg-field-label' }, copy.customStampLabel),
          h('input', {
            className: 'dshg-input',
            type: 'text',
            value: stampDraft,
            maxLength: 12,
            placeholder: copy.customStampPlaceholder,
            onChange: (event) => {
              setMessage('')
              setStampDraft(event.target.value)
            },
          }),
        ),
        h(
          'div',
          { className: 'dshg-field' },
          h('span', { className: 'dshg-field-label' }, copy.customToneLabel),
          h(
            'div',
            {
              className: 'dshg-segment dshg-tone-segment',
              role: 'group',
              'aria-label': copy.customToneLabel,
            },
            CUSTOM_TONES.map((tone) =>
              h(
                'button',
                {
                  key: tone,
                  type: 'button',
                  className: 'dshg-seg-btn dshg-tone-btn',
                  'aria-pressed': toneDraft === tone,
                  onClick: () => {
                    setToneDraft(tone)
                    setMessage('')
                  },
                },
                h('span', { className: 'dshg-tone-dot', 'data-tone': tone, 'aria-hidden': 'true' }),
                toneLabels[tone],
              ),
            ),
          ),
        ),
        h(
          'div',
          { className: 'dshg-actions' },
          h('button', { type: 'button', className: 'dshg-save', onClick: saveCustom }, copy.saveCustom),
        ),
        message
          ? h(
              'div',
              {
                className: 'dshg-message',
                'data-error': String(messageError),
                role: 'status',
                'aria-live': 'polite',
              },
              message,
            )
          : null,
      ),
    )
  }

  function DelightsSettingsButton({
    locale,
    useDocumentPortal,
    useMobile,
    sessionId,
    useInput,
    useSession,
    useChat,
    useSessionStatus,
    useSessions,
    useWorkspaces,
    openSession,
  }) {
    const language = languageOf(locale)
    const copy = SETTINGS_COPY[language] || SETTINGS_COPY.en
    const settings = useDelightSettings()
    const habits = useDelightHabits()
    const Portal = useDocumentPortal()
    const mobile = useMobile()
    const [open, setOpen] = useState(false)
    const [watch, setWatch] = useState(false)
    const [receipt, setReceipt] = useState(null)
    const compact = settings.displayMode === 'compact'
    function showReceipt() {
      if (settings.quiet) return
      setOpen(false)
      setReceipt(sessionId)
      setWatch(true)
    }
    useEffect(() => {
      if (desk.receiptFor(sessionId) && !settings.quiet) {
        setReceipt(sessionId)
        setWatch(true)
      } else setReceipt(null)
      desk.clearReceipt()
    }, [sessionId])
    const attention = (anchor) =>
      h(Attention, {
        sessionId,
        language,
        openSession,
        Portal,
        useSessionStatus,
        useSessions,
        useWorkspaces,
        key: sessionId,
        mobile,
        settings: displaySettings(settings),
        showReceipt,
        expand: (filter) => {
          desk.filter = filter
          desk.scope = ''
          showMonitor()
        },
        ...anchor,
      })
    const showMonitor = () => {
      if (settings.quiet) return
      setOpen(false)
      setReceipt(null)
      setWatch(true)
    }
    useEffect(() => {
      if (settings.quiet || open) setWatch(false)
    }, [settings.quiet, open])
    const [page, setPage] = useState('layers')
    const tab = tabs.includes(page) ? page : 'layers'
    const focusAfterNavigation = useRef(null)
    const skins = useSkins()
    const follow = !settings.quiet && (settings.companion || watch || (open && tab === 'partner'))
    const liveMood = useTurn({ sessionId, useInput, useSession, useChat }, follow)
    const liveProp = useWorkProp({ sessionId, useSessionStatus, useChat }, follow)
    const buttonRef = useRef(null)
    const dialogRef = useRef(null)
    const previousFocusRef = useRef(null)
    function openPage(id) {
      if (!open) {
        previousFocusRef.current = window.document.activeElement
        setOpen(true)
        recordHabit('settingsOpen')
      }
      setPage(id)
      if (id === 'ticket') store.activity.dismiss()
    }

    function navigate(id) {
      focusAfterNavigation.current = id === 'layers' ? 'dshg-link-' + page : 'dshg-back'
      setPage(id)
    }

    useEffect(() => {
      if (!open || !focusAfterNavigation.current) return
      dialogRef.current?.querySelector('#' + focusAfterNavigation.current)?.focus()
      focusAfterNavigation.current = null
    }, [open, page])

    useEffect(() => {
      if (!open) return undefined
      const dialog = dialogRef.current
      if (dialog && typeof dialog.focus === 'function') dialog.focus()
      const onKey = (event) => {
        if (event.key === 'Escape') {
          setOpen(false)
          return
        }
        if (event.key !== 'Tab' || !dialog) return
        const focusables = Array.from(
          dialog.querySelectorAll(
            'summary, button:not([disabled]):not([tabindex="-1"]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
          ),
        ).filter(
          (element) => element.getAttribute('aria-hidden') !== 'true' && element.getClientRects().length > 0,
        )
        if (focusables.length === 0) {
          event.preventDefault()
          dialog.focus()
          return
        }
        const active = window.document.activeElement
        const activeIndex = focusables.indexOf(active)
        if (activeIndex === -1) {
          event.preventDefault()
          ;(event.shiftKey ? focusables[focusables.length - 1] : focusables[0]).focus()
          return
        }
        if (!event.shiftKey && activeIndex === focusables.length - 1) {
          event.preventDefault()
          focusables[0].focus()
        } else if (event.shiftKey && activeIndex === 0) {
          event.preventDefault()
          focusables[focusables.length - 1].focus()
        }
      }
      window.addEventListener('keydown', onKey)
      return () => {
        window.removeEventListener('keydown', onKey)
        const previous = previousFocusRef.current
        if (previous && previous.isConnected && typeof previous.focus === 'function') previous.focus()
        else if (
          buttonRef.current &&
          buttonRef.current.isConnected &&
          typeof buttonRef.current.focus === 'function'
        )
          buttonRef.current.focus()
      }
    }, [open])

    const toggleRow = (key, title, hint, icon = null) =>
      h(
        'div',
        { className: 'dshg-row', key },
        icon,
        h(
          'div',
          { className: 'dshg-row-copy' },
          h('div', { className: 'dshg-row-title' }, title),
          h('div', { className: 'dshg-row-hint' }, hint),
        ),
        h(SettingSwitch, {
          label: title,
          checked: settings[key],
          onChange: (checked) => {
            if (key === 'quiet' && checked) recordHabit('quietOn')
            updateDelightSettings({ [key]: checked })
          },
        }),
      )

    function choices(key, items) {
      return h(
        'section',
        { className: 'dshg-group' },
        h('h3', { className: 'dshg-group-title' }, copy[key]),
        h('p', { className: 'dshg-row-hint' }, copy[key + 'Hint']),
        h(
          'div',
          { className: 'dshg-segment', role: 'group', 'aria-label': copy[key] },
          items.map(([value, label]) =>
            h(
              'button',
              {
                type: 'button',
                key: value,
                className: 'dshg-seg-btn',
                'aria-pressed': settings[key] === value,
                onClick: () =>
                  updateDelightSettings({
                    [key]: value,
                    ...(key === 'displayMode' ? { companion: true } : {}),
                  }),
              },
              label,
            ),
          ),
        ),
      )
    }

    function icon(name) {
      const paths = {
        quiet: 'M20.9 13A9 9 0 0 1 11 3a9 9 0 1 0 9.9 10Z',
        composer: 'M10 3c0 6-3 9-8 9 5 0 8 3 8 9 0-6 3-9 8-9-5 0-8-3-8-9ZM19 2v5m-2.5-2.5h5M19 17v4m-2-2h4',
        stamps: 'M4 20h16M4 16v-2a3 3 0 0 1 3-3h2V9a4 4 0 1 1 6 0v2h2a3 3 0 0 1 3 3v2Z',
        effects: 'M4 7h6m4 0h6M4 17h9m4 0h3M10 5v4M17 15v4',
        mine: 'M4 20l4.5-1L20 7.5a2.5 2.5 0 0 0-3.5-3.5L5 15.5Zm10-13.5 3.5 3.5M13 20h7',
        album:
          'M5 3h13a1 1 0 0 1 1 1v16H6a2 2 0 0 1-2-2V5a2 2 0 0 1 1-2Zm-1 15a2 2 0 0 1 2-2h13M9 3v6l2-1.5L13 9V3',
        back: 'm14 6-6 6 6 6',
        next: 'm10 6 6 6-6 6',
      }
      return h(
        'svg',
        {
          viewBox: '0 0 24 24',
          width: 19,
          height: 19,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          'data-symbol': name,
        },
        h('path', { d: paths[name] }),
      )
    }

    function homeLink(id, description) {
      return h(
        'button',
        { id: 'dshg-link-' + id, className: 'dshg-link', type: 'button', onClick: () => navigate(id) },
        icon(id),
        h(
          'span',
          { className: 'dshg-row-copy' },
          h('span', { className: 'dshg-row-title' }, copy.tabs[id]),
          h('span', { className: 'dshg-row-hint' }, description),
        ),
        icon('next'),
      )
    }

    function content() {
      switch (page) {
        case 'partner':
          return h(PartnerPanel, { skins, liveMood, liveProp, settings, language, sessionId, toggleRow })
        case 'ticket':
          return h(Ticket, { settings, habits, language, sessionId, toggleRow, showReceipt })
        case 'packs':
          return h(PackPanel, { settings, language, skin: skins.view })
        case 'mine':
          return h(PersonalEggsPanel, { copy, language, settings, updateSettings: updateDelightSettings })
        case 'album':
          return h(
            Fragment,
            null,
            h(HabitPanel, { copy, language, settings, habits, toggleRow }),
            h(Gallery, { settings, habits, language, copy }),
          )
        case 'effects':
          return h(
            Fragment,
            null,
            toggleRow('fortune', copy.fortune, copy.fortuneHint),
            toggleRow('pulses', copy.pulses, copy.pulsesHint),
            toggleRow('confetti', copy.confetti, copy.confettiHint),
            choices('cooldown', [
              [0, copy.off],
              ...[3, 10].map((v) => [v, v + (language === 'zh' ? ' 秒' : ' s')]),
            ]),
            choices(
              'duration',
              ['short', 'normal', 'long'].map((id) => [id, copy[id]]),
            ),
          )
        default:
          return h(
            'div',
            { className: 'dshg-home' },
            h(
              'div',
              { className: 'dshg-quiet', 'data-active': settings.quiet },
              toggleRow('quiet', copy.quiet, settings.quiet ? copy.paused : copy.quietHint, icon('quiet')),
            ),
            choices(
              'displayMode',
              language === 'zh'
                ? [
                    ['buddy', '陪伴'],
                    ['work', '工作'],
                    ['compact', '极简'],
                  ]
                : [
                    ['buddy', 'Buddy'],
                    ['work', 'Work'],
                    ['compact', 'Minimal'],
                  ],
            ),
            toggleRow(
              'onlyRequests',
              language === 'zh' ? '仅在等我回应时举牌' : 'Only flag requests',
              language === 'zh'
                ? '限审批、提问和计划确认等交互，其他动态仍可在看板查看'
                : 'Approvals, questions and reviews only. Other updates stay on the board.',
            ),
            toggleRow('composer', copy.composer, copy.composerHint, icon('composer')),
            toggleRow('stamps', copy.stamps, copy.stampsHint, icon('stamps')),
            homeLink('effects', copy.effectsHint),
            h(
              'div',
              { className: 'dshg-shortcuts' },
              homeLink('mine', settings.customTrigger || copy.mineHint),
              homeLink(
                'album',
                fillTemplate(copy.albumHint, {
                  count: unlockedPersonalEggs(habits).length,
                  total: PERSONAL_EGGS.length,
                }),
              ),
            ),
          )
      }
    }

    return h(
      Fragment,
      null,
      h(
        'button',
        {
          type: 'button',
          className: 'dshg-button',
          title: copy.button,
          'aria-label': copy.button,
          'aria-expanded': open,
          ref: buttonRef,
          onClick: () => {
            if (open) setOpen(false)
            else openPage('layers')
          },
        },
        h('span', { className: 'dshg-button-icon', 'aria-hidden': 'true' }, '⚙'),
        mobile ? null : h('span', null, copy.button),
      ),
      compact && settings.companion && !watch && !open && !settings.quiet && attention({ compact: true }),
      watch &&
        !open &&
        !settings.quiet &&
        h(
          Portal,
          null,
          attention({
            renderBoard: (view) =>
              h(Monitor, {
                key: sessionId,
                sessionId,
                language,
                liveProp,
                liveMood,
                view,
                initialReceipt: !!sessionId && receipt === sessionId,
                close: () => setWatch(false),
              }),
          }),
        ),
      !compact && !settings.quiet && !open && settings.companion
        ? h(
            Portal,
            null,
            h(Partner, {
              skin: skins.view,
              liveMood,
              liveProp,
              key: sessionId,
              sessionId,
              language,
              settings: displaySettings(settings),
              openPage,
              Peek,
              attention,
              watch,
              showMonitor,
              useInput,
              buttonRef,
              mobile,
            }),
          )
        : null,
      open
        ? h(
            Portal,
            null,
            h(
              'div',
              { className: 'dshg-backdrop', onClick: () => setOpen(false) },
              h(
                'section',
                {
                  className: 'dshg-panel',
                  'data-page': page,
                  role: 'dialog',
                  'aria-modal': true,
                  'aria-label': copy.title,
                  tabIndex: -1,
                  ref: dialogRef,
                  onClick: (event) => event.stopPropagation(),
                },
                h(
                  'div',
                  { className: 'dshg-head' },
                  h('h2', { className: 'dshg-title' }, copy.title),
                  !settings.quiet &&
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'dshm-link',
                        onClick: showMonitor,
                      },
                      h(Mark),
                      language === 'zh' ? '工作中心' : 'Work center',
                    ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'dshg-close',
                      title: copy.close,
                      'aria-label': copy.close,
                      onClick: () => setOpen(false),
                    },
                    '×',
                  ),
                ),
                h(
                  'div',
                  {
                    className: 'dshg-tabs',
                    role: 'tablist',
                    'aria-label': copy.title,
                    onKeyDown: (event) => {
                      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
                      event.preventDefault()
                      const step = event.key === 'ArrowLeft' ? -1 : 1
                      const next = tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length]
                      openPage(next)
                      window.setTimeout(() => {
                        const target =
                          dialogRef.current && dialogRef.current.querySelector('#dshg-tab-' + next)
                        if (target && typeof target.focus === 'function') target.focus()
                      }, 0)
                    },
                  },
                  tabs.map((key) =>
                    h(
                      'button',
                      {
                        key,
                        type: 'button',
                        role: 'tab',
                        className: 'dshg-tab',
                        'aria-selected': tab === key,
                        'aria-controls': 'dshg-panel-' + key,
                        id: 'dshg-tab-' + key,
                        tabIndex: tab === key ? 0 : -1,
                        onClick: () => openPage(key),
                      },
                      copy.tabs[key],
                    ),
                  ),
                ),
                h(
                  'div',
                  {
                    key: page,
                    role: 'tabpanel',
                    className: 'dshg-body',
                    onToggleCapture: (event) => {
                      if (event.target.open) event.target.scrollIntoView({ block: 'nearest' })
                    },
                    id: 'dshg-panel-' + tab,
                    'aria-labelledby': 'dshg-tab-' + tab,
                  },
                  !tabs.includes(page) &&
                    h(
                      'div',
                      { className: 'dshg-subhead' },
                      h(
                        'button',
                        {
                          type: 'button',
                          id: 'dshg-back',
                          className: 'dshg-back',
                          'aria-label': copy.back,
                          title: copy.back,
                          onClick: () => navigate('layers'),
                        },
                        icon('back'),
                      ),
                      h('h3', null, copy.tabs[page]),
                    ),
                  content(),
                ),
                h(
                  'div',
                  { className: 'dshg-footer' },
                  h('span', null, copy.footer),
                  h('span', null, 'v' + PLUGIN_VERSION),
                ),
              ),
            ),
          )
        : null,
    )
  }
  return DelightsSettingsButton
}
