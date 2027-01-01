// The Third Bowl. All four pieces share a maker's mark and an ivory,
// brass and turquoise palette. Local +Z faces the reader. Units are metres.
export function relic(T,kind) {
  const root=new T.Group()
  root.name='The Third Bowl • '+kind
  const {PI,sin,cos,sqrt,hypot,max,abs}=Math, tau=2*PI
  const chalk=0xfff0cc, stone=0xdebf90, shadow=0x967454, brass=0xb57537, gold=0xffce64
  const verdigris=0x267978, glaze=0x1ab6ad, sea=0x9ef5de, ink=0x123746, wood=0x74402b
  const clay=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.64})
  const glass=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const colors=new Map(), p=[], rgb=[], ix=[]
  let seed=341
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  function vertex(x,y,z,c,s=1) {
    if(!colors.has(c))colors.set(c,new T.Color(c))
    const col=colors.get(c)
    rgb.push(s*col.r,s*col.g,s*col.b)
    p.push(x,y,z)
    return p.length/3-1
  }
  function quad(a,b,c,d){ix.push(a,b,c,a,c,d)}
  function mesh(name,mat=clay) {
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3))
    geo.setAttribute('color',new T.BufferAttribute(new Float32Array(rgb),3))
    geo.setIndex(ix.slice())
    if(mat!==glass)geo.computeVertexNormals()
    const obj=new T.Mesh(geo,mat)
    obj.receiveShadow=mat!==glass
    obj.name=name
    root.add(obj)
    p.length=rgb.length=ix.length=0
    return obj
  }
  function join(a,b,n) {
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      quad(a+i,b+i,b+j,a+j)
    }
  }
  // A turned profile accepts an optional chip depth at each point on the lip.
  function turn(x,y,z,rows,n=32,chip=null){
    let prev
    for(const [h,r,c] of rows) {
      const row=p.length/3
      for(let i=0;i<n;i++){
        const a=i*tau/n, cut=chip?chip(h,a):0
        vertex(x+(r-cut*.39)*cos(a),y+h-cut,z+(r-cut*.39)*sin(a),c)
      }
      if(prev!==undefined)join(prev,row,n)
      prev=row
    }
  }
  // A meridian of the armillary, or an arc of carved moulding.
  function hoop(x,y,z,r,w,c,tilt=0,yaw=0,start=0,end=tau) {
    const steps=max(4,Math.ceil((end-start)*max(2.25,10*sqrt(r)))), sides=6
    for(let i=0;i<=steps;i++){
      const a=start+(end-start)*i/steps, row=p.length/3
      for(let j=0;j<sides;j++){
        const b=j*tau/sides, d=r+w*cos(b), u=d*cos(a), v=d*sin(a), t=w*sin(b)
        const l=v*sin(tilt)+t*cos(tilt)
        vertex(x+u*cos(yaw)+l*sin(yaw),y+v*cos(tilt)-t*sin(tilt),z-u*sin(yaw)+l*cos(yaw),c)
      }
      if(i)join(row-sides,row,sides)
    }
  }
  function stem(a,b,r,s,c,n=7) {
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    const h=hypot(dx,dz),l=hypot(dx,dy,dz),u=h?dz/h:1,v=h?-dx/h:0
    const row=p.length/3
    for(const [point,width] of [[a,r],[b,s]]){
      for(let j=0;j<n;j++){
        const f=width*cos(tau*j/n),g=width*sin(tau*j/n)
        vertex(point[0]+u*f-v*dy*g/l,point[1]-h*g/l,point[2]+v*f+u*dy*g/l,c)
      }
    }
    join(row,row+n,n)
  }
  function gem(x,y,z,r,h,c){
    const top=vertex(x,y+h,z,c,1.5), base=vertex(x,y-h,z,c,.42), row=p.length/3
    for(let j=0;j<6;j++){
      vertex(x+r*cos(tau*j/6),y,z+r*sin(tau*j/6),c)
      const a=row+j,b=row+(j+1)%6
      ix.push(top,b,a,base,a,b)
    }
  }
  function star(x,y,z,r,c){
    const mid=vertex(x,y,z+.2*r,c,1.6), row=p.length/3
    for(let i=0;i<16;i++){
      const reach=r*(i%2 ? .23 : i%4 ? .54 : 1)
      vertex(x+reach*.79*cos(i*PI/8),y+reach*sin(i*PI/8),z,c)
      ix.push(mid,row+i,row+(i+1)%16)
    }
  }
  // Small oval or tint on a vertical face.
  function oval(x,y,z,rx,ry,c,n=20) {
    const mid=vertex(x,y,z,c), row=p.length/3
    for(let i=0;i<n;i++){
      vertex(x+rx*cos(tau*i/n),y+ry*sin(tau*i/n),z,c)
      ix.push(mid,row+i,row+(i+1)%n)
    }
  }
  function leaf(x,y,z,a,r,h,w,c) {
    const X=r*cos(a), Z=r*sin(a), side=w*cos(a), spread=w*sin(a)
    const base=vertex(x,y,z,c,.46), tip=vertex(x+X,y+h,z+Z,c,1.15)
    const u=x+X*.52, v=y+h*.58+w*.41, t=z+Z*.52
    const left=vertex(u-spread,v,t+side,c), right=vertex(u+spread,v,t-side,c,.7)
    const vein=vertex(u,v+w*.46,t,c,1.55)
    quad(base,left,tip,vein)
    quad(base,vein,tip,right)
  }
  const portions=[], lamps=[], rings=[]
  let mirror, reflection, travel=0, face, rainwater, markY, markZ, glintY
  function pear(x,y,z,r){
    const scale=r/.092
    turn(x,y,z,[[0,0,0xbd5714],[.012,.054,0xd8660d],[.043,.086,0xe88513],
      [.095,.092,0xffab14],[.136,.072,0xffc524],[.182,.039,0xffce35],
      [.215,.029,0xfcaf1b],[.223,0,0x9e4c0b]].map(([h,w,c])=>[h*scale,w*scale,c]),14)
    stem([x,y+.214*scale,z],[x+.022*scale,y+.28*scale,z],.008,.005,wood)
    leaf(x+.01*scale,y+.239*scale,z,.32,.098*scale,.021*scale,.036*scale,0x8ab529)
    for(let k=0;k<7;k++){
      const a=.12+k*.92
      gem(x+.09*scale*cos(a),y+(.08+.016*sin(7*a))*scale,z+.09*scale*sin(a),.003,.005,0xffeb8c)
    }
    portions.push(mesh('Amber pear '+(portions.length+1)))
  }
  // A shallow moulded base common to the orchard and both instruments.
  function foot(radius){
    turn(0,0,0,[[-.035,radius*.94,shadow],[.024,radius,stone],[.065,radius,chalk],
      [.082,radius*.94,gold],[.099,radius*.91,ink],[.129,radius*.91,verdigris],
      [.14,radius*.89,brass],[.154,radius*.87,chalk],[.154,0,stone]],24)
  }
  if(kind==='bowl'){
    markY=.423;markZ=.238;glintY=1.45
    foot(.435)
    turn(0,0,0,[[.14,.34,shadow],[.179,.32,chalk],[.229,.268,stone],[.246,.256,brass],
      [.251,.246,gold],[.273,.24,glaze],[.342,.21,verdigris],[.52,.21,ink],
      [.58,.24,glaze],[.607,.26,gold],[.619,.26,brass],[.638,.27,chalk],
      [.686,.37,stone],[.711,.51,chalk],[.737,.565,shadow],[.752,.57,brass],
      [.761,.578,gold],[.804,.578,verdigris],[.816,.58,gold],[.837,.575,chalk],
      [.839,.52,stone],[.839,.5,gold],[.839,.487,ink],[.839,0,glaze]],40)
    for(let i=0;i<16;i++){
      const a=tau*i/16,x=sin(a),z=cos(a)
      if(i%8) {
        stem([x*.229,.266,z*.229],[x*.226,.589,z*.226],.014,.011,gold)
        gem(x*.228,.424,z*.228,.023,.084,stone)
      }
      gem(x*.577,.781,z*.577,.016,.024,gold)
    }
    // The third bowl is child-sized and sits at the front. A circular bite
    // out of its right rim cuts through the gold, clay and inner glaze alike.
    for(const side of [-1,1,0]){
      const x=.253*side, z=side ? -.122 : .277, r=side ? .237 : .169
      const rows=[[0,.36,brass],[.08,.4,gold],[.128,.38,ink],[.18,.53,glaze],
        [.26,.7,sea],[.44,.88,chalk],[.61,.96,chalk],[.69,.986,glaze],
        [.772,1,verdigris],[.793,1.008,gold],[.842,1.008,gold],[.86,.94,chalk],
        [.787,.913,sea],[.64,.88,glaze],[.478,.802,glaze],[.325,.61,verdigris],
        [.232,.37,verdigris],[.21,0,ink]]
      const chip=(h,a)=>sqrt(max(0,.054**2-((a-1.23)*r)**2))*max(0,(h/r-.39)/.47)
      turn(x,.84,z,rows.map(([h,w,c])=>[h*r,w*r,c]),side?32:64,side?null:chip)
    }
    mesh('Moon-chip • porcelain and turned brass')
    // Two rain-filled cups. The chip limits the water line of the little one.
    for(const side of [-1,1]){
      turn(.253*side,0,-.122,[[.999,0,0x0f879a],[.999,.16,0x2eacc1],[.999,.211,0x8ae2e1]],24)
      hoop(.253*side,1,-.122,.154,.004,0xc7ffff,PI/2,0,.23,1.84)
    }
    mesh('Collected rain',glass)
    stem([.028,.92,.402],[.105,1.021,.46],.009,.007,wood)
    for(let i=0;i<3;i++)gem(.064+.009*i,.964+.011*i,.435+.005*i,.019,.014,0x2488ef)
    stem([.083,.987,.449],[.114,.945,.468],.006,.004,0x1566cb)
    mesh('Blue twine')
    turn(0,0,.277,[[.921,0,0x118699],[.921,.096,0x37c9e0],[.921,.132,0xa5fffb]],24)
    rainwater=mesh('The third bowl • water',glass)
    for(let i=0;i<3;i++){
      gem(0,0,0,.031,.05,0x6effff)
      star(0,0,.024,.037,0xe5fffd)
      hoop(0,0,0,.039,.0025,0x9bffff)
      lamps.push(mesh('The third bowl • answering light '+(i+1),glass))
    }
    for(const side of [-1,1,0])pear(.253*side,.84+(side ? .074 : .055),side ? -.122 : .277,side ? .096 : .066)
  } else if(kind==='tree'){
    markY=.278;markZ=.363;glintY=2.126
    foot(.407)
    turn(0,0,0,[[.14,.294,brass],[.207,.32,verdigris],[.34,.35,glaze],
      [.373,.385,brass],[.392,.39,gold],[.427,.381,chalk],[.436,.33,stone],[.396,.313,wood],[.396,0,0x452d27]])
    for(let i=0;i<30;i++){
      const a=tau*i/30
      leaf(.164*cos(a),.395,.164*sin(a),a,.16,.056+.135*rand(),.048,0x599b44)
    }
    const base=[0,.38,0], fork=[-.067,.75,-.036], second=[.046,1.12,-.039], top=[-.06,1.527,-.074]
    stem(base,fork,.105,.066,wood,11)
    stem(fork,second,.07,.048,wood,10)
    stem(second,top,.05,.026,wood)
    for(const [x,y,z] of [fork,second])turn(x,y,z,[[-.073,.038,wood],[-.014,.072,wood],[.026,.068,wood],[.075,.031,wood]],9)
    for(let k=0;k<3;k++)hoop(-.038+.012*k,.852+.039*k,-.037,.066,.008,gold,PI/2,-.3)
    const fruit=[[-.399,1.177,.184],[.416,1.316,.238],[.011,1.522,.364]]
    const shoots=[...fruit,[-.31,1.438,-.179],[.332,1.5,-.158],[.153,1.676,-.105],
      [.315,1.062,-.188],[-.082,1.736,.011],[-.167,1.291,.083]]
    const greens=[0x287458,0x329146,0x6cad40,0x429a5f,0x8fc43c,0x72c474]
    for(const [i,end] of shoots.entries()){
      const start=end[1]>1.58?top:end[1]>1.32?second:fork
      const mid=[end[0]*.68,start[1]+(end[1]-start[1])*.43,end[2]*.66]
      stem(start,mid,.037,.024,wood)
      stem(mid,end,.026,.011,0x8e502e)
      for(let j=0;j<8;j++){
        const a=j*2.4+i, d=.04+rand()*.13, t=.44+.56*rand()
        const tip=[mid[0]*(1-t)+end[0]*t+d*cos(a),mid[1]*(1-t)+end[1]*t+.046+.094*rand(),
          mid[2]*(1-t)+end[2]*t+d*sin(a)]
        stem(end,tip,.012,.005,wood,5)
        for(let k=0;k<7;k++){
          const r=.115+.086*rand()
          leaf(...tip,k*2.4+a,r,r*(rand()*1.55-.63),r*.344,greens[Math.floor(rand()*greens.length)])
        }
        if(j%3===1){
          for(let k=0;k<5;k++)leaf(...tip,k*tau/5,.043,.038,.022,chalk)
          gem(tip[0],tip[1]+.049,tip[2],.017,.021,gold)
        }
      }
    }
    // A small orchard basket braced against the pot, with a blue-bound handle.
    const bx=.394,bz=.349
    turn(bx,0,bz,[[0,.089,wood],[.046,.1,stone],[.173,.134,brass],[.18,.135,chalk],
      [.192,.133,stone],[.191,.117,wood],[.157,.119,brass],[.049,.079,wood],[.05,0,shadow]],16)
    for(let k=0;k<4;k++)hoop(bx,.054+.031*k,bz,.105+.008*k,.007,stone,PI/2)
    hoop(bx,.182,bz,.119,.012,brass,0,0,0,PI)
    hoop(bx,.182,bz,.119,.015,0x2980b4,0,0,1.23,1.91)
    mesh('Amber pear • orchard sapling')
    for(const [x,y,z] of fruit)pear(x-.023,y-.309,z,.103)
  } else if(kind==='mosaic'){
    markY=1.616;markZ=.179;glintY=2.176
    // A stone slab with a vaulted head. Give both sides the relief so
    // someone approaching from the far end of the path can read it too.
    const archY=1.26
    function slab(w,h,d,y,c){
      const edge=(x,z)=>vertex(x*w,y,z*d,c)
      const a=edge(-1,1),b=edge(1,1),f=edge(1,-1),g=edge(-1,-1)
      const A=vertex(-w,y+h,d,c),B=vertex(w,y+h,d,c)
      const F=vertex(w,y+h,-d,c),G=vertex(-w,y+h,-d,c)
      quad(a,b,B,A);quad(b,f,F,B);quad(f,g,G,F);quad(g,a,A,G);quad(A,B,F,G)
    }
    slab(.655,.11,.265,-.019,stone)
    slab(.645,.037,.247,.091,brass)
    slab(.624,.069,.227,.128,chalk)
    slab(.596,archY-.197,.152,.197,stone)
    for(let i=0;i<32;i++){
      const rim=(j,z)=>vertex(.596*cos(PI*j/32),archY+.596*sin(PI*j/32),z,i%4===1?stone:chalk)
      const a=rim(i,.152),b=rim(i+1,.152),d=rim(i,-.152),e=rim(i+1,-.152)
      quad(a,d,e,b)
      ix.push(a,b,vertex(0,archY,.152,stone),d,e,vertex(0,archY,-.152,stone))
    }
    for(const s of [-1,1])turn(s*.575,0,0,[[.188,.065,brass],[.263,.074,chalk],
      [.308,.064,gold],[.343,.047,stone],[1.166,.047,chalk],[1.188,.07,brass],
      [1.207,.078,gold],[1.252,.072,chalk],[1.269,0,stone]],10)
    mesh('Archive • sandstone vault')
    for(const [r,w,c] of [[.564,.041,chalk],[.522,.014,brass],[.5,.014,gold]]){
      hoop(0,archY,.158,r,w,c,0,0,0,PI)
      for(const s of [-1,1])stem([s*r,.22,.158],[s*r,archY,.158],w,w,c,8)
    }
    for(let i=0;i<13;i++){
      const a=(i+.5)*PI/13
      gem(.564*cos(a),archY+.564*sin(a),.198,.019,.028,brass)
    }
    // Individual glass tesserae under the cut stone figures.
    const blues=[0x103946,0x15475b,0x134453,0x103551,0x104556,0x134457]
    oval(0,archY,.155,.505,.505,ink,48)
    quad(vertex(-.505,.208,.155,ink),vertex(.505,.208,.155,ink),vertex(.505,archY,.155,ink),vertex(-.505,archY,.155,ink))
    for(let j=0;j<28;j++)for(let i=0;i<18;i++){
      const x=(i-9)*.055,y=.216+j*.055
      if(hypot(abs(x+.0275)+.015,max(0,y+.045-archY))>.503)continue
      const c=blues[Math.floor(rand()*blues.length)]
      quad(vertex(x,y,.158,c),vertex(x+.052,y,.158,c),vertex(x+.052,y+.052,.158,c),vertex(x,y+.052,.158,c))
    }
    relief({vertex,quad,star,oval,hoop})
    face=mesh('The offering • turquoise and cut ivory',new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
    const back=new T.Mesh(face.geometry,face.material)
    back.rotation.y=PI
    root.add(back)
  } else if(kind==='mirror'){
    markY=.324;markZ=.226;glintY=2.085
    foot(.44)
    turn(0,0,0,[[.149,.342,brass],[.188,.291,gold],[.232,.221,verdigris],[.318,.172,ink],
      [.409,.188,glaze],[.444,.207,chalk],[.491,.136,stone],[.525,.08,brass],[.645,.07,gold],[.65,0,glaze]])
    const yc=1.133
    for(const side of [-1,1]){
      stem([side*.21,.162,0],[side*.415,.478,0],.06,.028,brass)
      stem([side*.415,.472,0],[side*.521,.874,0],.028,.053,gold)
      gem(side*.507,.881,0,.079,.145,verdigris)
    }
    hoop(0,yc,0,.558,.043,brass)
    hoop(0,yc,.035,.549,.016,gold)
    hoop(0,yc,-.035,.549,.016,gold)
    hoop(0,yc,0,.487,.011,glaze)
    for(let i=0;i<48;i++){
      const a=i*tau/48, d=i%4 ? .519 : .487
      stem([.555*sin(a),yc+.555*cos(a),0],[d*sin(a),yc+d*cos(a),0],.013,.006,gold,5)
    }
    for(const s of [-1,0,1]){
      const a=s*.62
      const x=.559*sin(a), y=yc+.559*cos(a)
      gem(x,y,0,.101,.141,gold)
      for(const s of [-1,1])gem(x,y,s*.044,.087,.11,ink)
    }
    mesh('Armillary • fixed meridian')
    for(const s of [-1,0,1]){
      const a=s*.62
      for(const side of [-1,1])gem(.559*sin(a),yc+.559*cos(a),side*.103,.067,.088,0x9bffff)
      lamps.push(mesh('Receiver • lamp '+(s+2),glass))
    }
    for(const side of [1,-1]){
      const radius=side>0 ? .456 : .398
      hoop(0,0,0,radius,.017,side>0?gold:chalk)
      for(let j=0;j<6;j++)gem(radius*cos(j*PI/3),radius*sin(j*PI/3),0,.029,.039,gold)
      const ring=mesh('Armillary • orbit')
      ring.position.y=yc
      rings.push(ring)
    }
    // Glass receiver with a bright rim and reflections painted into the lens.
    hoop(0,0,0,.284,.024,gold)
    turn(0,0,0,Array.from({length:19},(_,i)=>{
      const a=PI*(i/18-.5)
      return [.27*sin(a),.27*cos(a),i<3?0xa9f8ff:i<7?0x17bfd3:i<11?0x165485:i<15?0x2187ac:0x94ffff]
    }))
    for(const side of [-1,1]){
      hoop(0,0,side*.228,.157,.007,0x98f9ff,0,0,.72,2.45)
      oval(-.087,.113,side*.234,.025,.017,0xe6ffff)
      star(0,0,side*.274,.085,0xd6ffff)
    }
    mirror=mesh('Armillary • glass receiver',new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
    mirror.position.y=yc
    star(0,0,0,.038,0xffd852)
    gem(0,0,0,.014,.018,0xffb61d)
    reflection=mesh('Armillary • reflected light',glass)
  } else throw new RangeError('Unknown relic '+kind)

  if(kind!=='mosaic')stem([0,markY,markZ-.066],[0,markY,markZ],.077,.079,brass,20)
  oval(0,markY,markZ,.08,.08,ink)
  hoop(0,markY,markZ,.081,.006,gold)
  for(let i=0;i<3;i++){
    const a=i*tau/3
    hoop(0,markY,markZ+.006,.06,.006,gold,0,0,a+.15,a+tau/3-.15)
  }
  star(0,markY,markZ+.008,.052,gold)
  const mark=mesh('Three arcs • maker’s seal',glass)
  if(kind==='mosaic'){
    const back=new T.Mesh(mark.geometry,mark.material)
    back.rotation.y=PI
    root.add(back)
  }
  star(0,markY,markZ+.023,.065,0xc5ffff)
  const restored=mesh('Restored seal',glass)
  star(0,0,0,.136,0xffdf71)
  gem(0,0,0,.039,.173,0xfff9de)
  for(const s of [-1,1])star(s*.141,s*.052,0,.035,0x99fff4)
  const glint=mesh('The Third Bowl • glint',glass)
  function update(dt,time,{active,lit,food=0,signal=0}){
    glint.visible=!!active
    glint.position.y=glintY+.048*sin(time*2.4)
    glint.rotation.y=.36*sin(time*1.3)
    restored.visible=!!lit
    for(let i=0;i<portions.length;i++)portions[i].visible=i<food
    if(rainwater)rainwater.visible=signal>0
    for(let i=0;i<lamps.length;i++){
      lamps[i].visible=i<signal
      if(rainwater){
        const offset=i-(signal-1)*.5
        lamps[i].position.set(.118*offset,1.195-.035*abs(offset)+.012*sin(time*3+i),.314)
      }
    }
    if(face)face.material.color.setScalar(lit?1.14:.83)
    if(mirror){
      mirror.material.color.setScalar((lit ? 1.14 : .54+.15*signal)+.066*sin(time*2.6))
      mirror.rotation.z=.084*sin(time*1.2)
      // The answering point moves down the surface of the glass.
      travel=signal ? Math.min(1,travel+dt*.6) : 0
      const y=.178-.342*travel, x=.111*sin(travel*PI)
      reflection.visible=signal>0
      reflection.position.set(x,mirror.position.y+y,sqrt(.278**2-x*x-y*y))
      rings[0].rotation.set(.86,.17*sin(time*.6),.67+.16*sin(time*.45),'ZXY')
      rings[1].rotation.set(-.91,.23*cos(time*.5),-.67-.21*sin(time*.48),'ZXY')
    }
  }
  update(0,0,{})
  return {root,update}
}

// Cut inlays are stacked fractions of a millimetre apart. Each strip
// follows the two edges of a garment, limb or vessel from top to bottom.
function relief({vertex,quad,star,oval,hoop}){
  const ivory=0xffebbb, gold=0xffbd44, umber=0xc96c28, amber=0xff9931
  const teal=0x2ea5a5, mint=0xa4f5da, dark=0x173044, pale=0xfffbe4
  let z=.16
  function strip(c,...pairs){
    z+=.00065
    let a,b
    for(const [x,y,u,v] of pairs){
      const l=vertex(x,y,z,c),r=vertex(u,v,z,c)
      if(a!==undefined)quad(a,b,r,l)
      a=l;b=r
    }
  }
  function dot(x,y,w,h,c){oval(x,y,z+=.00065,w,h,c)}
  const line=(x,y,u,v,w,c)=>strip(c,[x-w,y,x+w,y],[u-w,v,u+w,v])
  // A border of stars and a common horizon.
  for(const [x,y,r] of [[-.32,1.47,.043],[-.382,1.29,.019],[.24,1.489,.027],[.35,1.362,.046],
    [.333,1.11,.021],[-.36,1.392,.013],[.158,1.559,.012],[.229,1.378,.012]])
    star(x,y,z,r,gold)
  for(const k of [-1,0,1]){
    const x=.235+.067*k,y=1.314-.058*Math.abs(k)
    strip(mint,[x,y+.044,x,y+.044],[x-.022,y,x+.022,y],[x,y-.044,x,y-.044])
  }
  hoop(-.052,1.292,z,.153,.006,gold)
  strip(gold,[-.495,.403,.495,.403],[-.495,.384,.495,.384])
  strip(teal,[-.495,.297,.495,.297],[-.495,.282,.495,.282])
  for(let i=-4;i<=4;i++)star(i*.105,.339,z,.031,i%2?mint:gold)
  // The elder leans forward, a mantle hanging behind the slope of the back.
  line(-.309,.694,-.35,.424,.039,umber)
  line(-.19,.654,-.154,.423,.032,amber)
  dot(-.316,.428,.072,.021,gold)
  dot(-.118,.428,.07,.021,gold)
  strip(amber,[-.153,1.263,-.1,1.218],[-.323,1.179,-.16,1.083],
    [-.391,1.023,-.19,.892],[-.405,.808,-.23,.743],[-.464,.52,-.268,.5])
  strip(ivory,[-.166,1.244,-.107,1.188],[-.297,1.105,-.169,1.05],
    [-.305,.964,-.209,.942],[-.304,.82,-.193,.795],[-.359,.585,-.105,.539])
  strip(0xd7a861,[-.303,.936,-.291,.92],[-.345,.586,-.254,.566])
  strip(gold,[-.356,.6,-.11,.555],[-.359,.575,-.1,.53])
  strip(amber,[-.151,1.281,-.094,1.244],[-.126,1.199,-.069,1.225])
  // Profiles face one another across the dish.
  dot(-.048,1.295,.087,.098,ivory)
  strip(ivory,[.024,1.292,.027,1.293],[.013,1.25,.047,1.244],[.012,1.244,.022,1.236])
  dot(-.01,1.236,.027,.029,ivory)
  dot(-.134,1.383,.052,.049,umber)
  strip(gold,[-.067,1.408,-.023,1.399],[-.128,1.369,.008,1.377],
    [-.148,1.304,.037,1.327],[-.127,1.232,-.063,1.31])
  dot(-.003,1.272,.011,.006,dark)
  strip(amber,[-.286,1.108,-.216,1.191],[-.178,1.01,-.12,1.088],
    [-.097,.965,-.054,1.042])
  strip(ivory,[-.163,1.002,-.118,1.063],[-.034,.89,-.011,.932],[.07,.865,.11,.895])
  strip(mint,[-.247,1.161,-.209,1.201],[-.183,.98,-.084,1.033])
  strip(teal,[-.182,.981,-.084,1.033],[-.166,.946,-.067,1.002])
  dot(.079,.886,.061,.019,ivory)
  // The smaller figure reaches up on bare feet.
  line(.292,.583,.26,.427,.023,amber)
  line(.355,.578,.383,.425,.022,gold)
  dot(.238,.421,.044,.018,amber)
  dot(.364,.421,.041,.018,gold)
  strip(teal,[.277,.794,.356,.792],[.254,.69,.362,.719],[.205,.542,.413,.556])
  strip(mint,[.292,.772,.353,.782],[.321,.656,.383,.561],[.22,.543,.329,.549])
  strip(gold,[.218,.559,.409,.571],[.207,.538,.416,.552])
  line(.316,.841,.323,.759,.024,amber)
  dot(.327,.872,.068,.078,gold)
  strip(gold,[.27,.905,.286,.896],[.24,.888,.295,.874],[.27,.829,.288,.832])
  dot(.368,.899,.065,.069,umber)
  dot(.395,.834,.043,.042,umber)
  strip(amber,[.312,.961,.358,.955],[.263,.936,.376,.933],[.294,.921,.351,.88])
  dot(.282,.888,.008,.006,dark)
  strip(mint,[.279,.796,.318,.756],[.251,.831,.225,.766])
  strip(gold,[.224,.766,.254,.823],[.199,.816,.229,.843],[.145,.877,.18,.894])
  dot(.164,.887,.038,.017,gold)
  // A single pale bowl with a bright lip sits between their open hands.
  strip(0xff9530,[-.014,.97,.222,.97],[.009,.924,.192,.924],[.056,.891,.145,.891])
  strip(pale,[-.013,.972,.216,.972],[.017,.93,.181,.93],[.093,.892,.142,.892])
  dot(.102,.973,.12,.016,gold)
  dot(.102,.977,.103,.008,dark)
  dot(.153,.971,.023,.024,dark)
  hoop(.153,.971,z+.001,.023,.003,gold,0,0,Math.PI,2*Math.PI)
  for(let i=0;i<5;i++)line(.145+i*.009,.884,.135+i*.009,.896+.009*Math.sin(i*.85),.0036,gold)
  star(.094,1.059,z,.044,gold)
}
