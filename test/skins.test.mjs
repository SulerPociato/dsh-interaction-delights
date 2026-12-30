import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolveObjectURL } from 'node:buffer'
import { rasterType, checkLayout, prepareSkin, useSkinView } from '../src/skins.js'
import { createActor } from '../src/actor.js'
import { createWhale } from '../src/whale.js'

test('Detect raster signatures, reject mislabeled files, empty and oversized imports', async () => {
  assert.equal(rasterType(Buffer.from([255, 216, 255, 224])), 'image/jpeg')
  assert.equal(rasterType(Buffer.from('RIFF    WEBP')), 'image/webp')
  assert.equal(rasterType(Buffer.from('RIFF    WAVE')), null)
  assert.equal(rasterType(Buffer.from('<svg/>')), null)
  await assert.rejects(prepareSkin(new Blob(['<svg/>'], { type: 'image/png' }), 'single'), /format/)
  await assert.rejects(prepareSkin(new Blob([]), 'single'), /size/)
  await assert.rejects(prepareSkin({ size: 8 * 1024 * 1024 + 1 }, 'single'), /size/)
})
test('Single pictures fit any aspect ratio, sheets must contain six equal square cells', () => {
  checkLayout('single', 450, 300)
  checkLayout('single', 4096, 256)
  checkLayout('sheet', 1536, 1024)
  for (const [w, h] of [
    [512, 512],
    [900, 550],
    [400, 600],
    [301, 200],
    [3, 1],
  ])
    assert.throws(() => checkLayout('sheet', w, h), /layout/)
  for (const [w, h] of [
    [0, 1],
    [1, 4097],
    [5000, 1000],
  ])
    assert.throws(() => checkLayout('single', w, h), /dimensions/)
  assert.throws(() => checkLayout('invalid', 300, 200), /layout/)
})
test('Bundled example is an importable PNG, and the client contains no embedded bitmap skin', () => {
  const image = readFileSync(new URL('../docs/whale-poses.png', import.meta.url))
  assert.equal(rasterType(image), 'image/png')
  checkLayout('sheet', image.readUInt32BE(16), image.readUInt32BE(20))
  const bundle = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
  assert.doesNotMatch(bundle, /data:image\/(?:png|jpe?g|gif|webp)[;,]/i)
})
test('Built-in whale draws distinct poses without loading an image', () => {
  function createElement(tag, props, ...children) {
    if (typeof tag === 'function') return tag(props)
    return { tag, props, children }
  }
  const Whale = createWhale({ createElement })
  const poses = ['idle', 'typing', 'thinking', 'done', 'fail', 'sleep'].map((mood) => {
    const draw = Whale({ mood })
    assert.equal(draw.tag, 'svg')
    assert.doesNotMatch(JSON.stringify(draw), /https?:|blob:|data:image/)
    return JSON.stringify(draw)
  })
  assert.equal(new Set(poses).size, 6)
})

const createElement = (tag, props, ...children) => ({ tag, props, children })

test('A pending skin read never renders the built-in whale, an empty one does', () => {
  const Actor = createActor({ createElement })
  const initial = (record) =>
    useSkinView({ useState: () => [null], useLayoutEffect() {} }, record)
  assert.equal(Actor({ skin: initial(undefined) }), null)
  assert.equal(Actor({ skin: initial({ blob: new Blob(), layout: 'sheet' }) }), null)
  assert.equal(typeof Actor({ skin: initial(null) }).children[0].tag, 'function')
})

test('Every new actor renders the shared image immediately, only its owner releases the URL', () => {
  let view = null
  let effect, dispose
  const hooks = {
    useState: () => [view, (next) => (view = next)],
    useLayoutEffect: (run) => (effect = run),
  }
  function change(record) {
    useSkinView(hooks, record)
    dispose?.()
    dispose = effect()
    return useSkinView(hooks, record)
  }
  const record = (layout) => Object.freeze({ layout, blob: new Blob(['fixture']) })
  try {
    const image = record('sheet')
    const skin = change(image)
    assert.deepEqual(Object.keys(skin).sort(), ['layout', 'url'])
    assert.deepEqual(Object.keys(image).sort(), ['blob', 'layout'])
    for (const mood of ['idle', 'wave', 'tool', 'thinking', 'done']) {
      const Actor = createActor({ createElement })
      const sprite = Actor({ mood, skin }).children[0]
      assert.equal(sprite.props.className, 'dshw-sprite')
      assert.equal(sprite.props.style.backgroundImage, 'url(' + skin.url + ')')
      assert.equal(resolveObjectURL(skin.url).size, image.blob.size)
    }
    const next = change(record('single'))
    assert.equal(resolveObjectURL(skin.url), undefined)
    assert.ok(resolveObjectURL(next.url))
    assert.equal(change(null), null)
    assert.equal(resolveObjectURL(next.url), undefined)
    const final = change(image)
    dispose()
    dispose = null
    assert.equal(resolveObjectURL(final.url), undefined)
  } finally {
    dispose?.()
  }
})
