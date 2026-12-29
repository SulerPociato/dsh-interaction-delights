import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { MAX_BYTES } from '../src/packs.js'
import { checkFiles, publication } from './workshop.mjs'

const rights = '我有权按包内所标许可证公开发布此作品。I have the right to publish under the declared license.'
const reasons = {
  form: '请使用彩蛋工坊投稿表单，粘贴一个 JSON 代码块并勾选发布授权。',
  invalid: '请检查 JSON、字段、长度和内置效果名称。',
  size: 'JSON 不能超过 16 KB。',
  conflict: '触发词与内置词、本包或社区里的其他包冲突。',
  bundled: '此包同时是插件内置模板，请随插件源码更新。',
  owner: '此 ID 已被使用。更新必须由原投稿账号提交。',
  identity: '同一 ID 更新时须保留原作者和许可证。',
  duplicate: '请提高版本号后再提交。',
  version: '请输入不含前导零的三段版本号，如 1.0.1。',
  license: '请使用 MIT、CC0-1.0、CC-BY-4.0 或 Apache-2.0。',
  captions: '请在创作投稿里选择「复制兼容版」。旧版社区目录不支持附加文案。',
  catalog: '社区索引超出限制，请联系维护者。',
}

export function parseIssue(body) {
  const text = (body || '').replaceAll('\r\n', '\n').trim()
  const match = /^### Pack JSON\s+\x60{3}json[ \t]*\n([\s\S]*?)\n\x60{3}\s+### Rights\s+- \[[xX]\] (.+)$/.exec(
    text,
  )
  if (!match || match[2] !== rights) throw Error('form')
  if (Buffer.byteLength(match[1]) > MAX_BYTES) throw Error('size')
  return JSON.parse(match[1])
}

export function approval(issue) {
  const data = [issue.number, issue.user.id, issue.title, issue.body]
  return '/approve-pack ' + createHash('sha256').update(JSON.stringify(data)).digest('hex')
}

function isOpenPack(issue) {
  return (
    issue &&
    !issue.pull_request &&
    issue.state === 'open' &&
    /^\[Pack\]/i.test(issue.title) &&
    Number.isSafeInteger(issue.user?.id) &&
    issue.user.id > 0
  )
}

export async function review(mode, event, io) {
  const publish = mode === 'publish'
  const { issue, comment, repository } = event
  if (!isOpenPack(issue)) return
  if (publish) {
    if (
      event.action !== 'created' ||
      !Number.isSafeInteger(repository.owner.id) ||
      comment?.user?.id !== repository.owner.id ||
      !/^\/approve-pack [0-9a-f]{64}$/.test(comment.body.trim())
    )
      return
  } else if (mode !== 'validate' || !['opened', 'edited', 'reopened'].includes(event.action)) return

  const current = await io.latest()
  if (!isOpenPack(current) || current.number !== issue.number) return
  if (!publish && approval(current) !== approval(issue)) return
  if (publish && comment.body.trim() !== approval(current)) {
    return io.comment('未收录。投稿已修改或审核指令不匹配，请核对最新校验结果。')
  }
  const state = checkFiles(io.root)
  let result
  try {
    result = publication(state, parseIssue(current.body), current.user.id)
  } catch (e) {
    const why = Object.hasOwn(reasons, e.message) ? reasons[e.message] : reasons.invalid
    return io.comment('校验未通过。' + why + ' 修改本条 Issue 后会自动重新校验。')
  }
  const { pack, files } = result
  const title = pack.id + ' v' + pack.version
  if (!publish) {
    // Show the exact normalized content that will be committed, including any duplicate-key resolution.
    const fence = '\x60\x60\x60'
    const snapshot = JSON.stringify(pack, null, 2).replaceAll('\x60', '\\u0060')
    return io.comment(
      '**自动校验通过** · ' +
        title +
        ' · 等待仓库所有者审核。请核实内容和授权后，再单独评论下方指令。\n\n' +
        fence +
        'json\n' +
        snapshot +
        '\n' +
        fence +
        '\n\n' +
        fence +
        '\n' +
        approval(current) +
        '\n' +
        fence,
    )
  }
  try {
    await io.commit(files, title)
  } catch (error) {
    await io.comment('发布未确认。请检查 Actions 和 main 分支，若尚未收录，请重新核对后再评论审核指令。')
    throw error
  }
  await io.comment(
    '已收录 **' + title + '**。在 DSH 的「彩蛋包 → 社区广场」刷新即可查看。GitHub 缓存可能稍有延迟。',
  )
  await io.close()
}

export function commitFiles(root, files, title) {
  const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'inherit' })
  for (const [path, text] of Object.entries(files)) writeFileSync(join(root, path), text)
  checkFiles(root)
  git('add', '--', ...Object.keys(files))
  git(
    '-c',
    'user.name=github-actions[bot]',
    '-c',
    'user.email=41898282+github-actions[bot]@users.noreply.github.com',
    'commit',
    '-m',
    'Publish pack ' + title,
    '--',
    ...Object.keys(files),
  )
  // A concurrent main change must fail, never overwrite another publication.
  git('push', 'origin', 'HEAD:refs/heads/main')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'))
  const root = process.cwd()
  const url = 'https://api.github.com/repos/' + process.env.GITHUB_REPOSITORY + '/issues/' + event.issue.number
  const api = async (method, suffix = '', data) => {
    const response = await fetch(url + suffix, {
      method,
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
      headers: {
        Authorization: 'Bearer ' + process.env.GH_TOKEN,
        'Content-Type': 'application/json',
        'User-Agent': 'dsh-pack-workshop',
      },
      body: JSON.stringify(data),
    })
    if (!response.ok) throw Error('GitHub API ' + response.status)
    return response.json()
  }
  await review(process.argv[2], event, {
    root,
    latest: () => api('GET'),
    comment: (body) => api('POST', '/comments', { body }),
    close: () => api('PATCH', '', { state: 'closed' }),
    commit: (files, title) => commitFiles(root, files, title),
  })
}
