import test from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CATALOG_BYTES, fetchCatalog, parseCatalog, planInstall, validatePublicPack } from '../src/catalog.js'
import { parsePack } from '../src/packs.js'
import { compatibleCopy } from '../src/designer.js'
import { checkFiles, publication } from '../scripts/workshop.mjs'
import { approval, parseIssue, review } from '../scripts/review.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const state = checkFiles(root)
const sample = {
  id: 'example.pause',
  name: 'Pause',
  author: 'Example',
  license: 'MIT',
  version: '1.0.0',
  effects: [{ trigger: 'test pause 001', effect: 'coffee' }],
}
const generate = (i) => ({
  ...sample,
  id: 'example.' + i,
  effects: [{ trigger: 'demo test ' + i, effect: 'fish' }],
})
const entries = Array.from({ length: 10 }, (_, i) => generate(i))
const published = (packs) => ({ schema: 1, packs })

test('Public policy is stricter than local import, including license, path and version checks', () => {
  for (const extra of [{ license: 'personal' }, { id: 'nul.example' }, { version: '1.01.2' }]) {
    assert.doesNotThrow(() => parsePack({ ...sample, ...extra }))
    assert.throws(() => validatePublicPack({ ...sample, ...extra }))
  }
  for (const extra of [
    { enabled: true },
    { id: '../folder' },
    { author: ' ' },
    { effects: [{ trigger: '内置', effect: 'run' }] },
  ]) {
    assert.throws(() => validatePublicPack({ ...sample, ...extra }))
  }
})

test('The shared catalog accepts the 1.8 copy and leaves local captions intact', () => {
  const local = {
    ...sample,
    effects: [{ ...sample.effects[0], tone: 'blue', captions: ['One', 'Two'] }],
  }
  assert.deepEqual(parsePack(local), local)
  assert.throws(() => publication(state, local, 123), /captions/)
  const { files } = publication(state, compatibleCopy(local), 123)
  const packs = parseCatalog(JSON.parse(files['community/index.json']))
  assert.deepEqual(packs.find((pack) => pack.id === local.id), sample)
  assert.deepEqual(local.effects[0].captions, ['One', 'Two'])
})

test('Catalog validates all manifests and trigger conflicts beyond the 8 installed slots', () => {
  assert.deepEqual(parseCatalog(published(entries)), entries)
  for (const bad of [
    { ...published([]), url: 'somewhere' },
    { schema: 2, packs: entries },
    published([sample, sample]),
    published([...entries, { ...entries[0], id: 'demo.fish' }]),
    published([{ ...sample, effects: [{ trigger: '下班了', effect: 'coffee' }] }]),
    published([{ ...sample, effects: [{ trigger: 'ship it', effect: 'whale' }] }]),
    published(Array(65).fill(sample)),
  ])
    assert.throws(() => parseCatalog(bad))
})

test('Update at capacity is numeric, keeps slot and switch and refuses conflicts or downgrade', () => {
  const installed = entries.slice(0, 8).map((p) => ({ ...p, enabled: false }))
  installed[4].version = '1.9.9'
  const fresh = { ...entries[4], version: '1.10.0' }
  const { next } = planInstall(fresh, installed, '')
  assert.equal(next[4].version, '1.10.0')
  assert.equal(next[4].enabled, false)
  assert.equal(next.length, 8)
  assert.equal(installed[4].version, '1.9.9')
  assert.throws(() => planInstall(entries[8], installed, ''), /limit/)
  assert.throws(() => planInstall(entries[4], installed, ''), /duplicate/)
  assert.throws(() => planInstall({ ...fresh, author: 'someone' }, installed, ''), /identity/)
  assert.throws(() => planInstall({ ...fresh, effects: entries[7].effects }, installed, ''), /conflict/)
  assert.throws(() => planInstall(fresh, installed, fresh.effects[0].trigger), /conflict/)
  assert.throws(() => planInstall({ ...fresh, enabled: true }, installed, ''), /invalid/)
})

test('Only fixed GitHub sources, no credentials or referrer, bounded and validated fallback', async () => {
  const controller = new AbortController()
  let calls = 0
  const result = await fetchCatalog(controller.signal, async (url, init) => {
    assert.equal(init.credentials, 'omit')
    assert.equal(init.referrerPolicy, 'no-referrer')
    assert.equal(init.redirect, 'error')
    calls++
    const hostname = new URL(url).hostname
    if (calls === 1) {
      assert.equal(hostname, 'raw.githubusercontent.com')
      return new Response(null, { status: 503 })
    }
    assert.equal(hostname, 'api.github.com')
    return Response.json(published([sample]))
  })
  assert.equal(calls, 2)
  assert.deepEqual(result, [sample])
  await assert.rejects(
    fetchCatalog(controller.signal, async () => new Response(' '.repeat(CATALOG_BYTES + 1))),
    /size/,
  )
  await assert.rejects(
    fetchCatalog(controller.signal, async () => Response.json(published([sample, sample]))),
    /duplicate/,
  )
  controller.abort()
  await assert.rejects(
    fetchCatalog(controller.signal, () => assert.fail('must not request')),
    /aborted/,
  )
})

