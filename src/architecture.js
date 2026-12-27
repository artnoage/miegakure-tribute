import { Model, TAU, random, tint, blend, between } from './geometry.js'
import { grounds, links, gate, mix } from './world.js'

const brass=0xd88a36,gold=0xffd26a,bronze=0x87512a,lacquer=0xa8341c,red=0xe15227
const ink=0x233541,jade=0x317575,tile=0x244b59,stone=0x717a71,ivory=0xffe6b1
const groundColors={green:0x9ca942,blue:0x468d91,rose:0xb89c54}
export const accents={brass,gold,bronze,lacquer,red,ink,jade,tile,stone,ivory}

export function land(){
  const m=new Model(),rand=random(8647)
  const block=(b,y,h,col,top=col,ext=0,bev=0)=>{
    m.width((b.w1+b.w2)/2,(b.w2-b.w1)/2+ext)
    m.box((b.x1+b.x2)/2,y,(b.z1+b.z2)/2,b.x2-b.x1+ext*2,h,b.z2-b.z1+ext*2,col,bev,top)
  }
  for(const b of grounds){
    const {x1,x2,z1,z2,w1,w2,y,style}=b,xc=(x1+x2)/2,zc=(z1+z2)/2,wc=(w1+w2)/2
    if(style==='link'){
      // Cross planks are separate physical sections of the causeway.
      const id=Number(b.id.slice(4))
      for(let j=0;j<7;j++){
        const d=(w2-w1)/7
        m.width(w1+(j+.5)*d,d*.49)
        m.box(xc,y-.088,zc,x2-x1,.18,z2-z1,bronze,.022,tint(id<2?0xa47757:0xd67443,rand(.87,1.17)))
        for(const s of [-1,1])m.box(xc+s*(x2-x1)*.41,y+.004,zc,.026,.008,z2-z1,gold)
      }
      m.width(wc,(w2-w1)*.5)
      for(const s of [-1,1]){
        m.box(xc+s*.56,y-.24,zc,.14,.21,z2-z1,ink)
        for(const t of [-1,1]) {
          m.width(wc+t*.49,.067)
          m.box(xc+s*.78,y+.025,zc,.105,.69,z2-z1,lacquer,.012)
          m.box(xc+s*.78,y+.36,zc,.125,.11,z2-z1,brass,.012,gold)
        }
        m.width(wc,(w2-w1)*.5)
        m.box(xc+s*.78,y+.18,zc,.068,.07,z2-z1,red,.01)
      }
      continue
    }
    if(style==='step') {
      block(b,y-.15,.27,0x79332b,0xc45c38,.003)
      block(b,y-.044,.071,brass,0xf39148,.007)
      for(const s of [-1,1])m.box(xc,y-.31,zc+s*.84,x2-x1,.19,.16,ink)
      continue
    }
    // A band of moss above rough basalt. Overlapping courses break the
    // silhouette in either of the two perpendicular views.
    block(b,(y-1.42)/2,y+1.12,0x323d46,0x333e42,-.038,.063)
    const col = groundColors[style]
    const rows=y>.2?4:2
    for(let j=0;j<rows;j++){
      const n=Math.ceil((x2-x1)/(j%2?.83:1.04)),h=.415
      let x=x1
      for(let i=0;i<n;i++){
        const end=i===n-1?x2:mix(x1,x2,(i+rand(.82,1.17))/n)
        const z=zc+rand(-.038,.038)
        m.width(wc+rand(-.026,.026),(w2-w1)/2+rand(-.026,.038))
        const rock=blend(0x263e48,0x796c5c,rand(.08,.75))
        m.box((x+end)*.5,y-.19-h*(j+.5),z,end-x-.013,h-.014,z2-z1+rand(-.02,.08),
          tint(rock,rand(.83,1.3)*(1-.14*j)),rand(.035,.12),tint(rock,1.18),rand(-.037,.037),rand(-.04,.04))
        x=end
      }
      for(const s of [-1,1]){
        const count=5
        for(let i=0;i<count;i++){
          const d=(z2-z1-.37)/count
          m.width(wc,(w2-w1)*.5-.11)
          m.box((s<0?x1:x2)+s*rand(-.01,.035),y-.19-h*(j+.5),z1+.185+d*(i+.5),.14,h-.021,d-.022,
            blend(0x30414d,0x736962,rand(.04,.77)),.045)
        }
      }
    }
    block(b,y-.183,.156,tint(col,.35),col,.018,.11)
    block(b,y-.08,.15,tint(col,.73),col,.032,.105)
    // An apron at the waterline.
    if(y>.2)block(b,y-.85,.09,0x37484e,0x536060,.055,.135)
  }
  return m
}

