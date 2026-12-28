import { onMounted, onUnmounted } from 'vue'

const targets = [
  '.VPHero .main > a',
  '.heading',
  '.tagline',
  '.VPButton',
  '.image-src',
  '.VPHome > p',
  '.VPFeature'
].join(',')

function makePiece(el: HTMLElement) {
  const rect = el.getBoundingClientRect()
  const direction = Math.random() * 2 * Math.PI
  const speed = 18 + Math.random() * 20
  const x = rect.x + rect.width / 2
  const y = window.scrollY + rect.y + rect.height / 2
  return {
    el,
    glow: el.matches('.image-src')
      ? el.parentElement?.querySelector<HTMLElement>('.image-bg')
      : null,
    x,
    y,
    startX: x,
    startY: y,
    w: rect.width / 2,
    h: rect.height / 2,
    vx: Math.cos(direction) * speed,
    vy: Math.sin(direction) * speed,
    angle: 0,
    spin: (Math.random() - 0.5) * 0.12,
    cos: 1,
    sin: 0,
    held: false
  }
}

type Piece = ReturnType<typeof makePiece>

function radius(p: Piece, nx: number, ny: number) {
  return (
    p.w * Math.abs(p.cos * nx + p.sin * ny) +
    p.h * Math.abs(p.cos * ny - p.sin * nx)
  )
}

// The four edge normals of the rotated rectangles are the possible contact axes.
function bounce(a: Piece, b: Piece) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  if (Math.max(Math.abs(dx), Math.abs(dy)) > a.w + a.h + b.w + b.h) return
  let depth = Infinity
  let nx = 0
  let ny = 0
  for (const p of [a, b]) {
    for (const horizontal of [true, false]) {
      const x = horizontal ? p.cos : -p.sin
      const y = horizontal ? p.sin : p.cos
      const distance = dx * x + dy * y
      const overlap = radius(a, x, y) + radius(b, x, y) - Math.abs(distance)
      if (overlap <= 0) return
      if (overlap < depth) {
        depth = overlap
        nx = distance < 0 ? -x : x
        ny = distance < 0 ? -y : y
      }
    }
  }
  const share = a.held || b.held ? 1 : 0.5
  const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
  const impulse = Math.max(0, closing) * (share + 0.32)
  if (!a.held) {
    a.x -= nx * depth * share
    a.y -= ny * depth * share
    a.vx -= nx * impulse
    a.vy -= ny * impulse
  }
  if (!b.held) {
    b.x += nx * depth * share
    b.y += ny * depth * share
    b.vx += nx * impulse
    b.vy += ny * impulse
  }
}

function allowThrows(home: HTMLElement, pieces: Piece[], signal: AbortSignal) {
  let grabbed: Piece | undefined
  let x = 0
  let y = 0
  let time = 0
  let dragged = false
  home.addEventListener('dragstart', (e) => e.preventDefault(), { signal })
  home.addEventListener(
    'pointerdown',
    (e) => {
      if (
        grabbed ||
        e.button !== 0 ||
        !e.isPrimary ||
        !(e.target instanceof Element)
      )
        return
      const el = e.target.closest('.floating')
      grabbed = pieces.find((p) => p.el === el)
      if (!grabbed) return
      grabbed.el.setPointerCapture(e.pointerId)
      grabbed.held = true
      dragged = false
      x = e.clientX
      y = e.pageY
      time = e.timeStamp
    },
    { signal }
  )
  home.addEventListener(
    'pointermove',
    (e) => {
      const p = grabbed
      if (!p || !e.isPrimary) return
      const dx = e.clientX - x
      const dy = e.pageY - y
      if (!dragged) {
        if (Math.hypot(dx, dy) < 5) return
        // Retarget the release away from the link before VitePress sees the click.
        home.setPointerCapture(e.pointerId)
        dragged = true
      }
      // Off-center pulls turn the piece around the point under the finger.
      const rx = x - p.x
      const ry = y - p.y
      const inertia = (p.w * p.w + p.h * p.h) / 3
      const turn = (rx * dy - ry * dx) / (inertia + rx * rx + ry * ry)
      const oldX = p.x
      const oldY = p.y
      p.angle += turn
      p.x = e.clientX - rx * Math.cos(turn) + ry * Math.sin(turn)
      p.y = e.pageY - rx * Math.sin(turn) - ry * Math.cos(turn)
      const dt = Math.max(
        0.012,
        (e.timeStamp - time) / 1000,
        Math.hypot(dx, dy) / 1000
      )
      p.vx = (p.x - oldX) / dt
      p.vy = (p.y - oldY) / dt
      p.spin = Math.max(-3, Math.min(3, turn / dt))
      x = e.clientX
      y = e.pageY
      time = e.timeStamp
    },
    { signal }
  )
  function release(e: PointerEvent) {
    if (!grabbed || !e.isPrimary) return
    grabbed.held = false
    if (dragged && e.timeStamp - time > 100) {
      grabbed.vx = 0
      grabbed.vy = 0
      grabbed.spin = 0
    }
    grabbed = undefined
  }
  home.addEventListener('pointerup', release, { signal })
  home.addEventListener('pointercancel', release, { signal })
}

