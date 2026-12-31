// Síntesis de los sonidos del juego. Qué suena y cuándo lo decide Blood; aquí solo se hace ruido.
// Sin ficheros de audio: osciladores y ruido blanco con Web Audio.
const MUTE_KEY = 'invaders-blood.muted'
const MASTER = 0.2
const MARCH_NOTES = [220, 196, 175, 155] // la marcha baja de tono: la, sol, fa, mi
const MARCH_SHIFT = 16 // el paso de marcha viaja en los bits 16..23 del bitmask

export function createAudio(storage) {
  let ctx = null
  let master = null
  let noiseBuffer = null
  let played = 0
  let muted = false
  try { muted = storage.getItem(MUTE_KEY) === '1' } catch { /* almacenamiento bloqueado */ }

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {})
      return ctx
    }
    const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext
    if (!Ctor) return null
    try {
      ctx = new Ctor()
      master = ctx.createGain()
      master.gain.value = muted ? 0 : MASTER
      master.connect(ctx.destination)
    } catch {
      ctx = null
    }
    return ctx
  }

  function tone(type, from, to, duration, gain, delay = 0) {
    const start = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(from, start)
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + duration)
    env.gain.setValueAtTime(gain, start)
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    osc.connect(env)
    env.connect(master)
    osc.start(start)
    osc.stop(start + duration + 0.02)
  }

  function noise(duration, gain, center, delay = 0) {
    if (!noiseBuffer) {
      const frames = Math.floor(ctx.sampleRate * 0.5)
      noiseBuffer = ctx.createBuffer(1, frames, ctx.sampleRate)
      const data = noiseBuffer.getChannelData(0)
      for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1
    }
    const start = ctx.currentTime + delay
    const source = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const env = ctx.createGain()
    source.buffer = noiseBuffer
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(center, start)
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, center / 3), start + duration)
    filter.Q.value = 0.9
    env.gain.setValueAtTime(gain, start)
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    source.connect(filter)
    filter.connect(env)
    env.connect(master)
    source.start(start)
    source.stop(start + duration + 0.02)
  }

  function play(packed) {
    if (!ctx || muted || packed === 0) return
    const events = packed & 0xFF
    played += 1
    if (events & 1) tone('square', 900, 420, 0.08, 0.22) // disparo
    if (events & 2) { // marciano alcanzado
      noise(0.16, 0.32, 900)
      tone('square', 320, 120, 0.12, 0.18)
    }
    if (events & 4) { // cañón alcanzado
      noise(0.45, 0.45, 420)
      tone('sawtooth', 220, 60, 0.45, 0.3)
    }
    if (events & 8) { // paso de la marcha
      const step = (packed >>> MARCH_SHIFT) & 0xFF
      const note = MARCH_NOTES[step & 3]
      tone('triangle', note, note, 0.12, 0.28)
    }
    if (events & 64) { // kamikaze lanzado: barrido descendente con aviso
      tone('sawtooth', 700, 180, 0.35, 0.18)
      noise(0.2, 0.18, 1400)
    }
    if (events & 128) { // kamikaze estrellado
      noise(0.55, 0.5, 260)
      tone('sawtooth', 140, 40, 0.5, 0.3)
    }
    if (events & 16) { // oleada limpia
      ;[392, 523, 659].forEach((note, i) => tone('square', note, note, 0.1, 0.22, i * 0.09))
    }
    if (packed & (1 << 24)) { // fanfarria de inicio, 8 bits
      const march = [262, 330, 392, 523, 659, 784, 1047]
      march.forEach((note, i) => {
        tone('square', note, note, 0.1, 0.3, i * 0.085)
        if (i % 2 === 1) noise(0.06, 0.18, 2400, i * 0.085)
      })
      tone('square', 392, 392, 0.28, 0.22, march.length * 0.085)
      noise(0.2, 0.25, 500, march.length * 0.085)
    }
    if (events & 32) { // fin de partida
      tone('sawtooth', 300, 50, 1.0, 0.35)
      noise(0.8, 0.2, 300)
    }
  }

  function toggleMute() {
    muted = !muted
    if (master) master.gain.value = muted ? 0 : MASTER
    try { storage.setItem(MUTE_KEY, muted ? '1' : '0') } catch { /* almacenamiento bloqueado */ }
    return muted
  }

  return {
    ensure,
    play,
    toggleMute,
    get muted() { return muted },
    get playing() { return ctx !== null && ctx.state === 'running' },
    get sounds() { return played },
  }
}
