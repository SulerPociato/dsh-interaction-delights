const database = 'dsh-interaction-delights:buddy:v1'
const maxBytes = 8 * 1024 * 1024
const formats = ['image/png', 'image/webp', 'image/jpeg']

// No filenames, filesystem paths or remote URLs. Decode only raster images.
export function rasterType(bytes) {
  const match = (i, values) => values.every((b, j) => bytes[i + j] === b)
  if (match(0, [137, 80, 78, 71, 13, 10, 26, 10])) return 'image/png'
  if (match(0, [255, 216, 255])) return 'image/jpeg'
  if (match(0, [82, 73, 70, 70]) && match(8, [87, 69, 66, 80])) return 'image/webp'
  return null
}
export function checkLayout(layout, width, height) {
  if (!(width > 0 && height > 0) || width > 4096 || height > 4096) throw Error('dimensions')
  if (layout === 'single') return
  if (layout !== 'sheet' || width % 3 || height % 2 || width / 3 !== height / 2) throw Error('layout')
}
export async function prepareSkin(file, layout) {
  if (!file.size || file.size > maxBytes) throw Error('size')
  const type = rasterType(new Uint8Array(await file.slice(0, 12).arrayBuffer()))
  if (!type) throw Error('format')
  const blob = file.slice(0, file.size, type)
  const decoded = await createImageBitmap(blob)
  try {
    checkLayout(layout, decoded.width, decoded.height)
    return { layout, blob }
  } finally {
    decoded.close()
  }
}

function transact(value) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(database, 1)
    req.onupgradeneeded = () => req.result.createObjectStore('skins')
    req.onerror = () => reject(req.error)
    req.onsuccess = () => {
      const db = req.result
      const read = value === undefined
      try {
        const tx = db.transaction('skins', read ? 'readonly' : 'readwrite')
        const store = tx.objectStore('skins')
        const result = read
          ? store.get('active')
          : value === null
            ? store.delete('active')
            : store.put(value, 'active')
        tx.oncomplete = () => resolve(read ? result.result : value)
        tx.onabort = () => reject(tx.error)
      } catch (e) {
        reject(e)
      } finally {
        db.close()
      }
    }
  })
}

export function createUseSkins(React) {
  const { useEffect, useRef, useState } = React
  return function useSkins() {
    // Undefined until the first read finishes. Null explicitly selects the built-in whale.
    const [active, setActive] = useState()
    const view = useSkinView(React, active)
    const revision = useRef(0)
    const channel = useRef(null)
    useEffect(() => {
      const refresh = async () => {
        const ticket = ++revision.current
        try {
          const saved = await transact()
          if (ticket !== revision.current) return
          const valid =
            saved?.blob instanceof Blob &&
            saved.blob.size <= maxBytes &&
            formats.includes(saved.blob.type) &&
            ['single', 'sheet'].includes(saved.layout)
          setActive(valid ? saved : null)
        } catch {
          // Allow the whale on startup, but keep a working image if a refresh fails.
          if (ticket === revision.current) setActive((current) => current ?? null)
        }
      }
      refresh()
      try {
        channel.current = new BroadcastChannel(database)
        channel.current.onmessage = refresh
      } catch {}
      return () => {
        revision.current++
        channel.current?.close()
        channel.current = null
      }
    }, [])
    async function save(next) {
      const ticket = ++revision.current
      await transact(next)
      if (ticket === revision.current) setActive(next)
      channel.current?.postMessage('changed')
    }
    return { active, view, save }
  }
}

// The settings button owns one URL across dock, panel and theater mounts.
// Unsaved previews have a separate lifetime scoped to the partner panel.
const pending = { pending: true }
export function useSkinView({ useState, useLayoutEffect }, skin) {
  const [view, setView] = useState(null)
  useLayoutEffect(() => {
    if (!skin) {
      setView(null)
      return
    }
    const url = URL.createObjectURL(skin.blob)
    setView({ url, layout: skin.layout })
    return () => URL.revokeObjectURL(url)
  }, [skin])
  return skin === null ? null : view || pending
}

