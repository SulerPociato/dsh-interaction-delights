// Generated from src/ by npm run build. Edit the sources, then rebuild.
(() => {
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
    }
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
      totalVisits: count(value.totalVisits),
      stampClicks: count(value.stampClicks),
      fortuneClicks: count(value.fortuneClicks),
      settingsOpens: count(value.settingsOpens),
      quietOn: count(value.quietOn),
      triggers,
      activeHours
    };
  }
  function localDateKey(date) {
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0")
    ].join("-");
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
    const entries = Object.entries(habits.triggers || {}).sort((a, b) => b[1] - a[1]);
    return entries.length > 0 ? { name: entries[0][0], count: entries[0][1] } : null;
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
    const end = data?.recent?.findLast((e) => e.kind === "turn" && e.sessionId === sessionId && now - e.at < 3600);
    return end?.outcome || "idle";
  }
  function createActivity({ useState, useEffect }, store, win) {
    let storage;
    try {
      storage = win.localStorage;
    } catch {
    }
    const ledger = createLedger(storage);
    const subscribers = /* @__PURE__ */ new Set();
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
      return { snapshot, checkOut, promptTime };
    }
    function setTracking() {
      const s = store.getSettings();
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
      if (snapshot?.boot === boot && snapshot.seq === data.seq && JSON.stringify(snapshot.driving) === JSON.stringify(data.driving))
        return;
      const recent = previous === null ? [] : [...snapshot?.recent || [], ...events].filter((e) => now - e.at < 4500).slice(-64);
      snapshot = { boot, seq: data.seq, crew: data.crew || [], driving: data.driving || [], recent };
      signal();
      win.clearTimeout(tick);
      function expire() {
        if (!snapshot) return;
        const ages = snapshot.recent.map((e) => e.at + (e.kind === "crew" ? 4200 : 3600) - Date.now());
        if (!ages.length) return;
        tick = win.setTimeout(
          () => {
            if (!snapshot) return;
            snapshot = {
              ...snapshot,
              recent: snapshot.recent.filter((e) => e.at + (e.kind === "crew" ? 4200 : 3600) > Date.now())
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
    function reset() {
      ledger.setEnabled(false);
      checkOut = null;
      promptTime = 0;
      win.clearTimeout(tick);
      snapshot = null;
      signal();
    }
    function trigger(sessionId, kind) {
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
    return { ledger, trigger, dismiss, accept, reset, setTracking, useActivity, signal, sync };
  }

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
  function triggerAtEnd(text2, customTrigger, packs = []) {
    const match = TRIGGER_RE.exec(text2);
    if (!match) {
      const personal = personalTriggerAtEnd(text2, customTrigger);
      if (personal) return personal;
      for (const [token2, kind2] of Object.entries(CHINESE)) {
        if (text2.endsWith(token2)) return { token: token2, kind: kind2, start: text2.length - token2.length };
      }
      for (const pack of packs) {
        if (!pack.enabled) continue;
        for (const item of pack.effects) {
          const hit = personalTriggerAtEnd(text2, item.trigger);
          if (hit) return { ...hit, kind: item.effect, pack: pack.id, stamp: item.stamp, tone: item.tone };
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
    return typeof value === "string" && value.trim() && value.trim() === value && Array.from(value).length <= max && !/[\p{Cc}\p{Cf}<>]/u.test(value);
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
      if (!fields2(item, badge ? ["trigger", "effect", "stamp", "tone"] : ["trigger", "effect"]) || !text(item.trigger, 24) || /\s{2}|\u00a0/u.test(item.trigger) || !effects.has(item.effect) || badge && (!text(item.stamp, 12) || !tones.includes(item.tone)))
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
    whalePosition: null,
    trackHabits: false,
    cooldown: 3,
    packs: [],
    composer: true,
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
      albumHint: "已解锁 {count} / {total}",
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
      profileHint: "记录访问日期、时段和操作次数来解锁印章。关闭后保留进度。",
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
      albumHint: "{count} / {total} unlocked",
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
      profileHint: "Count visits, hours and actions to unlock stamps. Turning this off keeps progress.",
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
  function createOverlay({ createElement: h, Fragment, useState, useRef, useEffect }, { useDelightSettings, getSettings, observeStorage, activity }, getSession) {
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
      useEffect(() => {
        window.addEventListener("storage", activity.sync);
        return () => window.removeEventListener("storage", activity.sync);
      }, []);
      useEffect(() => activity.setTracking(), [settings.receiptStats, settings.quiet]);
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
        if (settings.quiet || !(settings.pulses || settings.companion || settings.receiptStats)) return;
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
          settings.companion || settings.receiptStats ? activity : null
        );
        return () => {
          stop();
          activity.reset();
        };
      }, [
        settings.quiet,
        settings.pulses || settings.companion || settings.receiptStats,
        settings.companion || settings.receiptStats
      ]);
      if (settings.quiet || bursts.length === 0 && pulses.length === 0) return null;
      const language = languageOf(locale);
      return h(
        Fragment,
        null,
        bursts.length > 0 ? h(
          "div",
          { className: "dshd-overlay", "aria-hidden": "true" },
          bursts.map((burst) => h(ConfettiLayer, { key: burst.id, burst: burst.event, scale: burst.scale }))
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

  // src/preferences.css
  var preferences_default = ".dshg-panel {\n  --g-line: var(--dsw-alias-border-l1, #8b98ab38);\n  --g-soft: color-mix(in srgb, currentColor 4%, transparent);\n  --g-blue: #3265c8;\n  --g-secondary: var(--dsw-alias-label-secondary, #627188);\n  border-radius: 18px;\n  padding: 18px 20px 14px;\n}\nbody[data-ds-dark-theme] .dshg-panel {\n  --g-blue: #94baff;\n}\n.dshg-panel .dshg-head {\n  align-items: center;\n  margin-bottom: 14px;\n}\n.dshg-panel .dshg-title {\n  font-size: 17px;\n  letter-spacing: 0.01em;\n}\n.dshg-panel .dshg-tabs {\n  border: 0;\n  background: var(--g-soft);\n  padding: 4px;\n  margin-bottom: 14px;\n}\n.dshg-panel .dshg-tab {\n  font-size: 13px;\n  min-height: 32px;\n  letter-spacing: 0.01em;\n}\n.dshg-panel .dshg-tab[aria-selected='true'] {\n  color: var(--g-blue);\n  box-shadow: 0 1px 4px #1a33521f;\n}\n.dshg-panel .dshg-switch[aria-checked='false'] {\n  background: #929bad66;\n  border-color: transparent;\n}\n.dshg-panel .dshg-body {\n  padding: 0 2px 2px;\n}\n.dshg-panel .dshg-footer {\n  margin-top: 10px;\n}\n.dshg-link,\n.dshg-back {\n  font: inherit;\n  border: 0;\n  padding: 0;\n  background: none;\n  cursor: pointer;\n  text-align: start;\n  color: inherit;\n}\n.dshg-home .dshg-row,\n.dshg-home .dshg-link {\n  width: 100%;\n  display: flex;\n  align-items: center;\n  box-sizing: border-box;\n  padding: 14px 13px;\n  min-height: 68px;\n  gap: 13px;\n}\n.dshg-home .dshg-row-copy {\n  flex: 1;\n}\n.dshg-home .dshg-row-title,\n.dshg-home .dshg-row-hint {\n  display: block;\n}\n.dshg-home .dshg-row-title {\n  font-size: 14px;\n  line-height: 21px;\n}\n.dshg-home .dshg-row-hint {\n  margin-top: 2px;\n  overflow-wrap: anywhere;\n}\n.dshg-home svg {\n  flex: none;\n  color: var(--g-blue);\n}\n.dshg-home .dshg-link [data-symbol='next'] {\n  color: var(--g-secondary);\n  width: 16px;\n}\n.dshg-quiet {\n  background: #5489ff14;\n  border-radius: 12px;\n  margin-bottom: 6px;\n}\n.dshg-quiet[data-active='true'] {\n  background: #537cff26;\n}\n.dshg-quiet + .dshg-row {\n  border: 0;\n}\n.dshg-home > .dshg-link {\n  border-top: 1px solid var(--g-line);\n}\n.dshg-home .dshg-link:hover,\n.dshg-back:hover,\n.dshg-details summary:hover {\n  background: var(--g-soft);\n}\n.dshg-shortcuts {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 10px;\n  margin: 10px 0 0;\n}\n.dshg-shortcuts .dshg-link {\n  border: 1px solid var(--g-line);\n  border-radius: 12px;\n  gap: 9px;\n  padding: 13px 12px;\n}\n.dshg-shortcuts .dshg-row-hint {\n  overflow: hidden;\n  white-space: nowrap;\n  text-overflow: ellipsis;\n}\n.dshg-shortcuts [data-symbol='mine'] {\n  color: #268f82;\n}\n.dshg-shortcuts [data-symbol='album'] {\n  color: #9871db;\n}\n.dshg-subhead {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  margin-bottom: 10px;\n}\n.dshg-back {\n  display: grid;\n  place-items: center;\n  width: 30px;\n  height: 30px;\n  border-radius: 8px;\n}\n.dshg-subhead h3 {\n  font-size: 15px;\n  font-weight: 600;\n  margin: 0;\n}\n.dshg-link:focus-visible,\n.dshg-back:focus-visible,\n.dshg-details summary:focus-visible {\n  outline: 2px solid var(--g-blue);\n  outline-offset: -2px;\n}\n.dshg-panel .dshg-group .dshg-segment {\n  margin-top: 8px;\n}\n.dshg-tracking {\n  margin-bottom: 14px;\n}\n.dshg-details {\n  border-top: 1px solid var(--g-line);\n  margin-top: 6px;\n}\n.dshg-details summary {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  font-size: 13px;\n  font-weight: 600;\n  line-height: 19px;\n  padding: 12px 3px;\n  list-style: none;\n  cursor: pointer;\n}\n.dshg-details summary::-webkit-details-marker {\n  display: none;\n}\n.dshg-details summary .dshg-row-hint {\n  margin-inline-start: auto;\n  font-weight: 400;\n  text-align: end;\n}\n.dshg-details summary::after {\n  content: '';\n  display: block;\n  color: var(--g-secondary);\n  border-right: 1.6px solid;\n  border-bottom: 1.6px solid;\n  margin-inline-end: 5px;\n  width: 6px;\n  height: 6px;\n  transform: rotate(45deg) translateY(-2px);\n  flex: none;\n}\n.dshg-details summary:not(:has(.dshg-row-hint))::after {\n  margin-inline-start: auto;\n}\n.dshg-details[open] summary::after {\n  transform: rotate(225deg) translateY(-2px);\n}\n.dshw-options > .dshw-demo {\n  border-top: none;\n  border-bottom: 1px solid var(--g-line);\n  margin: 0;\n}\n.dshw-options > .dshw-demo + .dshg-row {\n  border-top: 0;\n}\n.dshw-options > .dshw-look {\n  margin: 0;\n}\n.dshw-options .dshw-custom {\n  margin-top: 0;\n}\n.dshw-options .dshw-poses {\n  margin-top: 0;\n}\n.dshg-pack .dshg-details summary {\n  padding-bottom: 5px;\n}\n@media (max-width: 440px) {\n  .dshg-panel {\n    padding: 12px;\n  }\n  .dshg-panel .dshg-tab {\n    font-size: 12px;\n  }\n  .dshg-home .dshg-row,\n  .dshg-home .dshg-link {\n    padding: 12px 9px;\n    gap: 9px;\n  }\n  .dshg-shortcuts .dshg-link {\n    gap: 5px;\n  }\n  .dshg-shortcuts .dshg-link [data-symbol='next'] {\n    display: none;\n  }\n  .dshg-home .dshg-row-hint {\n    font-size: 11.5px;\n  }\n  .dshg-shortcuts .dshg-row-title {\n    font-size: 13px;\n  }\n}\n@media (max-width: 355px) {\n  .dshg-shortcuts .dshg-link svg {\n    display: none;\n  }\n}\n\n.dshg-panel[data-page='ticket'] {\n  height: min(710px, calc(100dvh - 24px));\n}\n.dshg-panel[data-page='effects'] .dshg-row {\n  padding-block: 7px;\n}\n.dshg-panel .dshw-ticket {\n  padding-bottom: 0;\n}\n.dshg-panel .dshw-paper {\n  padding-block: 8px;\n  margin-bottom: 0;\n}\n.dshg-panel .dshw-ticket-actions {\n  margin-block: 6px;\n}\n.dshg-panel .dshw-ticket .dshg-details {\n  margin-top: 2px;\n}\n";

  // src/workshop.css
  var workshop_default = ".dshg-packs p.dshg-row-hint {\n  margin: 9px 0 0;\n}\n.dshg-packs .dshg-actions {\n  align-items: center;\n}\n.dshg-packs .dshg-input {\n  margin-top: 10px;\n}\n.dshg-packs textarea.dshg-input {\n  font:\n    12px/1.5 ui-monospace,\n    Consolas,\n    monospace;\n  resize: vertical;\n  min-height: 96px;\n  max-height: 35vh;\n}\n.dshg-packs .dshg-rarity {\n  flex: none;\n}\n.dshg-packs .dshg-pack-effect {\n  width: 100%;\n  padding: 6px 4px;\n  margin: 2px 0;\n  border-radius: 6px;\n  background: transparent;\n  border: 0;\n  text-align: start;\n  cursor: pointer;\n  align-items: center;\n  line-height: 18px;\n  color: inherit;\n  overflow-wrap: anywhere;\n}\n.dshg-packs .dshg-pack-effect:not(:disabled):hover {\n  background: rgba(76, 128, 229, 0.1);\n}\n.dshg-packs .dshg-pack-effect:disabled {\n  cursor: default;\n}\n.dshg-packs .dshg-save:disabled {\n  opacity: 0.6;\n  cursor: default;\n}\n.dshg-packs .dshg-pack-effect strong {\n  font-size: 13px;\n  flex-basis: 28%;\n}\n.dshg-packs .dshg-play {\n  margin-inline-start: auto;\n  font-size: 16px;\n}\n.dshg-packs .dshg-submit {\n  border-inline-start: 3px solid #537adc;\n  padding-inline-start: 12px;\n  margin: 14px 0 6px;\n}\n.dshg-packs .dshg-actions a,\n.dshg-packs .dshg-play {\n  color: var(--dsw-alias-brand-primary, #2861d4);\n}\n.dshg-packs .dshg-actions a {\n  display: inline-block;\n  font-size: 13px;\n  margin: 0;\n  text-decoration: underline;\n}\n.dshg-packs button:focus-visible,\n.dshg-packs a:focus-visible {\n  outline: 2px solid #537adc;\n  outline-offset: 1px;\n}\n.dshg-packs .dshg-pack-effect .dshg-egg-badge {\n  white-space: normal;\n  margin: 0;\n}\n";

  // src/companion.css
  var companion_default = ".dshg-panel {\n  background: var(--dsw-alias-bg-layer-1, #fff);\n  width: min(478px, calc(100vw - 24px));\n  height: min(568px, calc(100dvh - 24px));\n}\n.dshg-panel .dshg-save,\n.dshg-seg-btn[aria-pressed='true'],\n.dshg-switch[aria-checked='true'] {\n  background: #2861d4;\n  border-color: #2861d4;\n  color: white;\n}\n.dshg-panel .dshg-switch::after {\n  background: white;\n}\n.dshg-panel .dshg-tabs,\n.dshg-panel .dshg-segment {\n  background: var(--dsw-alias-bg-layer-2, #eff2f6);\n}\n.dshg-panel .dshg-tab[aria-selected='true'] {\n  background: var(--dsw-alias-bg-layer-1, #fff);\n}\n.dshg-tab {\n  padding: 1px;\n  white-space: nowrap;\n}\n.dshg-panel .dshg-body {\n  scrollbar-width: thin;\n}\n.dshw-ticket .dshw-scopes {\n  grid-template-columns: repeat(4, 1fr);\n}\n.dshw-ticket-actions {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n  margin: 10px 0;\n  font-size: 12px;\n}\n.dshw-ticket-actions .dshg-reset {\n  margin: 0;\n  min-height: 32px;\n}\n.dshw-ticket-actions label {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n}\n.dshw-paper {\n  padding: 14px 10px 18px;\n  background: repeating-linear-gradient(135deg, transparent 0 7px, #6683b110 7px 8px), #6486a51a;\n  border-radius: 14px;\n  margin: 0 0 9px;\n}\n.dshw-paper canvas {\n  display: block;\n  width: min(100%, 270px);\n  height: auto;\n  margin: auto;\n  filter: drop-shadow(0 4px 6px #00143125);\n}\n.dshw-ticket {\n  padding-bottom: 10px;\n}\n.dshw-ticket .dshg-row {\n  padding-top: 0;\n}\n\n.dshw-crew {\n  display: inline-flex;\n  align-items: flex-end;\n  gap: 1px;\n  pointer-events: none;\n  position: relative;\n}\n.dshw-crew:not(:empty)::after {\n  content: '';\n  display: block;\n  width: 18px;\n  height: 10px;\n  margin: 0 3px 18px;\n  background: radial-gradient(circle, #7494c9 1.5px, transparent 2px) 0 center/6px 7px repeat-x;\n  animation: dshw-travel 1s linear infinite;\n}\n.dshw-helper {\n  width: 40px;\n  position: relative;\n  display: inline-block;\n  animation: dshw-launch 0.52s cubic-bezier(0.19, 0.85, 0.35, 1.25) both;\n}\n.dshw-helper svg {\n  display: block;\n  width: 100%;\n  overflow: visible;\n}\n.dshw-helper[data-result='done'] {\n  animation: dshw-return 1.3s ease-in-out both;\n}\n.dshw-helper[data-result='fail'] {\n  animation: dshw-oops 0.42s ease-in-out 2;\n}\n.dshw-helper[data-result='cancel'] {\n  opacity: 0.65;\n  filter: grayscale(1);\n  animation: none;\n}\n.dshw-swim {\n  animation: dshw-swim 1.9s ease-in-out infinite;\n  animation-delay: calc(var(--i) * -0.5s);\n}\n.dshw-helper[data-result='start'] .dshw-note {\n  animation: dshw-work 0.42s ease-in-out alternate infinite;\n}\n.dshw-more {\n  padding: 2px 5px;\n  border-radius: 6px;\n  background: #e0edff;\n  color: #194e86;\n  font:\n    600 11px 'Segoe UI',\n    sans-serif;\n  align-self: center;\n}\n@keyframes dshw-work {\n  to {\n    transform: translateY(-3px) rotate(3deg);\n  }\n}\n@keyframes dshw-travel {\n  to {\n    background-position: 12px center;\n  }\n}\n@keyframes dshw-launch {\n  from {\n    opacity: 0;\n    transform: translate(22px, -14px) scale(0.35);\n  }\n  to {\n    opacity: 1;\n    transform: none;\n  }\n}\n@keyframes dshw-return {\n  0% {\n    transform: translate(0, 0);\n  }\n  35% {\n    transform: translate(3px, -16px);\n  }\n  70% {\n    transform: translate(7px, -2px);\n  }\n  100% {\n    transform: translate(3px, 0);\n  }\n}\n@keyframes dshw-oops {\n  25% {\n    transform: rotate(10deg);\n  }\n  75% {\n    transform: rotate(-10deg);\n  }\n}\n@keyframes dshw-swim {\n  0%,\n  100% {\n    transform: translateY(0);\n  }\n  50% {\n    transform: translateY(-4px);\n  }\n}\n\n.dshw-dock {\n  position: fixed;\n  z-index: 80;\n  pointer-events: none;\n  isolation: isolate;\n}\n.dshw-actor {\n  display: block;\n  width: 100%;\n  height: 100%;\n  background: none;\n  border: 0;\n  padding: 0;\n  touch-action: none;\n  user-select: none;\n  cursor: grab;\n  pointer-events: auto;\n  border-radius: 40%;\n}\n.dshw-actor:active {\n  cursor: grabbing;\n}\n.dshw-actor:focus-visible {\n  outline: 2px solid #578af8;\n}\n.dshw-figure {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  position: relative;\n  width: 100%;\n  height: 100%;\n  pointer-events: none;\n}\n.dshw-fleet,\n.dshw-offer,\n.dshw-state {\n  position: absolute;\n  right: 100%;\n  bottom: 10%;\n  display: flex;\n  align-items: center;\n  flex-direction: column;\n  gap: 3px;\n  pointer-events: none;\n  white-space: nowrap;\n}\n.dshw-dock[data-side='right'] :is(.dshw-fleet, .dshw-state, .dshw-offer) {\n  left: 100%;\n  right: auto;\n}\n.dshw-count,\n.dshw-offer,\n.dshw-state {\n  font:\n    600 11px/1.4 'Segoe UI',\n    'Microsoft YaHei',\n    sans-serif;\n  padding: 4px 9px;\n  border-radius: 10px;\n  background: var(--dsw-alias-bg-layer-1, #fff);\n  color: var(--dsw-alias-label-primary, #1b416f);\n  box-shadow: 0 2px 8px #09294912;\n  border: 1px solid #7796c433;\n}\n.dshw-offer,\n.dshw-state {\n  bottom: 34%;\n}\n.dshw-offer {\n  background: #225cd8;\n  color: white;\n  cursor: pointer;\n  pointer-events: auto;\n}\n.dshw-stage {\n  position: relative;\n  border-radius: 14px;\n  display: flex;\n  align-items: center;\n  justify-content: flex-end;\n  flex-direction: column;\n  gap: 5px;\n  padding: 14px;\n  height: 196px;\n  box-sizing: border-box;\n  background:\n    radial-gradient(ellipse at 50% 100%, #78ceff44, transparent 80%),\n    linear-gradient(155deg, #8ddcff15, #658eff23), var(--dsw-alias-bg-layer-1, #fff);\n  border: 1px solid #85acdc33;\n  overflow: hidden;\n}\n.dshw-stage::before {\n  content: '';\n  position: absolute;\n  inset: auto -5% -40px;\n  height: 70px;\n  border-radius: 50%;\n  background: var(--dsw-alias-bg-layer-1, #fff);\n  opacity: 0.6;\n  transform: rotate(-3deg);\n}\n.dshw-mode {\n  position: absolute;\n  left: 12px;\n  top: 10px;\n  font-size: 11px;\n  font-weight: 600;\n  color: var(--dsw-alias-label-secondary, #49749d);\n}\n.dshw-cast {\n  display: flex;\n  height: 146px;\n  align-items: end;\n  justify-content: center;\n  z-index: 1;\n}\n.dshw-cast .dshw-figure {\n  width: 146px;\n  height: 146px;\n}\n.dshw-cast .dshw-crew {\n  margin-bottom: 14px;\n}\n.dshw-cast .dshw-helper {\n  width: 49px;\n}\n.dshw-caption {\n  position: relative;\n  font-weight: 650;\n  font-size: 13px;\n  line-height: 19px;\n  color: var(--dsw-alias-label-primary, #184673);\n}\n.dshw-actions .dshw-sizes {\n  width: 152px;\n  grid-template-columns: repeat(3, 1fr);\n  margin: 0;\n}\n.dshw-poses,\n.dshw-actions {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n  margin: 10px 0;\n}\n.dshw-actions {\n  gap: 9px;\n}\n.dshw-actions .dshg-reset,\n.dshw-poses .dshg-reset {\n  margin: 0;\n}\n.dshw-poses .dshg-reset[aria-pressed='true'] {\n  color: #1754c2;\n  background: #dceaff;\n}\n.dshw-skin {\n  width: 20px;\n  height: 20px;\n  border-radius: 50%;\n  border: 2px solid var(--dsw-alias-bg-overlay, #fff);\n  cursor: pointer;\n}\n.dshw-skin[aria-pressed='true'] {\n  outline: 2px solid var(--dsw-alias-label-primary, #174268);\n}\n@media (max-width: 480px) {\n  .dshw-cast .dshw-helper {\n    width: 35px;\n  }\n  .dshw-fleet .dshw-helper {\n    width: 30px;\n  }\n  .dshw-crew:not(:empty)::after {\n    width: 10px;\n  }\n}\n@media (prefers-reduced-motion: reduce) {\n  .dshw-dock *,\n  .dshw-stage *,\n  .dshw-crew::after {\n    animation: none !important;\n    transition: none !important;\n  }\n}\n\n.dshw-figure::before {\n  content: '';\n  position: absolute;\n  inset: 68% 4% -3%;\n  border-radius: 50%;\n  background: radial-gradient(ellipse, var(--aura) 0 18%, transparent 70%);\n}\n.dshw-sprite,\n.dshw-accents {\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  height: 100%;\n  pointer-events: none;\n}\n.dshw-sprite {\n  background-size: 300% 200%;\n  background-repeat: no-repeat;\n  filter: drop-shadow(0 1px 1px #fff) drop-shadow(0 2px 1px #1f32622e);\n}\n.dshw-pop {\n  animation: dshw-pop 1s ease-in-out infinite;\n}\n.dshw-spin {\n  animation: dshw-spin 3s linear infinite;\n}\n@keyframes dshw-pop {\n  0%,\n  100% {\n    transform: translateY(1px);\n  }\n  50% {\n    transform: translateY(-2px);\n  }\n}\n@keyframes dshw-spin {\n  100% {\n    transform: rotate(360deg);\n  }\n}\n.dshw-dock :is(.dshw-fleet, .dshw-offer, .dshw-state) {\n  max-width: var(--available);\n  box-sizing: border-box;\n}\n.dshw-count {\n  max-width: 100%;\n  white-space: normal;\n  text-align: center;\n  box-sizing: border-box;\n}\n.dshw-dock[data-side='right'] .dshw-crew {\n  flex-direction: row-reverse;\n  --sign: -1;\n}\n.dshw-crew {\n  --sign: 1;\n}\n.dshw-helper[data-result='done'] .dshw-note {\n  animation: dshw-deliver 1.5s ease-out both;\n}\n@keyframes dshw-deliver {\n  0%,\n  22% {\n    transform: translate(0, 0);\n  }\n  50% {\n    transform: translate(calc(var(--sign) * var(--distance) * 30px), -38px);\n  }\n  85%,\n  100% {\n    transform: translate(calc(var(--sign) * (var(--distance) * 67px + 17px)), -15px);\n    opacity: 0;\n  }\n}\n.dshw-fleet[data-small='true'] .dshw-helper {\n  width: 26px;\n}\n.dshw-fleet[data-small='true'] .dshw-crew::after {\n  display: none;\n}\n@media (max-width: 360px) {\n  .dshw-cast .dshw-figure {\n    width: 113px;\n    height: 113px;\n  }\n  .dshw-cast .dshw-helper {\n    width: 29px;\n  }\n  .dshw-stage {\n    height: 175px;\n  }\n}\n@media (prefers-reduced-motion: reduce) {\n  .dshw-pop,\n  .dshw-spin,\n  .dshw-helper .dshw-note {\n    animation: none !important;\n  }\n}\n\n.dshw-whale {\n  width: 100%;\n  height: 100%;\n  overflow: visible;\n  filter: drop-shadow(0 1px 1px #fff9) drop-shadow(0 2px 1px #13377921);\n}\n.dshw-float {\n  animation: dshw-bob 3.6s ease-in-out infinite;\n}\n.dshw-tail {\n  transform-origin: 79px 57px;\n  animation: dshw-swish 2.2s ease-in-out infinite;\n}\n.dshw-fin {\n  transform-origin: 54px 63px;\n  animation: dshw-swish 3.4s ease-in-out infinite reverse;\n}\n.dshw-spout {\n  animation: dshw-bob 1.8s ease-in-out infinite reverse;\n}\n.dshw-blink {\n  animation: dshw-blink 5.5s linear infinite;\n}\n.dshw-hello {\n  transform-origin: 15px 64px;\n  animation: dshw-wave 0.65s ease-in-out infinite alternate;\n}\n.dshw-tap-left,\n.dshw-tap-right {\n  animation: dshw-tap 0.32s ease-in-out infinite alternate;\n}\n.dshw-tap-right {\n  animation-delay: -0.32s;\n}\n[data-mood='sleep'] .dshw-tail {\n  animation-duration: 6s;\n}\n[data-mood='done'] .dshw-float {\n  animation: dshw-hop 0.85s ease-out 2;\n}\n@keyframes dshw-swish {\n  0%,\n  100% {\n    transform: rotate(-4deg);\n  }\n  50% {\n    transform: rotate(9deg);\n  }\n}\n@keyframes dshw-wave {\n  from {\n    transform: rotate(0deg);\n  }\n  to {\n    transform: rotate(-19deg);\n  }\n}\n@keyframes dshw-bob {\n  0%,\n  100% {\n    transform: translateY(1px);\n  }\n  50% {\n    transform: translateY(-2px);\n  }\n}\n@keyframes dshw-hop {\n  0%,\n  100% {\n    transform: translateY(1px);\n  }\n  40% {\n    transform: translateY(-5px);\n  }\n}\n@keyframes dshw-tap {\n  from {\n    transform: translateY(1.5px);\n  }\n  to {\n    transform: translateY(-3px);\n  }\n}\n@keyframes dshw-blink {\n  0%,\n  59%,\n  63%,\n  100% {\n    transform: scaleY(1);\n  }\n  61% {\n    transform: scaleY(0.09);\n  }\n}\n\n.dshw-custom {\n  margin: 12px 0;\n  padding: 12px 13px;\n  border: 1px solid var(--dsw-alias-border-l1, #b8c8e3);\n  border-radius: 12px;\n}\n.dshw-custom .dshw-skin-line {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n  margin: 0 0 8px;\n  font-size: 13px;\n}\n.dshw-custom .dshw-layout {\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  flex: 1;\n  min-width: 138px;\n  margin: 0;\n}\n.dshw-custom .dshg-reset {\n  margin: 0;\n}\n.dshw-custom strong {\n  font-size: 13px;\n}\n.dshw-custom .dshw-kind {\n  flex: 1;\n  font-size: 12px;\n  color: var(--dsw-alias-label-secondary, #50647d);\n}\n.dshw-custom [role='alert'] {\n  color: #ca534e;\n  font-size: 12px;\n  margin: 4px 0;\n}\n.dshw-custom input[hidden] {\n  display: none !important;\n}\n";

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

  // src/desk-art.js
  function createDeskArt(h) {
    const path = (d, fill = "none", props = {}) => h("path", { d, fill, ...props });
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
      const anchor = beside ? { x: line.right + width / 2 + 8, top: line.top + 1.9 * unit } : { x: Math.min(window.innerWidth - width / 2, line.left + line.width / 2), top: line.top };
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
      if (Object.values(CHINESE).includes(burst.kind)) content = h(DeskArt, { burst });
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
        content
      );
    }
    return BurstView;
  }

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
      const timers = useRef(/* @__PURE__ */ new Set());
      const scan = useRef({ sessionId: null, initialized: false, signature: null });
      const draft = input && typeof input.draft === "string" ? input.draft : "";
      const draftRev = input && typeof input.draftRev === "number" ? input.draftRev : -1;
      const enabled = !settings.quiet && settings.composer;
      useEffect(() => {
        return () => {
          for (const timer of timers.current) window.clearTimeout(timer);
          timers.current.clear();
          const highlights = window.CSS && window.CSS.highlights;
          if (highlights) for (const name of HIGHLIGHT_NAMES) highlights.delete(name);
        };
      }, []);
      useEffect(() => {
        let cancelled = false;
        const state = scan.current;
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
        const frame = window.requestAnimationFrame(() => {
          if (cancelled) return;
          const root = findComposerRoot();
          if (!root || !root.isConnected) return;
          const projection = projectComposer(root);
          const hit = triggerAtEnd(projection.text, settings.customTrigger, settings.packs);
          if (!state.initialized) {
            state.initialized = true;
            state.signature = hit ? hit.start + ":" + hit.token : null;
            return;
          }
          if (!hit) {
            state.signature = null;
            if (projection.text.trim() === "") {
              for (const timer2 of timers.current) window.clearTimeout(timer2);
              timers.current.clear();
              const highlights = window.CSS && window.CSS.highlights;
              if (highlights) for (const name of HIGHLIGHT_NAMES) highlights.delete(name);
              setBursts((previous) => previous.length > 0 ? [] : previous);
            }
            return;
          }
          const signature = hit.start + ":" + hit.token;
          if (state.signature === signature) return;
          const measured = measureTrigger(projection, hit.start, hit.token);
          if (!measured) return;
          state.signature = signature;
          if (!canPlay(lastPlay.current, hit.kind, settings.cooldown, performance.now())) return;
          recordHabit("trigger", hit.pack ? "pack" : hit.kind);
          activity.trigger(sessionId, hit.pack ? "pack" : hit.kind);
          const duration = Object.values(CHINESE).includes(hit.kind) ? 1350 : DURATION_MS;
          const id = ++sequence.current;
          const personal = hit.pack ? { stamp: hit.stamp, tone: hit.tone } : hit.kind === "personal" ? { stamp: settings.customStamp || "我的彩蛋", tone: settings.customTone || "classic" } : {};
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
        });
        return () => {
          cancelled = true;
          window.cancelAnimationFrame(frame);
        };
      }, [
        draft,
        draftRev,
        sessionId,
        enabled,
        settings.customTrigger,
        settings.customStamp,
        settings.customTone,
        settings.packs,
        settings.cooldown
      ]);
      const latest = bursts.length > 0 ? bursts[bursts.length - 1] : null;
      const activeLocale = locale && typeof locale.getSnapshot === "function" ? locale.getSnapshot().active : "en";
      const language = /^zh/i.test(activeLocale || "") ? "zh" : "en";
      return h(
        Portal,
        null,
        h(
          Fragment,
          null,
          h("style", { "data-dshc-style": "" }, styles_default + desk_default + companion_default + workshop_default + preferences_default),
          h(
            "div",
            { className: "dshc-layer", "aria-hidden": "true" },
            bursts.map((burst) => h(BurstView, { key: burst.id, burst }))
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
            latest ? DELIGHT_LABELS[language][latest.kind] : ""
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
  function chatSignal(chat) {
    const timeline = chat?.timeline;
    const number = timeline?.turnOrder?.at(-1);
    if (number == null) return null;
    const turn = timeline.turns?.get(number);
    if (turn?.end) return turn.end;
    if (turn?.status !== "open") return null;
    const step = turn.steps?.at(-1);
    if (step?.status === "open") {
      const keys = chat.locations?.getStep?.(number, step.step) || [];
      for (const key of keys) {
        const node = chat.nodes?.get(key);
        if (node?.kind === "tool-call" && node.data?.root?.phase === "start") return "tool";
      }
    }
    return "thinking";
  }
  var unavailable = () => null;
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
  function ticketContent(data, language, scope, now, masked) {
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
      [pick("已上报 Tokens", "Reported tokens"), data.samples ? num(data.tokens) + (data.missing ? " *" : "") : "—"],
      [pick("触发彩蛋", "Draft effects"), num(data.eggs)]
    ];
    const title = data.agents >= 2 ? pick("鲸群指挥官", "Pod captain") : data.tools >= 10 ? pick("工具达人", "Tool expert") : data.eggs >= 3 ? pick("彩蛋探险家", "Egg explorer") : data.turns > 0 ? pick("深海探索者", "Deep diver") : pick("轻装出发", "Ready to dive");
    return {
      header: labels[language][scopes.indexOf(scope)] + pick("下班小票", " receipt"),
      date: masked ? pick("隐藏明细", "Private copy") : dateText,
      rows: masked ? rows.map(([title2]) => [title2, "•••"]) : rows,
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
    text2(zh ? "已 收 工" : "OFF DUTY", 0, 6, 16, 800, "center", accent, false, 74);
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
    return function Ticket({ sessionId, settings, language, toggleRow }) {
      const zh = language === "zh", { ledger } = store.activity;
      store.activity.useActivity();
      const [scope, setScope] = useState("today"), [blue, setBlue] = useState(false), [masked, setMasked] = useState(false);
      const [confirm, setConfirm] = useState(false), [message, setMessage] = useState("");
      const canvas = useRef(null);
      const now = /* @__PURE__ */ new Date();
      const data = ledger.summary(scope, sessionId, now);
      const model = ticketContent(data, language, scope, now, masked);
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
          h("button", { type: "button", className: "dshg-save", onClick: download2 }, zh ? "保存 PNG" : "Save PNG")
        ),
        h(
          "div",
          { className: "dshw-paper" },
          h("canvas", {
            ref: canvas,
            role: "img",
            "aria-label": [model.header, model.date, ...model.rows.map((r) => r.join(" ")), model.title].join(" · ")
          })
        ),
        !ledger.isPersistent() && h("p", { role: "alert" }, zh ? "本地写入失败，本次仅保留在内存。" : "Storage unavailable. Memory only."),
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

  // src/whale.js
  function createWhale({ createElement: h }) {
    const navy = "#112f5b", blue = "#579ef3", white = "#fffcf5";
    const path = (d, fill = "none", props = {}) => h("path", { d, fill, ...props });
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
        happy ? h("g", null, path("M29 1Q34 3 40 1Q39 10 34 9Q30 8 29 1Z", navy), spot(34.5, 6, 3.1, 1.8, "#ff919b")) : sad ? path("M31 5Q34 1 38 5") : mood === "thinking" ? spot(34, 4, 2.1, 2.7, navy) : path("M30 2Q34 7 39 2"),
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
    return function Whale({ mood }) {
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
          path("M11 58Q19 73 41 74Q72 77 84 54Q84 70 67 78Q55 84 33 82Q14 79 11 58Z", "#3781df", { stroke: "none" }),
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
    const Whale = createWhale(React);
    function Effects({ mood }) {
      const path = (d, attrs) => h("path", { d, ...attrs });
      const pop = (x, y, speed, i, child) => h(
        "g",
        { key: i, transform: "translate(" + x + " " + y + ")" },
        h(
          "g",
          { className: "dshw-pop", style: { animationDuration: speed + "s", animationDelay: -0.29 * i + "s" } },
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
            [0, 1, 2].map((i) => pop(72 + 8 * i, 12, mood === "typing" ? 0.68 : 1.45, i, dot(1.65, "currentColor")))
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
    return function Actor({ mood, color, skin }) {
      const url = useSkinUrl(React, skin?.blob);
      const frame = frames[mood] ?? 0;
      const [ink, aura] = palettes[color] || palettes.blue;
      return h(
        "span",
        { className: "dshw-figure", style: { color: ink, "--aura": aura }, "aria-hidden": true },
        url ? h("span", {
          className: "dshw-sprite",
          style: {
            backgroundImage: "url(" + url + ")",
            backgroundSize: skin.layout === "single" ? "contain" : "300% 200%",
            backgroundPosition: skin.layout === "single" ? "center" : frame % 3 * 50 + "% " + (frame >= 3 ? 100 : 0) + "%"
          }
        }) : h(Whale, { mood }),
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
          h(Effects, { mood })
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
    function Partner({ skin, liveMood, sessionId, settings, openPage, useInput, buttonRef, mobile, language }) {
      const zh = language === "zh";
      const { snapshot, checkOut, promptTime } = activity.useActivity();
      const revision = useInput((s) => s?.draftRev ?? s?.draft?.length ?? 0);
      const [typing, setTyping] = useState(false), [sleep, setSleep] = useState(false), [wave, setWave] = useState(false);
      const first = useRef(true);
      const [, refresh] = useState(0);
      const { members, mood: driver } = presentation(snapshot, sessionId, Date.now(), settings, liveMood);
      const size = (mobile ? { small: 44, regular: 56, large: 76 } : { small: 62, regular: 88, large: 118 })[settings.whaleSize];
      const [xy, setXY] = useState(() => dock(buttonRef.current, settings.whalePosition, size));
      const drag = useRef(null), suppress = useRef(false);
      const offer = driver === "idle" && !!promptTime && checkOut === sessionId && Date.now() - promptTime < 1e4;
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
        if (!p?.pending) return;
        if (e.type === "pointercancel") {
          setXY(p.xy);
          return;
        }
        update({
          whalePosition: [p.pending[0] / (window.innerWidth - size), p.pending[1] / (window.innerHeight - size)]
        });
      }
      const mood = offer ? "ticket" : driver !== "idle" ? driver : members.some((m) => !m.outcome || m.outcome === "start") ? "thinking" : typing ? "typing" : wave ? "wave" : sleep ? "sleep" : "idle";
      const title = sceneText(mood, members, language);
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
              if (e.button !== 0 || !e.isPrimary) return;
              drag.current = { x: e.clientX, y: e.clientY, xy, id: e.pointerId };
              suppress.current = false;
              e.currentTarget.setPointerCapture(e.pointerId);
            },
            onPointerMove: move,
            onPointerUp: release,
            onPointerCancel: release,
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
          h(Actor, { mood, skin, color: settings.whaleColor })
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
        ) : !["idle", "typing", "wave", "sleep"].includes(mood) ? h("span", { className: "dshw-state" }, title) : null
      );
    }
    function PartnerPanel({ skins, liveMood, sessionId, settings, language, toggleRow }) {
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
      const members = preview ? preview.members : pose ? [] : live.members;
      const mood = preview ? preview.mood : pose || (live.mood === "idle" && members.some((m) => !m.outcome || m.outcome === "start") ? "thinking" : live.mood);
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
            h(Actor, { mood, skin: draft || skins.active, color: settings.whaleColor })
          ),
          h("div", { className: "dshw-caption", "aria-live": "polite" }, sceneText(mood, members, language))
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
            h("span", { className: "dshg-row-hint" }, zh ? "六种动作与多 Agent 协作" : "Six poses and teamwork")
          ),
          h(
            "div",
            { className: "dshw-poses" },
            ["idle", "typing", "thinking", "fail", "done", "sleep"].map(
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
                moods[language][id]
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
            h("span", { className: "dshg-row-hint" }, zh ? "换图、大小与光晕" : "Image, size and glow")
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
      const card = (egg) => {
        const found = unlocked.includes(egg);
        const equipped = active === egg;
        const hidden = !found && egg.rarity === "secret";
        const name = hidden ? zh ? "隐藏成就" : "Secret stamp" : egg.name[language];
        const hint = hidden ? zh ? "试试组合触发词" : "Try a combination" : egg.hint[language];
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
          h("span", { className: "dshg-egg-badge", "data-tone": egg.tone }, hidden ? "？" : egg.badge[language]),
          h("span", { className: "dshg-egg-hint" }, equipped ? "✓ " + copy.equipped : found ? copy.unlocked : hint)
        );
      };
      return h(
        "div",
        { className: "dshg-gallery" },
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
        h("div", { className: "dshg-eggs" }, PERSONAL_EGGS.map(card)),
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
    return function PackPanel({ language, settings }) {
      const zh = language === "zh";
      const t = (cn, en) => zh ? cn : en;
      const { packs, customTrigger } = settings;
      const [tab, setTab] = useState("local");
      const [preview, setPreview] = useState(null);
      const [error, setError] = useState("");
      const [draft, setDraft] = useState("");
      const dirty = useRef(false);
      const [submission, setSubmission] = useState(null);
      const [copied, setCopied] = useState("");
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
        conflict: t("触发词与内置词、专属词或其他彩蛋包冲突。", "A trigger conflicts with an existing trigger."),
        limit: t("最多安装 8 个包。", "Up to 8 installed packs."),
        size: t("文件不能超过 16 KB。", "File exceeds 16 KB."),
        identity: t("同一 ID 的作者或许可证不一致，无法覆盖。", "Author or license mismatch for this ID."),
        license: t("投稿支持的许可证有 ", "Supported licenses include ") + LICENSES.join(", "),
        version: t("请使用三段数字版本号，去掉多余的前导零。", "Use three version numbers without leading zeros.")
      };
      const reason = (e) => reasons[e.message] || reasons.invalid;
      const button = (name, onClick, primary = false, props = {}) => h(
        "button",
        {
          type: "button",
          className: primary ? "dshg-save" : "dshg-reset",
          onClick,
          ...props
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
      function navigate(next) {
        setTab(next);
        setError("");
        setBurst(null);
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
          setCatalog(await fetchCatalog(controller.signal));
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
        setBurst({
          id: ++serial.current,
          kind: item.effect,
          token: item.trigger,
          stamp: item.stamp,
          tone: item.tone,
          ...measured
        });
        timer.current = setTimeout(() => setBurst(null), 1550);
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
          h("div", { className: "dshg-row-hint" }, [pack.author, "v" + pack.version, pack.license].join("  ·  ")),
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
      async function copy() {
        try {
          await navigator.clipboard.writeText(serialize(submission));
          setCopied(t("已复制，请粘贴到投稿表单。", "Copied. Paste into the submission form."));
        } catch {
          editor.current?.select();
          setCopied(t("请手动复制已选中的 JSON。", "Copy the selected JSON manually."));
        }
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
          h("input", { ref: input, hidden: true, type: "file", accept: ".json,application/json", onChange: read2 }),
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
          (p) => [p.id, p.name, p.author, ...p.effects.map((e) => e.trigger)].some((v) => v.toLowerCase().includes(search))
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
        return h(
          React.Fragment,
          null,
          hint(
            t(
              "填写自己的 ID、署名和触发词。草稿只保留到关闭面板，请及时下载。",
              "Use your ID, author and triggers. Download your draft before leaving this panel."
            )
          ),
          h("textarea", {
            ref: editor,
            className: "dshg-input",
            value: draft,
            onChange: (e) => edit(e.target.value),
            "aria-label": t("彩蛋包 JSON", "Pack JSON"),
            spellCheck: false,
            rows: 6,
            placeholder: t("粘贴 JSON，或使用下方模板", "Paste JSON or use the template below")
          }),
          actions(
            button(t("校验并预览", "Validate and preview"), () => validate(draft), true, {
              disabled: !draft.trim()
            }),
            !draft && button(
              t("使用模板", "Use template"),
              () => edit(
                serialize({
                  ...desk_default2,
                  id: "example.pack",
                  name: t("我的彩蛋", "My pack"),
                  author: "YourName",
                  effects: [{ trigger: t("小小胜利", "small win"), effect: "firework" }]
                })
              )
            )
          ),
          alert(error),
          submission && card(
            submission,
            tag(t("格式通过", "Valid")),
            effects2(submission),
            actions(
              button(t("下载 JSON", "Save JSON"), () => download(submission)),
              button(t("复制 JSON", "Copy JSON"), copy, true),
              h(
                "a",
                { target: "_blank", rel: "noopener noreferrer", href: SUBMISSION_URL },
                t("GitHub 投稿表单 ↗", "GitHub form ↗")
              )
            )
          ),
          copied && h("p", { className: "dshg-message", role: "status" }, copied),
          submission && h(
            "div",
            { className: "dshg-submit" },
            hint(
              t(
                "将 JSON 粘贴到 GitHub 的 Pack JSON 栏，保留标题前缀 [Pack]，填写名称和版本并确认授权。提交后内容会公开，审核通过后上架。",
                "Paste into Pack JSON, keep [Pack] in the title, add name and version, and confirm rights. Issues are public. Publication requires approval."
              )
            )
          )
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
  var version = "1.8.1";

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
      const topName = topTrigger ? topTrigger.name === "personal" ? language === "zh" ? "专属彩蛋" : "Personal delight" : topTrigger.name : "";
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
        resetDone || habits.daysSeen.length || triggerTotal || habits.stampClicks ? h(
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
              { className: "dshg-segment dshg-tone-segment", role: "group", "aria-label": copy.customToneLabel },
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
      useChat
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
      const liveMood = useTurn(
        { sessionId, useInput, useSession, useChat },
        !settings.quiet && (settings.companion || open && tab === "partner")
      );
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
            return h(PartnerPanel, { skins, liveMood, settings, language, sessionId, toggleRow });
          case "ticket":
            return h(Ticket, { settings, language, sessionId, toggleRow });
          case "packs":
            return h(PackPanel, { settings, language });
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
              (props) => h(ComposerDelights, { ...props, locale: ctx.locale })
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
              (props) => h(TurnSeal, { ...props, locale: ctx.locale })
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
              (props) => h(SessionFortune, { key: props.sessionId, ...props, locale: ctx.locale })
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
              (props) => h(DelightsSettingsButton, { ...props, locale: ctx.locale })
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
