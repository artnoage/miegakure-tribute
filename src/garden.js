import * as T from 'three'
import {Model, TAU, random, group, tint, blend, add, sub, unit, scale, between, cross} from './geometry.js'
import {trees, lamps, gate, grounds, links, span, mix, clamp, smooth} from './world.js'
import {cutaway} from './render.js'
import {oval} from './slice.js'
import {accents} from './architecture.js'

const {jade,tile,ink,gold,brass}=accents

// A small branch of actual cutout leaves, drawn once at startup.
export function leafPrint(type) {
  const c=document.createElement('canvas')
  c.width=c.height=128
  const g=c.getContext('2d')
  g.translate(64,68)
  if(type==='maple'){
    g.strokeStyle='#e6bc9d'
    for(const [x,y,a,s] of [[-36,7,-.9,.52],[29,27,1.5,.51],[0,-3,.15,.81]]){
      g.save();g.translate(x,y);g.rotate(a);g.scale(s,s)
      g.beginPath();g.moveTo(-2,56)
      for(let j=0;j<=4;j++){
        const angle=(j-2)*.91,len=64-6*Math.abs(j-2)
        for(const [t,h] of [[-.5,.27],[-.41,.63],[-.23,.52],[-.2,.81],[-.09,.73],[0,1.12],[.08,.76],[.21,.86],[.19,.52],[.39,.66],[.5,.27]]){
          g.lineTo(Math.sin(angle+t)*len*h,Math.cos(angle+t)*-len*h)
        }
      }
      g.lineTo(3,56);g.closePath();g.fillStyle='#fffcf5';g.fill()
      g.lineWidth=1.6
      for(let j=-2;j<=2;j++){
        g.beginPath();g.moveTo(0,20);g.lineTo(Math.sin(j*.91)*46,-Math.cos(j*.91)*46);g.stroke()
      }
      g.restore()
    }
  }else if(type==='cherry'){
    for(let i=0;i<5;i++){
      g.save();g.rotate(i*TAU/5);g.beginPath();g.moveTo(0,4)
      g.bezierCurveTo(-40,-20,-25,-63,-4,-57)
      g.lineTo(0,-51);g.lineTo(4,-57);g.bezierCurveTo(25,-63,40,-20,0,4)
      g.fillStyle='#fffefa';g.fill();g.restore()
    }
    g.fillStyle='#ffcb73';g.beginPath();g.arc(0,0,11,0,TAU);g.fill()
  } else {
    g.strokeStyle='#ffffff';g.lineCap='round'
    for(let j=0;j<21;j++){
      const a=j*.235-2.37
      g.lineWidth=5
      g.beginPath();g.moveTo(0,32);g.lineTo(Math.sin(a)*58,4-Math.cos(a)*(49+j%3*5));g.stroke()
    }
  }
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  return tex
}

