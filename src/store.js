import { outfits } from './skits.js'
import { advanceJournal } from './growth.js'
import { sanitizePacks } from './packs.js'
import {
  PERSONAL_EGGS,
  HABITS_DAYS_LIMIT,
  cloneDefaultHabits,
  sanitizeHabits,
  localDateKey,
} from './habits.js'
import { isValidCustomTrigger, clampText } from './triggers.js'
const SETTINGS_STORAGE_KEY = 'dsh-interaction-delights:settings:v1'
const HABITS_STORAGE_KEY = 'dsh-interaction-delights:habits:v1'
const DEFAULT_SETTINGS = Object.freeze({
  quiet: false,
  displayMode: 'buddy',
  onlyRequests: false,
  companion: true,
  collaboration: true,
  receiptStats: false,
  whaleColor: 'blue',
  whaleSize: 'regular',
  outfit: 'none',
  whalePosition: null,
  trackHabits: false,
  cooldown: 3,
  packs: [],
  composer: true,
  promptEggs: true,
  stamps: true,
  fortune: true,
  pulses: true,
  confetti: true,
  duration: 'normal',
  customTrigger: '',
  customStamp: '',
  customTone: 'classic',
  favoriteEgg: '',
})
const DURATION_SCALES = Object.freeze({ short: 0.7, normal: 1, long: 1.5 })
const CUSTOM_TONES = ['classic', 'green', 'blue', 'amber']
function sanitizeSettings(raw) {
  const value = raw && typeof raw === 'object' ? raw : {}
  const next = { ...DEFAULT_SETTINGS }
  for (const key of [
    'quiet',
    'onlyRequests',
    'companion',
    'collaboration',
    'receiptStats',
    'trackHabits',
    'composer',
    'promptEggs',
    'stamps',
    'fortune',
    'pulses',
    'confetti',
  ]) {
    if (typeof value[key] === 'boolean') next[key] = value[key]
  }
  if (['buddy', 'work', 'compact'].includes(value.displayMode)) next.displayMode = value.displayMode
  if (value.duration === 'short' || value.duration === 'normal' || value.duration === 'long') {
    next.duration = value.duration
  }
  if (typeof value.outfit === 'string' && Object.hasOwn(outfits, value.outfit)) next.outfit = value.outfit
  if (['small', 'regular', 'large'].includes(value.whaleSize)) next.whaleSize = value.whaleSize
  if (['blue', 'mint', 'lilac'].includes(value.whaleColor)) next.whaleColor = value.whaleColor
  if (
    Array.isArray(value.whalePosition) &&
    value.whalePosition.length === 2 &&
    value.whalePosition.every((v) => Number.isFinite(v) && v >= 0 && v <= 1)
  )
    next.whalePosition = [...value.whalePosition]
  const trigger = String(value.customTrigger || '')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const stamp = clampText(value.customStamp, 12)
  if (trigger && stamp && isValidCustomTrigger(trigger)) {
    next.customTrigger = trigger
    next.customStamp = stamp
  } else {
    next.customTrigger = ''
    next.customStamp = ''
  }
  if ([0, 3, 10].includes(value.cooldown)) next.cooldown = value.cooldown
  next.packs = sanitizePacks(value.packs, next.customTrigger)
  next.customTone = CUSTOM_TONES.includes(value.customTone) ? value.customTone : 'classic'
  next.favoriteEgg = PERSONAL_EGGS.some((egg) => egg.id === value.favoriteEgg) ? value.favoriteEgg : ''
  return next
}
function durationScale(settings) {
  return DURATION_SCALES[settings && settings.duration] || 1
}
// Project a mode onto the existing preferences without overwriting the user's individual switches.
export function displaySettings(raw) {
  if (raw.displayMode !== 'compact' && raw.displayMode !== 'work') return raw
  return {
    ...raw,
    composer: false,
    promptEggs: false,
    fortune: false,
    stamps: false,
    confetti: false,
    collaboration: false,
    pulses: raw.displayMode === 'work' && raw.pulses,
  }
}

