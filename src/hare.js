import { Model, group } from './geometry.js'
import { damp } from './world.js'

// The little keeper. All joints are local to the hare so the head, feet,
// ears and overlapping ends of the scarf can lag the hop independently.
export function hare(parent, material) {
  const root = group(parent),
    body = group(root),
    head = group(body, 0, 0.725, 0.018)
  const cream = 0xfff7df,
    white = 0xfffcef,
    shadow = 0xe6cfb2,
    rose = 0xf8887e
  const red = 0xe53620,
    collar = 0xff4821,
    indigo = 0x20344b,
    blue = 0x275474,
    gold = 0xf4af32,
    black = 0x1d1b2a
  const coat = new Model()
  coat.ball(0, 0.35, 0, 0.205, 0.24, 0.174, blue, 14, 9)
  coat.disc(0, 0.273, 0, 0.243, 0.201, 0.19, indigo, 13, blue, 0, 0, null, 0.76)
  coat.disc(0, 0.335, 0, 0.211, 0.181, 0.074, 0xbd612e, 14, gold)
  coat.disc(0, 0.362, 0, 0.213, 0.183, 0.022, gold, 14)
  coat.ball(0, 0.343, 0.18, 0.043, 0.039, 0.024, gold)
  coat.ball(0, 0.235, -0.198, 0.099, 0.098, 0.099, white, 10, 7)
  coat.ball(0, 0.535, -0.01, 0.26, 0.09, 0.246, red, 16, 7)
  coat.ball(0, 0.494, 0.015, 0.25, 0.07, 0.224, collar, 16, 7)
  coat.ball(-0.127, 0.524, -0.189, 0.085, 0.098, 0.091, red, 9, 7)
  coat.mesh(body, material)
  const fur = new Model()
  fur.ball(0, 0.036, 0, 0.297, 0.271, 0.259, cream, 20, 13)
  fur.ball(0, -0.021, 0.038, 0.311, 0.201, 0.248, white, 18, 11)
  for (const s of [-1, 1]) {
    fur.ball(s * 0.207, -0.05, 0.223, 0.055, 0.025, 0.018, rose, 9, 5)
    fur.ball(s * 0.043, -0.063, 0.263, 0.078, 0.069, 0.056, cream, 11, 7)
    fur.rod([s * 0.221, -0.096, 0.126], [s * 0.346, -0.043, 0.114], 0.053, 0.001, cream, 6)
    fur.rod([s * 0.235, -0.05, 0.127], [s * 0.356, 0.021, 0.093], 0.044, 0.001, white, 6)
    fur.rod([s * 0.003, -0.085, 0.319], [s * 0.03, -0.104, 0.313], 0.008, 0.005, black, 5)
  }
  fur.ball(0, -0.036, 0.316, 0.028, 0.018, 0.02, 0x6f3a38, 9, 5)
  fur.rod([0, -0.038, 0.319], [0, -0.084, 0.319], 0.006, 0.005, black, 5)
  fur.mesh(head, material)
  const eyes = group(head, 0, 0.018, 0.224),
    eye = new Model()
  const ears = [],
    feet = [],
    arms = [],
    scarf = []
  for (const s of [-1, 1]) {
    eye.ball(s * 0.144, 0, 0.017, 0.041, 0.057, 0.032, black, 12, 8)
    eye.ball(s * 0.143, 0.023, 0.046, 0.013, 0.014, 0.011, white, 7, 5)
    const ear = group(head, 0.112 * s, 0.189, -0.037),
      e = new Model()
    e.ball(0, 0.199, 0, 0.085, 0.273, 0.071, cream, 12, 10)
    e.ball(0, 0.219, 0.044, 0.055, 0.199, 0.037, rose, 12, 10)
    e.ball(0, 0.19, 0.075, 0.033, 0.116, 0.011, 0xffbd9c, 9, 7)
    e.mesh(ear, material)
    ears.push(ear)
    const foot = group(root, 0.106 * s, 0.136, 0),
      f = new Model()
    f.ball(0, -0.013, 0, 0.078, 0.117, 0.075, shadow)
    f.ball(0, -0.068, 0.051, 0.081, 0.069, 0.132, white, 11, 7)
    f.mesh(foot, material)
    feet.push(foot)
    const arm = group(body, 0.181 * s, 0.439, 0.017),
      a = new Model()
    a.rod([0, 0.021, 0], [0.045 * s, -0.133, 0.06], 0.069, 0.085, indigo, 9)
    a.rod([0.039 * s, -0.115, 0.052], [0.045 * s, -0.136, 0.064], 0.089, 0.09, gold, 9)
    a.ball(0.047 * s, -0.166, 0.076, 0.057, 0.06, 0.062, white)
    a.mesh(arm, material)
    arms.push(arm)
    let anchor = group(body, -0.115, 0.521, -0.207)
    anchor.rotation.y = 0.35 + s * 0.26
    const strand = []
    for (let i = 0; i < 5; i++) {
      const len = s === 1 ? 0.101 : 0.135
      const knot = group(anchor, 0, 0, i === 0 ? 0 : -len)
      const ribbon = new Model()
      ribbon.box(0, 0, -len / 2, 0.095 - i * 0.006, 0.026, len + 0.017, i === 3 ? 0xff8024 : red, 0.007)
      ribbon.mesh(knot, material)
      strand.push(knot)
      anchor = knot
    }
    scarf.push(strand)
  }
  eye.mesh(eyes, material)
  let gait = 0,
    motion = 0
  root.rotation.y = 0.54
  function pose(dt, time, theta, moving, win = 0) {
    motion = damp(motion, moving, dt, 16)
    gait += dt * (9.6 * motion + win * 5.7)
    root.rotation.y +=
      Math.atan2(Math.sin(theta - root.rotation.y), Math.cos(theta - root.rotation.y)) *
      (1 - Math.exp(-dt * 17))
    const swing = Math.sin(gait),
      bob = Math.abs(swing)
    body.position.y = motion * bob * 0.084 + Math.sin(time * 2.7) * 0.009 + win * bob * 0.17
    body.rotation.x = motion * 0.212
    body.rotation.z = Math.sin(gait) * motion * 0.033
    head.rotation.x = -0.14 - motion * 0.156 + Math.sin(1.58 * time) * 0.061
    head.rotation.y = (1 - motion) * (0.21 * Math.sin(time * 1.46) + 0.085 * Math.cos(time * 0.7))
    eyes.scale.y = 1 - 0.91 * Math.pow(Math.max(0, Math.sin(time * 1.88)), 122)
    for (let i = 0; i < 2; i++) {
      const s = i * 2 - 1,
        q = s * swing
      ears[i].rotation.z = -s * (0.196 + Math.sin(time * 2.6 + s) * 0.04 + 0.045 * swing * motion)
      ears[i].rotation.x =
        -0.095 + s * 0.045 - (0.59 + bob * 0.23) * motion + 0.103 * Math.sin(time * 2.1 + s)
      feet[i].position.y = 0.137 + motion * Math.max(0, q) * 0.137 + win * bob * 0.17
      feet[i].position.z = q * 0.165 * motion
      feet[i].rotation.x = -q * 0.72 * motion
      arms[i].rotation.x = q * 0.873 * motion - 0.3 - win * 1.98
      arms[i].rotation.z = s * (0.15 + win * 0.55)
      for (let j = 0; j < 5; j++) {
        const joint = scarf[i][j]
        joint.rotation.x =
          (j === 0 ? -0.315 + 0.43 * motion : -0.096 + 0.072 * motion) +
          Math.sin(time * (3 + motion * 9) - j * 0.86 + i) * 0.14
        joint.rotation.y = Math.sin(time * 3.1 - j * 0.5) * 0.084
      }
    }
  }
  return { root, pose }
}
