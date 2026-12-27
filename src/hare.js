import {Model, group} from './geometry.js'
import { damp } from './world.js'

// The little keeper. All joints are local to the hare so the head, feet,
// ears and overlapping ends of the scarf can lag the hop independently.
export function hare(parent,material){
  const root=group(parent),body=group(root),head=group(body,0,.725,.018)
  const cream=0xfff7df,white=0xfffcef,shadow=0xe6cfb2,rose=0xf8887e
  const red=0xe53620,collar=0xff4821,indigo=0x20344b,blue=0x275474,gold=0xf4af32,black=0x1d1b2a
  const coat=new Model()
  coat.ball(0,.35,0,.205,.24,.174,blue,14,9)
  coat.disc(0,.273,0,.243,.201,.19,indigo,13,blue,0,0,null,.76)
  coat.disc(0,.335,0,.211,.181,.074,0xbd612e,14,gold)
  coat.disc(0,.362,0,.213,.183,.022,gold,14)
  coat.ball(0,.343,.18,.043,.039,.024,gold)
  coat.ball(0,.235,-.198,.099,.098,.099,white,10,7)
  coat.ball(0,.535,-.01,.26,.09,.246,red,16,7)
  coat.ball(0,.494,.015,.25,.07,.224,collar,16,7)
  coat.ball(-.127,.524,-.189,.085,.098,.091,red,9,7)
  coat.mesh(body,material)
  const fur=new Model()
  fur.ball(0,.036,0,.297,.271,.259,cream,20,13)
  fur.ball(0,-.021,.038,.311,.201,.248,white,18,11)
  for(const s of [-1,1]){
    fur.ball(s*.207,-.05,.223,.055,.025,.018,rose,9,5)
    fur.ball(s*.043,-.063,.263,.078,.069,.056,cream,11,7)
    fur.rod([s*.221,-.096,.126],[s*.346,-.043,.114],.053,.001,cream,6)
    fur.rod([s*.235,-.05,.127],[s*.356,.021,.093],.044,.001,white,6)
    fur.rod([s*.003,-.085,.319],[s*.03,-.104,.313],.008,.005,black,5)
  }
  fur.ball(0,-.036,.316,.028,.018,.02,0x6f3a38,9,5)
  fur.rod([0,-.038,.319],[0,-.084,.319],.006,.005,black,5)
  fur.mesh(head,material)
  const eyes=group(head,0,.018,.224),eye=new Model()
  const ears=[],feet=[],arms=[],scarf=[]
  for(const s of [-1,1]){
    eye.ball(s*.144,0,.017,.041,.057,.032,black,12,8)
    eye.ball(s*.143,.023,.046,.013,.014,.011,white,7,5)
    const ear=group(head,.112*s,.189,-.037),e=new Model()
    e.ball(0,.199,0,.085,.273,.071,cream,12,10)
    e.ball(0,.219,.044,.055,.199,.037,rose,12,10)
    e.ball(0,.19,.075,.033,.116,.011,0xffbd9c,9,7)
    e.mesh(ear,material)
    ears.push(ear)
    const foot=group(root,.106*s,.136,0),f=new Model()
    f.ball(0,-.013,0,.078,.117,.075,shadow)
    f.ball(0,-.068,.051,.081,.069,.132,white,11,7)
    f.mesh(foot,material);feet.push(foot)
    const arm=group(body,.181*s,.439,.017),a=new Model()
    a.rod([0,.021,0],[.045*s,-.133,.06],.069,.085,indigo,9)
    a.rod([.039*s,-.115,.052],[.045*s,-.136,.064],.089,.09,gold,9)
    a.ball(.047*s,-.166,.076,.057,.06,.062,white)
    a.mesh(arm,material);arms.push(arm)
    let parent=group(body,-.115,.521,-.207)
    parent.rotation.y=.35+s*.26
    const strand=[]
    for(let i=0;i<5;i++){
      const len=s===1?.101:.135
      const knot=group(parent,0,0,i===0?0:-len)
      const ribbon=new Model()
      ribbon.box(0,0,-len/2,.095-i*.006,.026,len+.017,i===3?0xff8024:red,.007)
      ribbon.mesh(knot,material)
      strand.push(knot)
      parent=knot
    }
    scarf.push(strand)
  }
  eye.mesh(eyes,material)
  let gait=0, motion=0
  root.rotation.y=.54
  function pose(dt,time,theta,moving,win=0) {
    motion=damp(motion,moving,dt,16)
    gait+=dt*(9.6*motion+win*5.7)
    root.rotation.y+=Math.atan2(Math.sin(theta-root.rotation.y),Math.cos(theta-root.rotation.y))*(1-Math.exp(-dt*17))
    const swing=Math.sin(gait),bob=Math.abs(swing)
    body.position.y=motion*bob*.084+Math.sin(time*2.7)*.009+win*bob*.17
    body.rotation.x=motion*.212
    body.rotation.z=Math.sin(gait)*motion*.033
    head.rotation.x=-.14-motion*.156+Math.sin(1.58*time)*.061
    head.rotation.y=(1-motion)*(.21*Math.sin(time*1.46)+.085*Math.cos(time*.7))
    eyes.scale.y=1-.91*Math.pow(Math.max(0,Math.sin(time*1.88)),122)
    for(let i=0;i<2;i++) {
      const s=i*2-1,q=s*swing
      ears[i].rotation.z=-s*(.196+Math.sin(time*2.6+s)*.04+.045*swing*motion)
      ears[i].rotation.x=-.095+s*.045-(.59+bob*.23)*motion+.103*Math.sin(time*2.1+s)
      feet[i].position.y=.137+motion*Math.max(0,q)*.137+win*bob*.17
      feet[i].position.z=q*.165*motion
      feet[i].rotation.x=-q*.72*motion
      arms[i].rotation.x=q*.873*motion-.3-win*1.98
      arms[i].rotation.z=s*(.15+win*.55)
      for(let j=0;j<5;j++){
        const joint=scarf[i][j]
        joint.rotation.x=(j===0?-.315+.43*motion:-.096+.072*motion)+Math.sin(time*(3+motion*9)-j*.86+i)*.14
        joint.rotation.y=Math.sin(time*3.1-j*.5)*.084
      }
    }
  }
  return {root,pose}
}
