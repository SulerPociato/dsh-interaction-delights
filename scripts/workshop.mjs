import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { CATALOG_BYTES, parseCatalog, validatePublicPack, checkUpdate } from '../src/catalog.js'
import { MAX_BYTES } from '../src/packs.js'

const json = (value) => JSON.stringify(value, null, 2) + '\n'
const read = (root, path) => readFileSync(join(root, path), 'utf8').replaceAll('\r\n', '\n')
const indexPath = 'community/index.json'
const ownersPath = 'community/owners.json'

export function packPath(id) {
  if (!/^[a-z0-9]+(?:[.-][a-z0-9]+)+$/.test(id) || /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])\./.test(id))
    throw Error('invalid')
  return 'packs/' + (id === 'suler.desk' ? 'desk' : id) + '.json'
}

function buildIndex(packs, owners) {
  const sorted = [...packs].sort((a, b) => (a.id < b.id ? -1 : a.id === b.id ? 0 : 1))
  const catalog = { schema: 1, packs: sorted }
  parseCatalog(catalog)
  // Older clients reject the entire shared index if any effect contains captions.
  if (sorted.some((pack) => pack.effects.some((item) => item.captions))) throw Error('captions')
  if (
    Object.keys(owners).length !== packs.length ||
    sorted.some(({ id }) => !Number.isSafeInteger(owners[id]) || owners[id] <= 0)
  )
    throw Error('owners')
  const text = json(catalog)
  if (Buffer.byteLength(text) > CATALOG_BYTES) throw Error('catalog')
  return text
}

export function checkFiles(root, write = false) {
  const packs = []
  for (const entry of readdirSync(join(root, 'packs'), { withFileTypes: true })) {
    const path = 'packs/' + entry.name
    try {
      if (!entry.isFile() || !entry.name.endsWith('.json')) throw Error('unexpected file')
      const text = read(root, path)
      if (Buffer.byteLength(text) > MAX_BYTES) throw Error('size')
      const pack = validatePublicPack(JSON.parse(text), packs)
      if (path !== packPath(pack.id)) throw Error('filename')
      packs.push(pack)
    } catch (e) {
      throw Error(path + ': ' + e.message)
    }
  }
  const owners = JSON.parse(read(root, ownersPath))
  const text = buildIndex(packs, owners)
  if (write) writeFileSync(join(root, indexPath), text)
  else if (read(root, indexPath) !== text) throw Error('Stale community/index.json. Run npm run catalog.')
  return { packs, owners }
}

// Build the three files together in memory. The caller publishes them in one commit.
export function publication({ packs, owners }, raw, authorId) {
  const rest = packs.filter((p) => p.id !== raw?.id)
  const pack = validatePublicPack(raw, rest)
  const previous = packs.find((p) => p.id === pack.id)
  if (previous) {
    if (owners[pack.id] !== authorId) throw Error('owner')
    if (pack.id === 'suler.desk') throw Error('bundled')
    checkUpdate(pack, previous)
  }
  const packText = json(pack)
  if (Buffer.byteLength(packText) > MAX_BYTES) throw Error('size')
  const nextOwners = { ...owners, [pack.id]: authorId }
  const files = {
    [packPath(pack.id)]: packText,
    [ownersPath]: json(nextOwners),
    [indexPath]: buildIndex([...rest, pack], nextOwners),
  }
  return { pack, files }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { packs } = checkFiles(process.cwd(), process.argv[2] === '--write')
  console.log('Workshop catalog OK (' + packs.length + ' packs)')
}
