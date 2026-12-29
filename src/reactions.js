// A 48-unit miniature is shared between the sticker and the idle buddy.
// Keep animated groups inside the placement transform so the motion scales
// with the companion. No image loading, timers, generated IDs or user text.
export function createReactions(h) {
  const navy = '#153963', paper = '#fffdf3', mint = '#64dfc1', sea = '#56b4ff'
  const gold = '#ffca4b', red = '#ff777d', purple = '#ac9dff'
  const g = (key, ...children) => h('g', { className: 'dshr-' + key }, ...children)
  const path = (d, fill = 'none', stroke = navy, strokeWidth = 2.35) =>
    h('path', { d, fill, stroke, strokeWidth })
  const dot = (cx, cy, r, fill, stroke = navy) => h('circle', { cx, cy, r, fill, stroke, strokeWidth: 2 })
  const star = (x, y, scale = 1) => h('g', { transform: 'translate(' + x + ' ' + y + ') scale(' + scale + ')' },
    g('twinkle', path('M0-9 Q1-1 8 0 Q1 1 0 9 Q-1 1-8 0 Q-1-1 0-9Z', gold, '#b36523', 1.7)))
  const lines = () => g('streak', path('M32 9h10M36 15h10M3 38h9', 'none', sea, 3))
  const keyboard = (action) => {
    const fast = action === 'tapKeys' || action === 'smokeKeys'
    return g(action,
      action === 'smokeKeys' ? g('steam',
        path('M17 21C10 20 7 15 12 11Q17 8 13 3M27 20C22 14 34 13 27 6', 'none', '#709bbe', 4),
        star(38, 8, .7)) : action === 'tapKeys' ? star(24, 9, .66) : null,
      path('M3 32L7 21H41L45 32V37Q45 40 42 40H6Q3 40 3 37Z', '#81b9ed'),
      path('M3 34L7 21H41L45 34Z', paper),
      path('M10 25h2m5 0h2m5 0h2m5 0h2M9 30h3m5 0h12'),
      path('M34 30h5', 'none', red, 3),
      g(fast ? 'tapL' : 'gripL', path('M7 14Q18 11 20 20Q20 26 12 24Q4 22 7 14Z', sea)),
      g(fast ? 'tapR' : 'gripR', path('M41 14Q30 11 28 20Q28 26 36 24Q44 22 41 14Z', sea)))
  }
  const brakes = (double, buddy) => g('brakes',
    buddy ? null : g('slide', path('M9 30Q10 12 24 12T39 30Z', gold),
      path('M21 22V11Q24 8 27 11V22', '#ffe391'),
      path('M5 29H43V34H5Z', gold), path('M14 24l2-4','none',paper,3)),
    lines(), g('dust', path('M24 40Q30 31 34 37Q37 28 42 34Q48 41 39 42H25Z', paper, '#4799cd', 1.8)),
    double ? g('bounce', path('M7 40L10 28L14 40Z', red), path('M5 41h12')) : null)
  const map = (turn) => g('unroll',
    g(turn, path('M4 10L17 5L31 11L44 6V38L31 43L17 37L4 42Z', paper),
      path('M17 5L31 11V43L17 37Z', '#b7edd4', navy, 1.5),
      path('M8 28Q14 26 12 21T21 17L28 21', 'none', '#277fa3', 2.8),
      path('M8 34l6-6m0 6-6-6', 'none', red, 3),
      path('M36 14l5 15-5-3-5 3Z', red, navy, 1.8),
      path('M36 27v7')))
  const sheet = () => g('paper',
    path('M8 6H30L40 16V42H8Z', paper), path('M30 6V16H40', gold),
    path('M14 17h9M14 24h19M14 30h15M14 36h10', 'none', '#4989ba', 2.4))
  const light = (searching) => g(searching ? 'sweep' : 'lamp',
    g('beam', path('M26 25L4 8Q-1 19 3 31L26 30Z', '#ffe57cc9', '#ffc64b', 1.3),
      star(8, 20, .55)),
    path('M29 22L44 31Q47 35 42 40L23 30Z', sea),
    path('M26 14L34 23L26 34L16 31Z', gold),
    path('M24 13L28 16L18 33L14 30Z', paper),
    path('M33 27l3 2', 'none', paper, 2.8))
  // Placement is specific to the prop. Avoid covering the center of any skin.
  const art = {
    takeKeys: [5, 45, 1.32, () => keyboard('takeKeys')],
    returnKeys: [5, 45, 1.32, () => keyboard('returnKeys')],
    tapKeys: [5, 45, 1.32, () => keyboard('tapKeys')],
    smokeKeys: [5, 45, 1.32, () => keyboard('smokeKeys')],
    brake: [0, 0, 2, (buddy) => brakes(false, buddy)],
    skid: [0, 0, 2, (buddy) => brakes(true, buddy)],
    park: [48, 40, 1.18, () => g('drop', dot(24, 9, 5, gold),
      path('M24 14V40M13 21H35M6 29Q24 51 42 29', 'none', navy, 4),
      path('M4 35L4 25L14 28ZM34 28L44 25V35Z', mint), star(39, 12, .62))],
    tug: [47, 37, 1.23, () => g('reel',
      g('string', path('M3 23Q11 2 14 21T24 21H29', 'none', '#174e8a', 3)),
      g('spool', dot(34, 22, 11, red), dot(34, 22, 5, paper), path('M34 22l5-6'),
        dot(39, 16, 2, gold)), path('M24 29l-7 11', 'none', navy, 4))],
    rewind: [5, 53, .97, () => g('rewind',
      path('M23 10L3 24L23 38Z', mint), path('M44 10L24 24L44 38Z', gold))],
    pin: [52, 40, 1.08, () => g('pin', sheet(), g('pinDown',
      path('M30 17L21 27', 'none', navy, 3), dot(33, 13, 8, red), dot(31, 10, 2, paper, 'none')))],
    compass: [50, 46, 1.02, () => g('dial', dot(24, 24, 20, gold), dot(24, 24, 16, paper),
      g('needle', path('M24 10L30 24H18Z', red), path('M18 24H30L24 38Z', sea)))],
    doubt: [54, 1, 1, () => g('sway', path('M7 20Q7 4 24 4Q42 4 42 21Q42 37 23 37L11 44L14 35Q7 31 7 20Z', paper),
      path('M19 16C18 8 34 9 30 17Q29 19 25 20V23', 'none', navy, 3.8), dot(25, 29, 2, navy))],
    map: [12, 53, 1.09, () => map('south')],
    turnMap: [12, 53, 1.09, () => map('north')],
    lost: [12, 53, 1.09, () => map('lost')],
    squeeze: [51, 42, 1.12, () => g('compress',
      g('formula', path('M3 20Q3 6 23 6Q45 6 45 20T28 35L14 42L16 34Q3 32 3 20Z', paper),
        path('M9 16l7 9m0-9-7 9m11-7h6m-6 5h6m4 1 4 4 5-15', 'none', navy, 2.6)),
      g('fullStop', dot(24, 24, 7, gold)))],
    fold: [12, 50, 1.1, () => g('fold', sheet(), g('foldUp', path('M8 24H40V42H8Z', '#a5e6fa'),
      path('M15 30h18M15 36h12', 'none', '#397aa0', 2)))],
    origami: [49, 43, 1.18, () => g('paperFish', path('M3 24L22 9L34 20L45 12V36L34 28L22 39Z', mint),
      path('M22 9L17 24L34 20L22 39Z', paper), dot(12, 23, 1.4, navy))],
    period: [58, 5, .94, () => g('bounce', dot(24, 24, 14, paper), dot(24, 24, 7, mint))],
    dots: [53, 0, 1.05, () => g('silence', path('M3 24Q3 10 23 10T45 24Q45 36 24 36L14 42L15 35Q3 33 3 24Z', paper),
      g('pop1', dot(13, 23, 2.1, navy)), g('pop2', dot(24, 23, 2.1, navy)), g('pop3', dot(35, 23, 2.1, navy)))],
    torch: [-4, 45, 1.24, () => light(false)],
    trace: [-4, 45, 1.24, () => light(true)],
    lightStar: [43, 36, 1.29, () => g('lantern', path('M15 17V12Q24-6 33 12V17', 'none', navy, 3),
      path('M13 15H35L38 39H10Z', '#fff4b1'), path('M9 15Q24 2 39 15ZM8 39H40V43H8Z', red),
      star(24, 27, 1.06))],
  }
  function draw(key, buddy) {
    if (!Object.hasOwn(art, key)) return null
    const [x, y, scale, content] = art[key]
    return h('g', {
      className: 'dshr',
      'data-reaction': key,
      transform: buddy ? 'translate(' + x + ' ' + y + ') scale(' + scale + ')' : undefined,
      stroke: navy, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round',
    }, content(buddy))
  }
  return draw
}
