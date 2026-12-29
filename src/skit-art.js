// Original miniature props for the 48 x 48 prompt sticker.
export function skitArt({ h, path, box, disk, label, move, ink, white, blue, mint, gold, coral }) {
  const eyes = (x, y) => path('M' + x + ' ' + y + 'v2m10 -2v2', 'none', ink, 3.5)
  const file = (n, fill) =>
    move(
      'rock',
      n >= 4 ? box(4, 12, 30, 32, blue) : null,
      n >= 5 ? box(8, 8, 30, 32, mint) : null,
      path('M13 4H34L43 13V37H13Z', fill),
      path('M34 4v10h9M19 18h11'),
      label(27, 32, 'v' + n, 13),
    )
  const hull = (fill, fast) =>
    move(
      'sail',
      path('M4 29H24L45 21L37 36H12Z', fill),
      path(fast ? 'M16 28L15 16H24L34 25Z' : 'M12 28V14H30L35 24L24 28Z', white),
      path('M5 41q6 -5 12 0t12 0t12 0', 'none', blue, 3),
      fast ? path('M3 14h7M1 21h10') : box(4, 20, 6, 11, gold),
    )
  const ghost = (tentacles, fill) =>
    move(
      'float',
      path('M7 33V20a17 17 0 0 1 34 0V33Q36 39 30 33Q24 40 18 33Q12 39 7 33Z', fill),
      eyes(19, 19),
      tentacles ? path('M11 36q-4 3 0 7m9-7q4 4 0 8m8-8q-4 4 0 8m9-8q4 3 0 7') : disk(24, 27, 2, coral),
    )
  return {
    check: () => move('press', disk(24, 24, 19, mint), path('M13 23l7 8 15-16', 'none', white, 5)),
    sweat: () =>
      move(
        'rock',
        disk(22, 26, 18, gold),
        eyes(15, 23),
        path('M14 35q8-6 14 0'),
        path('M38 3Q24 22 38 22Q51 22 38 3Z', blue),
      ),
    helmet: () =>
      move(
        'press',
        path('M6 31Q6 10 24 10Q42 10 42 31Z', gold),
        box(20, 7, 8, 18, gold),
        box(3, 29, 42, 7, gold),
        path('M12 23l3-5', 'none', white, 3),
      ),
    box: () =>
      move(
        'press',
        box(7, 15, 34, 28, '#e6a766', 1),
        path('M7 15L3 25H19L24 15L29 25H45L41 15Z', gold),
        eyes(19, 33),
      ),
    picture: () =>
      move(
        'flip',
        box(4, 5, 40, 37, white),
        box(9, 10, 30, 24, blue),
        disk(29, 17, 4, gold),
        path('M9 34L18 20L26 29L33 24L39 34Z', mint),
      ),
    file: () => file(3, white),
    stack: () => file(4, gold),
    pile: () => file(5, coral),
    letter: () =>
      move(
        'float',
        box(4, 11, 40, 28, white),
        path('M5 12L24 27L43 12M6 38L18 24M42 38L30 24'),
        disk(24, 27, 5, coral),
      ),
    motor: () => hull(mint, false),
    speed: () => hull(coral, true),
    sub: () =>
      move(
        'sail',
        path('M21 18V7H32V12H26V18Z', mint),
        path('M12 26L3 20V35L12 30Z', gold),
        box(10, 16, 35, 22, gold, 11),
        disk(20, 27, 4, blue),
        disk(34, 27, 4, blue),
      ),
    rocket: () =>
      move(
        'float',
        path('M14 28Q6 38 6 43Q19 42 22 34Z', gold),
        path('M11 24V14L23 16L31 23L35 37H24Z', coral),
        path('M10 24Q23 3 44 4Q44 23 24 36Z', white),
        disk(30, 17, 5, blue),
      ),
    reef: () =>
      move(
        'sail',
        path('M4 11q5-5 10 0t10 0t10 0t10 0M5 19q5-5 10 0t10 0t10 0t10 0', 'none', blue, 3.5),
        path('M24 22V43M15 34l9 9 9-9', 'none', ink, 4),
      ),
    jelly: () => ghost(true, '#ccafff'),
    ghost: () => ghost(false, white),
    squid: () =>
      move(
        'float',
        path('M7 24L24 3L41 24L34 26V32H14V26Z', coral),
        eyes(19, 20),
        path('M14 32q0 11-8 8m16-8q0 12-6 11m12-11q0 12 6 11m0-11q0 11 8 8'),
      ),
    sign: () =>
      move(
        'rock',
        path('M24 23V44M13 44H35', 'none', ink, 4),
        path('M5 6H33L44 18L33 30H5Z', gold),
        label(21, 22, '深海', 12),
      ),
    pan: () =>
      move(
        'press',
        path('M12 31L3 42L7 45L18 33Z', gold),
        disk(27, 20, 16, '#6781a0'),
        disk(27, 20, 10, white),
        disk(29, 19, 5, gold),
      ),
    tool: () =>
      move(
        'scribble',
        path('M30 5Q15 6 17 23L5 35Q1 45 12 43L25 30Q43 32 43 16L34 22L26 14Z', blue),
        disk(10, 38, 2, white),
      ),
    hands: () =>
      move(
        'float',
        path(
          'M6 34V15Q10 11 12 15V8Q18 4 18 11V7Q24 2 24 10V9Q30 4 30 13V24L36 18Q45 14 42 23L30 41Q15 48 6 34Z',
          gold,
        ),
        path('M12 15V24M18 10V23M24 10V23'),
      ),
    case: () =>
      move(
        'rock',
        box(16, 6, 16, 16, gold),
        box(4, 14, 40, 27, '#df965d'),
        path('M4 26H44M12 14V40M36 14V40'),
        box(20, 22, 8, 8, gold, 2),
      ),
    roll: () =>
      move(
        'flip',
        path('M7 15A19 19 0 1 1 5 31M6 4L7 16L19 15', 'none', ink, 4),
        disk(24, 24, 11, mint),
        eyes(19, 22),
      ),
    tank: () =>
      move(
        'press',
        box(8, 5, 32, 38, blue, 8),
        path('M9 21q7-5 15 0t15 0V36Q39 42 32 42H16Q9 42 9 36Z', mint),
        label(24, 35, '!', 19),
      ),
    keyboard: () =>
      move(
        'scribble',
        box(3, 15, 42, 24, white),
        path('M9 21h2m6 0h2m6 0h2m6 0h2M9 27h2m6 0h2m6 0h2m6 0h2M17 33h14'),
        path('M14 13L32 3L40 11L22 21Z', gold),
      ),
    fish: () =>
      move(
        'sail',
        path('M34 20L45 12V36L34 28Q15 42 3 24Q15 6 34 20Z', mint),
        disk(14, 22, 2, ink),
        path('M22 16q7 8 0 16'),
      ),
    dog: () =>
      move(
        'rock',
        disk(24, 25, 17, '#ffe2ae'),
        path('M10 9Q-2 9 4 29Q9 30 16 11ZM38 9Q50 9 44 29Q39 30 32 11Z', '#bc7852'),
        eyes(19, 22),
        disk(24, 30, 3, ink),
      ),
    drink: () =>
      move(
        'rock',
        path('M8 16H40L35 43H13Z', mint),
        path('M24 29L32 4H42'),
        disk(11, 14, 8, gold),
        path('M11 6V22M3 14H19', 'none', white, 1.8),
      ),
  }
}
