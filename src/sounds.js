// The score is a separate recording. Small physical sounds use filtered
// noise, resonances and envelopes so they follow the speed of a turn.
export function sounds() {
  let ctx,bus,filter,wind,source,music,enabled=true
  try {enabled=localStorage.getItem('pondMuted')!=='true'} catch {}
  const start=()=>{
    if(!enabled || !window.AudioContext) return
    if(ctx) {
      if(ctx.state==='suspended'&&!document.hidden)ctx.resume().catch(()=>{})
      return
    }
    ctx=new AudioContext()
    bus=ctx.createGain(); bus.gain.value=.78;bus.connect(ctx.destination)
    filter=ctx.createBiquadFilter();filter.type='lowpass'
    filter.frequency.value=14000;filter.Q.value=.4;filter.connect(bus)
    wind=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
    const raw=wind.getChannelData(0)
    for(let i=0;i<raw.length;i++)raw[i]=Math.random()*2-1
    fetch(new URL('garden.mp3',import.meta.url)).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(buffer=>{
      source=ctx.createBufferSource()
      source.buffer=buffer;source.loop=true
      music=ctx.createGain();music.gain.value=.54
      source.connect(music);music.connect(filter)
      source.start()
    }).catch(()=>{})
  }
  function toggle() {
    enabled=!enabled
    start()
    if(ctx)bus.gain.setTargetAtTime(enabled?.78:0,ctx.currentTime,.045)
    try {localStorage.setItem('pondMuted',String(!enabled))}catch {}
    return enabled
  }
  function pulse(hz,end,vol,sec,delay=0,attack=.014,noisy=false,resonance=1) {
    if(!ctx||!enabled)return
    const t=ctx.currentTime+delay, gain=ctx.createGain()
    gain.gain.setValueAtTime(0,t)
    gain.gain.linearRampToValueAtTime(vol,t+attack)
    gain.gain.exponentialRampToValueAtTime(.00001,t+sec)
    gain.connect(bus)
    let src,f
    if(noisy) {
      src=ctx.createBufferSource();src.buffer=wind;src.loop=true
      const bp=ctx.createBiquadFilter()
      bp.type='bandpass';bp.Q.value=resonance
      src.connect(bp);bp.connect(gain);f=bp.frequency
    } else {
      src=ctx.createOscillator();src.connect(gain);f=src.frequency
    }
    f.setValueAtTime(hz,t)
    f.exponentialRampToValueAtTime(end,t+sec)
    src.start(t);src.stop(t+sec+.01)
  }
  function chime(base,strength,delay=0){
    for(const [ratio,v,d] of [[1,1,1.68],[2.43,.34,1.23],[4.13,.14,.67],[5.3,.063,.4]]) {
      const hz=base*ratio
      pulse(hz*1.013,hz,v*strength,d,delay,.011)
    }
  }
  function turn(enter) {
    pulse(enter?274:1460,enter?1686:240,.112,1.38,0,.387,true,.84)
    pulse(enter?1460:220,enter?210:1410,.049,1.14,.11,.41,true,4)
    if(ctx){
      filter.frequency.setTargetAtTime(840,ctx.currentTime,.184)
      filter.frequency.setTargetAtTime(enter?4050:14500,ctx.currentTime+.56,.25)
    }
  }
  function land(enter) {
    chime(enter?850:659,.042)
    pulse(220,109,.046,.33,0,.023)
  }
  function step(onWood){
    const freq=(onWood?336:180)*(Math.random()*.22+.89)
    pulse(freq,freq*.48,.038,.128,0,.005)
    pulse(1180,380,onWood?.054:.071,.138,0,.014,true,1.1)
    if(onWood)pulse(747,667,.014,.108,.009)
  }
  function acquire(){
    pulse(430,3680,.107,1.3,0,.16,true,1.32)
    chime(1030,.073);chime(2060,.023,.18)
  }
  function finish(){
    chime(411,.097);chime(823,.059,.19)
    pulse(285,3366,.113,2.4,0,.7,true)
  }
  document.addEventListener('visibilitychange',()=>{
    if(!ctx)return
    if(document.hidden)ctx.suspend().catch(()=>{})
    else if(enabled)ctx.resume().catch(()=>{})
  })
  return {start,toggle,turn,land,step,acquire,finish,enabled:()=>enabled,button:()=>pulse(745,534,.036,.16,0,.008)}
}
