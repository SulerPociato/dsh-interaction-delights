import { sessionNavigator } from './attention.js'
import { createActivity } from './activity.js'
import {
  createStore,
  displaySettings,
  SETTINGS_STORAGE_KEY,
  HABITS_STORAGE_KEY,
  DEFAULT_SETTINGS,
  sanitizeSettings,
  durationScale,
} from './store.js'
import {
  PERSONAL_EGGS,
  sanitizeHabits,
  habitTotalTriggers,
  habitEveningCount,
  habitDayStreak,
  habitTopHour,
  habitTopTrigger,
  unlockedPersonalEggs,
  resolvePersonalEgg,
} from './habits.js'
import { stampKeyForReply, replyTextForTurn, TURN_STAMP_WORDS, STAMP_TONES } from './stamps.js'
import { runtimePulseText, consumeRuntimeSnapshot, runtimeEventMatchesSession } from './runtime.js'
import { isValidCustomTrigger, normalizeTriggerText, personalTriggerAtEnd, triggerAtEnd } from './triggers.js'
import { createSession, SESSION_FORTUNES } from './session.js'
import { celebration, createOverlay } from './overlay.js'
import { createComposer } from './composer.js'
import { SETTINGS_COPY } from './locale.js'
import { createSettings } from './settings.js'
import { version as PLUGIN_VERSION } from '../package.json'

window.__ModuleLoader__.load({
  id: 'dsh-interaction-delights',
  factory(require) {
    const React = require('react')

    const h = React.createElement
    const store = createStore(React)
    store.activity = createActivity(React, store, window)
    const { updateDelightSettings, recordHabit, resetHabitStore } = store
    const effects = {
      ...store,
      useDelightSettings: () => displaySettings(store.useDelightSettings()),
      getSettings: () => displaySettings(store.getSettings()),
    }
    const { TurnSeal, SessionFortune, getSession } = createSession(React, effects, celebration)
    const FrameDelights = createOverlay(React, effects, getSession)
    const ComposerDelights = createComposer(React, effects)
    const DelightsSettingsButton = createSettings(React, store)
    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const openSession = sessionNavigator(ctx)
        ctx.inject?.(['uiSession', 'uiSession:sessionStatus'], (scope) => {
          scope.effect(() => store.activity.bindStatus(scope.uiSession.sessionStatus))
        })
        store.visit()
        ctx.slots.inject('conversation.input.overlay', () =>
          ctx.slots.register(
            {
              name: 'conversation.input.overlay',
              id: 'composer-trigger-delights',
              order: 50,
              label: 'Composer trigger delights',
            },
            (props) => h(ComposerDelights, { ...props, locale: ctx.locale }),
          ),
        )
        ctx.slots.inject('conversation.chat.turnTail', () =>
          ctx.slots.register(
            {
              name: 'conversation.chat.turnTail',
              id: 'turn-tail-delights',
              order: 25,
              label: 'Turn seal delights',
            },
            (props) => h(TurnSeal, { ...props, locale: ctx.locale }),
          ),
        )
        ctx.slots.inject('conversation.session.header.actions', () =>
          ctx.slots.register(
            {
              name: 'conversation.session.header.actions',
              id: 'session-fortune-delights',
              order: 30,
              label: 'Session fortune',
            },
            (props) => h(SessionFortune, { key: props.sessionId, ...props, locale: ctx.locale }),
          ),
        )
        ctx.slots.inject('conversation.input.right', () =>
          ctx.slots.register(
            {
              name: 'conversation.input.right',
              id: 'delights-settings',
              order: 70,
              label: 'Delight settings',
            },
            (props) => h(DelightsSettingsButton, { ...props, openSession, locale: ctx.locale }),
          ),
        )
        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register(
            {
              name: 'shell.overlay',
              id: 'frame-delights',
              order: 110,
              label: 'Frame confetti delights',
            },
            () => h(FrameDelights, { locale: ctx.locale }),
          ),
        )
      },
      __testing: {
        PLUGIN_VERSION,
        observeStorage: store.observeStorage,
        SETTINGS_STORAGE_KEY,
        DEFAULT_SETTINGS,
        sanitizeSettings,
        durationScale,
        stampKeyForReply,
        replyTextForTurn,
        TURN_STAMP_WORDS,
        STAMP_TONES,
        runtimePulseText,
        consumeRuntimeSnapshot,
        runtimeEventMatchesSession,
        personalTriggerAtEnd,
        triggerAtEnd,
        HABITS_STORAGE_KEY,
        PERSONAL_EGGS,
        isValidCustomTrigger,
        normalizeTriggerText,
        sanitizeHabits,
        getHabits: store.getHabits,
        recordHabit,
        resetHabits: resetHabitStore,
        habitTotalTriggers,
        habitEveningCount,
        habitDayStreak,
        habitTopHour,
        habitTopTrigger,
        unlockedPersonalEggs,
        resolvePersonalEgg,
        SESSION_FORTUNES,
        SETTINGS_COPY,
        getSettings: store.getSettings,
        updateSettings: updateDelightSettings,
        resetSettings: () => updateDelightSettings({ ...DEFAULT_SETTINGS }),
      },
    }
  },
})
