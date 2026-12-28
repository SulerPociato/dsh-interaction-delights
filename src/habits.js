const PERSONAL_EGGS = [
  {
    id: 'regular',
    tone: 'classic',
    name: { zh: '常客章', en: 'Regular' },
    badge: { zh: '又见面了', en: 'Back again' },
    hint: { zh: '来过 3 天', en: 'Visit on 3 different days' },
    unlocked: (habits) => habits.daysSeen.length >= 3,
  },
  {
    id: 'stamp_addict',
    tone: 'blue',
    name: { zh: '盖章上瘾', en: 'Stamp happy' },
    badge: { zh: '再来一章', en: 'One more' },
    hint: { zh: '点印章 3 次', en: 'Click a stamp 3 times' },
    unlocked: (habits) => habits.stampClicks >= 3,
  },
  {
    id: 'token_lover',
    tone: 'amber',
    name: { zh: '白饭续碗', en: 'Rice refill' },
    badge: { zh: '白饭+1', en: 'Rice +1' },
    hint: { zh: '触发 tokens 3 次', en: 'Trigger tokens 3 times' },
    unlocked: (habits) => (habits.triggers.tokens || 0) >= 3,
  },
  {
    id: 'trigger_hunter',
    tone: 'green',
    name: { zh: '彩蛋猎手', en: 'Egg hunter' },
    badge: { zh: '彩蛋猎人', en: 'Egg hunter' },
    hint: { zh: '任意触发 5 次', en: 'Fire any trigger 5 times' },
    unlocked: (habits) => habitTotalTriggers(habits) >= 5,
  },
  {
    id: 'night_owl',
    tone: 'classic',
    name: { zh: '夜猫子', en: 'Night owl' },
    badge: { zh: '该歇会儿了', en: 'Time to rest' },
    hint: { zh: '19 点后操作 3 次', en: '3 actions after 19:00' },
    unlocked: (habits) => habitEveningCount(habits) >= 3,
  },
  {
    id: 'quiet_walker',
    tone: 'blue',
    name: { zh: '摸鱼侦探', en: 'Break detective' },
    badge: { zh: '摸鱼中', en: 'On a break' },
    hint: { zh: '开启安静模式 2 次', en: 'Enter quiet mode twice' },
    unlocked: (habits) => habits.quietOn >= 2,
  },
  {
    id: 'voyage',
    tone: 'blue',
    rarity: 'rare',
    name: { zh: '远航者', en: 'Voyager' },
    badge: { zh: '星辰大海', en: 'Sail on' },
    hint: { zh: '各触发一次 whale、ship it 和摸鱼', en: 'Try whale, ship it and 摸鱼' },
    unlocked: (h) => ['whale', 'ship', 'fish'].every((key) => h.triggers[key] > 0),
  },
  {
    id: 'curator',
    tone: 'amber',
    rarity: 'rare',
    name: { zh: '收藏家', en: 'Collector' },
    badge: { zh: '八面玲珑', en: 'Octet' },
    hint: { zh: '体验 8 种不同彩蛋', en: 'Discover 8 different effects' },
    unlocked: (h) => Object.keys(h.triggers).length >= 8,
  },
  {
    id: 'day_shift',
    tone: 'green',
    rarity: 'secret',
    name: { zh: '有始有终', en: 'Full circle' },
    badge: { zh: '准点收工', en: 'Clocked out' },
    hint: { zh: '触发过开工和下班了', en: 'Try 开工 and 下班了' },
    unlocked: (h) => h.triggers.coffee > 0 && h.triggers.lamp > 0,
  },
  {
    id: 'debugger',
    tone: 'classic',
    rarity: 'secret',
    name: { zh: '调试之神', en: 'Bug whisperer' },
    badge: { zh: '一击必杀', en: 'Squashed' },
    hint: { zh: '触发过又报错了、再改一次和终于好了', en: 'Try 又报错了, 再改一次 and 终于好了' },
    unlocked: (h) => ['bug', 'wrench', 'firework'].every((key) => h.triggers[key] > 0),
  },
]
const HABITS_DAYS_LIMIT = 90
const DEFAULT_HABITS = Object.freeze({
  version: 1,
  daysSeen: [],
  totalVisits: 0,
  stampClicks: 0,
  fortuneClicks: 0,
  settingsOpens: 0,
  quietOn: 0,
  triggers: {},
  activeHours: Array.from({ length: 24 }, () => 0),
})
function cloneDefaultHabits() {
  return {
    ...DEFAULT_HABITS,
    daysSeen: [],
    triggers: {},
    activeHours: Array.from({ length: 24 }, () => 0),
  }
}

function sanitizeHabits(raw) {
  const value = raw && typeof raw === 'object' ? raw : {}
  const seen = Array.isArray(value.daysSeen)
    ? [...new Set(value.daysSeen.filter((day) => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)))]
        .sort()
        .slice(-HABITS_DAYS_LIMIT)
    : []
  const triggers = {}
  if (value.triggers && typeof value.triggers === 'object') {
    for (const [key, count] of Object.entries(value.triggers)) {
      if (typeof count === 'number' && Number.isFinite(count) && count > 0)
        triggers[String(key)] = Math.floor(count)
    }
  }
  const count = (input) =>
    typeof input === 'number' && Number.isFinite(input) && input > 0 ? Math.floor(input) : 0
  const activeHours = Array.from({ length: 24 }, (_, hour) => {
    const source = value.activeHours
    return Array.isArray(source) ? count(source[hour]) : 0
  })
  return {
    version: 1,
    daysSeen: seen,
    totalVisits: count(value.totalVisits),
    stampClicks: count(value.stampClicks),
    fortuneClicks: count(value.fortuneClicks),
    settingsOpens: count(value.settingsOpens),
    quietOn: count(value.quietOn),
    triggers,
    activeHours,
  }
}

function localDateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

function habitTotalTriggers(habits) {
  return Object.values(habits.triggers || {}).reduce((sum, value) => sum + (Number(value) || 0), 0)
}

function habitEveningCount(habits) {
  return (habits.activeHours || []).slice(19).reduce((sum, value) => sum + (Number(value) || 0), 0)
}

function habitDayStreak(habits, now = new Date()) {
  const seen = new Set(habits.daysSeen || [])
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  let streak = 0
  while (seen.has(localDateKey(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

function habitTopHour(habits) {
  let top = null
  let best = 0
  for (const [hour, value] of (habits.activeHours || []).entries()) {
    if (value > best) {
      best = value
      top = hour
    }
  }
  return top === null ? null : { hour: top, count: best }
}

function habitTopTrigger(habits) {
  const entries = Object.entries(habits.triggers || {}).sort((a, b) => b[1] - a[1])
  return entries.length > 0 ? { name: entries[0][0], count: entries[0][1] } : null
}

function unlockedPersonalEggs(habits) {
  return PERSONAL_EGGS.filter((egg) => {
    try {
      return egg.unlocked(habits)
    } catch {
      return false
    }
  })
}

function resolvePersonalEgg(settings, habits) {
  const unlocked = unlockedPersonalEggs(habits)
  if (unlocked.length === 0) return null
  return unlocked.find((egg) => egg.id === settings.favoriteEgg) || unlocked[0]
}
export {
  PERSONAL_EGGS,
  HABITS_DAYS_LIMIT,
  cloneDefaultHabits,
  sanitizeHabits,
  localDateKey,
  habitTotalTriggers,
  habitEveningCount,
  habitDayStreak,
  habitTopHour,
  habitTopTrigger,
  unlockedPersonalEggs,
  resolvePersonalEgg,
}
