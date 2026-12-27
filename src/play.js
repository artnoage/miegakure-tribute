import {HALF_PI, walk, section, route, start, gate, links, inside, takesLight, reachesGate, mix, clamp, smooth, damp} from './world.js'

export function padAt(p){
  return links.find(l=>Math.abs(p.x-l.x)<l.dx-.135 && Math.abs(p.z-l.z)<l.dz-.135 &&
    (Math.abs(p.w)<1.316 || Math.abs(p.w-l.side*4)<1.31))
}

export class Play {
  constructor(audio) {
    this.audio=audio
    this.reset()
  }
  reset(){
    this.p={...start}
    this.path=[]
    this.history=[]
    this.axis=0
    this.amount=0
    this.turn=null
    this.held=false
    this.taken=0
    this.won=0
    this.doorway=null
    this.moving=false
    this.turns=0
    this.distance=0
    this.travel=0
    this.face=.041
    this.y=.094
    this.point=null
    this.cut=section(this.p,0)
    this.revision=0
  }
  rotate(hold=false,final=false){
    if(this.turn || (this.won&&!final))return
    this.path=[];this.point=null
    if(!final)this.history.push({p:{...this.p},axis:this.axis,taken:this.taken,face:this.face})
    this.held=hold
    this.turn={start:this.axis,end:1-this.axis,t:0,finish:final}
    this.audio.turn(!this.axis)
  }
  undo() {
    if(this.turn||this.won)return
    const saved=this.history.pop()
    if(!saved)return
    Object.assign(this,{...saved,path:[],point:null,amount:saved.axis,
      turns:this.turns-1,cut:section(saved.p,HALF_PI*saved.axis),y:saved.p.y+.08})
    this.revision++
    this.audio.button()
  }
  go(x,u) {
    if(this.turn || this.won)return false
    this.path=route(this.p,this.axis,x,u)
    this.point=this.path.at(-1)
    return !!this.point
  }
  update(dt,dx,du,quick) {
    const p=this.p
    if(this.taken)this.taken+=dt
    if(this.won)this.won+=dt
    this.moving=false
    if(this.turn) {
      const t=this.turn
      const seconds=quick?.22:t.finish?1.31:1.04
      t.t=Math.min(this.held?.5:1,t.t+dt/seconds)
      const before=this.amount
      this.amount=mix(t.start,t.end,smooth(t.t))
      if(t.t>=1) {
        this.axis=t.end
        this.amount=this.axis
        this.turn=null
        if(!t.finish){
          this.turns++
          this.audio.land(this.axis)
        }
      }
      if(this.amount!==before)this.cut=section(p,this.amount*HALF_PI)
    }else if(!this.won){
      const U=this.axis?'w':'z'
      if(dx||du){
        this.path=[];this.point=null
        const norm=Math.hypot(dx,du)
        dx/=norm;du/=norm
      }
      let remaining=dt*3.06,covered=0
      while(remaining>1e-6 && (dx||du||this.path.length)){
        let a=dx,b=du,d=remaining
        const next=this.path[0]
        if(next){
          a=next.x-p.x;b=next.u-p[U]
          const length=Math.hypot(a,b)
          if(length<.0001){this.path.shift();continue}
          a/=length;b/=length
          d=Math.min(length,remaining)
        }
        const advance=walk(p,this.axis,a*d,b*d)
        if(advance>0) {
          this.face=Math.atan2(a,b)
          this.moving=true
          this.distance+=advance
          this.travel+=advance
          covered+=advance
        }
        if(next) {
          if(advance<.00001){this.path=[];this.point=null;break}
          if(Math.hypot(next.x-p.x,next.u-p[U])<.0001)this.path.shift()
        }
        remaining-=d
      }
      if(!this.path.length)this.point=null
      if(covered && this.distance>.91) {
        this.audio.step(Math.abs(p.w)>1.37&&Math.abs(p.w)<2.73||p.y>0&&p.y<gate.y)
        this.distance%=.91
      }
      if(!this.taken && takesLight(p)){
        this.taken=.001
        this.audio.acquire()
      }
      if(this.taken && reachesGate(p)){
        this.won=.001
        this.doorway={...p}
        this.path=[];this.point=null
        this.face=-.15
        if(this.axis)this.rotate(false,true)
        this.audio.finish()
      }
    }
    if(this.won && this.doorway){
      const f=smooth(clamp(this.won/.78))
      p.x=mix(this.doorway.x,gate.x,f)
      if(!this.axis)p.z=mix(this.doorway.z,gate.z+1.54,smooth(clamp((this.won-1.25)/1.07)))
      p.w=mix(this.doorway.w,0,f)
      if(this.turn || this.won<.9)this.cut=section(p,this.amount*HALF_PI)
      this.moving=this.won>=1.25 && this.won<2.32
    }
    const pad=padAt(p)
    this.y=damp(this.y,p.y+(pad?.094:.038),dt,25)
  }
  hint(detail=false){
    const {p,axis,taken}=this,w=Math.abs(p.w)
    if(this.turn)return 'Your feet stay still. The ground you see is changing.'
    if(w>1.37 && w<2.73){
      if(!axis)return 'You sliced through a bridge. Turn again to see where it leads.'
      return 'Walk to the far end of this bridge before you turn.'
    }
    if(!axis) {
      if(p.w< -2.72)return detail?'Stand on the jade disc at the other end of the stone path and turn.':'The bamboo grove runs behind the cage in the fourth direction. Find the second disc.'
      if(p.w>2.72)return detail?'Climb the red steps. Turn on the disc between the stone lamps.':'Cross the red steps to the high bank. The moon gate stands at that height.'
      if(inside(p)){
        if(!taken && w>.61)return 'The sun is in the middle of the cage along both depths. Turn and walk closer to the center.'
        if(!taken)return 'Step into the light between the two discs.'
        return detail?'Use the disc nearer the red steps in the fourth dimension.':'The cage has another opening. Try the other jade disc.'
      }
      if(p.x>2.9)return taken?'Walk through the glowing moon gate.':'The gate needs the sun. Follow the discs back to the cage.'
      return detail?'Stand on the jade disc beside the maple tree and turn. Cross the wooden bridge.':'Turning trades depth for a fourth direction. The jade discs mark useful places to try it.'
    }
    if(this.won && this.doorway){
      const f=smooth(clamp(this.won/.78))
      p.x=mix(this.doorway.x,gate.x,f)
      if(!this.axis)p.z=mix(this.doorway.z,gate.z+1.54,smooth(clamp((this.won-1.25)/1.07)))
      p.w=mix(this.doorway.w,0,f)
      if(this.turn || this.won<.9)this.cut=section(p,this.amount*HALF_PI)
      this.moving=this.won>=1.25 && this.won<2.32
    }
    const pad=padAt(p)
    if(inside(p)){
      if(!taken)return 'Turn inside the cage to see the sun between the two discs.'
      if(p.z<.24)return 'Turn inside the cage, walk to its other disc, and turn once more.'
      return 'Walk out toward the red steps. You can take the light through this opening.'
    }
    if(p.w< -2.72){
      if(Math.abs(p.z+.75)<.52)return 'Cross from the blue bank into the center of the cage, then turn.'
      return 'Turn on the blue bank to see a path through the bamboo.'
    }
    if(p.w>2.72){
      if(Math.abs(p.z-gate.z)<.67 && p.x>3.1)return 'Walk back across the last bridge to the green island.'
      return 'Turn on the golden bank to find a way up to the gate.'
    }
    if(p.x>3)return 'Step into the middle of the high green bank and turn.'
    if(Math.abs(p.z-1.55)<.69)return 'Follow the short wooden bridge to the blue bank, then turn again.'
    if(pad)return 'Look for a bridge to another bank.'
    return 'Turn back. Walk to the jade disc by the maple tree and turn there.'
  }
}