export function pathStones(){
  const m=new Model(),rng=random(1846)
  function path(w,color,pts){
    for(let j=1;j<pts.length;j++) {
      const [x0,z0,y]=pts[j-1], [x1,z1]=pts[j]
      const n=Math.round(Math.hypot(x1-x0,z1-z0)/.56)
      for(let i=0;i<n;i++){
        const x=mix(x0,x1,(i+.5)/n),z=mix(z0,z1,(i+.5)/n)
        const rx=rng(.31,.43),rz=rng(.26,.39)
        m.width(w,rng(1.19,1.29))
        m.disc(x+rng(-.053,.053),y+.008+rng(0,.01),z+rng(-.07,.07),rx,rz,.054,0x706b5a,7,
          tint(color,rng(.82,1.14)),rng(0,6),.32,rng,.96)
        const s=rng()>.5?1:-1
        m.disc(x-s*(z1-z0)*.43/(n*.56),y+.003,z+s*(x1-x0)*.44/(n*.56),.12,.14,.033,stone,6,
          tint(color,rng(.63,1.1)),rng(0,6),.5,rng)
      }
    }
  }
  path(0,0xdec99b,[[-4.5,2.52,0],[-3.65,1.56,0],[-2.35,.86,0],[-1.21,.06,0]])
  path(0,0xe4c89e,[[3.48,1.75,gate.y],[4.54,.66,gate.y],[4.54,-1.62,gate.y]])
  path(-4,0xabcdc0,[[-4.68,2.57,0],[-3.68,1.55,0],[-2,1.19,0],[-1.31,-.23,0],[.01,-.75,0],[1.16,-.58,0]])
  path(4,0xe3bd98,[[-.38,-1.02,0],[0,.75,0],[1.29,1.01,0]])
  path(4,0xebd2a7,[[3.6,1.15,gate.y],[4.6,.64,gate.y],[4.54,-1.47,gate.y]])
  return m
}

// The cage is genuinely closed on X and Z. The side walls continue all
// the way to the W edges of its bed. The rods, ribs and finial are each
// cut as separate solids so the lattice opens gradually during a turn.
export function aviary(){
  const m=new Model(0,1.38)
  const corners=[[-1.16,-1.55],[1.16,-1.55],[1.16,1.55],[-1.16,1.55]]
  const edges=(f)=>corners.forEach(([x,z],i)=>{
    const [u,v]=corners[(i+1)%4]
    f([x,z],[u,v],i%2===0)
  })
  const beam=(a,b,y,dx,dy,col)=>{
    m.box((a[0]+b[0])/2,y,(a[1]+b[1])/2,Math.abs(a[0]-b[0])+dx,dy,Math.abs(a[1]-b[1])+dx,col,.018)
  }
  for(const [x,z] of corners){
    m.box(x,.16,z,.34,.31,.34,ink,.047,jade)
    m.box(x,.33,z,.28,.061,.28,brass,.033,gold)
    m.rod([x,.32,z],[x,1.86,z],.086,.072,lacquer,10,.1)
    for(const y of [.44,1.56,1.8])m.disc(x,y,z,.114,.114,.083,brass,10,gold)
    m.disc(x,1.88,z,.146,.146,.135,tile,8,jade)
    m.disc(x,1.986,z,.108,.108,.12,brass,8,gold,0,0,null,.48)
    m.ball(x,2.08,z,.059,.095,.059,gold,7,5)
  }
  for(const [y,dx,dy,k] of [[.091,.192,.188,tile],[.206,.197,.046,gold],[.29,.073,.035,bronze],
    [1.56,.061,.044,brass],[1.68,.112,.063,gold],[1.77,.17,.13,ink],[1.862,.16,.058,brass]])edges((a,b)=>beam(a,b,y,dx,dy,k))
  edges((a,b,short)=>{
    const count=short?8:11
    for(let i=1;i<count;i++){
      const [x,z]=between(a,b,i/count)
      m.rod([x,.19,z],[x,1.74,z],.025,.022,brass,7)
      for(const y of [.33,1.52])m.ball(x,y,z,.043,.076,.043,gold,5,3)
    }
    for(let i=0;i<=count;i+=2){
      const [x,z]=between(a,b,i/count)
      const curve=[]
      for(let j=0;j<=7;j++){
        const t=j/7*Math.PI/2, d=.13+.87*Math.cos(t)
        curve.push([d*x,1.86+Math.sin(t)*.95,d*z])
      }
      m.rail(curve,i===0 || i===count?.037:.023,i===0 || i===count?brass:0xbd782e,6)
    }
    for(const d of [.49,.83])beam(a.map(q=>q*d),b.map(q=>q*d),1.86+Math.sin(Math.acos((d-.13)/.87))*.95,.049,.05,brass)
  })
  m.width(0,1.23)
  for(const [y,r,h,k,b] of [[2.78,.346,.106,ink,1],[2.857,.374,.06,gold,.81],[2.963,.26,.17,jade,.36],[3.07,.096,.105,brass,.85]]){
    m.disc(0,y,0,r,r,h,k,12,gold,0,0,null,b)
  }
  m.arch(0,3.257,0,.165,.04,.05,gold,0,TAU,18)
  return m
}

