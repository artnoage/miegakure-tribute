// The score is a separate recording. Small physical sounds use filtered
// noise, resonances and envelopes so they follow the speed of a turn.
export function sounds() {
  let ctx,
    bus,
    filter,
    wind,
    source,
    music,
    enabled = true
  try {
    enabled = localStorage.getItem('pondMuted') !== 'true'
  } catch {}
  const start = () => {
    if (!enabled || !window.AudioContext) return
    if (ctx) {
      if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {})
      return
    }
    ctx = new AudioContext()
    bus = ctx.createGain()
    bus.gain.value = 0.78
    bus.connect(ctx.destination)
    filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 14000
    filter.Q.value = 0.4
    filter.connect(bus)
    wind = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const raw = wind.getChannelData(0)
    for (let i = 0; i < raw.length; i++) raw[i] = Math.random() * 2 - 1
    if (__SCORE__)
      fetch(new URL('garden.mp3', import.meta.url))
        .then((r) => r.arrayBuffer())
        .then((b) => ctx.decodeAudioData(b))
        .then((buffer) => {
          source = ctx.createBufferSource()
          source.buffer = buffer
          source.loop = true
          music = ctx.createGain()
          music.gain.value = 0.54
          source.connect(music)
          music.connect(filter)
          source.start()
        })
        .catch(() => {})
  }
  function toggle() {
    enabled = !enabled
    start()
    if (ctx) bus.gain.setTargetAtTime(enabled ? 0.78 : 0, ctx.currentTime, 0.045)
    try {
      localStorage.setItem('pondMuted', String(!enabled))
    } catch {}
    return enabled
  }
  function pulse(hz, end, vol, sec, delay = 0, attack = 0.014, noisy = false, resonance = 1) {
    if (!ctx || !enabled) return
    const t = ctx.currentTime + delay,
      gain = ctx.createGain()
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(vol, t + attack)
    gain.gain.exponentialRampToValueAtTime(0.00001, t + sec)
    gain.connect(bus)
    let src, f
    if (noisy) {
      src = ctx.createBufferSource()
      src.buffer = wind
      src.loop = true
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.Q.value = resonance
      src.connect(bp)
      bp.connect(gain)
      f = bp.frequency
    } else {
      src = ctx.createOscillator()
      src.connect(gain)
      f = src.frequency
    }
    f.setValueAtTime(hz, t)
    f.exponentialRampToValueAtTime(end, t + sec)
    src.start(t)
    src.stop(t + sec + 0.01)
  }
  function chime(base, strength, delay = 0) {
    for (const [ratio, v, d] of [
      [1, 1, 1.68],
      [2.43, 0.34, 1.23],
      [4.13, 0.14, 0.67],
      [5.3, 0.063, 0.4],
    ]) {
      const hz = base * ratio
      pulse(hz * 1.013, hz, v * strength, d, delay, 0.011)
    }
  }
  function turn(enter) {
    pulse(enter ? 274 : 1460, enter ? 1686 : 240, 0.112, 1.38, 0, 0.387, true, 0.84)
    pulse(enter ? 1460 : 220, enter ? 210 : 1410, 0.049, 1.14, 0.11, 0.41, true, 4)
    if (ctx) {
      filter.frequency.setTargetAtTime(840, ctx.currentTime, 0.184)
      filter.frequency.setTargetAtTime(enter ? 4050 : 14500, ctx.currentTime + 0.56, 0.25)
    }
  }
  function land(enter) {
    chime(enter ? 850 : 659, 0.042)
    pulse(220, 109, 0.046, 0.33, 0, 0.023)
  }
  function step(onWood) {
    const freq = (onWood ? 336 : 180) * (Math.random() * 0.22 + 0.89)
    pulse(freq, freq * 0.48, 0.038, 0.128, 0, 0.005)
    pulse(1180, 380, onWood ? 0.054 : 0.071, 0.138, 0, 0.014, true, 1.1)
    if (onWood) pulse(747, 667, 0.014, 0.108, 0.009)
  }
  function acquire() {
    pulse(430, 3680, 0.107, 1.3, 0, 0.16, true, 1.32)
    chime(1030, 0.073)
    chime(2060, 0.023, 0.18)
  }
  function finish() {
    chime(411, 0.097)
    chime(823, 0.059, 0.19)
    pulse(285, 3366, 0.113, 2.4, 0, 0.7, true)
  }
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return
    if (document.hidden) ctx.suspend().catch(() => {})
    else if (enabled) ctx.resume().catch(() => {})
  })
  return {
    start,
    toggle,
    turn,
    land,
    step,
    acquire,
    finish,
    enabled: () => enabled,
    button: () => pulse(745, 534, 0.036, 0.16, 0, 0.008),
  }
}
