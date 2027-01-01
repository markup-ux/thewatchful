// Cloud hare descendants share the island's skinning, fur and facial rig.
// Give each coat its own palette at mesh-build time. Woodland caches by T,
// keeping the parent animals' vertex colours and materials untouched.
const coats = new WeakMap()
function coat(T, sky) {
  if (!coats.has(T)) coats.set(T, new Map())
  const cache = coats.get(T)
  if (!cache.has(sky)) {
    const palette = new Map(sky ? [
      [0xf6e8dd,0xe1d6ff], [0xd8bfa7,0xab8bd7], [0x896652,0x6c559d],
      [0xfffdf6,0xfff8e2], [0x6a89a2,0x4cbded], [0xe6999c,0xf3a9bc],
      [0x68efdf,0x95e8ff]
    ] : [
      [0x868899,0x2e9991], [0x666476,0x14616b], [0x3d3648,0x163f54],
      [0xece4da,0xe5f9ce], [0x8779af,0xf9b341], [0xe6999c,0x8be2b3],
      [0x68efdf,0x65fff4], [0xffe89d,0xc4ff86]
    ])
    class CoatColor extends T.Color {
      constructor(tint) { super(palette.get(tint) ?? tint) }
    }
    cache.set(sky, Object.create(T, {Color:{value:CoatColor}}))
  }
  return cache.get(sky)
}

const {sin,cos,PI,min,max,exp} = Math

// Sweep a ridged, lenticular cross section along a curved shaft. All the
// barbs, primaries and coverts on one moving part share a single draw call.
function plumage(T, build) {
  const points = [], colours = [], triangles = []
  const up = [0,1,0], front = [0,0,1]
  function plume(start, control, end, width, from, to, normal = up, depth = .20, stripe = true) {
    const a = new T.Vector3(...start), b = new T.Vector3(...control), c = new T.Vector3(...end)
    const pole = new T.Vector3(...normal)
    const low = new T.Color(from), high = new T.Color(to), glint = new T.Color(0xffeba9)
    const steps = 12, sides = 12
    for (let i = 0; i <= steps; ++i) {
      const t = i/steps, u = 1-t
      const centre = a.clone().multiplyScalar(u*u).addScaledVector(b,2*u*t).addScaledVector(c,t*t)
      const axis = b.clone().sub(a).multiplyScalar(u).addScaledVector(c.clone().sub(b),t).normalize()
      const side = axis.clone().cross(pole).normalize()
      const lift = side.clone().cross(axis).normalize()
      const radius = width*sin(PI*t)**.67
      const base = low.clone().lerp(high,t*t)
      for (let j = 0; j < sides; ++j) {
        const angle = j*2*PI/sides
        const ridge = stripe && (j===3 || j===9)
        const p = centre.clone().addScaledVector(side,radius*cos(angle))
          .addScaledVector(lift,radius*depth*sin(angle)*(ridge ? 1.45 : 1))
        const tint = base.clone().multiplyScalar(.69+.31*Math.abs(sin(angle)))
        if (ridge) tint.lerp(glint,.46)
        points.push(p.x,p.y,p.z)
        colours.push(tint.r,tint.g,tint.b)
        if (i) {
          const k = points.length/3-1, l = j===sides-1 ? k-j : k+1
          triangles.push(k-sides,l,l-sides,l,k-sides,k)
        }
      }
    }
  }
  function lily(x,y,z,r) {
    for (let i=0;i<10;++i) {
      const angle=i*PI/5, dx=r*cos(angle), dz=r*sin(angle)
      const h=i%2 ? .93 : .44
      plume([x,y,z],[x+dx*.7,y,z+dz*.7],[x+dx,y+r*h,z+dz],r*.29,0xffd270,0xfff8ef)
    }
    plume([x,y,z],[x,y+r*.4,z],[x,y+r*.75,z],r*.33,0xf79520,0xffef79,front,1,false)
  }
  build(plume,lily,front)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(points),3))
  geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(colours),3))
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  return geometry
}

function shoulder(plume) {
  for (let i=0;i<8;++i) {
    const f=i/7
    plume([0,0,0],[.14,.13,.055-.08*f],[.287-.21*f,.079,-.016-.208*f],
      .046,0x8e73bf,0xecdafa)
  }
  for (let row=0;row<2;++row) for (let i=0;i<6;++i) {
    const f=i/5
    plume([.005,.002,.003],[.095,.137,.075-.06*f],
      [.244-.176*f-.049*row,.115-.008*f+.008*row,.047-.19*f+.069*row],
      .038,0xc4b0f1,row ? 0xfff8df : 0xdbefff)
  }
}

function primaries(plume) {
  for (let i=0;i<9;++i) {
    const f=i/8
    plume([0,.013,0],[.248-.16*f,.042-.08*f,.088-.355*f],
      [.409-.308*f,-.013-.094*f,.013-.331*f],.041,
      0xdac8f5, i%2 ? 0x7158bb : 0x54adde)
  }
  for (let i=0;i<9;++i) {
    const f=i/8
    plume([-.076,.012,0],[.12-.075*f,.084,.092-.235*f],
      [.263-.224*f,.019-.052*f,.039-.246*f],.038,
      i%2 ? 0xfbdac8 : 0xc0b4f6,0xfffade)
  }
}

