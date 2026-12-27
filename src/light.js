import * as T from 'three'
import {Model, TAU, random, group, tint} from './geometry.js'
import {gate, links, smooth, clamp, mix} from './world.js'
import {oval} from './slice.js'
import {accents} from './architecture.js'

export function radial(stops){
  const c=document.createElement('canvas')
  c.width=c.height=128
  const g=c.getContext('2d'),f=g.createRadialGradient(64,64,0,64,64,64)
  for(const [x,a] of stops)f.addColorStop(x,'rgba(255,255,255,'+a+')')
  g.fillStyle=f;g.fillRect(0,0,128,128)
  return new T.CanvasTexture(c)
}
let glint,blur
export function glow(parent,color,size,opacity,through=false) {
  glint??=radial([[0,1],[.12,.87],[.31,.41],[.57,.108],[.86,.017],[1,0]])
  const sprite=new T.Sprite(new T.SpriteMaterial({
    map:glint,color,transparent:true,opacity,depthWrite:false,depthTest:!through,blending:T.AdditiveBlending
  }))
  sprite.scale.set(size,size,1)
  sprite.renderOrder=3
  parent.add(sprite)
  return sprite
}
export function shadow(parent,w,d,opacity=.56) {
  blur??=radial([[0,1],[.29,.87],[.66,.35],[1,0]])
  const mesh=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({
    color:0x19141b,map:blur,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.7
  }))
  mesh.rotation.x=-Math.PI/2
  parent.add(mesh)
  return mesh
}
export function ring(parent,r,width,col,opacity=1) {
  const mesh=new T.Mesh(new T.RingGeometry(r-width,r,80),new T.MeshBasicMaterial({
    color:col,transparent:true,opacity,depthWrite:false,side:T.DoubleSide
  }))
  mesh.rotation.x=-Math.PI/2
  parent.add(mesh)
  return mesh
}
const {tile,brass,gold,jade,ink,ivory}=accents
function landing(screen,l,w){
  const g=group(screen.scene,l.x,l.y,0),m=new Model(),trim=new Model()
  m.disc(0,.026,0,.662,.662,.071,tile,16,ink,TAU/32)
  m.disc(0,.065,0,.61,.61,.015,brass,24,gold)
  m.disc(0,.076,0,.564,.564,.017,ink,24,jade)
  m.mesh(g,screen.earth)
  for(let i=0;i<8;i++){
    const a=TAU*i/8,r=i%2?.288:.49
    const p=(a,d)=>[Math.cos(a)*d,.088,Math.sin(a)*d]
    trim.face([p(a-.48,.148),p(a,r),p(a+.48,.148),p(a,.112)],i%2?0xffbe53:0xffe7a2)
    if(i%2)trim.disc(...p(a,.414),.034,.034,.008,gold,5)
  }
  trim.disc(0,.087,0,.078,.078,.008,ivory,12)
  trim.mesh(g,screen.lit,false)
  const circle=ring(g,.674,.022,0xffef9e)
  circle.position.y=.077
  const pulse=ring(g,.685,.018,0xffeb9c)
  const halo=glow(g,0xffbd3d,1.58,.26)
  halo.position.y=.125
  const ao=shadow(g,1.8,1.8,.4);ao.position.y=.012
  return {g,l,w,update(cut,p,time){
    const hit=oval(cut,l.z,w,l.dz-.088,1.325)
    g.visible=!!hit
    if(!hit)return
    const r=hit.r
    g.position.z=hit.u
    g.scale.set(r,1,r)
    const close=Math.hypot(p.x-l.x,p.w-w,p.z-l.z)<.89
    const wave=time*.56%1
    circle.material.opacity=close?.9:.47+.28*Math.sin(time*3)
    pulse.position.y=.084+.22*wave
    pulse.material.opacity=(close?.65:.25)*(1-wave)
    pulse.scale.setScalar(1+.26*wave)
    halo.material.opacity=(close?.29:.14)+.087*Math.sin(time*3)
  }}
}

function sunDisk(screen){
  const g=group(screen.scene)
  const bulb=new T.Mesh(new T.SphereGeometry(.291,35,18),new T.MeshBasicMaterial({color:0xfff9c4}))
  g.add(bulb)
  const sun=new Model()
  for(let j=0;j<20;j++){
    const t=j*TAU/20,r=j%2?.42:.525
    sun.face([[.313*Math.cos(t-.097),.313*Math.sin(t-.097),0],
      [r*Math.cos(t),r*Math.sin(t),0],[.313*Math.cos(t+.097),.313*Math.sin(t+.097),0]],0xffdb55)
  }
  const rays=sun.mesh(g,screen.lit,false)
  const halo1=glow(g,0xffb019,2.52,1.06,true),halo2=glow(g,0xff8525,4.13,.53,true)
  const shine=glow(g,0xffb41b,1.2,.92)
  const light=new T.PointLight(0xff9a22,5.1,3.8,1.5)
  screen.scene.add(light)
  const m=new Model(),rng=random(509)
  for(let i=0;i<28;i++) {
    const t=rng(0,TAU),r=rng(.38,.8)
    m.ball(Math.cos(t)*r,rng(-.54,.6),Math.sin(t)*r,.015,rng(.015,.05),.015,0xffe478,4,3)
  }
  const motes=m.mesh(g,screen.lit,false)
  const target=new T.Vector3(),orb=new T.Vector3(),entry=new T.Vector3()
  let previous=false
  return {g,update(p,cut,time,taken,won,view) {
    const has=taken>0
    const hit=oval(cut,0,0,.633,.633)
    const v=hit?.r||0
    const y=1.28+.059*Math.sin(2.33*time)
    const actor=cut.depth(p.z,p.w)
    if(!has) {
      orb.set(0,y,hit?.u||0)
    }else{
      if(!previous)entry.copy(orb)
      const phase=time*1.72
      const d=.57+.081*Math.cos(phase)
      const x=p.x+d*Math.cos(view.az),z=actor-d*Math.sin(view.az)
      target.set(x,p.y+1.23+.102*Math.cos(time*3),z)
      orb.lerpVectors(entry,target,smooth(clamp(taken/.62)))
      if(won>0){
        target.set(gate.x,gate.y+1.189,gate.z+.11)
        orb.lerp(target,smooth(clamp((won-.28)/1.32)))
      }
    }
    previous=has
    const scale=has?mix(1,.52,smooth(clamp(taken/.58)))+.27*Math.exp(-taken*6)+.44*smooth(clamp(won/1.53)):v
    g.visible=scale>.002
    g.position.copy(orb)
    g.scale.setScalar(scale)
    light.position.copy(orb)
    light.intensity=g.visible?(2.45+.23*Math.sin(time*4))*scale:0
    halo1.material.opacity=(has?.65:.84)+.104*Math.sin(2.67*time)
    halo2.material.opacity=.385+(won>0?.15*smooth(clamp(won/2)):0)
    shine.scale.setScalar(1.07+Math.sin(time*3)*.06)
    motes.rotation.y=.72*time
    rays.rotation.order='YXZ'
    rays.rotation.set(-view.pitch,view.az,.21*time)
  }}
}

