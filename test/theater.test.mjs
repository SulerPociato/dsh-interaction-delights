import test from 'node:test'
import assert from 'node:assert/strict'
import { endPreview, finishScene, previewScene, startPreview } from '../src/theater.js'
import { createSequence, stories, programmer } from '../src/skits.js'
import { createPromptArt } from '../src/prompt-art.js'
import { createActor } from '../src/actor.js'

const initial = { ...previewScene('sure'), serial: 0, mode: 'idle' }
test('Play all starts at one, plays each frame exactly once and stops on every finale', () => {
  let n = 0
  for (const [key, story] of Object.entries(stories)) {
    let scene = startPreview(initial, key, 'next', 0)
    scene = startPreview(scene, key, 'next', 100)
    assert.equal(scene.step, 2)
    scene = startPreview(scene, key, 'all', 200)
    for (const [i, frame] of story.frames.entries()) {
      assert.equal(scene.step, i + 1)
      assert.equal(scene.serial, i + 3)
      assert.equal(scene.total, story.frames.length)
      assert.equal(scene.mode, 'all')
      assert.equal(scene.prompt, key)
      for (const field of ['motion', 'caption', 'art', 'wear']) assert.equal(scene[field], frame[field])
      scene = finishScene(scene, 200 + (i + 1) * 2550)
      n++
    }
    assert.equal(scene.mode, 'idle')
    assert.equal(scene.step, story.frames.length)
    assert.equal(finishScene(scene, 60000), scene)
  }
  assert.equal(n, 44)
})

test('Stop, replay, switch and restart are local to the theater', () => {
  const chain = createSequence()
  chain.commit(chain.next('delegate', 0), 0)
  const first = startPreview(initial, 'delegate', 'all', 0)
  const second = finishScene(first, 2550)
  const stopped = endPreview(second)
  assert.equal(stopped.mode, 'idle')
  assert.equal(finishScene(stopped, 5100), stopped)
  const replay = startPreview(stopped, 'delegate', 'replay', 5200)
  assert.equal(replay.step, 2)
  assert.equal(replay.mode, 'single')
  assert.equal(replay.serial, stopped.serial + 1)
  assert.equal(finishScene(replay, 7800).mode, 'idle')
  const next = startPreview(second, 'wait', 'next', 8000)
  assert.equal(next.step, 1)
  assert.equal(next.mode, 'single')
  assert.equal(next.wear, 'hardhat')
  assert.equal(startPreview(second, 'delegate', 'all', 8050).step, 1)
  assert.equal(chain.next('delegate', 8100).step, 2)
})

test('Manual scene selection still cycles within 90 seconds, including the initially selected title', () => {
  const first = startPreview(initial, 'sure', 'next', 20)
  assert.equal(first.step, 1)
  assert.equal(startPreview(first, 'sure', 'next', 90020).step, 1)
  assert.equal(startPreview(first, 'sure', 'next', 90019).step, 2)
  assert.equal(startPreview(first, 'sure', 'next', 0).step, 1)
  const last = { ...first, step: first.total }
  assert.equal(startPreview(last, 'sure', 'next', 50).step, 1)
  assert.equal(startPreview(last, 'sure', 'replay', 60).step, first.total)
})

test('All twelve single jokes stay single and preserve motion, accessories and captions', () => {
  for (const [key, [word, frame]] of Object.entries(programmer)) {
    const scene = startPreview(initial, key, 'all', 10)
    assert.equal(scene.word, word)
    assert.equal(scene.mode, 'single')
    assert.equal(scene.total, undefined)
    assert.equal(scene.motion, frame.motion)
    assert.equal(scene.wear, frame.wear)
    assert.equal(scene.caption, frame.caption)
    assert.equal(finishScene(scene, 2600).mode, 'idle')
  }
})

const h = (tag, attrs, ...children) => ({ tag, attrs, children })
test('Stage stickers need no composer DOM measurement or live text', () => {
  const Sticker = createPromptArt(h)
  for (const key of [...Object.keys(stories), ...Object.keys(programmer)]) {
    const burst = previewScene(key)
    const badge = Sticker({ burst, inline: true })
    assert.equal(badge.attrs.style, undefined)
    assert.equal(badge.attrs['data-art'], burst.art)
    assert.equal(badge.children[1].children[0], burst.caption)
    assert.equal(badge.children[2], null)
  }
})

test('The same saved image is used for every frame, with temporary costumes only', () => {
  for (const layout of ['sheet', 'single']) {
    const skin = Object.freeze({ blob: new Blob(['fixture']), layout })
    const Actor = createActor({
      createElement: h,
      useState: () => [{ url: 'blob:local', blob: skin.blob }],
      useEffect() {},
    })
    const draw = (cue) => Actor({ skin, cue, outfit: 'ears', color: 'blue', mood: 'idle' })
    for (const [key, story] of Object.entries(stories)) {
      for (let step = 1; step <= story.frames.length; step++) {
        const cue = previewScene(key, step)
        const figure = draw(cue)
        const image = figure.children[0]
        assert.equal(image.attrs.style.backgroundImage, 'url(blob:local)')
        assert.equal(image.attrs.style.backgroundPosition,
          layout === 'single' ? 'center' : cue.motion === 'study' ? '50% 0%' : '0% 0%')
        assert.equal(figure.attrs['data-skit'], cue.motion)
        assert.equal(figure.children[1].children[1].attrs.kind, cue.wear || 'ears')
      }
    }
    assert.equal(draw(null).children[1].children[1].attrs.kind, 'ears')
  }
})
