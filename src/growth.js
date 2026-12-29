// Six extra stamps. Only dates, a streak and pending publication fingerprints
// are stored. No draft text, chat content, file paths or session IDs.
const entries = [
  [
    'midnight',
    '午夜潜航',
    'Night dive',
    '月光领航',
    'Moonlit',
    '凌晨 0–5 点完成一轮对话',
    'Finish a turn between midnight and 5 am',
    'blue',
  ],
  [
    'caffeine',
    '咖啡续命',
    'Coffee run',
    '满杯出发',
    'Refueled',
    '连续 5 天触发「开工」',
    'Trigger 开工 on 5 consecutive days',
    'amber',
  ],
  [
    'pod',
    '鲸群出动',
    'Pod patrol',
    '全员到齐',
    'All aboard',
    '同一会话同时有 3 位助手工作',
    'Run 3 helpers concurrently in one session',
    'blue',
  ],
  [
    'recovery',
    '起死回生',
    'Comeback',
    '修复出航',
    'Back afloat',
    '工具报错后本轮正常完成',
    'Finish a turn after a tool error',
    'green',
  ],
  [
    'angler',
    '摸鱼大师',
    'Master angler',
    '摸鱼许可',
    'Break pass',
    '累计触发 100 次「摸鱼」',
    'Trigger 摸鱼 100 times',
    'classic',
  ],
  [
    'harbor',
    '海湾开拓者',
    'Trailblazer',
    '海湾开拓者',
    'Trailblazer',
    '投稿后在社区广场刷新，匹配已上架的作品',
    'Refresh Community after your submission is published',
    'amber',
  ],
]
export const growthEggs = entries.map(([id, zh, en, bz, be, hz, he, tone]) => ({
  id,
  name: { zh, en },
  badge: { zh: bz, en: be },
  hint: { zh: hz, en: he },
  tone,
  rarity: ['midnight', 'recovery', 'harbor'].includes(id) ? 'secret' : 'rare',
  unlocked: (h) => !!h.journal?.earned?.[id],
}))
export function localDateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}
function validDate(s) {
  return (
    typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && localDateKey(new Date(s + 'T12:00:00')) === s
  )
}
export function cleanJournal(j) {
  const earned = {}
  for (const { id } of growthEggs) if (validDate(j?.earned?.[id])) earned[id] = j.earned[id]
  const last = validDate(j?.last) ? j.last : ''
  const streak = last && Number.isSafeInteger(j?.streak) ? Math.max(0, Math.min(5, j.streak)) : 0
  const pending = Array.isArray(j?.pending)
    ? j.pending.filter((x) => typeof x === 'string' && /^[a-f0-9]{64}$/.test(x)).slice(-8)
    : []
  return { last, streak, earned, pending }
}
const previousDay = (now) => localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))
export function coffeeProgress(j, now = new Date()) {
  return j?.last === localDateKey(now) || j?.last === previousDay(now) ? j.streak : 0
}
export function advanceJournal(h, kind, detail, now) {
  const j = cleanJournal(h.journal)
  const day = localDateKey(now)
  if (kind === 'trigger' && detail === 'coffee' && j.last < day) {
    j.streak = Math.min(5, coffeeProgress(j, now) + 1)
    j.last = day
  }
  if (kind === 'submission' && !j.earned.harbor && /^[a-f0-9]{64}$/.test(detail)) {
    j.pending = [...new Set([...j.pending, detail])].slice(-8)
  }
  const grant = (id) => {
    j.earned[id] ??= day
  }
  if (kind === 'midnight' && now.getHours() < 5) grant('midnight')
  if (kind === 'pod' || kind === 'recovery') grant(kind)
  if (j.streak >= 5) grant('caffeine')
  if (h.triggers.fish >= 100) grant('angler')
  if (kind === 'listed' && j.pending.includes(detail)) {
    grant('harbor')
    j.pending = []
  }
  return j
}
export function journalEvent(e, since) {
  if (!(e.at >= since)) return []
  if (e.kind === 'crew' && e.outcome === 'start' && e.concurrent >= 3) return ['pod']
  if (e.kind !== 'turn' || e.outcome !== 'done') return []
  const events = []
  if (new Date(e.at).getHours() < 5) events.push('midnight')
  if (e.recovered && e.failedAt >= since) events.push('recovery')
  return events
}

// Compare the exact public manifest on the next user-requested catalog load.
// Stable ordering covers JSON reformatting by the repository.
export async function fingerprint(pack) {
  const stable = (v) =>
    Array.isArray(v)
      ? v.map(stable)
      : v && typeof v === 'object'
        ? Object.fromEntries(
            Object.keys(v)
              .sort()
              .map((k) => [k, stable(v[k])]),
          )
        : v
  const bytes = new TextEncoder().encode(JSON.stringify(stable(pack)))
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('')
}
export function periodReward(habits, start, end) {
  return growthEggs
    .filter((e) => {
      const day = habits?.journal?.earned?.[e.id]
      return day && day >= start && day <= end
    })
    .sort((a, b) => habits.journal.earned[b.id].localeCompare(habits.journal.earned[a.id]))[0]
}
