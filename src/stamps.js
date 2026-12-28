const TURN_STAMP_WORDS = {
  zh: {
    green: '全绿',
    failed: '未通过',
    caught: '抓到了',
    patched: '已改',
    unsure: '存疑',
    done: '交卷',
    noted: '记下了',
    reviewed: '已阅',
    wrap: '收工',
    next: '下一把',
  },
  en: {
    green: 'All green',
    failed: 'Failed',
    caught: 'Caught it',
    patched: 'Patched',
    unsure: 'Unsure',
    done: 'Done',
    noted: 'Noted',
    reviewed: 'Reviewed',
    wrap: 'Wrapped',
    next: 'Next up',
  },
}
const STAMP_FALLBACK_KEYS = ['reviewed', 'wrap', 'next']
const STAMP_TONES = { failed: 'red', green: 'green', patched: 'blue', unsure: 'amber', caught: 'red' }
// Assistant text may be tentative, quoted, or contain a code example.
const uncertain =
  /不确定|无法确认|不能确定|不能确认|待确认|待验证|未验证|还没验证|存疑|尚未测试|未经验证|尚不清楚|还没测|待测试|尚未确认|尚未确定|未运行|没有运行|未执行|没跑|是否|能否|可能|估计|\b(?:not sure|uncertain|unverified|cannot confirm|can['’]t confirm|whether|might|not (?:yet )?(?:tested|verified|run))\b/i
const hypothetical =
  /如果|假如|假设|倘若|只要|若(?:能|有|测试|全部)|希望|计划|等到|一旦|[?？]|\b(?:if|unless|once|assuming|would|should|could|will)\b/i
const failed =
  /(?:没(?:有)?|并?未|并非|不(?:是)?|无法|未能)(?:所有)?(?:的)?(?:测试|用例|检查)?(?:均|全(?:部)?|都|能|完全|顺利){0,3}(?:通过|全绿|全过)|(?:仅有|仅|只有|部分)(?:测试|用例)?(?:已)?通过|(?:测试|用例|构建|检查|验证|编译)(?:仍然|依然|仍|有)?失败|[1-9]\d*\s*(?:个|项|条)?(?:测试|用例)?(?:未通过|失败)|失败[：:\s]+[1-9]|\b(?:not all|no|zero|0) (?:the )?(?:tests?|checks?)\b|\b(?:tests?|checks?|typecheck|build)\s+(?:(?:have|has|are|still)\s+)?(?:failed|failing|did(?: not|n['’]t) pass)\b|\b[1-9]\d*\s+(?:failed|failures?|errors?)\b/i
const negative =
  /尚不算完成|还差|(?:没(?:有)?|尚未|并未|未能|未|并非|不(?:是)?|无法|不能|别)(?:全部|彻底|真正|已|能|成功|算|做|都|完全){0,3}(?:完成|搞定|做好|修|改|更新|安装|启用|发布|生成|交付|发现|找到|抓到|定位|全绿|通过|确定)|\b(?:not|never|no|isn['’]t|hasn['’]t|wasn['’]t|haven['’]t|didn['’]t|can['’]t)\b.{0,36}\b(?:all|pass(?:ed|ing)?|fixed|done|ready|installed|completed|updated|patched|shipped|found|green)\b/i
const STAMP_RULES = [
  [
    'green',
    /全部通过|全绿|测试(?:文件|用例)?(?:均|都|全|全部)?(?:通过|全过)|\b(?:all (?:\d+ )?(?:tests? |checks? )?|tests? |typecheck )(?:have )?pass(?:ed)?\b|\bgreen across\b/i,
  ],
  [
    'caught',
    /抓到了|抓到.{0,14}(?:bug|问题)|发现(?:了)?.{0,14}(?:bug|漏洞)|问题出在|根因|定位到|\b(?:found the (?:bug|issue)|caught (?:the|a) bug|root cause)\b/i,
  ],
  [
    'patched',
    /已改|改好了?|已修改|已修复|修好了?|已修好|修了|改进去|改成|加进去|替换成|已更新|\b(?:patched|fixed|updated)\b/i,
  ],
  [
    'done',
    /交卷|完成|搞定|做好了|已安装|已启用|已发布|已生成|已交付|\b(?:done|completed|shipped|installed|ready)\b/i,
  ],
  ['noted', /记下了?|收到|已记录|\b(?:noted|got it|acknowledged)\b/i],
]

function stampKeyForReply(reply, seq) {
  if (!reply) return ''
  const text = reply
    .replace(/^[ \t]*>.*$/gm, '')
    .replace(/\x60{3}[\s\S]*?(?:\x60{3}|$)/g, ' ')
    .replace(/\x60[^\x60\n]*\x60/g, ' ')
    .replace(/[*_~]/g, '')
    .replace(/(?:没有|无|零个|0\s*个)(?:测试|用例)失败|\b(?:no|0) (?:tests?|checks?) failed\b/gi, ' ')
  if (uncertain.test(text)) return 'unsure'
  if (hypothetical.test(text)) return 'reviewed'
  if (failed.test(text)) return 'failed'
  if (negative.test(text)) return 'unsure'
  // Conflicting clauses must not silently promote a partial pass.
  if (
    /(?:失败|未过|未跑|报错|\b(?:failed|failing)\b)/i.test(
      text.replace(/(?:^|[^0-9])0\s*(?:个|项|条)?(?:失败|报错|failed)/gi, ' '),
    ) &&
    STAMP_RULES[0][1].test(text)
  )
    return 'unsure'
  for (const [key, pattern] of STAMP_RULES) {
    if (pattern.test(text)) return key
  }
  return STAMP_FALLBACK_KEYS[Math.abs(Number(seq) || 0) % STAMP_FALLBACK_KEYS.length]
}

function turnNumberOf(turn) {
  if (typeof turn === 'number') return turn
  if (turn && typeof turn === 'object' && typeof turn.turn === 'number') return turn.turn
  return null
}

// Mirrors the Chat layer's definition of a real reply: the Turn's last
// content node must be an assistant-step with a user-facing block. Merely
// arriving at turnTail also happens for failed, cancelled, and empty turns.
function replyTextForTurn(snapshot, turn) {
  if (!snapshot || !snapshot.locations || !snapshot.nodes || turn === null) return ''
  let keys
  try {
    keys = snapshot.locations.getTurn(turn)
  } catch {
    return ''
  }
  if (!keys || keys.length === 0) return ''
  let last = null
  for (let index = keys.length - 1; index >= 0; index--) {
    let node
    try {
      node = snapshot.nodes.get(keys[index])
    } catch {
      node = null
    }
    if (!node || node.kind === 'turn-tail' || node.kind === 'turn-process') continue
    last = node
    break
  }
  if (!last || last.kind !== 'assistant-step' || !last.data || !Array.isArray(last.data.blocks)) return ''
  const parts = []
  let hasReply = false
  for (const block of last.data.blocks) {
    if (!block) continue
    if (block.kind === 'reasoning' || block.kind === 'tool-call') continue
    if (block.kind === 'text') {
      if (typeof block.text === 'string' && block.text.trim() !== '') {
        hasReply = true
        parts.push(block.text)
      }
    } else {
      hasReply = true
    }
  }
  // Non-text user-facing blocks still count as a reply; keep the marker
  // truthy so stamp selection falls back instead of dropping the turn.
  return hasReply ? parts.join('\n') || ' ' : ''
}
export { STAMP_TONES, STAMP_FALLBACK_KEYS, TURN_STAMP_WORDS, stampKeyForReply, replyTextForTurn, turnNumberOf }