const errors = {
  size: ['请选择 8 MB 以内的非空图片。', 'Choose a nonempty file up to 8 MB.'],
  format: ['请选择 PNG、WebP 或 JPG 图片。', 'Choose a PNG, WebP or JPEG file.'],
  dimensions: ['图片的宽和高均不能超过 4096 像素。', 'Width and height must be at most 4096 px.'],
  layout: [
    '六格图需要 3 列 × 2 行正方形，例如 1536 × 1024。',
    'Use 3 columns × 2 rows of squares, e.g. 1536 × 1024.',
  ],
  decode: ['无法读取图片，请检查文件。', 'Unable to decode the image.'],
  save: [
    '本机存储不可用或空间不足，原形象已保留。',
    'Storage unavailable or full. Your previous look is unchanged.',
  ],
}
export function createSkinPicker({ createElement: h, useState, useRef }) {
  return function SkinPicker({ zh, skins, draft, setDraft }) {
    const file = useRef(null)
    const [layout, setLayout] = useState(skins.active?.layout || 'single')
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState(null)
    const [message, setMessage] = useState('')
    const label = (a, b) => (zh ? a : b)
    function action(text, onClick, primary = false) {
      return h(
        'button',
        { type: 'button', disabled: busy, onClick, className: primary ? 'dshg-save' : 'dshg-reset' },
        text,
      )
    }
    async function choose(e) {
      const selected = e.target.files?.[0]
      e.target.value = ''
      if (!selected) return
      setBusy(true)
      setError(null)
      setMessage('')
      try {
        setDraft(await prepareSkin(selected, layout))
      } catch (e) {
        setError(errors[e.message] || errors.decode)
      } finally {
        setBusy(false)
      }
    }
    async function apply(next) {
      setBusy(true)
      setError(null)
      setMessage('')
      try {
        await skins.save(next)
        setDraft(null)
        setMessage(
          next
            ? label('已在本机应用', 'Saved locally')
            : label('已恢复小鲸鱼，自定义图已移除', 'Restored the whale and removed the local image'),
        )
      } catch {
        setError(errors.save)
      } finally {
        setBusy(false)
      }
    }
    return h(
      'section',
      { className: 'dshw-custom', 'aria-label': label('伙伴形象', 'Buddy image') },
      h(
        'div',
        { className: 'dshw-skin-line' },
        h('strong', null, label('伙伴形象', 'Buddy image')),
        h(
          'span',
          { className: 'dshw-kind' },
          draft
            ? label('预览中', 'Preview')
            : skins.active
              ? label('本地自定义', 'Custom')
              : label('小星鲸', 'Star whale'),
        ),
        !draft && skins.active ? action(label('恢复小鲸鱼', 'Restore whale'), () => apply(null)) : null,
      ),
      h(
        'div',
        { className: 'dshw-skin-line' },
        draft
          ? h('span', { className: 'dshg-row-hint' }, label('展开「动作预览」试切动作', 'Open Preview poses to try each pose'))
          : h(
              'div',
              { className: 'dshg-segment dshw-layout' },
              ['single', 'sheet'].map((type, i) =>
                h(
                  'button',
                  {
                    type: 'button',
                    key: type,
                    disabled: busy,
                    'aria-pressed': layout === type,
                    className: 'dshg-seg-btn',
                    onClick: () => {
                      setLayout(type)
                      setMessage('')
                      setError(null)
                    },
                  },
                  zh ? ['单张图', '六格动作图'][i] : ['Single', '6 poses'][i],
                ),
              ),
            ),
        h('input', {
          ref: file,
          hidden: true,
          type: 'file',
          accept: formats.join(','),
          onChange: choose,
          'aria-label': label('选择伙伴图片', 'Choose buddy image'),
        }),
        draft
          ? action(label('取消', 'Cancel'), () => {
              setDraft(null)
              setError(null)
            })
          : null,
        draft
          ? action(label('应用形象', 'Apply'), () => apply(draft), true)
          : action(label('选择图片', 'Choose image'), () => file.current.click()),
      ),
      error ? h('div', { role: 'alert' }, error[zh ? 0 : 1]) : null,
      h(
        'div',
        { className: 'dshg-row-hint', role: 'status' },
        message ||
          (layout === 'sheet'
            ? label(
                '3 列 × 2 行，每格正方形。上排为待机、打字、思考，下排为完成、异常、打盹。',
                '3 × 2 squares. Top row: idle, typing, thinking. Bottom: done, error, sleep.',
              )
            : label(
                '一张图用于所有动作，保留气泡和状态提示。',
                'One image for all poses, with bubbles and status cues.',
              )),
      ),
      h(
        'div',
        { className: 'dshg-row-hint' },
        label('PNG、WebP、JPG，最大 8 MB，仅保存在本机。', 'PNG, WebP or JPG up to 8 MB. Stored on this device.'),
      ),
    )
  }
}
