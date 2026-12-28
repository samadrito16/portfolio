import { withBase } from '../utils/url'

// A trefoil knot swept by a varying circle. The same seeds give a stable first frame.
function makeCloud() {
  const { cos, sin, PI } = Math
  const rows = 84
  const columns = 1296
  const points = new Float32Array(rows * columns * 5)
  let seed = 45
  function random() {
    seed = Math.imul(1664525, seed) + 1013904223 >>> 0
    return seed / 4294967296
  }
  let offset = 0
  for (let i = 0; i < columns; i++) {
    const u = 2 * PI * i / columns
    const radius = 1 + .48 * cos(3*u)
    const tube = .43 + .10 * sin(6*u + .2)
    for (let j = 0; j < rows; j++) {
      const v = 2 * PI * j / rows
      const r = radius + tube * cos(v)
      const scatter = .002 + random() ** 8 * .68
      const drift = () => scatter * (random() + random() - 1)
      points[offset++] = r * cos(2*u) + drift()
      points[offset++] = r * sin(2*u) + drift()
      points[offset++] = .69 * sin(3*u) + tube * sin(v) + drift()
      points[offset++] = (.48 + .5 * random()) * (1 - scatter)
      points[offset++] = sin(v*2 + u*6)
    }
  }
  return points
}

export function initSculpture(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!
  const button = root.querySelector('button')!
  const context = canvas.getContext('2d')
  if (!context) {
    const still = new Image()
    still.src = withBase('/images/knot.webp')
    still.className = 'still'
    still.alt = ''
    canvas.replaceWith(still)
    return
  }
  const { width, height } = canvas
  const frame = context.createImageData(width, height)
  const pixels = frame.data
  const cloud = makeCloud()
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  let paused = reduced.matches
  let visible = false
  let handle = 0, time = 0, last = 0
  let x = 0, y = 0, targetX = 0, targetY = 0

  function draw() {
    const { cos, sin } = Math
    const a = .32 + .18*sin(time*.41) + y
    const b = -.12 + .25*sin(time*.32) + x
    const c = -.45 + .27*sin(time*.23)
    const ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b), cc = cos(c), sc = sin(c)
    const breathe = .048*sin(time*.85)
    pixels.fill(0)
    // Bilinear splats keep subpixel motion smooth, even on low-DPI screens.
    for (let i = 0; i < cloud.length; i += 5) {
      const dx = cloud[i], dy = cloud[i+1], dz = cloud[i+2] + cloud[i+4]*breathe
      const u = dx*cb - dz*sb, w = dx*sb + dz*cb
      const v = dy*ca - w*sa, depth = dy*sa + w*ca
      const px = width/2 - 34 + (u*cc - v*sc)*273
      const py = height/2 - 6 + (u*sc + v*cc)*223
      if (px < 0 || py < 0 || px >= width-1 || py >= height-1) continue
      const ix = px | 0, iy = py | 0, fx = px-ix, fy = py-iy
      const opacity = cloud[i+3] * (585 + 155*depth)
      const index = (iy*width+ix)*4+3, next = index+width*4
      pixels[index] += opacity*(1-fx)*(1-fy)
      pixels[index+4] += opacity*fx*(1-fy)
      pixels[next] += opacity*(1-fx)*fy
      pixels[next+4] += opacity*fx*fy
    }
    context!.putImageData(frame, 0, 0)
  }

  function tick(now: number) {
    const dt = now - last
    if (dt >= 1000 / 32) {
      time += Math.min(dt, 50) / 1000
      last = now
      x += (targetX - x) * .08
      y += (targetY - y) * .08
      draw()
    }
    handle = requestAnimationFrame(tick)
  }

  function refresh() {
    cancelAnimationFrame(handle)
    if (visible && !paused && !document.hidden) {
      last = performance.now()
      handle = requestAnimationFrame(tick)
    }
    button.classList.toggle('paused', paused)
    button.title = paused ? 'Play animation' : 'Pause animation'
    button.setAttribute('aria-label', button.title)
  }
  canvas.addEventListener('pointermove', event => {
    if (paused || event.pointerType !== 'mouse') return
    targetX = (event.offsetX / canvas.clientWidth - .5) * .55
    targetY = (event.offsetY / canvas.clientHeight - .5) * -.55
  })
  canvas.addEventListener('pointerleave', () => { targetX = targetY = 0 })
  button.hidden = false
  button.addEventListener('click', () => { paused = !paused; refresh() })
  reduced.addEventListener('change', () => { paused = reduced.matches; refresh() })
  document.addEventListener('visibilitychange', refresh)
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .2
    refresh()
  }, {threshold: .2}).observe(root)
  draw()
  refresh()
}
