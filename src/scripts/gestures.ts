type Point = { x: number; y: number }

function distance(a: Point, b: Point) {
  return Math.hypot(b.x-a.x, b.y-a.y)
}

// A single-template demo of ExtraTouch's equal-distance sampling and comparison.
function sample(path: Point[]) {
  const lengths = [0]
  for (let i = 1; i < path.length; i++) {
    lengths.push(lengths[i-1] + distance(path[i], path[i-1]))
  }
  const total = lengths[lengths.length-1]
  if (total < 30) return []
  let segment = 1
  const points = Array.from({length: 48}, (_, i) => {
    const d = total * i / 47
    while (segment < path.length-1 && lengths[segment] < d) segment++
    const a = path[segment-1], b = path[segment]
    const f = (d-lengths[segment-1]) / (lengths[segment] - lengths[segment-1] || 1)
    return { x: a.x+(b.x-a.x)*f, y: a.y+(b.y-a.y)*f }
  })
  const xs = points.map(p => p.x), ys = points.map(p => p.y)
  const scale = Math.max(Math.max(...xs)-Math.min(...xs), Math.max(...ys)-Math.min(...ys), 1)
  const cx = xs.reduce((a,b) => a+b) / points.length
  const cy = ys.reduce((a,b) => a+b) / points.length
  return points.map(p => ({ x: (p.x-cx)/scale, y: (p.y-cy)/scale }))
}

export function initPad(root: HTMLElement) {
  const pad = root.querySelector<SVGSVGElement>('.pad')!
  const guide = pad.querySelector<SVGPolylineElement>('#guide')!
  const origin = pad.querySelector('#origin')!
  const stroke = pad.querySelector<SVGPolylineElement>('#stroke')!
  const score = root.querySelector('#score')!
  const example = root.querySelector<HTMLButtonElement>('[data-example]')!
  const clear = root.querySelector<HTMLButtonElement>('[data-clear]')!
  const shapes = root.querySelectorAll<HTMLButtonElement>('[data-shape]')
  let drawing: Point[] = []
  let active: number | undefined
  let playback: Animation | undefined

  function reset() {
    playback?.cancel()
    active = undefined
    drawing = []
    clear.disabled = true
    stroke.points.clear()
    score.textContent = 'Draw from the blue dot'
  }

  function updateScore() {
    const attempt = sample(drawing)
    if (!attempt.length) {
      score.textContent = 'Try a longer stroke'
      return
    }
    const target = sample(Array.from(guide.points))
    const avg = target.reduce((sum, p, i) => sum + distance(p, attempt[i]), 0) / target.length
    const match = Math.max(0, 1 - avg / .62)
    score.textContent = Math.round(match*100) + '% similarity · ' + (match >= .76 ? 'Gesture matched' : 'Try following the guide again')
  }

  function record(event: PointerEvent) {
    const screen = pad.getScreenCTM()
    if (!screen) return
    // SVGPointList requires an SVG point, even in browsers with DOMPoint.
    const point = pad.createSVGPoint()
    point.x = event.clientX
    point.y = event.clientY
    const p = point.matrixTransform(screen.inverse())
    drawing.push(p)
    stroke.points.appendItem(p)
  }

  shapes.forEach(button => button.addEventListener('click', () => {
    reset()
    shapes.forEach(option => option.setAttribute('aria-pressed', String(option === button)))
    guide.setAttribute('points', button.dataset.shape!)
    origin.setAttribute('cx', String(guide.points[0].x))
    origin.setAttribute('cy', String(guide.points[0].y))
  }))
  clear.addEventListener('click', reset)
  pad.addEventListener('pointerdown', event => {
    if (active !== undefined || event.button !== 0) return
    reset()
    pad.setPointerCapture(event.pointerId)
    active = event.pointerId
    clear.disabled = false
    score.textContent = 'Drawing…'
    record(event)
  })
  pad.addEventListener('pointermove', event => {
    if (event.pointerId === active) record(event)
  })
  pad.addEventListener('pointerup', event => {
    if (event.pointerId !== active) return
    record(event)
    active = undefined
    updateScore()
  })
  pad.addEventListener('pointercancel', event => {
    if (event.pointerId === active) reset()
  })
  example.addEventListener('click', () => {
    reset()
    clear.disabled = false
    drawing = Array.from(guide.points, ({x,y},i) => ({x:x+i*3,y:y+(i%2 ? 9 : -3)}))
    stroke.setAttribute('points', drawing.map(p => p.x+','+p.y).join(' '))
    const length = stroke.getTotalLength()
    playback = stroke.animate(
      [{ strokeDasharray: String(length), strokeDashoffset: length }, { strokeDasharray: String(length), strokeDashoffset: 0 }],
      { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 850, easing: 'ease-in-out' }
    )
    score.textContent = 'Drawing an example…'
    playback.onfinish = updateScore
  })
}
