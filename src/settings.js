import { createUseSkins } from './skins.js'
import { createUseTurn } from './turn.js'
import { createTicket } from './ticket.js'
import { createCompanion } from './companion.js'
import { createGallery } from './gallery.js'
import { createPackPanel } from './pack-panel.js'
import { sanitizePacks } from './packs.js'
import { CHINESE } from './triggers.js'
import { languageOf, SETTINGS_COPY } from './locale.js'
import { habitTotalTriggers, habitTopTrigger, habitTopHour, habitDayStreak } from './habits.js'
import { isValidCustomTrigger } from './triggers.js'
import { CUSTOM_TONES } from './store.js'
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
  const { Partner, PartnerPanel } = createCompanion(React, store)
  const tabs = ['layers', 'partner', 'ticket', 'mine', 'album', 'packs']

  function fillTemplate(template, values) {
    return String(template || '').replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ''))
  }

  function PersonalEggsPanel({ copy, language, settings, habits, updateSettings }) {
    const [triggerDraft, setTriggerDraft] = useState(settings.customTrigger)
    const [stampDraft, setStampDraft] = useState(settings.customStamp)
    const [toneDraft, setToneDraft] = useState(settings.customTone)
    const [message, setMessage] = useState('')
    const [messageError, setMessageError] = useState(false)
    const [resetDone, setResetDone] = useState(false)

    useEffect(() => {
      setTriggerDraft(settings.customTrigger)
      setStampDraft(settings.customStamp)
      setToneDraft(settings.customTone)
    }, [settings.customTrigger, settings.customStamp, settings.customTone])

    const triggerTotal = habitTotalTriggers(habits)
    const topTrigger = habitTopTrigger(habits)
    const topHour = habitTopHour(habits)
    const topName = topTrigger
      ? topTrigger.name === 'personal'
        ? language === 'zh'
          ? '专属彩蛋'
          : 'Personal delight'
        : topTrigger.name
      : ''
    const stats = [
      fillTemplate(copy.visits, { days: habits.daysSeen.length, streak: habitDayStreak(habits) }),
      fillTemplate(copy.actions, { triggers: triggerTotal, clicks: habits.stampClicks }),
    ]
    if (topTrigger) stats.push(fillTemplate(copy.topTrigger, { name: topName, count: topTrigger.count }))
    if (topHour) stats.push(fillTemplate(copy.topHour, { hour: topHour.hour }))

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
        h(
          'div',
          { className: 'dshg-row' },
          h('div', { className: 'dshg-row-title' }, copy.track),
          h(SettingSwitch, {
            label: copy.track,
            checked: settings.trackHabits,
            onChange: (trackHabits) => updateSettings({ trackHabits }),
          }),
        ),
        h('p', { className: 'dshg-row-hint' }, copy.profileHint),
        h(
          'div',
          { className: 'dshg-profile' },
          stats.map((line, index) => h('div', { key: index, className: 'dshg-profile-line' }, line)),
          h(
            'button',
            {
              type: 'button',
              className: 'dshg-reset',
              onClick: () => {
                resetHabitStore()
                setResetDone(true)
                setMessage('')
                setMessageError(false)
              },
            },
            resetDone ? copy.resetDone : copy.resetHabits,
          ),
        ),
      ),
      h(
        'div',
        { className: 'dshg-group' },
        h('h3', { className: 'dshg-group-title' }, copy.customTitle),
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
            { className: 'dshg-segment dshg-tone-segment', role: 'group', 'aria-label': copy.customToneLabel },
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
  }) {
    const language = languageOf(locale)
    const copy = SETTINGS_COPY[language] || SETTINGS_COPY.en
    const settings = useDelightSettings()
    const habits = useDelightHabits()
    const Portal = useDocumentPortal()
    const mobile = useMobile()
    const [open, setOpen] = useState(false)
    const [tab, setTab] = useState('layers')
    const skins = useSkins()
    const liveMood = useTurn(
      { sessionId, useInput, useSession, useChat },
      !settings.quiet && (settings.companion || (open && tab === 'partner')),
    )
    const buttonRef = useRef(null)
    const dialogRef = useRef(null)
    const previousFocusRef = useRef(null)
    function openPage(id) {
      if (!open) {
        previousFocusRef.current = window.document.activeElement
        setOpen(true)
        recordHabit('settingsOpen')
      }
      setTab(id)
      if (id === 'ticket') store.activity.dismiss()
    }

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
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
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

    const toggleRow = (key, title, hint) =>
      h(
        'div',
        { className: 'dshg-row', key },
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

    const durations = ['short', 'normal', 'long']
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
            const next = !open
            if (next) previousFocusRef.current = window.document.activeElement
            setOpen(next)
            if (next) recordHabit('settingsOpen')
          },
        },
        h('span', { className: 'dshg-button-icon', 'aria-hidden': 'true' }, '⚙'),
        mobile ? null : h('span', null, copy.button),
      ),
      !settings.quiet && !open && settings.companion
        ? h(
            Portal,
            null,
            h(Partner, {
              skin: skins.active,
              liveMood,
              key: sessionId,
              sessionId,
              language,
              settings,
              openPage,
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
                  h(
                    'div',
                    null,
                    h('h2', { className: 'dshg-title' }, copy.title),
                    h('p', { className: 'dshg-subtitle' }, copy.subtitle),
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
                    onKeyDown: (event) => {
                      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
                      event.preventDefault()
                      const step = event.key === 'ArrowLeft' ? -1 : 1
                      const next = tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length]
                      setTab(next)
                      window.setTimeout(() => {
                        const target = dialogRef.current && dialogRef.current.querySelector('#dshg-tab-' + next)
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
                        onClick: () => setTab(key),
                      },
                      copy.tabs[key],
                    ),
                  ),
                ),
                h(
                  'div',
                  {
                    key: tab,
                    role: 'tabpanel',
                    className: 'dshg-body',
                    id: 'dshg-panel-' + tab,
                    'aria-labelledby': 'dshg-tab-' + tab,
                  },
                  tab === 'ticket'
                    ? h(Ticket, { settings, language, sessionId, toggleRow })
                    : tab === 'partner'
                      ? h(PartnerPanel, { skins, liveMood, settings, language, sessionId, toggleRow, openPage })
                      : tab === 'album'
                        ? h(Gallery, { settings, habits, language, copy })
                        : tab === 'packs'
                          ? h(PackPanel, { settings, language })
                          : tab === 'mine'
                            ? h(PersonalEggsPanel, {
                                copy,
                                language,
                                settings,
                                habits,
                                updateSettings: updateDelightSettings,
                              })
                            : h(
                                Fragment,
                                null,
                                h(
                                  'div',
                                  { className: 'dshg-group' },
                                  toggleRow('quiet', copy.quiet, copy.quietHint),
                                ),
                                h(
                                  'div',
                                  { className: 'dshg-group' },
                                  h('h3', { className: 'dshg-group-title' }, copy.cooldown),
                                  h('p', { className: 'dshg-row-hint' }, copy.cooldownHint),
                                  h(
                                    'div',
                                    { className: 'dshg-segment', role: 'group', 'aria-label': copy.cooldown },
                                    [0, 3, 10].map((cooldown) =>
                                      h(
                                        'button',
                                        {
                                          key: cooldown,
                                          type: 'button',
                                          className: 'dshg-seg-btn',
                                          'aria-pressed': settings.cooldown === cooldown,
                                          onClick: () => updateDelightSettings({ cooldown }),
                                        },
                                        cooldown ? cooldown + (language === 'zh' ? ' 秒' : ' s') : copy.off,
                                      ),
                                    ),
                                  ),
                                ),

                                h(
                                  'div',
                                  { className: 'dshg-group' },
                                  h('h3', { className: 'dshg-group-title' }, copy.layers),
                                  toggleRow('composer', copy.composer, copy.composerHint),
                                  toggleRow('stamps', copy.stamps, copy.stampsHint),
                                  toggleRow('fortune', copy.fortune, copy.fortuneHint),
                                  toggleRow('pulses', copy.pulses, copy.pulsesHint),
                                  toggleRow('confetti', copy.confetti, copy.confettiHint),
                                ),
                                h(
                                  'div',
                                  { className: 'dshg-group' },
                                  h('h3', { className: 'dshg-group-title' }, copy.duration),
                                  h('p', { className: 'dshg-row-hint' }, copy.durationHint),
                                  h(
                                    'div',
                                    { className: 'dshg-segment', role: 'group', 'aria-label': copy.duration },
                                    durations.map((value) =>
                                      h(
                                        'button',
                                        {
                                          key: value,
                                          type: 'button',
                                          className: 'dshg-seg-btn',
                                          'aria-pressed': settings.duration === value,
                                          onClick: () => updateDelightSettings({ duration: value }),
                                        },
                                        copy[value],
                                      ),
                                    ),
                                  ),
                                ),
                              ),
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