function float(home: HTMLElement) {
  const events = new AbortController()
  document.documentElement.classList.add('zero-gravity')
  const width = document.documentElement.clientWidth
  const bounds = home.getBoundingClientRect()
  const top =
    window.scrollY +
    bounds.top +
    (document.querySelector('.VPNav')?.clientHeight ?? 0)
  const bottom = window.scrollY + bounds.bottom + 64
  const pieces = Array.from(
    home.querySelectorAll<HTMLElement>(targets),
    makePiece
  ).filter((p) => p.w && p.h)
  for (const p of pieces) p.el.classList.add('floating')
  allowThrows(home, pieces, events.signal)

  let last = performance.now()
  let frame = 0
  function tick(now: number) {
    const dt = Math.min((now - last) / 1000, 0.033)
    last = now
    const damping = Math.exp(-0.72 * dt)
    for (const p of pieces) {
      if (!p.held) {
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.angle += p.spin * dt
        p.vx *= damping
        p.vy *= damping
        p.spin *= damping
      }
      p.cos = Math.cos(p.angle)
      p.sin = Math.sin(p.angle)
    }
    // Repeat contact resolution so a push travels through adjacent cards.
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i]
        for (let j = i + 1; j < pieces.length; j++) bounce(p, pieces[j])
        const w = radius(p, 1, 0)
        const h = radius(p, 0, 1)
        const x = Math.max(w, Math.min(width - w, p.x))
        const y = Math.max(top + h, Math.min(bottom - h, p.y))
        if ((p.x - x) * p.vx > 0) p.vx *= -0.7
        if ((p.y - y) * p.vy > 0) p.vy *= -0.7
        p.x = x
        p.y = y
      }
    }
    for (const p of pieces) {
      const center = p.glow ? 'translate(-50%, -50%)' : ''
      p.el.style.transform = `translate3d(${p.x - p.startX}px,${p.y - p.startY}px,0) ${center} rotate(${p.angle}rad)`
      if (p.glow) p.glow.style.transform = p.el.style.transform
    }
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
  return () => {
    cancelAnimationFrame(frame)
    events.abort()
    document.documentElement.classList.remove('zero-gravity')
    for (const { el, glow } of pieces) {
      el.classList.remove('floating')
      el.style.removeProperty('transform')
      glow?.style.removeProperty('transform')
    }
  }
}

export function useZeroGravity() {
  let timer: number
  let restore: (() => void) | undefined
  function stop() {
    clearTimeout(timer)
    restore?.()
    window.removeEventListener('keydown', keydown)
    window.removeEventListener('resize', restart)
  }
  function keydown(e: KeyboardEvent) {
    if (e.key === 'Escape') stop()
  }
  function restart() {
    clearTimeout(timer)
    restore?.()
    timer = window.setTimeout(() => {
      const home = document.querySelector<HTMLElement>('.VPHome')
      if (home) restore = float(home)
    }, 1000)
  }
  onMounted(() => {
    restart()
    window.addEventListener('keydown', keydown)
    window.addEventListener('resize', restart)
  })
  onUnmounted(stop)
}
