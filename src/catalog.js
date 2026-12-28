import { MAX_BYTES, parsePack, validatePack } from './packs.js'

export const REPO = 'SulerPociato/dsh-interaction-delights'
export const SUBMISSION_URL = 'https://github.com/' + REPO + '/issues/new?template=pack.yml'
export const CATALOG_BYTES = 512 * 1024
export const LICENSES = ['MIT', 'CC0-1.0', 'CC-BY-4.0', 'Apache-2.0']
const byteLength = (value) => new TextEncoder().encode(JSON.stringify(value)).length

export function validatePublicPack(raw, others = []) {
  const pack = validatePack(raw, others)
  if (byteLength(pack) > MAX_BYTES) throw Error('size')
  if (/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])\./.test(pack.id)) throw Error('invalid')
  if (!LICENSES.includes(pack.license)) throw Error('license')
  if (!/^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/.test(pack.version)) throw Error('version')
  return pack
}

export function parseCatalog(raw) {
  if (
    raw?.schema !== 1 ||
    Object.keys(raw).length !== 2 ||
    !Array.isArray(raw.packs) ||
    raw.packs.length > 64 ||
    byteLength(raw) > CATALOG_BYTES
  )
    throw Error('catalog')
  const packs = []
  for (const item of raw.packs) packs.push(validatePublicPack(item, packs))
  return packs
}

export function newer(version, previous) {
  const parts = previous.split('.')
  for (const [i, part] of version.split('.').entries()) {
    const diff = BigInt(part) - BigInt(parts[i])
    if (diff) return diff > 0n
  }
  return false
}

export function checkUpdate(pack, previous) {
  if (previous.author !== pack.author || previous.license !== pack.license) throw Error('identity')
  if (!newer(pack.version, previous.version)) throw Error('duplicate')
}

// Never inherit enabled from a file or a network response.
export function planInstall(candidate, installed, customTrigger) {
  const previous = installed.find((p) => p.id === candidate?.id)
  const pack = parsePack(
    candidate,
    installed.filter((p) => p !== previous),
    customTrigger,
  )
  if (previous) checkUpdate(pack, previous)
  const entry = { ...pack, enabled: previous ? previous.enabled : true }
  const next = previous ? installed.map((p) => (p === previous ? entry : p)) : [...installed, entry]
  return { pack, previous, next }
}

async function readCatalog(response) {
  if (!response.ok || !response.body) throw Error('network')
  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let bytes = 0,
    text = ''
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > CATALOG_BYTES) throw Error('size')
      text += decoder.decode(value, { stream: true })
    }
    return parseCatalog(JSON.parse(text + decoder.decode()))
  } finally {
    await reader.cancel().catch(() => {})
  }
}

// Called only from the explicit refresh button. No pack can supply its own URL.
export async function fetchCatalog(signal, request = fetch) {
  const sources = [
    'https://raw.githubusercontent.com/' + REPO + '/main/community/index.json',
    'https://api.github.com/repos/' + REPO + '/contents/community/index.json?ref=main',
  ]
  for (const url of sources) {
    if (signal.aborted) throw Error('aborted')
    const controller = new AbortController()
    const stop = () => controller.abort()
    const timer = setTimeout(stop, 8000)
    signal.addEventListener('abort', stop)
    try {
      const response = await request(url, {
        signal: controller.signal,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        cache: 'no-store',
        redirect: 'error',
        headers: { Accept: 'application/vnd.github.raw+json' },
      })
      return await readCatalog(response)
    } catch (e) {
      if (url === sources.at(-1)) throw e
    } finally {
      clearTimeout(timer)
      signal.removeEventListener('abort', stop)
    }
  }
}