test('Check command rejects bad files, stale indexes and missing owner records', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-check-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  for (const name of ['packs', 'community']) cpSync(join(root, name), join(dir, name), { recursive: true })
  checkFiles(dir)
  const path = join(dir, 'packs/invalid.test.json')
  writeFileSync(path, '{}')
  assert.throws(() => checkFiles(dir), /invalid\.test\.json/)
  writeFileSync(path, JSON.stringify({ ...sample, id: 'invalid.test' }))
  assert.throws(() => checkFiles(dir), /owners/)
  writeFileSync(join(dir, 'community/owners.json'), JSON.stringify({ ...state.owners, 'invalid.test': 42 }))
  assert.throws(() => checkFiles(dir), /Stale/)
  checkFiles(dir, true)
  checkFiles(dir)
})

test('Publication requires the original numeric account, fixed attribution and a higher version', () => {
  const old = { packs: [sample], owners: { [sample.id]: 42 } }
  const update = { ...sample, version: '1.0.1' }
  assert.throws(() => publication(old, update, 50), /owner/)
  assert.throws(() => publication(old, { ...update, license: 'CC0-1.0' }, 42), /identity/)
  assert.throws(() => publication(old, sample, 42), /duplicate/)
  const { files } = publication(old, update, 42)
  assert.deepEqual(JSON.parse(files['community/index.json']).packs, [update])
  assert.deepEqual(JSON.parse(files['community/owners.json']), old.owners)
  assert.deepEqual(JSON.parse(files['packs/example.pause.json']), update)
})

const consent = '我有权按包内所标许可证公开发布此作品。I have the right to publish under the declared license.'
const fence = '\x60\x60\x60'
function form(pack) {
  return [
    '### Pack JSON',
    '',
    fence + 'json',
    JSON.stringify(pack, null, 2),
    fence,
    '',
    '### Rights',
    '',
    '- [x] ' + consent,
  ].join('\r\n')
}
function fixture() {
  const issue = { number: 8, state: 'open', title: '[Pack] Example', user: { id: 42 }, body: form(sample) }
  const event = { action: 'opened', issue, repository: { owner: { id: 77 } } }
  const log = { comments: [], commits: [], closed: false }
  const io = {
    root,
    latest: async () => issue,
    comment: async (body) => log.comments.push(body),
    commit: async (files) => log.commits.push(files),
    close: async () => {
      log.closed = true
    },
  }
  const approved = { ...event, action: 'created', comment: { user: { id: 77 }, body: approval(issue) } }
  return { issue, event, approved, io, log }
}

test('Issue form requires explicit rights and a single bounded JSON block', () => {
  assert.deepEqual(parseIssue(form(sample)), sample)
  assert.throws(() => parseIssue(form(sample).replace('[x]', '[ ]')), /form/)
  assert.throws(() => parseIssue(form(sample).replace(consent, 'yes')), /form/)
  assert.throws(() => parseIssue(form(sample) + '\n' + form(sample)))
  assert.throws(() => parseIssue(form({ ...sample, name: '鲸'.repeat(6000) })), /size/)
})

test('Validate only comments. Approval commits all three files before closing.', async () => {
  const { event, approved, io, log } = fixture()
  await review('validate', event, io)
  assert.equal(log.comments.length, 1)
  assert.ok(log.comments[0].includes(approved.comment.body))
  assert.equal(log.commits.length, 0)
  await review('publish', approved, io)
  assert.equal(log.closed, true)
  assert.equal(log.commits.length, 1)
  const [files] = log.commits
  assert.deepEqual(JSON.parse(files['packs/example.pause.json']), sample)
  assert.equal(JSON.parse(files['community/owners.json'])[sample.id], 42)
  assert.ok(parseCatalog(JSON.parse(files['community/index.json'])).some((p) => p.id === sample.id))
})

test('Ignore non-owner, stale, malformed, closed and PR approvals, even for an edited issue', async () => {
  const { approved, io, issue, log } = fixture()
  const { comment } = approved
  for (const event of [
    { ...approved, comment: { ...comment, user: { id: 42 } } },
    { ...approved, comment: { ...comment, body: comment.body + ' extra' } },
    { ...approved, action: 'edited' },
    { ...approved, issue: { ...issue, pull_request: {} } },
    { ...approved, issue: { ...issue, state: 'closed' } },
  ])
    await review('publish', event, io)
  assert.deepEqual(log.comments, [])
  io.latest = async () => ({ ...issue, body: form({ ...sample, author: 'Changed' }) })
  await review('publish', approved, io)
  assert.match(log.comments.at(-1), /修改/)
  assert.equal(log.closed, false)
  assert.equal(log.commits.length, 0)
})

test('Conflicting submissions and failed git pushes stay open with actionable feedback', async () => {
  const { event, approved, io, issue, log } = fixture()
  const conflict = { ...issue, body: form({ ...sample, effects: state.packs[0].effects }) }
  await review('validate', { ...event, issue: conflict }, { ...io, latest: async () => conflict })
  assert.match(log.comments.at(-1), /冲突/)
  await assert.rejects(
    review('publish', approved, {
      ...io,
      commit: async () => {
        throw Error('push failed')
      },
    }),
    /push failed/,
  )
  assert.equal(log.closed, false)
  assert.match(log.comments.at(-1), /未确认/)
})