export function createStore({ useState, useEffect }) {
  let currentSettings = (() => {
    try {
      return sanitizeSettings(JSON.parse(window.localStorage.getItem(SETTINGS_STORAGE_KEY) || 'null'))
    } catch {
      return { ...DEFAULT_SETTINGS }
    }
  })()
  const settingsSubscribers = new Set()

  function updateDelightSettings(patch) {
    const next = sanitizeSettings({ ...currentSettings, ...patch })
    if (JSON.stringify(next) === JSON.stringify(currentSettings)) return
    currentSettings = next
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next))
    } catch {}
    visit()
    for (const listener of [...settingsSubscribers]) {
      try {
        listener()
      } catch {}
    }
  }

  // Apply changes from another DSH window without writing them back.
  function observeStorage() {
    function sync(event) {
      if (event.storageArea && event.storageArea !== window.localStorage) return
      if (event.key === SETTINGS_STORAGE_KEY || event.key === null) {
        try {
          currentSettings = sanitizeSettings(JSON.parse(event.newValue || 'null'))
        } catch {
          currentSettings = sanitizeSettings(null)
        }
        for (const listener of settingsSubscribers) listener()
      }
      if (event.key === HABITS_STORAGE_KEY || event.key === null) {
        try {
          currentHabits = sanitizeHabits(JSON.parse(event.newValue || 'null'))
        } catch {
          currentHabits = cloneDefaultHabits()
        }
        for (const listener of habitSubscribers) listener()
      }
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }

  function useDelightSettings() {
    const [value, setValue] = useState(currentSettings)
    useEffect(() => {
      const sync = () => setValue(currentSettings)
      settingsSubscribers.add(sync)
      sync()
      return () => {
        settingsSubscribers.delete(sync)
      }
    }, [])
    return value
  }
  let currentHabits = (() => {
    try {
      return sanitizeHabits(JSON.parse(window.localStorage.getItem(HABITS_STORAGE_KEY) || 'null'))
    } catch {
      return cloneDefaultHabits()
    }
  })()
  const habitSubscribers = new Set()

  function writeHabits(next) {
    if (JSON.stringify(next) === JSON.stringify(currentHabits)) return
    currentHabits = next
    try {
      window.localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(next))
    } catch {}
    for (const listener of [...habitSubscribers]) {
      try {
        listener()
      } catch {}
    }
  }

  function recordHabit(kind, detail = null, now = new Date()) {
    if (!currentSettings.trackHabits || currentSettings.quiet) return
    if (['midnight', 'pod', 'recovery', 'submission', 'listed'].includes(kind)) {
      const journal = advanceJournal(currentHabits, kind, detail, now)
      writeHabits({ ...currentHabits, journal })
      return
    }
    const next = {
      ...currentHabits,
      daysSeen: currentHabits.daysSeen.slice(),
      triggers: { ...currentHabits.triggers },
      activeHours: currentHabits.activeHours.slice(),
    }
    const hour = now.getHours()
    if (hour >= 0 && hour < 24) next.activeHours[hour] += 1
    if (kind === 'visit') {
      next.totalVisits += 1
      const day = localDateKey(now)
      if (!next.daysSeen.includes(day)) {
        next.daysSeen.push(day)
        next.daysSeen.sort()
        if (next.daysSeen.length > HABITS_DAYS_LIMIT) next.daysSeen = next.daysSeen.slice(-HABITS_DAYS_LIMIT)
      }
    } else if (kind === 'stampClick') {
      next.stampClicks += 1
    } else if (kind === 'fortuneClick') {
      next.fortuneClicks += 1
    } else if (kind === 'settingsOpen') {
      next.settingsOpens += 1
    } else if (kind === 'quietOn') {
      next.quietOn += 1
    } else if (kind === 'trigger') {
      const key = String(detail || 'other')
      next.triggers[key] = (next.triggers[key] || 0) + 1
    } else {
      return
    }
    next.journal = advanceJournal(next, kind, detail, now)
    writeHabits(next)
  }

  function resetHabitStore() {
    writeHabits(cloneDefaultHabits())
  }

  function useDelightHabits() {
    const [value, setValue] = useState(currentHabits)
    useEffect(() => {
      const sync = () => setValue(currentHabits)
      habitSubscribers.add(sync)
      sync()
      return () => {
        habitSubscribers.delete(sync)
      }
    }, [])
    return value
  }

  let visitRecorded = false
  function visit() {
    if (visitRecorded || currentSettings.quiet || !currentSettings.trackHabits) return
    visitRecorded = true
    recordHabit('visit')
  }
  return {
    visit,
    observeStorage,
    useDelightSettings,
    useDelightHabits,
    getSettings: () => currentSettings,
    getHabits: () => currentHabits,
    recordHabit,
    resetHabitStore,
    updateDelightSettings,
  }
}
export {
  SETTINGS_STORAGE_KEY,
  HABITS_STORAGE_KEY,
  DEFAULT_SETTINGS,
  CUSTOM_TONES,
  sanitizeSettings,
  durationScale,
}
