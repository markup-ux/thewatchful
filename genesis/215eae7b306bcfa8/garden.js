// Local metres. The turf is 25 mm above the courtyard. Batch by motion
// rather than by plant, including every blade of grass in the ground mesh.
export function garden(T) {
  const root = new T.Group()
  root.name = 'Celestial Gate • spring garden'
  const {PI, cos, sin, exp, sqrt, abs, min, max} = Math, tau = PI * 2
  const matte = new T.MeshStandardMaterial({vertexColors:true, side:T.DoubleSide, roughness:.84})
  const light = new T.MeshBasicMaterial({vertexColors:true, side:T.DoubleSide})
  const gold = 0xf7c162, bronze = 0x975329, pearl = 0xffefce, jade = 0x104445
  const greens = [0x36946a,0x65b64f,0x89be53,0x2c957e,0x8fcb68,0x5aca93]
  let seed = 38741
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296)
  const pick = palette => palette[Math.floor(random()*palette.length)]
  const colors = new Map()
  const pos = [], rgb = [], indices = []
  function v(x,y,z,tint,shade=1) {
    if (!colors.has(tint)) colors.set(tint,new T.Color(tint))
    const c = colors.get(tint)
    rgb.push(c.r*shade,c.g*shade,c.b*shade)
    pos.push(x,y,z)
    return pos.length/3-1
  }
  function quad(a,b,c,d) { indices.push(a,b,c,c,d,a) }
  function batch(name,material=matte) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3))
    geo.setAttribute('color',new T.BufferAttribute(new Float32Array(rgb),3))
    geo.setIndex(indices.slice())
    if (material===matte) geo.computeVertexNormals()
    const mesh = new T.Mesh(geo,material)
    mesh.receiveShadow = material===matte
    mesh.name = name
    root.add(mesh)
    pos.length = rgb.length = indices.length = 0
    return mesh
  }

  // Unbroken elliptical strips, from the inner edge to the outer edge.
  function ring(x,z,w,d,steps,profile) {
    let last
    for (const [radius,y,color] of profile) {
      const row = pos.length/3
      for (let i=0;i<steps;i++) {
        const a = i*tau/steps
        v(x+radius*w*cos(a), y, z+radius*d*sin(a), color)
        const j = (i+1)%steps
        if (last!==undefined) quad(last+i,last+j,row+j,row+i)
      }
      last = row
    }
  }
  function diamond(x,y,z,w,h,c) {
    const a=v(x,y+h,z,c,1.4), b=v(x,y-h,z,c,.6)
    const row = pos.length/3
    for (let i=0;i<6;i++) {
      v(x+w*cos(i*PI/3),y,z+w*sin(i*PI/3),c)
      const p = row+i, q = row+(i+1)%6
      indices.push(a,q,p,b,p,q)
    }
  }
  function leaf(x,y,z,a,r,h,w,c) {
    const dx = cos(a), dz = sin(a), X = x+dx*r*.54, Z = z+dz*r*.54
    const base = v(x,y,z,c,.28), tip = v(x+dx*r,y+h,z+dz*r,c,1.12)
    const left = v(X-w*dz,y+h*.78,Z+w*dx,c)
    const right = v(X+w*dz,y+h*.78,Z-w*dx,c,.72)
    const fold = v(X,y+h*.78+w*.54,Z,c,1.25)
    quad(base,left,tip,fold)
    quad(base,fold,tip,right)
  }
  function rosette(x,z,size) {
    for (let i=0;i<8;i++) {
      const r = .34+random()*.7
      leaf(x,.023,z,i*2.4+random()*.4,size*r,size*(1.26-r*.83),size*.18,pick(greens))
    }
  }
  function flower(x,y,z,r,petals,col,tip) {
    const center = v(x,y,z,col,.8), start = random()*tau
    for (let i=0;i<petals;i++) {
      const a = start+i*tau/petals, w = PI/petals
      const petal = (p,t,h,c) => v(x+r*p*cos(a+t),y+r*(h-.45*p*sin(a)),z+r*p*sin(a+t),c)
      const left = petal(.78,-w,.3,col)
      const right = petal(.78,w,.3,col)
      const high = petal(1,0,.53,tip)
      const fold = petal(.61,0,.09,col)
      quad(center,left,high,fold)
      quad(center,fold,high,right)
    }
    diamond(x,y+r*.14,z,r*.26,r*.21,0xffda50)
  }
  function stem(x,z,h,r,dx=0) {
    for (let i=0;i<3;i++) {
      const a = i*tau/3, b = a+tau/3
      const node = (t,s) => v(x+dx*t+r*cos(s),.022+t*h,z+r*sin(s),0x64a64e,.4+t*.6)
      quad(node(0,a),node(1,a),node(1,b),node(0,b))
    }
  }

  // The light path across the lawn leaves the animals legible in shadow.
  const W=4, D=2.15, ground=.025
  const lawn = [0x76b257,0x87ba60,0x64aa5a,0x6eb76b,0x60a969]
  const hub = v(0,ground,0,0x73b564)
  let last
  for (let row=1;row<=17;row++) {
    const base = pos.length/3
    for (let i=0;i<96;i++) {
      const a = i*tau/96+(row%2)*.032, r = row/17*.955, x = cos(a)*W*r, z = sin(a)*D*r
      const nearRoot = ((abs(x)-2.55)**2+(z+.55)**2)<.57 || (x*x+(z+1.05)**2)<.87
      v(x,ground,z,pick(lawn),nearRoot ? .26 : max(.3,1-(r-.58)*1.55))
      const j=(i+1)%96
      if (row===1) indices.push(hub,base+j,base+i)
      else quad(last+i,last+j,base+j,base+i)
    }
    last=base
  }
  ring(0,0,W,D,128,[
    [.949,.024,bronze],[.953,.08,gold],[.957,.091,pearl],[.97,.091,pearl],
    [.973,.091,gold],[.975,.091,jade],[.99,.091,jade],[.992,.091,gold],
    [.995,.086,pearl],[1,.063,0xd7b884],[1,.01,bronze],[.99,-.055,0x683c21]
  ])
  for (let i=0;i<64;i++) {
    const a=i*tau/64, u=cos(a), w=sin(a)
    const mark = (r,k) => v(W*(r*u-k*w),.093,D*(r*w+k*u),gold)
    const length=i%4?.005:.022
    quad(mark(.973,0),mark(.982,length),mark(.992,0),mark(.982,-length))
  }

  // Fine bent grass. Keep only short blades around the hares' feet.
  for (let i=0;i<2400;i++) {
    const a=random()*tau, r=sqrt(random())*.94
    const x=W*r*cos(a), z=D*r*sin(a)
    if (x*x+((z+1.05)*1.48)**2<.92) continue
    const lush = r>.72 || (z<-.52 && abs(x)>1)
    const size = lush ? .09+.12*random() : .021+.035*random()
    const width = lush ? .016 : .009
    for (let j=0;j<3;j++) {
      const t=a+j*2.4, c=pick(lush?greens:lawn), h=size*(.54+random()*.55)
      const p = v(x-width,.022,z,c,.64), q=v(x+width,.022,z,c,.84)
      const tip = v(x+cos(t)*h*.7,ground+h,z-h*(.71+.34*sin(t)),c,1.42)
      indices.push(p,tip,q)
    }
  }
  for (let i=0;i<115;i++) {
    const a=i*tau/115, r=.78+random()*.12
    const x=W*r*cos(a), z=D*r*sin(a), rear = z<.4
    const h=(rear ? .18 : .09)*(1+.97*random())
    rosette(x,z,h)
    if (i%3===0) continue
    const color = pick([0xffb4a1,0xfff5c5,0xfdf5de,0xff8fa9,0x8dbbff])
    for (let j=0;j<3;j++) {
      const s=h*(.79+.62*random()), X=x+.13*cos(j*2.4), Z=z+.1*sin(j*2.4)
      stem(X,Z,s,.006)
      flower(X,s+.022,Z,.031+.12*s,5,color,0xfff9de)
    }
  }
  for (const side of [-1,1]) {
    for (let i=0;i<15;i++) {
      const a=i*2.4, r=.65*sqrt(i/15)
      rosette(side*(2.55+r*cos(a)),-.55+r*sin(a),.25+random()*.25)
    }
    // A few low buds retain the identity of a patch between harvests.
    for (let i=0;i<14;i++) {
      const a=i*2.4, r=.69*sqrt(i/14), h=.29+.055*sin(3.57*i)
      const x=side*(2.55+r*cos(a)), z=-.55+r*sin(a)
      stem(x,z,h,.008)
      diamond(x,h+.03,z,.044,.082,side<0 ? 0xaf8bfa : 0xffac34)
      diamond(x,h+.082,z,.028,.041,side<0 ? 0xe6c6ff : 0xffdf88)
    }
    for (let i=0;i<8;i++) {
      rosette(side*(1.19+.055*cos(i)), -1.56+i*.115, .18+.14*random())
    }
  }
  batch('Meadow • daisies and gilt edging')

  // A dry carved basin and a crescent behind the spring.
  const poolZ=-1.05
  ring(0,poolZ,.99,.65,64,[
    [0,.04,0x7a533f],[.63,.042,0xa9875b],[.79,.087,0xcaaf86],
    [.87,.16,0xffdfa4],[.9,.168,gold],[.93,.168,pearl],
    [.96,.166,gold],[.961,.15,bronze],[.964,.117,jade],[1,.08,gold],[1,.02,bronze]
  ])
  const moonZ=-1.52
  ring(0,moonZ,.46,.22,32,[[0,.225,0xddac56],[.58,.225,gold],[.74,.2,jade],[.92,.147,pearl],[1,.08,bronze]])
  let prev
  for (let i=0;i<=48;i++) {
    const t=i/48, a=-PI*.74+t*PI*1.48, s=sin(PI*t)
    const beam = (r,d,c) => v(r*sin(a),.8-r*cos(a),moonZ+d,c)
    const next = [
      beam(.58,0,gold),beam(.58-.074*s,.09*s,pearl),
      beam(.58-.16*s,0,0xeb942e),beam(.58-.074*s,-.09*s,bronze)
    ]
    if (prev) for (let j=0;j<4;j++) quad(prev[j],next[j],next[(j+1)%4],prev[(j+1)%4])
    prev=next
  }
  for (const side of [-1,1]) diamond(side*.424,1.212,moonZ,.046,.095,gold)
  for (let i=-1;i<=1;i++) diamond(i*.25,.152,-.44-abs(i)*.021,.056,.056,jade)
  batch('Moonwell • carved sandstone and bronze')
  const levels = [-1,0,1].map(i=>{
    diamond(i*.25,.152,-.439-abs(i)*.021,.059,.059,0x93ffff)
    return batch('Moonwell • water mark',light)
  })
  ring(0,0,.85,.555,64,[[0,0,0x056b86],[.55,0,0x159fba],[.9,0,0x50ded4],[1,0,0xd4fff4]])
  const pool = batch('Moonwell • turquoise spring',light)
  for (let i=0;i<14;i++) {
    const r=.18+.74*random(), a=random()*tau
    for (let j=0;j<7;j++) {
      const edge = (step,d) => v((r+d)*cos(a+step*.031),.005,(r+d)*sin(a+step*.031),0xb3fcff)
      quad(edge(j,0),edge(j+1,0),edge(j+1,.014),edge(j,.014))
    }
  }
  const ripples = batch('Moonwell • ripples',light)
  ring(0,0,1,1,10,[[0,-.156,0xedffff],[.106,-.121,0x7dfaff],[.148,-.045,0x1884c9],[.124,.031,0x30cafd],[0,.26,0xc0ffff]])
  const drop = batch('Moonwell • suspended droplet',light)
  for (let j=0;j<17;j++) {
    const t = j/17
    diamond(.022*sin(j),.48*t,.024*cos(j),.009+.01*random(),.022,0xafffff)
  }
  const spray = batch('Moonwell • spray',light)

  // Each harvest removes one cluster. The basal foliage always survives.
  const plants = []
  for (const kind of ['sky','reed']) for (let level=1;level<=2;level++) {
    const sky=kind==='sky', side=sky?-1:1
    for (let j=0;j<(sky?12:17);j++) {
      const a=j*2.4, r=.35*sqrt(j/17)
      const x=r*cos(a), z=r*sin(a), dx=.15*cos(a)
      const h=(sky ? .86 : .97)*(.74+.38*random()-r*.72)
      stem(x,z,h,.012,dx)
      for (let k=0;k<3;k++) {
        const t=.12+.16*k
        leaf(x+dx*t,h*t,z,a+2.4*k,.21,sky ? .15 : .38,sky ? .089 : .041,sky?0x3eb587:0xb4ba38)
      }
      if (sky) {
        const color = pick([0x783de2,0xa862ff,0x6b46ff])
        flower(x+dx,h+.022,z,.128+random()*.061,5,color,0xd7a0ff)
        flower(x+dx,h+.064,z,.089,4,0x9165ff,0xf8edff)
      } else {
        for (let k=0;k<8;k++) {
          const y=h-.172+k*.034, s=k%2?1:-1
          const tint = k>4 ? 0xffdd65:k>1 ? 0xff9f28:0xe57213
          diamond(x+dx*(y/h)+s*.021,y,z,.045-k*.0028,.072,tint)
        }
        diamond(x+dx*1.14,h+.106,z,.017,.079,0xfff6a4)
      }
    }
    const mesh = batch(sky?'Sky clover':'Sun reeds')
    mesh.position.set((2.55+(level===1?-.24:.24))*side,ground,-.55)
    plants.push({mesh,level,kind})
  }
  for (let j=0;j<46;j++) {
    const x=(j%2?1:-1)*(.48+random()*2.86), y=.17+random()*.85, z=-.95+random()*.85
    const r=.007+.016*random()
    diamond(x,y,z,r,r*2.4,j%3?0xfff7b2:0xd3ffff)
  }
  const sparks = batch('Pollen • drifting lights',light)
  let fill, first=true
  function update(dt,time,state) {
    const ease = first ? 1 : 1-exp(-dt*6)
    fill = first ? state.water : fill + (state.water-fill)*ease
    pool.visible = ripples.visible = fill>.025
    const size=.67+.11*fill
    pool.scale.set(size,1,size)
    pool.position.set(0,.053+fill*.033,poolZ)
    ripples.position.copy(pool.position)
    ripples.scale.set(size*.85,1,size*.555)
    // Rotate the reflections inside the same ellipse as the water.
    ripples.rotation.y = .098*sin(time*1.97)
    drop.visible = spray.visible = pool.visible
    drop.position.set(0,.82+sin(time*2.27)*.044,moonZ)
    drop.scale.setScalar(.54+.15*fill)
    drop.rotation.y = time
    spray.position.set(0,pool.position.y,moonZ+.14)
    spray.scale.y = .92+.11*sin(time*7)
    for (let i=0;i<levels.length;i++) levels[i].visible = fill>i+.5
    for (let i=0;i<plants.length;i++) {
      const {mesh,kind,level}=plants[i]
      const growth=state[kind]>=level?1:0
      const size=mesh.scale.x+(growth-mesh.scale.x)*ease
      mesh.visible=size>.01
      mesh.scale.setScalar(size)
      mesh.rotation.z=.047*sin(time*1.64+i*1.7)
    }
    sparks.visible = !state.rain && (state.sky+state.reed>0 || fill>1)
    sparks.position.set(.063*sin(time*1.8),.108*sin(time*1.24),.04*cos(time*2))
    first=false
  }
  return {root,update}
}
