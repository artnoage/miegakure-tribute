import * as T from 'three'
import { mix } from './world.js'
import { random } from './geometry.js'

export const waterY = -0.895
const common = `
  uniform sampler2D silk;
  float noise(vec2 p) {return texture2D(silk,p/256.).r;}
  float clouds(vec2 p) {
    mat2 rot=mat2(1.7,-1.47,1.47,1.7);
    float n=.5*noise(p);
    p=rot*p; n+=.25*noise(p);
    p=rot*p; n+=.12*noise(p);
    p=rot*p; n+=.07*noise(p);
    p=rot*p; n+=.04*noise(p);
    return n;
  }
`
function texture() {
  const data = new Uint8Array(256 * 256)
  const rand = random(8244)
  for (let i = 0; i < data.length; i++) data[i] = rand() * 256
  const tex = new T.DataTexture(data, 256, 256, T.RedFormat)
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.needsUpdate = true
  return tex
}

function lake(env) {
  const geo = new T.PlaneGeometry(150, 150)
  geo.rotateX(-Math.PI / 2)
  const shader = new T.ShaderMaterial({
    uniforms: env,
    vertexShader: `
      varying vec3 vWorld;
      varying vec2 vScreen;
      void main(){
        vWorld=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
        vScreen=gl_Position.xy*.5+.5;
      }`,
    fragmentShader: `
      varying vec2 vScreen;
      varying vec3 vWorld;
      uniform sampler2D reflection;
      uniform float time;
      uniform float night;
      uniform float dawn;
      uniform float aspect;
      uniform float turn;
      uniform float ferry;
      uniform float dusk;
      uniform float cosmos;
      uniform float season;
      uniform vec2 boat;
      uniform vec3 hare;
      ${common}
      void main(){
        vec2 uv=vScreen;
        vec2 p=vWorld.xz;
        // The turning plane pivots on the hare. Its reflection leaves
        // a moving pair of ripples centered on the same point.
        float sweep=sin(3.14159265*turn);
        float d=length(p-hare.xz)-turn*9.8;
        float ring=sweep*exp(-abs(d)*1.83);
        vec2 s=vec2(uv.x*aspect,uv.y);
        float t=time*.36;
        float mist=clouds(p*.41+vec2(.09*t,.024*t));
        float haze=clouds(vec2(p.x*.15,p.y*.16)-vec2(.13*t,.003*t));
        float ripple=noise(s*vec2(32.,288.)+vec2(t,-2.*t)+noise(p*1.6));
        float wave=noise(s*vec2(17.,120.)+vec2(t,t));
        float wave2=noise(s*vec2(10.,75.)+vec2(-1.6*t,t*.7)-ripple*.29);
        vec2 drift=(vec2(wave, ripple*.52+wave2*.48)-.5)*vec2(.008,.04);
        drift.y+=ring*sin(17.*d)*.019;
        vec2 base=s*(.87+.03*haze);
        float vapor=clouds(base*vec2(4.,8.)+vec2(0.,-.13*t)+drift*4.);
        float foam=smoothstep(.43,.85,vapor*.8+.2*mist);
        float sky=clamp(uv.y*.87-.07+haze*.46+(wave2-.5)*.032,0.,1.);
        vec3 low=mix(vec3(.073,.406,.441),vec3(.39,.47,.44),dawn);
        vec3 high=mix(vec3(1.,.865,.601),vec3(1.,.66,.47),dawn);
        low=mix(low,vec3(.018,.085,.16),night);
        high=mix(high,vec3(.25,.55,.68),night);
        vec3 lake=mix(low,high,sky);
        lake=mix(lake,vec3(.135,.594,.567)*(1.-.73*night),.54*(1.-abs(uv.y-.34)*2.)*(1.-dawn*.6));
        lake=mix(lake,mix(vec3(.095,.29,.45),vec3(.85,.899,1.),sky),.53*turn);
        lake=mix(lake,mix(vec3(.99,.994,.88),vec3(.295,.605,.765),night),min(.68,foam*.93)+.087*mist);
        lake*=.9+.14*haze+.043*ripple+.049*wave;
        float sun=length(vec2((uv.x-.687)*aspect,(uv.y-.9)*.53));
        lake+=vec3(.36,.237,.136)*(1.-night)*exp(-sun*4.3);
        float sparkle=smoothstep(.705,.93,.49*ripple+.32*wave+.19*wave2);
        lake+=vec3(1.,.91,.73)*sparkle*(.31+2.*exp(-sun*7.))*(1.-.78*night);
        if (season!=0.) {
          float fall=max(0.,season),bud=max(0.,-season);
          vec3 warm=mix(vec3(.185,.347,.355),vec3(1.,.581,.194),sky);
          vec3 spring=mix(vec3(.128,.559,.676),vec3(1.,.633,.645),sky);
          vec3 seasonLake=mix(spring,warm,fall);
          seasonLake=mix(seasonLake,vec3(1.,.899,.693),.71*foam);
          seasonLake+=sun*.008+sparkle*vec3(.76,.696,.49)+.084*(wave2-.5);
          lake=mix(lake,seasonLake,.874*(fall+bud));
        }
        if(dusk>.5){
          // A band of apricot light reflects beyond the lantern bank.
          vec3 horizon=mix(vec3(.128,.067,.233), vec3(.064,.12,.246),turn);
          vec3 inlet=mix(vec3(.01,.057,.091),vec3(.009,.027,.087),turn);
          float height=smoothstep(.04,1.14,uv.y+.23*(haze-.45));
          float tint=exp(-abs(uv.x-.683)*4.34);
          lake=mix(inlet,horizon,height);
          lake+=tint*vec3(.84,.24,.122)*pow(height,2.38);
          lake+=mix(vec3(.04,.132,.179),vec3(.012,.178,.254),turn)*
            (.079+.68*foam)*(.53+mist+.32*wave2);
          float path=abs((uv.x-.683)*aspect+.038*(wave-.45)+.062*(ripple-.5));
          float streak=smoothstep(.574,.882,ripple*.53+wave*.32+wave2*.15);
          lake+=vec3(.96,.447,.136)*streak*exp(-path*9.3)*height;
          lake+=vec3(.614,.536,.667)*sparkle*(.39+height*.92);
        }
        if(ferry>.5){
          // A hanging moon reflected in the ripples. Use screen space for
          // the distant sky and world space for the luminous current.
          float tall=1.-smoothstep(.75,1.25,aspect);
          vec2 center=mix(vec2(.444,.875),vec2(.322,.782),tall);
          center.y-=.088*(1.-abs(2.*tall-1.));
          vec2 offset=(uv-center)*vec2(aspect,1.);
          float stripe=abs(offset.x+(wave-.5)*.045+(ripple-.5)*.077);
          vec2 moon=(offset+drift*vec2(1.25,.42))*(1.+.47*tall);
          float rad=length(moon);
          float glow=exp(-5.4*rad);
          float upper=smoothstep(.22,1.12,uv.y+.29*(haze-.45));
          vec3 horizon=mix(vec3(.237,.086,.237),vec3(.047,.105,.281),turn);
          horizon=mix(horizon,vec3(.061,.237,.297),night*.8);
          horizon=mix(horizon,vec3(.62,.163,.157),dawn*.63);
          vec3 deep=mix(vec3(.007,.026,.076),vec3(.01,.085,.116),night);
          lake=mix(deep,horizon,upper);
          lake+=vec3(.04,.046,.16)*(.31*mist+.47*foam+wave*.11-0.18);
          lake+=mix(vec3(.11,.34,.61),vec3(.173,.21,.53),turn)*
              (.078+.49*foam)*(.28+mist);
          lake+=vec3(.83,.434,.196)*glow*glow;
          vec3 disk=mix(vec3(1.,.693,.321),vec3(1.1,.94,.674),.46*haze+.46*mist+.24*ripple);
          lake=mix(lake,disk,1.-smoothstep(.066,.070,rad));
          float streak=smoothstep(.54,.91,ripple*.53+wave*.32+wave2*.15);
          lake+=vec3(1.,.624,.252)*streak*exp(-stripe*14.)*smoothstep(.05,.81,uv.y);
          lake+=sparkle*vec3(.47,.676,.82)*(.25+.86*glow);
          float path=abs(p.x+.065*(wave-.5));
          float edge=1.-smoothstep(5.31,5.51,abs(p.y));
          lake+=vec3(.014,.19,.228)*exp(-path*1.35)*(.32+.68*mist)*edge;
          lake+=vec3(.047,.23,.27)*exp(-length(p-boat)*1.32);
        }
        if(cosmos>.5){
          // A distant starfield below the ripples. Three curtains drift
          // independently in the reflected sky as the slice turns.
          vec2 pos=s+drift*.38;
          float cloud=clouds(pos*vec2(4.,7.)+vec2(.033*t,0.));
          float edge=uv.y+.17*uv.x+.14*cloud-.64;
          lake=mix(vec3(.006,.009,.048),vec3(.039,.042,.192),.39*sky+.63*cloud);
          lake+=vec3(.129,.018,.162)*exp(-abs(edge+.31)*5.)*(.25+foam);
          for(int i=0;i<3;i++){
            float id=float(i);
            float ray=pos.x*3.79+.41*id-.29*t;
            float wavefront=.075*sin(ray+turn)+.038*sin(ray*2.7+.17*t+id);
            float arc=edge-.17*id-wavefront;
            float ribbon=exp(-abs(arc)*mix(12.,44.,step(arc,0.)));
            float pleat=noise(vec2(78.*pos.x+sin(7.*pos.y)+t+id*8.,2.*pos.y));
            lake+=mix(vec3(.009,.294,.31),vec3(.096,.097,.347),id*.5)
                   *ribbon*(.26+.26*pleat+.83*foam)*(.57+.36*sin(ray+.4));
          }
          vec2 grid=pos*47.;
          vec2 id=floor(grid);
          float prob=noise(id*2.5);
          float star=length(fract(grid)-.19-.62*vec2(noise(id),noise(id+91.)));
          float glint=1.-smoothstep(.0,.105,star);
          lake+=vec3(.91,.929,1.)*glint*step(.793,prob)*(.7+.3*sin(5.*t+id.x*71.));
          lake+=vec3(.09,.132,.234)*sparkle;
          lake+=vec3(.018,.19,.207)*exp(-length(p-hare.xz)*.771)*(.4+wave);
          ring=0.;
        }
        // A second camera sees the garden from below the water plane.
        vec2 ruv=vec2(1.-uv.x,uv.y)+drift;
        vec4 reflected=texture2D(reflection,ruv);
        float amount=mix(.41,.69,mist);
        lake=lake*(1.-amount*reflected.a)+reflected.rgb*amount;
        lake+=ring*vec3(.71,.61,.27)*pow(max(0.,cos(15.*d+wave)),4.);
        lake-=mix(.042,.021,ferry)*dot(uv-.5,uv-.5)*(1.-cosmos);
        gl_FragColor=vec4(lake,1.);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(geo, shader)
  mesh.position.y = waterY
  mesh.receiveShadow = false
  return mesh
}

// A subtle mottled color on each facet keeps large cut surfaces legible.
// The pixels of the lake, moss and stone share the same noise field.
function painted(env) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.silk = env.silk
    shader.vertexShader =
      'varying vec3 worldPos;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      worldPos = (modelMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>`,
      )
    shader.fragmentShader =
      common +
      '\nvarying vec3 worldPos;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        vec2 p = worldPos.xz + worldPos.y*vec2(.83,1.42);
        float n=noise(p*67.);
        float f=clouds(p*2.7);
        float grain=noise(p*183.);
        float m=smoothstep(.03,.25,diffuseColor.g - diffuseColor.b*1.1);
        diffuseColor.rgb *= 1.+(.5-f)*(.39+m*.41)+(n-.5)*(.15+m*.15)+(grain-.5)*.08;
        diffuseColor.rgb *= mix(.47,1.,smoothstep(-.86,-.11,worldPos.y));
        diffuseColor.rgb+=vec3(.011,.013,.012);
      `,
      )
  }
  return mat
}

export function renderer(canvas) {
  const gl = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  gl.shadowMap.enabled = true
  gl.shadowMap.type = T.PCFShadowMap
  gl.shadowMap.autoUpdate = false
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 95)
  const mirror = camera.clone()
  const target = new T.WebGLRenderTarget(1, 1)
  const env = {
    hare: { value: new T.Vector3() },
    turn: { value: 0 },
    ferry: { value: 0 },
    dusk: { value: 0 },
    cosmos: { value: 0 },
    season: { value: 0 },
    boat: { value: new T.Vector2() },
    silk: { value: texture() },
    time: { value: 0 },
    reflection: { value: target.texture },
    aspect: { value: 1 },
    night: { value: 0 },
    dawn: { value: 0 },
  }
  const lakeMesh = lake(env)
  scene.add(lakeMesh)
  const earth = painted(env)
  const paint = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide })
  ;[earth, paint].forEach((m) => cutaway(m, env))
  const lit = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const hemi = new T.HemisphereLight(0xfff5ec, 0xffd5c6, 1.46)
  const sun = new T.DirectionalLight(0xffedc9, 2.38)
  sun.position.set(-5.3, 8, -3.8)
  sun.castShadow = true
  const compact = matchMedia('(pointer:coarse)').matches || gl.capabilities.maxTextureSize < 8192
  const shadowSize = compact ? 1280 : 2048
  sun.shadow.mapSize.set(shadowSize, shadowSize)
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.1, far: 30 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.radius = 3
  sun.shadow.bias = -0.00043
  const rim = new T.DirectionalLight(0xfff5da, 0.86)
  rim.position.set(1, 4, -5.5)
  scene.add(hemi, sun, rim)
  const temp = new T.Color(),
    light = new T.Color(0xffedc9),
    sky = new T.Color(0xfff5ec)
  const nightLight = new T.Color(0x9fe5ff),
    nightSky = new T.Color(0x9fbeec)
  const focus = new T.Vector3(),
    clip = [new T.Plane(new T.Vector3(0, 1, 0), -waterY)]
  mirror.up.set(0, -1, 0)
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    const ratio = Math.min(2, window.devicePixelRatio, Math.sqrt((compact ? 1.95e6 : 4.5e6) / (w * h)))
    env.aspect.value = w / h
    gl.setPixelRatio(ratio)
    gl.setSize(w, h, false)
    const p = Math.min(1, ratio, 0.56 * ratio, 1200 / w)
    target.setSize(Math.ceil(w * p), Math.ceil(h * p))
  }
  resize()
  window.addEventListener('resize', resize)
  function draw(view, time, night = 0, dawn = 0) {
    const { x, y, z, az, pitch, size } = view
    const aspect = env.aspect.value
    env.time.value = time
    env.night.value = night
    env.dawn.value = dawn
    hemi.color.lerpColors(sky, nightSky, night)
    hemi.intensity = mix(1.48, 1.17, night)
    sun.color.lerpColors(light, nightLight, night)
    sun.intensity = 2.38 - night * 0.87
    rim.color.copy(temp.setHex(0xfff1d3)).lerp(nightLight, night)
    if (env.cosmos.value) {
      hemi.color.setHex(0xb9c7ff)
      hemi.groundColor.setHex(0xff9f6b)
      hemi.intensity = 1.55
      sun.color.setHex(0xffddaa)
      sun.intensity = 2.28
      rim.color.setHex(0x9ecfff)
      rim.intensity = 1.61
    } else if (env.dusk.value) {
      hemi.color.setHex(0xe4ddff)
      hemi.groundColor.setHex(0xffc59e)
      hemi.intensity = 1.282
      sun.color.setHex(0xffcd95)
      sun.intensity = 2.141
      rim.color.setHex(0xffb77e)
      rim.intensity = 1.38
    } else if (env.ferry.value) {
      hemi.color.setHex(0xc0cafa)
      hemi.groundColor.setHex(0xffad83)
      hemi.intensity = 1.48
      sun.color.setHex(0xffdbac)
      sun.intensity = 2.04
      rim.color.setHex(0xb6d4ff)
      rim.intensity = 1.21
    } else {
      hemi.groundColor.setHex(0xffd5c6)
      rim.intensity = 0.86
    }
    const dh = size * 0.5,
      dw = dh * aspect
    const d = Math.cos(pitch) * 30
    camera.position.set(x + Math.sin(az) * d, y + Math.sin(pitch) * 30, z + Math.cos(az) * d)
    focus.set(x, y, z)
    camera.lookAt(focus)
    mirror.position.copy(camera.position)
    mirror.position.y = 2 * waterY - camera.position.y
    mirror.lookAt(x, 2 * waterY - y, z)
    for (const cam of [camera, mirror]) {
      Object.assign(cam, { left: -dw, right: dw, top: dh, bottom: -dh })
      cam.updateProjectionMatrix()
    }
    lakeMesh.visible = false
    gl.clippingPlanes = clip
    gl.setRenderTarget(target)
    gl.shadowMap.needsUpdate = true
    gl.setClearColor(0x000000, 0)
    gl.render(scene, mirror)
    gl.clippingPlanes = []
    gl.setRenderTarget(null)
    lakeMesh.visible = true
    gl.render(scene, camera)
  }
  return { scene, gl, env, camera, paint, lit, earth, draw }
}

// Only mask pixels between the lens and the player. A dithered cutout
// preserves the cage silhouette and keeps the model visible behind leaves.
export function cutaway(mat, env) {
  const prior = mat.onBeforeCompile
  mat.customProgramCacheKey = () => prior.toString() + '-cutaway'
  mat.onBeforeCompile = (shader) => {
    prior.call(mat, shader)
    shader.uniforms.harePosition = env.hare
    shader.fragmentShader =
      'uniform vec3 harePosition;\n' +
      shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `
        #include <clipping_planes_fragment>
        vec3 rel = -vViewPosition - (viewMatrix*vec4(harePosition,1.)).xyz;
        if(rel.z>.18){
          float r=length(rel.xy*vec2(1.33,1.));
          float mask = smoothstep(.49,.816,r);
          float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          if(mask<dither*.98)discard;
        }
      `,
      )
  }
}
