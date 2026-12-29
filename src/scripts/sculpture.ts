import { withBase } from '../utils/url'

interface Point {
  x: number
  y: number
  z: number
  alpha: number
}

const RING_RADIUS = 1.32
const RING_TILT_X = 0.44
const RING_TILT_Z = -0.24

function tiltRingPoint(angle: number, radialOffset = 0, verticalOffset = 0): [number, number, number] {
  const r = RING_RADIUS + radialOffset
  const rx = r * Math.cos(angle)
  const ry = verticalOffset
  const rz = r * Math.sin(angle)
  const cosX = Math.cos(RING_TILT_X)
  const sinX = Math.sin(RING_TILT_X)
  const y1 = ry * cosX - rz * sinX
  const z1 = ry * sinX + rz * cosX
  const cosZ = Math.cos(RING_TILT_Z)
  const sinZ = Math.sin(RING_TILT_Z)
  return [rx * cosZ - y1 * sinZ, rx * sinZ + y1 * cosZ, z1]
}

// Fibonacci geodesic sphere with an inner core shell and a tilted orbital ring.
function makeSphereCloud(): Point[] {
  const points: Point[] = []
  const goldenAngle = Math.PI * (3 - Math.sqrt(5))

  const addShell = (count: number, radius: number, baseAlpha: number) => {
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2
      const r = Math.sqrt(Math.max(0, 1 - y * y))
      const theta = goldenAngle * i
      points.push({
        x: Math.cos(theta) * r * radius,
        y: y * radius,
        z: Math.sin(theta) * r * radius,
        alpha: baseAlpha,
      })
    }
  }

  addShell(1350, 1.0, 1.0)
  addShell(340, 0.52, 0.58)

  // Cleanly spaced tilted orbital ring (no periodic moiré)
  const ringCount = 260
  for (let i = 0; i < ringCount; i++) {
    const angle = (2 * Math.PI * i) / ringCount
    const [x, y, z] = tiltRingPoint(angle)
    points.push({ x, y, z, alpha: 0.88 })
  }

  return points
}

function getPalette(): { ink: [number, number, number]; accent: [number, number, number] } {
  const root = document.documentElement
  const dark =
    root.dataset.theme === 'dark' ||
    (!root.dataset.theme && window.matchMedia('(prefers-color-scheme: dark)').matches)
  return dark
    ? { ink: [244, 242, 238], accent: [255, 97, 51] }
    : { ink: [20, 20, 20], accent: [250, 83, 34] }
}

