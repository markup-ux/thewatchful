// Heartwood Veilwings. One skinned draw per animal, with a shared bind mesh
// and a private skeleton. Measurements in the pattern below are centimetres.
const {sin,cos,PI,hypot,max,min,exp,abs}=Math, tau=2*PI
const cache=new WeakMap()
const sides=[-1,1]

function pattern(T,form) {
  const elder=form==='elder', weaver=form==='weaver'
  const ink=0x171a2b, midnight=0x26304b, spruce=0x15505d, jade=0x2d9690
  const brass=0xc17a28, gold=0xffba38, honey=0xffdf70, pearl=0xfff1c6
  const frost=0xc2eddf, white=0xfff9e3
  const p=[],rgb=[],light=[],indices=[],weights=[],joints=[],rig=[],palette=new Map()
  const detail=T.wildTier||0,uv=[],mask=[]
  let joint=0,pane=-1,wingU=0,chord=0
  function bind(name,parent,x=0,y=0,z=0) {
    joint=rig.length
    rig.push({name,parent,x,y,z})
  }
  function vertex([x,y,z],color,tone=1) {
    if(!palette.has(color))palette.set(color,new T.Color(color))
    const c=palette.get(color)
    rgb.push(tone*c.r,tone*c.g,tone*c.b)
    light.push(color===honey?1.42:color===gold?.62:color===white?.27:color===frost?.13:0)
    if(detail){
      const eye=rig[joint].name.startsWith('eye')
      const u=pane>=0?wingU:.5+.45*Math.sin(.16*x+.092*z)
      const v=pane>=0?chord:.5+.46*Math.sin(.11*y-.12*z)
      const tile=pane>=0?pane:eye?3:2
      uv.push(.004+(tile%2)*.5+.487*u,.004+(tile>=2?.5:0)+(eye?.235:.487)*v)
      mask.push(eye?1:pane>=0?4:0)
    }
    p.push(x*.01,y*.01,z*.01)
    joints.push(joint,0,0,0)
    weights.push(1,0,0,0)
    return p.length/3-1
  }
  function quad(a,b,c,d){indices.push(a,b,c,a,c,d)}
  function grid(rows,n,point,wrap=false) {
    for(let i=0;i<=rows;i++){
      const row=p.length/3
      for(let j=0;j<n;j++){
        point(i/rows,j/(wrap?n:n-1),i,j)
        if(i&&(wrap||j<n-1)){
          const a=row+j,b=row+(j+1)%n
          quad(a-n,a,b,b-n)
        }
      }
    }
  }
  function oval(x,y,z,rx,ry,rz,c,n=10) {
    n+=detail*4
    grid(Math.ceil(n*.55),n,(v,u)=>{
      const a=tau*u, b=PI*(v-.5)
      vertex([x+rx*cos(a)*cos(b),y+ry*sin(b),z+rz*sin(a)*cos(b)],c,.8+.24*v)
    },true)
  }
  // Successive rings along a three-dimensional rib. The membrane itself
  // passes through the middle of the ribs so the markings read from below.
  function rib(points,radii,c,n=5) {
    n+=detail*2
    grid(points.length-1,n,(_,u,i)=>{
      const [x,y,z]=points[i],a=points[max(0,i-1)],b=points[min(i+1,points.length-1)]
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],h=hypot(dx,dy),l=hypot(h,dz)||1
      const fx=h?dy/h:1,fy=h?-dx/h:0,r=typeof radii==='number'?radii:radii[i]
      const f=r*cos(tau*u),g=r*sin(tau*u)
      vertex([x+fx*f-fy*dz*g/l,y+fy*f+fx*dz*g/l,z-g*h/l],c)
    },true)
  }
  const path=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
  const mix=(a,b,t)=>a+(b-a)*t
  const point=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
  const curve=(a,b,c,t)=>point(point(a,b,t),point(b,c,t),t)
  function bead([x,y,z],r,c){
    if(r>.7)return oval(x,y,z,r,r,r,c,7)
    const top=vertex([x,y+r,z],c),bottom=vertex([x,y-r,z],c,.72),k=p.length/3
    for(let i=0;i<5;i++){
      vertex([x+r*cos(i*tau/5),y,z+r*sin(i*tau/5)],c)
      const a=k+i,b=k+(i+1)%5
      indices.push(top,b,a,bottom,a,b)
    }
  }
  function jewel(x,y,z,r,c=honey){
    const top=vertex([x,y+r*1.8,z],c), bottom=vertex([x,y-r*1.8,z],c,.62),k=p.length/3
    for(let i=0;i<6;i++){
      vertex([x+r*cos(i*PI/3),y,z+r*sin(i*PI/3)],c,i%2?1.15:.72)
      const a=k+i,b=k+(i+1)%6
      indices.push(top,b,a,bottom,a,b)
    }
  }
  const neck=elder?13:4.3, headZ=elder?1:6
  bind('body',null)
  if(elder){
    oval(0,3,0,5.5,10,3.8,midnight)
    // A fluted brocade mantle, split at the front to reveal the feet.
    for(const s of sides){
      grid(19,22,(v,u,i,j)=>{
        const a=.035+u*3.18+v*v*.18,pleat=cos(a*16)
        const width=6+v*5.7+sin(PI*v)*2+pleat*v*.74
        const hem=29+3*u+sin(u*PI*7)*1.07
        const col=j===0||i===18?gold:j===1||i===16?brass:i===17?jade:
          j<4?pearl:j===5||j===15?spruce:midnight
        vertex([s*width*sin(a),9-v*(9+hem),width*.74*cos(a)-4*v*v],col,.8+.19*pleat)
      })
      for(let i=0;i<8;i++){
        const a=.215+i*.375,width=11.7+.74*cos(a*16)
        jewel(s*width*sin(a),-29-i*.36-sin(i*.82*PI),width*.74*cos(a)-4,.59,i%2?gold:honey)
      }
      rib([[s*2,0,0],[s*3,-14,1],[s*4,-29,1],[s*4,-32,4]],[2,1.6,1,1],ink,8)
      oval(s*4,-31,2,1.45,1.45,3,brass)
    }
    jewel(0,2,5.7,2.35,brass)
    jewel(0,2,6.5,1.66,honey)
    for(const s of sides){
      for(let i=0;i<2;i++){
        const cord=path(14,t=>[s*(1.1+7.2*t),1.7-.22*i-4*sin(PI*t)-1.6*i*sin(PI*t),6.42+1.13*sin(PI*t)-4.6*t*t])
        rib(cord,.16,brass)
        for(let j=1;j<14;j+=3)bead(cord[j],.34,honey)
      }
    }
  }else{
    for(let i=0;i<7;i++){
      const r=4.6-.43*i
      oval(0,-1-i*1.5,-i*2.26,r,r,r*.94,i===4?gold:i%2?spruce:midnight)
    }
    jewel(0,-11,-14.8,1.58)
    oval(0,0,0,5.25,6.3,6.3,midnight,14)
  }
  // A ruff of individually tipped fibres. Golden scales at the throat are
  // echoed by the elder's collar and by the false eyes on the wings.
  for(let row=0;row<3;row++)for(let i=0;i<39;i++){
    const a=i*tau/39+row*.085,r=4.2+row*.49,h=neck-3-row*1.7,d=elder?.78:1
    const tip=7+row*.7+.68*cos(i*4.27),z=elder?0:1.2
    const k=p.length/3,col=row===0?pearl:row===1?(i%3?brass:honey):(i%3?midnight:spruce)
    for(const offset of [-.22,.22])vertex([r*sin(a+offset),h,z+d*r*cos(a+offset)],col,.64)
    vertex([(r+2.54)*sin(a),h-.5,z+(r+2.54)*d*cos(a)],col)
    vertex([tip*sin(a+.13),h-2.2+sin(i*3.4),z+tip*d*cos(a+.13)],col,1.1)
    indices.push(k,k+1,k+2,k,k+2,k+3,k+2,k+1,k+3)
  }
  bind('head','body',0,neck,headZ)
  const head=joint
  const h=neck+2
  oval(0,h,headZ,6.05,5.74,5.4,ink,18)
  // Short tufts follow the cheeks. Longer guard hairs fan out at the ruff.
  for(let row=0;row<5;row++)for(let i=0;i<39;i++){
    const a=tau*i/39+.33*row, cheek=row<3,y=cheek?h+(row-1)*1.7:neck-4-row*.94
    joint=cheek?head:0
    const radius=cheek?5.58:5.27, reach=cheek?1.3:3.4, z=cheek?headZ:elder?0:1.3
    if(cheek&&cos(a)>.38)continue
    const k=p.length/3,col=i%5===1?spruce:i%3===1?ink:midnight
    for(const offset of [-.17,.17])vertex([radius*sin(a+offset),y,z+radius*.91*cos(a+offset)],col)
    const r=radius+reach*(.79+.18*sin(i*7.78))
    vertex([r*sin(a),y-.18,z+r*.91*cos(a)],col,1.4)
    vertex([r*sin(a+.1),y-1.3-.73*sin(3.2*i),z+r*.93*cos(a+.1)],col)
    indices.push(k,k+1,k+2,k,k+2,k+3,k+2,k+1,k+3)
  }
  joint=head
  for(const s of sides){
    oval(s*2.3,h-2.17,headZ+3.61,2.31,1.86,1.31,spruce)
    for(let j=0;j<3;j++){
      const x=3.5+j*.43
      bead([s*x,h-2.5+.44*j,headZ+4.52-.33*j],.31,gold)
    }
    rib([[s*.34,h-2.1,headZ+4.8],[s*.72,h-2.56,headZ+5.5],[s*.35,h-3.15,headZ+5.3]],[.36,.43,.13],brass)
    const brow=path(8,u=>[s*(1.3+4.1*u),h+2.75+1.09*sin(PI*u),headZ+4.22-2.72*u*u])
    rib(brow,.27,pearl)
  }
  jewel(0,h+2.45,headZ+4.95,1.01,brass)
  jewel(0,h+2.45,headZ+5.27,.69)
  if(elder){
    for(let i=-3;i<=3;i++){
      const x=i*1.67,y=h+4.1-.19*abs(i),z=headZ+3.86-.27*i*i
      const tip=[x*1.43,y+6.6-abs(i)*.94,z-.92]
      rib([[x-1.13,y,z],tip,[x+1.13,y,z]],[.37,.18,.37],gold)
      jewel(...tip,i===0?.83:.52)
    }
  }
  for(const s of sides){
    const x=s*3.27,z=headZ+3.68
    bind('eye'+s,'head',x,h,z)
    oval(x,h,z,2.31,2.67,1.93,brass,14)
    oval(x,h,z+.15,2.15,2.4,2.03,0x090d1e,14)
    oval(x,h-.59,z+1.93,1.12,1.04,.31,gold)
    oval(x,h-.15,z+2.09,.89,1.21,.28,ink)
    bead([x-.53,h+.89,z+2],.56,white)
    bead([x+.59,h+.17,z+2.34],.23,honey)
    bind('antenna'+s,'head',s*2.8,h+4,headZ)
    const antenna=path(12,t=>[s*(2.8+t*8.7),h+4+9*sin(t*PI*.5),headZ+4*t])
    for(let i=1;i<=18;i++){
      const a=tau*i/16,r=2.7-i*.084
      antenna.push([s*(11.5+r*sin(a)),h+10.3+r*cos(a),headZ+4+.13*i])
    }
    rib(antenna,antenna.map((_,i)=>.41-.007*i),midnight)
    for(let i=2;i<10;i++){
      const [x,y,z]=antenna[i]
      rib([antenna[i],[x+s*.28,y-1.49,z+.87]],[.24,.01],brass)
    }
    bead(antenna.at(-1),.64,honey)
  }
  for(const s of sides){
    const name='wing'+s, y0=elder?6:0
    bind(name,'body',s*2,y0,-2)
    for(const fore of [true,false]){
      const span=fore?(elder?54:weaver?51:45):(elder?38:weaver?40:33)
      const tip=fore?(elder?40:weaver?34:17):(elder?-20:weaver?-13:-9)
      const rise=fore?(elder?21:weaver?26:21):11
      const drop=fore?(elder?28:weaver?25:17):(elder?23:weaver?21:17)
      // The chord narrows at either end. Both sets of branching ribs,
      // ocelli and the light border use these same membrane coordinates.
      function wing(u,v){
        const lobe=sin(PI*u)**(weaver?.86:.53)*(weaver?1.23-.39*u:1)
        const notch=.73*(1-cos(14*PI*u))*v*v*v
        const y=y0+(fore?0:-2)+tip*u+lobe*(rise-v*(rise+drop)+notch)
        return [s*(2+span*u),y,(fore?-3:-5)-u*9-lobe*1.28]
      }
      const bands=[0,.045,.075,.12,.31,.49,.72,.84,.89,.92,.965,1]
      const rows=42*(1+detail)
      pane=fore?0:1
      grid(rows,bands.length,(u,_,i,j)=>{
        const v=bands[j]
        wingU=u;chord=v
        const col=i===0||u>=41/42||j===0||j===11?ink:j===1||j===10?brass:j===2||j===9?gold:
          j===8?spruce:j===3||j===7?frost:j===5?white:pearl
        vertex(wing(u,v),col,.92+.08*cos(u*PI*10))
      })
      pane=-1
      if(detail){
        // Paired rows of cilia growing out from the trailing scallops.
        const count=(fore?87:62)*detail
        for(let i=1;i<count;i++){
          const t=i/count,at=wing(t,1),start=wing(t,.986)
          const size=.38+.31*cos(t*44)**2+.14*sin(i*5.6)
          rib([start,at,[at[0]+s*size*.44,at[1]-size,at[2]-.14]],[.045,.064,.007],i%5?brass:pearl,3)
        }
      }
      function trace(fn,r,end,col=ink,n=7){
        const pts=path(n,t=>wing(...fn(t)))
        rib(pts,pts.map((_,i)=>mix(r,end,i/n)),col,4)
      }
      const lead=t=>curve([0,.48],[.58,.16],[1,.32],t)
      const lower=t=>curve(lead(.04),[.36,.72],[.73,.49],t)
      trace(lead,.86,.28,ink,16)
      trace(lower,.76,.35,ink,16)
      for(let i=0;i<6;i++){
        const t=.21+.146*i
        const branch=u=>curve(lower(.027+.194*i),[t-.034,.67],[t,.96],u)
        trace(u=>curve(lead(.07+.126*i),[t-.052,.27],[t,.018],u),.46,.18)
        trace(branch,.58,.26)
        trace(u=>curve(branch(.43),[t-.07,.83],[t-.08,.97],u),.32,.17)
        const pt=wing(t-.04,.911)
        bead(pt,i%2?.58:.86,honey)
        for(let j=0;j<3;j++)bead(wing(t-.044+j*.011,.87-j*.033),.32-.067*j,j?brass:gold)
      }
      // Raised double-sided ocellus with a glowing diamond pupil.
      const [x,y,z]=wing(.73,.49)
      oval(x,y,z,4.89,5.32,.84,midnight,14)
      oval(x,y,z,3.88,4.38,.98,gold,14)
      oval(x,y,z,3.15,3.56,1.23,spruce)
      jewel(x,y,z,2)
      if(!fore){
        const [tx,ty,tz]=wing(.67,.91)
        bind('tail'+s,name,tx,ty,tz)
        const run=elder?21:weaver?25:21
        grid(23,7,(u,v,i,j)=>{
          const width=1.37+.92*cos(u*PI*2)+2*exp(-((u-.85)**2)*160)
          const x=tx+s*(6*sin(u*4.63)+u*12+(v-.5)*2*width*min(1,(1-u)*9))
          vertex([x,ty-run*u,tz-10*u+sin(u*6)],j===3?gold:j===0||j===6?ink:j%2?spruce:frost)
        })
        jewel(tx+s*(6*sin(3.93)+10.2),ty-run*.85,tz-9.4,1.22)
      }
    }
  }
  for(const s of sides){
    joint=0
    if(!elder)for(let k=0;k<2;k++){
      const x=7+k*3,z=-1-k*6
      rib([[s*3,-3,z],[s*x,-5,z-1],[s*x,-13,z-2],[s*(x+2),-16,z-1]],
        [.92,.88,.49,.24],ink,6)
      bead([s*x,-13,z-2],.64,brass)
    }
    const shoulder=elder?7:-1,elbow=elder?-7:-8,hand=elder?-11:-10
    bind('arm'+s,'body',s*4,shoulder,2)
    rib([[s*4,shoulder,2],[s*9,elbow,4],[s*4.6,hand,12]],
      elder?[1.73,1.32,.93]:[1.23,.93,.72],midnight,7)
    bead([s*9,elbow,4],1.25,brass)
    bead([s*5.26,hand+.47,10.86],1.14,gold)
    oval(s*4.6,hand,12,1.18,1.58,1.54,spruce)
    for(let j=0;j<3;j++){
      rib([[s*4.6,hand,12],[s*3.91,hand-1+j,14.1],[s*2.86,hand-1+j,14.5]],
        [.41,.39,.12],pearl)
    }
  }
  bind('pear','body',0,-10,12)
  const rows=[[-4,0,brass],[-3,3,0xe5740f],[-.5,4.1,0xf9910c],[1.3,3.9,gold],[4.9,1.73,gold],[5.9,0,brass]]
  grid(rows.length-1,14,(_,v,i)=>{
    const [y,r,c]=rows[i]
    vertex([r*cos(v*tau),y-10,12+r*sin(v*tau)],c)
  },true)
  rib([[0,-4.3,12],[.59,-2,12]],[.42,.19],brass)
  rib([[.2,-3,12],[2.1,-2.4,12],[4.4,-3.2,12]],[.12,1.12,.04],jade)
  const geometry=new T.BufferGeometry()
  for(const [key,data,n,Type=Float32Array] of [['position',p,3],['color',rgb,3],['lantern',light,1],
      ['skinIndex',joints,4,Uint16Array],['skinWeight',weights,4]]){
    geometry.setAttribute(key,new T.BufferAttribute(new Type(data),n))
  }
  if(detail){
    geometry.setAttribute('uv',new T.BufferAttribute(new Float32Array(uv),2))
    geometry.setAttribute('tissue',new T.BufferAttribute(new Float32Array(mask),1))
  }
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.61,side:T.DoubleSide})
  material.customProgramCacheKey=()=>'heartwood-veilwing-v1'
  material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float lantern; varying float glow;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nglow = lantern;')
    shader.fragmentShader='varying float glow;\n'+shader.fragmentShader
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow * diffuseColor.rgb;')
  }
  return {geometry,material,rig,refs:0}
}