function moon(screen) {
  const root=group(screen.scene,gate.x,gate.y+1.047,0)
  const shell=group(root)
  const disk=new T.Mesh(new T.CircleGeometry(.99,72),new T.ShaderMaterial({
    uniforms:{time:screen.env.time,progress:{value:0},lit:{value:0}},
    side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 p;
      uniform float progress,lit,time;
      void main(){
        float r=length(p);
        float a=atan(p.y,p.x);
        float h=sin(9.*r-2.*time+.6*sin(5.*a+3.*r+time))*0.5+.5;
        float m=smoothstep(.72,1.,r);
        vec3 col=mix(vec3(.006,.122,.163),vec3(.09,.56,.58),.37*h+m+.21*p.y);
        float haze=pow(r,12.);
        col+=haze*vec3(.23,.71,.64);
        col+=lit*vec3(.16,.11,.015)*h;
        col=mix(col,vec3(.735,.273,.026)+h*vec3(.29,.386,.155),progress);
        gl_FragColor=vec4(col,.77+.15*m+.079*progress);
        #include <colorspace_fragment>
      }`
  }))
  shell.add(disk)
  const moon=new Model()
  moon.arch(0,0,.038,.82,.014,.015,0xacebdc,0,TAU,60)
  for(let i=0;i<32;i++){
    const a=TAU*i/32
    moon.ball(Math.cos(a)*.72,Math.sin(a)*.72,.035,.012,.012,.016,0xb8ffec,4,3)
  }
  const dots=moon.mesh(shell,screen.lit,false)
  const crescent=new Model()
  for(let i=0;i<22;i++){
    const a=.87,b=TAU+.04
    const row=t=>{
      const v=mix(a,b,t),r=.085*Math.sin(Math.PI*t)
      return [[-r,-.017],[r,-.017],[r,.017],[-r,.017]].map(([dr,dz])=>[(.373+dr)*Math.cos(v),(.373+dr)*Math.sin(v),.072+dz])
    }
    crescent.loft(row(i/22),row((i+1)/22),0xffecb2)
  }
  const icon=crescent.mesh(shell,screen.lit,false)
  const glowMoon=glow(shell,0x6fffe0,1.9,.45)
  glowMoon.position.z=.19
  return {root,update(cut,time,lit,won){
    const hit=oval(cut,gate.z,0,.225,1.195)
    root.visible=!!hit && cut.c>.07
    if(!root.visible)return
    root.position.z=hit.u
    shell.scale.setScalar(smooth(clamp(hit.r*1.72))*smooth(clamp(cut.c*1.52)))
    dots.rotation.z=time*.129
    icon.rotation.z=Math.sin(time*1.08)*.083
    icon.position.y=.061*Math.cos(time*1.48)
    icon.visible=won<.5
    glowMoon.material.opacity=.45+Math.sin(time*2.7)*.09
    disk.material.uniforms.progress.value=smooth(clamp((won-.42)/1.31))
    disk.material.uniforms.lit.value=lit?1:0
  }}
}
export function magic(screen,grove) {
  const sun=sunDisk(screen),portal=moon(screen)
  const foot=shadow(screen.scene,.79,.575,.62)
  const pads=links.flatMap(l=>[landing(screen,l,0),landing(screen,l,l.side*4)])
  const lamps=[]
  for(const node of grove.plants){
    const lamp=node.rz<.6
    const ao=shadow(node.g,lamp?.91:1.75,lamp?.91:1.64,.52)
    ao.position.y=.019
    if(lamp){
      const sprite=glow(node.g,node.w<0?0x55ffff:0xff9b27,1.35,.67,true)
      sprite.position.y=.621
      lamps.push(sprite)
    }
  }
  return {sun,portal,pads,update(p,cut,time,taken,won,view,feetY){
    foot.position.set(p.x,feetY+.012,cut.depth(p.z,p.w))
    sun.update(p,cut,time,taken,won,view)
    portal.update(cut,time,taken>0,won)
    for(const pad of pads)pad.update(cut,p,time)
    for(const [i,lamp] of lamps.entries())lamp.material.opacity=.69+.09*Math.sin(time*3+i*8)+.3*clamp(won)
  }}
}