export function moonGate(){
  const {x,y,z}=gate, m=new Model(0,.93)
  const box=(u,v,w,a,b,c,k,r=.01,top=k)=>m.box(x+u,y+v,z+w,a,b,c,k,r,top)
  const arch=(radius,width,depth,col,dz=0,a=-1.047,b=Math.PI+1.047)=>{
    m.arch(x,y+1.045,z+dz,radius,width,depth,col,a,b,40)
  }
  m.width(0,.818)
  arch(1.136,.334,.376,ink)
  arch(1.14,.28,.408,lacquer)
  arch(.996,.036,.438,gold)
  arch(1.243,.039,.434,brass)
  m.width(0,.94)
  for(const s of [-1,1]){
    for (const [v,a,b,c,k] of [[.13,.53,.27,.68,tile],[.283,.47,.076,.62,brass],[.363,.38,.085,.51,jade],
      [1.36,.222,2.09,.314,lacquer],[2.146,.328,.085,.462,brass],[2.25,.399,.146,.474,ink]]){
      box(1.105*s,v,0,a,b,c,k,.032)
    }
    box(.939*s,1.98,0,.045,.58,.161,brass)
    for(const h of [-1,1])box(s*1.107,1.145,.171*h,.043,1.49,.044,red)
  }
  box(0,2.301,0,2.84,.11,.44,ink)
  box(0,2.389,0,3.03,.099,.6,red)
  box(0,2.434,0,3.16,.037,.66,gold)
  // Two ranks of swept, glazed tiles. Individual ridges catch the sun.
  for (const s of [-1,1]) {
    const roof=(u,d)=>[x+u,y+2.775-.33*d+.235*(Math.abs(u)/1.62)**3*(.55+d*.46),z+s*d*.64]
    for(let i=-13;i<13;i++){
      const u=i*.126,v=u+.126
      const panel=t=>{
        const a=roof(u,t),b=roof(v,t)
        return [[a[0],a[1]-.086,a[2]],[b[0],b[1]-.086,b[2]],b,a]
      }
      m.loft(panel(0),panel(1),tile)
      m.rod(roof(u,0),roof(u,1.04),.037,.041,i%2?0x396777:0x467687,7)
      const [a,b,c]=roof(u,1.04)
      m.rod([a,b,c],[a,b,c+s*.038],.045,.043,ink,7)
      if(i%2===0)m.rod([a,b,c+s*.03],[a,b,c+s*.051],.025,.023,gold,6)
    }
    const edge=Array.from({length:15},(_,j)=>roof((j-7)*.234,.995))
    m.rail(edge.map(([a,b,c])=>[a,b-.089,c]),.039,brass)
  }
  const ridge=[[-1.64,.32],[-1.53,.174],[-1.15,.082],[0,0],[1.15,.082],[1.53,.174],[1.64,.32]]
  m.rail(ridge.map(([u,v])=>[x+u,y+2.78+v,z]),.101,ink,8,true)
  m.rail(ridge.map(([u,v])=>[x+u,y+2.87+v,z]),.028,gold,6)
  // Pendant bells and ornamental boss.
  m.width(0,1.04)
  for (const sign of [-1,1]) {
    const a=x+1.458*sign
    m.rod([a,y+2.54,z+.28],[a,y+2.12,z+.28],.014,.014,ink,5)
    m.disc(a,y+2.057,z+.28,.126,.126,.19,brass,10,gold,0,0,null,.6)
    m.rod([a,y+1.99,z+.28],[a,y+1.87,z+.28],.018,.016,brass,5)
    m.rod([a,y+1.87,z+.28],[a,y+1.53,z+.28],.027,.049,red,6)
  }
  m.rod([x,y+2.355,z+.41],[x,y+2.355,z+.74],.294,.282,ink,20)
  m.arch(x,y+2.355,z+.742,.26,.032,.03,gold,0,TAU,22)
  m.arch(x,y+2.37,z+.762,.128,.077,.034,ivory,1.12,TAU-.08,20)
  m.ball(x+.093,y+2.439,z+.785,.039,.038,.023,gold,7,4)
  return m
}

export function stairRails(){
  const m=new Model(4,1.19)
  for(const z of [.138,2.193]){
    for (const t of [0,.5,1]){
      const x=mix(1.32,3.51,t),y=t*.84
      m.box(x,y+.22,z,.115,.62,.116,lacquer,.015)
      m.box(x,y+.528,z,.144,.049,.145,ink,.017)
      m.ball(x,y+.601,z,.063,.078,.063,gold,7,4)
    }
    for(const y of [.175,.409]){
      m.rod([1.3,y,z],[3.54,.84+y,z],.045,.045,red,7)
    }
  }
  return m
}