export function veilwing(T,form='wild') {
  if(!['wild','weaver','elder'].includes(form))throw new RangeError('Unknown Veilwing form')
  if(!cache.has(T))cache.set(T,new Map())
  const store=cache.get(T)
  if(!store.has(form))store.set(form,pattern(T,form))
  const data=store.get(form)
  data.refs++
  const elder=form==='elder',weaver=form==='weaver'
  const root=new T.Group(),mesh=new T.SkinnedMesh(data.geometry,data.material)
  root.name='Veilwing / '+form
  mesh.boundingSphere=data.geometry.boundingSphere.clone()
  mesh.boundingSphere.radius+=.36
  const bones={},links=[]
  // All joint positions in the pattern are in the same rest coordinates.
  for(const {name,parent,x,y,z} of data.rig){
    const joint=new T.Bone(),p=data.rig.find(r=>r.name===parent)
    joint.name=name
    bones[name]=joint
    links.push(joint)
    if(p)joint.position.set((x-p.x)*.01,(y-p.y)*.01,(z-p.z)*.01)
    ;(bones[parent]||mesh).add(joint)
  }
  mesh.bind(new T.Skeleton(links))
  root.add(mesh)
  const phase=(data.refs*2.39996)%tau
  let rest=0,held=0,first=true,live=true
  function update(dt,time,{perched=false,carrying=false}={}){
    if(!live)return
    const t=time+phase,follow=first?1:1-exp(-min(.12,max(0,dt))*9)
    first=false
    rest+=(Number(perched)-rest)*follow
    held+=(Number(carrying)-held)*follow
    const beat=t*(elder?4.3:weaver?16:23),flight=1-rest,xx=sin(t*1.65)
    const weave=weaver?rest*(1-held):0
    bones.body.rotation.x=-flight*(elder?.06:.24)+.034*xx
    bones.body.position.y=(elder?.004:.007)*cos(beat)*flight+.002*xx
    bones.head.rotation.set(.09*xx+.2*weave+.17*held,.26*sin(t*1.32),.086*cos(t*1.67))
    for(const s of sides){
      bones['eye'+s].scale.y=max(.052,1-max(0,(cos(t*1.58)-.99)*102))
      bones['antenna'+s].rotation.z=.09*sin(t*3+s)+.087*weave
      const sweep=(elder?.28:weaver?.48:.54)*sin(beat)+.044*sin(2*beat)
      bones['wing'+s].rotation.set(-.14*flight+.13*rest,
        s*(.15+sweep*flight+rest*(elder?.06:.31+.1*xx)),
        s*((elder?.018:.15)+.073*cos(beat-.68)*flight+rest*(elder?.03:weaver?.4:.32)),'YZX')
      bones['tail'+s].rotation.set(.23+(.24-.18*rest)*sin(t*3.2-s*.23)+rest*(elder?.78:.92),s*.21*sin(t*4),s*.08*xx)
      bones['arm'+s].rotation.set(.19*weave*sin(t*8+s),s*(1-held)*(.13+.19*weave*sin(t*8)),s*(1-held)*(.087*xx+.16*weave*cos(t*8)))
    }
    bones.pear.scale.setScalar(max(.00001,held))
  }
  function dispose(){
    if(!live)return
    live=false
    root.removeFromParent()
    mesh.skeleton.dispose()
    if(--data.refs===0){
      data.geometry.dispose()
      data.material.dispose()
      store.delete(form)
    }
  }
  update(0,0)
  first=true
  return {root,update,dispose}
}