function leafMaterial(kind,env) {
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,
    map:leafPrint(kind),alphaTest:.49,emissive:kind==='maple'?0x421001:kind==='cherry'?0x421325:0x061208})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.windTime=env.time
    shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.x += .046*sin(position.x*1.6+position.y*1.4+windTime*1.65);
      transformed.y += .022*cos(3.2*position.x+2.3*position.z+windTime*2.7);
    `)
  }
  cutaway(mat,env)
  return mat
}

class Leaves {
  p=[]; c=[];uv=[]; indices=[]
  add(center,normal,spin,size,color){
    const up=unit(normal),side=unit(cross([0,0,1],up)),t=cross(up,side)
    const a=scale(add(scale(side,Math.cos(spin)),scale(t,Math.sin(spin))),size/2)
    const b=cross(up,a)
    const n=this.p.length/3
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      this.p.push(...add(center,add(scale(a,x),scale(b,y))))
      this.c.push(...tint(color));this.uv.push((x+1)/2,(y+1)/2)
    }
    this.indices.push(n,n+1,n+2,n,n+2,n+3)
  }
  mesh(parent,mat){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.indices)
    const leaves=new T.Mesh(g,mat)
    leaves.castShadow=true;leaves.receiveShadow=true
    parent.add(leaves)
  }
}

function tree(parent,kind,rng,wood,leaf){
  const pine=kind==='pine',cherry=kind==='cherry'
  const m=new Model(),leaves=new Leaves()
  const bark=pine?0x624337:0x562e29
  const branch=(pts,radii)=>{
    for(let i=1;i<pts.length;i++) {
      const col=tint(bark,rng(.64,1.18))
      m.rod(pts[i-1],pts[i],radii[i-1],radii[i],col,8,.21)
      if(i<pts.length-1){
        const r=radii[i]
        m.ball(...pts[i],r,r,r,col,7,4)
      }
    }
  }
  for(let i=0;i<9;i++){
    const a=i/9*TAU+rng(-.12,.12),x=Math.cos(a),z=Math.sin(a)
    branch([[.028,.45,0],[.31*x,.058,.31*z],[x*rng(.48,.86),-.026,z*rng(.48,.76)]],[.157,.102,.016])
  }
  // An old leaning trunk with several, uneven, flat crowns.
  const trunk=[[0,0,0],[.11,.45,.047],[-.065,.97,.16],[-.262,1.27,.023],[-.174,1.72,-.06],
    [.24,2.13,-.11],[.29,2.49,.117],[.075,2.99,.15],[-.062,3.54,.12]]
  branch(trunk,[.31,.24,.199,.173,.16,.122,.11,.074,.017])
  const crowns=[
    [2,-1.23,1.91,.54,.87,.49],[3,-1.52,2.3,-.17,.85,.53],[3,-.89,2.16,-.98,1.07,.59],
    [3,1.67,1.87,.13,.81,.41],[4,.76,2.12,1.03,.86,.46],[4,1.64,2.41,-.49,1.13,.53],
    [5,-.88,2.88,.75,.93,.52],[5,-1.09,3.13,-.64,1.07,.58],[5,.32,2.88,-1.15,.84,.48],
    [6,1.09,3.13,.29,1.06,.55],[7,-.03,3.68,.06,1.17,.63]
  ]
  for (const [from,x,y,z,r,h] of crowns) {
    const center=[x,y,z], fork=between(trunk[from],center,.61)
    fork[1]-=rng(.19,.42);fork[2]+=rng(-.24,.24)
    const knot=between(trunk[from],fork,.57)
    knot[1]+=rng(-.09,.16)
    branch([trunk[from],knot,fork,center],[.104,.075,.05,.028])
    for(let i=0;i<11;i++){
      const a=i*2.399
      const end=add(center,[Math.cos(a)*r*rng(.37,.84),rng(-.4,.28)*h,Math.sin(a)*r*rng(.37,.77)])
      const start=between(fork,center,rng(0,.69)),mid=between(start,end,.68)
      mid[1]-=.13
      branch([start,mid,end],[.027,.017,.007])
      // A tuft at the end of each branch creates an irregular silhouette.
      const lt=rng(-.08,.15)
      for(let j=0;j<(pine?38:29);j++){
        const rad=Math.sqrt(rng()),az=rng(0,TAU)
        const dx=.43*r*rad*Math.cos(az),dz=.36*r*rad*Math.sin(az)
        const dy=h*(rng(-.3,.54)+.28-rad*.41)*(pine?.72:1)
        const p=add(end,[dx,dy,dz])
        const v=clamp(.4+dy*.8+(p[1]-y)*.39+lt+rng(-.15,.26))
        let col
        if(pine)col=blend(0x0b3434,0x67934d,v*v)
        else if(cherry)col=blend(0xce3d56,0xffeee6,v)
        else col=v<.5?blend(0x7d121d,0xe73217,v*2):blend(0xe92f13,0xffa229,(v-.5)*1.76)
        const normal=[dx*2+rng(-.95,.95),rng(.25,1.5),dz*2+rng(-.95,.95)]
        leaves.add(p,normal,rng(-3,3),rng(.16,.332)*(cherry?.71:1),tint(col,rng(.82,1.24)))
      }
    }
  }
  m.mesh(parent,wood)
  leaves.mesh(parent,leaf)
}

function bamboo(parent,rng,mat) {
  const m=new Model()
  for(let i=0;i<12;i++){
    const a=i*2.4,r=rng(.02,.43),h=rng(1.76,3.77),x=Math.cos(a),z=Math.sin(a)
    const end=[x*r*2.3,h,z*r*2.3],base=[x*r,0,z*r]
    const col=blend(0x175659,0x7c9f49,rng(.04,.78))
    const n=Math.floor(h/.32)
    for(let j=0;j<n;j++){
      const p=between(base,end,j/n),q=between(base,end,(j+1)/n)
      m.rod(p,q,.038,.033,col,7)
      m.rod(p,between(p,q,.093),.048,.044,0xb0bf6a,7)
      if(j<n*.4)continue
      const b=j*2.39+a
      const twig=add(p,[.4*Math.cos(b),.39,.46*Math.sin(b)])
      m.rod(p,twig,.017,.007,col,5)
      for(let k=0;k<8;k++){
        const o=between(p,twig,rng(.22,1)),v=k*2.39
        const tip=add(o,[Math.cos(v)*rng(.28,.61),rng(-.18,.39),Math.sin(v)*.36])
        const mid=between(o,tip,.45)
        m.face([o,add(mid,[.031,.066,.028]),tip,add(mid,[-.031,.02,-.029])],blend(0x12615a,0x85b450,rng(.11,.96)))
      }
    }
  }
  m.mesh(parent,mat)
}

// Hanging rice-paper lamps and stone lanterns have warm unlit panes.
function lantern(parent,paint,lit,blue=false){
  const m=new Model(),light=new Model()
  m.box(0,.061,0,.427,.122,.427,0x515c60,.043,0x858979)
  m.disc(0,.178,0,.158,.158,.124,0x465659,8,0x687363,0,0,null,.75)
  m.disc(0,.325,0,.098,.098,.244,0x687069,8)
  m.box(0,.447,0,.397,.088,.397,0x545e5d,.023,0x93917c)
  for(const a of [-.135,.135])for (const b of [-.135,.135])m.box(a,.627,b,.041,.301,.041,ink)
  light.box(0,.627,0,.258,.262,.258,blue?0xbcfcff:0xffe69b,.017)
  m.box(0,.785,0,.497,.06,.497,tile,.019,jade)
  m.disc(0,.896,0,.326,.326,.177,0x3e555a,4,jade,TAU/8,0,null,.288)
  m.ball(0,1.033,0,.059,.089,.059,0x737871,7,6)
  m.mesh(parent,paint)
  light.mesh(parent,lit,false)
}

export function greenwood(screen){
  const {scene,env,paint,earth,lit}=screen
  const plants=[],rng=random(6543)
  for(const t of trees){
    const {x,z,w,kind}=t,g=group(scene)
    const size=kind==='maple'?.98:kind==='cherry'?.783:kind==='pine'?.514:.93
    const model=group(g)
    if(kind==='bamboo') bamboo(model,rng,earth)
    else tree(model,kind,rng,earth,leafMaterial(kind,env))
    if(kind==='pine') model.rotation.y=-.55
    model.scale.setScalar(size)
    plants.push({x,y:x>3?gate.y:0,z,w,rz:.67,rw:1.55,g})
  }
  for (const [x,z,w] of lamps) {
    const g=group(scene)
    lantern(g,earth,lit,w<0)
    plants.push({x,y:x>3?gate.y:0,z,w,rz:.56,rw:1.36,g})
  }
  const beds=[]
  for(const b of grounds.filter(b=>b.style!=='link'&&b.style!=='step')){
    const root=group(scene)
    cover(root,b,rng,paint)
    beds.push({root,b})
  }
  return {plants,update(cut) {
    for(const {x,y,z,w,rz,rw,g} of plants) {
      const hit=oval(cut,z,w,rz,rw)
      g.visible=!!hit
      if(hit){
        const k=smooth(clamp(hit.r*1.67))
        g.position.set(x,y,hit.u)
        g.scale.set(k,k,k*(1+cut.s*.1))
      }
    }
    for(const {root,b} of beds) {
      const hit=span(cut,b.z1,b.z2,b.w1,b.w2)
      root.visible=!!hit
      if(hit) {
        root.position.set(b.x1,b.y,(hit[0]+hit[1])/2)
        root.scale.z=(hit[1]-hit[0])/(b.z2-b.z1)
      }
    }
  }}
}

// Groundcover is attached to the visible top of each bank. Its long
// dimension follows the bank's cut, including between the two main views.
function cover(parent,b,rng,mat) {
  const m=new Model(),width=b.x2-b.x1,d=(b.z2-b.z1)/2
  const blue=b.style==='blue',rose=b.style==='rose'
  const green=blue?0x237476:rose?0x798339:0x588337
  const deep=blue?0x123d51:rose?0x464928:0x254e36
  const bright=blue?0x76bd9e:rose?0xf9bd57:0xd9d04c
  const nextColor=()=>blend(green,bright,rng(0,.84))
  const flowerColors=blue?[0xc7e8ff,0xb9c0ff,0xffd57f]:rose?[0xffebe1,0xffacb7,0xf86551]:[0xffefb5,0xfbb02a,0xff7443,0xfffaf0]
  const grass=(x,z,h,thickness=.016)=>{
    const a=rng(0,TAU),lean=h*rng(.16,.88)
    const dx=Math.cos(a),dz=Math.sin(a)
    m.face([[x-thickness*dz,-.007,z+thickness*dx],[x+thickness*dz,-.007,z-thickness*dx],[x+dx*lean,h,z+dz*lean]],nextColor())
  }
  function leaf(o,a,rise,len,w,c){
    const t=[Math.cos(a),0,Math.sin(a)],v=[-t[2]*w,0,t[0]*w]
    const end=add(add(o,scale(t,len)),[0,rise,0])
    const mid=between(o,end,.54)
    mid[1]+=len*.34
    m.face([o,add(mid,v),end,sub(mid,v)],c)
  }
  function fern(x,z,y,r,n=13){
    for(let i=0;i<n;i++){
      const a=i*2.39
      leaf([x,y,z],a,r*rng(.29,1.58),rng(.45,1.27)*r,r*.174,
        blend(deep,green,rng(.33,1.43)))
    }
  }
  function bush(x,z,r){
    m.ball(x,.04,z,r,r*.75,r*.86,deep,8,4,0,.24,rng)
    for(let i=0;i<64;i++){
      const a=i*2.3999,s=Math.sqrt(rng()),h=r*.84*Math.sqrt(1-s*s),dx=r*s*Math.cos(a),dz=r*s*Math.sin(a)
      const p=[x+dx,.015+h,z+dz]
      leaf(p,a+rng(-1,1),rng(.045,.157),r*rng(.27,.69),r*rng(.11,.29),
        blend(deep,green,rng(.015,1.03)+h*.65))
    }
  }
  function flower(x,z,scale,c){
    const h=rng(.123,.288)*scale
    const a=rng(0,TAU),dx=h*.25*Math.cos(a),dz=h*.25*Math.sin(a)
    m.rod([x,-.017,z],[x+dx,h,z+dz],.009,.006,green,3)
    const r=scale*rng(.03,.057)
    for(let j=0;j<5;j++){
      const t=j*TAU/5+a
      const center=[x+dx,h,z+dz]
      leaf(center,t,r*.55,r*1.35,r*.47,c)
    }
    m.disc(x+dx,h+.018,z+dz,r*.46,r*.46,.018,0xffae26,5,0xffd54e)
  }
  function rock(x,z,r){
    m.ball(x,.01,z,r,r*rng(.39,1.09),r*.81,blend(0x263e4b,0x909081,rng(.12,.75)),7,4,rng(0,6),.42,rng)
  }
  function vine(x,edge,len,n=3){
    for(let j=0;j<n;j++){
      const a=x+rng(-.12,.12),h=len*rng(.4,1.08)
      let last=[a,.042,edge*(d-.11)]
      for(let k=0;k<8;k++){
        const tip=[a+Math.sin(k*1.63+j)*.051,-k*h/7,edge*(d+.099-.04*Math.sin(k))]
        m.rod(last,tip,.01,.009,deep,4)
        const s=k%2===0?1:-1,r=rng(.056,.097)
        m.face([tip,add(tip,[s*r*.97,-r*.17,.023*edge]),add(tip,[s*r,-r*1.32,.014*edge]),add(tip,[-s*r*.19,-r,.023*edge])],tint(nextColor(),.78))
        last=tip
      }
    }
  }
  const linkXs=links.filter(l=>l.x>=b.x1&&l.x<=b.x2).map(l=>l.x-b.x1)
  const nearLink=x=>linkXs.some(a=>Math.abs(a-x)<.86)
  const atStair=(x,z)=>(b.id==='dawn'&&x>width-.39||b.id==='hill'&&x<.39)&&z>-.12&&z<2.32
  // Edge tufts are denser and taller than the center meadow.
  for(let i=0;i<width*d*94;i++){
    const x=rng(.033,width-.033),z=rng(-d+.033,d-.033)
    const rim=Math.min(d-Math.abs(z),x,width-x)
    if(atStair(x,z)) continue
    const h=rng(.018,.049)+(rim<.26 && !nearLink(x)?rng(.02,.127):0)
    const n=rim<.21?6:2
    for(let j=0;j<n;j++)grass(x+rng(-.054,.054),z+rng(-.042,.042),h*rng(.7,1.4),rng(.007,.017))
    if(i%4===0){
      const r=rng(.014,.081)
      m.face([[x-r,.003,z],[x,.003,z+r*.53],[x+r,.003,z],[x+r*.34,.003,z-r*.45]],tint(nextColor(),.76))
    }
  }
  // Clumps, not even rows. Keep bridge mouths clear in the W view.
  for(const s of [-1,1]){
    for(let i=0;i<width*2.63;i++) {
      const x=rng(.1,width-.12),z=s*(d-rng(.07,.34))
      const clear=nearLink(x)
      if(!clear || i%3===0)fern(x,z,0,clear?.082:rng(.14,.308))
      if(!clear && i%4===1)rock(x,z,rng(.105,.276))
      if(!clear && i%3===1)vine(x,s,rng(.31,.88))
    }
    for(let i=0;i<12;i++){
      const z=rng(-d+.08,d-.08),x=s<0?rng(.08,.27):width-rng(.08,.27)
      if(atStair(x,z))continue
      fern(x,z,0,rng(.117,.265))
      if(i%3===0)rock(x,z,rng(.075,.2))
    }
  }
  // Larger groups frame each composition and leave the path unobstructed.
  const groups={
    garden:[[.59,-1.7,.45],[1.73,-1.73,.46],[2.46,-2.14,.36],[.36,.26,.39],[.57,2.24,.285],[3.47,2.36,.31],[6.88,-2.37,.33],[6.51,2.44,.19]],
    moon:[[.51,-1.68,.34],[2.35,-1.77,.44],[2.74,.81,.24],[.24,1.47,.224]],
    bamboo:[[.78,-1.75,.48],[1.32,-1.25,.39],[2.03,-1.79,.57],[3.67,-1.82,.32],[5.49,1.84,.46],[6.65,1.46,.38],[.65,.43,.251]],
    dawn:[[.52,-1.6,.47],[1.25,-2.1,.38],[.37,1.49,.27]],
    hill:[[2,1.87,.42],[.43,-1.63,.37],[2.16,-1.17,.23]]
  }
  for(const [x,z,r] of groups[b.id]){
    rock(x,z,r*.855)
    bush(x+r*.36,z+r*.37,r)
    fern(x-r*.36,z+r*.55,.011,r*.67,17)
    for(let i=0;i<4;i++)rock(x+r*rng(-1,1),z+r*rng(-1,1),r*rng(.12,.37))
    const color=flowerColors[Math.floor(rng(0,flowerColors.length))]
    for(let i=0;i<12;i++){
      const t=i*.83+1.12,d=r*rng(.77,1.64)
      const x0=x+Math.cos(t)*d,z0=z+Math.sin(t)*d
      if(x0>0&&x0<width&&Math.abs(z0)<(b.z2-b.z1)/2-.02)flower(x0,z0,rng(.56,1.49),color)
    }
  }
  m.mesh(parent,mat)
}