function rushes(plume,lily,front) {
  for (let i=-4;i<=4;++i) {
    const f=i/4, h=.24-.19*f*f
    plume([0,0,-.025],[f*.14,h,-.073],[f*.208,h,-.209+.137*f*f],
      .035,0x185762,i%2 ? 0x70dcab : 0xcddc60,front)
  }
  for (const side of [-1,1]) {
    for (let i=0;i<2;++i) {
      const x=side*(.073+i*.046), h=.263-i*.057
      plume([0,0,-.03],[x*.68,h*.6,-.067],[x,h,-.128],.008,0x327970,0xebdc76,front,1,false)
      plume([x*.94,h*.86,-.111],[x,h,-.128],[x*1.1,h*1.2,-.154],
        .02,0xcb662e,0xffca52,front,1,false)
    }
  }
  lily(0,.064,-.076,.085)
}

function sprig(plume,lily,front) {
  for (let i=0;i<4;++i) {
    plume([0,0,0],[.051,.083,.001],[.093-i*.024,.046+i*.041,-.036],
      .019,0x167574,0xb8ef91,front)
  }
  lily(.029,.009,.008,.05)
}

function crest(plume,lily,front) {
  for (let i=0;i<4;++i) {
    plume([0,0,0],[.04,.059,.008],[.112-.018*i,.044+.042*i,-.046],
      .019,0x9d7ed8,i%2 ? 0xfffbd9 : 0xb9eafd,front)
  }
}

export function offspring(T,woodland,id) {
  if (id!=='sky' && id!=='reed') throw new RangeError('Unknown Cloud hare descendant')
  const sky=id==='sky'
  const hare=woodland(coat(T,sky),'hare',sky ? 1 : 2)
  const root=hare.root
  root.name=sky ? 'Sky hare' : 'Reed hare'
  const joints=new Map()
  root.traverse(part=>{if (part.isBone) joints.set(part.name,part)})
  const bone=name=>joints.get(name)
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.66,side:T.DoubleSide})
  const parts=new Map()
  function attach(parent,build,x,y,z,side=1) {
    if (!parts.has(build)) parts.set(build,plumage(T,build))
    const mesh=new T.Mesh(parts.get(build),material)
    mesh.position.set(x,y,z)
    mesh.scale.x=side
    mesh.castShadow=mesh.receiveShadow=true
    parent.add(mesh)
    return mesh
  }
  const wings=[]
  // Ease out of the grounded stride into bent wrists and trailing feet in
  // flight. Each angle is relative to its parent, in the rig's sagittal plane.
  const flightPose=[]
  if (sky) for (const side of ['L','R']) {
    for (const [leg,angles] of [['fore',[.92,-2.04,1.66]],['hind',[.34,1.02,1.55]]]) {
      for (const [i,joint] of ['','Shin','Foot'].entries()) {
        flightPose.push([bone(leg+side+joint),angles[i]])
      }
    }
  }
  let fan,stem
  for (const sign of [-1,1]) {
    attach(bone('ear'+sign),sky ? crest : sprig,.023*sign,.009,.014,sign)
    if (sky) {
      const arm=attach(bone('body'),shoulder,sign*.091,.302,.039,sign)
      const hand=attach(arm,primaries,.229,.088,.009)
      wings.push({arm,hand,sign})
    }
  }
  if (!sky) {
    fan=attach(bone('tail'),rushes,0,.024,0)
    stem=attach(bone('jaw'),(plume,lily,front)=>{
      plume([-.214,.037,0],[0,-.044,0],[.214,.048,.023],.005,0xd89531,0xffecaf,front,1,false)
      plume([.09,.004,.009],[.164,.013,.011],[.204,.099,.012],.021,0x257b62,0xbed953,front)
    },0,.011,.087)
  }
  let spread=0, feed=0, lift=0, live=true
  function update(dt,time,mood='idle',speed=0) {
    if (!live) return
    const weave=!sky && mood==='weave', glide=sky && mood==='glide'
    const ease=1-exp(-min(.12,max(0,dt))*5)
    spread+=((glide ? 1 : min(1,speed*.85))-spread)*ease
    feed+=((mood==='forage'||weave ? 1 : 0)-feed)*ease
    lift+=((glide ? 1 : 0)-lift)*ease
    hare.update(dt,time,weave ? 'forage' : mood,speed*(1-lift))
    if (sky) {
      const beat=(1-lift)*sin(time*11)+lift*.29*sin(time*3.2)
      const tuck=1-spread
      for (const {arm,hand,sign} of wings) {
        arm.rotation.set(-.23*tuck,sign*tuck*(.86+.04*sin(time*1.8)),
          sign*(.154+.067*sin(time*2.65)+.31*beat*spread+.12*feed),'YZX')
        hand.rotation.set(-.13*tuck,.54*tuck,.17*tuck+.13*spread*sin(time*6.3),'YZX')
      }
      bone('body').rotation.x=-.09*lift
      for (const [joint,angle] of flightPose) joint.rotation.x+=(angle-joint.rotation.x)*lift
      for (const sign of [-1,1]) bone('ear'+sign).rotation.x-=.77*lift
    } else {
      fan.rotation.z=.08*sin(time*2.1)+.127*spread*sin(time*7.3)
      fan.rotation.x=.16*sin(time*2.7)-.12*feed
      stem.visible=weave
      if (weave) bone('head').rotation.y+=.43*sin(time*4.8)
    }
  }
  function dispose() {
    if (!live) return
    live=false
    hare.dispose()
    for (const geometry of parts.values()) geometry.dispose()
    material.dispose()
  }
  update(0,0)
  return {root,update,dispose}
}
