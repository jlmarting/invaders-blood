// Host del juego: carga el módulo Blood, traduce teclado a un bitmask, avanza la simulación
// a 30 Hz fijos, pinta el framebuffer y hace sonar los eventos que emite Blood.
// Ninguna regla del juego vive aquí.
import { createAudio } from './audio.js'
const W = 800
const H = 600
const STEP_MS = 1000 / 30
const HI_KEY = 'invaders-blood.hi'

const canvas = document.getElementById('game')
const ctx = canvas.getContext('2d', { alpha: false })
const hiNode = document.getElementById('hi')
const fpsNode = document.getElementById('fps')
const errNode = document.getElementById('err')
const muteNode = document.getElementById('mute')

const audio = createAudio(globalThis.localStorage ?? { getItem: () => null, setItem: () => {} })
const held = { left: false, right: false, fire: false, start: false }
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'fire', ArrowUp: 'fire', KeyW: 'fire',
  KeyR: 'start', Enter: 'start',
}

function keys() {
  return (held.left ? 1 : 0) | (held.right ? 2 : 0) | (held.fire ? 4 : 0) | (held.start ? 8 : 0)
}

function bindInput(clearBits) {
  const clear = () => { held.left = held.right = held.fire = held.start = false }
  addEventListener('keydown', (ev) => {
    audio.ensure() // el navegador solo abre el audio tras un gesto del usuario
    if (ev.code === 'KeyM') {
      ev.preventDefault()
      const muted = audio.toggleMute()
      muteNode.textContent = muted ? 'silencio' : 'sonido'
      return
    }
    const slot = KEYMAP[ev.code]
    if (!slot) return
    ev.preventDefault()
    held[slot] = true
  })
  addEventListener('keyup', (ev) => {
    const slot = KEYMAP[ev.code]
    if (!slot) return
    ev.preventDefault()
    held[slot] = false
  })
  addEventListener('blur', clear)
  document.addEventListener('visibilitychange', () => { if (document.hidden) clear() })
  clearBits?.()
}

function fail(message) {
  errNode.hidden = false
  errNode.textContent = message
}

async function boot() {
  if (typeof WebAssembly === 'undefined') return fail('Este navegador no soporta WebAssembly.')

  let instance
  try {
    const source = await WebAssembly.instantiateStreaming(fetch('./game.wasm'), {})
    instance = source.instance
  } catch (error) {
    return fail(`No se pudo cargar game.wasm: ${error.message}. Ejecuta «make wasm» y sirve la carpeta web/.`)
  }

  const e = instance.exports
  if (e.__wasm_call_ctors) e.__wasm_call_ctors()

  const statePtr = e.blood_alloc(e.inv_state_size(), 8) >>> 0
  const frameLen = e.inv_frame_len()
  const framePtr = e.blood_alloc(frameLen, 16) >>> 0
  if (statePtr === 0 || framePtr === 0) return fail('El módulo no pudo reservar memoria.')

  const seed = (Date.now() ^ (Math.random() * 0xFFFFFFFF)) >>> 0
  e.inv_init(statePtr, seed)

  // Punto de inspección para depurar desde la consola; solo con `?debug` en la URL.
  if (new URLSearchParams(location.search).has('debug')) {
    globalThis.__invaders = { exports: e, statePtr, framePtr, frameLen, audio }
  }

  bindInput()
  const image = new ImageData(W, H)
  let hi = Number(localStorage.getItem(HI_KEY) ?? 0) || 0
  hiNode.textContent = String(hi)

  let last = performance.now()
  let acc = 0
  let frames = 0
  let fpsAt = last

  function present() {
    e.inv_render(statePtr, framePtr, frameLen)
    // Las vistas deben refrescarse si el módulo hizo crecer la memoria.
    const pixels = new Uint8Array(e.memory.buffer, framePtr, frameLen)
    image.data.set(pixels)
    ctx.putImageData(image, 0, 0)
  }

  function hud() {
    const packed = e.inv_hud(statePtr) // BigInt de 64 bits
    const score = Number(packed & 0xFFFFFFFFn)
    if (score > hi) {
      hi = score
      hiNode.textContent = String(hi)
      try { localStorage.setItem(HI_KEY, String(hi)) } catch { /* almacenamiento bloqueado */ }
    }
  }

  function loop(now) {
    const dt = Math.min(now - last, 250)
    last = now
    acc += dt
    let steps = 0
    while (acc >= STEP_MS && steps < 4) {
      e.inv_step(statePtr, keys())
      audio.play(e.inv_events(statePtr))
      acc -= STEP_MS
      steps += 1
    }
    if (acc > STEP_MS) acc = 0 // no acumular retraso si la pestaña estuvo parada

    present()
    hud()

    frames += 1
    if (now - fpsAt >= 1000) {
      fpsNode.textContent = String(frames)
      frames = 0
      fpsAt = now
    }
    requestAnimationFrame(loop)
  }

  requestAnimationFrame(loop)
}

boot()
