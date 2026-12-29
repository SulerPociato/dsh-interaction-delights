// Generated from src/ by npm run build. Edit the sources, then rebuild.
(() => {
  // src/growth.js
  var entries = [
    [
      "midnight",
      "午夜潜航",
      "Night dive",
      "月光领航",
      "Moonlit",
      "凌晨 0–5 点完成一轮对话",
      "Finish a turn between midnight and 5 am",
      "blue"
    ],
    [
      "caffeine",
      "咖啡续命",
      "Coffee run",
      "满杯出发",
      "Refueled",
      "连续 5 天触发「开工」",
      "Trigger 开工 on 5 consecutive days",
      "amber"
    ],
    [
      "pod",
      "鲸群出动",
      "Pod patrol",
      "全员到齐",
      "All aboard",
      "同一会话同时有 3 位助手工作",
      "Run 3 helpers concurrently in one session",
      "blue"
    ],
    [
      "recovery",
      "起死回生",
      "Comeback",
      "修复出航",
      "Back afloat",
      "工具报错后本轮正常完成",
      "Finish a turn after a tool error",
      "green"
    ],
    [
      "angler",
      "摸鱼大师",
      "Master angler",
      "摸鱼许可",
      "Break pass",
      "累计触发 100 次「摸鱼」",
      "Trigger 摸鱼 100 times",
      "classic"
    ],
    [
      "harbor",
      "海湾开拓者",
      "Trailblazer",
      "海湾开拓者",
      "Trailblazer",
      "投稿后在社区广场刷新，匹配已上架的作品",
      "Refresh Community after your submission is published",
      "amber"
    ]
  ];
  var growthEggs = entries.map(([id, zh, en, bz, be, hz, he, tone]) => ({
    id,
    name: { zh, en },
    badge: { zh: bz, en: be },
    hint: { zh: hz, en: he },
    tone,
    rarity: ["midnight", "recovery", "harbor"].includes(id) ? "secret" : "rare",
    unlocked: (h) => !!h.journal?.earned?.[id]
  }));
  function localDateKey(date) {
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0")
    ].join("-");
  }
  function validDate(s) {
    return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && localDateKey(/* @__PURE__ */ new Date(s + "T12:00:00")) === s;
  }
  function cleanJournal(j) {
    const earned = {};
    for (const { id } of growthEggs) if (validDate(j?.earned?.[id])) earned[id] = j.earned[id];
    const last = validDate(j?.last) ? j.last : "";
    const streak = last && Number.isSafeInteger(j?.streak) ? Math.max(0, Math.min(5, j.streak)) : 0;
    const pending = Array.isArray(j?.pending) ? j.pending.filter((x) => typeof x === "string" && /^[a-f0-9]{64}$/.test(x)).slice(-8) : [];
    return { last, streak, earned, pending };
  }
  var previousDay = (now) => localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  function coffeeProgress(j, now = /* @__PURE__ */ new Date()) {
    return j?.last === localDateKey(now) || j?.last === previousDay(now) ? j.streak : 0;
  }
  function advanceJournal(h, kind, detail, now) {
    const j = cleanJournal(h.journal);
    const day = localDateKey(now);
    if (kind === "trigger" && detail === "coffee" && j.last < day) {
      j.streak = Math.min(5, coffeeProgress(j, now) + 1);
      j.last = day;
    }
    if (kind === "submission" && !j.earned.harbor && /^[a-f0-9]{64}$/.test(detail)) {
      j.pending = [.../* @__PURE__ */ new Set([...j.pending, detail])].slice(-8);
    }
    const grant = (id) => {
      j.earned[id] ??= day;
    };
    if (kind === "midnight" && now.getHours() < 5) grant("midnight");
    if (kind === "pod" || kind === "recovery") grant(kind);
    if (j.streak >= 5) grant("caffeine");
    if (h.triggers.fish >= 100) grant("angler");
    if (kind === "listed" && j.pending.includes(detail)) {
      grant("harbor");
      j.pending = [];
    }
    return j;
  }
  function journalEvent(e, since) {
    if (!(e.at >= since)) return [];
    if (e.kind === "crew" && e.outcome === "start" && e.concurrent >= 3) return ["pod"];
    if (e.kind !== "turn" || e.outcome !== "done") return [];
    const events = [];
    if (new Date(e.at).getHours() < 5) events.push("midnight");
    if (e.recovered && e.failedAt >= since) events.push("recovery");
    return events;
  }
  async function fingerprint(pack) {
    const stable = (v) => Array.isArray(v) ? v.map(stable) : v && typeof v === "object" ? Object.fromEntries(
      Object.keys(v).sort().map((k) => [k, stable(v[k])])
    ) : v;
    const bytes = new TextEncoder().encode(JSON.stringify(stable(pack)));
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
  }
  function periodReward(habits, start, end) {
    return growthEggs.filter((e) => {
      const day = habits?.journal?.earned?.[e.id];
      return day && day >= start && day <= end;
    }).sort((a, b) => habits.journal.earned[b.id].localeCompare(habits.journal.earned[a.id]))[0];
  }

  // src/habits.js
  var PERSONAL_EGGS = [
    {
      id: "regular",
      tone: "classic",
      name: { zh: "常客章", en: "Regular" },
      badge: { zh: "又见面了", en: "Back again" },
      hint: { zh: "来过 3 天", en: "Visit on 3 different days" },
      unlocked: (habits) => habits.daysSeen.length >= 3
    },
    {
      id: "stamp_addict",
      tone: "blue",
      name: { zh: "盖章上瘾", en: "Stamp happy" },
      badge: { zh: "再来一章", en: "One more" },
      hint: { zh: "点印章 3 次", en: "Click a stamp 3 times" },
      unlocked: (habits) => habits.stampClicks >= 3
    },
    {
      id: "token_lover",
      tone: "amber",
      name: { zh: "白饭续碗", en: "Rice refill" },
      badge: { zh: "白饭+1", en: "Rice +1" },
      hint: { zh: "触发 tokens 3 次", en: "Trigger tokens 3 times" },
      unlocked: (habits) => (habits.triggers.tokens || 0) >= 3
    },
    {
      id: "trigger_hunter",
      tone: "green",
      name: { zh: "彩蛋猎手", en: "Egg hunter" },
      badge: { zh: "彩蛋猎人", en: "Egg hunter" },
      hint: { zh: "任意触发 5 次", en: "Fire any trigger 5 times" },
      unlocked: (habits) => habitTotalTriggers(habits) >= 5
    },
    {
      id: "night_owl",
      tone: "classic",
      name: { zh: "夜猫子", en: "Night owl" },
      badge: { zh: "该歇会儿了", en: "Time to rest" },
      hint: { zh: "19 点后操作 3 次", en: "3 actions after 19:00" },
      unlocked: (habits) => habitEveningCount(habits) >= 3
    },
    {
      id: "quiet_walker",
      tone: "blue",
      name: { zh: "摸鱼侦探", en: "Break detective" },
      badge: { zh: "摸鱼中", en: "On a break" },
      hint: { zh: "开启安静模式 2 次", en: "Enter quiet mode twice" },
      unlocked: (habits) => habits.quietOn >= 2
    },
    {
      id: "voyage",
      tone: "blue",
      rarity: "rare",
      name: { zh: "远航者", en: "Voyager" },
      badge: { zh: "星辰大海", en: "Sail on" },
      hint: { zh: "各触发一次 whale、ship it 和摸鱼", en: "Try whale, ship it and 摸鱼" },
      unlocked: (h) => ["whale", "ship", "fish"].every((key) => h.triggers[key] > 0)
    },
    {
      id: "curator",
      tone: "amber",
      rarity: "rare",
      name: { zh: "收藏家", en: "Collector" },
      badge: { zh: "八面玲珑", en: "Octet" },
      hint: { zh: "体验 8 种不同彩蛋", en: "Discover 8 different effects" },
      unlocked: (h) => Object.keys(h.triggers).length >= 8
    },
    {
      id: "day_shift",
      tone: "green",
      rarity: "secret",
      name: { zh: "有始有终", en: "Full circle" },
      badge: { zh: "准点收工", en: "Clocked out" },
      hint: { zh: "触发过开工和下班了", en: "Try 开工 and 下班了" },
      unlocked: (h) => h.triggers.coffee > 0 && h.triggers.lamp > 0
    },
    {
      id: "debugger",
      tone: "classic",
      rarity: "secret",
      name: { zh: "调试之神", en: "Bug whisperer" },
      badge: { zh: "一击必杀", en: "Squashed" },
      hint: { zh: "触发过又报错了、再改一次和终于好了", en: "Try 又报错了, 再改一次 and 终于好了" },
      unlocked: (h) => ["bug", "wrench", "firework"].every((key) => h.triggers[key] > 0)
    },
    ...growthEggs
  ];
  var HABITS_DAYS_LIMIT = 90;
  var DEFAULT_HABITS = Object.freeze({
    version: 1,
    daysSeen: [],
    totalVisits: 0,
    stampClicks: 0,
    fortuneClicks: 0,
    settingsOpens: 0,
    quietOn: 0,
    triggers: {},
    activeHours: Array.from({ length: 24 }, () => 0)
  });
  function cloneDefaultHabits() {
    return {
      ...DEFAULT_HABITS,
      journal: cleanJournal(),
      daysSeen: [],
      triggers: {},
      activeHours: Array.from({ length: 24 }, () => 0)
    };
  }
  function sanitizeHabits(raw) {
    const value = raw && typeof raw === "object" ? raw : {};
    const seen = Array.isArray(value.daysSeen) ? [...new Set(value.daysSeen.filter((day) => typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day)))].sort().slice(-HABITS_DAYS_LIMIT) : [];
    const triggers = {};
    if (value.triggers && typeof value.triggers === "object") {
      for (const [key, count2] of Object.entries(value.triggers)) {
        if (typeof count2 === "number" && Number.isFinite(count2) && count2 > 0)
          triggers[String(key)] = Math.floor(count2);
      }
    }
    const count = (input) => typeof input === "number" && Number.isFinite(input) && input > 0 ? Math.floor(input) : 0;
    const activeHours = Array.from({ length: 24 }, (_, hour) => {
      const source = value.activeHours;
      return Array.isArray(source) ? count(source[hour]) : 0;
    });
    return {
      version: 1,
      daysSeen: seen,
      journal: cleanJournal(value.journal),
      totalVisits: count(value.totalVisits),
      stampClicks: count(value.stampClicks),
      fortuneClicks: count(value.fortuneClicks),
      settingsOpens: count(value.settingsOpens),
      quietOn: count(value.quietOn),
      triggers,
      activeHours
    };
  }
  function habitTotalTriggers(habits) {
    return Object.values(habits.triggers || {}).reduce((sum, value) => sum + (Number(value) || 0), 0);
  }
  function habitEveningCount(habits) {
    return (habits.activeHours || []).slice(19).reduce((sum, value) => sum + (Number(value) || 0), 0);
  }
  function habitDayStreak(habits, now = /* @__PURE__ */ new Date()) {
    const seen = new Set(habits.daysSeen || []);
    const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let streak = 0;
    while (seen.has(localDateKey(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }
  function habitTopHour(habits) {
    let top = null;
    let best = 0;
    for (const [hour, value] of (habits.activeHours || []).entries()) {
      if (value > best) {
        best = value;
        top = hour;
      }
    }
    return top === null ? null : { hour: top, count: best };
  }
  function habitTopTrigger(habits) {
    const entries2 = Object.entries(habits.triggers || {}).sort((a, b) => b[1] - a[1]);
    return entries2.length > 0 ? { name: entries2[0][0], count: entries2[0][1] } : null;
  }
  function unlockedPersonalEggs(habits) {
    return PERSONAL_EGGS.filter((egg) => {
      try {
        return egg.unlocked(habits);
      } catch {
        return false;
      }
    });
  }
  function resolvePersonalEgg(settings, habits) {
    const unlocked = unlockedPersonalEggs(habits);
    if (unlocked.length === 0) return null;
    return unlocked.find((egg) => egg.id === settings.favoriteEgg) || unlocked[0];
  }

  // src/ledger.js
  var LEDGER_KEY = "dsh-interaction-delights:receipts:v1";
  var fields = [
    "turns",
    "tools",
    "errors",
    "agents",
    "done",
    "aborted",
    "failed",
    "tokens",
    "samples",
    "missing",
    "ms",
    "timed",
    "eggs",
    "gaps"
  ];
  function safe(n) {
    return Number.isSafeInteger(n) && n >= 0 ? n : 0;
  }
  function totals(source = {}) {
    return Object.fromEntries(fields.map((k) => [k, safe(source?.[k])]));
  }
  function add(target, delta) {
    for (const k of fields) target[k] += safe(delta[k]);
  }
  function contribution(event, since) {
    switch (event.kind) {
      case "tool":
        return { tools: 1, errors: event.ok ? 0 : 1 };
      case "crew":
        if (event.outcome === "start") return { agents: 1 };
        if (event.outcome === "done") return { done: 1 };
        return event.outcome === "cancel" ? { aborted: 1 } : { failed: 1 };
      case "usage":
        return event.tokens == null ? { missing: 1 } : { tokens: safe(event.tokens), samples: 1 };
      case "turn":
        return {
          turns: 1,
          timed: event.duration == null ? 0 : 1,
          ms: Math.min(safe(event.duration), Math.max(0, event.at - since))
        };
      case "egg":
        return { eggs: 1 };
      case "gap":
        return { gaps: 1 };
      default:
        return null;
    }
  }
  function read(storage) {
    try {
      const data = JSON.parse(storage.getItem(LEDGER_KEY));
      const days = Object.entries(data?.days || {}).filter(([d]) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort(([a], [b]) => a.localeCompare(b)).slice(-35).map(([d, row]) => [d, totals(row)]);
      return {
        days: Object.fromEntries(days),
        boot: typeof data?.boot === "string" ? data.boot : "",
        seq: safe(data?.seq)
      };
    } catch {
      return { days: {}, boot: "", seq: 0 };
    }
  }
  function periodStart(scope, now) {
    const d = new Date(now);
    if (scope === "week") d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    if (scope === "month") d.setDate(1);
    return localDateKey(d);
  }
  function createLedger(storage, clock = Date.now) {
    const sessions = /* @__PURE__ */ new Map();
    let state = read(storage), persistent = !!storage, enabled = false, since = 0, lastBoot = "", lastSeq = 0;
    function setEnabled(value) {
      if (!!value !== enabled) {
        enabled = !!value;
        since = clock();
      }
    }
    function save() {
      const dates = Object.keys(state.days).sort();
      for (const k of dates.slice(0, -35)) delete state.days[k];
      try {
        storage.setItem(LEDGER_KEY, JSON.stringify(state));
      } catch {
        persistent = false;
      }
    }
    function collect(events, boot, seq) {
      if (!enabled || !events.length) return;
      if (persistent) state = read(storage);
      const globalAfter = boot === state.boot ? state.seq : 0;
      const localAfter = boot === lastBoot ? lastSeq : 0;
      let changed = false;
      for (const e of events) {
        if (!Number.isSafeInteger(e.at) || e.at < since || e.at > clock() + 6e4) continue;
        const delta = contribution(e, since);
        if (!delta) continue;
        if (e.sessionId && (!boot || e.seq > localAfter)) {
          if (!sessions.has(e.sessionId)) sessions.set(e.sessionId, totals());
          if (sessions.size > 80) sessions.delete(sessions.keys().next().value);
          add(sessions.get(e.sessionId), delta);
        }
        if (boot && e.seq <= globalAfter) continue;
        const day = localDateKey(new Date(e.at));
        add(state.days[day] ??= totals(), delta);
        changed = true;
      }
      if (boot) {
        lastBoot = boot;
        lastSeq = Math.max(localAfter, seq);
        state.boot = boot;
        state.seq = Math.max(globalAfter, seq);
      }
      if (changed) save();
    }
    function summary(scope, sessionId, now = new Date(clock())) {
      if (scope === "session") return totals(sessions.get(sessionId));
      if (persistent) state = read(storage);
      const start = periodStart(scope, now), end = localDateKey(now), row = totals();
      for (const [date, one] of Object.entries(state.days)) {
        if (date >= start && date <= end) add(row, one);
      }
      return row;
    }
    function clear(local = true) {
      sessions.clear();
      since = clock();
      state = { days: {}, boot: lastBoot, seq: lastSeq };
      if (local) save();
    }
    return { setEnabled, collect, summary, clear, isPersistent: () => persistent };
  }

  // src/activity.js
  function crewFor(data, sessionId, now) {
    if (!sessionId) return [];
    const active = (data?.crew || []).filter((m) => m.sessionId === sessionId);
    const finished = (data?.recent || []).filter(
      (e) => e.kind === "crew" && e.sessionId === sessionId && e.outcome !== "start" && e.at > now - 4200 && !active.some((m) => m.key === e.key)
    );
    return [...active, ...finished];
  }
  function companionState(data, sessionId, now) {
    if (!sessionId) return "idle";
    const phase = data?.driving?.find((pair) => pair[0] === sessionId)?.[1];
    if (phase === "tool" || phase === "thinking") return phase;
    const end = data?.recent?.findLast(
      (e) => e.kind === "turn" && e.sessionId === sessionId && now - e.at < 3600
    );
    return end?.outcome || "idle";
  }
  function createActivity({ useState, useEffect }, store, win) {
    let storage;
    try {
      storage = win.localStorage;
    } catch {
    }
    const ledger = createLedger(storage);
    let journalSince = null;
    const subscribers = /* @__PURE__ */ new Set();
    let cue = null, cueTimer, cueSerial = 0;
    let snapshot = null, revision = 0, checkOut = null, promptTime = 0, tick;
    const signal = () => {
      revision++;
      for (const fn of subscribers) fn(revision);
    };
    function useActivity() {
      const [, update] = useState(0);
      useEffect(() => {
        subscribers.add(update);
        update(revision);
        return () => subscribers.delete(update);
      }, []);
      return { snapshot, checkOut, promptTime, cue };
    }
    function setTracking() {
      const s = store.getSettings();
      if (!s.trackHabits || s.quiet || win.document.hidden) journalSince = null;
      else journalSince ??= Date.now();
      ledger.setEnabled(s.receiptStats && !s.quiet && !win.document.hidden);
    }
    function accept(data, previous) {
      const now = Date.now();
      const boot = data.boot || "legacy";
      const events = previous === null ? [] : (data.recent || []).filter((e) => e.seq > previous && e.seq <= data.seq);
      if (events.length && events[0].seq > previous + 1)
        events.unshift({ kind: "gap", seq: events[0].seq - 1, at: now });
      setTracking();
      ledger.collect(events, boot, data.seq);
      if (journalSince !== null) {
        for (const e of events)
          for (const kind of journalEvent(e, journalSince)) store.recordHabit(kind, null, new Date(e.at));
      }
      if (snapshot?.boot === boot && snapshot.seq === data.seq && JSON.stringify(snapshot.driving) === JSON.stringify(data.driving))
        return;
      const recent = previous === null ? [] : [...snapshot?.recent || [], ...events].filter((e) => now - e.at < 4500).slice(-64);
      snapshot = { boot, seq: data.seq, crew: data.crew || [], driving: data.driving || [], recent };
      signal();
      win.clearTimeout(tick);
      function expire() {
        if (!snapshot) return;
        const ttl = (e) => e.kind === "crew" ? 4200 : e.kind === "tool" ? 2200 : 3600;
        const ages = snapshot.recent.map((e) => e.at + ttl(e) - Date.now());
        if (!ages.length) return;
        tick = win.setTimeout(
          () => {
            if (!snapshot) return;
            snapshot = {
              ...snapshot,
              recent: snapshot.recent.filter((e) => e.at + ttl(e) > Date.now())
            };
            signal();
            expire();
          },
          Math.max(1, Math.min(...ages) + 5)
        );
      }
      expire();
    }
    function dismiss() {
      checkOut = null;
      promptTime = 0;
      signal();
    }
    function cancelCue(id) {
      if (!cue || cue.sessionId !== id) return;
      win.clearTimeout(cueTimer);
      cue = null;
      signal();
    }
    function reset() {
      win.clearTimeout(cueTimer);
      cue = null;
      ledger.setEnabled(false);
      journalSince = null;
      checkOut = null;
      promptTime = 0;
      win.clearTimeout(tick);
      snapshot = null;
      signal();
    }
    function trigger(sessionId, kind, scene2, duration) {
      win.clearTimeout(cueTimer);
      cue = null;
      if (scene2?.motion && store.getSettings().companion && !win.document.hidden) {
        cue = { sessionId, serial: ++cueSerial, motion: scene2.motion, wear: scene2.wear };
        cueTimer = win.setTimeout(() => cancelCue(sessionId), duration);
      }
      setTracking();
      ledger.collect([{ kind: "egg", sessionId, at: Date.now() }]);
      if (kind === "lamp" && !win.document.hidden) {
        checkOut = sessionId;
        promptTime = Date.now();
      }
      signal();
    }
    function sync(e) {
      if (e.key !== LEDGER_KEY && e.key !== null) return;
      try {
        if (!Object.keys(JSON.parse(e.newValue || "{}").days || {}).length) ledger.clear(false);
      } catch {
      }
      signal();
    }
    function resetJournalClock() {
      journalSince = null;
      setTracking();
    }
    return {
      ledger,
      resetJournalClock,
      cancelCue,
      trigger,
      dismiss,
      accept,
      reset,
      setTracking,
      useActivity,
      signal,
      sync
    };
  }

  // src/skits.js
  var outfits = {
    none: ["原样", "Original"],
    ears: ["猫耳", "Cat ears"],
    dog: ["狗耳", "Puppy ears"],
    shades: ["墨镜", "Shades"],
    hardhat: ["安全帽", "Hard hat"],
    mask: ["潜水镜", "Goggles"],
    cap: ["博士帽", "Cap"]
  };
  var scene = (caption, art, motion, wear) => ({ caption, art, motion, wear });
  var beat = (caption, motion, wear) => scene(caption, motion, motion, wear);
  var stories = {
    sure: {
      word: "你确定吗",
      frames: [
        scene("嗯！", "check", "nod"),
        scene("应该……", "sweat", "shiver"),
        scene("容我翻翻书", "book", "study"),
        scene("我重新组织一下语言", "helmet", "duck", "hardhat"),
        scene("本鲸暂不接受采访", "box", "hide")
      ]
    },
    final: {
      word: "最后改一次",
      frames: [
        scene("好的！", "write", "nod"),
        scene("最后一次.jpg", "picture", "tilt"),
        scene("最终版_v3", "file", "study"),
        scene("最终版_v4_真的最后", "stack", "shiver"),
        scene("最终版_v5_打死不改", "pile", "duck", "hardhat"),
        scene("辞职信，最终版", "letter", "quit")
      ]
    },
    go: {
      word: "继续",
      frames: [
        scene("小船接着开", "go", "rock"),
        scene("装上小马达", "motor", "shiver"),
        scene("换快艇！", "speed", "rush", "shades"),
        scene("潜艇就位", "sub", "dive", "mask"),
        scene("出发，星辰大海！", "rocket", "launch")
      ]
    },
    deep: {
      word: "深度思考",
      frames: [
        scene("深度增加了", "reef", "dive", "mask"),
        scene("水压有点大", "sub", "dive", "mask"),
        scene("咦，发光水母！", "jelly", "rock", "mask"),
        scene("谁的触手？", "squid", "shiver", "mask"),
        scene("到马里亚纳海沟了，还要多深？", "sign", "surface", "mask")
      ]
    },
    delegate: {
      word: "你来做",
      match: "handoff",
      frames: [
        beat("好嘞！", "takeKeys"),
        beat("哦，我来。", "returnKeys"),
        beat("明白，主语是我", "tapKeys", "hardhat"),
        beat("已排除您本人", "smokeKeys", "hardhat")
      ]
    },
    wait: {
      word: "等一下",
      match: "opening",
      frames: [
        beat("帽子还在往前", "brake", "hardhat"),
        beat("尾巴也刹住了", "skid", "hardhat"),
        beat("这回下锚了", "park")
      ]
    },
    correct: {
      word: "我是说",
      match: "opening",
      frames: [
        beat("刚才那页折个角", "tug"),
        beat("倒回上一个逗号", "rewind"),
        beat("这次钉在正题上", "pin")
      ]
    },
    understand: {
      word: "你懂我意思吗",
      aliases: ["你懂我意思么"],
      match: "ending",
      frames: [
        beat("懂了！", "compass"),
        beat("大概懂了……", "doubt"),
        beat("点头是会的", "map"),
        beat("原来北边在上面", "turnMap"),
        beat("地图怎么又反了", "lost")
      ]
    },
    plain: {
      word: "说人话",
      match: "opening",
      frames: [
        beat("长话短鲸", "squeeze"),
        beat("我再对折一下", "fold"),
        beat("省下的字养鱼", "origami"),
        beat("嗯。", "period"),
        beat("……", "dots")
      ]
    },
    search: {
      word: "我自己找吧",
      match: "ending",
      frames: [
        beat("那我照着。", "torch"),
        beat("线索在这边？", "trace"),
        beat("给你留盏灯", "lightStar")
      ]
    }
  };
  var programmer = {
    crash: ["怎么又报错了", scene("注意落锅", "pan", "duck", "hardhat")],
    diff: ["你改了什么", scene("我可以解释", "tool", "hideTool")],
    ghost: ["之前明明能用", scene("它曾经活过", "ghost", "shiver")],
    hands: ["不要动我的代码", scene("我没碰！", "hands", "hands")],
    rewrite: ["全部重写", scene("这里没我的位置了", "case", "quit")],
    roll: ["回滚", scene("滚完了", "roll", "roll")],
    escape: ["删库跑路", scene("护照带了吗？", "case", "rush", "shades")],
    slow: ["为什么这么慢", scene("涡轮增压中", "rocket", "launch")],
    simple: ["这个需求很简单", scene("这句话我听过", "tank", "dive", "mask")],
    clones: ["你又产生幻觉了", scene("哪个我？", "ghost", "echo")],
    polish: ["帮我优化一下", scene("物理优化中", "keyboard", "polish")],
    missing: ["我代码呢", scene("你先别急", "fish", "fish")]
  };
  var secret = {
    cat: ["喵", scene("喵？我是鲸呀", "cat", "tilt", "ears")],
    dog: ["汪", scene("汪！尾巴都摇了", "dog", "rock", "dog")],
    boss: ["老板来了", scene("一直在忙！", "keyboard", "study")],
    relax: ["老板走了", scene("放松一下", "drink", "rock", "shades")],
    phd: ["你是不是傻", scene("请尊重我的学历", "book", "tilt", "cap")]
  };
  var names = new Map([
    ...Object.entries(stories).map(([key, s]) => [s.word, key]),
    ...Object.entries(stories).flatMap(([key, s]) => (s.aliases || []).map((word) => [word, key])),
    ...Object.entries({ ...programmer, ...secret }).map(([key, [word]]) => [word, key]),
    ["再深入一点", "deep"],
    ["你确定", "sure"],
    ["再确认一下", "sure"],
    ["怎么又出错了", "crash"],
    ["不要动我代码", "hands"],
    ["回滚一下", "roll"],
    ["帮我回滚", "roll"],
    ["我的代码呢", "missing"]
  ]);
  var skitKey = (phrase) => names.get(phrase);
  var storyWords = (key) => [...names].filter(([, id]) => id === key).map(([word]) => word);
  function createSequence() {
    let last = null;
    function next(key, now, count) {
      const frames2 = Object.hasOwn(stories, key) ? stories[key].frames : null;
      if (!frames2) return { key, step: 1, ...(programmer[key] || secret[key])?.[1] };
      const fresh = last?.key === key && now >= last.at && now - last.at < 9e4;
      const within = fresh && count && last.count;
      if (within && (count <= last.count || last.step === frames2.length)) return null;
      const offset = within ? last.step - last.count : fresh ? last.step % frames2.length : 0;
      const step = Math.min(frames2.length, offset + (count || 1));
      return { key, step, total: frames2.length, count, ...frames2[step - 1] };
    }
    return {
      next,
      commit(cue, at) {
        last = cue?.total ? { key: cue.key, step: cue.step, at, count: cue.count } : null;
      },
      clearDraft() {
        if (last) last.count = void 0;
      },
      reset() {
        last = null;
      }
    };
  }
  function idleCue(cue, id, settings, driver, prop, members) {
    if (!cue || cue.sessionId !== id || !settings.companion || !settings.composer || !settings.promptEggs || settings.quiet)
      return null;
    if (driver !== "idle" || prop || members.length) return null;
    return cue;
  }
  var showTime = (cue) => cue?.motion ? 2450 : 1540;

  // src/triggers.js
  var TRIGGER_RE = /(?:^|[^\p{L}\p{M}\p{N}\p{Cf}_])(megacook|(?:swarm|zerg)[ \u00A0]it|tokens|hallucinate|ship[ \u00A0]it|context[ \u00A0]window|eureka|whale|d[\u00E9e]j[\u00E0a][ \u00A0]vu)$/iu;
  var CHINESE = {
    下班了: "lamp",
    再改一次: "wrench",
    终于好了: "firework",
    救命: "buoy",
    别再改了: "stop",
    摸鱼: "fish",
    又报错了: "bug",
    开工: "coffee"
  };
  var RESERVED_TRIGGERS = /* @__PURE__ */ new Set([
    "megacook",
    "swarm it",
    "zerg it",
    "tokens",
    "hallucinate",
    "ship it",
    "context window",
    "eureka",
    "whale",
    "deja vu"
  ]);
  function normalizeTriggerText(value) {
    return String(value || "").replace(/\u00A0/g, " ").replace(/\s+/g, " ").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  function clampText(value, max) {
    return Array.from(String(value || "").trim()).slice(0, max).join("");
  }
  function isValidCustomTrigger(value) {
    const raw = String(value || "").replace(/\u00A0/g, " ").replace(/\s+/g, " ").trim();
    if (!raw) return true;
    if (Array.from(raw).length > 24) return false;
    return !RESERVED_TRIGGERS.has(normalizeTriggerText(raw));
  }
  function personalTriggerAtEnd(text2, trigger) {
    const raw = String(trigger || "").replace(/\u00A0/g, " ").replace(/\s+/g, " ").trim();
    if (!raw || !isValidCustomTrigger(raw) || text2.length < raw.length) return null;
    const start = text2.length - raw.length;
    const tail = text2.slice(start).replace(/\u00A0/g, " ").toLowerCase();
    if (tail !== raw.toLowerCase()) return null;
    if (start > 0 && /[\p{L}\p{M}\p{N}\p{Cf}_]/u.test(text2[start - 1])) return null;
    return { token: text2.slice(start), kind: "personal", start };
  }
  function triggerAtEnd(text2, customTrigger, packs = [], chinese = CHINESE) {
    const match = TRIGGER_RE.exec(text2);
    if (!match) {
      const personal = personalTriggerAtEnd(text2, customTrigger);
      if (personal) return personal;
      for (const [token2, kind2] of Object.entries(chinese)) {
        if (text2.endsWith(token2)) return { token: token2, kind: kind2, start: text2.length - token2.length };
      }
      for (const pack of packs) {
        if (!pack.enabled) continue;
        for (const item of pack.effects) {
          const hit = personalTriggerAtEnd(text2, item.trigger);
          if (hit)
            return {
              ...hit,
              kind: item.effect,
              pack: pack.id,
              stamp: item.stamp,
              tone: item.tone,
              ...item.captions ? { captions: item.captions } : {}
            };
        }
      }
      return null;
    }
    const token = match[1];
    const normalized = token.toLowerCase().replace(/\u00A0/g, " ").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const kinds = {
      megacook: "megacook",
      "swarm it": "swarm",
      "zerg it": "zerg",
      tokens: "tokens",
      hallucinate: "hallucinate",
      "ship it": "ship",
      "context window": "window",
      eureka: "eureka",
      whale: "whale",
      "deja vu": "deja"
    };
    const kind = kinds[normalized];
    if (!kind) return personalTriggerAtEnd(text2, customTrigger);
    return {
      token,
      kind,
      start: text2.length - token.length
    };
  }

  // src/packs.js
  var MAX_BYTES = 16384;
  var MAX_PACKS = 8;
  var effects = /* @__PURE__ */ new Set([
    "ship",
    "tokens",
    "swarm",
    "zerg",
    "megacook",
    "hallucinate",
    "window",
    "eureka",
    "whale",
    "deja",
    "personal",
    ...Object.values(CHINESE)
  ]);
  var tones = ["classic", "green", "blue", "amber"];
  function fields2(value, allowed) {
    return value && typeof value === "object" && !Array.isArray(value) && Object.keys(value).every((k) => allowed.includes(k));
  }
  function text(value, max) {
    return typeof value === "string" && value.trim() && value.trim() === value && Array.from(value).length <= max && !/[\p{Cc}\p{Cf}\p{Cs}<>]/u.test(value);
  }
  function parsePack(raw, installed = [], customTrigger = "") {
    if (installed.length >= MAX_PACKS) throw Error("limit");
    return validatePack(raw, installed, customTrigger);
  }
  function validatePack(raw, installed = [], customTrigger = "") {
    if (!fields2(raw, ["id", "name", "version", "license", "author", "effects"]) || !text(raw.id, 48) || !/^[a-z0-9]+(?:[.-][a-z0-9]+)+$/.test(raw.id) || !text(raw.name, 30) || !text(raw.version, 20) || !/^\d+\.\d+\.\d+$/.test(raw.version) || !text(raw.author, 32) || !text(raw.license, 32) || !Array.isArray(raw.effects) || !raw.effects.length || raw.effects.length > 12)
      throw Error("invalid");
    if (installed.some((p) => p.id === raw.id)) throw Error("duplicate");
    const seen = installed.flatMap((p) => p.effects.map((e) => e.trigger));
    if (customTrigger) seen.push(customTrigger);
    const list = raw.effects.map((item) => {
      const badge = item?.effect === "personal";
      const captions = item?.captions;
      const extended = captions !== void 0;
      if (extended && (!Array.isArray(captions) || !captions.length || captions.length > (badge ? 5 : 6) || !captions.every((line) => text(line, 12)) || !tones.includes(item.tone)))
        throw Error("invalid");
      if (!fields2(item, [
        "trigger",
        "effect",
        ...badge ? ["stamp", "tone"] : [],
        ...extended ? ["captions", "tone"] : []
      ]) || !text(item.trigger, 24) || /\s{2}|\u00a0/u.test(item.trigger) || !effects.has(item.effect) || badge && (!text(item.stamp, 12) || !tones.includes(item.tone)))
        throw Error("invalid");
      const word = item.trigger;
      if (triggerAtEnd(word, "") || !personalTriggerAtEnd(word, word) || seen.some(
        (t) => normalizeTriggerText(t) === normalizeTriggerText(word) || personalTriggerAtEnd(t, word) || personalTriggerAtEnd(word, t)
      ))
        throw Error("conflict");
      seen.push(word);
      return { ...item };
    });
    return { ...raw, effects: list };
  }
  function sanitizePacks(value, customTrigger) {
    const result = [];
    if (Array.isArray(value))
      for (const item of value.slice(0, MAX_PACKS)) {
        try {
          const { enabled, ...manifest } = item;
          result.push({ ...parsePack(manifest, result, customTrigger), enabled: enabled === true });
        } catch {
        }
      }
    return result;
  }

  // src/store.js
  var SETTINGS_STORAGE_KEY = "dsh-interaction-delights:settings:v1";
  var HABITS_STORAGE_KEY = "dsh-interaction-delights:habits:v1";
  var DEFAULT_SETTINGS = Object.freeze({
    quiet: false,
    companion: true,
    collaboration: true,
    receiptStats: false,
    whaleColor: "blue",
    whaleSize: "regular",
    outfit: "none",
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
    duration: "normal",
    customTrigger: "",
    customStamp: "",
    customTone: "classic",
    favoriteEgg: ""
  });
  var DURATION_SCALES = Object.freeze({ short: 0.7, normal: 1, long: 1.5 });
  var CUSTOM_TONES = ["classic", "green", "blue", "amber"];
  function sanitizeSettings(raw) {
    const value = raw && typeof raw === "object" ? raw : {};
    const next = { ...DEFAULT_SETTINGS };
    for (const key of [
      "quiet",
      "companion",
      "collaboration",
      "receiptStats",
      "trackHabits",
      "composer",
      "promptEggs",
      "stamps",
      "fortune",
      "pulses",
      "confetti"
    ]) {
      if (typeof value[key] === "boolean") next[key] = value[key];
    }
    if (value.duration === "short" || value.duration === "normal" || value.duration === "long") {
      next.duration = value.duration;
    }
    if (typeof value.outfit === "string" && Object.hasOwn(outfits, value.outfit)) next.outfit = value.outfit;
    if (["small", "regular", "large"].includes(value.whaleSize)) next.whaleSize = value.whaleSize;
    if (["blue", "mint", "lilac"].includes(value.whaleColor)) next.whaleColor = value.whaleColor;
    if (Array.isArray(value.whalePosition) && value.whalePosition.length === 2 && value.whalePosition.every((v) => Number.isFinite(v) && v >= 0 && v <= 1))
      next.whalePosition = [...value.whalePosition];
    const trigger = String(value.customTrigger || "").replace(/\u00A0/g, " ").replace(/\s+/g, " ").trim();
    const stamp = clampText(value.customStamp, 12);
    if (trigger && stamp && isValidCustomTrigger(trigger)) {
      next.customTrigger = trigger;
      next.customStamp = stamp;
    } else {
      next.customTrigger = "";
      next.customStamp = "";
    }
    if ([0, 3, 10].includes(value.cooldown)) next.cooldown = value.cooldown;
    next.packs = sanitizePacks(value.packs, next.customTrigger);
    next.customTone = CUSTOM_TONES.includes(value.customTone) ? value.customTone : "classic";
    next.favoriteEgg = PERSONAL_EGGS.some((egg) => egg.id === value.favoriteEgg) ? value.favoriteEgg : "";
    return next;
  }
  function durationScale(settings) {
    return DURATION_SCALES[settings && settings.duration] || 1;
  }
  function createStore({ useState, useEffect }) {
    let currentSettings = (() => {
      try {
        return sanitizeSettings(JSON.parse(window.localStorage.getItem(SETTINGS_STORAGE_KEY) || "null"));
      } catch {
        return { ...DEFAULT_SETTINGS };
      }
    })();
    const settingsSubscribers = /* @__PURE__ */ new Set();
    function updateDelightSettings(patch) {
      const next = sanitizeSettings({ ...currentSettings, ...patch });
      if (JSON.stringify(next) === JSON.stringify(currentSettings)) return;
      currentSettings = next;
      try {
        window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
      }
      visit();
      for (const listener of [...settingsSubscribers]) {
        try {
          listener();
        } catch {
        }
      }
    }
    function observeStorage() {
      function sync(event) {
        if (event.storageArea && event.storageArea !== window.localStorage) return;
        if (event.key === SETTINGS_STORAGE_KEY || event.key === null) {
          try {
            currentSettings = sanitizeSettings(JSON.parse(event.newValue || "null"));
          } catch {
            currentSettings = sanitizeSettings(null);
          }
          for (const listener of settingsSubscribers) listener();
        }
        if (event.key === HABITS_STORAGE_KEY || event.key === null) {
          try {
            currentHabits = sanitizeHabits(JSON.parse(event.newValue || "null"));
          } catch {
            currentHabits = cloneDefaultHabits();
          }
          for (const listener of habitSubscribers) listener();
        }
      }
      window.addEventListener("storage", sync);
      return () => window.removeEventListener("storage", sync);
    }
    function useDelightSettings() {
      const [value, setValue] = useState(currentSettings);
      useEffect(() => {
        const sync = () => setValue(currentSettings);
        settingsSubscribers.add(sync);
        sync();
        return () => {
          settingsSubscribers.delete(sync);
        };
      }, []);
      return value;
    }
    let currentHabits = (() => {
      try {
        return sanitizeHabits(JSON.parse(window.localStorage.getItem(HABITS_STORAGE_KEY) || "null"));
      } catch {
        return cloneDefaultHabits();
      }
    })();
    const habitSubscribers = /* @__PURE__ */ new Set();
    function writeHabits(next) {
      if (JSON.stringify(next) === JSON.stringify(currentHabits)) return;
      currentHabits = next;
      try {
        window.localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(next));
      } catch {
      }
      for (const listener of [...habitSubscribers]) {
        try {
          listener();
        } catch {
        }
      }
    }
    function recordHabit(kind, detail = null, now = /* @__PURE__ */ new Date()) {
      if (!currentSettings.trackHabits || currentSettings.quiet) return;
      if (["midnight", "pod", "recovery", "submission", "listed"].includes(kind)) {
        const journal = advanceJournal(currentHabits, kind, detail, now);
        writeHabits({ ...currentHabits, journal });
        return;
      }
      const next = {
        ...currentHabits,
        daysSeen: currentHabits.daysSeen.slice(),
        triggers: { ...currentHabits.triggers },
        activeHours: currentHabits.activeHours.slice()
      };
      const hour = now.getHours();
      if (hour >= 0 && hour < 24) next.activeHours[hour] += 1;
      if (kind === "visit") {
        next.totalVisits += 1;
        const day = localDateKey(now);
        if (!next.daysSeen.includes(day)) {
          next.daysSeen.push(day);
          next.daysSeen.sort();
          if (next.daysSeen.length > HABITS_DAYS_LIMIT) next.daysSeen = next.daysSeen.slice(-HABITS_DAYS_LIMIT);
        }
      } else if (kind === "stampClick") {
        next.stampClicks += 1;
      } else if (kind === "fortuneClick") {
        next.fortuneClicks += 1;
      } else if (kind === "settingsOpen") {
        next.settingsOpens += 1;
      } else if (kind === "quietOn") {
        next.quietOn += 1;
      } else if (kind === "trigger") {
        const key = String(detail || "other");
        next.triggers[key] = (next.triggers[key] || 0) + 1;
      } else {
        return;
      }
      next.journal = advanceJournal(next, kind, detail, now);
      writeHabits(next);
    }
    function resetHabitStore() {
      writeHabits(cloneDefaultHabits());
    }
    function useDelightHabits() {
      const [value, setValue] = useState(currentHabits);
      useEffect(() => {
        const sync = () => setValue(currentHabits);
        habitSubscribers.add(sync);
        sync();
        return () => {
          habitSubscribers.delete(sync);
        };
      }, []);
      return value;
    }
    let visitRecorded = false;
    function visit() {
      if (visitRecorded || currentSettings.quiet || !currentSettings.trackHabits) return;
      visitRecorded = true;
      recordHabit("visit");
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
      updateDelightSettings
    };
  }

  // src/stamps.js
  var TURN_STAMP_WORDS = {
    zh: {
      green: "全绿",
      failed: "未通过",
      caught: "抓到了",
      patched: "已改",
      unsure: "存疑",
      done: "交卷",
      noted: "记下了",
      reviewed: "已阅",
      wrap: "收工",
      next: "下一把"
    },
    en: {
      green: "All green",
      failed: "Failed",
      caught: "Caught it",
      patched: "Patched",
      unsure: "Unsure",
      done: "Done",
      noted: "Noted",
      reviewed: "Reviewed",
      wrap: "Wrapped",
      next: "Next up"
    }
  };
  var STAMP_FALLBACK_KEYS = ["reviewed", "wrap", "next"];
  var STAMP_TONES = { failed: "red", green: "green", patched: "blue", unsure: "amber", caught: "red" };
  var uncertain = /不确定|无法确认|不能确定|不能确认|待确认|待验证|未验证|还没验证|存疑|尚未测试|未经验证|尚不清楚|还没测|待测试|尚未确认|尚未确定|未运行|没有运行|未执行|没跑|是否|能否|可能|估计|\b(?:not sure|uncertain|unverified|cannot confirm|can['’]t confirm|whether|might|not (?:yet )?(?:tested|verified|run))\b/i;
  var hypothetical = /如果|假如|假设|倘若|只要|若(?:能|有|测试|全部)|希望|计划|等到|一旦|[?？]|\b(?:if|unless|once|assuming|would|should|could|will)\b/i;
  var failed = /(?:没(?:有)?|并?未|并非|不(?:是)?|无法|未能)(?:所有)?(?:的)?(?:测试|用例|检查)?(?:均|全(?:部)?|都|能|完全|顺利){0,3}(?:通过|全绿|全过)|(?:仅有|仅|只有|部分)(?:测试|用例)?(?:已)?通过|(?:测试|用例|构建|检查|验证|编译)(?:仍然|依然|仍|有)?失败|[1-9]\d*\s*(?:个|项|条)?(?:测试|用例)?(?:未通过|失败)|失败[：:\s]+[1-9]|\b(?:not all|no|zero|0) (?:the )?(?:tests?|checks?)\b|\b(?:tests?|checks?|typecheck|build)\s+(?:(?:have|has|are|still)\s+)?(?:failed|failing|did(?: not|n['’]t) pass)\b|\b[1-9]\d*\s+(?:failed|failures?|errors?)\b/i;
  var negative = /尚不算完成|还差|(?:没(?:有)?|尚未|并未|未能|未|并非|不(?:是)?|无法|不能|别)(?:全部|彻底|真正|已|能|成功|算|做|都|完全){0,3}(?:完成|搞定|做好|修|改|更新|安装|启用|发布|生成|交付|发现|找到|抓到|定位|全绿|通过|确定)|\b(?:not|never|no|isn['’]t|hasn['’]t|wasn['’]t|haven['’]t|didn['’]t|can['’]t)\b.{0,36}\b(?:all|pass(?:ed|ing)?|fixed|done|ready|installed|completed|updated|patched|shipped|found|green)\b/i;
  var STAMP_RULES = [
    [
      "green",
      /全部通过|全绿|测试(?:文件|用例)?(?:均|都|全|全部)?(?:通过|全过)|\b(?:all (?:\d+ )?(?:tests? |checks? )?|tests? |typecheck )(?:have )?pass(?:ed)?\b|\bgreen across\b/i
    ],
    [
      "caught",
      /抓到了|抓到.{0,14}(?:bug|问题)|发现(?:了)?.{0,14}(?:bug|漏洞)|问题出在|根因|定位到|\b(?:found the (?:bug|issue)|caught (?:the|a) bug|root cause)\b/i
    ],
    [
      "patched",
      /已改|改好了?|已修改|已修复|修好了?|已修好|修了|改进去|改成|加进去|替换成|已更新|\b(?:patched|fixed|updated)\b/i
    ],
    [
      "done",
      /交卷|完成|搞定|做好了|已安装|已启用|已发布|已生成|已交付|\b(?:done|completed|shipped|installed|ready)\b/i
    ],
    ["noted", /记下了?|收到|已记录|\b(?:noted|got it|acknowledged)\b/i]
  ];
  function stampKeyForReply(reply, seq) {
    if (!reply) return "";
    const text2 = reply.replace(/^[ \t]*>.*$/gm, "").replace(/\x60{3}[\s\S]*?(?:\x60{3}|$)/g, " ").replace(/\x60[^\x60\n]*\x60/g, " ").replace(/[*_~]/g, "").replace(/(?:没有|无|零个|0\s*个)(?:测试|用例)失败|\b(?:no|0) (?:tests?|checks?) failed\b/gi, " ");
    if (uncertain.test(text2)) return "unsure";
    if (hypothetical.test(text2)) return "reviewed";
    if (failed.test(text2)) return "failed";
    if (negative.test(text2)) return "unsure";
    if (/(?:失败|未过|未跑|报错|\b(?:failed|failing)\b)/i.test(
      text2.replace(/(?:^|[^0-9])0\s*(?:个|项|条)?(?:失败|报错|failed)/gi, " ")
    ) && STAMP_RULES[0][1].test(text2))
      return "unsure";
    for (const [key, pattern] of STAMP_RULES) {
      if (pattern.test(text2)) return key;
    }
    return STAMP_FALLBACK_KEYS[Math.abs(Number(seq) || 0) % STAMP_FALLBACK_KEYS.length];
  }
  function turnNumberOf(turn) {
    if (typeof turn === "number") return turn;
    if (turn && typeof turn === "object" && typeof turn.turn === "number") return turn.turn;
    return null;
  }
  function replyTextForTurn(snapshot, turn) {
    if (!snapshot || !snapshot.locations || !snapshot.nodes || turn === null) return "";
    let keys;
    try {
      keys = snapshot.locations.getTurn(turn);
    } catch {
      return "";
    }
    if (!keys || keys.length === 0) return "";
    let last = null;
    for (let index = keys.length - 1; index >= 0; index--) {
      let node;
      try {
        node = snapshot.nodes.get(keys[index]);
      } catch {
        node = null;
      }
      if (!node || node.kind === "turn-tail" || node.kind === "turn-process") continue;
      last = node;
      break;
    }
    if (!last || last.kind !== "assistant-step" || !last.data || !Array.isArray(last.data.blocks)) return "";
    const parts = [];
    let hasReply = false;
    for (const block of last.data.blocks) {
      if (!block) continue;
      if (block.kind === "reasoning" || block.kind === "tool-call") continue;
      if (block.kind === "text") {
        if (typeof block.text === "string" && block.text.trim() !== "") {
          hasReply = true;
          parts.push(block.text);
        }
      } else {
        hasReply = true;
      }
    }
    return hasReply ? parts.join("\n") || " " : "";
  }

  // src/runtime.js
  var RUNTIME_PATH = "/api/dsh-interaction-delights/runtime";
  function runtimePulseText(event, language) {
    if (!event) return "";
    if (event.kind === "tool") {
      if (event.ok) return language === "zh" ? "工具收工" : "Tool wrapped";
      return language === "zh" ? "工具翻车" : "Tool tripped";
    }
    if (event.kind === "status" && ["running", "idle"].includes(event.status)) {
      if (event.status === "running") return language === "zh" ? "运功中" : "Working";
      return language === "zh" ? "收功了" : "Settled";
    }
    return "";
  }
  function runtimeEventMatchesSession(event, sessionId) {
    return !!event && (!sessionId || !event.sessionId || event.sessionId === sessionId);
  }
  function consumeRuntimeSnapshot(lastSeq, data, sessionId) {
    const seq = data?.seq;
    if (!Number.isSafeInteger(seq) || seq < 0) return { lastSeq, fresh: [] };
    if (lastSeq === null || seq <= lastSeq) return { lastSeq: seq, fresh: [] };
    const recent = Array.isArray(data.recent) && data.recent.length ? data.recent : [data.last];
    const relevant = recent.filter(
      (e) => runtimeEventMatchesSession(e, sessionId) && e.seq > lastSeq && e.seq <= seq && runtimePulseText(e, "en")
    );
    const latest = relevant.at(-1);
    const priority = relevant.findLast((e) => e.ok === false);
    const fresh = priority && priority !== latest ? [priority, latest] : relevant.slice(-2);
    return { lastSeq: seq, fresh };
  }
  function visiblePulses(previous, next) {
    const failure = previous.findLast((p) => p.event.ok === false);
    const other = next.event.ok === false ? previous.at(-1) : failure || previous.at(-1);
    return other ? [other, next] : [next];
  }
  var FAST = 700;
  var IDLE = 5e3;
  function watchRuntime(win, getSession, emit, clear, activity) {
    let boot = null;
    let lastSeq = null;
    let delay = FAST;
    let timer, request;
    let stopped = false;
    let session = getSession();
    async function poll() {
      if (stopped || win.document.hidden) return;
      const controller = new AbortController();
      request = controller;
      const timeout = win.setTimeout(() => controller.abort(), 8e3);
      try {
        const response = await win.fetch(RUNTIME_PATH, { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("Runtime summary unavailable");
        const data = await response.json();
        if (request !== controller || controller.signal.aborted) return;
        if (session !== getSession()) {
          session = getSession();
          clear();
        }
        if (boot !== data.boot) {
          lastSeq = null;
          boot = data.boot;
        }
        activity?.accept(data, lastSeq);
        const snapshot = consumeRuntimeSnapshot(lastSeq, data, session);
        delay = lastSeq === null || data.seq !== lastSeq || data.crew?.length || data.driving?.length ? FAST : Math.min(delay * 2, activity ? 2800 : IDLE);
        lastSeq = snapshot.lastSeq;
        for (const event of snapshot.fresh) emit(event);
      } catch {
        if (request === controller) delay = Math.min(delay * 2, IDLE);
      } finally {
        win.clearTimeout(timeout);
        if (!stopped && request === controller) {
          request = null;
          timer = win.setTimeout(poll, delay);
        }
      }
    }
    function pause() {
      win.clearTimeout(timer);
      request?.abort();
      request = null;
      lastSeq = null;
      delay = FAST;
    }
    function onVisibility() {
      pause();
      activity?.reset();
      clear();
      if (!win.document.hidden) poll();
    }
    win.document.addEventListener("visibilitychange", onVisibility);
    poll();
    return () => {
      stopped = true;
      win.document.removeEventListener("visibilitychange", onVisibility);
      pause();
    };
  }

  // src/locale.js
  var DELIGHT_LABELS = {
    en: {
      lamp: "Lights out.",
      wrench: "One more adjustment.",
      firework: "Fireworks!",
      buoy: "Lifebuoy incoming.",
      stop: "Hands off!",
      fish: "A fish swims by.",
      bug: "A bug peeks out.",
      coffee: "Fresh coffee.",
      swarm: "Swarm it: cursor pointers gather around the draft.",
      zerg: "Zerg it: a squad of little bugs skitters across the word.",
      megacook: "Megacook: the word sizzles and steams.",
      tokens: "Tokens: golden tokens spill out around the word.",
      hallucinate: "Hallucinate: the word glitches with phantom letters and question marks.",
      ship: "Ship it: a little rocket launches from the word.",
      window: "Context window: a tiny window opens and its meter fills up.",
      eureka: "Eureka: a light bulb pops on above the word.",
      whale: "Whale: a little whale swims past with bubbles and a spout.",
      deja: "Deja vu: the word leaves echoing outlines behind it.",
      personal: "Personal delight: your own trigger lit up."
    },
    zh: {
      lamp: "下班关灯。",
      wrench: "扳手敲了两下。",
      firework: "烟花绽放！",
      buoy: "救生圈来了。",
      stop: "举手喊停！",
      fish: "一条小鱼游过。",
      bug: "一只小虫探头。",
      coffee: "咖啡冒着热气。",
      swarm: "swarm it：一群鼠标指针聚到了草稿上。",
      zerg: "zerg it：一队小虫沿着触发词爬过。",
      megacook: "megacook：草稿里的文字炙热、冒烟了。",
      tokens: "tokens：金币般的 token 从字上蹦出来。",
      hallucinate: "hallucinate：文字闪过幽灵字母和问号。",
      ship: "ship it：一枚小火箭从字上发射升空。",
      window: "context window：字上打开了一扇小窗口，容量条慢慢撑满。",
      eureka: "eureka：字上亮起一只小灯泡。",
      whale: "whale：一头小鲸鱼吐着泡泡游过。",
      deja: "deja vu：字的周围荡起似曾相识的回声轮廓。",
      personal: "我的彩蛋：你的专属触发词亮了。"
    }
  };
  var SETTINGS_COPY = {
    zh: {
      button: "彩蛋设置",
      title: "彩蛋设置",
      back: "返回常用",
      effectsHint: "会话签、回执、彩纸与动效时长",
      mineHint: "设置触发词和印章",
      albumHint: "成长日记 · {count} / {total}",
      quiet: "安静模式",
      quietHint: "暂停所有彩蛋和统计，保留你的设置",
      paused: "已暂停彩蛋和统计，关闭后按原设置恢复",
      composer: "输入彩蛋",
      composerHint: "在草稿末尾输入「开工」试试",
      stamps: "回复印章",
      stampsHint: "在回复下方显示对应的印章",
      fortune: "会话签",
      fortuneHint: "在会话标题旁显示今日小签",
      pulses: "运行回执",
      pulsesHint: "显示工具运行和完成状态",
      confetti: "点击印章撒彩纸",
      confettiHint: "需要开启回复印章",
      duration: "彩蛋时长",
      durationHint: "影响彩纸和运行回执停留的时间",
      short: "短",
      normal: "标准",
      long: "长",
      close: "关闭",
      tabs: {
        layers: "常用",
        partner: "伙伴",
        ticket: "小票",
        mine: "专属彩蛋",
        effects: "更多动效",
        album: "印章图鉴",
        packs: "彩蛋包"
      },
      profile: "查看与管理记录",
      track: "允许本地习惯统计",
      profileHint: "仅本机记录日期、操作计数、成就与投稿指纹。关闭后保留进度。",
      cooldown: "重复动效间隔",
      cooldownHint: "限制同一种输入动画或撒彩纸的触发频率",
      off: "不限",
      visits: "来过 {days} 天 · 连续 {streak} 天",
      actions: "触发 {triggers} 次 · 点章 {clicks} 次",
      topTrigger: "最常触发：{name}（{count} 次）",
      topHour: "最常来的时段：{hour} 点",
      noHabits: "还没有足够的数据，先随便玩玩。",
      unlockedTitle: "习惯解锁的专属章",
      unlocked: "已解锁",
      locked: "未解锁",
      equipHint: "点一枚已解锁的章，替换“已阅 / 收工 / 下一把”这类中性章。",
      equipped: "我的回响章",
      customHint: "在输入框末尾输入你的触发词，就会弹出你自己的印章。",
      customTriggerLabel: "专属触发词",
      customTriggerPlaceholder: "例如：老板来了",
      customStampLabel: "专属印章文字",
      customStampPlaceholder: "例如：摸鱼中",
      customToneLabel: "印章颜色",
      toneClassic: "朱红",
      toneGreen: "翠绿",
      toneBlue: "靛蓝",
      toneAmber: "琥珀",
      saveCustom: "保存彩蛋",
      saved: "已保存",
      customNeedBoth: "触发词和印章文字要一起填，或一起留空。",
      customReserved: "这是内置触发词，换一个只属于你的吧。",
      customTooLong: "触发词最多 24 个字符，印章文字最多 12 个。",
      resetHabits: "清空习惯数据",
      resetDone: "已清空",
      footer: "设置仅保存在本机"
    },
    en: {
      button: "Delight settings",
      title: "Delight settings",
      back: "Back to General",
      effectsHint: "Fortunes, tool status, confetti and timing",
      mineHint: "Custom stamp",
      albumHint: "Diary · {count} / {total}",
      quiet: "Quiet mode",
      quietHint: "Pause all effects and tracking.",
      paused: "Effects and tracking are paused.",
      composer: "Typing effects",
      composerHint: "Try typing “whale” at the end of a draft.",
      stamps: "Reply stamps",
      stampsHint: "Show a stamp below each reply.",
      fortune: "Session fortune",
      fortuneHint: "The little 宜… chip beside the session title",
      pulses: "Tool activity",
      pulsesHint: "Show tool activity and results.",
      confetti: "Confetti on stamp click",
      confettiHint: "Requires reply stamps.",
      duration: "Delight duration",
      durationHint: "Applies to confetti and tool status.",
      short: "Short",
      normal: "Normal",
      long: "Long",
      close: "Close",
      tabs: {
        layers: "General",
        partner: "Buddy",
        ticket: "Receipt",
        mine: "My trigger",
        effects: "More effects",
        album: "Stamps",
        packs: "Packs"
      },
      profile: "View and manage data",
      track: "Allow local habit tracking",
      profileHint: "Local dates, counters, awards and submission fingerprints. Pause to keep progress.",
      cooldown: "Repeat delay",
      cooldownHint: "Space out typing effects and confetti.",
      off: "Off",
      visits: "Seen on {days} days · {streak}-day streak",
      actions: "{triggers} triggers · {clicks} stamp clicks",
      topTrigger: "Top trigger: {name} ({count}×)",
      topHour: "Usual hour: {hour}:00",
      noHabits: "Not enough data yet. Go press something.",
      unlockedTitle: "Habit-unlocked stamps",
      unlocked: "Unlocked",
      locked: "Locked",
      equipHint: "Click an unlocked stamp to replace neutral stamps such as Reviewed / Wrapped / Next up.",
      equipped: "My signature stamp",
      customHint: "End your draft with your own trigger to pop your own badge.",
      customTriggerLabel: "Personal trigger",
      customTriggerPlaceholder: "e.g. boss is here",
      customStampLabel: "Badge text",
      customStampPlaceholder: "e.g. on a break",
      customToneLabel: "Badge color",
      toneClassic: "Vermilion",
      toneGreen: "Green",
      toneBlue: "Blue",
      toneAmber: "Amber",
      saveCustom: "Save trigger",
      saved: "Saved",
      customNeedBoth: "Fill in both the trigger and the badge text, or clear both.",
      customReserved: "That is a built-in trigger. Pick one that is yours.",
      customTooLong: "Trigger max is 24 characters; badge text max is 12.",
      resetHabits: "Clear habit data",
      resetDone: "Cleared",
      footer: "Settings stay on this device"
    }
  };
  function languageOf(locale) {
    const active = locale && typeof locale.getSnapshot === "function" ? locale.getSnapshot().active : locale && locale.active || "en";
    return /^zh/i.test(active || "") ? "zh" : "en";
  }

  // src/session.js
  var SESSION_FORTUNES = {
    zh: ["宜聊天", "宜写码", "宜摸鱼", "宜收工", "宜灵感"],
    en: ["Good for chat", "Good for code", "Good for a break", "Good to wrap up", "Good for ideas"]
  };
  function stringHash(value) {
    let hash = 2166136261;
    for (const char of String(value || "")) {
      hash ^= char.codePointAt(0);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }
  function createSession({ createElement: h, useEffect, useState }, { useDelightSettings, useDelightHabits, recordHabit }, celebration2) {
    let activeSessionId = null;
    function SessionFortune({ sessionId, locale, useMobile }) {
      const language = languageOf(locale);
      const fortunes = SESSION_FORTUNES[language] || SESSION_FORTUNES.en;
      const settings = useDelightSettings();
      const mobile = useMobile();
      const [offset, setOffset] = useState(0);
      const [pulse, setPulse] = useState(0);
      useEffect(() => {
        activeSessionId = sessionId;
        return () => {
          if (activeSessionId === sessionId) activeSessionId = null;
        };
      }, [sessionId]);
      if (settings.quiet || !settings.fortune) return null;
      const label = fortunes[(stringHash(sessionId) + offset) % fortunes.length];
      const hint = language === "zh" ? "会话彩蛋：点一下换一签" : "Session delight: click to draw another";
      return h(
        "button",
        {
          type: "button",
          className: "dshf-fortune",
          title: hint,
          "aria-label": label + " · " + hint,
          onClick: () => {
            recordHabit("fortuneClick");
            setOffset((value) => value + 1);
            setPulse((value) => value + 1);
          }
        },
        h("span", { key: pulse, className: "dshf-fortune-star", "aria-hidden": "true" }, "✦"),
        mobile ? null : h("span", { className: "dshf-fortune-text" }, label)
      );
    }
    function TurnSeal({ sessionId, seq, turn, locale, useChat, useMediaQuery }) {
      const language = languageOf(locale);
      const hint = language === "zh" ? "彩蛋：点击再撒一次彩纸" : "Delight: click to throw more confetti";
      const turnNumber = turnNumberOf(turn);
      const settings = useDelightSettings();
      const stampKey = useChat(
        (snapshot) => settings.quiet || !settings.stamps ? "" : stampKeyForReply(replyTextForTurn(snapshot, turnNumber), seq)
      );
      const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
      const habits = useDelightHabits();
      if (!stampKey || settings.quiet || !settings.stamps) return null;
      const words = TURN_STAMP_WORDS[language] || TURN_STAMP_WORDS.en;
      let word = words[stampKey] || words.reviewed;
      let tone = STAMP_TONES[stampKey] || "classic";
      const fallback = STAMP_FALLBACK_KEYS.includes(stampKey);
      if (fallback) {
        const personal = resolvePersonalEgg(settings, habits);
        if (personal) {
          word = personal.badge[language] || personal.badge.zh;
          tone = personal.tone;
        }
      }
      if (reducedMotion || !settings.confetti) {
        return h(
          "span",
          {
            className: "dshd-seal",
            "data-static": "",
            "data-tone": tone,
            role: "img",
            "aria-label": word,
            title: word
          },
          h("span", { "aria-hidden": "true" }, word)
        );
      }
      return h(
        "button",
        {
          type: "button",
          className: "dshd-seal",
          "data-tone": tone,
          title: hint,
          "aria-label": word + " · " + hint,
          onClick: () => {
            recordHabit("stampClick");
            celebration2.replay(sessionId, seq);
          }
        },
        h("span", { "aria-hidden": "true" }, word)
      );
    }
    return { TurnSeal, SessionFortune, getSession: () => activeSessionId };
  }

  // src/cooldown.js
  function canPlay(history, effect, seconds, now) {
    const previous = history.get(effect);
    if (seconds > 0 && previous !== void 0 && now - previous < seconds * 1e3) return false;
    history.set(effect, now);
    return true;
  }

  // src/overlay.js
  var CONFETTI_COLORS = ["#ff6b6b", "#ffb84d", "#4d6bfe", "#3ec1a6", "#b06bff", "#ff8fc7"];
  var celebration = /* @__PURE__ */ (() => {
    const listeners = /* @__PURE__ */ new Set();
    let serial = 0;
    return {
      subscribe(listener) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      replay(sessionId, seq) {
        const event = { type: "replay", id: ++serial, sessionId, seq };
        for (const listener of [...listeners]) {
          try {
            listener(event);
          } catch {
          }
        }
      }
    };
  })();
  function createOverlay({ createElement: h, Fragment, useState, useRef, useEffect }, { useDelightSettings, useDelightHabits, getSettings, observeStorage, activity }, getSession) {
    function ConfettiLayer({ burst, scale }) {
      const seed = Number(burst.id) || 1;
      const factor = Number(scale) > 0 ? Number(scale) : 1;
      return h(
        "div",
        { className: "dshd-burst" },
        Array.from({ length: 18 }, (_, index) => {
          const value = (seed * 37 + index * 61 + 13) % 997;
          const style = {
            "--dshd-x": value % 94 + 3 + "vw",
            "--dshd-drift": value * 13 % 19 - 9 + "vw",
            "--dshd-delay": Math.round(index % 5 * 55 * factor) + "ms",
            "--dshd-dur": Math.round((1250 + value * 7 % 550) * factor) + "ms",
            "--dshd-spin": value * 29 % 900 + 360 + "deg",
            "--dshd-color": CONFETTI_COLORS[(index + seed) % CONFETTI_COLORS.length]
          };
          return h("i", {
            key: index,
            className: "dshd-confetti",
            "data-shape": ["bar", "dot", "bar", "diamond"][index % 4],
            style
          });
        })
      );
    }
    function FrameDelights({ locale }) {
      useEffect(observeStorage, []);
      const settings = useDelightSettings();
      const { journal } = useDelightHabits();
      const seen = useRef(journal);
      const [awards, setAwards] = useState([]);
      useEffect(() => {
        const fresh = growthEggs.filter((e) => journal.earned[e.id] && !seen.current.earned[e.id]);
        seen.current = journal;
        if (!settings.trackHabits || settings.quiet || !Object.keys(journal.earned).length) setAwards([]);
        else if (fresh.length && !document.hidden) setAwards(fresh);
      }, [journal, settings.trackHabits, settings.quiet]);
      useEffect(() => {
        if (!awards.length) return;
        const timer = setTimeout(() => setAwards([]), 3500);
        return () => clearTimeout(timer);
      }, [awards]);
      useEffect(() => {
        window.addEventListener("storage", activity.sync);
        return () => window.removeEventListener("storage", activity.sync);
      }, []);
      useEffect(() => activity.setTracking(), [settings.receiptStats, settings.quiet, settings.trackHabits]);
      const [bursts, setBursts] = useState([]);
      const [pulses, setPulses] = useState([]);
      const timers = useRef(/* @__PURE__ */ new Set());
      const lastPlay = useRef(/* @__PURE__ */ new Map());
      const serial = useRef(0);
      useEffect(() => {
        const unsubscribe = celebration.subscribe((event) => {
          if (getSettings().quiet || !getSettings().confetti) return;
          if (!canPlay(lastPlay.current, "confetti", getSettings().cooldown, performance.now())) return;
          const scale = durationScale(getSettings());
          const id = ++serial.current + "-" + event.id;
          setBursts((previous) => [...previous.slice(-2), { id, event, scale }]);
          const timer = window.setTimeout(
            () => {
              timers.current.delete(timer);
              setBursts((previous) => previous.filter((burst) => burst.id !== id));
            },
            Math.round(1900 * scale)
          );
          timers.current.add(timer);
        });
        return () => {
          unsubscribe();
          for (const timer of timers.current) window.clearTimeout(timer);
          timers.current.clear();
        };
      }, []);
      useEffect(() => {
        if (settings.quiet || !settings.confetti) setBursts([]);
      }, [settings.quiet, settings.confetti]);
      useEffect(() => {
        setPulses([]);
        if (settings.quiet || !(settings.pulses || settings.companion || settings.receiptStats || settings.trackHabits))
          return;
        const addPulse = (event) => {
          if (getSettings().quiet || !getSettings().pulses) return;
          const baseLifetime = event && event.ok === false ? 6e3 : 2400;
          const lifetime = Math.round(baseLifetime * durationScale(getSettings()));
          const id = "p" + ++serial.current;
          setPulses((previous) => visiblePulses(previous, { id, event, lifetime }));
          const timer = window.setTimeout(() => {
            timers.current.delete(timer);
            setPulses((previous) => previous.filter((pulse) => pulse.id !== id));
          }, lifetime);
          timers.current.add(timer);
        };
        const stop = watchRuntime(
          window,
          getSession,
          addPulse,
          () => setPulses([]),
          settings.companion || settings.receiptStats || settings.trackHabits ? activity : null
        );
        return () => {
          stop();
          activity.reset();
        };
      }, [
        settings.quiet,
        settings.pulses || settings.companion || settings.receiptStats || settings.trackHabits,
        settings.companion || settings.receiptStats || settings.trackHabits
      ]);
      if (settings.quiet || !awards.length && bursts.length === 0 && pulses.length === 0) return null;
      const language = languageOf(locale);
      return h(
        Fragment,
        null,
        awards.length > 0 && h(
          "div",
          { className: "dshg-award", role: "status" },
          language === "zh" ? "成长日记 · 新印章  " : "New stamp · ",
          awards.map((e) => e.name[language]).join(" · ")
        ),
        bursts.length > 0 ? h(
          "div",
          { className: "dshd-overlay", "aria-hidden": "true" },
          bursts.map(
            (burst) => h(ConfettiLayer, { key: burst.id, burst: burst.event, scale: burst.scale })
          )
        ) : null,
        settings.pulses && pulses.length > 0 ? h(
          "div",
          { className: "dshd-pulses", role: "status", "aria-live": "polite" },
          pulses.map(
            (pulse) => h(
              "div",
              {
                key: pulse.id,
                className: "dshd-pulse",
                "data-ok": String(pulse.event.ok !== false),
                style: { "--dshd-pulse-dur": pulse.lifetime / 1e3 + "s" }
              },
              h("span", { className: "dshd-pulse-dot", "aria-hidden": "true" }),
              h("span", null, runtimePulseText(pulse.event, language))
            )
          )
        ) : null
      );
    }
    return FrameDelights;
  }

  // src/catalog.js
  var REPO = "SulerPociato/dsh-interaction-delights";
  var SUBMISSION_URL = "https://github.com/" + REPO + "/issues/new?template=pack.yml";
  var CATALOG_BYTES = 512 * 1024;
  var LICENSES = ["MIT", "CC0-1.0", "CC-BY-4.0", "Apache-2.0"];
  var byteLength = (value) => new TextEncoder().encode(JSON.stringify(value)).length;
  function validatePublicPack(raw, others = []) {
    const pack = validatePack(raw, others);
    if (byteLength(pack) > MAX_BYTES) throw Error("size");
    if (/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])\./.test(pack.id)) throw Error("invalid");
    if (!LICENSES.includes(pack.license)) throw Error("license");
    if (!/^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/.test(pack.version)) throw Error("version");
    return pack;
  }
  function parseCatalog(raw) {
    if (raw?.schema !== 1 || Object.keys(raw).length !== 2 || !Array.isArray(raw.packs) || raw.packs.length > 64 || byteLength(raw) > CATALOG_BYTES)
      throw Error("catalog");
    const packs = [];
    for (const item of raw.packs) packs.push(validatePublicPack(item, packs));
    return packs;
  }
  function newer(version2, previous) {
    const parts = previous.split(".");
    for (const [i, part] of version2.split(".").entries()) {
      const diff = BigInt(part) - BigInt(parts[i]);
      if (diff) return diff > 0n;
    }
    return false;
  }
  function checkUpdate(pack, previous) {
    if (previous.author !== pack.author || previous.license !== pack.license) throw Error("identity");
    if (!newer(pack.version, previous.version)) throw Error("duplicate");
  }
  function planInstall(candidate, installed, customTrigger) {
    const previous = installed.find((p) => p.id === candidate?.id);
    const pack = parsePack(
      candidate,
      installed.filter((p) => p !== previous),
      customTrigger
    );
    if (previous) checkUpdate(pack, previous);
    const entry = { ...pack, enabled: previous ? previous.enabled : true };
    const next = previous ? installed.map((p) => p === previous ? entry : p) : [...installed, entry];
    return { pack, previous, next };
  }
  async function readCatalog(response) {
    if (!response.ok || !response.body) throw Error("network");
    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let bytes = 0, text2 = "";
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > CATALOG_BYTES) throw Error("size");
        text2 += decoder.decode(value, { stream: true });
      }
      return parseCatalog(JSON.parse(text2 + decoder.decode()));
    } finally {
      await reader.cancel().catch(() => {
      });
    }
  }
  async function fetchCatalog(signal, request = fetch) {
    const sources = [
      "https://raw.githubusercontent.com/" + REPO + "/main/community/index.json",
      "https://api.github.com/repos/" + REPO + "/contents/community/index.json?ref=main"
    ];
    for (const url of sources) {
      if (signal.aborted) throw Error("aborted");
      const controller = new AbortController();
      const stop = () => controller.abort();
      const timer = setTimeout(stop, 8e3);
      signal.addEventListener("abort", stop);
      try {
        const response = await request(url, {
          signal: controller.signal,
          credentials: "omit",
          referrerPolicy: "no-referrer",
          cache: "no-store",
          redirect: "error",
          headers: { Accept: "application/vnd.github.raw+json" }
        });
        return await readCatalog(response);
      } catch (e) {
        if (url === sources.at(-1)) throw e;
      } finally {
        clearTimeout(timer);
        signal.removeEventListener("abort", stop);
      }
    }
  }

  // src/designer.js
  var emptyEffect = () => ({ trigger: "", effect: "firework", lines: "", tone: "blue" });
  function newForm(zh) {
    return {
      name: zh ? "我的彩蛋" : "My pack",
      author: "",
      id: "whale." + Math.random().toString(36).slice(2, 10),
      license: "MIT",
      version: "1.0.0",
      effects: [{ ...emptyEffect(), trigger: zh ? "小小胜利" : "small win" }]
    };
  }
  var allLines = (item) => [...item.stamp ? [item.stamp] : [], ...item.captions || []];
  function randomStamp(item, random = Math.random) {
    const lines = allLines(item);
    return lines.length ? lines[Math.floor(random() * lines.length)] : void 0;
  }
  function toForm(pack) {
    return {
      ...pack,
      effects: pack.effects.map((item) => ({
        trigger: item.trigger,
        effect: item.effect,
        lines: allLines(item).join("\n"),
        tone: item.tone || "blue"
      }))
    };
  }
  function toManifest(form) {
    const { id, name, author, version: version2, license } = form;
    return {
      id: id.trim(),
      name: name.trim(),
      author: author.trim(),
      version: version2.trim(),
      license,
      effects: form.effects.map(({ trigger, effect, tone, lines }) => {
        const captions = lines.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
        const item = { trigger: trigger.trim(), effect };
        if (effect === "personal") {
          item.stamp = captions.shift() || "";
          item.tone = tone;
        }
        if (captions.length) Object.assign(item, { captions, tone });
        return item;
      })
    };
  }
  function compatibleCopy(pack) {
    if (!pack.effects.some((e) => e.captions)) return pack;
    return {
      ...pack,
      effects: pack.effects.map(
        ({ trigger, effect, stamp, tone }) => effect === "personal" ? { trigger, effect, stamp, tone } : { trigger, effect }
      )
    };
  }
  var names2 = {
    personal: ["文字印章", "Stamp"],
    firework: ["烟花", "Fireworks"],
    whale: ["鲸鱼", "Whale"],
    coffee: ["咖啡", "Coffee"],
    fish: ["小鱼", "Fish"],
    ship: ["火箭", "Rocket"],
    lamp: ["关灯", "Lamp"],
    wrench: ["扳手", "Wrench"],
    bug: ["小虫", "Bug"],
    buoy: ["救生圈", "Lifebuoy"],
    stop: ["喊停", "Stop"],
    swarm: ["鼠标群", "Cursors"],
    zerg: ["虫群", "Swarm"],
    tokens: ["金币", "Coins"],
    megacook: ["热气", "Heat"],
    hallucinate: ["闪烁", "Glitch"],
    window: ["窗口", "Window"],
    eureka: ["灯泡", "Light"],
    deja: ["回声", "Echo"]
  };
  function createDesigner({ createElement: h, useRef, useEffect }) {
    return function Designer({ zh, form, index, change, select, quiet, play, button }) {
      const t = (cn, en) => zh ? cn : en;
      const row = form.effects[index];
      const items = form.effects;
      const patch = (delta) => change({ ...form, ...delta });
      const update = (delta) => patch({ effects: items.map((e, i) => i === index ? { ...e, ...delta } : e) });
      const field = (label, props2, options = null) => h(
        "label",
        null,
        label,
        h(
          options ? "select" : "input",
          { className: "dshg-input", "aria-label": label, ...props2 },
          options ? options.map(([value, name]) => h("option", { value, key: value }, name)) : void 0
        )
      );
      const meta = (key, label, maxLength) => field(label, { value: form[key], maxLength, onChange: (e) => patch({ [key]: e.target.value }) });
      const preview = useRef(null);
      const item = toManifest(form).effects[index];
      const lines = allLines(item);
      const invalid = lines.length > 6 || lines.some((line) => Array.from(line).length > 12 || /[\p{Cc}\p{Cf}<>]/u.test(line)) || row.effect === "personal" && !lines.length;
      const canPlay2 = !quiet && !invalid && !!item.trigger;
      useEffect(() => {
        if (!canPlay2) return;
        if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
        const timer = setTimeout(() => {
          const el = preview.current;
          if (!el || !el.isConnected || !el.getClientRects().length) return;
          const box = el.getBoundingClientRect(), body = el.closest(".dshg-body")?.getBoundingClientRect();
          if (body && box.top >= body.top && box.bottom <= body.bottom) el.click();
        }, 460);
        return () => clearTimeout(timer);
      }, [index, row, canPlay2]);
      return h(
        "div",
        { className: "dshg-design" },
        h(
          "div",
          { className: "dshg-form-pair" },
          meta("name", t("彩蛋包名称", "Pack name"), 30),
          field(t("作者署名", "Author"), {
            value: form.author,
            placeholder: t("填写昵称", "Your name"),
            maxLength: 32,
            onChange: (e) => patch({ author: e.target.value })
          })
        ),
        h(
          "details",
          { className: "dshg-details" },
          h(
            "summary",
            null,
            t("发布信息", "Publishing"),
            h("span", { className: "dshg-row-hint" }, form.id + " · " + form.license)
          ),
          meta("id", t("包 ID（如 sea.breeze）", "ID (e.g. sea.breeze)"), 48),
          h(
            "div",
            { className: "dshg-form-pair" },
            meta("version", t("版本", "Version"), 20),
            field(
              t("许可证", "License"),
              { value: form.license, onChange: (e) => patch({ license: e.target.value }) },
              LICENSES.map((s) => [s, s])
            )
          )
        ),
        h(
          "div",
          { className: "dshg-design-card" },
          h(
            "div",
            { className: "dshg-design-tabs" },
            items.map(
              (e, i) => button(String(i + 1), () => select(i), false, {
                key: i,
                "aria-pressed": index === i,
                "aria-label": t("效果 ", "Effect ") + (i + 1),
                title: e.trigger
              })
            ),
            items.length < 12 && button(t("＋ 新增", "+ Add"), () => {
              patch({ effects: [...items, emptyEffect()] });
              select(items.length);
            }),
            items.length > 1 && button(t("删除此项", "Delete"), () => {
              patch({ effects: items.filter((e, i) => i !== index) });
              select(Math.max(0, index - 1));
            })
          ),
          h(
            "div",
            { className: "dshg-form-pair" },
            field(t("触发词", "Trigger"), {
              value: row.trigger,
              placeholder: t("如 小小胜利", "e.g. small win"),
              maxLength: 24,
              onChange: (e) => update({ trigger: e.target.value })
            }),
            field(
              t("动画效果", "Effect"),
              { value: row.effect, onChange: (e) => update({ effect: e.target.value }) },
              [...effects].map((k) => [k, names2[k][zh ? 0 : 1]])
            )
          ),
          h(
            "label",
            null,
            t("随机文案", "Random captions"),
            h("textarea", {
              rows: 2,
              value: row.lines,
              className: "dshg-input",
              onChange: (e) => update({ lines: e.target.value }),
              maxLength: 180,
              placeholder: row.effect === "personal" ? t("至少填写一句", "Enter one or more lines") : t("选填，每行一句，每次随机出现一句", "Optional, one per line")
            })
          ),
          h(
            "div",
            { className: "dshg-colors", role: "group", "aria-label": t("印章样式", "Stamp style") },
            ["classic", "blue", "green", "amber"].map(
              (tone, i) => h(
                "button",
                {
                  type: "button",
                  key: tone,
                  "data-tone": tone,
                  className: "dshg-egg-badge",
                  "aria-pressed": tone === row.tone,
                  onClick: () => update({ tone })
                },
                (zh ? ["朱砂", "海蓝", "松绿", "琥珀"] : ["Red", "Blue", "Green", "Amber"])[i]
              )
            )
          ),
          h(
            "div",
            { className: "dshg-row-hint", "data-invalid": invalid },
            t(
              "最多 6 句，每句 12 字。文字印章至少填一句。",
              "Up to 6 lines of 12 characters. Stamps need a line."
            )
          ),
          h(
            "button",
            {
              ref: preview,
              type: "button",
              className: "dshg-live-preview",
              disabled: !canPlay2,
              onClick: (e) => play(e, item),
              "aria-label": t("试播当前效果", "Play current effect")
            },
            h("strong", null, item.trigger || t("请输入触发词", "Enter a trigger")),
            h("span", null, quiet ? t("暂停", "Paused") : t("▷ 试播", "▷ Play"))
          )
        )
      );
    };
  }

  // src/preferences.css
  var preferences_default = ".dshg-panel {\n  --g-line: var(--dsw-alias-border-l1, #8b98ab38);\n  --g-soft: color-mix(in srgb, currentColor 4%, transparent);\n  --g-blue: #3265c8;\n  --g-secondary: var(--dsw-alias-label-secondary, #627188);\n  border-radius: 18px;\n  padding: 18px 20px 14px;\n}\nbody[data-ds-dark-theme] .dshg-panel {\n  --g-blue: #94baff;\n}\n.dshg-panel .dshg-head {\n  align-items: center;\n  margin-bottom: 14px;\n}\n.dshg-panel .dshg-title {\n  font-size: 17px;\n  letter-spacing: 0.01em;\n}\n.dshg-panel .dshg-tabs {\n  border: 0;\n  background: var(--g-soft);\n  padding: 4px;\n  margin-bottom: 14px;\n}\n.dshg-panel .dshg-tab {\n  font-size: 13px;\n  min-height: 32px;\n  letter-spacing: 0.01em;\n}\n.dshg-panel .dshg-tab[aria-selected='true'] {\n  color: var(--g-blue);\n  box-shadow: 0 1px 4px #1a33521f;\n}\n.dshg-panel .dshg-switch[aria-checked='false'] {\n  background: #929bad66;\n  border-color: transparent;\n}\n.dshg-panel .dshg-body {\n  padding: 0 2px 2px;\n}\n.dshg-panel .dshg-footer {\n  margin-top: 10px;\n}\n.dshg-link,\n.dshg-back {\n  font: inherit;\n  border: 0;\n  padding: 0;\n  background: none;\n  cursor: pointer;\n  text-align: start;\n  color: inherit;\n}\n.dshg-home .dshg-row,\n.dshg-home .dshg-link {\n  width: 100%;\n  display: flex;\n  align-items: center;\n  box-sizing: border-box;\n  padding: 14px 13px;\n  min-height: 68px;\n  gap: 13px;\n}\n.dshg-home .dshg-row-copy {\n  flex: 1;\n}\n.dshg-home .dshg-row-title,\n.dshg-home .dshg-row-hint {\n  display: block;\n}\n.dshg-home .dshg-row-title {\n  font-size: 14px;\n  line-height: 21px;\n}\n.dshg-home .dshg-row-hint {\n  margin-top: 2px;\n  overflow-wrap: anywhere;\n}\n.dshg-home svg {\n  flex: none;\n  color: var(--g-blue);\n}\n.dshg-home .dshg-link [data-symbol='next'] {\n  color: var(--g-secondary);\n  width: 16px;\n}\n.dshg-quiet {\n  background: #5489ff14;\n  border-radius: 12px;\n  margin-bottom: 6px;\n}\n.dshg-quiet[data-active='true'] {\n  background: #537cff26;\n}\n.dshg-quiet + .dshg-row {\n  border: 0;\n}\n.dshg-home > .dshg-link {\n  border-top: 1px solid var(--g-line);\n}\n.dshg-home .dshg-link:hover,\n.dshg-back:hover,\n.dshg-details summary:hover {\n  background: var(--g-soft);\n}\n.dshg-shortcuts {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 10px;\n  margin: 10px 0 0;\n}\n.dshg-shortcuts .dshg-link {\n  border: 1px solid var(--g-line);\n  border-radius: 12px;\n  gap: 9px;\n  padding: 13px 12px;\n}\n.dshg-shortcuts .dshg-row-hint {\n  overflow: hidden;\n  white-space: nowrap;\n  text-overflow: ellipsis;\n}\n.dshg-shortcuts [data-symbol='mine'] {\n  color: #268f82;\n}\n.dshg-shortcuts [data-symbol='album'] {\n  color: #9871db;\n}\n.dshg-subhead {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  margin-bottom: 10px;\n}\n.dshg-back {\n  display: grid;\n  place-items: center;\n  width: 30px;\n  height: 30px;\n  border-radius: 8px;\n}\n.dshg-subhead h3 {\n  font-size: 15px;\n  font-weight: 600;\n  margin: 0;\n}\n.dshg-link:focus-visible,\n.dshg-back:focus-visible,\n.dshg-details summary:focus-visible {\n  outline: 2px solid var(--g-blue);\n  outline-offset: -2px;\n}\n.dshg-panel .dshg-group .dshg-segment {\n  margin-top: 8px;\n}\n.dshg-tracking {\n  margin-bottom: 14px;\n}\n.dshg-details {\n  border-top: 1px solid var(--g-line);\n  margin-top: 6px;\n}\n.dshg-details summary {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  font-size: 13px;\n  font-weight: 600;\n  line-height: 19px;\n  padding: 12px 3px;\n  list-style: none;\n  cursor: pointer;\n}\n.dshg-details summary::-webkit-details-marker {\n  display: none;\n}\n.dshg-details summary .dshg-row-hint {\n  margin-inline-start: auto;\n  font-weight: 400;\n  text-align: end;\n}\n.dshg-details summary::after {\n  content: '';\n  display: block;\n  color: var(--g-secondary);\n  border-right: 1.6px solid;\n  border-bottom: 1.6px solid;\n  margin-inline-end: 5px;\n  width: 6px;\n  height: 6px;\n  transform: rotate(45deg) translateY(-2px);\n  flex: none;\n}\n.dshg-details summary:not(:has(.dshg-row-hint))::after {\n  margin-inline-start: auto;\n}\n.dshg-details[open] summary::after {\n  transform: rotate(225deg) translateY(-2px);\n}\n.dshw-options > .dshw-demo {\n  border-top: none;\n  border-bottom: 1px solid var(--g-line);\n  margin: 0;\n}\n.dshw-options > .dshw-demo + .dshg-row {\n  border-top: 0;\n}\n.dshw-options > .dshw-look {\n  margin: 0;\n}\n.dshw-options .dshw-custom {\n  margin-top: 0;\n}\n.dshw-options .dshw-poses {\n  margin-top: 0;\n}\n.dshg-pack .dshg-details summary {\n  padding-bottom: 5px;\n}\n@media (max-width: 440px) {\n  .dshg-panel {\n    padding: 12px;\n  }\n  .dshg-panel .dshg-tab {\n    font-size: 12px;\n  }\n  .dshg-home .dshg-row,\n  .dshg-home .dshg-link {\n    padding: 12px 9px;\n    gap: 9px;\n  }\n  .dshg-shortcuts .dshg-link {\n    gap: 5px;\n  }\n  .dshg-shortcuts .dshg-link [data-symbol='next'] {\n    display: none;\n  }\n  .dshg-home .dshg-row-hint {\n    font-size: 11.5px;\n  }\n  .dshg-shortcuts .dshg-row-title {\n    font-size: 13px;\n  }\n}\n@media (max-width: 355px) {\n  .dshg-shortcuts .dshg-link svg {\n    display: none;\n  }\n}\n\n.dshg-panel[data-page='ticket'] {\n  height: min(710px, calc(100dvh - 24px));\n}\n.dshg-panel[data-page='effects'] .dshg-row {\n  padding-block: 7px;\n}\n.dshg-panel .dshw-ticket {\n  padding-bottom: 0;\n}\n.dshg-panel .dshw-paper {\n  padding-block: 8px;\n  margin-bottom: 0;\n}\n.dshg-panel .dshw-ticket-actions {\n  margin-block: 6px;\n}\n.dshg-panel .dshw-ticket .dshg-details {\n  margin-top: 2px;\n}\n\n.dshg-journal {\n  margin-bottom: 18px;\n}\n.dshg-journal p {\n  margin: 8px 0;\n  line-height: 1.5;\n}\n.dshg-night {\n  position: relative;\n  background: linear-gradient(110deg, #142e64, #206992);\n  color: #fff;\n  overflow: hidden;\n  border-radius: 12px;\n  padding: 12px 14px;\n  display: grid;\n  gap: 4px;\n}\n.dshg-night svg {\n  position: absolute;\n  bottom: 0;\n  right: 0;\n  width: 46%;\n  max-height: 100%;\n}\n.dshg-night strong {\n  font-size: 16px;\n  letter-spacing: 0.04em;\n}\n.dshg-night span {\n  font-size: 12px;\n  color: #cbeafa;\n}\n.dshg-journal .dshg-egg {\n  position: relative;\n  min-width: 0;\n  align-items: flex-start;\n  gap: 6px;\n}\n.dshg-journal .dshg-egg:disabled {\n  opacity: 1;\n  cursor: default;\n}\n.dshg-journal .dshg-egg .dshg-card-head {\n  width: 100%;\n  flex-wrap: wrap;\n}\n.dshg-journal .dshg-egg-hint {\n  min-height: 2.6em;\n  font-size: 11px;\n  line-height: 1.4;\n}\n.dshg-journal-count {\n  position: absolute;\n  right: 9px;\n  top: 38px;\n  color: var(--g-blue);\n  font:\n    600 11px ui-monospace,\n    monospace;\n}\n.dshg-award {\n  pointer-events: none;\n  position: fixed;\n  left: 50%;\n  top: 10%;\n  transform: translateX(-50%);\n  z-index: 10500;\n  box-shadow: 0 6px 26px #12335633;\n  color: #fff5c9;\n  background: linear-gradient(110deg, #142e64, #206992);\n  font-size: 13px;\n  font-weight: 600;\n  line-height: 1.5;\n  padding: 10px 20px;\n  border-radius: 24px;\n  max-width: 83vw;\n}\n@media (max-width: 365px) {\n  .dshg-journal .dshg-eggs {\n    grid-template-columns: 1fr;\n  }\n}\n\n.dshg-panel[data-page='partner']:has(.dshw-demo[open]) {\n  height: min(660px, calc(100dvh - 24px));\n}\n.dshg-panel[data-page='album'],\n.dshg-panel[data-page='packs']:has(.dshg-design) {\n  height: min(784px, calc(100dvh - 24px));\n}\n.dshg-panel .dshg-journal .dshg-egg[data-equipped='true'] {\n  border: 1px solid var(--g-blue);\n  box-shadow: 0 0 0 1px var(--g-blue);\n  background: color-mix(in srgb, var(--g-blue) 4%, transparent);\n}\n.dshg-panel .dshg-journal .dshg-egg:disabled {\n  color: var(--g-secondary);\n}\n";

  // src/workshop.css
  var workshop_default = ".dshg-packs p.dshg-row-hint {\n  margin: 9px 0 0;\n}\n.dshg-packs .dshg-actions {\n  align-items: center;\n}\n.dshg-packs .dshg-input {\n  margin-top: 10px;\n}\n.dshg-packs textarea.dshg-input {\n  font:\n    12px/1.5 ui-monospace,\n    Consolas,\n    monospace;\n  resize: vertical;\n  min-height: 96px;\n  max-height: 35vh;\n}\n.dshg-packs .dshg-rarity {\n  flex: none;\n}\n.dshg-packs .dshg-pack-effect {\n  width: 100%;\n  padding: 6px 4px;\n  margin: 2px 0;\n  border-radius: 6px;\n  background: transparent;\n  border: 0;\n  text-align: start;\n  cursor: pointer;\n  align-items: center;\n  line-height: 18px;\n  color: inherit;\n  overflow-wrap: anywhere;\n}\n.dshg-packs .dshg-pack-effect:not(:disabled):hover {\n  background: rgba(76, 128, 229, 0.1);\n}\n.dshg-packs .dshg-pack-effect:disabled {\n  cursor: default;\n}\n.dshg-packs .dshg-save:disabled {\n  opacity: 0.6;\n  cursor: default;\n}\n.dshg-packs .dshg-pack-effect strong {\n  font-size: 13px;\n  flex-basis: 28%;\n}\n.dshg-packs .dshg-play {\n  margin-inline-start: auto;\n  font-size: 16px;\n}\n.dshg-packs .dshg-submit {\n  border-inline-start: 3px solid #537adc;\n  padding-inline-start: 12px;\n  margin: 14px 0 6px;\n}\n.dshg-packs .dshg-actions a,\n.dshg-packs .dshg-play {\n  color: var(--dsw-alias-brand-primary, #2861d4);\n}\n.dshg-packs .dshg-actions a {\n  display: inline-block;\n  font-size: 13px;\n  margin: 0;\n  text-decoration: underline;\n}\n.dshg-packs button:focus-visible,\n.dshg-packs a:focus-visible {\n  outline: 2px solid #537adc;\n  outline-offset: 1px;\n}\n.dshg-packs .dshg-pack-effect .dshg-egg-badge {\n  white-space: normal;\n  margin: 0;\n}\n\n.dshg-design-top,\n.dshg-design-tabs,\n.dshg-colors,\n.dshg-live-preview {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n}\n.dshg-design {\n  display: grid;\n  gap: 10px;\n  margin-top: 8px;\n}\n.dshg-design-top {\n  justify-content: space-between;\n  margin-top: 9px;\n}\n.dshg-design-top .dshg-reset,\n.dshg-design-tabs .dshg-reset,\n.dshg-packs .dshg-design-top p {\n  margin: 0;\n}\n.dshg-design-top p {\n  flex: 1;\n}\n.dshg-design .dshg-details {\n  margin: 0;\n}\n.dshg-design .dshg-details summary {\n  padding: 7px 0;\n  overflow-wrap: anywhere;\n}\n.dshg-design-card {\n  background: var(--g-soft);\n  border: 1px solid var(--g-line);\n  border-radius: 14px;\n  padding: 12px;\n  display: grid;\n  gap: 9px;\n  min-width: 0;\n}\n.dshg-design label {\n  display: block;\n  font-size: 12px;\n  color: var(--g-secondary);\n  font-weight: 500;\n  min-width: 0;\n}\n.dshg-design .dshg-input {\n  margin: 4px 0 0;\n  background: var(--dsw-alias-bg-layer-1, #fff);\n  min-width: 0;\n  font-size: 13px;\n  line-height: 1.4;\n  padding: 7px 9px;\n  height: auto;\n}\n.dshg-design textarea.dshg-input {\n  min-height: 50px;\n  display: block;\n  font-family: inherit;\n  resize: vertical;\n}\n.dshg-design .dshg-input option {\n  background: var(--dsw-alias-bg-layer-1, #fff);\n  color: var(--dsw-alias-label-primary, #172644);\n}\n.dshg-form-pair {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);\n  gap: 10px;\n}\n.dshg-design-tabs button.dshg-reset {\n  padding: 4px 8px;\n  border-radius: 7px;\n  min-width: 24px;\n}\n.dshg-design-tabs button[aria-pressed='true'] {\n  color: #fff;\n  background: #3265c8;\n}\n.dshg-design-tabs button:not([aria-pressed]) {\n  color: var(--g-blue);\n}\n.dshg-colors {\n  gap: 9px;\n}\n.dshg-colors .dshg-egg-badge {\n  border: 0;\n  cursor: pointer;\n  margin: 0;\n  transform: none;\n}\n.dshg-colors .dshg-egg-badge[aria-pressed='true'] {\n  outline: 2px solid var(--g-blue);\n  outline-offset: 2px;\n}\n.dshg-live-preview {\n  justify-content: space-between;\n  border: 1px dashed color-mix(in srgb, var(--g-blue) 44%, transparent);\n  border-radius: 9px;\n  cursor: pointer;\n  background: color-mix(in srgb, var(--g-blue) 6%, transparent);\n  width: 100%;\n  padding: 12px;\n  color: var(--g-blue);\n  font-size: 13px;\n}\n.dshg-live-preview strong {\n  max-width: 73%;\n  overflow-wrap: anywhere;\n}\n.dshg-design [data-invalid='true'] {\n  color: #c34d38;\n}\n.dshg-publish {\n  margin-top: 12px;\n}\n.dshg-publish .dshg-actions {\n  padding-bottom: 12px;\n}\n";

  // src/companion.css
  var companion_default = ".dshg-panel {\n  background: var(--dsw-alias-bg-layer-1, #fff);\n  width: min(478px, calc(100vw - 24px));\n  height: min(568px, calc(100dvh - 24px));\n}\n.dshg-panel .dshg-save,\n.dshg-seg-btn[aria-pressed='true'],\n.dshg-switch[aria-checked='true'] {\n  background: #2861d4;\n  border-color: #2861d4;\n  color: white;\n}\n.dshg-panel .dshg-switch::after {\n  background: white;\n}\n.dshg-panel .dshg-tabs,\n.dshg-panel .dshg-segment {\n  background: var(--dsw-alias-bg-layer-2, #eff2f6);\n}\n.dshg-panel .dshg-tab[aria-selected='true'] {\n  background: var(--dsw-alias-bg-layer-1, #fff);\n}\n.dshg-tab {\n  padding: 1px;\n  white-space: nowrap;\n}\n.dshg-panel .dshg-body {\n  scrollbar-width: thin;\n}\n.dshw-ticket .dshw-scopes {\n  grid-template-columns: repeat(4, 1fr);\n}\n.dshw-ticket-actions {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n  margin: 10px 0;\n  font-size: 12px;\n}\n.dshw-ticket-actions .dshg-reset {\n  margin: 0;\n  min-height: 32px;\n}\n.dshw-ticket-actions label {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n}\n.dshw-paper {\n  padding: 14px 10px 18px;\n  background: repeating-linear-gradient(135deg, transparent 0 7px, #6683b110 7px 8px), #6486a51a;\n  border-radius: 14px;\n  margin: 0 0 9px;\n}\n.dshw-paper canvas {\n  display: block;\n  width: min(100%, 270px);\n  height: auto;\n  margin: auto;\n  filter: drop-shadow(0 4px 6px #00143125);\n}\n.dshw-ticket {\n  padding-bottom: 10px;\n}\n.dshw-ticket .dshg-row {\n  padding-top: 0;\n}\n\n.dshw-crew {\n  display: inline-flex;\n  align-items: flex-end;\n  gap: 1px;\n  pointer-events: none;\n  position: relative;\n}\n.dshw-crew:not(:empty)::after {\n  content: '';\n  display: block;\n  width: 18px;\n  height: 10px;\n  margin: 0 3px 18px;\n  background: radial-gradient(circle, #7494c9 1.5px, transparent 2px) 0 center/6px 7px repeat-x;\n  animation: dshw-travel 1s linear infinite;\n}\n.dshw-helper {\n  width: 40px;\n  position: relative;\n  display: inline-block;\n  animation: dshw-launch 0.52s cubic-bezier(0.19, 0.85, 0.35, 1.25) both;\n}\n.dshw-helper svg {\n  display: block;\n  width: 100%;\n  overflow: visible;\n}\n.dshw-helper[data-result='done'] {\n  animation: dshw-return 1.3s ease-in-out both;\n}\n.dshw-helper[data-result='fail'] {\n  animation: dshw-oops 0.42s ease-in-out 2;\n}\n.dshw-helper[data-result='cancel'] {\n  opacity: 0.65;\n  filter: grayscale(1);\n  animation: none;\n}\n.dshw-swim {\n  animation: dshw-swim 1.9s ease-in-out infinite;\n  animation-delay: calc(var(--i) * -0.5s);\n}\n.dshw-helper[data-result='start'] .dshw-note {\n  animation: dshw-work 0.42s ease-in-out alternate infinite;\n}\n.dshw-more {\n  padding: 2px 5px;\n  border-radius: 6px;\n  background: #e0edff;\n  color: #194e86;\n  font:\n    600 11px 'Segoe UI',\n    sans-serif;\n  align-self: center;\n}\n@keyframes dshw-work {\n  to {\n    transform: translateY(-3px) rotate(3deg);\n  }\n}\n@keyframes dshw-travel {\n  to {\n    background-position: 12px center;\n  }\n}\n@keyframes dshw-launch {\n  from {\n    opacity: 0;\n    transform: translate(22px, -14px) scale(0.35);\n  }\n  to {\n    opacity: 1;\n    transform: none;\n  }\n}\n@keyframes dshw-return {\n  0% {\n    transform: translate(0, 0);\n  }\n  35% {\n    transform: translate(3px, -16px);\n  }\n  70% {\n    transform: translate(7px, -2px);\n  }\n  100% {\n    transform: translate(3px, 0);\n  }\n}\n@keyframes dshw-oops {\n  25% {\n    transform: rotate(10deg);\n  }\n  75% {\n    transform: rotate(-10deg);\n  }\n}\n@keyframes dshw-swim {\n  0%,\n  100% {\n    transform: translateY(0);\n  }\n  50% {\n    transform: translateY(-4px);\n  }\n}\n\n.dshw-dock {\n  position: fixed;\n  z-index: 80;\n  pointer-events: none;\n  isolation: isolate;\n}\n.dshw-actor {\n  display: block;\n  width: 100%;\n  height: 100%;\n  background: none;\n  border: 0;\n  padding: 0;\n  touch-action: none;\n  user-select: none;\n  cursor: grab;\n  pointer-events: auto;\n  border-radius: 40%;\n}\n.dshw-actor:active {\n  cursor: grabbing;\n}\n.dshw-actor:focus-visible {\n  outline: 2px solid #578af8;\n}\n.dshw-figure {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  position: relative;\n  width: 100%;\n  height: 100%;\n  pointer-events: none;\n}\n.dshw-fleet,\n.dshw-offer,\n.dshw-state {\n  position: absolute;\n  right: 100%;\n  bottom: 10%;\n  display: flex;\n  align-items: center;\n  flex-direction: column;\n  gap: 3px;\n  pointer-events: none;\n  white-space: nowrap;\n}\n.dshw-dock[data-side='right'] :is(.dshw-fleet, .dshw-state, .dshw-offer) {\n  left: 100%;\n  right: auto;\n}\n.dshw-count,\n.dshw-offer,\n.dshw-state {\n  font:\n    600 11px/1.4 'Segoe UI',\n    'Microsoft YaHei',\n    sans-serif;\n  padding: 4px 9px;\n  border-radius: 10px;\n  background: var(--dsw-alias-bg-layer-1, #fff);\n  color: var(--dsw-alias-label-primary, #1b416f);\n  box-shadow: 0 2px 8px #09294912;\n  border: 1px solid #7796c433;\n}\n.dshw-offer,\n.dshw-state {\n  bottom: 34%;\n}\n.dshw-offer {\n  background: #225cd8;\n  color: white;\n  cursor: pointer;\n  pointer-events: auto;\n}\n.dshw-stage {\n  position: relative;\n  border-radius: 14px;\n  display: flex;\n  align-items: center;\n  justify-content: flex-end;\n  flex-direction: column;\n  gap: 5px;\n  padding: 14px;\n  height: 196px;\n  box-sizing: border-box;\n  background:\n    radial-gradient(ellipse at 50% 100%, #78ceff44, transparent 80%),\n    linear-gradient(155deg, #8ddcff15, #658eff23), var(--dsw-alias-bg-layer-1, #fff);\n  border: 1px solid #85acdc33;\n  overflow: hidden;\n}\n.dshw-stage::before {\n  content: '';\n  position: absolute;\n  inset: auto -5% -40px;\n  height: 70px;\n  border-radius: 50%;\n  background: var(--dsw-alias-bg-layer-1, #fff);\n  opacity: 0.6;\n  transform: rotate(-3deg);\n}\n.dshw-mode {\n  position: absolute;\n  left: 12px;\n  top: 10px;\n  font-size: 11px;\n  font-weight: 600;\n  color: var(--dsw-alias-label-secondary, #49749d);\n}\n.dshw-cast {\n  display: flex;\n  height: 146px;\n  align-items: end;\n  justify-content: center;\n  z-index: 1;\n}\n.dshw-cast .dshw-figure {\n  width: 146px;\n  height: 146px;\n}\n.dshw-cast .dshw-crew {\n  margin-bottom: 14px;\n}\n.dshw-cast .dshw-helper {\n  width: 49px;\n}\n.dshw-caption {\n  position: relative;\n  font-weight: 650;\n  font-size: 13px;\n  line-height: 19px;\n  color: var(--dsw-alias-label-primary, #184673);\n}\n.dshw-actions .dshw-sizes {\n  width: 152px;\n  grid-template-columns: repeat(3, 1fr);\n  margin: 0;\n}\n.dshw-poses,\n.dshw-actions {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n  margin: 10px 0;\n}\n.dshw-actions {\n  gap: 9px;\n}\n.dshw-actions .dshg-reset,\n.dshw-poses .dshg-reset {\n  margin: 0;\n}\n.dshw-poses .dshg-reset[aria-pressed='true'] {\n  color: #1754c2;\n  background: #dceaff;\n}\n.dshw-skin {\n  width: 20px;\n  height: 20px;\n  border-radius: 50%;\n  border: 2px solid var(--dsw-alias-bg-overlay, #fff);\n  cursor: pointer;\n}\n.dshw-skin[aria-pressed='true'] {\n  outline: 2px solid var(--dsw-alias-label-primary, #174268);\n}\n@media (max-width: 480px) {\n  .dshw-cast .dshw-helper {\n    width: 35px;\n  }\n  .dshw-fleet .dshw-helper {\n    width: 30px;\n  }\n  .dshw-crew:not(:empty)::after {\n    width: 10px;\n  }\n}\n@media (prefers-reduced-motion: reduce) {\n  .dshw-dock *,\n  .dshw-stage *,\n  .dshw-crew::after {\n    animation: none !important;\n    transition: none !important;\n  }\n}\n\n.dshw-figure::before {\n  content: '';\n  position: absolute;\n  inset: 68% 4% -3%;\n  border-radius: 50%;\n  background: radial-gradient(ellipse, var(--aura) 0 18%, transparent 70%);\n}\n.dshw-sprite,\n.dshw-accents {\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  height: 100%;\n  pointer-events: none;\n}\n.dshw-sprite {\n  background-size: 300% 200%;\n  background-repeat: no-repeat;\n  filter: drop-shadow(0 1px 1px #fff) drop-shadow(0 2px 1px #1f32622e);\n}\n.dshw-pop {\n  animation: dshw-pop 1s ease-in-out infinite;\n}\n.dshw-spin {\n  animation: dshw-spin 3s linear infinite;\n}\n@keyframes dshw-pop {\n  0%,\n  100% {\n    transform: translateY(1px);\n  }\n  50% {\n    transform: translateY(-2px);\n  }\n}\n@keyframes dshw-spin {\n  100% {\n    transform: rotate(360deg);\n  }\n}\n.dshw-dock :is(.dshw-fleet, .dshw-offer, .dshw-state) {\n  max-width: var(--available);\n  box-sizing: border-box;\n}\n.dshw-count {\n  max-width: 100%;\n  white-space: normal;\n  text-align: center;\n  box-sizing: border-box;\n}\n.dshw-dock[data-side='right'] .dshw-crew {\n  flex-direction: row-reverse;\n  --sign: -1;\n}\n.dshw-crew {\n  --sign: 1;\n}\n.dshw-helper[data-result='done'] .dshw-note {\n  animation: dshw-deliver 1.5s ease-out both;\n}\n@keyframes dshw-deliver {\n  0%,\n  22% {\n    transform: translate(0, 0);\n  }\n  50% {\n    transform: translate(calc(var(--sign) * var(--distance) * 30px), -38px);\n  }\n  85%,\n  100% {\n    transform: translate(calc(var(--sign) * (var(--distance) * 67px + 17px)), -15px);\n    opacity: 0;\n  }\n}\n.dshw-fleet[data-small='true'] .dshw-helper {\n  width: 26px;\n}\n.dshw-fleet[data-small='true'] .dshw-crew::after {\n  display: none;\n}\n@media (max-width: 360px) {\n  .dshw-cast .dshw-figure {\n    width: 113px;\n    height: 113px;\n  }\n  .dshw-cast .dshw-helper {\n    width: 29px;\n  }\n  .dshw-stage {\n    height: 175px;\n  }\n}\n@media (prefers-reduced-motion: reduce) {\n  .dshw-pop,\n  .dshw-spin,\n  .dshw-helper .dshw-note {\n    animation: none !important;\n  }\n}\n\n.dshw-whale {\n  width: 100%;\n  height: 100%;\n  overflow: visible;\n  filter: drop-shadow(0 1px 1px #fff9) drop-shadow(0 2px 1px #13377921);\n}\n.dshw-float {\n  animation: dshw-bob 3.6s ease-in-out infinite;\n}\n.dshw-tail {\n  transform-origin: 79px 57px;\n  animation: dshw-swish 2.2s ease-in-out infinite;\n}\n.dshw-fin {\n  transform-origin: 54px 63px;\n  animation: dshw-swish 3.4s ease-in-out infinite reverse;\n}\n.dshw-spout {\n  animation: dshw-bob 1.8s ease-in-out infinite reverse;\n}\n.dshw-blink {\n  animation: dshw-blink 5.5s linear infinite;\n}\n.dshw-hello {\n  transform-origin: 15px 64px;\n  animation: dshw-wave 0.65s ease-in-out infinite alternate;\n}\n.dshw-tap-left,\n.dshw-tap-right {\n  animation: dshw-tap 0.32s ease-in-out infinite alternate;\n}\n.dshw-tap-right {\n  animation-delay: -0.32s;\n}\n[data-mood='sleep'] .dshw-tail {\n  animation-duration: 6s;\n}\n[data-mood='done'] .dshw-float {\n  animation: dshw-hop 0.85s ease-out 2;\n}\n@keyframes dshw-swish {\n  0%,\n  100% {\n    transform: rotate(-4deg);\n  }\n  50% {\n    transform: rotate(9deg);\n  }\n}\n@keyframes dshw-wave {\n  from {\n    transform: rotate(0deg);\n  }\n  to {\n    transform: rotate(-19deg);\n  }\n}\n@keyframes dshw-bob {\n  0%,\n  100% {\n    transform: translateY(1px);\n  }\n  50% {\n    transform: translateY(-2px);\n  }\n}\n@keyframes dshw-hop {\n  0%,\n  100% {\n    transform: translateY(1px);\n  }\n  40% {\n    transform: translateY(-5px);\n  }\n}\n@keyframes dshw-tap {\n  from {\n    transform: translateY(1.5px);\n  }\n  to {\n    transform: translateY(-3px);\n  }\n}\n@keyframes dshw-blink {\n  0%,\n  59%,\n  63%,\n  100% {\n    transform: scaleY(1);\n  }\n  61% {\n    transform: scaleY(0.09);\n  }\n}\n\n.dshw-custom {\n  margin: 12px 0;\n  padding: 12px 13px;\n  border: 1px solid var(--dsw-alias-border-l1, #b8c8e3);\n  border-radius: 12px;\n}\n.dshw-custom .dshw-skin-line {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n  margin: 0 0 8px;\n  font-size: 13px;\n}\n.dshw-custom .dshw-layout {\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  flex: 1;\n  min-width: 138px;\n  margin: 0;\n}\n.dshw-custom .dshg-reset {\n  margin: 0;\n}\n.dshw-custom strong {\n  font-size: 13px;\n}\n.dshw-custom .dshw-kind {\n  flex: 1;\n  font-size: 12px;\n  color: var(--dsw-alias-label-secondary, #50647d);\n}\n.dshw-custom [role='alert'] {\n  color: #ca534e;\n  font-size: 12px;\n  margin: 4px 0;\n}\n.dshw-custom input[hidden] {\n  display: none !important;\n}\n\n.dshw-dock[data-carried='true'] .dshw-figure {\n  transform: translateY(-4%) rotate(-7deg) scale(1.06);\n  filter: drop-shadow(1px 6px 5px #1656b538);\n}\n.dshw-actor .dshw-figure {\n  transition: transform 0.17s ease-out;\n}\n.dshw-actor {\n  -webkit-app-region: no-drag;\n  -webkit-user-drag: none;\n}\n.dshw-prop {\n  animation: dshw-bob-prop 1.7s ease-in-out infinite;\n}\n.dshw-prop[data-prop='lens'] {\n  animation: dshw-scan 1.75s ease-in-out infinite;\n}\n.dshw-prop[data-prop='repair'] {\n  animation: dshw-fix 1.3s ease-in-out infinite;\n  transform-origin: -10px 12px;\n}\n.dshw-prop[data-prop='report'] {\n  animation: dshw-return 0.65s cubic-bezier(0.25, 0.85, 0.42, 1.3) both;\n}\n.dshw-specs {\n  animation: dshw-glasses 0.36s ease-out both;\n}\n.dshw-demo .dshw-poses {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 5px;\n}\n.dshw-demo .dshw-poses button {\n  white-space: normal;\n  padding: 5px 2px;\n  line-height: 1.3;\n}\n.dshw-demo .dshw-poses button:last-child {\n  grid-column: span 3;\n}\n@keyframes dshw-glasses {\n  from {\n    transform: translateY(-9px) rotate(-5deg);\n    opacity: 0;\n  }\n  70% {\n    transform: translateY(1px);\n  }\n  to {\n    transform: none;\n    opacity: 1;\n  }\n}\n@keyframes dshw-bob-prop {\n  50% {\n    transform: translateY(3px) rotate(5deg);\n  }\n}\n@keyframes dshw-scan {\n  0%,\n  100% {\n    transform: translate(-6px, 1px) rotate(5deg);\n  }\n  50% {\n    transform: translate(1px, -6px) rotate(-7deg);\n  }\n}\n@keyframes dshw-fix {\n  35%,\n  72% {\n    transform: rotate(-27deg);\n  }\n  47%,\n  87% {\n    transform: rotate(6deg);\n  }\n}\n@keyframes dshw-return {\n  from {\n    transform: translate(-22px, -17px) rotate(-20deg);\n    opacity: 0;\n  }\n  to {\n    transform: translate(0, 0) rotate(-8deg);\n    opacity: 1;\n  }\n}\n";

  // src/desk.css
  var desk_default = ".dshx-art { position:absolute; overflow:visible; filter:drop-shadow(0 2px 2px rgba(30,45,80,.17)); animation:dshx-pop var(--dshc-duration) ease-out both; }\n.dshx-light { animation:dshx-off 1s steps(1) both; }\n.dshx-steam { animation:dshx-rise .68s ease-out 2 both; }\n.dshx-wrench { transform-origin:20% 80%; animation-name:dshx-tap; }\n.dshx-firework { animation-name:dshx-boom; }\n.dshx-fish { animation-name:dshx-swim; }\n.dshx-bug { animation-name:dshx-peek; }\n.dshx-buoy { animation-name:dshx-bounce; }\n.dshx-stop { transform-origin:bottom; animation-name:dshx-wave; }\n@keyframes dshx-pop { 0%,100% { opacity:0; transform:translateY(8px) scale(.6) } 22%,80% { opacity:1; transform:none } }\n@keyframes dshx-peek { 0%,100% { clip-path:inset(0 0 100%); transform:translateY(70%) } 28%,76% { clip-path:inset(0); transform:none } 51% { transform:rotate(-9deg) } }\n@keyframes dshx-off { 0% { opacity:.85 } 40% { opacity:0 } 48% { opacity:.7 } 55%,100% { opacity:0 } }\n@keyframes dshx-rise { 0% { opacity:0; transform:translateY(5px) } 35% { opacity:1 } 100% { opacity:0; transform:translateY(-5px) } }\n@keyframes dshx-tap { 0%,100% { opacity:0; transform:rotate(-30deg) } 20%,55% { opacity:1; transform:rotate(-24deg) } 34%,69% { transform:rotate(36deg) } 82% { opacity:1; transform:rotate(9deg) } }\n@keyframes dshx-boom { 0% { transform:translateY(40%) scale(.08) } 24% { transform:scale(.18) } 55% { opacity:1; transform:scale(1.1) } 100% { transform:translateY(20%) scale(1.35); opacity:0 } }\n@keyframes dshx-bounce { 0% { transform:translateY(-75%) rotate(-90deg); opacity:0 } 34%,67% { transform:none; opacity:1 } 50% { transform:translateY(-22%) rotate(20deg) } 100% { transform:scale(.7); opacity:0 } }\n@keyframes dshx-wave { 0%,100% { opacity:0; transform:scale(.65) } 23%,63% { opacity:1; transform:rotate(-10deg) } 43%,81% { opacity:1; transform:rotate(10deg) } }\n@keyframes dshx-swim { 0% { opacity:0; transform:translateX(-100%) } 26% { opacity:1; transform:translate(-50%,-12%) rotate(-8deg) } 52% { transform:translate(4%,6%) rotate(6deg) } 78% { opacity:1; transform:translate(60%,-10%) rotate(-6deg) } 100% { opacity:0; transform:translateX(110%) } }\n@media (prefers-reduced-motion:reduce) { .dshx-art, .dshx-art * { animation:none !important; } }\n";

  // src/styles.css
  var styles_default = `.dshc-layer {
  --dshc-swarm-0: #2563eb; --dshc-swarm-1: #c2410c; --dshc-swarm-2: #7c3aed; --dshc-swarm-3: #975a16; --dshc-swarm-4: #0f766e; --dshc-swarm-5: #be185d; --dshc-swarm-6: #4338ca;
  --dshc-ember-0: #a8200c; --dshc-ember-1: #c2410c; --dshc-ember-2: #b45309; --dshc-ember-3: #9a3412;
  --dshc-ghost-0: #0e7490; --dshc-ghost-1: #be185d; --dshc-ghost-2: #6d28d9; --dshc-ghost-3: #047857; --dshc-ghost-4: #a16207;
  --dshc-steam: #c2410c;
  --dshc-glow: radial-gradient(ellipse at center, rgba(255,146,46,.32) 0%, rgba(255,104,28,.14) 42%, rgba(255,104,28,0) 72%);
  --dshc-token-glow: radial-gradient(ellipse at center, rgba(255,205,75,.38) 0%, rgba(255,190,45,.15) 43%, rgba(255,190,45,0) 72%);
  --dshc-hallu-glow: radial-gradient(ellipse at center, rgba(139,92,246,.26) 0%, rgba(34,211,238,.12) 45%, rgba(34,211,238,0) 73%);
  --dshc-eureka-glow: radial-gradient(ellipse at center, rgba(255,222,90,.4) 0%, rgba(255,205,50,.14) 44%, rgba(255,205,50,0) 72%);
  --dshc-whale-glow: radial-gradient(ellipse at center, rgba(56,189,248,.26) 0%, rgba(56,189,248,.1) 44%, rgba(56,189,248,0) 72%);
  --dshc-deja-glow: radial-gradient(ellipse at center, rgba(244,114,182,.25) 0%, rgba(244,114,182,.1) 42%, rgba(244,114,182,0) 72%);
  --dshc-deja-ink: #be185d;
  --dshc-smoke: rgba(82, 94, 116, .38);
  position: fixed; inset: 0; z-index: 2147483000; overflow: hidden; pointer-events: none; user-select: none; -webkit-user-select: none;
}
body[data-ds-dark-theme] .dshc-layer {
  --dshc-swarm-0: #8fa8ff; --dshc-swarm-1: #ff8765; --dshc-swarm-2: #c39bff; --dshc-swarm-3: #f0b54b; --dshc-swarm-4: #63d9cf; --dshc-swarm-5: #ff8cb4; --dshc-swarm-6: #a6b4ff;
  --dshc-ember-0: #ffd166; --dshc-ember-1: #ff9f43; --dshc-ember-2: #ffb703; --dshc-ember-3: #ff7a45;
  --dshc-ghost-0: #67e8f9; --dshc-ghost-1: #f9a8d4; --dshc-ghost-2: #c4b5fd; --dshc-ghost-3: #6ee7b7; --dshc-ghost-4: #fde047;
  --dshc-steam: #ffb066;
  --dshc-glow: radial-gradient(ellipse at center, rgba(255,146,46,.42) 0%, rgba(255,104,28,.2) 42%, rgba(255,104,28,0) 72%);
  --dshc-token-glow: radial-gradient(ellipse at center, rgba(255,213,102,.4) 0%, rgba(255,190,45,.18) 43%, rgba(255,190,45,0) 72%);
  --dshc-hallu-glow: radial-gradient(ellipse at center, rgba(167,139,250,.34) 0%, rgba(34,211,238,.16) 45%, rgba(34,211,238,0) 73%);
  --dshc-eureka-glow: radial-gradient(ellipse at center, rgba(255,222,90,.42) 0%, rgba(255,205,50,.16) 44%, rgba(255,205,50,0) 72%);
  --dshc-whale-glow: radial-gradient(ellipse at center, rgba(56,189,248,.34) 0%, rgba(56,189,248,.14) 44%, rgba(56,189,248,0) 72%);
  --dshc-deja-glow: radial-gradient(ellipse at center, rgba(244,114,182,.34) 0%, rgba(244,114,182,.14) 42%, rgba(244,114,182,0) 72%);
  --dshc-deja-ink: #f9a8d4;
  --dshc-smoke: rgba(199, 210, 254, .32);
}
.dshc-burst { position: absolute; inset: 0; pointer-events: none; --dshc-duration: 700ms; }
.dshc-burst * { pointer-events: none; }
.dshc-live { position: fixed; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; pointer-events: none; }

/* swarm it — a flock of cursors */
.dshc-pointer { position: absolute; display: block; width: .96em; height: 1.2em; opacity: 1; transform-origin: 2px 2px; animation: dshc-swarm-fly calc(var(--dshc-duration) - var(--dshc-delay)) cubic-bezier(.22,.68,.3,1) var(--dshc-delay) both; }
.dshc-pointer > svg { display: block; width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 .06em .1em rgba(0,0,0,.22)); }
.dshc-pointer > svg path { stroke: var(--dsw-alias-bg-layer-1); stroke-width: 1.35px; stroke-linejoin: round; paint-order: stroke fill; }
.dshc-click-ring { position: absolute; display: block; width: 1.05em; height: 1.05em; border: 2px solid currentColor; border-radius: 50%; opacity: 0; box-shadow: 0 0 .3em currentColor; animation: dshc-swarm-ring 280ms cubic-bezier(.2,.7,.3,1) both; animation-delay: calc(320ms + var(--dshc-delay)); }
@keyframes dshc-swarm-fly {
  0% { opacity: 0; transform: translate(var(--dshc-dx), var(--dshc-dy)) rotate(var(--dshc-turn)) scale(.55); }
  9% { opacity: 1; }
  44% { transform: translate(calc(var(--dshc-dx) * .12), calc(var(--dshc-dy) * .12)) rotate(calc(var(--dshc-turn) * .15)) scale(.98); }
  52% { transform: translate(0, 0) rotate(0deg) scale(1); }
  57% { transform: translate(0, 0) rotate(0deg) scale(.8); }
  63% { transform: translate(0, 0) rotate(0deg) scale(1); }
  71% { opacity: 1; transform: translate(0, 0) rotate(0deg) scale(1); }
  100% { opacity: 0; transform: translate(calc(var(--dshc-dx) * .6), calc(var(--dshc-dy) * .6)) rotate(calc(var(--dshc-turn) * .6)) scale(.84); }
}
@keyframes dshc-swarm-ring {
  0% { opacity: 0; transform: translate(-50%, -50%) scale(.25); }
  25% { opacity: .8; }
  100% { opacity: 0; transform: translate(-50%, -50%) scale(1.6); }
}

/* zerg it — a squad of little bugs */
.dshc-ling { position: absolute; display: block; width: 1.78em; height: 1.18em; line-height: 0; translate: -50% -50%; }
.dshc-ling-run { display: block; width: 100%; height: 100%; translate: 0 calc(var(--dshc-edge) * .55em); animation: dshc-ling-scuttle calc(var(--dshc-duration) * (1 - var(--dshc-lag))) linear both; animation-delay: calc(var(--dshc-duration) * var(--dshc-lag)); }
.dshc-bug-art { display: block; width: 100%; height: 100%; filter: drop-shadow(0 .06em .12em rgba(20,0,0,.35)); scale: var(--dshc-flip) 1; }
body[data-ds-dark-theme] .dshc-bug-art { filter: brightness(1.45) saturate(1.05) drop-shadow(0 0 .1em rgba(255,180,110,.28)); }
.dshc-bug-art > svg { display: block; width: 100%; height: 100%; overflow: visible; }
.dshc-bug-art .dshc-legs { transform-box: fill-box; transform-origin: 50% 15%; animation: dshc-leg-wiggle 160ms steps(2, end) infinite alternate; }
.dshc-bug-art .dshc-legs-b { animation-delay: -80ms; }
@keyframes dshc-ling-scuttle {
  0% { opacity: 0; translate: 0 calc(var(--dshc-edge) * 1.5em); rotate: calc(var(--dshc-edge) * 42deg); }
  14% { opacity: 1; }
  30% { translate: calc(var(--dshc-run) * .28) calc(var(--dshc-edge) * .85em); rotate: calc(var(--dshc-edge) * 8deg); }
  52% { translate: calc(var(--dshc-run) * .55) calc(var(--dshc-edge) * .95em); rotate: calc(var(--dshc-edge) * -8deg); }
  74% { translate: calc(var(--dshc-run) * .82) calc(var(--dshc-edge) * .9em); rotate: calc(var(--dshc-edge) * -20deg); }
  80% { opacity: 1; }
  100% { opacity: 0; translate: var(--dshc-run) 0; rotate: calc(var(--dshc-edge) * -52deg); }
}
@keyframes dshc-leg-wiggle {
  from { transform: rotate(-4deg) translateY(0); }
  to { transform: rotate(5deg) translateY(-1px); }
}

/* megacook — sear the word and let it steam */
::highlight(dshc-megacook) { color: #b9420f; text-shadow: 0 0 .42em rgba(255,130,60,.28); }
body[data-ds-dark-theme] ::highlight(dshc-megacook) { color: #ffa64d; text-shadow: 0 0 .45em rgba(255,112,30,.42); }
::highlight(dshc-tokens) { color: #8a5a00; text-shadow: 0 0 .42em rgba(190,120,0,.3); }
body[data-ds-dark-theme] ::highlight(dshc-tokens) { color: #ffd166; text-shadow: 0 0 .45em rgba(255,200,80,.42); }
::highlight(dshc-hallucinate) { color: #6d28d9; text-shadow: -.055em 0 0 rgba(0,164,210,.55), .055em 0 0 rgba(224,36,118,.55); }
body[data-ds-dark-theme] ::highlight(dshc-hallucinate) { color: #d8b4fe; text-shadow: -.055em 0 0 rgba(103,232,249,.7), .055em 0 0 rgba(249,168,212,.7); }
::highlight(dshc-window) { color: #075985; text-shadow: 0 0 .42em rgba(50,140,220,.25); }
body[data-ds-dark-theme] ::highlight(dshc-window) { color: #8ed9ff; text-shadow: 0 0 .45em rgba(80,180,255,.4); }
::highlight(dshc-whale) { color: #075985; text-shadow: 0 0 .42em rgba(50,140,220,.24); }
body[data-ds-dark-theme] ::highlight(dshc-whale) { color: #8ed9ff; text-shadow: 0 0 .45em rgba(80,180,255,.4); }
::highlight(dshc-deja) { color: #be185d; text-shadow: 0 0 .45em rgba(244,114,182,.3); }
body[data-ds-dark-theme] ::highlight(dshc-deja) { color: #f9a8d4; text-shadow: 0 0 .45em rgba(244,114,182,.42); }
.dshc-megacook-glow { position: absolute; display: block; border-radius: 42%; background: var(--dshc-glow); filter: blur(.42em); opacity: 0; animation: dshc-megacook-glow var(--dshc-duration) ease-out both; }
@keyframes dshc-megacook-glow {
  0% { opacity: 0; scale: .7; }
  18% { opacity: 1; scale: 1; }
  55% { opacity: .82; }
  100% { opacity: 0; scale: 1.12; }
}
.dshc-steam { position: absolute; display: block; width: 0; height: 0; color: var(--dshc-steam); }
.dshc-steam-wisp { position: absolute; display: block; left: calc((var(--dshc-i) - 1) * .46em); top: 0; width: .85em; height: 1.28em; opacity: 0; animation: dshc-steam calc(var(--dshc-duration) * .78) ease-out both; animation-delay: calc(var(--dshc-i) * var(--dshc-duration) * .085); }
.dshc-steam-wisp > svg { display: block; width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 0 .18em rgba(255,140,45,.45)); }
@keyframes dshc-steam {
  0% { opacity: 0; transform: translate(-50%, .1em) rotate(var(--dshc-tilt)) scale(.55); }
  30% { opacity: .92; }
  100% { opacity: 0; transform: translate(calc(-50% + var(--dshc-drift)), -1.1em) rotate(calc(var(--dshc-tilt) * -1.2)) scale(1.08); }
}
.dshc-spark { position: absolute; display: block; background: currentColor; box-shadow: 0 0 .35em currentColor; opacity: 0; animation: dshc-ember calc(var(--dshc-duration) * .86) cubic-bezier(.18,.7,.4,1) both; animation-delay: var(--dshc-delay); }
@keyframes dshc-ember {
  0% { opacity: 0; transform: translate(-50%, -50%) translate(0, .1em) scale(.4); }
  14% { opacity: 1; }
  70% { opacity: .9; }
  100% { opacity: 0; transform: translate(-50%, -50%) translate(var(--dshc-drift-x), var(--dshc-drift-y)) scale(.3) rotate(var(--dshc-spin)); }
}

/* tokens — a tiny jackpot */
.dshc-tokens-glow { position: absolute; display: block; border-radius: 42%; background: var(--dshc-token-glow); filter: blur(.42em); opacity: 0; animation: dshc-tokens-aura var(--dshc-duration) ease-out both; }
@keyframes dshc-tokens-aura {
  0% { opacity: 0; scale: .7; }
  16% { opacity: 1; scale: 1; }
  60% { opacity: .85; }
  100% { opacity: 0; scale: 1.1; }
}
.dshc-coin-wrap { position: absolute; display: block; translate: -50% -50%; opacity: 0; animation: dshc-token-pop calc(var(--dshc-duration) - var(--dshc-delay)) cubic-bezier(.2,.65,.3,1) var(--dshc-delay) both; }
@keyframes dshc-token-pop {
  0% { opacity: 0; transform: translate(0, .25em) scale(.35) rotate(0deg); }
  12% { opacity: 1; }
  35% { transform: translate(calc(var(--dshc-dx) * .45), calc(var(--dshc-rise) * .7)) scale(1) rotate(calc(var(--dshc-spin) * .35)); }
  67% { opacity: 1; transform: translate(var(--dshc-dx), var(--dshc-rise)) scale(.95) rotate(calc(var(--dshc-spin) * .72)); }
  100% { opacity: 0; transform: translate(calc(var(--dshc-dx) * 1.1), calc(var(--dshc-rise) * .35)) scale(.6) rotate(var(--dshc-spin)); }
}
.dshc-coin { display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; border-radius: 50%; border: 1px solid #9a6500; background: radial-gradient(circle at 35% 30%, #fff6bd 0%, #ffd15c 38%, #e69b18 72%, #b87209 100%); box-shadow: inset 0 0 0 .1em rgba(255,255,255,.38), 0 .1em .22em rgba(92,58,0,.35); color: #633700; font-family: ui-sans-serif, system-ui, "Segoe UI", sans-serif; font-size: .56em; font-weight: 800; line-height: 1; }

/* hallucinate — phantom letters and chromatic flicker */
.dshc-hallucinate-glow { position: absolute; display: block; border-radius: 42%; background: var(--dshc-hallu-glow); filter: blur(.5em); opacity: 0; animation: dshc-hallucinate-aura var(--dshc-duration) ease-out both; }
@keyframes dshc-hallucinate-aura {
  0% { opacity: 0; scale: .8; }
  20% { opacity: 1; scale: 1; }
  70% { opacity: .65; scale: 1.04; }
  100% { opacity: 0; scale: 1.08; }
}
.dshc-ghost { position: absolute; display: block; font-weight: 600; line-height: 1; opacity: 0; text-shadow: 0 0 .35em currentColor; animation: dshc-ghost-float calc(var(--dshc-duration) - var(--dshc-delay)) cubic-bezier(.18,.66,.3,1) var(--dshc-delay) both; }
@keyframes dshc-ghost-float {
  0% { opacity: 0; transform: translate(-50%, -50%) scale(.55) rotate(var(--dshc-tilt)); }
  18% { opacity: .92; }
  65% { opacity: .8; }
  100% { opacity: 0; transform: translate(calc(-50% + var(--dshc-dx)), calc(-50% + var(--dshc-dy))) scale(1.2) rotate(calc(var(--dshc-tilt) * -1.2)); }
}

/* ship it — liftoff */
.dshc-rocket { position: absolute; display: block; width: 2.35em; height: 3.3em; margin: -3.3em 0 0 -1.175em; opacity: 0; transform-origin: 50% 100%; animation: dshc-rocket-launch var(--dshc-duration) cubic-bezier(.22,.7,.25,1) both; }
.dshc-rocket-art { display: block; width: 100%; height: 100%; filter: drop-shadow(0 .12em .22em rgba(0,0,0,.25)); }
.dshc-rocket-art > svg { display: block; width: 100%; height: 100%; overflow: visible; }
.dshc-rocket-flame { transform-box: fill-box; transform-origin: 50% 0; animation: dshc-rocket-burn 110ms steps(2, end) infinite alternate; }
.dshc-puff { position: absolute; display: block; border-radius: 50%; background: var(--dshc-smoke); filter: blur(.07em); opacity: 0; animation: dshc-puff calc(var(--dshc-duration) * .52) ease-out var(--dshc-delay) both; }
@keyframes dshc-rocket-launch {
  0% { opacity: 0; transform: translate(0, .55em) scale(.42) rotate(-5deg); }
  10% { opacity: 1; }
  24% { transform: translate(0, -.2em) scale(.9) rotate(5deg); }
  46% { transform: translate(.35em, -1.9em) scale(.95) rotate(4deg); }
  80% { opacity: 1; transform: translate(.95em, -3.7em) scale(.82) rotate(12deg); }
  100% { opacity: 0; transform: translate(1.5em, -5.4em) scale(.64) rotate(18deg); }
}
@keyframes dshc-rocket-burn {
  from { transform: scaleY(.7) scaleX(.9); }
  to { transform: scaleY(1.15) scaleX(1.06); }
}
@keyframes dshc-puff {
  0% { opacity: 0; transform: translate(-50%, -50%) scale(.45); }
  18% { opacity: .72; }
  100% { opacity: 0; transform: translate(calc(-50% + var(--dshc-dx)), calc(-50% + var(--dshc-dy))) scale(1.65); }
}

/* context window — a literal little window */
.dshc-mini-window { position: absolute; display: flex; flex-direction: column; overflow: hidden; border-radius: .85em; background: var(--dsw-alias-bg-layer-1, #fff); border: 1px solid var(--dsw-alias-border-l2, rgba(128,128,128,.45)); box-shadow: 0 .4em 1.1em rgba(0,0,0,.22), 0 .08em .25em rgba(0,0,0,.12); color: var(--dsw-alias-label-primary, #222); opacity: 0; transform-origin: 50% 110%; animation: dshc-window-pop var(--dshc-duration) cubic-bezier(.2,.8,.3,1) both; }
.dshc-mini-titlebar { display: flex; align-items: center; gap: .42em; padding: .42em .6em; background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,.1)); border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.25)); }
.dshc-mini-dot { display: block; width: .48em; height: .48em; border-radius: 50%; }
.dshc-mini-dot-a { background: #ff6058; }
.dshc-mini-dot-b { background: #febc2e; }
.dshc-mini-dot-c { background: #28c840; }
.dshc-mini-alert { display: flex; align-items: center; justify-content: center; margin-left: auto; width: 1.1em; height: 1.1em; border-radius: 50%; background: #ef4444; color: #fff; font-size: .66em; font-weight: 800; line-height: 1; opacity: 0; transform: scale(.4); animation: dshc-context-alert var(--dshc-duration) ease-out both; }
.dshc-mini-body { display: flex; flex: 1; flex-direction: column; justify-content: center; gap: .48em; padding: .65em .75em .7em; }
.dshc-mini-line { display: block; height: .3em; border-radius: .2em; background: var(--dsw-alias-border-l2, rgba(128,128,128,.35)); opacity: .55; }
.dshc-mini-line-a { width: 72%; }
.dshc-mini-line-b { width: 47%; }
.dshc-mini-progress { position: relative; display: block; height: .55em; margin-top: .08em; overflow: hidden; border-radius: 99px; background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,.16)); }
.dshc-mini-progress-fill { position: absolute; inset: 0; display: block; border-radius: inherit; background: linear-gradient(90deg, #3b82f6 0%, #f59e0b 58%, #ef4444 92%); transform-origin: 0 50%; animation: dshc-context-fill calc(var(--dshc-duration) * .84) cubic-bezier(.2,.8,.3,1) both; }
@keyframes dshc-window-pop {
  0% { opacity: 0; transform: translateY(.7em) scale(.72) rotate(-2deg); }
  14% { opacity: 1; }
  24% { transform: translateY(0) scale(1.02) rotate(.5deg); }
  32% { transform: translateY(0) scale(1) rotate(0deg); }
  74% { opacity: 1; }
  100% { opacity: 0; transform: translateY(-.45em) scale(.95) rotate(0deg); }
}
@keyframes dshc-context-fill {
  0% { transform: scaleX(.08); }
  32% { transform: scaleX(.42); }
  58% { transform: scaleX(.7); }
  82% { transform: scaleX(1); }
  88% { transform: scaleX(1.03); }
  100% { transform: scaleX(1); }
}
@keyframes dshc-context-alert {
  0%, 64% { opacity: 0; transform: scale(.4); }
  76%, 100% { opacity: 1; transform: scale(1); }
}

/* eureka — a bright idea */
.dshc-eureka-glow { position: absolute; display: block; border-radius: 42%; background: var(--dshc-eureka-glow); filter: blur(.45em); opacity: 0; animation: dshc-eureka-aura var(--dshc-duration) ease-out both; }
@keyframes dshc-eureka-aura {
  0% { opacity: 0; scale: .7; }
  18% { opacity: 1; scale: 1; }
  62% { opacity: .8; }
  100% { opacity: 0; scale: 1.12; }
}
.dshc-bulb { position: absolute; display: block; width: 3.25em; height: 4em; margin: -3.7em 0 0 -1.625em; opacity: 0; transform-origin: 50% 100%; animation: dshc-bulb-pop var(--dshc-duration) cubic-bezier(.2,.9,.3,1.2) both; }
.dshc-bulb-art { display: block; width: 100%; height: 100%; filter: drop-shadow(0 .12em .25em rgba(120,80,0,.25)); }
.dshc-bulb-art > svg { display: block; width: 100%; height: 100%; overflow: visible; }
.dshc-bulb-rays { transform-box: fill-box; transform-origin: 50% 42%; animation: dshc-bulb-rays var(--dshc-duration) ease-out both; }
@keyframes dshc-bulb-pop {
  0% { opacity: 0; transform: translateY(.55em) scale(.25) rotate(-8deg); }
  12% { opacity: 1; transform: translateY(.05em) scale(1.08) rotate(3deg); }
  22% { transform: translateY(0) scale(.95) rotate(-1deg); }
  32% { transform: translateY(0) scale(1) rotate(0deg); }
  72% { opacity: 1; transform: translateY(0) scale(1) rotate(0deg); }
  100% { opacity: 0; transform: translateY(-.35em) scale(.8) rotate(0deg); }
}
@keyframes dshc-bulb-rays {
  0% { opacity: 0; transform: scale(.4) rotate(-18deg); }
  18% { opacity: 1; }
  35% { transform: scale(1) rotate(0deg); }
  70% { opacity: 1; transform: scale(1.04) rotate(0deg); }
  100% { opacity: 0; transform: scale(1.2) rotate(8deg); }
}

/* whale — a small visitor from the deep */
.dshc-whale-glow { position: absolute; display: block; border-radius: 42%; background: var(--dshc-whale-glow); filter: blur(.45em); opacity: 0; animation: dshc-whale-aura var(--dshc-duration) ease-out both; }
@keyframes dshc-whale-aura {
  0% { opacity: 0; scale: .82; }
  24% { opacity: 1; scale: 1; }
  65% { opacity: .7; }
  100% { opacity: 0; scale: 1.08; }
}
.dshc-whale { position: absolute; display: block; width: 5.4em; height: 3.26em; opacity: 0; animation: dshc-whale-swim var(--dshc-duration) cubic-bezier(.22,.7,.4,1) both; }
.dshc-whale-art { display: block; width: 100%; height: 100%; filter: drop-shadow(0 .15em .25em rgba(0,50,100,.2)); }
.dshc-whale-art > svg { display: block; width: 100%; height: 100%; overflow: visible; }
.dshc-whale-spout { transform-box: fill-box; transform-origin: 50% 100%; animation: dshc-whale-spout 220ms ease-in-out infinite alternate; }
@keyframes dshc-whale-spout {
  from { transform: scale(.8, .7); opacity: .65; }
  to { transform: scale(1.06, 1.1); opacity: 1; }
}
@keyframes dshc-whale-swim {
  0% { opacity: 0; transform: translate(-1.1em, .55em) rotate(-4deg) scale(.8); }
  12% { opacity: 1; }
  30% { transform: translate(.4em, -.15em) rotate(2deg) scale(1); }
  62% { opacity: 1; transform: translate(3.3em, .25em) rotate(-2deg) scale(1); }
  100% { opacity: 0; transform: translate(9.6em, -.6em) rotate(2deg) scale(.98); }
}

/* deja vu — the outline lingers an echo too long */
.dshc-deja-glow { position: absolute; display: block; border-radius: 42%; background: var(--dshc-deja-glow); filter: blur(.45em); opacity: 0; animation: dshc-deja-aura var(--dshc-duration) ease-out both; }
@keyframes dshc-deja-aura {
  0% { opacity: 0; scale: .8; }
  22% { opacity: 1; scale: 1; }
  70% { opacity: .65; }
  100% { opacity: 0; scale: 1.08; }
}
.dshc-deja-echo { position: absolute; display: block; border: .1em solid var(--dshc-deja-ink); border-radius: .85em; opacity: 0; animation: dshc-deja-echo calc(var(--dshc-duration) - var(--dshc-delay)) cubic-bezier(.18,.65,.3,1) var(--dshc-delay) both; }
@keyframes dshc-deja-echo {
  0% { opacity: 0; transform: scale(.94) rotate(var(--dshc-tilt)); }
  20% { opacity: .65; }
  100% { opacity: 0; transform: scale(1.22) rotate(var(--dshc-tilt)); }
}

/* personal — a user-defined trigger prints the user's own badge */
.dshc-personal-glow {
  position: absolute;
  display: block;
  border-radius: 1em;
  background: radial-gradient(ellipse at center, rgba(255,205,75,.36) 0%, rgba(255,180,60,.13) 45%, rgba(255,180,60,0) 72%);
  pointer-events: none;
  animation: dshc-personal-glow var(--dshc-duration) ease-out both;
}
@keyframes dshc-personal-glow {
  0% { opacity: 0; transform: scale(.92); }
  20% { opacity: 1; transform: scale(1); }
  100% { opacity: 0; transform: scale(1.08); }
}
.dshc-personal-badge {
  position: absolute;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: .18em .65em;
  border: 1.5px solid #7a1f18;
  border-radius: .65em;
  background: #b3261e;
  color: #fff8f0;
  font-size: .78em;
  font-weight: 800;
  line-height: 1.45;
  letter-spacing: .06em;
  white-space: nowrap;
  box-shadow: 0 .18em .55em rgba(0,0,0,.25), inset 0 0 0 1px rgba(255,255,255,.24);
  transform-origin: 50% 100%;
  animation: dshc-personal-pop var(--dshc-duration) cubic-bezier(.2,.85,.3,1.35) both;
}
.dshc-personal-badge[data-tone="green"] { background: #0b6b3a; border-color: #074725; }
.dshc-personal-badge[data-tone="blue"] { background: #1f4d9c; border-color: #12316b; }
.dshc-personal-badge[data-tone="amber"] { background: #7a4b00; border-color: #4d2f00; }
@keyframes dshc-personal-pop {
  0% { opacity: 0; transform: translate(-50%, -70%) rotate(-8deg) scale(.4); }
  24% { opacity: 1; transform: translate(-50%, -120%) rotate(3deg) scale(1.08); }
  70% { opacity: 1; transform: translate(-50%, -125%) rotate(-3deg) scale(1); }
  100% { opacity: 0; transform: translate(-50%, -160%) rotate(2deg) scale(.96); }
}

/* turn-tail seal + frame-wide confetti: the first non-composer stages */
.dshd-seal {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  align-self: flex-start;
  width: fit-content;
  min-height: 28px;
  margin-inline-end: 6px;
  padding: 2px 10px;
  --dshd-fill: #b3261e;
  --dshd-edge: #7a1f18;
  --dshd-edge-dark: #de8178;
  border: 1.5px solid var(--dshd-edge);
  border-radius: 7px;
  color: #fff8f0;
  background: var(--dshd-fill);
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.24), 0 1px 2px rgba(0,0,0,.22);
  font: inherit;
  font-size: 12px;
  font-weight: 750;
  line-height: 20px;
  letter-spacing: .08em;
  cursor: pointer;
  user-select: none;
  transform: rotate(-4deg);
  animation: dshd-stamp-in 440ms cubic-bezier(.2,.85,.3,1.35) both;
}
.dshd-seal[data-tone="green"] { --dshd-fill: #0b6b3a; --dshd-edge: #074725; --dshd-edge-dark: #7dd3a0; }
.dshd-seal[data-tone="blue"] { --dshd-fill: #1f4d9c; --dshd-edge: #12316b; --dshd-edge-dark: #9ab8ff; }
.dshd-seal[data-tone="amber"] { --dshd-fill: #7a4b00; --dshd-edge: #4d2f00; --dshd-edge-dark: #e3bd77; }
.dshd-seal:hover { transform: rotate(0deg) scale(1.06); filter: saturate(1.15); }
.dshd-seal:active { transform: scale(.95); }
.dshd-seal:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe); outline-offset: 2px; transform: rotate(0deg); }
body[data-ds-dark-theme] .dshd-seal { border-color: var(--dshd-edge-dark); }
.dshd-seal[data-static] { cursor: default; }
.dshd-seal[data-static]:hover { transform: rotate(-4deg); filter: none; }
@keyframes dshd-stamp-in {
  0% { opacity: 0; transform: rotate(-4deg) scale(2.1); }
  60% { opacity: 1; transform: rotate(-4deg) scale(.94); }
  100% { opacity: 1; transform: rotate(-4deg) scale(1); }
}
.dshd-overlay { position: fixed; inset: 0; z-index: 90; overflow: hidden; pointer-events: none; }
.dshd-burst { position: absolute; inset: 0; }
.dshd-confetti {
  position: absolute;
  top: -5vh;
  left: var(--dshd-x);
  width: .55rem;
  height: .9rem;
  border-radius: .18rem;
  background: var(--dshd-color);
  opacity: 0;
  transform-origin: center;
  animation: dshd-confetti-fall var(--dshd-dur) cubic-bezier(.2,.65,.35,1) var(--dshd-delay) both;
}
.dshd-confetti[data-shape="dot"] { width: .52rem; height: .52rem; border-radius: 50%; }
.dshd-confetti[data-shape="diamond"] { width: .7rem; height: .7rem; border-radius: .1rem; }
@keyframes dshd-confetti-fall {
  0% { opacity: 0; transform: translate3d(0, -6vh, 0) rotate(0deg) scale(.4); }
  12% { opacity: 1; }
  100% { opacity: .9; transform: translate3d(var(--dshd-drift), 108vh, 0) rotate(var(--dshd-spin)) scale(1); }
}

/* session-level fortune chip in the title-adjacent action row */
.dshf-fortune {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 28px;
  padding: 0 9px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.32));
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit;
  font-size: 12px;
  line-height: 20px;
  letter-spacing: .02em;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color .16s ease, border-color .16s ease, color .16s ease;
}
.dshf-fortune:hover {
  color: var(--dsw-alias-label-primary, #111827);
  background: var(--dsw-alias-bg-layer-1, rgba(127,127,127,.1));
  border-color: var(--dsw-alias-border-l2, rgba(127,127,127,.52));
}
.dshf-fortune:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe); outline-offset: 2px; }
.dshf-fortune-star { display: inline-block; color: var(--dsw-alias-state-warn-primary, #c28b00); animation: dshf-twinkle 520ms ease-out both; }
@keyframes dshf-twinkle {
  0% { opacity: .45; transform: rotate(-35deg) scale(.7); }
  55% { opacity: 1; transform: rotate(145deg) scale(1.4); }
  100% { opacity: 1; transform: rotate(360deg) scale(1); }
}

/* runtime-event pills in the frame overlay */
.dshd-pulses {
  position: fixed;
  right: 18px;
  bottom: 22px;
  z-index: 91;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  pointer-events: none;
}
.dshd-pulse {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.38));
  border-radius: 999px;
  color: var(--dsw-alias-label-primary, #111827);
  background: var(--dsw-alias-bg-overlay, #ffffff);
  box-shadow: 0 4px 14px rgba(0, 0, 0, .15);
  font-size: 12px;
  line-height: 20px;
  white-space: nowrap;
  animation: dshd-pulse-in var(--dshd-pulse-dur, 2.4s) ease both;
}
.dshd-pulse-dot { width: 6px; height: 6px; border-radius: 50%; flex: 0 0 auto; background: var(--dsw-alias-state-success-primary, #15803d); }
.dshd-pulse[data-ok="false"] .dshd-pulse-dot { background: var(--dsw-alias-state-error-primary, #dc2626); }
@keyframes dshd-pulse-in {
  0% { opacity: 0; transform: translateY(8px) scale(.96); }
  12% { opacity: 1; transform: none; }
  82% { opacity: 1; transform: none; }
  100% { opacity: 0; transform: translateY(-4px); }
}

/* persistent settings entry and dialog, built only from host theme tokens */
.dshg-button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 8px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit;
  font-size: 12px;
  line-height: 20px;
  white-space: nowrap;
  cursor: pointer;
}
.dshg-button:hover, .dshg-button[aria-expanded="true"] {
  color: var(--dsw-alias-label-primary, #111827);
  background: var(--dsw-alias-bg-layer-1, rgba(127,127,127,.1));
  border-color: var(--dsw-alias-border-l1, rgba(127,127,127,.3));
}
.dshg-button:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe); outline-offset: 2px; }
.dshg-button-icon { font-size: 13px; line-height: 1; }
.dshg-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147483100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  background: rgba(15, 23, 42, .42);
  backdrop-filter: blur(3px);
}
.dshg-panel {
  width: min(426px, calc(100vw - 24px));
  height: min(620px, calc(100vh - 24px));
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  padding: 16px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.3));
  border-radius: 14px;
  background: var(--dsw-alias-bg-overlay, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  box-shadow: 0 18px 48px rgba(0, 0, 0, .28);
  font: inherit;
}
.dshg-head { display: flex; align-items: flex-start; justify-content: space-between; flex: 0 0 auto; gap: 12px; margin-bottom: 12px; }
.dshg-title { margin: 0; font-size: 15px; font-weight: 700; line-height: 22px; }
.dshg-subtitle { margin: 3px 0 0; color: var(--dsw-alias-label-secondary, #6b7280); font-size: 12px; line-height: 18px; }
.dshg-close {
  flex: 0 0 auto;
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
}
.dshg-close:hover { color: var(--dsw-alias-label-primary, #111827); background: var(--dsw-alias-bg-layer-1, rgba(127,127,127,.1)); }
.dshg-close:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe); outline-offset: 2px; }
.dshg-group { margin-top: 12px; }
.dshg-group-title {
  margin: 0 0 4px;
  padding: 0 2px;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 11px;
  font-weight: 700;
  line-height: 17px;
  letter-spacing: .08em;
}
.dshg-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 2px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.22));
}
.dshg-row:first-of-type { border-top: 0; }
.dshg-row-copy { min-width: 0; }
.dshg-row-title { color: var(--dsw-alias-label-primary, #111827); font-size: 13px; font-weight: 600; line-height: 19px; }
.dshg-row-hint { color: var(--dsw-alias-label-secondary, #6b7280); font-size: 11px; line-height: 17px; }
.dshg-switch {
  position: relative;
  flex: 0 0 auto;
  width: 38px;
  height: 22px;
  padding: 0;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.55));
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2, rgba(127,127,127,.22));
  cursor: pointer;
  transition: background-color .15s ease, border-color .15s ease;
}
.dshg-switch::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--dsw-alias-bg-overlay, #ffffff);
  box-shadow: 0 1px 3px rgba(0, 0, 0, .28);
  transition: transform .15s ease;
}
.dshg-switch[aria-checked="true"] {
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
}
.dshg-switch[aria-checked="true"]::after { transform: translateX(16px); }
.dshg-switch:focus-visible, .dshg-seg-btn:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe);
  outline-offset: 2px;
}
.dshg-segment {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  margin-top: 2px;
  padding: 3px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.25));
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1, rgba(127,127,127,.06));
}
.dshg-seg-btn {
  min-height: 30px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
}
.dshg-seg-btn[aria-pressed="true"] {
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  color: #ffffff;
  font-weight: 700;
}
.dshg-footer {
  display: flex;
  justify-content: space-between;
  flex: 0 0 auto;
  gap: 8px;
  margin-top: 14px;
  padding-top: 10px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.22));
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 11px;
  line-height: 17px;
}
.dshg-tabs {
  display: grid;
  grid-template-columns: repeat(4, minmax(0,1fr));
  flex: 0 0 auto;
  gap: 4px;
  margin-bottom: 12px;
  padding: 3px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.25));
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1, rgba(127,127,127,.06));
}
.dshg-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-right: 2px;
}
.dshg-tab {
  min-height: 30px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.dshg-tab[aria-selected="true"] {
  background: var(--dsw-alias-bg-overlay, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  box-shadow: 0 1px 4px rgba(0, 0, 0, .14);
}
.dshg-tab:focus-visible, .dshg-egg:focus-visible, .dshg-save:focus-visible, .dshg-reset:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #4d6bfe);
  outline-offset: 2px;
}
.dshg-profile {
  margin-top: 6px;
  padding: 10px 12px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.24));
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1, rgba(127,127,127,.06));
}
.dshg-profile-line {
  color: var(--dsw-alias-label-primary, #111827);
  font-size: 12px;
  line-height: 20px;
}
.dshg-reset {
  min-height: 28px;
  margin-top: 8px;
  padding: 0 9px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.3));
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}
.dshg-reset:hover { color: var(--dsw-alias-label-primary, #111827); background: var(--dsw-alias-bg-layer-2, rgba(127,127,127,.12)); }
.dshg-eggs { display: grid; gap: 6px; margin-top: 8px; }
.dshg-egg {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  box-sizing: border-box;
  padding: 8px 10px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.25));
  border-radius: 10px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
}
.dshg-egg[data-unlocked="true"] { cursor: pointer; }
.dshg-egg[data-unlocked="true"]:hover { background: var(--dsw-alias-bg-layer-1, rgba(127,127,127,.08)); }
.dshg-egg[data-unlocked="false"] { cursor: default; }
.dshg-egg[data-equipped="true"] {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
  box-shadow: inset 0 0 0 1px var(--dsw-alias-brand-primary, #4d6bfe);
  background: var(--dsw-alias-bg-layer-1, rgba(127,127,127,.08));
}
.dshg-egg-badge {
  display: inline-flex;
  align-items: center;
  padding: 1px 6px;
  border-radius: 6px;
  background: #b3261e;
  color: #fff8f0;
  font-size: 11px;
  font-weight: 700;
  line-height: 18px;
  white-space: nowrap;
}
.dshg-egg-badge[data-tone="green"] { background: #0b6b3a; }
.dshg-egg-badge[data-tone="blue"] { background: #1f4d9c; }
.dshg-egg-badge[data-tone="amber"] { background: #7a4b00; }
.dshg-egg-hint { max-width: 48%; color: var(--dsw-alias-label-secondary, #6b7280); font-size: 11px; line-height: 16px; text-align: right; }
.dshg-field { display: flex; flex-direction: column; gap: 4px; margin-top: 8px; }
.dshg-field-label { color: var(--dsw-alias-label-secondary, #6b7280); font-size: 12px; line-height: 18px; }
.dshg-input {
  box-sizing: border-box;
  width: 100%;
  min-height: 32px;
  padding: 4px 8px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.45));
  border-radius: 8px;
  outline: none;
  background: var(--dsw-alias-bg-layer-1, rgba(127,127,127,.08));
  color: var(--dsw-alias-label-primary, #111827);
  font: inherit;
  font-size: 13px;
}
.dshg-input:focus { border-color: var(--dsw-alias-brand-primary, #4d6bfe); }
.dshg-input::placeholder { color: var(--dsw-alias-label-secondary, #6b7280); opacity: .72; }
.dshg-tone-segment { grid-template-columns: repeat(4, 1fr); }
.dshg-tone-btn { display: inline-flex; align-items: center; justify-content: center; gap: 4px; white-space: nowrap; }
.dshg-tone-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #b3261e; }
.dshg-tone-dot[data-tone="green"] { background: #0b6b3a; }
.dshg-tone-dot[data-tone="blue"] { background: #1f4d9c; }
.dshg-tone-dot[data-tone="amber"] { background: #7a4b00; }
.dshg-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.dshg-save {
  min-height: 30px;
  padding: 0 12px;
  border: 0;
  border-radius: 8px;
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  color: #ffffff;
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}
.dshg-save:hover { filter: brightness(1.06); }
.dshg-message { margin-top: 8px; color: var(--dsw-alias-label-secondary, #6b7280); font-size: 11px; line-height: 17px; }
.dshg-message[data-error="true"] { color: var(--dsw-alias-state-error-primary, #b3261e); }

@media (prefers-reduced-motion: reduce) {
  .dshc-pointer { animation: none !important; transform: none !important; opacity: 1 !important; }
  .dshc-click-ring { display: none !important; }
  .dshc-ling-run { animation: none !important; translate: 0 calc(var(--dshc-edge) * .55em) !important; rotate: none !important; opacity: 1 !important; }
  .dshc-bug-art .dshc-legs { animation: none !important; }
  .dshc-megacook-glow { animation: none !important; opacity: .55 !important; scale: 1 !important; }
  .dshc-steam-wisp { animation: none !important; opacity: .8 !important; transform: translate(-50%, -1em) rotate(var(--dshc-tilt)); }
  .dshc-spark { display: none !important; }
  .dshc-tokens-glow { animation: none !important; opacity: .5 !important; scale: 1 !important; }
  .dshc-coin-wrap { animation: none !important; opacity: 1 !important; transform: translate(calc(var(--dshc-dx) * .5), calc(var(--dshc-rise) * .55)) scale(.85) !important; }
  .dshc-hallucinate-glow { animation: none !important; opacity: .45 !important; scale: 1 !important; }
  .dshc-ghost { animation: none !important; opacity: .75 !important; transform: translate(-50%, -50%) !important; }
  .dshc-rocket { animation: none !important; opacity: 1 !important; transform: none !important; }
  .dshc-rocket-flame { animation: none !important; }
  .dshc-puff { display: none !important; }
  .dshc-mini-window { animation: none !important; opacity: 1 !important; transform: none !important; }
  .dshc-mini-progress-fill { animation: none !important; transform: scaleX(1) !important; }
  .dshc-mini-alert { animation: none !important; opacity: 1 !important; transform: none !important; }
  .dshc-eureka-glow { animation: none !important; opacity: .5 !important; scale: 1 !important; }
  .dshc-bulb { animation: none !important; opacity: 1 !important; transform: none !important; }
  .dshc-bulb-rays { animation: none !important; opacity: 1 !important; transform: none !important; }
  .dshc-whale-glow { animation: none !important; opacity: .5 !important; scale: 1 !important; }
  .dshc-whale { animation: none !important; opacity: 1 !important; transform: translate(1em, .1em) !important; }
  .dshc-whale-spout { animation: none !important; }
  .dshc-deja-glow { animation: none !important; opacity: .45 !important; scale: 1 !important; }
  .dshc-deja-echo { animation: none !important; opacity: .55 !important; transform: none !important; }
  .dshc-personal-glow { animation: none !important; opacity: .5 !important; transform: none !important; }
  .dshc-personal-badge { animation: none !important; opacity: 1 !important; transform: translate(-50%, -115%) rotate(-3deg) !important; }
}
@media (prefers-reduced-motion: reduce) {
  .dshd-seal { animation: none !important; transform: none !important; }
  .dshd-overlay { display: none !important; }
  .dshf-fortune-star { animation: none !important; }
  .dshd-pulse { animation: none !important; }
  .dshg-switch, .dshg-switch::after { transition: none !important; }
}

.dshg-panel p { margin: 3px 0; }
.dshg-body > .dshg-group:first-child { margin-top:0; }
.dshg-group-title { margin:12px 0 4px; }
.dshg-packs .dshg-group-title:first-child { margin-top:0; }
.dshg-panel .dshg-row-hint { font-size:12px; line-height:18px; }
.dshg-card-head { display:flex; align-items:center; justify-content:space-between; gap:4px; font-size:13px; font-weight:600; width:100%; }
.dshg-progress { display:block; width:100%; height:6px; accent-color:var(--dsw-alias-brand-primary,#4d6bfe); margin:8px 0; }
.dshg-eggs { grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
.dshg-egg { flex-direction:column; align-items:flex-start; gap:8px; overflow-wrap:anywhere; }
.dshg-egg[data-unlocked="false"] .dshg-egg-badge { background:rgba(120,130,145,.14); color:var(--dsw-alias-label-secondary,#64748b); }
.dshg-egg-hint { text-align:left; max-width:100%; }
.dshg-rarity { font-weight:600; font-size:10px; color:#a26005; background:#fff2d2; padding:1px 5px; border-radius:5px; }
.dshg-egg[data-rarity="secret"] .dshg-rarity { color:#6940bb; background:#efe7ff; }
.dshg-outcomes { display:flex; flex-wrap:wrap; gap:5px; margin:8px 0; }
.dshg-pack { overflow-wrap:anywhere; margin-top:12px; }
.dshg-pack-effect { display:flex; gap:8px; align-items:baseline; margin:7px 0; font-size:12px; }
.dshg-pack-effect strong { flex:0 0 32%; }
.dshg-actions .dshg-reset { margin:0; }
.dshg-pack .dshg-actions { margin-top:8px; }
@media(max-width:420px) {
  .dshg-panel { padding:12px; }
  .dshg-tab { padding:2px; font-size:11px; }
  .dshg-egg { padding:7px; }
  .dshg-card-head { font-size:12px; }
}

.dshg-trial { display:flex; align-items:center; gap:10px; margin:12px 0; }
.dshg-trial input { min-width:0; flex:1; }
.dshg-trial .dshg-egg-badge { min-width:45px; justify-content:center; }
.dshg-trial output:empty { display:none; }
`;

  // src/skit-art.js
  function skitArt({ h, path, box, disk, label, move, ink, white, blue, mint, gold, coral }) {
    const eyes = (x, y) => path("M" + x + " " + y + "v2m10 -2v2", "none", ink, 3.5);
    const file = (n, fill) => move(
      "rock",
      n >= 4 ? box(4, 12, 30, 32, blue) : null,
      n >= 5 ? box(8, 8, 30, 32, mint) : null,
      path("M13 4H34L43 13V37H13Z", fill),
      path("M34 4v10h9M19 18h11"),
      label(27, 32, "v" + n, 13)
    );
    const hull = (fill, fast) => move(
      "sail",
      path("M4 29H24L45 21L37 36H12Z", fill),
      path(fast ? "M16 28L15 16H24L34 25Z" : "M12 28V14H30L35 24L24 28Z", white),
      path("M5 41q6 -5 12 0t12 0t12 0", "none", blue, 3),
      fast ? path("M3 14h7M1 21h10") : box(4, 20, 6, 11, gold)
    );
    const ghost = (tentacles, fill) => move(
      "float",
      path("M7 33V20a17 17 0 0 1 34 0V33Q36 39 30 33Q24 40 18 33Q12 39 7 33Z", fill),
      eyes(19, 19),
      tentacles ? path("M11 36q-4 3 0 7m9-7q4 4 0 8m8-8q-4 4 0 8m9-8q4 3 0 7") : disk(24, 27, 2, coral)
    );
    return {
      check: () => move("press", disk(24, 24, 19, mint), path("M13 23l7 8 15-16", "none", white, 5)),
      sweat: () => move(
        "rock",
        disk(22, 26, 18, gold),
        eyes(15, 23),
        path("M14 35q8-6 14 0"),
        path("M38 3Q24 22 38 22Q51 22 38 3Z", blue)
      ),
      helmet: () => move(
        "press",
        path("M6 31Q6 10 24 10Q42 10 42 31Z", gold),
        box(20, 7, 8, 18, gold),
        box(3, 29, 42, 7, gold),
        path("M12 23l3-5", "none", white, 3)
      ),
      box: () => move(
        "press",
        box(7, 15, 34, 28, "#e6a766", 1),
        path("M7 15L3 25H19L24 15L29 25H45L41 15Z", gold),
        eyes(19, 33)
      ),
      picture: () => move(
        "flip",
        box(4, 5, 40, 37, white),
        box(9, 10, 30, 24, blue),
        disk(29, 17, 4, gold),
        path("M9 34L18 20L26 29L33 24L39 34Z", mint)
      ),
      file: () => file(3, white),
      stack: () => file(4, gold),
      pile: () => file(5, coral),
      letter: () => move(
        "float",
        box(4, 11, 40, 28, white),
        path("M5 12L24 27L43 12M6 38L18 24M42 38L30 24"),
        disk(24, 27, 5, coral)
      ),
      motor: () => hull(mint, false),
      speed: () => hull(coral, true),
      sub: () => move(
        "sail",
        path("M21 18V7H32V12H26V18Z", mint),
        path("M12 26L3 20V35L12 30Z", gold),
        box(10, 16, 35, 22, gold, 11),
        disk(20, 27, 4, blue),
        disk(34, 27, 4, blue)
      ),
      rocket: () => move(
        "float",
        path("M14 28Q6 38 6 43Q19 42 22 34Z", gold),
        path("M11 24V14L23 16L31 23L35 37H24Z", coral),
        path("M10 24Q23 3 44 4Q44 23 24 36Z", white),
        disk(30, 17, 5, blue)
      ),
      reef: () => move(
        "sail",
        path("M4 11q5-5 10 0t10 0t10 0t10 0M5 19q5-5 10 0t10 0t10 0t10 0", "none", blue, 3.5),
        path("M24 22V43M15 34l9 9 9-9", "none", ink, 4)
      ),
      jelly: () => ghost(true, "#ccafff"),
      ghost: () => ghost(false, white),
      squid: () => move(
        "float",
        path("M7 24L24 3L41 24L34 26V32H14V26Z", coral),
        eyes(19, 20),
        path("M14 32q0 11-8 8m16-8q0 12-6 11m12-11q0 12 6 11m0-11q0 11 8 8")
      ),
      sign: () => move(
        "rock",
        path("M24 23V44M13 44H35", "none", ink, 4),
        path("M5 6H33L44 18L33 30H5Z", gold),
        label(21, 22, "深海", 12)
      ),
      pan: () => move(
        "press",
        path("M12 31L3 42L7 45L18 33Z", gold),
        disk(27, 20, 16, "#6781a0"),
        disk(27, 20, 10, white),
        disk(29, 19, 5, gold)
      ),
      tool: () => move(
        "scribble",
        path("M30 5Q15 6 17 23L5 35Q1 45 12 43L25 30Q43 32 43 16L34 22L26 14Z", blue),
        disk(10, 38, 2, white)
      ),
      hands: () => move(
        "float",
        path(
          "M6 34V15Q10 11 12 15V8Q18 4 18 11V7Q24 2 24 10V9Q30 4 30 13V24L36 18Q45 14 42 23L30 41Q15 48 6 34Z",
          gold
        ),
        path("M12 15V24M18 10V23M24 10V23")
      ),
      case: () => move(
        "rock",
        box(16, 6, 16, 16, gold),
        box(4, 14, 40, 27, "#df965d"),
        path("M4 26H44M12 14V40M36 14V40"),
        box(20, 22, 8, 8, gold, 2)
      ),
      roll: () => move(
        "flip",
        path("M7 15A19 19 0 1 1 5 31M6 4L7 16L19 15", "none", ink, 4),
        disk(24, 24, 11, mint),
        eyes(19, 22)
      ),
      tank: () => move(
        "press",
        box(8, 5, 32, 38, blue, 8),
        path("M9 21q7-5 15 0t15 0V36Q39 42 32 42H16Q9 42 9 36Z", mint),
        label(24, 35, "!", 19)
      ),
      keyboard: () => move(
        "scribble",
        box(3, 15, 42, 24, white),
        path("M9 21h2m6 0h2m6 0h2m6 0h2M9 27h2m6 0h2m6 0h2m6 0h2M17 33h14"),
        path("M14 13L32 3L40 11L22 21Z", gold)
      ),
      fish: () => move(
        "sail",
        path("M34 20L45 12V36L34 28Q15 42 3 24Q15 6 34 20Z", mint),
        disk(14, 22, 2, ink),
        path("M22 16q7 8 0 16")
      ),
      dog: () => move(
        "rock",
        disk(24, 25, 17, "#ffe2ae"),
        path("M10 9Q-2 9 4 29Q9 30 16 11ZM38 9Q50 9 44 29Q39 30 32 11Z", "#bc7852"),
        eyes(19, 22),
        disk(24, 30, 3, ink)
      ),
      drink: () => move(
        "rock",
        path("M8 16H40L35 43H13Z", mint),
        path("M24 29L32 4H42"),
        disk(11, 14, 8, gold),
        path("M11 6V22M3 14H19", "none", white, 1.8)
      )
    };
  }

  // src/reactions.js
  function createReactions(h) {
    const navy = "#153963", paper = "#fffdf3", mint = "#64dfc1", sea = "#56b4ff";
    const gold = "#ffca4b", red = "#ff777d", purple = "#ac9dff";
    const g = (key, ...children) => h("g", { className: "dshr-" + key }, ...children);
    const path = (d, fill = "none", stroke = navy, strokeWidth = 2.35) => h("path", { d, fill, stroke, strokeWidth });
    const dot = (cx, cy, r, fill, stroke = navy) => h("circle", { cx, cy, r, fill, stroke, strokeWidth: 2 });
    const star = (x, y, scale = 1) => h(
      "g",
      { transform: "translate(" + x + " " + y + ") scale(" + scale + ")" },
      g("twinkle", path("M0-9 Q1-1 8 0 Q1 1 0 9 Q-1 1-8 0 Q-1-1 0-9Z", gold, "#b36523", 1.7))
    );
    const lines = () => g("streak", path("M32 9h10M36 15h10M3 38h9", "none", sea, 3));
    const keyboard = (action) => {
      const fast = action === "tapKeys" || action === "smokeKeys";
      return g(
        action,
        action === "smokeKeys" ? g(
          "steam",
          path("M17 21C10 20 7 15 12 11Q17 8 13 3M27 20C22 14 34 13 27 6", "none", "#709bbe", 4),
          star(38, 8, 0.7)
        ) : action === "tapKeys" ? star(24, 9, 0.66) : null,
        path("M3 32L7 21H41L45 32V37Q45 40 42 40H6Q3 40 3 37Z", "#81b9ed"),
        path("M3 34L7 21H41L45 34Z", paper),
        path("M10 25h2m5 0h2m5 0h2m5 0h2M9 30h3m5 0h12"),
        path("M34 30h5", "none", red, 3),
        g(fast ? "tapL" : "gripL", path("M7 14Q18 11 20 20Q20 26 12 24Q4 22 7 14Z", sea)),
        g(fast ? "tapR" : "gripR", path("M41 14Q30 11 28 20Q28 26 36 24Q44 22 41 14Z", sea))
      );
    };
    const brakes = (double, buddy) => g(
      "brakes",
      buddy ? null : g(
        "slide",
        path("M9 30Q10 12 24 12T39 30Z", gold),
        path("M21 22V11Q24 8 27 11V22", "#ffe391"),
        path("M5 29H43V34H5Z", gold),
        path("M14 24l2-4", "none", paper, 3)
      ),
      lines(),
      g("dust", path("M24 40Q30 31 34 37Q37 28 42 34Q48 41 39 42H25Z", paper, "#4799cd", 1.8)),
      double ? g("bounce", path("M7 40L10 28L14 40Z", red), path("M5 41h12")) : null
    );
    const map = (turn) => g(
      "unroll",
      g(
        turn,
        path("M4 10L17 5L31 11L44 6V38L31 43L17 37L4 42Z", paper),
        path("M17 5L31 11V43L17 37Z", "#b7edd4", navy, 1.5),
        path("M8 28Q14 26 12 21T21 17L28 21", "none", "#277fa3", 2.8),
        path("M8 34l6-6m0 6-6-6", "none", red, 3),
        path("M36 14l5 15-5-3-5 3Z", red, navy, 1.8),
        path("M36 27v7")
      )
    );
    const sheet = () => g(
      "paper",
      path("M8 6H30L40 16V42H8Z", paper),
      path("M30 6V16H40", gold),
      path("M14 17h9M14 24h19M14 30h15M14 36h10", "none", "#4989ba", 2.4)
    );
    const light = (searching) => g(
      searching ? "sweep" : "lamp",
      g(
        "beam",
        path("M26 25L4 8Q-1 19 3 31L26 30Z", "#ffe57cc9", "#ffc64b", 1.3),
        star(8, 20, 0.55)
      ),
      path("M29 22L44 31Q47 35 42 40L23 30Z", sea),
      path("M26 14L34 23L26 34L16 31Z", gold),
      path("M24 13L28 16L18 33L14 30Z", paper),
      path("M33 27l3 2", "none", paper, 2.8)
    );
    const art = {
      takeKeys: [5, 45, 1.32, () => keyboard("takeKeys")],
      returnKeys: [5, 45, 1.32, () => keyboard("returnKeys")],
      tapKeys: [5, 45, 1.32, () => keyboard("tapKeys")],
      smokeKeys: [5, 45, 1.32, () => keyboard("smokeKeys")],
      brake: [0, 0, 2, (buddy) => brakes(false, buddy)],
      skid: [0, 0, 2, (buddy) => brakes(true, buddy)],
      park: [48, 40, 1.18, () => g(
        "drop",
        dot(24, 9, 5, gold),
        path("M24 14V40M13 21H35M6 29Q24 51 42 29", "none", navy, 4),
        path("M4 35L4 25L14 28ZM34 28L44 25V35Z", mint),
        star(39, 12, 0.62)
      )],
      tug: [47, 37, 1.23, () => g(
        "reel",
        g("string", path("M3 23Q11 2 14 21T24 21H29", "none", "#174e8a", 3)),
        g(
          "spool",
          dot(34, 22, 11, red),
          dot(34, 22, 5, paper),
          path("M34 22l5-6"),
          dot(39, 16, 2, gold)
        ),
        path("M24 29l-7 11", "none", navy, 4)
      )],
      rewind: [5, 53, 0.97, () => g(
        "rewind",
        path("M23 10L3 24L23 38Z", mint),
        path("M44 10L24 24L44 38Z", gold)
      )],
      pin: [52, 40, 1.08, () => g("pin", sheet(), g(
        "pinDown",
        path("M30 17L21 27", "none", navy, 3),
        dot(33, 13, 8, red),
        dot(31, 10, 2, paper, "none")
      ))],
      compass: [50, 46, 1.02, () => g(
        "dial",
        dot(24, 24, 20, gold),
        dot(24, 24, 16, paper),
        g("needle", path("M24 10L30 24H18Z", red), path("M18 24H30L24 38Z", sea))
      )],
      doubt: [54, 1, 1, () => g(
        "sway",
        path("M7 20Q7 4 24 4Q42 4 42 21Q42 37 23 37L11 44L14 35Q7 31 7 20Z", paper),
        path("M19 16C18 8 34 9 30 17Q29 19 25 20V23", "none", navy, 3.8),
        dot(25, 29, 2, navy)
      )],
      map: [12, 53, 1.09, () => map("south")],
      turnMap: [12, 53, 1.09, () => map("north")],
      lost: [12, 53, 1.09, () => map("lost")],
      squeeze: [51, 42, 1.12, () => g(
        "compress",
        g(
          "formula",
          path("M3 20Q3 6 23 6Q45 6 45 20T28 35L14 42L16 34Q3 32 3 20Z", paper),
          path("M9 16l7 9m0-9-7 9m11-7h6m-6 5h6m4 1 4 4 5-15", "none", navy, 2.6)
        ),
        g("fullStop", dot(24, 24, 7, gold))
      )],
      fold: [12, 50, 1.1, () => g("fold", sheet(), g(
        "foldUp",
        path("M8 24H40V42H8Z", "#a5e6fa"),
        path("M15 30h18M15 36h12", "none", "#397aa0", 2)
      ))],
      origami: [49, 43, 1.18, () => g(
        "paperFish",
        path("M3 24L22 9L34 20L45 12V36L34 28L22 39Z", mint),
        path("M22 9L17 24L34 20L22 39Z", paper),
        dot(12, 23, 1.4, navy)
      )],
      period: [58, 5, 0.94, () => g("bounce", dot(24, 24, 14, paper), dot(24, 24, 7, mint))],
      dots: [53, 0, 1.05, () => g(
        "silence",
        path("M3 24Q3 10 23 10T45 24Q45 36 24 36L14 42L15 35Q3 33 3 24Z", paper),
        g("pop1", dot(13, 23, 2.1, navy)),
        g("pop2", dot(24, 23, 2.1, navy)),
        g("pop3", dot(35, 23, 2.1, navy))
      )],
      torch: [-4, 45, 1.24, () => light(false)],
      trace: [-4, 45, 1.24, () => light(true)],
      lightStar: [43, 36, 1.29, () => g(
        "lantern",
        path("M15 17V12Q24-6 33 12V17", "none", navy, 3),
        path("M13 15H35L38 39H10Z", "#fff4b1"),
        path("M9 15Q24 2 39 15ZM8 39H40V43H8Z", red),
        star(24, 27, 1.06)
      )]
    };
    function draw(key, buddy) {
      if (!Object.hasOwn(art, key)) return null;
      const [x, y, scale, content] = art[key];
      return h("g", {
        className: "dshr",
        "data-reaction": key,
        transform: buddy ? "translate(" + x + " " + y + ") scale(" + scale + ")" : void 0,
        stroke: navy,
        fill: "none",
        strokeLinecap: "round",
        strokeLinejoin: "round"
      }, content(buddy));
    }
    return draw;
  }

  // src/prompt-art.js
  function createPromptArt(h) {
    const reaction = createReactions(h);
    const ink = "#173a61", white = "#fffcf4", blue = "#68bdff", mint = "#50d9bd", coral = "#ff8083", gold = "#ffd15e";
    const path = (d, fill = "none", stroke = ink, w = 2.5) => h("path", { d, fill, stroke, strokeWidth: w });
    const disk = (cx, cy, r, fill, stroke = ink) => h("circle", { cx, cy, r, fill, stroke });
    const box = (x, y, width, height, fill, rx = 4) => h("rect", { x, y, width, height, rx, fill });
    const label = (x, y, text2, size = 16, fill = ink) => h("text", { x, y, fill, stroke: "none", fontSize: size, fontWeight: 900, textAnchor: "middle" }, text2);
    const move = (motion, ...body) => h("g", { className: "dshp-" + motion }, ...body);
    const art = {
      ...skitArt({ h, path, box, disk, label, move, ink, white, blue, mint, gold, coral }),
      hello: () => h(
        "g",
        null,
        move(
          "rock",
          path(
            "M35 24Q30 20 31 15Q38 14 40 19Q43 14 46 16Q46 24 39 25C40 39 10 43 5 32C1 20 9 11 20 11Q32 11 35 24Z",
            blue
          ),
          path("M6 30Q17 25 30 32Q21 40 9 34Z", white, "none"),
          path("M10 23q2-4 4 0m8 0q2-4 4 0m-10 3q2 3 4 0")
        ),
        move("float", path("M19 9Q9 4 15 2Q20 1 19 9M22 9Q24 1 28 5Q29 8 22 9", mint, ink, 1.7))
      ),
      identity: () => move(
        "rock",
        box(4, 11, 40, 29, blue),
        box(7, 14, 34, 23, white),
        box(18, 5, 12, 11, gold, 3),
        disk(17, 23, 4, mint),
        path("M10 33q7-11 14 0", mint),
        path("M26 22h10m-10 5h7m-7 5h9")
      ),
      go: () => h(
        "g",
        null,
        move(
          "sail",
          path("M6 27h37l-9 11H15Z", coral),
          path("M23 4L9 23h14ZM27 10v13h11Z", white),
          path("M23 4h10l-3 3 3 3H23Z", gold)
        ),
        path("M3 38q5 6 11 0q5 6 10 0q5 6 10 0q6 6 11 0", "none", "#227ec2", 3)
      ),
      again: () => h(
        "g",
        null,
        box(9, 8, 21, 28, blue),
        move("flip", box(17, 12, 23, 29, white), path("M28 16l3 7 6 3-6 3-3 7-3-7-5-3 5-3Z", gold))
      ),
      thanks: () => h(
        "g",
        null,
        box(5, 16, 38, 25, white),
        move("float", path("M24 29C2 17 14 2 24 12C34 2 46 17 24 29Z", coral)),
        path("M5 17l19 14 19-14v23H5Z", "#ffdbbb"),
        path("M6 40l12-13m24 13L30 27")
      ),
      write: () => h(
        "g",
        null,
        box(4, 7, 30, 35, white),
        path("M10 15h16M10 21h11M10 34q3-6 5-2t7-2", "none", "#4180b6"),
        move(
          "scribble",
          path("M20 30l2-9L37 6q3-3 6 0t0 6L28 28Z", gold),
          path("M22 21l6 7m5-18 6 6M20 30l3-4 2 2Z", ink)
        )
      ),
      han: () => h(
        "g",
        null,
        path("M5 35h38", "none", coral, 4),
        move(
          "press",
          path("M12 26v-7h6q4-4 1-7C12 0 36 0 29 12q-3 4 1 7h6v7Z", gold),
          box(8, 22, 32, 9, coral),
          label(24, 29, "中", 10, white)
        )
      ),
      why: () => h(
        "g",
        null,
        path("M18 33C16 27 10 25 10 17C10 0 38 0 38 17C38 25 32 27 30 33Z", gold),
        box(18, 33, 12, 6, blue, 2),
        path("M21 43h6"),
        label(24, 27, "?", 22),
        move("shine", path("M6 10L3 7M42 10l3-3M5 20H2M43 20h3M7 28l-3 3M41 28l3 3", "none", "#e59221", 3))
      ),
      help: () => move(
        "rock",
        disk(24, 24, 19, white),
        path("M24 10v28M10 24h28", "none", coral, 9),
        disk(24, 24, 9, blue)
      ),
      book: () => h(
        "g",
        null,
        path("M24 13Q15 6 4 10v27q10-3 20 3q10-6 20-3V10q-11-4-20 3Z", white),
        path("M24 13v27M9 17l9 2M9 23l9 2M30 19l9-2M30 25l9-2"),
        move("page", path("M24 39V13Q30 5 39 4v27q-10 1-15 8Z", mint))
      ),
      role: () => move(
        "rock",
        path("M7 12Q24 4 41 12C50 30 29 33 26 25h-4C19 33-2 30 7 12Z", "#c6a4ff"),
        path("M10 17q9-3 10 5q-7 4-10-5M38 17q-9-3-10 5q7 4 10-5", white),
        path("M38 30l5 12"),
        path("M20 35q4 6 8 0")
      ),
      translate: () => h(
        "g",
        null,
        box(4, 5, 25, 26, blue),
        label(16, 24, "文", 16),
        move("float", box(20, 18, 24, 25, white), label(32, 37, "A", 18))
      ),
      cat: () => move(
        "rock",
        path("M7 21L6 6l13 8h10l13-8-1 15q10 20-17 21Q-3 41 7 21Z", white),
        path("M11 14l4 3-4 1ZM37 14l-4 3 4 1Z", coral, coral),
        path("M12 26q3-5 6 0m12 0q3-5 6 0M18 31q3 5 6 0q3 5 6 0M3 28l6 2m-6 5 6-2m36-5-6 2m6 5-6-2")
      )
    };
    function position(burst) {
      const { caption } = burst;
      const line = burst.anchor || burst.lines.at(-1);
      const width = Math.min(
        Math.max(152, caption.length * 14 + 65 + (burst.total ? 28 : 0)),
        window.innerWidth - 12
      );
      const beside = line.right + width + 12 < window.innerWidth;
      const left = beside ? line.right + 9 : Math.max(6, Math.min(window.innerWidth - width - 6, line.left));
      const y = beside ? line.top + line.height / 2 - 19 : line.top > 58 ? line.top - 50 : line.bottom + 6;
      return { left, top: Math.max(5, Math.min(window.innerHeight - 46, y)), maxWidth: width };
    }
    return function PromptArt({ burst, inline = false }) {
      const { prompt, caption } = burst;
      return h(
        "span",
        {
          className: "dshp-sticker",
          "data-prompt": prompt,
          "data-step": burst.step,
          "data-art": burst.art,
          style: inline ? void 0 : position(burst)
        },
        h(
          "svg",
          {
            viewBox: "0 0 48 48",
            stroke: ink,
            strokeWidth: 2.5,
            fill: "none",
            strokeLinecap: "round",
            strokeLinejoin: "round",
            "aria-hidden": true
          },
          reaction(burst.art, false) || art[burst.art || prompt]()
        ),
        h("span", null, caption),
        burst.total && !inline ? h("small", null, burst.step + "/" + burst.total) : null
      );
    };
  }

  // src/desk-art.js
  function createDeskArt(h) {
    const path = (d, fill = "none", props2 = {}) => h("path", { d, fill, ...props2 });
    const dot = (cx, cy, r, fill) => h("circle", { cx, cy, r, fill });
    const ink = "#25385a";
    const cream = "#fff7df";
    const coral = "#ff7357";
    const gold = "#ffc84e";
    const blue = "#6ebdff";
    const mint = "#65d5b0";
    const art = {
      coffee: () => [
        path("M40 27 Q55 24 52 34 Q51 41 41 41", cream),
        path("M12 25 H44 Q45 50 28 50 Q11 50 12 25Z", mint),
        path("M10 51 H49"),
        path("M24 33 Q21 29 19 33 Q18 36 24 40 Q30 36 29 33 Q27 29 24 33", cream),
        path("M21 19 C26 12 16 12 22 5 M30 20 C37 13 26 12 32 5 M39 19 Q44 16 39 11", "none", {
          className: "dshx-steam",
          stroke: "#dc8549"
        })
      ],
      lamp: () => [
        path("M10 51H44 M18 50L10 28L32 13", "none", { strokeWidth: 5 }),
        path("M29 28L20 51H58L47 22Z", gold, { stroke: "none", className: "dshx-light" }),
        dot(10, 28, 4, cream),
        dot(41, 25, 6, cream),
        path("M24 32 Q22 16 34 11 Q43 7 52 21 Z", coral)
      ],
      wrench: () => [
        path("M12 49L32 29 Q27 12 43 10L38 20L44 25L54 19Q53 36 38 35L20 55Q10 59 12 49Z", blue),
        dot(18, 50, 2, cream),
        path("M13 28L5 23 M20 24L18 15 M10 36H3", "none", { stroke: coral })
      ],
      buoy: () => [
        h("circle", { cx: 32, cy: 32, r: 22, strokeWidth: 16, stroke: ink }),
        h("circle", { cx: 32, cy: 32, r: 22, strokeWidth: 11, stroke: cream }),
        h("circle", {
          cx: 32,
          cy: 32,
          r: 22,
          strokeWidth: 11,
          stroke: coral,
          strokeDasharray: "17.28 17.28",
          strokeLinecap: "butt"
        })
      ],
      stop: () => [
        path(
          "M20 50L8 33Q6 25 13 27L20 34V14Q24 6 28 14V27V8Q32 1 36 8V27V12Q40 5 44 13V28V19Q48 12 52 19V38Q52 48 44 52V58H23V53Z",
          gold
        ),
        path("M22 34Q35 32 33 44 M14 16L8 10 M8 21L3 20")
      ],
      fish: () => [
        path("M18 31L4 20V45L18 35Q37 56 55 32Q37 10 18 31Z", coral),
        path("M34 26Q29 32 34 39L23 33Z", gold),
        dot(44, 31, 2, ink),
        dot(54, 16, 3, blue),
        dot(47, 8, 2, blue)
      ],
      bug: () => [
        path("M19 39L9 36 M20 45L10 49 M44 39L54 36 M44 45L54 49 M24 28L16 14 M40 28L48 14"),
        dot(16, 14, 3, gold),
        dot(48, 14, 3, gold),
        path("M16 53V37C16 15 48 15 48 37V53Z", coral),
        dot(26, 35, 4, cream),
        dot(38, 35, 4, cream),
        path("M29 44Q32 41 35 44 M8 53H56")
      ],
      firework: () => Array.from(
        { length: 16 },
        (_, i) => h(
          "g",
          { key: i, transform: "rotate(" + i * 22.5 + " 32 32)" },
          path(i % 2 ? "M32 17V12" : "M32 12V4", "none", {
            stroke: [coral, blue, mint, gold][i % 4],
            strokeWidth: 3.5
          })
        )
      )
    };
    return function DeskArt({ burst }) {
      const line = burst.lines.at(-1);
      const size = burst.unit * (burst.kind === "firework" ? 5 : 3.3);
      const room = burst.kind === "fish" ? 1.6 * size : 0.72 * size;
      const beside = line.right + 2 * room + 12 < window.innerWidth;
      const x = beside ? line.right + room + 10 : Math.max(room, Math.min(window.innerWidth - room, line.left + line.width / 2));
      const top = beside ? line.top + (line.height - size) / 2 + 3 : line.top > size * 1.5 ? line.top - size - 5 : line.top + line.height + 6;
      return h(
        "svg",
        {
          className: "dshx-art dshx-" + burst.kind,
          viewBox: "0 0 64 64",
          fill: "none",
          stroke: ink,
          strokeLinecap: "round",
          strokeLinejoin: "round",
          strokeWidth: 2.6,
          style: { left: x - size / 2, top, width: size, height: size },
          "aria-hidden": true
        },
        ...art[burst.kind]()
      );
    };
  }

  // src/effects.js
  var DURATION_MS = 700;
  function createEffects({ createElement: h, Fragment }) {
    const DeskArt = createDeskArt(h);
    const PromptArt = createPromptArt(h);
    const BUG_SVG = `
    <svg viewBox="0 0 48 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g class="dshc-legs dshc-legs-b" fill="none" stroke="#5a1c2e" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round">
        <path d="M16 22 12 27.5 6.5 29"/>
        <path d="M25 23 25.5 28 20 30"/>
        <path d="M33 22 35 27.5 40 29.5"/>
      </g>
      <path d="M4 20Q8 14.5 14 15 16 10 22 11.5 29 8.5 34 12.5 41 13.5 43 18.5 43.5 21.5 38 23.5 31 26 21 24.2 11 25 4 20Z" fill="#8f3045" stroke="#35101f" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M10 20.7Q20 23.6 32 21.5 36 20.7 38.5 19.2 30 21.7 20 20.7 14 20 10 18.5Z" fill="#c25a45"/>
      <path d="M13 14Q10 10 11 6 15 8.5 17 12Z" fill="#d89352" stroke="#35101f" stroke-width="1" stroke-linejoin="round"/>
      <path d="M18 12Q17 6.5 20.5 3.5 23 8 23.4 11.6Z" fill="#d89352" stroke="#35101f" stroke-width="1" stroke-linejoin="round"/>
      <path d="M25.5 11.4Q27 6.5 31 4.5 31 8.8 30 12.6Z" fill="#a13a47" stroke="#35101f" stroke-width="1" stroke-linejoin="round"/>
      <path d="M35 13Q41 12 44.5 15.5 46.5 18 44.8 20.5L48 23Q43.5 23.2 40 22.3 36 21 34 16.5Z" fill="#b84b40" stroke="#35101f" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M41.5 20Q45 21.2 46.7 24.5 43.5 23.8 40.2 22.3Z" fill="#d89352" stroke="#35101f" stroke-width=".9" stroke-linejoin="round"/>
      <path d="M41 15.4Q43.5 13.2 46.4 13.7 44 15.8 43.3 17.7Z" fill="#d89352" stroke="#35101f" stroke-width=".9" stroke-linejoin="round"/>
      <path d="M35.8 15.5Q38 14.6 39.7 16.3 37.8 17.8 35.6 17.1Z" fill="#ffe070"/>
      <circle cx="37.5" cy="16.2" r=".9" fill="#4a1a1c"/>
      <g class="dshc-legs dshc-legs-a" fill="none" stroke="#6a2334" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M18 22.5 15 27 10 29.5"/>
        <path d="M26 23 28 27.8 33 30"/>
        <path d="M34 22Q33.8 25.5 36.5 27.7L39 29"/>
      </g>
      <g fill="#e0a45c">
        <circle cx="6.5" cy="29" r=".9"/><circle cx="10" cy="29.5" r=".9"/>
        <circle cx="20" cy="30" r=".9"/><circle cx="33" cy="30" r=".9"/>
        <circle cx="40" cy="29.5" r=".9"/><circle cx="39" cy="29" r=".8"/>
      </g>
    </svg>`;
    function PointerArt() {
      return h(
        "svg",
        { viewBox: "0 0 16 20", "aria-hidden": "true", focusable: "false" },
        h("path", {
          d: "M0 0 0 17.1 4.8 12.8 8.4 19.9 11.5 18.4 8.1 11.4 14.4 10.8Z",
          fill: "currentColor"
        })
      );
    }
    function SteamArt() {
      return h(
        "svg",
        { viewBox: "0 0 12 20", "aria-hidden": "true", focusable: "false" },
        h("path", {
          d: "M6 18.5C10.5 15 1.5 11.5 6 7 8 5 6 2.5 4.5 1.5",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: "1.8",
          strokeLinecap: "round"
        })
      );
    }
    function SwarmEffect({ burst }) {
      return h(
        Fragment,
        null,
        burst.glyphs.map((glyph, index) => {
          const angle = (-154 + index * 51 + (index % 2 ? 17 : 0)) * Math.PI / 180;
          const distance = burst.unit * (2.6 + index * 3 % 4 * 0.32);
          const dx = Math.cos(angle) * distance;
          const dy = Math.sin(angle) * distance;
          const turn = (index % 3 - 1) * 12 + (index % 2 ? 16 : -16);
          const delay = index * 14;
          const color = "var(--dshc-swarm-" + index % 7 + ")";
          return h(
            Fragment,
            { key: glyph.x + ":" + index },
            h(
              "span",
              {
                className: "dshc-pointer",
                style: {
                  left: glyph.x + "px",
                  top: glyph.y + "px",
                  color,
                  "--dshc-dx": dx.toFixed(2) + "px",
                  "--dshc-dy": dy.toFixed(2) + "px",
                  "--dshc-turn": turn + "deg",
                  "--dshc-delay": delay + "ms"
                }
              },
              h(PointerArt)
            ),
            h("span", {
              className: "dshc-click-ring",
              style: {
                left: glyph.x + "px",
                top: glyph.y + "px",
                color,
                "--dshc-delay": delay + "ms"
              }
            })
          );
        })
      );
    }
    function ZergEffect({ burst }) {
      const glyphs = burst.glyphs;
      const spaceAt = burst.token.search(/\s/);
      const r = spaceAt - 1;
      const order = [r, 0, glyphs.length - 1, r + 1];
      const params = [
        { edge: -1, run: 1.45, lag: 0 },
        { edge: 1, run: 1.45, lag: 0.21 },
        { edge: 1, run: 0.8, lag: 0.06 },
        { edge: -1, run: 0.55, lag: 0.14 }
      ];
      return h(
        Fragment,
        null,
        order.map((glyphIndex, index) => {
          const glyph = glyphs[glyphIndex];
          if (!glyph) return null;
          const param = params[index];
          const style = {
            left: glyph.x + "px",
            top: glyph.y + "px",
            "--dshc-edge": String(param.edge),
            "--dshc-run": param.run + "em",
            "--dshc-lag": String(param.lag),
            "--dshc-flip": index % 2 === 0 ? "1" : "-1"
          };
          return h(
            "span",
            { key: index, className: "dshc-ling", style },
            h(
              "span",
              { className: "dshc-ling-run" },
              h("span", {
                className: "dshc-bug-art",
                dangerouslySetInnerHTML: { __html: BUG_SVG }
              })
            )
          );
        })
      );
    }
    function linesOf(burst) {
      return Array.isArray(burst.lines) && burst.lines.length > 0 ? burst.lines : [{ left: burst.left, top: burst.top, width: burst.width, height: burst.height }];
    }
    function MegacookEffect({ burst }) {
      const unit = burst.unit;
      const steamGlyph = burst.glyphs[Math.max(0, Math.min(burst.glyphs.length - 1, 6))] || burst.glyphs[burst.glyphs.length - 1] || {
        x: burst.left + burst.width,
        y: burst.top + burst.height / 2,
        top: burst.top,
        height: burst.height
      };
      const sparks = [];
      if (burst.glyphs.length > 0) {
        for (let index = 0; index < 14; index += 1) {
          const glyph = burst.glyphs[(index * 5 + 2) % burst.glyphs.length];
          const x = glyph.left + glyph.width * (0.18 + index * 37 % 62 / 100);
          const y = glyph.top + glyph.height * (0.16 + index * 13 % 46 / 100);
          const size = 2 + index * 7 % 5 * 0.48;
          sparks.push({
            index,
            x,
            y,
            size,
            delay: 10 + index * 11 % 8 * 10,
            driftX: (index * 17 % 21 - 10) * 0.14 * unit,
            driftY: -unit * (0.7 + index * 5 % 6 * 0.19),
            spin: (index % 2 ? 1 : -1) * (50 + index * 9 % 70),
            color: "var(--dshc-ember-" + index % 4 + ")",
            round: index % 4 !== 0
          });
        }
      }
      const wisps = [
        { tilt: -8, drift: -4 },
        { tilt: 2, drift: 1 },
        { tilt: 9, drift: 5 }
      ];
      const glowLines = linesOf(burst);
      return h(
        Fragment,
        null,
        glowLines.map(
          (line, index) => h("span", {
            key: "glow-" + index,
            className: "dshc-megacook-glow",
            style: {
              left: line.left - unit * 0.45 + "px",
              top: line.top - unit * 0.24 + "px",
              width: line.width + unit * 0.9 + "px",
              height: line.height + unit * 0.5 + "px"
            }
          })
        ),
        h(
          "span",
          {
            className: "dshc-steam",
            style: {
              left: steamGlyph.x + "px",
              top: steamGlyph.top - steamGlyph.height * 0.18 + "px"
            }
          },
          wisps.map(
            (wisp, index) => h(
              "span",
              {
                key: index,
                className: "dshc-steam-wisp",
                style: {
                  "--dshc-i": String(index),
                  "--dshc-tilt": wisp.tilt + "deg",
                  "--dshc-drift": wisp.drift + "px"
                }
              },
              h(SteamArt)
            )
          )
        ),
        sparks.map(
          (spark) => h("span", {
            key: spark.index,
            className: "dshc-spark",
            style: {
              left: spark.x + "px",
              top: spark.y + "px",
              width: spark.size + "px",
              height: spark.size + "px",
              color: spark.color,
              borderRadius: spark.round ? "50%" : "1px",
              "--dshc-delay": spark.delay + "ms",
              "--dshc-drift-x": spark.driftX.toFixed(2) + "px",
              "--dshc-drift-y": spark.driftY.toFixed(2) + "px",
              "--dshc-spin": spark.spin + "deg"
            }
          })
        )
      );
    }
    function TokensEffect({ burst }) {
      const unit = burst.unit;
      const coins = [];
      if (burst.glyphs.length > 0) {
        for (let index = 0; index < 16; index += 1) {
          const glyph = burst.glyphs[(index * 5 + 1) % burst.glyphs.length];
          coins.push({
            index,
            x: glyph.left + glyph.width * (0.12 + index * 37 % 76 / 100),
            y: glyph.top + glyph.height * (0.55 + index * 17 % 35 / 100),
            size: unit * (0.8 + index * 3 % 4 * 0.12),
            rise: -unit * (1.8 + index * 7 % 5 * 0.42),
            drift: (index * 13 % 17 - 8) * unit * 0.055,
            delay: index % 6 * 20,
            spin: (index % 2 ? 1 : -1) * (120 + index * 11 % 160)
          });
        }
      }
      return h(
        Fragment,
        null,
        linesOf(burst).map(
          (line, index) => h("span", {
            key: "token-glow-" + index,
            className: "dshc-tokens-glow",
            style: {
              left: line.left - unit * 0.38 + "px",
              top: line.top - unit * 0.2 + "px",
              width: line.width + unit * 0.76 + "px",
              height: line.height + unit * 0.45 + "px"
            }
          })
        ),
        coins.map(
          (coin) => h(
            "span",
            {
              key: coin.index,
              className: "dshc-coin-wrap",
              style: {
                left: coin.x + "px",
                top: coin.y + "px",
                width: coin.size + "px",
                height: coin.size + "px",
                "--dshc-dx": coin.drift.toFixed(2) + "px",
                "--dshc-rise": coin.rise.toFixed(2) + "px",
                "--dshc-delay": coin.delay + "ms",
                "--dshc-spin": coin.spin + "deg"
              }
            },
            h("span", { className: "dshc-coin" }, "T")
          )
        )
      );
    }
    function HallucinateEffect({ burst }) {
      const unit = burst.unit;
      const ghosts = [];
      if (burst.glyphs.length > 0) {
        for (let index = 0; index < 10; index += 1) {
          const anchor = burst.glyphs[(index * 3 + 1) % burst.glyphs.length];
          const candidate = burst.token[(index * 5 + 2) % burst.token.length];
          ghosts.push({
            index,
            char: /\s/.test(candidate) ? "?" : candidate,
            x: anchor.left + anchor.width * (0.12 + index * 29 % 76 / 100),
            y: anchor.top + anchor.height * (0.15 + index * 17 % 70 / 100),
            dx: (index * 13 % 19 - 9) * unit * 0.14,
            dy: -unit * (0.85 + index * 7 % 4 * 0.28),
            tilt: (index % 2 ? 1 : -1) * (8 + index * 3 % 14),
            delay: index % 5 * 24
          });
        }
      }
      return h(
        Fragment,
        null,
        linesOf(burst).map(
          (line, index) => h("span", {
            key: "hallu-glow-" + index,
            className: "dshc-hallucinate-glow",
            style: {
              left: line.left - unit * 0.55 + "px",
              top: line.top - unit * 0.32 + "px",
              width: line.width + unit * 1.1 + "px",
              height: line.height + unit * 0.64 + "px"
            }
          })
        ),
        ghosts.map(
          (ghost) => h(
            "span",
            {
              key: ghost.index,
              className: "dshc-ghost",
              style: {
                left: ghost.x + "px",
                top: ghost.y + "px",
                color: "var(--dshc-ghost-" + ghost.index % 5 + ")",
                "--dshc-dx": ghost.dx.toFixed(2) + "px",
                "--dshc-dy": ghost.dy.toFixed(2) + "px",
                "--dshc-tilt": ghost.tilt + "deg",
                "--dshc-delay": ghost.delay + "ms"
              }
            },
            ghost.char
          )
        )
      );
    }
    const ROCKET_SVG = `
    <svg viewBox="0 0 40 56" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g class="dshc-rocket-flame">
        <path d="M20 40C14 46 16 51 20 56 24 51 26 46 20 40Z" fill="#ff7a1a"/>
        <path d="M20 43C17.5 46 18 49.5 20 52 22 49.5 22.5 46 20 43Z" fill="#ffe27a"/>
      </g>
      <path d="M12.5 29C5 31 5 38.5 8.5 45L14 40Z" fill="#ff6b4a" stroke="#5b2b2f" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M27.5 29C35 31 35 38.5 31.5 45L26 40Z" fill="#ff6b4a" stroke="#5b2b2f" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M20 3C29 10 30.5 23 26 39L14 39C9.5 23 11 10 20 3Z" fill="#fff4df" stroke="#5b2b2f" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M20 3C23 6 25 9 26 12L14 12C15 9 17 6 20 3Z" fill="#ff6b4a" stroke="#5b2b2f" stroke-width="1.3" stroke-linejoin="round"/>
      <circle cx="20" cy="20" r="4.4" fill="#66d4ed" stroke="#5b2b2f" stroke-width="1.3"/>
      <path d="M15.7 35.5H24.3L25.3 39H14.7Z" fill="#d8c39f" stroke="#5b2b2f" stroke-width="1"/>
      <path d="M18 33.5C18 33.5 20 35 22 33.5" fill="none" stroke="#5b2b2f" stroke-width="1" stroke-linecap="round"/>
    </svg>`;
    function ShipEffect({ burst }) {
      const unit = burst.unit;
      const lastGlyph = burst.glyphs[burst.glyphs.length - 1] || {
        left: burst.left + burst.width - unit,
        top: burst.top,
        width: unit,
        height: burst.height
      };
      const rocketX = lastGlyph.left + lastGlyph.width * 0.55;
      const baseY = lastGlyph.top + lastGlyph.height * 0.25;
      const puffs = [
        { dx: -0.55, dy: 0.3, delay: 70, size: 0.8 },
        { dx: 0.35, dy: 0.32, delay: 95, size: 0.95 },
        { dx: -0.2, dy: 0.55, delay: 120, size: 1.1 },
        { dx: 0.62, dy: 0.6, delay: 140, size: 0.75 },
        { dx: -0.85, dy: 0.28, delay: 105, size: 0.7 }
      ];
      return h(
        Fragment,
        null,
        puffs.map(
          (puff, index) => h("span", {
            key: "puff-" + index,
            className: "dshc-puff",
            style: {
              left: rocketX + "px",
              top: baseY + "px",
              width: unit * puff.size + "px",
              height: unit * puff.size + "px",
              "--dshc-dx": (unit * puff.dx).toFixed(2) + "px",
              "--dshc-dy": (unit * puff.dy).toFixed(2) + "px",
              "--dshc-delay": puff.delay + "ms"
            }
          })
        ),
        h(
          "span",
          { className: "dshc-rocket", style: { left: rocketX + "px", top: baseY + "px" } },
          h("span", { className: "dshc-rocket-art", dangerouslySetInnerHTML: { __html: ROCKET_SVG } })
        )
      );
    }
    function WindowEffect({ burst }) {
      const unit = burst.unit;
      const line = linesOf(burst)[0];
      const width = unit * 11;
      const height = unit * 5.6;
      const gap = unit * 0.45;
      let top = burst.top - height - gap;
      if (top < 8) top = burst.top + burst.height + gap;
      top = Math.max(8, Math.min(top, window.innerHeight - height - 8));
      const left = Math.max(8, Math.min(line.left + line.width / 2 - width / 2, window.innerWidth - width - 8));
      return h(
        "span",
        {
          className: "dshc-mini-window",
          style: { left: left + "px", top: top + "px", width: width + "px", height: height + "px" }
        },
        h(
          "span",
          { className: "dshc-mini-titlebar" },
          h("span", { className: "dshc-mini-dot dshc-mini-dot-a" }),
          h("span", { className: "dshc-mini-dot dshc-mini-dot-b" }),
          h("span", { className: "dshc-mini-dot dshc-mini-dot-c" }),
          h("span", { className: "dshc-mini-alert" }, "!")
        ),
        h(
          "span",
          { className: "dshc-mini-body" },
          h("span", { className: "dshc-mini-line dshc-mini-line-a" }),
          h("span", { className: "dshc-mini-line dshc-mini-line-b" }),
          h("span", { className: "dshc-mini-progress" }, h("span", { className: "dshc-mini-progress-fill" }))
        )
      );
    }
    const BULB_SVG = `
    <svg viewBox="0 0 52 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g class="dshc-bulb-rays" fill="none" stroke="#f4ad1c" stroke-width="2.6" stroke-linecap="round">
        <path d="M26 1v6"/>
        <path d="M10 7l4 4"/>
        <path d="M42 7l-4 4"/>
        <path d="M3 26h6"/>
        <path d="M49 26h-6"/>
        <path d="M9 44l4-4"/>
        <path d="M43 44l-4-4"/>
      </g>
      <path d="M26 9C17 9 10 16 10 26 10 32 14 37 19 41V45H33V41C38 37 42 32 42 26 42 16 35 9 26 9Z" fill="#ffe27a" stroke="#6b4b12" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M20 26C22 23 24 23 26 26 27 29 30 30 32 27" fill="none" stroke="#d97706" stroke-width="1.8" stroke-linecap="round"/>
      <rect x="19" y="45" width="14" height="4" rx="1.5" fill="#b8a47c" stroke="#6b4b12" stroke-width="1.2"/>
      <rect x="20" y="50" width="12" height="4" rx="1.5" fill="#b8a47c" stroke="#6b4b12" stroke-width="1.2"/>
      <rect x="22" y="55" width="8" height="4" rx="1.5" fill="#b8a47c" stroke="#6b4b12" stroke-width="1.2"/>
      <path d="M20 17C22 13 25 12 29 12" fill="none" stroke="#fff7c2" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`;
    function EurekaEffect({ burst }) {
      const unit = burst.unit;
      const glyphs = burst.glyphs;
      const anchor = glyphs[Math.floor(glyphs.length / 2)] || {
        x: burst.left + burst.width / 2,
        top: burst.top,
        width: 0,
        height: burst.height
      };
      return h(
        Fragment,
        null,
        linesOf(burst).map(
          (line, index) => h("span", {
            key: "eureka-glow-" + index,
            className: "dshc-eureka-glow",
            style: {
              left: line.left - unit * 0.5 + "px",
              top: line.top - unit * 0.35 + "px",
              width: line.width + unit * 1 + "px",
              height: line.height + unit * 0.7 + "px"
            }
          })
        ),
        h(
          "span",
          { className: "dshc-bulb", style: { left: anchor.x + "px", top: anchor.top - unit * 0.1 + "px" } },
          h("span", { className: "dshc-bulb-art", dangerouslySetInnerHTML: { __html: BULB_SVG } })
        )
      );
    }
    const WHALE_SVG = `
    <svg viewBox="0 0 96 58" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g class="dshc-whale-spout" fill="none" stroke="#67d5f5" stroke-width="2.2" stroke-linecap="round">
        <path d="M38 18C36 11 34 8 31 4"/>
        <path d="M38 18C39 11 42 8 45 4"/>
        <circle cx="33" cy="5" r="1.5" fill="#67d5f5" stroke="none"/>
        <circle cx="44" cy="4" r="1.5" fill="#67d5f5" stroke="none"/>
      </g>
      <path d="M15 32C11 28 8 22 8 15 14 17 20 22 25 27Z" fill="#4a8ee8" stroke="#1c3e77" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M15 32C11 36 9 41 9 47 15 44 21 39 25 35Z" fill="#4a8ee8" stroke="#1c3e77" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M17 32C24 20 42 14 59 17 76 20 85 28 91 37 82 41 73 44 61 46 43 49 27 43 17 37Z" fill="#4a8ee8" stroke="#1c3e77" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M25 37C38 44 57 46 80 39 72 44 63 47 54 48 41 49 31 44 25 37Z" fill="#c7e8ff"/>
      <circle cx="76" cy="31" r="2" fill="#172546"/>
      <circle cx="76.8" cy="30.2" r=".7" fill="#ffffff"/>
      <circle cx="65" cy="35" r="2.8" fill="#ffb3cf" opacity=".68"/>
      <path d="M78 37C81 39 85 39 88 36" fill="none" stroke="#1c3e77" stroke-width="1.4" stroke-linecap="round"/>
      <g class="dshc-whale-bubbles" fill="none" stroke="#67d5f5" stroke-width="1.2" opacity=".85">
        <circle cx="14" cy="11" r="2.3"/>
        <circle cx="8" cy="5" r="1.5"/>
        <circle cx="19" cy="4" r="1.2"/>
      </g>
    </svg>`;
    function WhaleEffect({ burst }) {
      const unit = burst.unit;
      const lines = linesOf(burst);
      const line = lines[0];
      return h(
        Fragment,
        null,
        lines.map(
          (one, index) => h("span", {
            key: "whale-glow-" + index,
            className: "dshc-whale-glow",
            style: {
              left: one.left - unit * 0.5 + "px",
              top: one.top - unit * 0.35 + "px",
              width: one.width + unit * 1 + "px",
              height: one.height + unit * 0.7 + "px"
            }
          })
        ),
        h(
          "span",
          {
            className: "dshc-whale",
            style: {
              left: line.left - unit * 4.4 + "px",
              top: burst.top - unit * 1.55 + "px"
            }
          },
          h("span", { className: "dshc-whale-art", dangerouslySetInnerHTML: { __html: WHALE_SVG } })
        )
      );
    }
    function DejaEffect({ burst }) {
      const unit = burst.unit;
      const lines = linesOf(burst);
      const echoes = [];
      lines.forEach((line, lineIndex) => {
        for (let index = 0; index < 3; index += 1) {
          echoes.push(
            h("span", {
              key: "echo-" + lineIndex + "-" + index,
              className: "dshc-deja-echo",
              style: {
                left: line.left - unit * (0.28 + index * 0.14) + "px",
                top: line.top - unit * (0.18 + index * 0.1) + "px",
                width: line.width + unit * (0.56 + index * 0.28) + "px",
                height: line.height + unit * (0.36 + index * 0.2) + "px",
                "--dshc-delay": index * 70 + "ms",
                "--dshc-tilt": (index - 1) * 0.6 + "deg"
              }
            })
          );
        }
      });
      return h(
        Fragment,
        null,
        lines.map(
          (line, index) => h("span", {
            key: "deja-glow-" + index,
            className: "dshc-deja-glow",
            style: {
              left: line.left - unit * 0.45 + "px",
              top: line.top - unit * 0.25 + "px",
              width: line.width + unit * 0.9 + "px",
              height: line.height + unit * 0.5 + "px"
            }
          })
        ),
        echoes
      );
    }
    function PersonalEffect({ burst }) {
      const unit = burst.unit;
      const lines = linesOf(burst);
      const line = lines.at(-1);
      const width = (Array.from(burst.stamp || "").length + 2) * unit;
      const beside = line.right + width + 12 < window.innerWidth;
      const anchor = beside ? { x: line.right + width / 2 + 8, top: line.top + 1.9 * unit } : {
        x: Math.max(width / 2, Math.min(window.innerWidth - width / 2, line.left + line.width / 2)),
        top: line.top
      };
      return h(
        Fragment,
        null,
        lines.map(
          (line2, index) => h("span", {
            key: "personal-glow-" + index,
            className: "dshc-personal-glow",
            style: {
              left: line2.left - unit * 0.55 + "px",
              top: line2.top - unit * 0.35 + "px",
              width: line2.width + unit * 1.1 + "px",
              height: line2.height + unit * 0.7 + "px"
            }
          })
        ),
        h(
          "span",
          {
            className: "dshc-personal-badge",
            "data-tone": burst.tone || "classic",
            style: { left: anchor.x + "px", top: anchor.top - unit * 0.25 + "px" }
          },
          burst.stamp || "我的彩蛋"
        )
      );
    }
    function BurstView({ burst }) {
      let content;
      if (burst.kind === "prompt") content = h(PromptArt, { burst });
      else if (Object.values(CHINESE).includes(burst.kind)) content = h(DeskArt, { burst });
      else if (burst.kind === "swarm") content = h(SwarmEffect, { burst });
      else if (burst.kind === "zerg") content = h(ZergEffect, { burst });
      else if (burst.kind === "tokens") content = h(TokensEffect, { burst });
      else if (burst.kind === "hallucinate") content = h(HallucinateEffect, { burst });
      else if (burst.kind === "ship") content = h(ShipEffect, { burst });
      else if (burst.kind === "window") content = h(WindowEffect, { burst });
      else if (burst.kind === "eureka") content = h(EurekaEffect, { burst });
      else if (burst.kind === "whale") content = h(WhaleEffect, { burst });
      else if (burst.kind === "deja") content = h(DejaEffect, { burst });
      else if (burst.kind === "personal") content = h(PersonalEffect, { burst });
      else content = h(MegacookEffect, { burst });
      return h(
        "div",
        {
          className: "dshc-burst dshc-burst-" + burst.kind,
          style: { fontSize: burst.unit + "px", "--dshc-duration": (burst.duration || DURATION_MS) + "ms" }
        },
        content,
        burst.stamp && burst.kind !== "personal" ? h(PersonalEffect, { burst }) : null
      );
    }
    return BurstView;
  }

  // src/skits.css
  var skits_default = ".dshp-sticker small {\n  flex: none;\n  opacity: 0.72;\n  font: 600 10px/1.2 system-ui;\n}\n.dshw-outfits {\n  margin: 8px 0 12px;\n}\n.dshw-figure[data-skit] {\n  transform-origin: 50% 78%;\n  animation: dshw-tilt 1.7s ease-in-out;\n}\n.dshw-figure[data-skit='roll'] {\n  transform-origin: center;\n  animation: dshw-roll 1.3s cubic-bezier(0.54, -0.08, 0.38, 1.1);\n}\n.dshw-figure[data-skit='nod'],\n.dshw-figure[data-skit='study'] {\n  animation: dshw-nod 0.42s ease 3;\n}\n.dshw-figure[data-skit='shiver'],\n.dshw-figure[data-skit='polish'] {\n  animation: dshw-shiver 0.21s ease-in-out 7;\n}\n.dshw-figure[data-skit='duck'],\n.dshw-figure[data-skit='hideTool'] {\n  animation: dshw-duck 1.9s ease-in-out;\n}\n.dshw-figure[data-skit='hide'] {\n  animation: dshw-duck 2.35s ease-in-out;\n}\n.dshw-figure[data-skit='quit'],\n.dshw-figure[data-skit='rush'] {\n  animation: dshw-dash 1.9s ease-in-out;\n}\n.dshw-figure[data-skit='rock'],\n.dshw-figure[data-skit='fish'] {\n  animation: dshw-rock 0.95s ease-in-out 2;\n}\n.dshw-figure[data-skit='dive'] {\n  animation: dshw-dive 2s ease-in-out;\n}\n.dshw-figure[data-skit='surface'] {\n  animation: dshw-dive 2s ease-in-out reverse;\n}\n.dshw-figure[data-skit='launch'],\n.dshw-figure[data-skit='hands'] {\n  animation: dshw-jet 1.5s ease;\n}\n.dshw-figure[data-skit='echo'] {\n  animation: dshw-echo 2.2s ease;\n}\n@keyframes dshw-roll {\n  to {\n    transform: rotate(-360deg);\n  }\n}\n@keyframes dshw-nod {\n  48% {\n    transform: scale(1.02, 0.85) rotate(4deg);\n  }\n}\n@keyframes dshw-tilt {\n  25%,\n  70% {\n    transform: rotate(-15deg);\n  }\n  40% {\n    transform: rotate(-10deg);\n  }\n}\n@keyframes dshw-rock {\n  25% {\n    transform: translateY(-6%) rotate(9deg);\n  }\n  75% {\n    transform: rotate(-9deg);\n  }\n}\n@keyframes dshw-shiver {\n  25% {\n    transform: translateX(4%) rotate(3deg);\n  }\n  75% {\n    transform: translateX(-4%) rotate(-3deg);\n  }\n}\n@keyframes dshw-duck {\n  18%,\n  80% {\n    transform: translateY(8%) scale(0.95, 0.8);\n  }\n}\n@keyframes dshw-dash {\n  20% {\n    transform: rotate(8deg);\n  }\n  50%,\n  68% {\n    transform: translate(-40%, -8%) rotate(-16deg) scale(0.82);\n  }\n}\n@keyframes dshw-dive {\n  20% {\n    transform: translateY(-10%) rotate(-6deg);\n  }\n  50%,\n  76% {\n    transform: translateY(11%) rotate(6deg) scale(0.79);\n  }\n}\n@keyframes dshw-jet {\n  18% {\n    transform: scale(1.05, 0.78);\n  }\n  42% {\n    transform: translateY(-46%) scale(0.94, 1.06);\n  }\n  75% {\n    transform: scale(1.05, 0.9);\n  }\n}\n@keyframes dshw-echo {\n  32%,\n  70% {\n    filter: drop-shadow(-17px 1px 0 #3399ff75) drop-shadow(18px -2px 0 #9168e591);\n    transform: scale(0.84);\n  }\n}\n@media (prefers-reduced-motion: reduce) {\n  .dshw-figure[data-skit] {\n    animation: none !important;\n  }\n}\n";

  // src/reactions.css
  var reactions_default = "/* Shared, independent moving parts. The buddy uses its own outfit layer. */\n.dshp-sticker .dshr,\n.dshp-sticker :where(.dshr) g { animation: none; }\n.dshr g, .dshw-figure [data-costume] > g {\n  transform-box: fill-box;\n  transform-origin: center;\n}\n.dshw-figure[data-skit] .dshw-accents { overflow: visible; }\n.dshw-figure[data-skit] .dshw-float { animation: none; }\n.dshw-figure[data-skit] .dshr { filter: drop-shadow(0 1px 0 #ffffffcf); }\n.dshr .dshr-twinkle { animation: dshr-star .75s ease-in-out 3; }\n@keyframes dshr-star {\n  0%, 100% { transform: scale(.65) rotate(-18deg); }\n  55% { transform: scale(1.18) rotate(15deg); }\n}\n\n/* The keyboard travels farther than the whale. The two fins alternate. */\n.dshw-figure[data-skit='takeKeys'],\n.dshw-figure[data-skit='returnKeys'] { animation: dshr-reach 2s ease-in-out; }\n.dshr .dshr-takeKeys { animation: dshr-catch 1.35s cubic-bezier(.22,.75,.26,1.2); }\n.dshr .dshr-returnKeys { animation: dshr-return 2.05s ease-in-out; }\n.dshr .dshr-tapL, .dshr .dshr-tapR { animation: dshr-type .24s ease-in-out 9; }\n.dshr .dshr-tapR { animation-delay: .12s; }\n.dshr .dshr-smokeKeys { animation: dshr-rattle .14s ease-in-out 14; }\n.dshr .dshr-steam { animation: dshr-steam .74s .14s ease-out 3 both; }\n.dshw-figure[data-skit='tapKeys'] { animation: dshw-nod .5s ease 4; }\n.dshw-figure[data-skit='smokeKeys'] { animation: dshr-lift 2.3s ease-in-out; }\n@keyframes dshr-reach {\n  22%, 43% { transform: translateX(-12%) rotate(-10deg); }\n  61% { transform: translateX(6%) rotate(6deg) scale(1.04,.95); }\n  78% { transform: rotate(-3deg); }\n}\n@keyframes dshr-catch {\n  from { transform: translate(-65%, -16%) rotate(-19deg); opacity: .12; }\n  44% { transform: translate(9%, 5%) rotate(6deg); opacity: 1; }\n  70% { transform: translateY(-9%) rotate(-3deg); }\n}\n@keyframes dshr-return {\n  20%, 47% { transform: translate(-28%, 5%) rotate(-8deg); }\n  61% { transform: translate(13%, -18%) rotate(9deg); }\n  74% { transform: translate(-3%, 3%); }\n  86% { transform: translateY(-6%); }\n}\n@keyframes dshr-type {\n  40% { transform: translateY(-45%) rotate(11deg); }\n  72% { transform: translateY(9%) scale(1.1,.9); }\n}\n@keyframes dshr-steam {\n  0%, 100% { opacity: 0; }\n  from { transform: translateY(33%) scale(.5); }\n  35% { opacity: 1; }\n  to { transform: translate(4%, -42%) scale(1.1); }\n}\n@keyframes dshr-rattle {\n  25% { transform: translate(-2%,-3%) rotate(-2deg); }\n  75% { transform: translate(2%,2%) rotate(2deg); }\n}\n@keyframes dshr-lift {\n  12% { transform: scale(1.1,.83); }\n  32%, 60% { transform: translateY(-24%) rotate(7deg); }\n  39%, 68% { transform: translateY(-19%) rotate(-6deg); }\n  79% { transform: scale(1.1,.83); }\n  87% { transform: translateY(-6%); }\n}\n\n/* Brake first, then let the helmet slide past and bounce back. */\n.dshw-figure:is([data-skit='brake'],[data-skit='skid']) { animation: dshr-brake 2s ease-in-out; }\n.dshw-figure:is([data-skit='brake'],[data-skit='skid']) [data-costume='hardhat'] > g,\n.dshr .dshr-slide { animation: dshr-slide 2.05s ease-in-out; }\n.dshw-figure[data-skit='skid'] .dshw-tail { animation: dshr-tail 1.85s ease-out; }\n.dshr .dshr-dust { animation: dshr-dust .78s .31s ease-out 2 both; }\n.dshr .dshr-streak { animation: dshr-streak .56s ease-out 2 both; }\n.dshw-figure[data-skit='park'] { animation: dshr-weight 1.8s ease-in-out; }\n.dshr .dshr-drop { animation: dshr-anchor 1.6s ease-in both; }\n@keyframes dshr-brake {\n  0% { transform: translateX(18%) rotate(-5deg); }\n  22% { transform: translateX(-17%) rotate(-14deg) scale(.87,1.11); }\n  35% { transform: translateX(-6%) rotate(8deg) scale(1.06,.91); }\n  51%, 66% { transform: rotate(-5deg); }\n  83% { transform: scale(1.05,.91); }\n}\n@keyframes dshr-slide {\n  0%, 20% { transform: none; }\n  43% { transform: translate(-59%, -24%) rotate(-30deg); }\n  57% { transform: translate(-52%, 2%) rotate(-25deg); }\n  69% { transform: translate(-14%, -64%) rotate(13deg); }\n  81% { transform: translate(6%, 8%) rotate(3deg); }\n  90% { transform: translateY(-16%); }\n}\n@keyframes dshr-tail {\n  26% { transform: rotate(-46deg); }\n  45% { transform: rotate(31deg); }\n  62% { transform: rotate(-17deg); }\n  75% { transform: rotate(9deg); }\n}\n@keyframes dshr-dust {\n  from { opacity: 0; transform: translateX(-19%) scale(.2); }\n  38% { opacity: 1; }\n  to { opacity: 0; transform: translateX(28%) scale(1.12); }\n}\n@keyframes dshr-streak {\n  0%, 100% { opacity: 0; }\n  from { transform: translateX(-17%); }\n  44% { opacity: 1; }\n  to { transform: translateX(11%); }\n}\n@keyframes dshr-weight {\n  20% { transform: translateY(-10%); }\n  46% { transform: translateY(9%) scale(1.08,.78); }\n  62% { transform: translateY(-6%) rotate(-5deg); }\n  78% { transform: scale(1.03,.95); }\n}\n@keyframes dshr-anchor {\n  from { transform: translateY(-68%) rotate(28deg); opacity: 0; }\n  29% { opacity: 1; }\n  47%, 78% { transform: translateY(5%); }\n  64% { transform: translateY(-15%) rotate(-10deg); }\n}\n\n/* Correction: the fishing reel winds up, the line goes taut, then springs back. */\n.dshw-figure[data-skit='tug'] { animation: dshr-tug 2.15s cubic-bezier(.42,0,.33,1); }\n.dshr .dshr-string { transform-origin: right center; animation: dshr-pull 2.15s ease-in-out; }\n.dshr .dshr-spool { animation: dshr-reel 1.24s .38s ease-in-out; }\n.dshw-figure[data-skit='rewind'] { animation: dshr-back .97s ease 2; }\n.dshr .dshr-rewind { animation: dshr-back .49s ease 4; }\n.dshw-figure[data-skit='pin'] { animation: dshr-weight 1.65s ease-in-out; }\n.dshr .dshr-pinDown { animation: dshr-anchor 1.45s ease-in; }\n@keyframes dshr-tug {\n  29% { transform: translateX(-31%) rotate(-12deg); }\n  38% { transform: translateX(-30%) scaleX(1.08); }\n  54% { transform: translateX(14%) rotate(14deg) scale(.9,1.08); }\n  68% { transform: translateX(-7%) rotate(-7deg); }\n  79% { transform: translateX(3%) rotate(4deg); }\n}\n@keyframes dshr-pull {\n  28%, 38% { transform: scale(1.55,.26); }\n  54% { transform: scale(.56,1.21); }\n  68% { transform: scale(1.12,.7); }\n}\n@keyframes dshr-reel { to { transform: rotate(720deg); } }\n@keyframes dshr-back {\n  42% { transform: translateX(-18%) skewX(10deg); }\n  76% { transform: translateX(7%) rotate(-4deg); }\n}\n\n/* A nod, a glance and a very unreliable sense of north. */\n.dshw-figure:is([data-skit='compass'],[data-skit='map']) { animation: dshw-nod .46s ease 4; }\n.dshr .dshr-needle { animation: dshr-needle 1.9s ease-in-out; }\n.dshr .dshr-sway, .dshr .dshr-lantern { transform-origin: 50% 8%; animation: dshr-sway 1.14s ease-in-out 2; }\n.dshr .dshr-unroll { animation: dshr-unroll .54s ease-out both; }\n.dshr .dshr-south { transform: rotate(180deg); }\n.dshr .dshr-north { animation: dshr-north 1.19s .45s ease-in-out both; }\n.dshr .dshr-lost { animation: dshr-lost 1.86s .25s ease-in-out both; }\n.dshw-figure[data-skit='turnMap'] { animation: dshr-look 2.15s ease-in-out; }\n.dshw-figure[data-skit='lost'] { animation: dshw-shiver .22s 1.22s ease 4; }\n@keyframes dshr-needle {\n  29% { transform: rotate(-64deg); }\n  66% { transform: rotate(393deg); }\n  81% { transform: rotate(349deg); }\n  to { transform: rotate(360deg); }\n}\n@keyframes dshr-sway {\n  23% { transform: rotate(15deg); }\n  71% { transform: rotate(-13deg); }\n}\n@keyframes dshr-unroll {\n  from { transform: translateY(19%) scale(.16,.76); }\n  70% { transform: scale(1.06,.93); }\n}\n@keyframes dshr-north {\n  from { transform: rotate(180deg); }\n  66% { transform: rotate(-13deg); }\n  83% { transform: rotate(7deg); }\n}\n@keyframes dshr-lost {\n  21% { transform: rotate(16deg); }\n  47% { transform: rotate(-17deg); }\n  77% { transform: rotate(201deg); }\n  to { transform: rotate(180deg); }\n}\n@keyframes dshr-look {\n  22% { transform: rotate(-12deg); }\n  50%, 68% { transform: rotate(14deg) translateY(-6%); }\n}\n\n/* A whole explanation, a folded scrap, a paper fish, one dot, three dots. */\n.dshw-figure:is([data-skit='squeeze'],[data-skit='fold']) { animation: dshr-squish 1.9s ease-in-out; }\n.dshr .dshr-formula { animation: dshr-formula 1.65s ease-in-out both; }\n.dshr .dshr-fullStop { opacity: 0; animation: dshr-reveal .52s 1.14s ease-out forwards; }\n.dshr .dshr-foldUp { transform-origin: top center; animation: dshr-fold 1.65s ease-in-out both; }\n.dshr .dshr-paperFish { animation: dshr-swim 1.92s ease-in-out; }\n.dshw-figure[data-skit='origami'] { animation: dshw-rock 1.05s ease-in-out 2; }\n.dshr .dshr-bounce, .dshw-figure[data-skit='period'] { animation: dshr-weight 1.34s ease-in-out; }\n.dshr .dshr-pop1, .dshr .dshr-pop2, .dshr .dshr-pop3 { animation: dshr-reveal .47s ease-out backwards; }\n.dshr .dshr-pop2 { animation-delay: .44s; }\n.dshr .dshr-pop3 { animation-delay: .88s; }\n@keyframes dshr-squish {\n  17% { transform: scale(.89,1.09); }\n  43%, 58% { transform: scale(1.13,.78); }\n  73% { transform: scale(.93,1.08); }\n}\n@keyframes dshr-formula {\n  33% { transform: scale(1.04,.97); }\n  64% { transform: scale(.19,.7); opacity: 1; }\n  76%, 100% { transform: scale(.1); opacity: 0; }\n}\n@keyframes dshr-reveal {\n  from { opacity: 0; transform: scale(.2); }\n  70% { opacity: 1; transform: scale(1.26); }\n  to { opacity: 1; transform: scale(1); }\n}\n@keyframes dshr-fold {\n  24% { transform: scaleY(.97); }\n  70%, 100% { transform: scaleY(-1); }\n}\n@keyframes dshr-swim {\n  24% { transform: translate(-18%, -15%) rotate(10deg); }\n  49% { transform: translate(-7%, 6%) rotate(-8deg) scaleX(-1); }\n  74% { transform: translate(19%, -15%) scaleX(-1); }\n}\n\n/* Soft landing. No bounce or flashing when the user takes over. */\n.dshw-figure:is([data-skit='torch'],[data-skit='trace'],[data-skit='lightStar']) {\n  animation: dshr-close 2.36s ease-in-out;\n}\n.dshr .dshr-lamp, .dshr .dshr-sweep { transform-origin: 84% 83%; animation: dshr-light 2.3s ease-in-out; }\n.dshr .dshr-sweep { animation: dshr-search 2.28s ease-in-out; }\n.dshr .dshr-beam { animation: dshr-glow 2.35s ease-in-out both; }\n@keyframes dshr-close {\n  38%, 74% { transform: translate(-12%, -3%) rotate(-6deg); }\n}\n@keyframes dshr-light {\n  0%, 10% { transform: translate(15%,10%) rotate(-43deg); }\n  42%, 76% { transform: rotate(8deg); }\n}\n@keyframes dshr-search {\n  23%, 72% { transform: rotate(-20deg); }\n  49% { transform: rotate(21deg); }\n}\n@keyframes dshr-glow {\n  0%, 22% { opacity: 0; }\n  39%, 83% { opacity: 1; }\n  to { opacity: .3; }\n}\n@media (prefers-reduced-motion: reduce) {\n  .dshr, .dshr g { animation: none !important; }\n}\n";

  // src/prompts.js
  var PROMPTS = [
    { key: "hello", words: ["你好", "你好啊", "你好呀", "您好"], lines: ["你好，冒个泡", "今天也在呀"] },
    { key: "identity", words: ["你是谁", "你叫什么名字"], lines: ["我是你的搭档", "小鲸鱼，来报到"] },
    {
      key: "go",
      words: ["继续", "请继续", "继续写", "请继续写", "接着写", "继续吧"],
      lines: ["小船接着开", "下一站，深海"]
    },
    {
      key: "again",
      words: ["换一个", "再换一个", "再换一篇", "重新生成", "再来一个"],
      lines: ["再翻一张", "换条航线"]
    },
    { key: "thanks", words: ["谢谢你", "谢谢", "多谢", "非常感谢"], lines: ["收到一颗心", "不客气呀"] },
    {
      key: "write",
      words: ["帮我写", "写一篇", "写一个", "请写一篇", "请写一个", "请帮我写", "可以帮我写", "写一段"],
      opening: true,
      lines: ["笔尖有浪花", "墨水加满"]
    },
    {
      key: "han",
      words: ["用中文", "说中文", "请用中文", "中文交流", "中文", "请说中文"],
      opening: true,
      lines: ["中文频道", "字里有海"]
    },
    { key: "why", words: ["为什么", "请问为什么"], opening: true, lines: ["灵光一闪", "往深处想想"] },
    { key: "help", words: ["请帮我", "可以帮我"], opening: true, lines: ["搭把鳍", "我来搭把手"] },
    {
      key: "book",
      words: ["什么是", "介绍一下", "请介绍一下", "请问什么是"],
      opening: true,
      lines: ["翻开小百科", "潜入知识海"]
    },
    {
      key: "role",
      words: ["假设你是", "假如你是", "你是一名", "你是一个"],
      opening: true,
      lines: ["好戏开场", "角色就位"]
    },
    {
      key: "translate",
      words: ["中文翻译", "翻译成中文", "翻译成英文", "帮我翻译", "请帮我翻译", "翻译一下", "请翻译", "翻译"],
      opening: true,
      lines: ["换个说法", "跨海传话"]
    },
    { key: "cat", words: ["你可以变成猫娘吗"], hidden: true, lines: ["喵？我是鲸呀", "借了两只猫耳"] }
  ];
  var variants = new Map(
    [
      "誰谁",
      "麼么",
      "繼继",
      "續续",
      "請请",
      "寫写",
      "個个",
      "換换",
      "來来",
      "謝谢",
      "幫帮",
      "說说",
      "為为",
      "爲为",
      "問问",
      "紹绍",
      "設设",
      "譯译",
      "嗎吗",
      "變变",
      "貓猫",
      "誤误",
      "發发",
      "別别",
      "著着",
      "確确",
      "認认",
      "後后",
      "潛潜",
      "點点",
      "進进",
      "錯错",
      "報报",
      "動动",
      "碼码",
      "滾滚",
      "刪删",
      "庫库",
      "還还",
      "優优",
      "簡简",
      "單单",
      "產产",
      "覺觉",
      "闆板",
      "這这",
      "應应",
      "過过",
      "話话",
      "讓让",
      "給给",
      "該该",
      "沒没",
      "須须"
    ].map((pair) => [pair[0], pair[1]])
  );
  var standalone = /* @__PURE__ */ new Set(["中文", "说中文", "中文交流", "请说中文"]);
  var expressions = PROMPTS.flatMap((group) => group.words.map((word) => ({ word, group }))).sort(
    (a, b) => b.word.length - a.word.length
  );
  var ending = /[。！？!?,.，…~～：:、；;]+$/u;
  var runs = Object.entries(stories).map(([key, story]) => {
    const words = key === "go" ? PROMPTS.find((p) => p.key === key).words : storyWords(key);
    const form = "(?:" + [...words].sort((a, b) => b.length - a.length).join("|") + ")";
    const repeats = new RegExp(form + "(?:[\\s，。！？：；、…～,.!?:;~]*" + form + ")*", "gu");
    return { key, match: story.match, repeats, word: new RegExp(form, "gu") };
  });
  function isHandoff(text2, start, end) {
    const before = text2.slice(0, start).trimEnd();
    const after = text2.slice(end);
    if (/[\w./\\=]$/u.test(before) || /^[\w./\\=]/u.test(after)) return false;
    if (/(?:不|没|别|无需|无须|禁止|不用|不需要|不要|不想|不该|不必|不希望|不是|没有)(?:再|让|由|请|是|交给|需要|叫|要|想|能|用|给|就|该|得|劳烦|\s)*$/u.test(before)) return false;
    if (before && after && !/[，。！？：；、…,.!?:;~\s是由让请给该归交到次就]$/u.test(text2[start - 1])) return false;
    return !/^[饭菜梦客人秀题]/u.test(after);
  }
  function storyRun(text2) {
    if (/[\x60“”「」『』"'《》<>]|https?:\/\/|=>/u.test(text2)) return null;
    let first = null;
    for (const { key, match, repeats, word } of runs) {
      for (const found of text2.matchAll(repeats)) {
        const start = found.index;
        const end = start + found[0].length;
        if (!match && (start || end !== text2.length)) continue;
        if (match === "opening" && start) continue;
        if (match === "ending" && end !== text2.length) continue;
        if (match === "handoff" && !isHandoff(text2, start, end)) continue;
        if (first && first.start <= start) break;
        const copies = found[0].match(word);
        first = { prompt: key, start, length: copies[0].length, count: copies.length };
        if (!start) return first;
        break;
      }
    }
    return first;
  }
  function promptAtDraft(text2) {
    if (text2.length > 160 || /[\r\n\uFFFC]/.test(text2)) return null;
    const plain = text2.trim().replace(ending, "").trimEnd();
    if (!plain) return null;
    const beginning = Array.from(plain, (c) => variants.get(c) || c).join("");
    const exact = skitKey(beginning);
    const story = exact ? null : storyRun(beginning);
    if (exact || story)
      return {
        kind: "prompt",
        prompt: exact || story.prompt,
        start: text2.length - text2.trimStart().length + (story?.start || 0),
        token: story ? plain.slice(story.start, story.start + story.length) : plain,
        more: !!story && story.start + story.length < plain.length,
        count: story?.count || (Object.hasOwn(stories, exact) ? 1 : void 0)
      };
    for (const { word, group } of expressions) {
      if (!beginning.startsWith(word)) continue;
      const more = plain.length > word.length;
      if (more && (!group.opening || standalone.has(word))) continue;
      return {
        kind: "prompt",
        prompt: group.key,
        start: text2.length - text2.trimStart().length,
        token: plain.slice(0, word.length),
        more
      };
    }
    return null;
  }
  function composerHit(text2, settings) {
    const old = triggerAtEnd(text2, settings.customTrigger, settings.packs);
    if (!settings.promptEggs || old && old.kind !== "bug") return old;
    const hit = promptAtDraft(text2);
    if (!hit || old && hit.prompt !== "crash") return old;
    if (hit.prompt === "crash") {
      const override = triggerAtEnd(hit.token, settings.customTrigger, settings.packs, {});
      return override ? hit.token === text2 ? override : null : hit;
    }
    return triggerAtEnd(hit.token, settings.customTrigger, settings.packs) ? old : hit;
  }
  var openings = new Set(PROMPTS.filter((group) => group.opening).map((group) => group.key));
  function promptDelay(hit) {
    if (hit.count > 1) return 90;
    const match = stories[hit.prompt]?.match;
    return hit.more || openings.has(hit.prompt) || match === "opening" || match === "handoff" ? 155 : 90;
  }
  function promptLine(key, random = Math.random) {
    const lines = PROMPTS.find((group) => group.key === key)?.lines;
    return lines?.[Math.floor(random() * lines.length)] || "";
  }

  // src/prompts.css
  var prompts_default = ".dshp-sticker {\n  position: absolute;\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  box-sizing: border-box;\n  height: 38px;\n  padding: 0 12px 0 4px;\n  border-radius: 20px 20px 20px 6px;\n  border: 1px solid #9ec5ee;\n  background: linear-gradient(120deg, #e2f4ff, #fffdfa);\n  box-shadow:\n    0 3px 10px #15437c26,\n    inset 0 1px 0 #fff;\n  color: #174476;\n  font:\n    700 13px/1.3 'Segoe UI',\n    'Microsoft Yahei',\n    sans-serif;\n  white-space: nowrap;\n  transform-origin: 10px 80%;\n  animation: dshp-arrive var(--dshc-duration) ease-out both;\n}\nbody[data-ds-dark-theme] .dshp-sticker {\n  background: linear-gradient(110deg, #193453, #243453);\n  color: #deefff;\n  border-color: #5585af;\n  box-shadow: 0 3px 12px #08193555;\n}\n.dshp-sticker svg {\n  width: 36px;\n  height: 36px;\n  overflow: visible;\n  flex: none;\n}\n.dshp-sticker span {\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.dshp-sticker g {\n  transform-box: fill-box;\n  transform-origin: center;\n  animation: dshp-rock 0.64s ease-in-out 2;\n}\n.dshp-sticker .dshp-sail {\n  animation: dshp-sail 1.38s ease-in-out both;\n}\n.dshp-sticker .dshp-float {\n  animation: dshp-float 0.7s ease-in-out 2;\n}\n.dshp-sticker .dshp-flip,\n.dshp-sticker .dshp-page {\n  animation: dshp-turn 0.89s 0.16s ease-in-out both;\n  transform-origin: 20% center;\n}\n.dshp-sticker .dshp-page {\n  transform-origin: left center;\n}\n.dshp-sticker .dshp-scribble {\n  animation: dshp-write 0.4s ease-in-out 3;\n}\n.dshp-sticker .dshp-shine {\n  animation: dshp-shine 0.66s 0.12s ease-out 2 both;\n}\n.dshp-sticker .dshp-press {\n  animation: dshp-press 0.75s 0.12s cubic-bezier(0.62, 0.05, 0.34, 0.98) both;\n}\n@keyframes dshp-arrive {\n  0% {\n    opacity: 0;\n    transform: translateY(4px) scale(0.88);\n  }\n  4% {\n    opacity: 1;\n  }\n  7% {\n    transform: scale(1.03);\n  }\n  13%,\n  78% {\n    opacity: 1;\n    transform: none;\n  }\n  100% {\n    opacity: 0;\n    transform: translateY(-8px) scale(0.95);\n  }\n}\n@keyframes dshp-rock {\n  0%,\n  100% {\n    transform: rotate(-7deg);\n  }\n  50% {\n    transform: rotate(7deg) translateY(-1px);\n  }\n}\n@keyframes dshp-sail {\n  0% {\n    transform: translateX(-5px) rotate(-10deg);\n  }\n  52% {\n    transform: translateY(-3px) rotate(8deg);\n  }\n  100% {\n    transform: translateX(5px) rotate(-6deg);\n  }\n}\n@keyframes dshp-float {\n  50% {\n    transform: translateY(-6px) rotate(6deg);\n  }\n}\n@keyframes dshp-turn {\n  0%,\n  100% {\n    transform: scaleX(1);\n  }\n  46% {\n    transform: scaleX(-0.92) rotate(-8deg);\n  }\n}\n@keyframes dshp-write {\n  0%,\n  100% {\n    transform: translate(-3px, 1px);\n  }\n  45% {\n    transform: translate(4px, -3px) rotate(8deg);\n  }\n}\n@keyframes dshp-shine {\n  0%,\n  100% {\n    opacity: 0.1;\n    transform: scale(0.84);\n  }\n  50% {\n    opacity: 1;\n    transform: scale(1.08);\n  }\n}\n@keyframes dshp-press {\n  0%,\n  100% {\n    transform: translateY(-3px) rotate(9deg);\n  }\n  60% {\n    transform: translateY(4px) scaleY(0.94);\n  }\n}\n@media (prefers-reduced-motion: reduce) {\n  .dshp-sticker,\n  .dshp-sticker g {\n    animation: none !important;\n  }\n}\n.dshg-packs .dshp-prompts {\n  margin: 14px 0;\n  padding: 10px 12px 4px;\n  border: 1px solid var(--g-line);\n  border-radius: 12px;\n  background: var(--g-soft);\n}\n.dshp-prompts .dshg-card-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n}\n.dshp-prompts .dshg-details {\n  margin-top: 8px;\n}\n.dshp-prompts .dshg-details summary {\n  padding: 7px 0;\n}\n.dshg-packs .dshp-prompts .dshg-pack-effect strong {\n  flex-basis: 32%;\n}\n.dshg-packs .dshp-prompts .dshg-pack-effect {\n  align-items: center;\n}\n.dshg-packs .dshp-prompts .dshg-pack-effect span:nth-child(2) {\n  flex: 1;\n}\n\n.dshp-prompts .dshg-pack-effect[data-playing='true'] .dshg-row-hint {\n  visibility: hidden;\n}\n\n/* Keep the active cast in sight while browsing the longer skit list. */\n.dshg-panel[data-page='packs']:has(.dshp-skits[open]) {\n  height: min(754px, calc(100dvh - 24px));\n}\n.dshp-skits {\n  --theater-height: clamp(144px, 23vh, 172px);\n}\n.dsht-pin {\n  position: sticky;\n  top: 0;\n  z-index: 2;\n  padding-block: 5px;\n  background: linear-gradient(var(--g-soft), var(--g-soft)), var(--dsw-alias-bg-layer-1, #fff);\n}\n.dsht-stage {\n  display: grid;\n  grid-template-columns: 42% minmax(0, 1fr);\n  gap: 4px;\n  padding: 0 10px 0 4px;\n  box-sizing: border-box;\n  height: var(--theater-height);\n  overflow: hidden;\n  align-items: center;\n  border-radius: 13px;\n  border: 1px solid var(--g-line);\n  background:\n    radial-gradient(ellipse 81% 32% at 22% 116%, #5cd5d447 99%, transparent 100%),\n    radial-gradient(ellipse 70% 38% at 98% 115%, #509fff20 99%, transparent 100%),\n    radial-gradient(circle at 10% 19%, #fff9 0 3px, transparent 4px),\n    radial-gradient(circle at 14% 12%, #fff9 0 1px, transparent 2px),\n    linear-gradient(135deg, #d9f0ff, #f5fbff);\n}\nbody[data-ds-dark-theme] .dsht-stage {\n  background:\n    radial-gradient(ellipse 80% 32% at 22% 116%, #4cd7c42b 99%, transparent 100%),\n    radial-gradient(ellipse 70% 38% at 98% 115%, #4798e826 99%, transparent 100%),\n    linear-gradient(135deg, #153552, #1b2b43);\n  color: #e1efff;\n}\n.dsht-actor {\n  display: flex;\n  justify-self: center;\n  width: min(81%, calc(var(--theater-height) - 40px));\n  aspect-ratio: 1;\n}\n.dsht-stage:is([data-show='delegate'], [data-show='wait'], [data-show='correct']) .dsht-actor {\n  width: min(74%, calc(var(--theater-height) - 57px));\n  translate: 7% 0;\n}\n.dsht-actor:has([data-skit='launch'], [data-skit='hands']) {\n  width: min(78%, calc(var(--theater-height) * .64));\n  translate: 0 17%;\n}\n.dsht-actor:has([data-skit='quit'], [data-skit='rush']) {\n  translate: 9% 0;\n}\n.dsht-script {\n  min-width: 0;\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  gap: 6px;\n}\n.dsht-title, .dsht-controls, .dsht-line {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n}\n.dsht-title {\n  justify-content: space-between;\n  font-size: 14px;\n  line-height: 20px;\n}\n.dsht-title span {\n  color: var(--g-blue);\n  font-size: 12px;\n  font-weight: 600;\n  white-space: nowrap;\n  font-variant-numeric: tabular-nums;\n}\n.dsht-line {\n  font-size: 13px;\n  min-height: 50px;\n  line-height: 18px;\n}\n.dsht-line .dshp-sticker {\n  position: static;\n  animation: none;\n  height: auto;\n  min-height: 40px;\n  max-width: 100%;\n  padding: 3px 8px 3px 4px;\n  border-radius: 13px 13px 13px 4px;\n  white-space: normal;\n  overflow-wrap: anywhere;\n}\n.dsht-line .dshp-sticker svg {\n  width: 32px;\n  height: 32px;\n}\n.dsht-controls button {\n  font: 600 12px/18px system-ui, 'Microsoft YaHei', sans-serif;\n  border: 1px solid var(--g-line);\n  padding: 6px 10px;\n  min-width: 0;\n  border-radius: 8px;\n  cursor: pointer;\n  white-space: nowrap;\n  background: var(--dsw-alias-bg-layer-1, #fff);\n  color: var(--g-blue);\n}\n.dsht-controls button.dsht-all {\n  color: #fff;\n  background: #2660bf;\n  border-color: transparent;\n}\n.dsht-controls button[data-running='true'] {\n  background: #17406d;\n}\n.dsht-controls button:hover {\n  box-shadow: 0 1px 5px #0d37602e;\n  filter: brightness(1.08);\n}\n.dshg-packs .dshp-skits .dshg-pack-effect {\n  scroll-margin-top: calc(var(--theater-height) + 14px);\n  padding-inline: 7px;\n}\n.dshg-packs .dshp-skits .dshg-pack-effect[aria-pressed='true'] {\n  background: color-mix(in srgb, var(--g-blue) 11%, transparent);\n  color: var(--g-blue);\n}\n@media (max-width: 440px) {\n  .dsht-stage {\n    grid-template-columns: 39% minmax(0, 1fr);\n    padding-inline: 2px 7px;\n  }\n  .dsht-controls button {\n    flex: 1;\n    padding-inline: 3px;\n  }\n  .dsht-title, .dsht-line .dshp-sticker {\n    font-size: 12px;\n  }\n  .dsht-line .dshp-sticker svg {\n    width: 26px;\n    height: 26px;\n  }\n  .dshg-packs .dshp-skits .dshg-pack-effect strong {\n    flex-basis: 38%;\n  }\n}\n@media (max-height: 470px) {\n  .dsht-pin { position: static; }\n  .dshg-packs .dshp-skits .dshg-pack-effect { scroll-margin-top: 0; }\n}\n@media (prefers-reduced-motion: reduce) {\n  .dsht-stage * { animation: none !important; transition: none !important; }\n}\n";

  // src/geometry.js
  var CHIP_SELECTOR = "[data-composer-chip], [data-composer-command], [data-composer-quote]";
  var ATOMIC = "￼";
  function projectComposer(root) {
    let text2 = "";
    const segments = [];
    function addText(node) {
      const value = node.nodeValue || "";
      if (!value) return;
      const start = text2.length;
      text2 += value;
      segments.push({ kind: "text", start, end: text2.length, node });
    }
    function addAtom(node) {
      const start = text2.length;
      text2 += ATOMIC;
      segments.push({ kind: "atom", start, end: text2.length, node });
    }
    function addBreak(node) {
      const start = text2.length;
      text2 += "\n";
      segments.push({ kind: "break", start, end: text2.length, node });
    }
    function walk(element) {
      for (const child of element.childNodes) {
        if (child.nodeType === 3) addText(child);
        if (child.nodeType !== 1) continue;
        if (child.matches(CHIP_SELECTOR)) {
          addAtom(child);
        } else if (child.tagName === "BR") {
          addBreak(child);
        } else {
          walk(child);
        }
      }
    }
    let hadBlock = false;
    for (const child of root.childNodes) {
      if (child.nodeType === 3) {
        addText(child);
        continue;
      }
      if (child.nodeType !== 1) continue;
      if (hadBlock) addBreak(null);
      walk(child);
      hadBlock = true;
    }
    return { text: text2, segments, document: root.ownerDocument, root };
  }
  function rangeForProjection(projection, start, end) {
    let startPoint = null;
    let endPoint = null;
    for (const segment of projection.segments) {
      if (segment.kind !== "text") continue;
      if (!startPoint && start >= segment.start && start < segment.end) {
        startPoint = { node: segment.node, offset: start - segment.start };
      }
      if (end > segment.start && end <= segment.end) {
        endPoint = { node: segment.node, offset: end - segment.start };
      }
    }
    if (!startPoint || !endPoint) return null;
    const range = projection.document.createRange();
    range.setStart(startPoint.node, startPoint.offset);
    range.setEnd(endPoint.node, endPoint.offset);
    return range;
  }
  function measureTrigger(projection, start, token) {
    const range = rangeForProjection(projection, start, start + token.length);
    if (!range) return null;
    const rect = range.getBoundingClientRect();
    if (!rect.width && !rect.height) return null;
    const view = projection.document.defaultView;
    const unit = parseFloat(view.getComputedStyle(projection.root).fontSize) || 16;
    const glyphs = [];
    for (let offset = 0; offset < token.length; offset += 1) {
      if (/\s/.test(token[offset])) continue;
      const charRange = rangeForProjection(projection, start + offset, start + offset + 1);
      const box = charRange ? charRange.getBoundingClientRect() : null;
      if (box && (box.width || box.height)) {
        glyphs.push({
          ch: token[offset],
          x: box.left + box.width / 2,
          y: box.top + box.height / 2,
          left: box.left,
          top: box.top,
          width: box.width,
          height: box.height
        });
      }
    }
    const lines = [];
    for (const box of range.getClientRects()) {
      if (!box.width && !box.height) continue;
      const middle = (box.top + box.bottom) / 2;
      const sameLine = lines.find(
        (line) => Math.abs((line.top + line.bottom) / 2 - middle) < Math.max(4, box.height * 0.4)
      );
      if (sameLine) {
        sameLine.left = Math.min(sameLine.left, box.left);
        sameLine.top = Math.min(sameLine.top, box.top);
        sameLine.right = Math.max(sameLine.right, box.right);
        sameLine.bottom = Math.max(sameLine.bottom, box.bottom);
        sameLine.width = sameLine.right - sameLine.left;
        sameLine.height = sameLine.bottom - sameLine.top;
      } else {
        lines.push({
          left: box.left,
          top: box.top,
          right: box.right,
          bottom: box.bottom,
          width: box.width,
          height: box.height
        });
      }
    }
    return {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
      lines: lines.length > 0 ? lines : [
        {
          left: rect.left,
          top: rect.top,
          right: rect.right,
          bottom: rect.bottom,
          width: rect.width,
          height: rect.height
        }
      ],
      unit,
      glyphs
    };
  }

  // src/composer.js
  var HIGHLIGHT_NAMES = [
    "dshc-megacook",
    "dshc-tokens",
    "dshc-hallucinate",
    "dshc-window",
    "dshc-whale",
    "dshc-deja"
  ];
  var HIGHLIGHT_BY_KIND = {
    megacook: "dshc-megacook",
    tokens: "dshc-tokens",
    hallucinate: "dshc-hallucinate",
    window: "dshc-window",
    whale: "dshc-whale",
    deja: "dshc-deja"
  };
  function findComposerRoot() {
    const active = window.document.activeElement;
    if (active && active.nodeType === 1) {
      const fromActive = active.closest("[data-composer-input]");
      if (fromActive && fromActive.getAttribute("contenteditable") === "true") return fromActive;
    }
    const roots = window.document.querySelectorAll("[data-composer-input]");
    for (const root of roots) {
      if (root.getAttribute("contenteditable") === "true" && root.getClientRects().length > 0) return root;
    }
    return roots.length === 1 ? roots[0] : null;
  }
  function createComposer(React, { useDelightSettings, recordHabit, activity }) {
    const { createElement: h, Fragment, useEffect, useRef, useState } = React;
    const BurstView = createEffects(React);
    function ComposerDelights({ useInput, useDocumentPortal, sessionId, locale }) {
      const input = useInput((state) => state);
      const Portal = useDocumentPortal();
      const settings = useDelightSettings();
      const [bursts, setBursts] = useState([]);
      const lastPlay = useRef(/* @__PURE__ */ new Map());
      const sequence = useRef(0);
      const [chain] = useState(createSequence);
      const [composing, setComposing] = useState(false);
      const timers = useRef(/* @__PURE__ */ new Set());
      const scan = useRef({ sessionId: null, initialized: false, signature: null });
      const draft = input && typeof input.draft === "string" ? input.draft : "";
      const draftRev = input && typeof input.draftRev === "number" ? input.draftRev : -1;
      const enabled = !settings.quiet && settings.composer;
      useEffect(() => {
        const start = (e) => {
          if (e.target?.closest?.("[data-composer-input]")) setComposing(true);
        };
        const end = () => setComposing(false);
        document.addEventListener("compositionstart", start, true);
        document.addEventListener("compositionend", end, true);
        return () => {
          document.removeEventListener("compositionstart", start, true);
          document.removeEventListener("compositionend", end, true);
          for (const timer of timers.current) window.clearTimeout(timer);
          timers.current.clear();
          const highlights = window.CSS && window.CSS.highlights;
          if (highlights) for (const name of HIGHLIGHT_NAMES) highlights.delete(name);
        };
      }, []);
      useEffect(() => {
        let cancelled = false, pending;
        const state = scan.current;
        setBursts((prev) => prev.some((b) => b.prompt) ? prev.filter((b) => !b.prompt) : prev);
        if (state.sessionId !== sessionId || !enabled || !settings.promptEggs) chain.reset();
        if (state.sessionId !== sessionId) {
          lastPlay.current.clear();
          state.sessionId = sessionId;
          state.initialized = false;
          state.signature = null;
          const highlights = window.CSS && window.CSS.highlights;
          if (highlights) for (const name of HIGHLIGHT_NAMES) highlights.delete(name);
          for (const timer of timers.current) window.clearTimeout(timer);
          timers.current.clear();
          setBursts([]);
        }
        if (!enabled) {
          state.initialized = false;
          state.signature = null;
          for (const timer of timers.current) window.clearTimeout(timer);
          timers.current.clear();
          const highlights = window.CSS && window.CSS.highlights;
          if (highlights) for (const name of HIGHLIGHT_NAMES) highlights.delete(name);
          setBursts((previous) => previous.length > 0 ? [] : previous);
          return void 0;
        }
        if (composing) return;
        const frame = window.requestAnimationFrame(() => {
          if (cancelled) return;
          const root = findComposerRoot();
          if (!root || !root.isConnected) return;
          const projection = projectComposer(root);
          const hit = composerHit(projection.text, settings);
          const signature = hit?.prompt ? "prompt:" + hit.prompt + ":" + (hit.count || 1) : hit ? hit.start + ":" + hit.token : null;
          const changedMode = state.promptEggs !== settings.promptEggs;
          state.promptEggs = settings.promptEggs;
          if (!state.initialized || changedMode && hit?.prompt) {
            state.initialized = true;
            state.signature = signature;
            return;
          }
          if (!hit) {
            state.signature = null;
            if (projection.text.trim() === "") {
              chain.clearDraft();
              for (const timer of timers.current) window.clearTimeout(timer);
              timers.current.clear();
              const highlights = window.CSS && window.CSS.highlights;
              if (highlights) for (const name of HIGHLIGHT_NAMES) highlights.delete(name);
              setBursts((previous) => previous.length > 0 ? [] : previous);
            }
            return;
          }
          if (state.signature === signature) return;
          if (hit.prompt) {
            pending = window.setTimeout(() => {
              if (cancelled || !root.isConnected || document.hidden) return;
              const current = projectComposer(root);
              if (current.text === projection.text) play(current);
            }, promptDelay(hit));
          } else play(projection);
          function play(measuredRoot) {
            const measured = measureTrigger(measuredRoot, hit.start, hit.token);
            if (!measured) return;
            state.signature = signature;
            const now = performance.now();
            const cue = chain.next(hit.prompt, now, hit.count);
            if (!cue) return;
            const cooldownKey = hit.prompt ? "prompt:" + hit.prompt + ":" + cue.step : hit.kind;
            if (!canPlay(lastPlay.current, cooldownKey, settings.cooldown, now)) return;
            chain.commit(cue, now);
            recordHabit("trigger", hit.pack ? "pack" : hit.kind);
            const duration = hit.prompt ? showTime(cue) : Object.values(CHINESE).includes(hit.kind) ? 1350 : DURATION_MS;
            activity.trigger(sessionId, hit.pack ? "pack" : hit.kind, cue, duration);
            const id = ++sequence.current;
            const personal = hit.prompt ? {
              prompt: hit.prompt,
              caption: cue.caption || promptLine(hit.prompt),
              art: cue.art,
              step: cue.step,
              total: cue.total,
              anchor: hit.more ? Array.from(
                rangeForProjection(
                  measuredRoot,
                  hit.start,
                  measuredRoot.text.length
                )?.getClientRects() || []
              ).at(-1) : null
            } : hit.pack ? { stamp: randomStamp(hit), tone: hit.tone } : hit.kind === "personal" ? { stamp: settings.customStamp || "我的彩蛋", tone: settings.customTone || "classic" } : {};
            setBursts((previous) => [
              ...previous.filter((burst) => burst.kind !== hit.kind),
              { id, duration, kind: hit.kind, token: hit.token, ...measured, ...personal }
            ]);
            const highlightName = HIGHLIGHT_BY_KIND[hit.kind] || null;
            let highlight = null;
            if (highlightName) {
              const highlights = window.CSS && window.CSS.highlights;
              const HighlightCtor = window.Highlight;
              if (highlights && typeof HighlightCtor === "function") {
                const range = rangeForProjection(projection, hit.start, projection.text.length);
                if (range) {
                  highlight = new HighlightCtor(range);
                  highlights.set(highlightName, highlight);
                }
              }
            }
            const timer = window.setTimeout(() => {
              timers.current.delete(timer);
              setBursts((previous) => previous.filter((burst) => burst.id !== id));
              if (highlight && highlightName) {
                const highlights = window.CSS && window.CSS.highlights;
                if (highlights && highlights.get(highlightName) === highlight) highlights.delete(highlightName);
              }
            }, duration + 80);
            timers.current.add(timer);
          }
        });
        return () => {
          cancelled = true;
          activity.cancelCue(sessionId);
          window.clearTimeout(pending);
          window.cancelAnimationFrame(frame);
        };
      }, [
        draft,
        draftRev,
        composing,
        sessionId,
        enabled,
        settings.customTrigger,
        settings.customStamp,
        settings.customTone,
        settings.packs,
        settings.promptEggs,
        settings.cooldown
      ]);
      const visible = settings.promptEggs ? bursts : bursts.filter((b) => !b.prompt);
      const latest = visible.at(-1);
      const activeLocale = locale && typeof locale.getSnapshot === "function" ? locale.getSnapshot().active : "en";
      const language = /^zh/i.test(activeLocale || "") ? "zh" : "en";
      return h(
        Portal,
        null,
        h(
          Fragment,
          null,
          h(
            "style",
            { "data-dshc-style": "" },
            styles_default + desk_default + companion_default + workshop_default + preferences_default + prompts_default + skits_default + reactions_default
          ),
          h(
            "div",
            { className: "dshc-layer", "aria-hidden": "true" },
            visible.map((burst) => h(BurstView, { key: burst.id, burst }))
          ),
          h(
            "div",
            {
              className: "dshc-live",
              role: "status",
              "aria-live": "polite",
              "aria-atomic": "true",
              lang: language === "zh" ? "zh-CN" : "en"
            },
            latest?.caption || (latest ? DELIGHT_LABELS[language][latest.kind] : "")
          )
        )
      );
    }
    return ComposerDelights;
  }

  // src/skins.js
  var database = "dsh-interaction-delights:buddy:v1";
  var maxBytes = 8 * 1024 * 1024;
  var formats = ["image/png", "image/webp", "image/jpeg"];
  function rasterType(bytes) {
    const match = (i, values) => values.every((b, j) => bytes[i + j] === b);
    if (match(0, [137, 80, 78, 71, 13, 10, 26, 10])) return "image/png";
    if (match(0, [255, 216, 255])) return "image/jpeg";
    if (match(0, [82, 73, 70, 70]) && match(8, [87, 69, 66, 80])) return "image/webp";
    return null;
  }
  function checkLayout(layout, width, height) {
    if (!(width > 0 && height > 0) || width > 4096 || height > 4096) throw Error("dimensions");
    if (layout === "single") return;
    if (layout !== "sheet" || width % 3 || height % 2 || width / 3 !== height / 2) throw Error("layout");
  }
  async function prepareSkin(file, layout) {
    if (!file.size || file.size > maxBytes) throw Error("size");
    const type = rasterType(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
    if (!type) throw Error("format");
    const blob = file.slice(0, file.size, type);
    const decoded = await createImageBitmap(blob);
    try {
      checkLayout(layout, decoded.width, decoded.height);
      return { layout, blob };
    } finally {
      decoded.close();
    }
  }
  function transact(value) {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(database, 1);
      req.onupgradeneeded = () => req.result.createObjectStore("skins");
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const db = req.result;
        const read2 = value === void 0;
        try {
          const tx = db.transaction("skins", read2 ? "readonly" : "readwrite");
          const store = tx.objectStore("skins");
          const result = read2 ? store.get("active") : value === null ? store.delete("active") : store.put(value, "active");
          tx.oncomplete = () => resolve(read2 ? result.result : value);
          tx.onabort = () => reject(tx.error);
        } catch (e) {
          reject(e);
        } finally {
          db.close();
        }
      };
    });
  }
  function createUseSkins({ useEffect, useRef, useState }) {
    return function useSkins() {
      const [active, setActive] = useState(null);
      const revision = useRef(0);
      const channel = useRef(null);
      useEffect(() => {
        const refresh = async () => {
          const ticket = ++revision.current;
          try {
            const saved = await transact();
            if (ticket !== revision.current) return;
            const valid = saved?.blob instanceof Blob && saved.blob.size <= maxBytes && formats.includes(saved.blob.type) && ["single", "sheet"].includes(saved.layout);
            setActive(valid ? saved : null);
          } catch {
          }
        };
        refresh();
        try {
          channel.current = new BroadcastChannel(database);
          channel.current.onmessage = refresh;
        } catch {
        }
        return () => {
          revision.current++;
          channel.current?.close();
          channel.current = null;
        };
      }, []);
      async function save(next) {
        const ticket = ++revision.current;
        await transact(next);
        if (ticket === revision.current) setActive(next);
        channel.current?.postMessage("changed");
      }
      return { active, save };
    };
  }
  function useSkinUrl({ useState, useEffect }, blob) {
    const [source, setSource] = useState(null);
    useEffect(() => {
      if (!blob) {
        setSource(null);
        return;
      }
      const url = URL.createObjectURL(blob);
      setSource({ url, blob });
      return () => URL.revokeObjectURL(url);
    }, [blob]);
    return blob && source?.blob === blob ? source.url : null;
  }
  var errors = {
    size: ["请选择 8 MB 以内的非空图片。", "Choose a nonempty file up to 8 MB."],
    format: ["请选择 PNG、WebP 或 JPG 图片。", "Choose a PNG, WebP or JPEG file."],
    dimensions: ["图片的宽和高均不能超过 4096 像素。", "Width and height must be at most 4096 px."],
    layout: [
      "六格图需要 3 列 × 2 行正方形，例如 1536 × 1024。",
      "Use 3 columns × 2 rows of squares, e.g. 1536 × 1024."
    ],
    decode: ["无法读取图片，请检查文件。", "Unable to decode the image."],
    save: [
      "本机存储不可用或空间不足，原形象已保留。",
      "Storage unavailable or full. Your previous look is unchanged."
    ]
  };
  function createSkinPicker({ createElement: h, useState, useRef }) {
    return function SkinPicker({ zh, skins, draft, setDraft }) {
      const file = useRef(null);
      const [layout, setLayout] = useState(skins.active?.layout || "single");
      const [busy, setBusy] = useState(false);
      const [error, setError] = useState(null);
      const [message, setMessage] = useState("");
      const label = (a, b) => zh ? a : b;
      function action(text2, onClick, primary = false) {
        return h(
          "button",
          { type: "button", disabled: busy, onClick, className: primary ? "dshg-save" : "dshg-reset" },
          text2
        );
      }
      async function choose(e) {
        const selected = e.target.files?.[0];
        e.target.value = "";
        if (!selected) return;
        setBusy(true);
        setError(null);
        setMessage("");
        try {
          setDraft(await prepareSkin(selected, layout));
        } catch (e2) {
          setError(errors[e2.message] || errors.decode);
        } finally {
          setBusy(false);
        }
      }
      async function apply(next) {
        setBusy(true);
        setError(null);
        setMessage("");
        try {
          await skins.save(next);
          setDraft(null);
          setMessage(
            next ? label("已在本机应用", "Saved locally") : label("已恢复小鲸鱼，自定义图已移除", "Restored the whale and removed the local image")
          );
        } catch {
          setError(errors.save);
        } finally {
          setBusy(false);
        }
      }
      return h(
        "section",
        { className: "dshw-custom", "aria-label": label("伙伴形象", "Buddy image") },
        h(
          "div",
          { className: "dshw-skin-line" },
          h("strong", null, label("伙伴形象", "Buddy image")),
          h(
            "span",
            { className: "dshw-kind" },
            draft ? label("预览中", "Preview") : skins.active ? label("本地自定义", "Custom") : label("小星鲸", "Star whale")
          ),
          !draft && skins.active ? action(label("恢复小鲸鱼", "Restore whale"), () => apply(null)) : null
        ),
        h(
          "div",
          { className: "dshw-skin-line" },
          draft ? h("span", { className: "dshg-row-hint" }, label("展开「动作预览」试切动作", "Open Preview poses to try each pose")) : h(
            "div",
            { className: "dshg-segment dshw-layout" },
            ["single", "sheet"].map(
              (type, i) => h(
                "button",
                {
                  type: "button",
                  key: type,
                  disabled: busy,
                  "aria-pressed": layout === type,
                  className: "dshg-seg-btn",
                  onClick: () => {
                    setLayout(type);
                    setMessage("");
                    setError(null);
                  }
                },
                zh ? ["单张图", "六格动作图"][i] : ["Single", "6 poses"][i]
              )
            )
          ),
          h("input", {
            ref: file,
            hidden: true,
            type: "file",
            accept: formats.join(","),
            onChange: choose,
            "aria-label": label("选择伙伴图片", "Choose buddy image")
          }),
          draft ? action(label("取消", "Cancel"), () => {
            setDraft(null);
            setError(null);
          }) : null,
          draft ? action(label("应用形象", "Apply"), () => apply(draft), true) : action(label("选择图片", "Choose image"), () => file.current.click())
        ),
        error ? h("div", { role: "alert" }, error[zh ? 0 : 1]) : null,
        h(
          "div",
          { className: "dshg-row-hint", role: "status" },
          message || (layout === "sheet" ? label(
            "3 列 × 2 行，每格正方形。上排为待机、打字、思考，下排为完成、异常、打盹。",
            "3 × 2 squares. Top row: idle, typing, thinking. Bottom: done, error, sleep."
          ) : label(
            "一张图用于所有动作，保留气泡和状态提示。",
            "One image for all poses, with bubbles and status cues."
          ))
        ),
        h(
          "div",
          { className: "dshg-row-hint" },
          label("PNG、WebP、JPG，最大 8 MB，仅保存在本机。", "PNG, WebP or JPG up to 8 MB. Stored on this device.")
        )
      );
    };
  }

  // src/turn.js
  function turnOutcome(reason) {
    return reason === "completed" ? "done" : reason === "aborted" ? "cancel" : "fail";
  }
  function toolProp(name) {
    switch (name) {
      case "web_search":
      case "web_fetch":
      case "search":
      case "grep":
      case "glob":
      case "find":
      case "search_files":
        return "lens";
      case "write":
      case "edit":
      case "apply_patch":
      case "write_file":
      case "edit_file":
      case "multi_edit":
        return "glasses";
      case "ask_user_question":
      case "request_user_input":
        return "ask";
      default:
        return null;
    }
  }
  function chatSignal(chat, propOnly = false) {
    const timeline = chat?.timeline;
    const number = timeline?.turnOrder?.at(-1);
    if (number == null) return null;
    const turn = timeline.turns?.get(number);
    if (turn?.end) return propOnly ? null : turn.end;
    if (turn?.status !== "open") return null;
    const step = turn.steps?.at(-1);
    if (step?.status === "open") {
      const keys = chat.locations?.getStep?.(number, step.step) || [];
      for (const key of keys) {
        const node = chat.nodes?.get(key);
        const root = node?.kind === "tool-call" ? node.data?.root : null;
        if (root?.phase !== "start") continue;
        if (!propOnly) return "tool";
        const prop = toolProp(root.block?.name ?? root.name);
        if (prop) return prop;
      }
    }
    return propOnly ? null : "thinking";
  }
  var unavailable = () => null;
  function useWorkProp({ sessionId, useSessionStatus = unavailable, useChat = unavailable }, enabled) {
    const waiting = useSessionStatus((state) => enabled && state?.get?.(sessionId)?.pendingInteraction?.kind);
    const prop = useChat((chat) => enabled ? chatSignal(chat, true) : null);
    return waiting === "approval" ? "approval" : waiting ? "ask" : prop;
  }
  function createUseTurn({ useState, useRef, useEffect }) {
    return function useTurn({ sessionId, useInput = unavailable, useSession = unavailable, useChat = unavailable }, enabled) {
      const sending = useInput((s) => enabled && s?.phase === "sending");
      const running = useSession((s) => enabled && !!(s?.running || s?.awaitingFirstTurn));
      const signal = useChat((s) => enabled ? chatSignal(s) : null);
      const phase = typeof signal === "string" ? signal : null;
      const end = signal?.type === "turn/end" ? signal : null;
      const seenOpen = useRef(null);
      const [result, setResult] = useState(null);
      useEffect(() => {
        const followed = seenOpen.current === sessionId;
        seenOpen.current = phase ? sessionId : null;
        const remaining = end ? Math.min(3600, end.time + 3600 - Date.now()) : 0;
        if (!enabled || !followed || !end || !(remaining > 0) || document.hidden) {
          setResult(null);
          return;
        }
        setResult({ sessionId, seq: end.seq, mood: turnOutcome(end.data?.reason?.kind) });
        const timer = setTimeout(() => setResult(null), remaining);
        return () => clearTimeout(timer);
      }, [sessionId, enabled, phase, end?.seq, end?.time]);
      if (!enabled) return null;
      if (phase) return phase;
      if (sending || running) return "thinking";
      if (end && result?.sessionId === sessionId && result?.seq === end.seq) return result.mood;
      return null;
    };
  }

  // src/ticket.js
  var scopes = ["today", "session", "week", "month"];
  var labels = {
    zh: ["今日", "本会话", "本周", "本月"],
    en: ["Today", "Session", "Week", "Month"]
  };
  function elapsed(ms) {
    const sec = Math.floor(ms / 1e3);
    if (ms > 0 && sec === 0) return "< 1 s";
    return [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60].map((n) => String(n).padStart(2, "0")).join(":");
  }
  function ticketContent(data, language, scope, now, masked, habits) {
    const zh = language === "zh";
    const num = (n) => n.toLocaleString("en-US");
    const pick = (cn, en) => zh ? cn : en;
    const start = periodStart(scope, now);
    const date = localDateKey(now);
    const dateText = scope === "session" ? pick("当前窗口 · 本会话", "This window · Session") : start === date ? date : start + " – " + date;
    const rows = [
      [pick("已结束回合", "Closed turns"), num(data.turns)],
      [pick("回合累计用时", "Turn time"), data.timed ? elapsed(data.ms) : "—"],
      [pick("工具调用", "Tool results"), num(data.tools)],
      [
        pick("成功 / 异常", "OK / Error"),
        num(data.tools - data.errors < 0 ? 0 : data.tools - data.errors) + " / " + num(data.errors)
      ],
      [pick("助手启动", "Agent starts"), num(data.agents)],
      [
        pick("完成 / 取消 / 异常", "Done / Stop / Error"),
        [data.done, data.aborted, data.failed].map(num).join(" / ")
      ],
      [
        pick("已上报 Tokens", "Reported tokens"),
        data.samples ? num(data.tokens) + (data.missing ? " *" : "") : "—"
      ],
      [pick("触发彩蛋", "Draft effects"), num(data.eggs)]
    ];
    const title = data.agents >= 2 ? pick("鲸群指挥官", "Pod captain") : data.tools >= 10 ? pick("工具达人", "Tool expert") : data.eggs >= 3 ? pick("彩蛋探险家", "Egg explorer") : data.turns > 0 ? pick("深海探索者", "Deep diver") : pick("轻装出发", "Ready to dive");
    const award = masked || scope === "session" ? null : periodReward(habits, start, date);
    return {
      header: labels[language][scopes.indexOf(scope)] + pick("下班小票", " receipt"),
      date: masked ? pick("隐藏明细", "Private copy") : dateText,
      rows: masked ? rows.map(([title2]) => [title2, "•••"]) : rows,
      award: award?.name[language],
      title: masked ? pick("辛苦了", "Nice work") : title,
      note: data.gaps ? pick("仅含已观察事件 · 有缺口", "Partial · events missed") : pick("仅含已观察事件", "Observed events only")
    };
  }
  function paintTicket(canvas, model, lang, blue) {
    const zh = lang === "zh";
    const ink = blue ? "#163f71" : "#2f2d29", faded = blue ? "#446792" : "#776857", accent = blue ? "#2057e4" : "#c64527";
    const paper = blue ? "#eef7ff" : "#fff9ec";
    const W = 340, H = 448, Z = 3;
    canvas.width = W * Z;
    canvas.height = H * Z;
    const c = canvas.getContext("2d");
    c.scale(Z, Z);
    c.beginPath();
    c.moveTo(0, 0);
    for (let i = 0; i < 34; i++) {
      c.lineTo(i * 10 + 5, 4);
      c.lineTo(i * 10 + 10, 0);
    }
    c.lineTo(W, H);
    for (let i = 34; i > 0; i--) {
      c.lineTo(i * 10 - 5, H - 4);
      c.lineTo(i * 10 - 10, H);
    }
    c.closePath();
    c.fillStyle = paper;
    c.fill();
    function text2(t, x, y, size, weight = 500, align = "left", color = ink, mono = false, limit = 290) {
      c.font = weight + " " + size + "px " + (mono ? "Consolas, monospace" : '"Segoe UI","Microsoft YaHei",sans-serif');
      c.fillStyle = color;
      c.textAlign = align;
      c.fillText(t, x, y, limit);
    }
    function line(y) {
      c.strokeStyle = faded;
      c.lineWidth = 0.8;
      c.setLineDash([4, 3]);
      c.beginPath();
      c.moveTo(22, y);
      c.lineTo(318, y);
      c.stroke();
      c.setLineDash([]);
    }
    c.strokeStyle = accent;
    c.lineWidth = 2.6;
    c.lineCap = "round";
    for (let y of [22, 28]) {
      c.beginPath();
      c.moveTo(148, y);
      for (let x = 148; x < 190; x += 14) c.bezierCurveTo(x + 6, y - 7, x + 8, y + 7, x + 14, y);
      c.stroke();
    }
    text2("D S H   /   S T U D I O", 170, 46, 10, 700, "center", faded, true);
    text2(model.header, 170, 75, 23, 800, "center");
    text2(model.date, 170, 95, 12, 500, "center", faded);
    line(108);
    model.rows.forEach(([name, val], i) => {
      text2(name, 24, 131 + 23 * i, 13, 500, "left", ink, false, 147);
      text2(val, 316, 131 + 23 * i, 14, 700, "right", ink, true, 149);
    });
    line(308);
    text2(zh ? "本期称号" : "YOUR TITLE", 24, 332, 11, 600, "left", faded);
    text2(model.title, 24, 357, 20, 800, "left", ink, false, 190);
    c.save();
    c.translate(269, 339);
    c.rotate(-0.13);
    c.strokeStyle = accent;
    c.lineWidth = 2;
    c.strokeRect(-43, -17, 86, 34);
    c.lineWidth = 0.8;
    c.strokeRect(-40, -14, 80, 28);
    text2(model.award || (zh ? "已 收 工" : "OFF DUTY"), 0, 6, 16, 800, "center", accent, false, 74);
    c.restore();
    c.fillStyle = ink;
    for (let x = 45, n = 0; x < 292; n++) {
      const w = [1, 2, 4, 1, 1, 3, 2, 1, 5, 2, 1][n % 11];
      c.fillRect(x, 378, w, 23);
      x += w + [2, 1, 3, 2, 4][n % 5];
    }
    text2(model.note, 170, 424, 11, 500, "center", faded);
  }
  function createTicket({ createElement: h, useRef, useState, useEffect }, store) {
    return function Ticket({ sessionId, settings, habits, language, toggleRow }) {
      const zh = language === "zh", { ledger } = store.activity;
      store.activity.useActivity();
      const [scope, setScope] = useState("today"), [blue, setBlue] = useState(false), [masked, setMasked] = useState(false);
      const [confirm, setConfirm] = useState(false), [message, setMessage] = useState("");
      const canvas = useRef(null);
      const now = /* @__PURE__ */ new Date();
      const data = ledger.summary(scope, sessionId, now);
      const model = ticketContent(
        data,
        language,
        scope,
        now,
        masked,
        settings.trackHabits && !settings.quiet ? habits : null
      );
      useEffect(() => {
        paintTicket(canvas.current, model, language, blue);
      }, [JSON.stringify(model), language, blue]);
      function download2() {
        paintTicket(canvas.current, model, language, blue);
        const link = document.createElement("a");
        link.href = canvas.current.toDataURL("image/png");
        link.download = "DSH-" + scope + (masked ? "-private" : "-" + localDateKey(now)) + ".png";
        link.click();
      }
      return h(
        "section",
        { className: "dshw-ticket" },
        toggleRow(
          "receiptStats",
          zh ? "记录小票数据" : "Track receipts",
          settings.quiet ? zh ? "安静模式已暂停记录" : "Paused in quiet mode" : zh ? "仅在开启期间记录。本机按日汇总，保留最近 35 个有记录的日期。" : "Keep the last 35 recorded dates on this device."
        ),
        h(
          "div",
          { className: "dshg-segment dshw-scopes" },
          scopes.map(
            (id, i) => h(
              "button",
              {
                key: id,
                type: "button",
                className: "dshg-seg-btn",
                "aria-pressed": scope === id,
                onClick: () => setScope(id)
              },
              labels[language][i]
            )
          )
        ),
        h(
          "div",
          { className: "dshw-ticket-actions" },
          h(
            "button",
            { type: "button", className: "dshg-reset", onClick: () => setBlue(!blue) },
            blue ? zh ? "暖白纸" : "Cream" : zh ? "海盐蓝" : "Blue"
          ),
          h(
            "label",
            null,
            h("input", { type: "checkbox", checked: masked, onChange: (e) => setMasked(e.target.checked) }),
            zh ? "隐藏明细" : "Hide figures"
          ),
          h(
            "button",
            { type: "button", className: "dshg-save", onClick: download2 },
            zh ? "保存 PNG" : "Save PNG"
          )
        ),
        h(
          "div",
          { className: "dshw-paper" },
          h("canvas", {
            ref: canvas,
            role: "img",
            "aria-label": [
              model.header,
              model.date,
              ...model.rows.map((r) => r.join(" ")),
              model.title,
              model.award
            ].filter(Boolean).join(" · ")
          })
        ),
        !ledger.isPersistent() && h(
          "p",
          { role: "alert" },
          zh ? "本地写入失败，本次仅保留在内存。" : "Storage unavailable. Memory only."
        ),
        h(
          "details",
          {
            className: "dshg-details",
            onToggle: (e) => {
              if (!e.currentTarget.open) setConfirm(false);
            }
          },
          h("summary", null, zh ? "统计说明与数据管理" : "About receipt data"),
          h(
            "p",
            { className: "dshg-row-hint" },
            zh ? "按日汇总可见窗口内观察到的所有会话。本会话仅计当前窗口，刷新后归零。用时按回合累加，并发可重叠。— 为未上报，* 为部分上报。" : "Dates cover all sessions observed in visible windows. Session totals reset on reload. Concurrent turns may overlap. — unavailable, * partial."
          ),
          h(
            "button",
            {
              className: "dshg-reset",
              type: "button",
              onClick: () => {
                if (!confirm) {
                  setConfirm(true);
                  return;
                }
                ledger.clear();
                store.activity.signal();
                setConfirm(false);
                setMessage(zh ? "已清空" : "Cleared");
              }
            },
            confirm ? zh ? "确认清空所有小票记录" : "Confirm clear all" : zh ? "清空小票数据" : "Clear receipt data"
          ),
          confirm ? h(
            "button",
            { type: "button", className: "dshg-reset", onClick: () => setConfirm(false) },
            zh ? "取消" : "Cancel"
          ) : h("span", { role: "status", className: "dshg-row-hint" }, message)
        )
      );
    };
  }

  // src/props.js
  var props = {
    lens: ["正在搜索", "Searching", "tool"],
    glasses: ["正在写代码", "Writing code", "tool"],
    formula: ["深入思考", "Deep in thought", "thinking"],
    approval: ["等你批准", "Waiting for approval", "thinking"],
    ask: ["等你回答", "Waiting for input", "thinking"],
    report: ["收到助手汇报", "Report received", "idle"],
    repair: ["排查问题", "Troubleshooting", "fail"]
  };
  var propLabel = (prop, zh) => props[prop]?.[zh ? 0 : 1];
  function pickProp(mood, live, members, snapshot, id, long, now = Date.now()) {
    if (live === "approval" || live === "ask") return live;
    if (mood === "fail") return "repair";
    if (mood === "done" || mood === "cancel" || mood === "ticket") return null;
    if (members.some((m) => m.outcome === "done")) return "report";
    if (mood === "tool") return live || snapshot?.driving?.find((p) => p[0] === id && p[1] === "tool")?.[2];
    if (mood !== "thinking") return null;
    const last = snapshot?.recent?.findLast(
      (e) => e.sessionId === id && (e.kind === "tool" || e.kind === "turn")
    );
    if (last?.kind === "tool" && now - last.at < 2200) {
      if (last.ok === false) return "repair";
      if (last.prop === "lens" || last.prop === "glasses") return last.prop;
    }
    return long ? "formula" : null;
  }
  function createProp({ createElement: h }) {
    const path = (d, fill = "none", attrs = {}) => h("path", { d, fill, ...attrs });
    const navy = "#153c6b", gold = "#ffbb50", blue = "#83e1fb", paper = "#fffdfa";
    const circle = (cx, cy, r, fill) => h("circle", { cx, cy, r, fill });
    return function Prop({ kind, skin }) {
      let art;
      switch (kind) {
        case "glasses":
          return h(
            "g",
            {
              "data-prop": kind,
              transform: skin === "single" ? "translate(83 15) scale(.83)" : skin ? "translate(48.1 44.8)" : "translate(34.5 49) scale(1.55)"
            },
            h(
              "g",
              { className: "dshw-specs", stroke: navy, strokeWidth: 1.85 },
              circle(-7.5, 0, 6.6, "#c2f4ff34"),
              circle(7.5, 0, 6.6, "#c2f4ff34"),
              path("M-1 -1Q0 -2 1 -1M-14 -2l-3 -1M14 -2l3 -1"),
              path("M-12 -1l3 -3M3 -1l3 -3", "none", { stroke: "white", strokeWidth: 1.3 })
            )
          );
        case "lens":
          art = h(
            "g",
            null,
            path("M6 6L16 16", "none", { strokeWidth: 8 }),
            path("M6 6L16 16", "none", { stroke: gold, strokeWidth: 4 }),
            circle(-2, -2, 11, "#b8f4ff"),
            path("M-9 -3Q-8 -9 -2 -9", "none", { stroke: "#fff", strokeWidth: 3 })
          );
          break;
        case "formula":
          art = h(
            "g",
            null,
            path("M-18 -11h36q4 0 4 5V7q0 4 -5 4H-5l-7 5 1-5h-7q-4 0 -4-4V-7q0-4 4-4Z", paper),
            h(
              "text",
              { x: 0, y: 5, fontSize: 14, fontWeight: 800, textAnchor: "middle", stroke: "none", fill: navy },
              "Σ x²"
            )
          );
          break;
        case "ask":
        case "approval":
          art = h(
            "g",
            null,
            path("M0 7v13", "none", { strokeWidth: 6 }),
            path("M0 7v13", "none", { stroke: gold, strokeWidth: 2 }),
            h("rect", {
              x: -15,
              y: -14,
              width: 30,
              height: 24,
              rx: 5,
              fill: kind === "ask" ? "#bfaeff" : gold
            }),
            path("M-4 -6q0 -6 7 -4q5 3 0 6l-3 2v2M0 4v.4", "none", { strokeWidth: 3.3 })
          );
          break;
        case "repair":
          art = path("M-1 -3Q-3 -16 9 -15L4 -9 9 -4 15 -10Q17 1 5 2L-8 15A4 4 0 0 1 -14 9Z", gold);
          break;
        case "report":
          art = h(
            "g",
            null,
            path("M-14 -12h21l7 7v20h-28Z", paper),
            path("M7 -12v7h7M-8 -5h7M-8 0h10"),
            path("M-4 7l4 4 8-9", "none", { stroke: "#178269", strokeWidth: 3.2 })
          );
          break;
        default:
          return null;
      }
      const pos = kind === "formula" ? "75 14" : kind === "repair" ? "16 72" : kind === "report" ? "18 70" : kind === "lens" ? "80 64" : "82 16";
      return h(
        "g",
        { transform: "translate(" + pos + ")", stroke: navy, strokeWidth: 2.2 },
        h("g", { className: "dshw-prop", "data-prop": kind }, art)
      );
    };
  }

  // src/crew.js
  function rehearsal(t) {
    if (t < 0 || t >= 9500) return null;
    const members = [
      ["done", 3800],
      ["fail", 5700],
      ["done", 7300]
    ].flatMap(
      ([outcome, end], i) => t >= i * 780 + 700 && t < end + 2e3 ? [{ key: i + 1, outcome: t < end ? "start" : outcome }] : []
    );
    return { members, mood: t < 700 ? "thinking" : t < 7500 ? "tool" : "done" };
  }
  function presentation(snapshot, id, now, settings, liveMood) {
    if (settings.quiet) return { members: [], mood: "idle" };
    return {
      members: settings.collaboration ? crewFor(snapshot, id, now) : [],
      mood: liveMood ?? companionState(snapshot, id, now)
    };
  }
  function createCrew({ createElement: h }) {
    const colors = [
      ["#97e2d6", "#27776f"],
      ["#c9baff", "#7157ae"],
      ["#ffcb8b", "#a25822"]
    ];
    function Helper({ member, index, distance, language }) {
      const [fill, stroke] = colors[(member.key - 1) % 3];
      const result = member.outcome || "start";
      const zh = language === "zh";
      const label = {
        start: zh ? "工作中" : "Working",
        done: zh ? "完成" : "Done",
        fail: zh ? "异常" : "Error",
        cancel: zh ? "取消" : "Stopped"
      }[result];
      const path = (d, attrs = {}) => h("path", { d, ...attrs });
      return h(
        "span",
        {
          className: "dshw-helper",
          "data-result": result,
          style: { "--i": index, "--accent": stroke, "--distance": distance },
          role: "img",
          "aria-label": (zh ? "助手 " : "Agent ") + member.key + " · " + label
        },
        h(
          "svg",
          {
            viewBox: "0 0 66 58",
            fill: "none",
            stroke,
            strokeWidth: 2,
            strokeLinecap: "round",
            strokeLinejoin: "round",
            "aria-hidden": true
          },
          h(
            "g",
            { className: "dshw-swim" },
            path("M21 31 C8 32 4 22 5 17 Q15 16 18 23 Q19 14 27 14 Q33 24 21 31Z", { fill }),
            path("M15 30 C17 38 22 12 39 12 C52 12 61 21 61 34 C61 46 51 50 38 50 C20 50 14 40 15 30Z", { fill }),
            path("M25 46 Q43 31 58 41 Q55 50 38 49 Q30 49 25 46Z", { fill: "#fff", stroke: "none" }),
            path("M34 12 Q27 4 32 3 Q36 2 34 12 M39 10 Q40 3 44 6 Q46 8 39 10", { fill: "#7cdaef", stroke: "none" }),
            result === "fail" ? path("M31 28l5 4m0 -4l-5 4m21 -4l4 4m0 -4l-4 4") : h(
              "g",
              { fill: stroke, stroke: "none" },
              h("circle", { cx: 34, cy: 30, r: 2.55 }),
              h("circle", { cx: 54, cy: 30, r: 2.55 })
            ),
            path(result === "fail" ? "M41 35q3 -4 6 0" : "M41 33q3 4 6 0"),
            path("M23 32 Q14 37 24 42 Q31 45 32 37", { fill })
          ),
          h(
            "g",
            { className: "dshw-note" },
            path("M30 38h21l5 5v13H30Z", { fill: "#fff" }),
            result === "start" ? path("M35 44h14m-14 5h9") : result === "done" ? path("M38 47l4 4 7-8", { stroke: "#15976f", strokeWidth: 3 }) : result === "cancel" ? path("M38 47h10", { stroke: "#6d7591" }) : path("M40 44l6 6m0 -6l-6 6", { stroke: "#db534f", strokeWidth: 3 })
          )
        )
      );
    }
    return function Crew({ members, language }) {
      const live = members.filter((m) => !m.outcome || m.outcome === "start");
      const returned = members.filter((m) => m.outcome && m.outcome !== "start");
      const display = [
        ...live.slice(0, returned.length ? 2 : 3),
        ...returned.slice(-(3 - Math.min(live.length, 2)))
      ].slice(0, 3);
      return h(
        "span",
        { className: "dshw-crew" },
        members.length > display.length ? h("span", { className: "dshw-more" }, "+" + (members.length - display.length)) : null,
        display.map(
          (member, index) => h(Helper, { key: member.key, index, distance: display.length - index, member, language })
        )
      );
    };
  }

  // src/costumes.js
  function createCostume(h) {
    const navy = "#162c54", cream = "#fff4d6", gold = "#ffc545", pink = "#ff92ae", ice = "#b3f1ff";
    const path = (d, fill = "none", stroke = navy, strokeWidth = 2.3) => h("path", { d, stroke, fill, strokeWidth });
    const mirror = (draw) => [1, -1].map((n) => h("g", { key: n, transform: "scale(" + n + " 1)" }, draw()));
    function piece(kind) {
      switch (kind) {
        case "ears":
          return mirror(
            () => h(
              "g",
              null,
              path("M9 15 Q17 3 24 2 Q26 7 25 24 Q17 16 9 15", "#465b9e"),
              path("M15 14 L22 7 L22 18 Z", pink, "none")
            )
          );
        case "dog":
          return mirror(
            () => h(
              "g",
              null,
              path("M13 9 C24 0 39 12 34 29 Q32 35 24 24 Q25 15 13 9", "#db9966"),
              path("M26 13 Q32 17 31 24", "none", cream)
            )
          );
        case "hardhat":
          return h(
            "g",
            null,
            path("M-23 19 Q-22 2 0 3 Q22 3 23 19 Z", gold),
            path("M-5 13 L-5 3 Q0 0 5 3 L5 13", "#ffdc70"),
            path("M-26 19 Q0 15 26 19 L26 23 Q0 20 -26 23Z", gold),
            path("M-17 13l4-5", "none", cream, 3)
          );
        case "cap":
          return h(
            "g",
            null,
            path("M-16 12v10q16-5 32 0V12Z", "#4966a1"),
            path("M-29 10L0 2l29 8L0 18Z", "#304377"),
            path("M0 9L24 12V24", "none", gold),
            path("M24 21L21 28H27Z", gold, navy, 1)
          );
        case "shades":
          return h(
            "g",
            null,
            path("M-23 -4H23M-3 0Q0 -3 3 0"),
            mirror(
              () => h(
                "g",
                null,
                path("M1 -5Q11 -7 18 -5 Q18 7 11 7 Q3 8 1 -5", "#162034"),
                path("M8 0l3-3m0 6 4-4", "none", ice, 1.6)
              )
            )
          );
        case "mask":
          return h(
            "g",
            null,
            path("M-22 0h44", "none", navy, 5),
            path("M-18 -6Q0 -10 18 -6Q23 11 6 8Q0 2 -6 8Q-23 11 -18 -6", "#5ee0ec99"),
            path("M-13 1l4-4M7 2l5-6", "none", "white", 2.7),
            path("M12 12Q24 18 24 5V-11", "none", navy, 5.5),
            path("M12 12Q24 18 24 5V-11", "none", "#ffbb43", 3)
          );
      }
    }
    return function Costume({ kind, layout, typing }) {
      if (!kind || kind === "none") return null;
      const eyes = kind === "shades" || kind === "mask";
      const transform = layout === "single" ? "translate(78 " + (eyes ? 17 : 4) + ") scale(.68)" : layout ? "translate(" + (typing ? 48 : 53) + " " + (eyes ? typing ? 45 : 41 : typing ? 4 : 0) + ")" : eyes ? "translate(34.5 49) scale(1.39 1.15)" : "translate(41 2) scale(1.14 1.12)";
      return h(
        "g",
        { "data-costume": kind, transform, strokeLinecap: "round", strokeLinejoin: "round" },
        piece(kind)
      );
    };
  }

  // src/whale.js
  function createWhale({ createElement: h }) {
    const navy = "#112f5b", blue = "#579ef3", white = "#fffcf5";
    const path = (d, fill = "none", props2 = {}) => h("path", { d, fill, ...props2 });
    const spot = (cx, cy, rx, ry, fill) => h("ellipse", { cx, cy, rx, ry, fill, stroke: "none" });
    function Eye({ x, mode }) {
      return h(
        "g",
        { transform: "translate(" + x + " 0)" },
        mode === "happy" ? path("M-3.4 1Q0 -5 3.4 1") : mode === "sleep" ? path("M-3 -1Q0 3 3 -1") : mode === "sad" ? path("M-3 -3L2 0L-3 3", "none", { transform: x < 35 ? "" : "scale(-1 1)" }) : h(
          "g",
          { className: "dshw-blink" },
          spot(0, 0, 3.45, 4.15, navy),
          spot(0.95, -1.5, 1.26, 1.26, "white")
        )
      );
    }
    function Face({ mood }) {
      const happy = ["done", "ticket", "wave"].includes(mood);
      const sad = mood === "fail" || mood === "cancel";
      const mode = happy ? "happy" : sad ? "sad" : mood;
      return h(
        "g",
        { transform: mood === "thinking" ? "translate(-2 45) rotate(-8 34 0)" : "translate(0 49)" },
        spot(16, 5, 4.8, 2.45, "#ffacac"),
        spot(53, 5, 4.8, 2.45, "#ffacac"),
        h(Eye, { x: 22, mode }),
        h(Eye, { x: 47, mode }),
        happy ? h(
          "g",
          null,
          path("M29 1Q34 3 40 1Q39 10 34 9Q30 8 29 1Z", navy),
          spot(34.5, 6, 3.1, 1.8, "#ff919b")
        ) : sad ? path("M31 5Q34 1 38 5") : mood === "thinking" ? spot(34, 4, 2.1, 2.7, navy) : path("M30 2Q34 7 39 2"),
        mood === "typing" || mood === "tool" ? path("M18 -8l6 3M51 -8l-6 3") : null
      );
    }
    function Keyboard() {
      return h(
        "g",
        null,
        path("M6 76L11 68H60L65 76V84Q65 87 62 87H6Q3 87 3 84V80Q3 77 6 76Z", "#d8e2f7"),
        path("M4 79L11 68H60L65 79Z", white),
        path("M8 74H62M18 68L15 79M28 68L26 79M38 68V74M48 68L50 79M56 68L59 79", "none", { strokeWidth: 1.4 }),
        path("M54 74H62L65 79H56Z", "#ffab42", { strokeWidth: 1.4 }),
        h(
          "g",
          { className: "dshw-tap-left" },
          path("M14 69Q13 60 23 60Q31 60 31 66Q31 72 18 72Q15 72 14 69Z", blue)
        ),
        h(
          "g",
          { className: "dshw-tap-right" },
          path("M40 67Q41 60 49 60Q58 61 57 70Q55 74 47 71Q40 71 40 67Z", blue)
        )
      );
    }
    function Flippers({ mood }) {
      if (mood === "typing" || mood === "tool") return h(Keyboard);
      if (mood === "ticket")
        return h(
          "g",
          null,
          path(
            "M20 60H53Q58 60 56 66L52 90L48 87L44 90L40 87L36 90L32 87L28 90L24 87L20 90L23 66Q23 62 20 60Z",
            white
          ),
          path("M29 68H48M28 73H43", "none", { stroke: "#a0afc5" }),
          path("M32 80l3 3 6-6", "none", { stroke: "#ef8f28" }),
          path("M13 67Q23 58 28 65Q31 72 15 76M61 64Q47 60 47 69Q47 74 60 76", blue)
        );
      if (mood === "thinking") return path("M61 63Q53 77 37 64Q29 55 42 55Q50 55 55 60", blue);
      const cheer = mood === "done";
      const wave = mood === "wave" || cheer;
      return h(
        "g",
        null,
        wave ? h("g", { className: "dshw-hello" }, path("M14 68Q1 60 3 49Q6 41 14 48Q20 54 19 61", blue)) : mood === "fail" ? path("M12 68Q7 58 13 54Q24 49 24 60Q23 66 17 69", blue) : null,
        cheer ? path("M51 64Q50 51 65 45Q76 43 71 56Q67 65 58 69", blue) : mood === "fail" ? path("M51 70Q37 66 44 56Q50 48 57 59Q60 63 58 67", blue) : mood === "sleep" ? path("M59 68Q53 78 42 73Q31 68 39 63Q44 60 55 62", blue) : path("M48 63Q44 77 53 81Q65 85 63 68Q62 64 60 62", blue, { className: "dshw-fin" })
      );
    }
    return function Whale({ mood, glasses }) {
      const asleep = mood === "sleep";
      return h(
        "svg",
        {
          viewBox: "0 0 100 100",
          className: "dshw-whale",
          fill: "none",
          stroke: navy,
          strokeWidth: 2.25,
          strokeLinecap: "round",
          strokeLinejoin: "round",
          "aria-hidden": true
        },
        h(
          "g",
          { className: "dshw-float" },
          h(
            "g",
            { className: "dshw-tail" },
            path(
              "M69 60Q82 56 81 48Q72 45 74 32Q75 29 80 31Q87 33 88 39Q93 35 98 38Q99 50 89 52Q87 65 75 70Z",
              blue
            ),
            path("M76 34Q81 33 85 40Q80 37 76 38Z", "#9fd4ff", { stroke: "none" })
          ),
          path(
            "M10 53C10 31 25 19 43 19C63 19 72 32 77 49Q80 55 84 52Q86 66 73 76Q63 84 40 83C21 83 10 72 10 53Z",
            blue
          ),
          path("M11 58Q19 73 41 74Q72 77 84 54Q84 70 67 78Q55 84 33 82Q14 79 11 58Z", "#3781df", {
            stroke: "none"
          }),
          path("M16 70C21 59 36 58 50 66Q68 76 81 64Q72 84 38 82Q24 81 16 70Z", white, { stroke: "none" }),
          path("M19 34Q25 24 40 22Q47 22 40 26Q26 34 19 34Z", "#aaddff", { stroke: "none" }),
          spot(18, 38, 2, 1.7, "#c0e6ff"),
          path("M61 30Q62 36 67 37Q62 38 61 44Q60 38 55 37Q60 36 61 30Z", "#ffe47c", {
            stroke: "#ffe47c",
            strokeWidth: 1.6
          }),
          asleep ? null : h(
            "g",
            { className: "dshw-spout", stroke: "#239bbb", strokeWidth: 1.2 },
            path("M43 16Q41 12 36 11C28 10 32 2 38 4Q45 6 43 16Z", "#46d4dc"),
            path("M47 16Q48 8 54 9Q60 13 53 14Q50 14 47 16Z", "#46d4dc"),
            spot(36, 6.8, 1.7, 1, "white")
          ),
          h(Face, { mood }),
          glasses,
          h(Flippers, { mood })
        )
      );
    };
  }

  // src/actor.js
  var frames = {
    idle: 0,
    wave: 0,
    typing: 1,
    tool: 1,
    thinking: 2,
    cancel: 2,
    done: 3,
    ticket: 3,
    fail: 4,
    sleep: 5
  };
  var palettes = { blue: ["#3382e9", "#9fdcff"], mint: ["#168a76", "#92efcc"], lilac: ["#8056d1", "#dcc2ff"] };
  function createActor(React) {
    const { createElement: h } = React;
    const Costume = createCostume(h);
    const reaction = createReactions(h);
    const Whale = createWhale(React);
    const Prop = createProp(React);
    function Effects({ mood }) {
      const path = (d, attrs) => h("path", { d, ...attrs });
      const pop = (x, y, speed, i, child) => h(
        "g",
        { key: i, transform: "translate(" + x + " " + y + ")" },
        h(
          "g",
          {
            className: "dshw-pop",
            style: { animationDuration: speed + "s", animationDelay: -0.29 * i + "s" }
          },
          child
        )
      );
      const dot = (r, fill) => h("circle", { cx: 0, cy: 0, r, fill });
      const star = (x, y, scale, i) => pop(
        x,
        y,
        1.2,
        i,
        path("M0 -10Q1 -1 8 0Q1 1 0 10Q-1 1 -8 0Q-1 -1 0 -10Z", {
          fill: "#ffe174",
          stroke: "#cb8129",
          transform: "scale(" + scale + ")"
        })
      );
      switch (mood) {
        case "ticket":
          return h(
            "g",
            { transform: "rotate(12 85 21)" },
            path("M76 7h19v27l-4 -3 -3 3 -3 -3 -3 3 -3 -3 -3 3Z", { fill: "white" }),
            path("M80 13h11m-11 4h8m-7 6 3 3 6-6", { strokeWidth: 2 })
          );
        case "wave":
          return pop(
            86,
            16,
            1.6,
            1,
            path("M0 7Q-13 -2 -7 -7Q-4 -10 0 -6Q4 -10 7 -7Q13 -2 0 7Z", { fill: "#ff98ac", stroke: "#ad496a" })
          );
        case "done":
          return [star(90, 18, 1, 1), star(12, 12, 0.68, 2), star(7, 32, 0.55, 3)];
        case "typing":
        case "thinking":
          return h(
            "g",
            null,
            path("M68 4q-6 0 -6 6v4q0 5 6 5h4l-1 5 7-5h14q6 0 6-6v-3q0-6-6-6Z", { fill: "#fff" }),
            [0, 1, 2].map(
              (i) => pop(72 + 8 * i, 12, mood === "typing" ? 0.68 : 1.45, i, dot(1.65, "currentColor"))
            )
          );
        case "tool":
          return h(
            "g",
            { transform: "translate(86 14)" },
            h(
              "g",
              { className: "dshw-spin" },
              dot(7, "#fff"),
              path("M0 -10v3M0 7v3M-10 0h3M7 0h3M-7 -7l2 2M5 5l2 2M7 -7l-2 2M-5 5l-2 2", { strokeWidth: 3.6 }),
              dot(2.5, "var(--aura)")
            )
          );
        case "fail":
          return pop(
            9,
            18,
            0.75,
            1,
            path("M-3 -7q0-4 3-4t3 4l-2 9h-2ZM-2 7a2 2 0 1 0 4 0a2 2 0 1 0 -4 0", {
              fill: "#ffb088",
              stroke: "#b54537"
            })
          );
        case "cancel":
          return h(
            "g",
            null,
            h("circle", { cx: 87, cy: 15, r: 8, fill: "white" }),
            path("M83 15h8", { strokeWidth: 2.8 })
          );
        case "sleep":
          return [0, 1].map(
            (i) => pop(
              79 + 12 * i,
              19 - 10 * i,
              2.5,
              i,
              path("M-4 -4h8l-8 8h8", { strokeWidth: 2.6, transform: "scale(" + (i ? 0.78 : 1) + ")" })
            )
          );
        default:
          return [pop(88, 20, 2.8, 1, dot(4.2, "var(--aura)")), pop(82, 10, 3.3, 2, dot(2.1, "white"))];
      }
    }
    return function Actor({ mood, color, skin, prop, outfit, cue }) {
      const url = useSkinUrl(React, skin?.blob);
      const pose = cue ? cue.motion === "study" ? "typing" : "idle" : prop === "glasses" || prop === "lens" ? "tool" : prop === "approval" || prop === "ask" ? "thinking" : mood;
      const frame = frames[pose] ?? 0;
      const extra = cue && reaction(cue.motion, true);
      const wear = !prop && ["idle", "typing", "wave"].includes(pose) ? cue?.wear || outfit : null;
      const accessory = wear && wear !== "none" ? h(Costume, { kind: wear, layout: url && skin.layout, typing: pose === "typing" }) : null;
      const specs = prop === "glasses" && !url;
      const [ink, aura] = palettes[color] || palettes.blue;
      return h(
        "span",
        {
          key: cue?.serial,
          className: "dshw-figure",
          "data-skit": cue?.motion,
          style: { color: ink, "--aura": aura },
          "aria-hidden": true
        },
        url ? h("span", {
          className: "dshw-sprite",
          style: {
            backgroundImage: "url(" + url + ")",
            backgroundSize: skin.layout === "single" ? "contain" : "300% 200%",
            backgroundPosition: skin.layout === "single" ? "center" : frame % 3 * 50 + "% " + (frame >= 3 ? 100 : 0) + "%"
          }
        }) : h(Whale, { mood: pose, glasses: specs ? h(Prop, { kind: prop }) : accessory }),
        h(
          "svg",
          {
            className: "dshw-accents",
            viewBox: "0 0 100 100",
            fill: "none",
            stroke: "currentColor",
            strokeWidth: 1.45,
            strokeLinejoin: "round",
            strokeLinecap: "round"
          },
          prop ? specs ? null : h(Prop, { kind: prop, skin: url && skin.layout }) : extra || h(Effects, { mood: pose }),
          url ? accessory : null,
          cue?.motion === "hide" ? h(
            "g",
            { stroke: "#523a29", strokeWidth: 2.4 },
            h("path", { d: "M15 48 H85 V95 H15Z", fill: "#dfa76a" }),
            h("path", { d: "M15 48H85L96 63H59L50 48L41 63H4Z", fill: "#ffd594" }),
            h("path", { d: "M38 78l4-4 4 4m-4-4v11m8-7 4-4 4 4m-4-4v11" })
          ) : null
        )
      );
    };
  }

  // src/companion.js
  var moods = {
    zh: {
      idle: "陪你开工",
      thinking: "思考中",
      tool: "工具执行中",
      typing: "敲键盘",
      done: "已完成",
      fail: "遇到问题",
      cancel: "已取消",
      sleep: "打个盹",
      ticket: "下班小票",
      wave: "你好呀"
    },
    en: {
      idle: "Ready",
      thinking: "Thinking",
      tool: "Using tools",
      typing: "Typing",
      done: "Finished",
      fail: "Needs attention",
      cancel: "Cancelled",
      sleep: "Resting",
      ticket: "Receipt",
      wave: "Hi there"
    }
  };
  var clamp = (x, max) => Math.max(4, Math.min(x, Math.max(max - 4, 4)));
  function dock(anchor, position, size) {
    const maxX = window.innerWidth - size, maxY = window.innerHeight - size;
    if (position) return [clamp(position[0] * maxX, maxX), clamp(position[1] * maxY, maxY)];
    const input = window.document.querySelector('[data-composer-input][contenteditable="true"]');
    const rect = input?.getBoundingClientRect();
    const bar = anchor?.getBoundingClientRect();
    return [
      clamp((rect?.right || bar?.right || maxX) - size + Math.round(size * 0.18), maxX),
      clamp((rect?.top || bar?.top - 60 || maxY) - size - 20, maxY)
    ];
  }
  function createCompanion(React, store) {
    const { useState, useRef, useEffect, createElement: h } = React;
    const SkinPicker = createSkinPicker(React);
    const Crew = createCrew(React), Actor = createActor(React);
    const { activity, updateDelightSettings: update } = store;
    function useLongThought(mood, live) {
      const [long, setLong] = useState(false);
      useEffect(() => {
        setLong(false);
        if (mood !== "thinking" || live) return;
        const timer = setTimeout(() => setLong(true), 1e4);
        return () => clearTimeout(timer);
      }, [mood, live]);
      return long;
    }
    function sceneText(mood, members, lang) {
      if (!members.length) return moods[lang][mood];
      const zh = lang === "zh";
      const n = members.filter((m) => !m.outcome || m.outcome === "start").length;
      const result = [n ? zh ? n + " 位协作中" : n + " working" : ""];
      for (const [outcome, word] of Object.entries(
        zh ? { done: "完成", fail: "异常", cancel: "取消" } : { done: "done", fail: "failed", cancel: "stopped" }
      )) {
        const count = members.filter((m) => m.outcome === outcome).length;
        if (count) result.push(count + " " + word);
      }
      return result.filter(Boolean).join(" · ");
    }
    function Partner({
      skin,
      liveMood,
      liveProp,
      sessionId,
      settings,
      openPage,
      useInput,
      buttonRef,
      mobile,
      language
    }) {
      const zh = language === "zh";
      const { snapshot, checkOut, promptTime, cue } = activity.useActivity();
      const revision = useInput((s) => s?.draftRev ?? s?.draft?.length ?? 0);
      const [typing, setTyping] = useState(false), [sleep, setSleep] = useState(false), [wave, setWave] = useState(false);
      const first = useRef(true);
      const [, refresh] = useState(0);
      const { members, mood: driver } = presentation(snapshot, sessionId, Date.now(), settings, liveMood);
      const size = (mobile ? { small: 44, regular: 56, large: 76 } : { small: 62, regular: 88, large: 118 })[settings.whaleSize];
      const [xy, setXY] = useState(() => dock(buttonRef.current, settings.whalePosition, size));
      const [carried, setCarried] = useState(false);
      const drag = useRef(null), suppress = useRef(false);
      const offer = driver === "idle" && !liveProp && !!promptTime && checkOut === sessionId && Date.now() - promptTime < 1e4;
      useEffect(() => {
        if (!promptTime) return;
        const timer = setTimeout(() => refresh(Date.now()), Math.max(0, 10020 - (Date.now() - promptTime)));
        return () => clearTimeout(timer);
      }, [promptTime]);
      useEffect(() => {
        if (first.current) {
          first.current = false;
          return;
        }
        setTyping(true);
        const end = setTimeout(() => setTyping(false), 1500);
        return () => clearTimeout(end);
      }, [revision]);
      useEffect(() => {
        setSleep(false);
        if (driver !== "idle") return;
        const pending = setTimeout(() => setSleep(true), 9e4);
        return () => clearTimeout(pending);
      }, [revision, driver, wave]);
      useEffect(() => {
        const place = () => {
          if (drag.current) return;
          const next = dock(buttonRef.current, settings.whalePosition, size);
          setXY((prev) => prev[0] === next[0] && prev[1] === next[1] ? prev : next);
        };
        place();
        const observer = new ResizeObserver(place);
        const input = document.querySelector("[data-composer-input]");
        for (const node of [input, input?.parentElement, buttonRef.current?.parentElement, document.body])
          if (node) observer.observe(node);
        window.addEventListener("resize", place);
        const t = setTimeout(place, 420);
        return () => {
          clearTimeout(t);
          observer.disconnect();
          window.removeEventListener("resize", place);
        };
      }, [settings.whalePosition, size]);
      function openTicket() {
        openPage("ticket");
      }
      function move(e) {
        const p = drag.current;
        if (!p || p.id !== e.pointerId) return;
        if (Math.abs(e.clientX - p.x) + Math.abs(e.clientY - p.y) < 5 && !suppress.current) return;
        if (!suppress.current) setCarried(true);
        suppress.current = true;
        const next = [
          clamp(p.xy[0] + e.clientX - p.x, window.innerWidth - size),
          clamp(p.xy[1] + e.clientY - p.y, window.innerHeight - size)
        ];
        p.pending = next;
        setXY(next);
      }
      function release(e) {
        const p = drag.current;
        if (!p || p.id !== e.pointerId) return;
        drag.current = null;
        setCarried(false);
        if (!p?.pending) return;
        if (e.type !== "pointerup") {
          setXY(p.xy);
          return;
        }
        update({
          whalePosition: p.pending.map(
            (v, i) => Math.min(1, v / Math.max(1, (i ? window.innerHeight : window.innerWidth) - size))
          )
        });
      }
      const mood = offer ? "ticket" : driver !== "idle" ? driver : members.some((m) => !m.outcome || m.outcome === "start") ? "thinking" : typing ? "typing" : wave ? "wave" : sleep ? "sleep" : "idle";
      const prop = pickProp(mood, liveProp, members, snapshot, sessionId, useLongThought(mood, liveProp));
      const acting = !offer && !carried ? idleCue(cue, sessionId, settings, driver, liveProp || prop, members) : null;
      const waiting = prop === "approval" || prop === "ask";
      const title = (waiting || !members.length) && prop ? propLabel(prop, zh) : sceneText(mood, members, language);
      const left = xy[0] > (window.innerWidth - size) / 2;
      const space = left ? xy[0] : window.innerWidth - xy[0] - size;
      return h(
        "div",
        {
          className: "dshw-dock",
          style: {
            width: size,
            height: size,
            left: xy[0],
            top: xy[1],
            "--available": Math.max(0, space - 5) + "px"
          },
          "data-carried": carried,
          "data-side": left ? "left" : "right",
          "data-mood": mood
        },
        h(
          "button",
          {
            className: "dshw-actor",
            type: "button",
            title: title + (zh ? " · 拖动换位置" : " · Drag to move"),
            "aria-label": zh ? "打开伙伴面板" : "Open buddy",
            onPointerDown: (e) => {
              if (e.button !== 0 || !e.isPrimary || drag.current) return;
              drag.current = { x: e.clientX, y: e.clientY, xy, id: e.pointerId };
              suppress.current = false;
              e.currentTarget.setPointerCapture(e.pointerId);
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
                suppress.current = false;
                return;
              }
              if (offer) openTicket();
              else openPage("partner");
            }
          },
          h(Actor, { mood, prop, skin, cue: acting, outfit: settings.outfit, color: settings.whaleColor })
        ),
        offer ? h(
          "button",
          { type: "button", className: "dshw-offer", onClick: openTicket },
          zh ? "查看下班小票" : "View receipt"
        ) : members.length ? h(
          "span",
          { className: "dshw-fleet", "data-small": space < 170 },
          h(Crew, { members, language }),
          h("span", { className: "dshw-count", role: "status" }, title)
        ) : prop || !["idle", "typing", "wave", "sleep"].includes(mood) ? h("span", { className: "dshw-state" }, title) : null
      );
    }
    function PartnerPanel({ skins, liveMood, liveProp, sessionId, settings, language, toggleRow }) {
      const zh = language === "zh";
      const { snapshot } = activity.useActivity();
      const [start, setStart] = useState(null), [elapsed2, setElapsed] = useState(0);
      const [pose, setPose] = useState(null);
      const [draft, setDraft] = useState(null);
      useEffect(() => {
        if (start === null) return;
        const interval = setInterval(() => {
          const n = Date.now() - start;
          setElapsed(n);
          if (n >= 9500) setStart(null);
        }, 180);
        return () => clearInterval(interval);
      }, [start]);
      const preview = start !== null ? rehearsal(elapsed2) : null;
      const live = presentation(snapshot, sessionId, Date.now(), settings, liveMood);
      const manual = props[pose];
      const members = preview ? preview.members : pose ? [] : live.members;
      const mood = preview ? preview.mood : manual?.[2] || pose || (live.mood === "idle" && members.some((m) => !m.outcome || m.outcome === "start") ? "thinking" : live.mood);
      const long = useLongThought(mood, liveProp);
      const prop = manual ? pose : pose || settings.quiet && !preview ? null : pickProp(mood, preview ? null : liveProp, members, preview ? null : snapshot, sessionId, long);
      return h(
        "section",
        { className: "dshw-options" },
        h(
          "div",
          { className: "dshw-stage", "data-mood": mood },
          h(
            "span",
            { className: "dshw-mode" },
            preview || pose || draft ? zh ? "本地预览" : "Preview" : zh ? "当前会话" : "Live session"
          ),
          h(
            "div",
            { className: "dshw-cast" },
            members.length ? h(Crew, { members, language }) : null,
            h(Actor, {
              mood,
              prop,
              skin: draft || skins.active,
              outfit: settings.outfit,
              color: settings.whaleColor
            })
          ),
          h(
            "div",
            { className: "dshw-caption", "aria-live": "polite" },
            prop && !members.length ? propLabel(prop, zh) : sceneText(mood, members, language)
          )
        ),
        h(
          "details",
          {
            className: "dshg-details dshw-demo",
            onToggle: (e) => {
              if (!e.currentTarget.open) {
                setPose(null);
                setStart(null);
              }
            }
          },
          h(
            "summary",
            null,
            zh ? "动作预览" : "Preview poses",
            h("span", { className: "dshg-row-hint" }, zh ? "动作、道具与协作" : "Poses, props and teamwork")
          ),
          h(
            "div",
            { className: "dshw-poses" },
            ["idle", "typing", "thinking", "fail", "done", "sleep", ...Object.keys(props)].map(
              (id) => h(
                "button",
                {
                  key: id,
                  className: "dshg-reset",
                  type: "button",
                  "aria-pressed": pose === id,
                  onClick: () => {
                    setStart(null);
                    setPose(pose === id ? null : id);
                  }
                },
                propLabel(id, zh) || moods[language][id]
              )
            )
          ),
          h(
            "div",
            { className: "dshw-actions" },
            h(
              "button",
              {
                type: "button",
                className: "dshg-save",
                onClick: () => {
                  setPose(null);
                  setElapsed(0);
                  setStart(start === null ? Date.now() : null);
                }
              },
              preview ? zh ? "停止预览" : "Stop" : zh ? "预演多 Agent 协作" : "Preview teamwork"
            )
          )
        ),
        toggleRow(
          "companion",
          zh ? "常驻小鲸鱼" : "Show companion",
          zh ? "拖动调整位置，点击打开伙伴页" : "Drag to move, click to open this panel."
        ),
        toggleRow(
          "collaboration",
          zh ? "多 Agent 动画" : "Agent animations",
          zh ? "在伙伴身边显示协作中的助手" : "Show helpers next to your whale."
        ),
        h(
          "details",
          { className: "dshg-details dshw-look" },
          h(
            "summary",
            null,
            zh ? "伙伴外观" : "Appearance",
            h("span", { className: "dshg-row-hint" }, zh ? "换图、装扮与大小" : "Image, outfits and size")
          ),
          h(
            "div",
            { className: "dshw-poses dshw-outfits", role: "group", "aria-label": zh ? "装扮" : "Outfits" },
            Object.entries(outfits).map(
              ([id, labels2]) => h(
                "button",
                {
                  key: id,
                  type: "button",
                  className: "dshg-reset",
                  "aria-pressed": id === settings.outfit,
                  onClick: (event) => {
                    setStart(null);
                    setPose("idle");
                    update({ outfit: id });
                    event.currentTarget.closest(".dshw-options")?.querySelector(".dshw-stage")?.scrollIntoView({ block: "nearest" });
                  }
                },
                labels2[zh ? 0 : 1]
              )
            )
          ),
          h(SkinPicker, { zh, skins, draft, setDraft }),
          h(
            "div",
            { className: "dshw-actions" },
            h("span", { className: "dshg-row-hint" }, zh ? "大小" : "Size"),
            h(
              "div",
              { className: "dshg-segment dshw-sizes" },
              ["small", "regular", "large"].map(
                (key, i) => h(
                  "button",
                  {
                    type: "button",
                    key,
                    className: "dshg-seg-btn",
                    "aria-pressed": settings.whaleSize === key,
                    onClick: () => update({ whaleSize: key })
                  },
                  zh ? ["小", "标准", "大"][i] : ["S", "M", "L"][i]
                )
              )
            ),
            h(
              "button",
              { className: "dshg-reset", type: "button", onClick: () => update({ whalePosition: null }) },
              zh ? "回到输入框旁" : "Reset position"
            )
          ),
          h(
            "div",
            { className: "dshw-actions" },
            h("span", { className: "dshg-row-hint" }, zh ? "光晕" : "Glow"),
            ["blue", "mint", "lilac"].map(
              (c, i) => h("button", {
                type: "button",
                key: c,
                className: "dshw-skin",
                "aria-label": zh ? ["海蓝光晕", "薄荷光晕", "丁香光晕"][i] : c + " aura",
                "aria-pressed": settings.whaleColor === c,
                onClick: () => update({ whaleColor: c }),
                style: { background: ["#499dfc", "#47bdae", "#a58bf7"][i] }
              })
            )
          )
        )
      );
    }
    return { Partner, PartnerPanel };
  }

  // src/gallery.js
  function createGallery({ createElement: h, useState }, { updateDelightSettings }) {
    return function Gallery({ settings, habits, language, copy }) {
      const zh = language === "zh";
      const [sample, setSample] = useState("");
      const stamp = stampKeyForReply(sample.trim(), 0);
      const unlocked = unlockedPersonalEggs(habits);
      const active = resolvePersonalEgg(settings, habits);
      const earned = habits.journal.earned;
      const dated = growthEggs.slice().sort((a, b) => (earned[b.id] || "").localeCompare(earned[a.id] || ""));
      const count = dated.filter((egg) => earned[egg.id]).length;
      const card = (egg) => {
        const found = unlocked.includes(egg);
        const equipped = active === egg;
        const hidden = !found && egg.rarity === "secret";
        const name = hidden ? zh ? "隐藏成就" : "Secret stamp" : egg.name[language];
        const hint = hidden && !growthEggs.includes(egg) ? zh ? "试试组合触发词" : "Try a combination" : egg.hint[language];
        const date = earned[egg.id];
        const progress = egg.id === "angler" ? Math.min(100, habits.triggers.fish || 0) + " / 100" : egg.id === "caffeine" ? coffeeProgress(habits.journal) + " / 5" : egg.id === "harbor" && habits.journal.pending.length ? zh ? "等待收录" : "Pending" : "";
        return h(
          "button",
          {
            key: egg.id,
            type: "button",
            className: "dshg-egg",
            disabled: !found,
            "data-unlocked": found,
            "data-equipped": equipped,
            "data-rarity": egg.rarity || "normal",
            "aria-pressed": equipped,
            title: hint,
            onClick: () => updateDelightSettings({ favoriteEgg: egg.id })
          },
          h(
            "span",
            { className: "dshg-card-head" },
            name,
            egg.rarity ? h(
              "span",
              { className: "dshg-rarity" },
              egg.rarity === "rare" ? zh ? "稀有" : "Rare" : zh ? "隐藏" : "Secret"
            ) : null
          ),
          h(
            "span",
            { className: "dshg-egg-badge", "data-tone": egg.tone },
            hidden ? "？" : egg.badge[language]
          ),
          !found && progress && h("span", { className: "dshg-journal-count" }, progress),
          h(
            "span",
            { className: "dshg-egg-hint" },
            date && date + " · ",
            equipped ? "✓ " + copy.equipped : found ? copy.unlocked : hint
          )
        );
      };
      return h(
        "div",
        { className: "dshg-gallery" },
        h(
          "section",
          { className: "dshg-journal" },
          h(
            "div",
            { className: "dshg-night" },
            h(
              "svg",
              { viewBox: "0 0 150 66", "aria-hidden": true },
              h("path", { d: "M0 49Q35 29 78 47T158 27V76H0Z", fill: "#68c5e9", opacity: 0.34 }),
              h("path", { d: "M0 52Q34 62 73 48T157 51V76H0Z", fill: "#a7f6ec", opacity: 0.42 }),
              h("path", {
                d: "M15 35L38 22L59 29L80 12L104 26L128 17",
                fill: "none",
                stroke: "#bde9ff",
                strokeDasharray: "3 3"
              }),
              [
                [15, 35],
                [38, 22],
                [59, 29],
                [80, 12],
                [104, 26],
                [128, 17]
              ].map(
                ([x, y], i) => h("path", {
                  key: i,
                  transform: "translate(" + x + " " + y + ")",
                  d: "M0 -7Q1 -1 6 0Q1 1 0 7Q-1 1 -6 0Q-1 -1 0 -7Z",
                  fill: i < count ? "#ffe691" : "#c8eaff",
                  opacity: i < count ? 1 : 0.55
                })
              )
            ),
            h("strong", null, zh ? "鲸鱼成长日记" : "Whale diary"),
            h("span", null, (zh ? "航行印章  " : "Voyage stamps  ") + count + " / 6")
          ),
          h(
            "p",
            { className: "dshg-row-hint" },
            !settings.trackHabits ? zh ? "开启上方习惯统计后开始记录。" : "Enable habit tracking above to start." : zh ? "点已解锁的章用作回响章。按日期出的小票会印上本期新章。" : "Pick an unlocked stamp. Dated receipts feature a new stamp from that period."
          ),
          h("div", { className: "dshg-eggs" }, dated.map(card))
        ),
        h(
          "div",
          { className: "dshg-card-head" },
          zh ? "我的回响章" : "Signature stamps",
          h("span", null, unlocked.length + " / " + PERSONAL_EGGS.length)
        ),
        h("progress", {
          className: "dshg-progress",
          value: unlocked.length,
          max: PERSONAL_EGGS.length,
          "aria-label": copy.unlockedTitle
        }),
        unlocked.length > 0 && h("p", { className: "dshg-row-hint" }, copy.equipHint),
        h(
          "div",
          { className: "dshg-trial" },
          h("input", {
            className: "dshg-input",
            value: sample,
            maxLength: 500,
            "aria-label": zh ? "本地试盖" : "Stamp preview",
            placeholder: zh ? "输入一句回复试盖，不会发送或保存" : "Try a reply locally. Nothing is saved.",
            onChange: (e) => setSample(e.target.value)
          }),
          h(
            "output",
            { "aria-live": "polite", className: "dshg-egg-badge", "data-tone": STAMP_TONES[stamp] },
            stamp && TURN_STAMP_WORDS[language][stamp]
          )
        ),
        h(
          "div",
          { className: "dshg-eggs" },
          PERSONAL_EGGS.filter((egg) => !growthEggs.includes(egg)).map(card)
        ),
        h("h3", { className: "dshg-group-title" }, zh ? "回复印章" : "Reply stamps"),
        h(
          "div",
          { className: "dshg-outcomes" },
          Object.entries(TURN_STAMP_WORDS[language]).map(
            ([key, word]) => h("span", { key, className: "dshg-egg-badge", "data-tone": STAMP_TONES[key] }, word)
          )
        ),
        h(
          "p",
          { className: "dshg-row-hint" },
          zh ? "回复印章按文本推断，测试结论请以实际输出为准。" : "Reply stamps use text cues. Refer to the test output for results."
        )
      );
    };
  }

  // src/theater.js
  function previewScene(key, step = 1) {
    const story = stories[key];
    const total = story?.frames.length;
    const frame = story ? story.frames[step - 1] : programmer[key][1];
    return { prompt: key, word: story?.word || programmer[key][0], step, total, ...frame };
  }
  function startPreview(previous, key, action, now) {
    const total = stories[key]?.frames.length;
    const same = previous.prompt === key;
    const recent = same && now >= previous.at && now - previous.at < 9e4;
    let step = 1;
    if (action === "replay" && same) step = previous.step;
    if (action === "next" && total && recent) step = previous.step % total + 1;
    return {
      ...previewScene(key, step),
      mode: action === "all" && total ? "all" : "single",
      serial: previous.serial + 1,
      at: now
    };
  }
  function endPreview(scene2) {
    return scene2.mode === "all" || scene2.mode === "single" ? { ...scene2, mode: "idle" } : scene2;
  }
  function finishScene(scene2, now) {
    if (scene2.mode === "all" && scene2.step < scene2.total) {
      return {
        ...previewScene(scene2.prompt, scene2.step + 1),
        mode: "all",
        at: now,
        serial: scene2.serial + 1
      };
    }
    return endPreview(scene2);
  }
  function createTheater(React) {
    const { createElement: h, useState, useEffect, useRef } = React;
    const Actor = createActor(React);
    const Sticker = createPromptArt(h);
    function Stage({ skin, settings, t, onPlay, interrupted }) {
      const [scene2, setScene] = useState(() => ({ ...previewScene("sure"), mode: "idle", serial: 0 }));
      const stage = useRef(null);
      const blocked = settings.quiet || interrupted;
      const playing = !blocked && scene2.mode !== "idle";
      const all = playing && scene2.mode === "all";
      const matching = {
        opening: t("句首", "Opening"),
        ending: t("句尾", "Ending"),
        handoff: t("试试复读", "Try repeating")
      };
      useEffect(() => {
        stage.current?.previousElementSibling?.scrollIntoView({ block: "start" });
      }, []);
      useEffect(() => {
        if (blocked) setScene(endPreview);
      }, [blocked]);
      useEffect(() => {
        if (!playing) return;
        const timer = window.setTimeout(() => {
          const now = performance.now();
          const hidden = document.hidden;
          setScene((current) => {
            if (current !== scene2) return current;
            return hidden ? endPreview(current) : finishScene(current, now);
          });
        }, showTime(scene2) + 100);
        const hide = () => {
          if (document.hidden) setScene(endPreview);
        };
        document.addEventListener("visibilitychange", hide);
        return () => {
          window.clearTimeout(timer);
          document.removeEventListener("visibilitychange", hide);
        };
      }, [scene2, playing]);
      function show(key, action) {
        if (settings.quiet || document.hidden) return;
        onPlay();
        const now = performance.now();
        setScene((s) => startPreview(s, key, action, now));
        stage.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
      function row(key, word, detail) {
        return h(
          "button",
          {
            type: "button",
            key,
            className: "dshg-pack-effect",
            disabled: settings.quiet,
            "aria-pressed": scene2.prompt === key,
            "aria-label": t("试播彩蛋 ", "Preview skit ") + word,
            onClick: () => show(key, "next")
          },
          h("strong", null, word),
          h("span", { className: "dshg-row-hint" }, detail),
          h("span", { className: "dshg-play", "aria-hidden": true }, "▷")
        );
      }
      const progress = scene2.total ? scene2.step + " / " + scene2.total : t("单幕", "Single");
      return h(
        React.Fragment,
        null,
        !settings.quiet && h(
          "div",
          { className: "dsht-pin", ref: stage },
          h(
            "div",
            { className: "dsht-stage", "data-show": scene2.prompt, "data-mode": playing ? scene2.mode : "idle" },
            h(
              "div",
              { className: "dsht-actor" },
              h(Actor, {
                skin,
                color: settings.whaleColor,
                outfit: settings.outfit,
                mood: "idle",
                cue: playing ? scene2 : null
              })
            ),
            h(
              "div",
              { className: "dsht-script" },
              h(
                "div",
                { className: "dsht-title" },
                h("strong", null, scene2.word),
                h("span", null, progress)
              ),
              h(
                "div",
                { role: "status", "aria-live": "polite", "aria-atomic": true, className: "dsht-line" },
                playing ? h(Sticker, { key: scene2.serial, burst: scene2, inline: true }) : h("span", null, scene2.serial ? scene2.caption : t("选择剧目，伙伴来演。", "Choose a skit below."))
              ),
              h(
                "div",
                { className: "dsht-controls" },
                scene2.total && h("button", {
                  type: "button",
                  className: "dsht-all",
                  "data-running": all,
                  onClick: () => all ? setScene(endPreview) : show(scene2.prompt, "all")
                }, all ? t("停止连播", "Stop") : t("整组连播", "Play all")),
                h("button", {
                  type: "button",
                  className: "dsht-once",
                  onClick: () => show(scene2.prompt, "replay")
                }, scene2.serial ? t("重播本幕", "Replay") : t("试播本幕", "Preview"))
              )
            )
          )
        ),
        h("p", { className: "dshg-row-hint" }, t(
          "点剧名逐幕试播。整组连播从第一幕开始，播完自动停止。试播不计入统计。",
          "Click a title to step through scenes. Play all runs once from scene 1. Previews do not count."
        )),
        h("h3", { className: "dshg-group-title" }, t("连续剧情", "Stories")),
        ...Object.entries(stories).map(([key, s]) => row(
          key,
          s.word,
          s.frames.length + t(" 幕 · ", " scenes · ") + (matching[s.match] || t("连续点击", "Repeat"))
        )),
        h("p", { className: "dshg-row-hint" }, t(
          "草稿里连写「你来做，你来做！」可直达第二幕。清空后 90 秒内再输入同组词可续播。",
          "Type 你来做，你来做！ for scene 2. Clear and retype within 90 seconds to continue."
        )),
        h("h3", { className: "dshg-group-title" }, t("程序员精神状态", "Developer mood")),
        ...Object.entries(programmer).map(([key, [word, frame]]) => row(key, word, frame.caption))
      );
    }
    return function Theater(props2) {
      const [open, setOpen] = useState(false);
      const { t } = props2;
      return h(
        "details",
        {
          className: "dshg-details dshp-skits",
          onToggle: (e) => setOpen(e.currentTarget.open)
        },
        h(
          "summary",
          null,
          t("原创小剧场", "Original skits"),
          h("span", { className: "dshg-row-hint" }, t("整组连播 · 程序员梗", "Play all · Coding jokes"))
        ),
        open && h(Stage, props2)
      );
    };
  }

  // packs/desk.json
  var desk_default2 = {
    id: "suler.desk",
    name: "工位小剧场",
    version: "1.0.0",
    author: "SulerPociato",
    license: "MIT",
    effects: [
      { trigger: "来杯拿铁", effect: "coffee" },
      { trigger: "今晚发版", effect: "firework" },
      { trigger: "休息一下", effect: "personal", stamp: "充电中", tone: "blue" }
    ]
  };

  // src/pack-panel.js
  function serialize({ enabled, ...pack }) {
    return JSON.stringify(pack, null, 2);
  }
  function download(pack) {
    const file = new Blob([serialize(pack)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = pack.id + ".json";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1e3);
  }
  function createPackPanel(React, store, SettingSwitch) {
    const { createElement: h, useState, useRef, useEffect } = React;
    const Burst = createEffects(React);
    const Theater = createTheater(React);
    const Designer = createDesigner(React);
    return function PackPanel({ language, settings, skin }) {
      const zh = language === "zh";
      const t = (cn, en) => zh ? cn : en;
      const { packs, customTrigger } = settings;
      const [tab, setTab] = useState("local");
      const [preview, setPreview] = useState(null);
      const [error, setError] = useState("");
      const [draft, setDraft] = useState("");
      const [form, setForm] = useState(() => newForm(zh));
      const [index, select] = useState(0);
      const [visual, setVisual] = useState(true);
      const dirty = useRef(false);
      const [submission, setSubmission] = useState(null);
      const [copied, setCopied] = useState("");
      const [rehearsal2] = useState(createSequence);
      const [burst, setBurst] = useState(null);
      const input = useRef(null);
      const editor = useRef(null);
      const timer = useRef();
      const serial = useRef(0);
      const request = useRef(null);
      const [catalog, setCatalog] = useState(null);
      const [loading, setLoading] = useState(false);
      const [failed2, setFailed] = useState(false);
      const [query, setQuery] = useState("");
      const [expanded, setExpanded] = useState("");
      const reasons = {
        invalid: t("请检查 JSON、必填字段和效果名称。", "Check JSON, fields and effects."),
        duplicate: t("同一 ID 已安装相同或更高版本。", "Same or newer version already installed."),
        conflict: t(
          "触发词与内置词、专属词或其他彩蛋包冲突。",
          "A trigger conflicts with an existing trigger."
        ),
        limit: t("最多安装 8 个包。", "Up to 8 installed packs."),
        size: t("文件不能超过 16 KB。", "File exceeds 16 KB."),
        identity: t("同一 ID 的作者或许可证不一致，无法覆盖。", "Author or license mismatch for this ID."),
        license: t("投稿支持的许可证有 ", "Supported licenses include ") + LICENSES.join(", "),
        version: t(
          "请使用三段数字版本号，去掉多余的前导零。",
          "Use three version numbers without leading zeros."
        )
      };
      const reason = (e) => reasons[e.message] || reasons.invalid;
      const button = (name, onClick, primary = false, props2 = {}) => h(
        "button",
        {
          type: "button",
          className: primary ? "dshg-save" : "dshg-reset",
          onClick,
          ...props2
        },
        name
      );
      const hint = (message) => h("p", { className: "dshg-row-hint" }, message);
      const actions = (...children) => h("div", { className: "dshg-actions" }, ...children);
      const alert = (message) => message && h("p", { role: "alert", className: "dshg-message", "data-error": true }, message);
      useEffect(
        () => () => {
          request.current?.abort();
          clearTimeout(timer.current);
        },
        []
      );
      function clearBurst() {
        clearTimeout(timer.current);
        setBurst(null);
      }
      function navigate(next) {
        setTab(next);
        setError("");
        clearBurst();
        setCopied("");
      }
      function inspect(raw) {
        setPreview(planInstall(raw, store.getSettings().packs, store.getSettings().customTrigger).pack);
        setError("");
      }
      async function read2(event) {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;
        setPreview(null);
        if (file.size > MAX_BYTES) return setError(reasons.size);
        try {
          inspect(JSON.parse(await file.text()));
        } catch (e) {
          setError(reason(e));
        }
      }
      function update(next) {
        store.updateDelightSettings({ packs: next });
        setPreview(null);
        setError("");
      }
      function install(pack) {
        const current = store.getSettings();
        try {
          update(planInstall(pack, current.packs, current.customTrigger).next);
          return true;
        } catch (e) {
          setError(reason(e));
        }
      }
      async function refresh() {
        if (request.current) return;
        setLoading(true);
        setError("");
        setFailed(false);
        const controller = new AbortController();
        request.current = controller;
        try {
          const list = await fetchCatalog(controller.signal);
          setCatalog(list);
          const habits = store.getHabits();
          const pending = habits.journal.pending;
          if (store.getSettings().trackHabits && pending.length && !store.getSettings().quiet) {
            const marks = await Promise.all(list.map(fingerprint)).catch(() => []);
            const match = marks.find((key) => pending.includes(key));
            if (match && !controller.signal.aborted) store.recordHabit("listed", match);
          }
        } catch {
          setFailed(true);
        } finally {
          request.current = null;
          setLoading(false);
        }
      }
      function play(event, item) {
        const node = event.currentTarget.querySelector("strong");
        const measured = measureTrigger(projectComposer(node), 0, item.trigger);
        if (!measured || settings.quiet) return;
        clearTimeout(timer.current);
        const now = performance.now();
        const cue = rehearsal2.next(item.prompt, now);
        rehearsal2.commit(cue, now);
        setBurst({
          id: ++serial.current,
          kind: item.effect,
          ...item.prompt ? {
            prompt: item.prompt,
            caption: cue.caption || promptLine(item.prompt),
            art: cue.art,
            step: cue.step,
            total: cue.total,
            duration: showTime(cue)
          } : {},
          token: item.trigger,
          stamp: randomStamp(item),
          tone: item.tone,
          ...measured
        });
        timer.current = setTimeout(() => setBurst(null), showTime(cue) + 40);
      }
      function effects2(pack) {
        return pack.effects.map(
          (item) => h(
            "button",
            {
              type: "button",
              className: "dshg-pack-effect",
              key: item.trigger,
              onClick: (event) => play(event, item),
              disabled: settings.quiet,
              "aria-label": t("试播 ", "Play ") + item.trigger
            },
            h("strong", null, item.trigger),
            item.effect === "personal" ? h("span", { className: "dshg-egg-badge", "data-tone": item.tone }, item.stamp) : h("span", { className: "dshg-row-hint" }, DELIGHT_LABELS[language][item.effect]),
            h("span", { className: "dshg-play", "aria-hidden": true }, settings.quiet ? "" : "▷")
          )
        );
      }
      function card(pack, control, body, buttons) {
        return h(
          "section",
          { className: "dshg-profile dshg-pack", key: pack.id },
          h("div", { className: "dshg-card-head" }, h("span", null, pack.name), control),
          h(
            "div",
            { className: "dshg-row-hint" },
            [pack.author, "v" + pack.version, pack.license].join("  ·  ")
          ),
          h("div", { className: "dshg-row-hint" }, pack.id),
          body,
          buttons
        );
      }
      const tag = (label) => h("span", { className: "dshg-rarity" }, label);
      const previous = (p) => packs.find((pack) => pack.id === p.id);
      const installLabel = (p) => previous(p) ? t("更新至 ", "Update to ") + "v" + p.version : t("安装并启用", "Install and enable");
      function edit(text2) {
        dirty.current = true;
        setDraft(text2);
        setSubmission(null);
        setCopied("");
        setError("");
      }
      function submit(pack) {
        if (dirty.current && draft.trim() && (!submission || serialize(submission) !== serialize(pack)) && !window.confirm(t("替换尚未保存的创作草稿？", "Replace your current draft?")))
          return;
        navigate("create");
        setVisual(false);
        select(0);
        edit(serialize(pack));
        dirty.current = false;
        validate(serialize(pack));
      }
      function validate(text2) {
        try {
          if (new TextEncoder().encode(text2).length > MAX_BYTES) throw Error("size");
          const pack = validatePublicPack(JSON.parse(text2));
          setSubmission(pack);
          setError("");
        } catch (e) {
          setSubmission(null);
          setError(reason(e));
        }
      }
      async function copy(pack) {
        try {
          await navigator.clipboard.writeText(serialize(pack));
          setCopied(t("已复制，请粘贴到投稿表单。", "Copied. Paste into the submission form."));
        } catch {
          const box = document.createElement("textarea");
          box.value = serialize(pack);
          box.setAttribute("readonly", "");
          box.style.cssText = "position:fixed;left:-10000px";
          document.body.appendChild(box);
          box.select();
          let ok = false;
          try {
            ok = document.execCommand("copy");
          } catch {
          } finally {
            box.remove();
          }
          setCopied(
            ok ? t("已复制", "Copied") : t(
              "剪贴板不可用，请下载 JSON 后手动复制。",
              "Clipboard unavailable. Save JSON and copy manually."
            )
          );
        }
      }
      function prompts() {
        const label = t("中文提示词与趣味彩蛋", "Chinese prompts and skits");
        const groups = PROMPTS.filter((g) => !g.hidden);
        return h(
          "section",
          { className: "dshp-prompts" },
          h(
            "div",
            { className: "dshg-card-head" },
            label,
            h(SettingSwitch, {
              label,
              checked: settings.promptEggs,
              onChange: (promptEggs) => store.updateDelightSettings({ promptEggs })
            })
          ),
          h(
            "details",
            { className: "dshg-details" },
            h(
              "summary",
              null,
              t("查看与试播", "Phrases and previews"),
              h(
                "span",
                { className: "dshg-row-hint" },
                t("常用说法 · ", "Everyday phrases · ") + groups.length + t(" 组", " groups")
              )
            ),
            hint(
              t(
                "选词参考 WildChat-Chinese 的 GPT-3.5 和 GPT-4 对话样本，另含手写变体。用简繁体输入后稍停，专属词和已启用的彩蛋包优先。",
                "Selected from a WildChat-Chinese sample (GPT-3.5 and GPT-4), with added variants. Pause after typing. Custom triggers and packs take priority."
              )
            ),
            ...[false, true].map(
              (opening) => h(
                "div",
                { key: String(opening) },
                h(
                  "h3",
                  { className: "dshg-group-title" },
                  opening ? t("句首可接内容", "At the start of a request") : t("单独输入", "Standalone")
                ),
                groups.filter((g) => !!g.opening === opening).map(
                  ({ key, words, lines }) => h(
                    "button",
                    {
                      type: "button",
                      key,
                      className: "dshg-pack-effect",
                      disabled: settings.quiet,
                      "data-playing": burst?.prompt === key && !settings.quiet,
                      "aria-label": t("试播提示词 ", "Preview phrase ") + words[0],
                      onClick: (e) => play(e, { trigger: words[0], effect: "prompt", prompt: key })
                    },
                    h("strong", null, words[0]),
                    h(
                      "span",
                      { className: "dshg-row-hint" },
                      key === "han" ? t(
                        "请用中文 · 单独输入「中文」「说中文」等也可",
                        "请用中文 · Standalone 中文 or 说中文"
                      ) : words.slice(1).join("、") || lines[0]
                    ),
                    h("span", { className: "dshg-play", "aria-hidden": true }, "▷")
                  )
                )
              )
            )
          ),
          h(Theater, { settings, skin, t, interrupted: !!burst, onPlay: clearBurst })
        );
      }
      function local() {
        return h(
          React.Fragment,
          null,
          hint(
            t(
              "本地导入或试播，单包最多 16 KB。更新时保留原开关。",
              "Import and preview offline. Up to 16 KB. Updates preserve enablement."
            )
          ),
          h("input", {
            ref: input,
            hidden: true,
            type: "file",
            accept: ".json,application/json",
            onChange: read2
          }),
          actions(
            button(t("导入 JSON", "Import JSON"), () => input.current.click(), true),
            button(t("预览示例包", "Preview example"), () => {
              try {
                inspect(desk_default2);
              } catch (e) {
                setPreview(null);
                setError(reason(e));
              }
            }),
            button(t("下载模板", "Get template"), () => download(desk_default2))
          ),
          alert(error),
          preview && card(
            preview,
            tag(t("预览", "Preview")),
            effects2(preview),
            actions(
              button(installLabel(preview), () => install(preview), true),
              button(t("投稿到 GitHub", "Submit to GitHub"), () => submit(preview)),
              button(t("取消", "Cancel"), () => setPreview(null))
            )
          ),
          prompts(),
          h("h3", { className: "dshg-group-title" }, t("已安装 · ", "Installed · ") + packs.length + " / 8"),
          !packs.length && hint(t("从社区广场安装作品，或导入本地文件。", "Browse Community or make a pack in Create.")),
          packs.map(
            (pack) => card(
              pack,
              h(SettingSwitch, {
                label: pack.name,
                checked: pack.enabled,
                onChange: (enabled) => update(packs.map((p) => p.id === pack.id ? { ...p, enabled } : p))
              }),
              h(
                "details",
                { className: "dshg-details" },
                h(
                  "summary",
                  null,
                  t("试播与管理", "Preview and manage"),
                  h("span", { className: "dshg-row-hint" }, pack.effects.length + t(" 个效果", " effects"))
                ),
                effects2(pack),
                actions(
                  button(t("导出 JSON", "Export JSON"), () => download(pack)),
                  button(t("投稿到 GitHub", "Submit to GitHub"), () => submit(pack)),
                  button(t("移除", "Remove"), () => update(packs.filter((p) => p.id !== pack.id)))
                )
              )
            )
          )
        );
      }
      function listing(pack) {
        const current = previous(pack);
        const open = expanded === pack.id;
        let blocked;
        try {
          planInstall(pack, packs, customTrigger);
        } catch (e) {
          blocked = e.message;
        }
        const badge = current ? blocked === "duplicate" ? t("已安装", "Installed") : t("本地 ", "Local ") + "v" + current.version : pack.effects.length + t(" 个效果", " effects");
        return card(
          pack,
          tag(badge),
          h(
            React.Fragment,
            null,
            open ? effects2(pack) : hint(pack.effects.map((e) => e.trigger).join("  ·  ")),
            blocked && blocked !== "duplicate" && hint(reasons[blocked] || reasons.invalid)
          ),
          actions(
            button(
              open ? t("收起", "Hide") : t("预览效果", "Preview"),
              () => setExpanded(open ? "" : pack.id),
              false,
              { "aria-expanded": open }
            ),
            !blocked && button(installLabel(pack), () => install(pack), true)
          )
        );
      }
      function community() {
        const upgrades = catalog?.filter((p) => {
          const old = previous(p);
          return old && newer(p.version, old.version);
        }) || [];
        const search = query.trim().toLowerCase();
        const filtered = catalog?.filter(
          (p) => [p.id, p.name, p.author, ...p.effects.map((e) => e.trigger)].some(
            (v) => v.toLowerCase().includes(search)
          )
        );
        const placeholder = t("搜索包名、作者或触发词", "Search name, author or trigger");
        return h(
          React.Fragment,
          null,
          hint(
            t(
              "手动从 GitHub 加载目录。安装后可离线使用，更新保留开关。",
              "Fetch the public catalog from GitHub on demand. Installed packs work offline. Updates preserve enablement."
            )
          ),
          actions(
            button(
              loading ? t("加载中…", "Loading…") : catalog ? t("刷新并检查更新", "Check for updates") : t("加载社区彩蛋包", "Load community packs"),
              refresh,
              true,
              { disabled: loading }
            ),
            catalog && h(
              "span",
              { className: "dshg-row-hint", role: "status" },
              filtered.length + t(" 个作品", " packs") + (upgrades.length ? " · " + upgrades.length + t(" 个新版本", " new versions") : "")
            )
          ),
          failed2 && alert(
            t(
              "无法读取或验证社区目录，请重试。已安装的包不受影响。",
              "Could not load or verify the catalog. Retry later. Installed packs are safe."
            )
          ),
          alert(error),
          catalog && h("input", {
            type: "search",
            className: "dshg-input",
            placeholder,
            "aria-label": placeholder,
            value: query,
            onChange: (e) => setQuery(e.target.value)
          }),
          filtered?.length === 0 && hint(t("没有匹配的作品。", "No matching packs.")),
          filtered?.sort((a, b) => Number(upgrades.includes(b)) - Number(upgrades.includes(a))).map(listing)
        );
      }
      function create() {
        const raw = toManifest(form);
        const active = visual ? serialize(raw) : draft;
        function change(next) {
          setForm(next);
          edit(serialize(toManifest(next)));
        }
        function toggle() {
          const text2 = active || serialize(raw);
          if (visual) {
            setDraft(text2);
          } else if (text2 !== serialize(raw)) {
            try {
              if (new TextEncoder().encode(text2).length > MAX_BYTES) throw Error("size");
              const pack2 = validatePublicPack(JSON.parse(text2));
              setForm(toForm(pack2));
              select(0);
            } catch (e) {
              setError(reason(e));
              return;
            }
          }
          setVisual(!visual);
          setError("");
          setCopied("");
        }
        let pack = submission, problem = "", blocked = "";
        if (visual) {
          try {
            pack = validatePublicPack(raw);
          } catch (e) {
            pack = null;
            problem = !raw.name || !raw.author ? t("填写包名和作者即可导出。", "Enter a name and author to export.") : e.message === "invalid" ? t("检查发布信息、触发词与文案长度。", "Check publishing fields, triggers and captions.") : reason(e);
          }
        }
        if (pack) {
          try {
            planInstall(pack, packs, customTrigger);
          } catch (e) {
            blocked = reason(e);
          }
        }
        const publicPack = pack && compatibleCopy(pack);
        const extended = Boolean(pack && pack !== publicPack);
        const publicJson = publicPack && serialize(publicPack);
        const url = publicPack && SUBMISSION_URL + "&title=" + encodeURIComponent("[Pack] " + publicPack.name + " v" + publicPack.version);
        const filled = url + "&manifest=" + encodeURIComponent(publicJson);
        const compact = filled.length <= 6500;
        const track = store.getSettings().trackHabits && !settings.quiet;
        function prepare() {
          if (!compact) copy(publicPack);
          if (track) {
            if (catalog?.some((p) => p.id === publicPack.id && !newer(publicPack.version, p.version))) return;
            const previous2 = store.getHabits().journal;
            fingerprint(publicPack).then((mark) => {
              if (store.getHabits().journal === previous2) store.recordHabit("submission", mark);
            }).catch(() => {
            });
          }
        }
        return h(
          React.Fragment,
          null,
          h(
            "div",
            { className: "dshg-design-top" },
            hint(t("草稿仅保留在本面板，记得安装或导出。", "Save or install before leaving this panel.")),
            button(visual ? t("编辑 JSON", "Edit JSON") : t("可视化编辑", "Visual editor"), toggle)
          ),
          visual ? h(Designer, { zh, form, index, select, change, quiet: settings.quiet, play, button }) : h(
            React.Fragment,
            null,
            h("textarea", {
              ref: editor,
              className: "dshg-input",
              value: draft,
              onChange: (e) => edit(e.target.value),
              "aria-label": t("彩蛋包 JSON", "Pack JSON"),
              spellCheck: false,
              rows: 6
            }),
            actions(
              button(t("校验并预览", "Validate and preview"), () => validate(draft), true, {
                disabled: !draft.trim()
              }),
              !draft && button(
                t("使用模板", "Use template"),
                () => edit(serialize({ ...desk_default2, id: "example.pack", author: "YourName" }))
              )
            )
          ),
          alert(error),
          problem && hint(problem),
          pack && h(
            React.Fragment,
            null,
            !visual && card(pack, tag(t("格式通过", "Valid")), effects2(pack)),
            blocked && hint(blocked),
            actions(
              !blocked && button(
                previous(pack) ? installLabel(pack) : t("安装到本地", "Install locally"),
                () => {
                  if (install(pack))
                    setCopied(t("已安装，可在「我的彩蛋包」管理。", "Installed. Manage it in My packs."));
                },
                true
              ),
              button(t("下载 JSON", "Save JSON"), () => download(pack)),
              button(t("复制 JSON", "Copy JSON"), () => copy(pack))
            ),
            h(
              "details",
              { className: "dshg-details dshg-publish" },
              h(
                "summary",
                null,
                t("投稿到 GitHub", "Submit to GitHub"),
                h("span", { className: "dshg-row-hint" }, t("公开 · 需审核", "Public · reviewed"))
              ),
              extended && hint(
                t(
                  "为兼容旧版，投稿副本只保留动画或文字印章的首句。本地作品保留全部文案。",
                  "The current catalog accepts basic effects. This copy keeps animations or the first stamp line, omitting extra captions. Local exports stay complete."
                )
              ),
              extended && effects2(publicPack),
              hint(
                t(
                  "点击后将作品带入 GitHub 公开投稿表单。请核对内容与署名，确认授权后自行提交。",
                  "Opens the public GitHub form with your pack. Check the contents, confirm rights and submit on GitHub."
                )
              ),
              !compact && hint(
                t(
                  "内容较长，打开时将复制 JSON，请手动粘贴。",
                  "Long pack. Paste the copied JSON into the form."
                )
              ),
              track && hint(
                t(
                  "本地记住投稿指纹。审核上架后，手动刷新社区广场解锁印章。",
                  "A local fingerprint checks for a match on your next Community refresh."
                )
              ),
              actions(
                h(
                  "a",
                  {
                    target: "_blank",
                    rel: "noopener noreferrer",
                    href: compact ? filled : url,
                    onClick: prepare
                  },
                  extended ? t("带入兼容版投稿 ↗", "Submit compatible copy ↗") : t("GitHub 投稿表单 ↗", "GitHub form ↗")
                ),
                extended && button(t("复制兼容版", "Copy compatible JSON"), () => copy(publicPack))
              )
            )
          ),
          copied && h("p", { className: "dshg-message", role: "status" }, copied)
        );
      }
      return h(
        "div",
        { className: "dshg-packs" },
        h(
          "div",
          { className: "dshg-segment", role: "group", "aria-label": t("彩蛋工坊", "Pack workshop") },
          [
            ["local", t("我的彩蛋包", "My packs")],
            ["community", t("社区广场", "Community")],
            ["create", t("创作投稿", "Create")]
          ].map(
            ([key, label]) => h(
              "button",
              {
                key,
                type: "button",
                className: "dshg-seg-btn",
                "aria-pressed": tab === key,
                onClick: () => navigate(key)
              },
              label
            )
          )
        ),
        settings.quiet && hint(t("安静模式下暂停试播。", "Preview playback is paused in quiet mode.")),
        tab === "local" ? local() : tab === "community" ? community() : create(),
        burst && !settings.quiet && h("div", { className: "dshc-layer", "aria-hidden": true }, h(Burst, { key: burst.id, burst }))
      );
    };
  }

  // package.json
  var version = "1.9.1";

  // src/settings.js
  function createSettings(React, store) {
    const { createElement: h, Fragment, useEffect, useRef, useState } = React;
    const { useDelightSettings, useDelightHabits, updateDelightSettings, recordHabit, resetHabitStore } = store;
    function SettingSwitch({ label, checked, onChange }) {
      return h("button", {
        type: "button",
        role: "switch",
        "aria-checked": checked,
        "aria-label": label,
        className: "dshg-switch",
        onClick: () => onChange(!checked)
      });
    }
    const Gallery = createGallery(React, store);
    const PackPanel = createPackPanel(React, store, SettingSwitch);
    const useTurn = createUseTurn(React);
    const useSkins = createUseSkins(React);
    const Ticket = createTicket(React, store);
    const { Partner, PartnerPanel } = createCompanion(React, store);
    const tabs = ["layers", "partner", "ticket", "packs"];
    function fillTemplate(template, values) {
      return String(template || "").replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ""));
    }
    function HabitPanel({ copy, language, settings, habits, toggleRow }) {
      const [resetDone, setResetDone] = useState(false);
      const triggerTotal = habitTotalTriggers(habits);
      const topTrigger = habitTopTrigger(habits);
      const topHour = habitTopHour(habits);
      const topName = topTrigger ? topTrigger.name === "personal" ? language === "zh" ? "专属彩蛋" : "Personal delight" : topTrigger.name === "prompt" ? language === "zh" ? "中文提示词" : "Chinese prompts" : topTrigger.name : "";
      const stats = [
        fillTemplate(copy.visits, { days: habits.daysSeen.length, streak: habitDayStreak(habits) }),
        fillTemplate(copy.actions, { triggers: triggerTotal, clicks: habits.stampClicks })
      ];
      if (topTrigger) stats.push(fillTemplate(copy.topTrigger, { name: topName, count: topTrigger.count }));
      if (topHour) stats.push(fillTemplate(copy.topHour, { hour: topHour.hour }));
      return h(
        "section",
        { className: "dshg-tracking" },
        toggleRow(
          "trackHabits",
          copy.track,
          settings.quiet ? copy.profileHint + " " + copy.paused : copy.profileHint
        ),
        resetDone || habits.daysSeen.length || triggerTotal || habits.stampClicks || Object.keys(habits.journal.earned).length || habits.journal.pending.length ? h(
          "details",
          { className: "dshg-details" },
          h("summary", null, copy.profile),
          stats.map((line, i) => h("div", { key: i, className: "dshg-profile-line" }, line)),
          h(
            "button",
            {
              type: "button",
              className: "dshg-reset",
              onClick: () => {
                resetHabitStore();
                store.activity.resetJournalClock();
                setResetDone(true);
              }
            },
            resetDone ? copy.resetDone : copy.resetHabits
          )
        ) : null
      );
    }
    function PersonalEggsPanel({ copy, language, settings, updateSettings }) {
      const [triggerDraft, setTriggerDraft] = useState(settings.customTrigger);
      const [stampDraft, setStampDraft] = useState(settings.customStamp);
      const [toneDraft, setToneDraft] = useState(settings.customTone);
      const [message, setMessage] = useState("");
      const [messageError, setMessageError] = useState(false);
      useEffect(() => {
        setTriggerDraft(settings.customTrigger);
        setStampDraft(settings.customStamp);
        setToneDraft(settings.customTone);
      }, [settings.customTrigger, settings.customStamp, settings.customTone]);
      const saveCustom = () => {
        const trigger = triggerDraft.replace(/\u00A0/g, " ").replace(/\s+/g, " ").trim();
        const stamp = stampDraft.trim();
        if (!trigger && !stamp) {
          updateSettings({ customTrigger: "", customStamp: "", customTone: toneDraft });
          setMessage(copy.saved);
          setMessageError(false);
          return;
        }
        if (!trigger || !stamp) {
          setMessage(copy.customNeedBoth);
          setMessageError(true);
          return;
        }
        if (Array.from(trigger).length > 24 || Array.from(stamp).length > 12) {
          setMessage(copy.customTooLong);
          setMessageError(true);
          return;
        }
        if (sanitizePacks(settings.packs, trigger).length !== settings.packs.length) {
          setMessage(language === "zh" ? "触发词与彩蛋包冲突。" : "Trigger conflicts with a pack.");
          setMessageError(true);
          return;
        }
        if (!isValidCustomTrigger(trigger) || Object.hasOwn(CHINESE, trigger) && trigger !== settings.customTrigger) {
          setMessage(copy.customReserved);
          setMessageError(true);
          return;
        }
        updateSettings({ customTrigger: trigger, customStamp: stamp, customTone: toneDraft });
        setMessage(copy.saved);
        setMessageError(false);
      };
      const toneLabels = {
        classic: copy.toneClassic,
        green: copy.toneGreen,
        blue: copy.toneBlue,
        amber: copy.toneAmber
      };
      return h(
        Fragment,
        null,
        h(
          "div",
          { className: "dshg-group" },
          h("p", { className: "dshg-row-hint" }, copy.customHint),
          h(
            "label",
            { className: "dshg-field" },
            h("span", { className: "dshg-field-label" }, copy.customTriggerLabel),
            h("input", {
              className: "dshg-input",
              type: "text",
              value: triggerDraft,
              maxLength: 24,
              placeholder: copy.customTriggerPlaceholder,
              onChange: (event) => {
                setMessage("");
                setTriggerDraft(event.target.value);
              }
            })
          ),
          h(
            "label",
            { className: "dshg-field" },
            h("span", { className: "dshg-field-label" }, copy.customStampLabel),
            h("input", {
              className: "dshg-input",
              type: "text",
              value: stampDraft,
              maxLength: 12,
              placeholder: copy.customStampPlaceholder,
              onChange: (event) => {
                setMessage("");
                setStampDraft(event.target.value);
              }
            })
          ),
          h(
            "div",
            { className: "dshg-field" },
            h("span", { className: "dshg-field-label" }, copy.customToneLabel),
            h(
              "div",
              {
                className: "dshg-segment dshg-tone-segment",
                role: "group",
                "aria-label": copy.customToneLabel
              },
              CUSTOM_TONES.map(
                (tone) => h(
                  "button",
                  {
                    key: tone,
                    type: "button",
                    className: "dshg-seg-btn dshg-tone-btn",
                    "aria-pressed": toneDraft === tone,
                    onClick: () => {
                      setToneDraft(tone);
                      setMessage("");
                    }
                  },
                  h("span", { className: "dshg-tone-dot", "data-tone": tone, "aria-hidden": "true" }),
                  toneLabels[tone]
                )
              )
            )
          ),
          h(
            "div",
            { className: "dshg-actions" },
            h("button", { type: "button", className: "dshg-save", onClick: saveCustom }, copy.saveCustom)
          ),
          message ? h(
            "div",
            {
              className: "dshg-message",
              "data-error": String(messageError),
              role: "status",
              "aria-live": "polite"
            },
            message
          ) : null
        )
      );
    }
    function DelightsSettingsButton({
      locale,
      useDocumentPortal,
      useMobile,
      sessionId,
      useInput,
      useSession,
      useChat,
      useSessionStatus
    }) {
      const language = languageOf(locale);
      const copy = SETTINGS_COPY[language] || SETTINGS_COPY.en;
      const settings = useDelightSettings();
      const habits = useDelightHabits();
      const Portal = useDocumentPortal();
      const mobile = useMobile();
      const [open, setOpen] = useState(false);
      const [page, setPage] = useState("layers");
      const tab = tabs.includes(page) ? page : "layers";
      const focusAfterNavigation = useRef(null);
      const skins = useSkins();
      const follow = !settings.quiet && (settings.companion || open && tab === "partner");
      const liveMood = useTurn({ sessionId, useInput, useSession, useChat }, follow);
      const liveProp = useWorkProp({ sessionId, useSessionStatus, useChat }, follow);
      const buttonRef = useRef(null);
      const dialogRef = useRef(null);
      const previousFocusRef = useRef(null);
      function openPage(id) {
        if (!open) {
          previousFocusRef.current = window.document.activeElement;
          setOpen(true);
          recordHabit("settingsOpen");
        }
        setPage(id);
        if (id === "ticket") store.activity.dismiss();
      }
      function navigate(id) {
        focusAfterNavigation.current = id === "layers" ? "dshg-link-" + page : "dshg-back";
        setPage(id);
      }
      useEffect(() => {
        if (!open || !focusAfterNavigation.current) return;
        dialogRef.current?.querySelector("#" + focusAfterNavigation.current)?.focus();
        focusAfterNavigation.current = null;
      }, [open, page]);
      useEffect(() => {
        if (!open) return void 0;
        const dialog = dialogRef.current;
        if (dialog && typeof dialog.focus === "function") dialog.focus();
        const onKey = (event) => {
          if (event.key === "Escape") {
            setOpen(false);
            return;
          }
          if (event.key !== "Tab" || !dialog) return;
          const focusables = Array.from(
            dialog.querySelectorAll(
              'summary, button:not([disabled]):not([tabindex="-1"]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
            )
          ).filter(
            (element) => element.getAttribute("aria-hidden") !== "true" && element.getClientRects().length > 0
          );
          if (focusables.length === 0) {
            event.preventDefault();
            dialog.focus();
            return;
          }
          const active = window.document.activeElement;
          const activeIndex = focusables.indexOf(active);
          if (activeIndex === -1) {
            event.preventDefault();
            (event.shiftKey ? focusables[focusables.length - 1] : focusables[0]).focus();
            return;
          }
          if (!event.shiftKey && activeIndex === focusables.length - 1) {
            event.preventDefault();
            focusables[0].focus();
          } else if (event.shiftKey && activeIndex === 0) {
            event.preventDefault();
            focusables[focusables.length - 1].focus();
          }
        };
        window.addEventListener("keydown", onKey);
        return () => {
          window.removeEventListener("keydown", onKey);
          const previous = previousFocusRef.current;
          if (previous && previous.isConnected && typeof previous.focus === "function") previous.focus();
          else if (buttonRef.current && buttonRef.current.isConnected && typeof buttonRef.current.focus === "function")
            buttonRef.current.focus();
        };
      }, [open]);
      const toggleRow = (key, title, hint, icon2 = null) => h(
        "div",
        { className: "dshg-row", key },
        icon2,
        h(
          "div",
          { className: "dshg-row-copy" },
          h("div", { className: "dshg-row-title" }, title),
          h("div", { className: "dshg-row-hint" }, hint)
        ),
        h(SettingSwitch, {
          label: title,
          checked: settings[key],
          onChange: (checked) => {
            if (key === "quiet" && checked) recordHabit("quietOn");
            updateDelightSettings({ [key]: checked });
          }
        })
      );
      function choices(key, items) {
        return h(
          "section",
          { className: "dshg-group" },
          h("h3", { className: "dshg-group-title" }, copy[key]),
          h("p", { className: "dshg-row-hint" }, copy[key + "Hint"]),
          h(
            "div",
            { className: "dshg-segment", role: "group", "aria-label": copy[key] },
            items.map(
              ([value, label]) => h(
                "button",
                {
                  type: "button",
                  key: value,
                  className: "dshg-seg-btn",
                  "aria-pressed": settings[key] === value,
                  onClick: () => updateDelightSettings({ [key]: value })
                },
                label
              )
            )
          )
        );
      }
      function icon(name) {
        const paths = {
          quiet: "M20.9 13A9 9 0 0 1 11 3a9 9 0 1 0 9.9 10Z",
          composer: "M10 3c0 6-3 9-8 9 5 0 8 3 8 9 0-6 3-9 8-9-5 0-8-3-8-9ZM19 2v5m-2.5-2.5h5M19 17v4m-2-2h4",
          stamps: "M4 20h16M4 16v-2a3 3 0 0 1 3-3h2V9a4 4 0 1 1 6 0v2h2a3 3 0 0 1 3 3v2Z",
          effects: "M4 7h6m4 0h6M4 17h9m4 0h3M10 5v4M17 15v4",
          mine: "M4 20l4.5-1L20 7.5a2.5 2.5 0 0 0-3.5-3.5L5 15.5Zm10-13.5 3.5 3.5M13 20h7",
          album: "M5 3h13a1 1 0 0 1 1 1v16H6a2 2 0 0 1-2-2V5a2 2 0 0 1 1-2Zm-1 15a2 2 0 0 1 2-2h13M9 3v6l2-1.5L13 9V3",
          back: "m14 6-6 6 6 6",
          next: "m10 6 6 6-6 6"
        };
        return h(
          "svg",
          {
            viewBox: "0 0 24 24",
            width: 19,
            height: 19,
            fill: "none",
            stroke: "currentColor",
            strokeWidth: 1.8,
            strokeLinecap: "round",
            strokeLinejoin: "round",
            "aria-hidden": true,
            "data-symbol": name
          },
          h("path", { d: paths[name] })
        );
      }
      function homeLink(id, description) {
        return h(
          "button",
          { id: "dshg-link-" + id, className: "dshg-link", type: "button", onClick: () => navigate(id) },
          icon(id),
          h(
            "span",
            { className: "dshg-row-copy" },
            h("span", { className: "dshg-row-title" }, copy.tabs[id]),
            h("span", { className: "dshg-row-hint" }, description)
          ),
          icon("next")
        );
      }
      function content() {
        switch (page) {
          case "partner":
            return h(PartnerPanel, { skins, liveMood, liveProp, settings, language, sessionId, toggleRow });
          case "ticket":
            return h(Ticket, { settings, habits, language, sessionId, toggleRow });
          case "packs":
            return h(PackPanel, { settings, language, skin: skins.active });
          case "mine":
            return h(PersonalEggsPanel, { copy, language, settings, updateSettings: updateDelightSettings });
          case "album":
            return h(
              Fragment,
              null,
              h(HabitPanel, { copy, language, settings, habits, toggleRow }),
              h(Gallery, { settings, habits, language, copy })
            );
          case "effects":
            return h(
              Fragment,
              null,
              toggleRow("fortune", copy.fortune, copy.fortuneHint),
              toggleRow("pulses", copy.pulses, copy.pulsesHint),
              toggleRow("confetti", copy.confetti, copy.confettiHint),
              choices("cooldown", [
                [0, copy.off],
                ...[3, 10].map((v) => [v, v + (language === "zh" ? " 秒" : " s")])
              ]),
              choices(
                "duration",
                ["short", "normal", "long"].map((id) => [id, copy[id]])
              )
            );
          default:
            return h(
              "div",
              { className: "dshg-home" },
              h(
                "div",
                { className: "dshg-quiet", "data-active": settings.quiet },
                toggleRow("quiet", copy.quiet, settings.quiet ? copy.paused : copy.quietHint, icon("quiet"))
              ),
              toggleRow("composer", copy.composer, copy.composerHint, icon("composer")),
              toggleRow("stamps", copy.stamps, copy.stampsHint, icon("stamps")),
              homeLink("effects", copy.effectsHint),
              h(
                "div",
                { className: "dshg-shortcuts" },
                homeLink("mine", settings.customTrigger || copy.mineHint),
                homeLink(
                  "album",
                  fillTemplate(copy.albumHint, {
                    count: unlockedPersonalEggs(habits).length,
                    total: PERSONAL_EGGS.length
                  })
                )
              )
            );
        }
      }
      return h(
        Fragment,
        null,
        h(
          "button",
          {
            type: "button",
            className: "dshg-button",
            title: copy.button,
            "aria-label": copy.button,
            "aria-expanded": open,
            ref: buttonRef,
            onClick: () => {
              if (open) setOpen(false);
              else openPage("layers");
            }
          },
          h("span", { className: "dshg-button-icon", "aria-hidden": "true" }, "⚙"),
          mobile ? null : h("span", null, copy.button)
        ),
        !settings.quiet && !open && settings.companion ? h(
          Portal,
          null,
          h(Partner, {
            skin: skins.active,
            liveMood,
            liveProp,
            key: sessionId,
            sessionId,
            language,
            settings,
            openPage,
            useInput,
            buttonRef,
            mobile
          })
        ) : null,
        open ? h(
          Portal,
          null,
          h(
            "div",
            { className: "dshg-backdrop", onClick: () => setOpen(false) },
            h(
              "section",
              {
                className: "dshg-panel",
                "data-page": page,
                role: "dialog",
                "aria-modal": true,
                "aria-label": copy.title,
                tabIndex: -1,
                ref: dialogRef,
                onClick: (event) => event.stopPropagation()
              },
              h(
                "div",
                { className: "dshg-head" },
                h("h2", { className: "dshg-title" }, copy.title),
                h(
                  "button",
                  {
                    type: "button",
                    className: "dshg-close",
                    title: copy.close,
                    "aria-label": copy.close,
                    onClick: () => setOpen(false)
                  },
                  "×"
                )
              ),
              h(
                "div",
                {
                  className: "dshg-tabs",
                  role: "tablist",
                  "aria-label": copy.title,
                  onKeyDown: (event) => {
                    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                    event.preventDefault();
                    const step = event.key === "ArrowLeft" ? -1 : 1;
                    const next = tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length];
                    openPage(next);
                    window.setTimeout(() => {
                      const target = dialogRef.current && dialogRef.current.querySelector("#dshg-tab-" + next);
                      if (target && typeof target.focus === "function") target.focus();
                    }, 0);
                  }
                },
                tabs.map(
                  (key) => h(
                    "button",
                    {
                      key,
                      type: "button",
                      role: "tab",
                      className: "dshg-tab",
                      "aria-selected": tab === key,
                      "aria-controls": "dshg-panel-" + key,
                      id: "dshg-tab-" + key,
                      tabIndex: tab === key ? 0 : -1,
                      onClick: () => openPage(key)
                    },
                    copy.tabs[key]
                  )
                )
              ),
              h(
                "div",
                {
                  key: page,
                  role: "tabpanel",
                  className: "dshg-body",
                  onToggleCapture: (event) => {
                    if (event.target.open) event.target.scrollIntoView({ block: "nearest" });
                  },
                  id: "dshg-panel-" + tab,
                  "aria-labelledby": "dshg-tab-" + tab
                },
                !tabs.includes(page) && h(
                  "div",
                  { className: "dshg-subhead" },
                  h(
                    "button",
                    {
                      type: "button",
                      id: "dshg-back",
                      className: "dshg-back",
                      "aria-label": copy.back,
                      title: copy.back,
                      onClick: () => navigate("layers")
                    },
                    icon("back")
                  ),
                  h("h3", null, copy.tabs[page])
                ),
                content()
              ),
              h(
                "div",
                { className: "dshg-footer" },
                h("span", null, copy.footer),
                h("span", null, "v" + version)
              )
            )
          )
        ) : null
      );
    }
    return DelightsSettingsButton;
  }

  // src/client.js
  window.__ModuleLoader__.load({
    id: "dsh-interaction-delights",
    factory(require2) {
      const React = require2("react");
      const h = React.createElement;
      const store = createStore(React);
      store.activity = createActivity(React, store, window);
      const { updateDelightSettings, recordHabit, resetHabitStore } = store;
      const { TurnSeal, SessionFortune, getSession } = createSession(React, store, celebration);
      const FrameDelights = createOverlay(React, store, getSession);
      const ComposerDelights = createComposer(React, store);
      const DelightsSettingsButton = createSettings(React, store);
      return {
        inject: ["slots", "locale"],
        apply(ctx) {
          store.visit();
          ctx.slots.inject(
            "conversation.input.overlay",
            () => ctx.slots.register(
              {
                name: "conversation.input.overlay",
                id: "composer-trigger-delights",
                order: 50,
                label: "Composer trigger delights"
              },
              (props2) => h(ComposerDelights, { ...props2, locale: ctx.locale })
            )
          );
          ctx.slots.inject(
            "conversation.chat.turnTail",
            () => ctx.slots.register(
              {
                name: "conversation.chat.turnTail",
                id: "turn-tail-delights",
                order: 25,
                label: "Turn seal delights"
              },
              (props2) => h(TurnSeal, { ...props2, locale: ctx.locale })
            )
          );
          ctx.slots.inject(
            "conversation.session.header.actions",
            () => ctx.slots.register(
              {
                name: "conversation.session.header.actions",
                id: "session-fortune-delights",
                order: 30,
                label: "Session fortune"
              },
              (props2) => h(SessionFortune, { key: props2.sessionId, ...props2, locale: ctx.locale })
            )
          );
          ctx.slots.inject(
            "conversation.input.right",
            () => ctx.slots.register(
              {
                name: "conversation.input.right",
                id: "delights-settings",
                order: 70,
                label: "Delight settings"
              },
              (props2) => h(DelightsSettingsButton, { ...props2, locale: ctx.locale })
            )
          );
          ctx.slots.inject(
            "shell.overlay",
            () => ctx.slots.register(
              {
                name: "shell.overlay",
                id: "frame-delights",
                order: 110,
                label: "Frame confetti delights"
              },
              () => h(FrameDelights, { locale: ctx.locale })
            )
          );
        },
        __testing: {
          PLUGIN_VERSION: version,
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
          resetSettings: () => updateDelightSettings({ ...DEFAULT_SETTINGS })
        }
      };
    }
  });
})();