export function initSculpture(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!
  const context = canvas.getContext('2d')
  if (!context) {
    const stillImg = new Image()
    stillImg.src = withBase('/images/knot.webp')
    stillImg.className = 'still'
    stillImg.alt = ''
    canvas.replaceWith(stillImg)
    return
  }

  const { width, height } = canvas
  const frame = context.createImageData(width, height)
  const pixels = frame.data
  const cloud = makeSphereCloud()
  const still = () => document.documentElement.dataset.motion === 'reduce'
  let palette = getPalette()
  let visible = false
  let handle = 0
  let time = 0
  let last = 0
  let x = 0
  let y = 0
  let targetX = 0
  let targetY = 0

  function splat(px: number, py: number, rgb: [number, number, number], strength: number) {
    if (px < 1 || py < 1 || px >= width - 2 || py >= height - 2) return
    const ix = px | 0
    const iy = py | 0
    const fx = px - ix
    const fy = py - iy
    const weights = [
      (1 - fx) * (1 - fy),
      fx * (1 - fy),
      (1 - fx) * fy,
      fx * fy,
    ]
    const offsets = [
      (iy * width + ix) * 4,
      (iy * width + ix + 1) * 4,
      ((iy + 1) * width + ix) * 4,
      ((iy + 1) * width + ix + 1) * 4,
    ]
    const [r, g, b] = rgb
    for (let k = 0; k < 4; k++) {
      const idx = offsets[k]
      const a = Math.min(255, strength * weights[k])
      const prevA = pixels[idx + 3]
      const nextA = Math.min(255, prevA + a)
      if (nextA > 0) {
        const mix = a / nextA
        pixels[idx] = Math.round(pixels[idx] * (1 - mix) + r * mix)
        pixels[idx + 1] = Math.round(pixels[idx + 1] * (1 - mix) + g * mix)
        pixels[idx + 2] = Math.round(pixels[idx + 2] * (1 - mix) + b * mix)
        pixels[idx + 3] = nextA
      }
    }
  }

  function draw() {
    const { cos, sin } = Math
    const pitch = 0.28 + 0.08 * sin(time * 0.35) + y
    const yaw = time * 0.22 + x
    const roll = -0.12 + 0.06 * cos(time * 0.28)
    const ca = cos(pitch), sa = sin(pitch)
    const cb = cos(yaw), sb = sin(yaw)
    const cc = cos(roll), sc = sin(roll)
    const scale = Math.min(width, height) * 0.345
    const cx = width / 2 - 12
    const cy = height / 2

    pixels.fill(0)

    const project = (ox: number, oy: number, oz: number): [number, number, number] => {
      const u = ox * cb - oz * sb
      const w = ox * sb + oz * cb
      const v = oy * ca - w * sa
      const depth = oy * sa + w * ca
      const px = cx + (u * cc - v * sc) * scale
      const py = cy + (u * sc + v * cc) * scale
      return [px, py, depth]
    }

    for (let i = 0; i < cloud.length; i++) {
      const pt = cloud[i]
      const [px, py, depth] = project(pt.x, pt.y, pt.z)
      const depthNorm = Math.max(0, Math.min(1, (depth + 1.3) / 2.6))
      const depthFade = 0.24 + 0.76 * depthNorm
      const dotRadius = 1.45 + depthNorm * 1.45
      const rSq = dotRadius * dotRadius
      const bound = Math.ceil(dotRadius)
      const baseStrength = pt.alpha * depthFade * 255
      for (let dy = -bound; dy <= bound; dy++) {
        for (let dx = -bound; dx <= bound; dx++) {
          const dSq = dx * dx + dy * dy
          if (dSq <= rSq) {
            const falloff = 1 - Math.sqrt(dSq) / (dotRadius + 0.35)
            splat(px + dx, py + dy, palette.ink, baseStrength * falloff)
          }
        }
      }
    }

    // Orbiting --accent tracer with a crisp fading wake along the tilted ring
    const tracerAngle = time * 0.78 + 0.95
    const tailSteps = 22
    for (let t = tailSteps; t >= 0; t--) {
      const a = tracerAngle - t * 0.026
      const [tx, ty, tz] = tiltRingPoint(a)
      const [px, py] = project(tx, ty, tz)
      const fade = 1 - t / (tailSteps + 1)
      const radius = t === 0 ? 6.4 : 1.8 + fade * 2.4
      const rSq = radius * radius
      const bound = Math.ceil(radius)
      const strength = t === 0 ? 255 : 235 * fade * fade
      for (let dy = -bound; dy <= bound; dy++) {
        for (let dx = -bound; dx <= bound; dx++) {
          const dSq = dx * dx + dy * dy
          if (dSq <= rSq) {
            const falloff = 1 - Math.sqrt(dSq) / (radius + 0.45)
            splat(px + dx, py + dy, palette.accent, strength * falloff)
          }
        }
      }
    }

    context!.putImageData(frame, 0, 0)
  }

  function tick(now: number) {
    const dt = now - last
    if (dt >= 1000 / 32) {
      time += Math.min(dt, 50) / 1000
      last = now
      x += (targetX - x) * 0.08
      y += (targetY - y) * 0.08
      draw()
    }
    handle = requestAnimationFrame(tick)
  }

  function refresh() {
    cancelAnimationFrame(handle)
    if (visible && !still() && !document.hidden) {
      last = performance.now()
      handle = requestAnimationFrame(tick)
    }
  }

  function syncPalette() {
    palette = getPalette()
    draw()
  }

  canvas.addEventListener('pointermove', event => {
    if (still() || event.pointerType !== 'mouse') return
    targetX = (event.offsetX / canvas.clientWidth - 0.5) * 0.5
    targetY = (event.offsetY / canvas.clientHeight - 0.5) * -0.5
  })
  canvas.addEventListener('pointerleave', () => {
    targetX = 0
    targetY = 0
  })

  new MutationObserver(syncPalette).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  })
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncPalette)
  document.addEventListener('motionchange', refresh)
  document.addEventListener('visibilitychange', refresh)
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.intersectionRatio >= 0.2
      refresh()
    },
    { threshold: 0.2 },
  ).observe(root)

  draw()
  refresh()
}
