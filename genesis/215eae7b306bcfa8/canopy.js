// Heartwood's existing flowering plum sits at (0, Ht + .89, -96)
// inside the Star Vault, which is itself translated by -72 on Z.
export function canopy(T){
  const root=new T.Group()
  root.name='Heartwood • moth settlement'
  root.position.set(0,5.57,-168)
  const anchors=[], layers=[]
  const {PI,sin,cos,hypot,sqrt,max}=Math,tau=PI*2
  const ink=0x123448,bronze=0xa5652d,gold=0xffc45d,teal=0x0c898d,sea=0x52d6bc
  const silk=0xfff3cd,amber=0xffae37,cream=0xffe4a3,glow=0x9dffff,leaf=0x328764
  const enamel=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.57,emissive:0x122328})
  const light=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
  const palette=new Map()
  const solid={p:[],rgb:[],ix:[]}, bright={p:[],rgb:[],ix:[]}
  const add=([x,y,z],dx,dy,dz)=>[x+dx,y+dy,z+dz]
  const lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
  const radial=(o,a,r,h)=>add(o,r*cos(a),h,r*sin(a))
  function vertex(geo,v,c,intensity=1){
    if(!palette.has(c))palette.set(c,new T.Color(c))
    const col=palette.get(c)
    geo.rgb.push(col.r*intensity,col.g*intensity,col.b*intensity)
    geo.p.push(...v)
    return geo.p.length/3-1
  }
  function quad(g,a,b,c,d){g.ix.push(a,b,c,a,c,d)}
  function join(g,a,b,n){
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      quad(g,a+i,b+i,b+j,a+j)
    }
  }
  // Each construction phase needs only one material batch plus its lights.
  function layer(name,stage,variant=''){
    const group=new T.Group()
    group.name=name
    for(const data of [solid,bright]){
      if(!data.p.length)continue
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.BufferAttribute(new Float32Array(data.p),3))
      geo.setAttribute('color',new T.BufferAttribute(new Float32Array(data.rgb),3))
      geo.setIndex(data.ix.slice())
      if(data===solid)geo.computeVertexNormals()
      const part=new T.Mesh(geo,data===solid?enamel:light)
      part.receiveShadow=data===solid
      group.add(part)
      data.p.length=data.rgb.length=data.ix.length=0
    }
    layers.push({group,stage,variant})
    root.add(group)
    return group
  }
  function anchor([x,y,z],stage,role){
    anchors.push({x,y:y+root.position.y,z:z+root.position.z,stage,role})
  }
  function turn(o,profile,n=16,g=solid){
    let prev
    for(const [h,r,c] of profile){
      const row=g.p.length/3
      for(let j=0;j<n;j++)vertex(g,radial(o,j*tau/n,r,h),c)
      if(prev!==undefined)join(g,prev,row,n)
      prev=row
    }
  }
  function line(a,b,r,c,s=r,g=solid,n=5){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    const h=hypot(dx,dz),d=hypot(h,dy)
    if(d<1e-6)return
    const ux=h?dz/h:1,uz=h?-dx/h:0, start=g.p.length/3
    for(const [p,w] of [[a,r],[b,s]])for(let i=0;i<n;i++){
      const f=w*cos(i*tau/n),t=w*sin(i*tau/n)
      vertex(g,add(p,ux*f-uz*dy*t/d,-h*t/d,uz*f+ux*dy*t/d),c)
    }
    join(g,start,start+n,n)
  }
  function cable(a,b,bow,w,c,g=solid,n=9){
    let old=a
    for(let k=1;k<=n;k++){
      const p=add(lerp(a,b,k/n),0,bow*sin(k*PI/n),0)
      line(old,p,w,c,w,g,4)
      old=p
    }
  }
  function drop(o,r,h,c=amber,g=bright){
    turn(o,[[-h,0,c],[-h*.24,r,c],[.31*h,.87*r,g===bright?silk:c],[h,0,c]],7,g)
  }
  function lantern(o,s=1){
    drop(o,.083*s,.175*s,amber)
    turn(o,[[.087*s,.095*s,bronze],[.105*s,.105*s,gold],[.188*s,0,teal]],8)
    line(add(o,0,-.119*s,0),add(o,0,-.266*s,0),.013*s,gold,.005*s)
    drop(add(o,0,-.258*s,0),.024*s,.042*s,glow)
  }
  // A silk membrane stretched over a raised midrib. Used for leaves as
  // well as the scalloped eaves, with little cross veins on the larger spans.
  function wing(o,a,r,h,w,c,arch,veins=false){
    const at=(t,side)=>{
      const width=side*w*sin(PI*t)**.7
      return add(radial(o,a,r*t,h*t+arch*sin(PI*t)-Math.abs(width)*.36),
        -width*sin(a),0,width*cos(a))
    }
    const n=veins?8:4
    for(let i=0;i<=n;i++){
      const t=i/n,k=solid.p.length/3
      for(const side of [-1,0,1])vertex(solid,at(t,side),side===0?c:veins?sea:c,side===0?1.35:.66)
      if(i){
        quad(solid,k-3,k,k+1,k-2)
        quad(solid,k-2,k+1,k+2,k-1)
        if(veins)line(at((i-1)/n,0),at(t,0),.018,gold,.014,bright)
      }
      if(veins&&i>1&&i%2===0)for(const side of [-1,1])
        line(at(t-.19,0),at(t,side*.92),.011,cream,.006,bright)
    }
  }
  function rosette(o,r){
    for(let i=0;i<10;i++)wing(o,i*2.4,r*(.66+.3*cos(2*i)),r*(.24+.33*sin(i)),r*.19,i%2?leaf:0x88bf4f,.14*r)
  }
  function disc(o,r){
    turn(o,[[-r*.43,.09*r,bronze],[-r*.28,.49*r,teal],[-r*.134,.89*r,ink],
      [-r*.095,r,gold],[-r*.023,r,bronze],[0,r*.98,silk],[.003,r*.87,teal],[.003,0,ink]],24)
    for(let i=0;i<12;i++){
      const a=i*tau/12
      line(radial(o,a,r*.18,-.38*r),radial(o,a,r*.94,-.102*r),.014,gold)
    }
  }
  // The hovering approach point is 13 cm behind the outer landing lip.
  function balcony(o,h,reach,r,stage,role){
    const lip=add(o,0,h,reach+.116)
    for(const side of [-1,1]){
      line(add(o,side*r*.51,-.083,reach*.59),add(lip,side*r*.62,-.044,0),.032,bronze,.018)
      line(add(o,side*r*.51,.052,reach*.69),add(lip,side*r*.62,-.018,0),.017,gold)
    }
    turn(lip,[[-.102,r*.29,teal],[-.05,r*.92,ink],[-.023,r,gold],[0,r*.94,cream],[0,0,teal]],12)
    drop(add(lip,0,-.153,0),.036,.082,glow)
    anchor(add(o,0,h,reach),stage,role)
  }
  function cocoon(o,r,c){
    const profile=[[-1.49,0,bronze],[-1.12,.67,amber],[-.38,1,c],[.61,.91,c],[1.22,.49,cream],[1.49,0,silk]]
    turn(o,profile.map(([h,w,t])=>[h*r,w*r,t]),12,bright)
    for(let j=0;j<8;j++){
      let prev
      for(const [h,w] of profile){
        const p=radial(o,j*PI/4+(j%2?1:-1)*.46*h,r*w*1.09,r*h)
        if(prev)line(prev,p,.052*r,j%2?gold:bronze,.046*r)
        prev=p
      }
    }
    drop(add(o,0,-1.57*r,0),.17*r,.3*r,glow)
  }
  // The first lantern grows from a leaf on the crook of the actual tree.
  const bud=[-.61,2.27,1.69]
  wing([-.85,1.96,.69],1.35,1.34,.08,.43,leaf,.09,true)
  rosette(add(bud,0,-.12,0),.38)
  lantern(bud,1.48)
  anchor(add(bud,0,.095,.28),0,'bud')
  layer('First lantern leaf',0)

  const loom=[-.63,3.45,1.47]
  for(const side of [-1,1]){
    line([-.62,3.72,.18],add(loom,side*1.07,-.06,0),.062,bronze,.021)
    cable([-.68,4.22,.32],add(loom,side*1.08,-.06,0),-.17,.021,gold)
  }
  cable(add(loom,-1.08,-.06,0),add(loom,1.08,-.06,0),.094,.043,bronze)
  for(let i=-1;i<=1;i++){
    const point=add(loom,.58*i,i===0?-.62:-.46,.01)
    line(add(loom,.58*i,0,0),point,.014,gold)
    cocoon(point,i===0 ? .232 : .186,i===0?cream:glow)
    anchor(add(point,0,-.085,.32),1,'cocoon')
  }
  layer('The silk cradles',1)
  // Care changes the two flanking terraces. A mixed settlement keeps one
  // orchard and one nursery. The public works can coexist with either choice.
  for(const side of [-1,1]){
    const shelf=add(loom,side*1.027,-.967,0)
    for(const variant of ['orchard','shelter']){
      line(add(shelf,0,.9,0),add(shelf,0,.015,0),.012,cream)
      disc(shelf,.36)
      if(variant==='orchard'){
        rosette(shelf,.5)
        for(let j=0;j<7;j++){
          const p=radial(shelf,j*2.4,.212,.174+.067*(j%3))
          drop(p,.098,.121,j%2?0xff6633:amber,solid)
          wing(add(p,0,.114,0),j*2.4,.165,.05,.073,0x86c81c,.04)
        }
      }else{
        for(let j=-1;j<=1;j++)cocoon(add(shelf,.168*j,.193,.1-.13*Math.abs(j)),.095,glow)
        for(const d of [-1,1])wing(add(shelf,d*.298,0,0),d===1?PI:0,.41,.465,.22,teal,.18,true)
      }
      layer('Cradle terrace • '+variant,1,variant+(side<0?'West':'East'))
    }
  }

  // Wing roofs are silk over brass ribs. Windows and their silk tracery
  // are separate from the shell so that they stay warm in the tree's shade.
  function roof(o,r,h,count,high){
    turn(o,[[0,r*.945,gold],[h*.036,r*.963,ink],[h*.1,r*.72,teal],[h*.45,r*.43,sea],[h*.94,.055,teal]],20)
    for(let i=0;i<count;i++){
      const a=tau*i/count
      const reach=r*(1.062+.108*cos(2*a))
      wing(add(o,0,h,0),a,reach,-h,r*3.72/count,i%2?teal:0x114b6b,-h*.039,true)
      if(i%2===1)drop(radial(o,a,reach,-.044),.033,.086,amber)
    }
    turn(o,[[h-.109,.115,teal],[h,.096,gold],[h+.183,0,bronze]],10)
    drop(add(o,0,h+.165,0),high ? .074 : .047,high ? .166 : .099,high?glow:amber)
  }
  function pavilion(o,r,h,top,high=false){
    disc(o,r*1.27)
    turn(o,[[0,r*.72,bronze],[.089,r*.886,gold],[h*.27,r*.94,silk],[h*.73,r*.82,silk],
      [h*.96,r*.92,ink],[h,r,bronze],[h+.029,r,gold]],20)
    const n=high?12:9
    for(let i=0;i<n;i++){
      const a=i*tau/n+PI/2, w=2.22/n
      let prev
      for(const [y,f,d] of [[.14,.62,.967],[.38,1,.968],[.69,.87,.91],[.866,0,.947]]){
        const p=radial(o,a-w*f,r*d,h*y), q=radial(o,a+w*f,r*d,h*y)
        const l=vertex(bright,p,y>.6?cream:amber),m=vertex(bright,q,y>.6?cream:amber)
        if(prev){
          quad(bright,prev.l,prev.m,m,l)
          line(prev.p,p,.013,bronze)
          line(prev.q,q,.013,bronze)
        }
        prev={p,q,l,m}
      }
      const angle=a+PI/n
      line(radial(o,angle,r*.979,.024),radial(o,angle,r*.98,h),.03,teal,.045)
      const knee=radial(o,a,r*.97,h*.4)
      line(radial(o,a-w,r*.97,h*.38),radial(o,a+w,r*.97,h*.38),.011,bronze)
      for(const k of [-1,1])line(knee,radial(o,a+k*w*.78,r*.921,h*.666),.012,bronze,.008)
      drop(knee,.028,.057,glow)
      if(i%3===0)lantern(radial(o,angle,r*1.098,h-.143),.61)
    }
    if(top)roof(add(o,0,h,0),r*1.34,top,high?12:8,high)
  }
  const homes=[[-2.34,3.03,1.02],[1.91,2.93,1.06],[-3.67,5.04,.214],[3.73,4.9,.285]]
  for(const [i,o] of homes.entries()){
    const side=i%2?1:-1, high=i>1
    const hitch=high?[side*3.28,5.73,-.116]:[-.673,2.81,.383]
    line(hitch,add(o,0,-.19,0),.087,bronze,.071)
    if(!high)line([-.55,1.63,.46],add(o,0,-.24,0),.065,bronze,.041)
    if(!high)for(const d of [-1,1])
      cable([side*2.77,5.7,-.032],add(o,d*.595,0,.02),-.23,.016,gold)
    pavilion(o,high ? .55 : .607,high ? .718 : .85,high ? .641 : .738)
    rosette(add(o,-side*.51,.017,.36),.32)
    balcony(o,.197,.82,.199,2,'home')
  }
  layer('Houses under silk wings',2)

  // As families move up from the cradle, their first choice of care
  // becomes a visible part of the balconies on the upper boughs.
  for(const side of [-1,1]){
    const porch=add(homes[side<0?2:3],side*.03,-.012,.556)
    for(const variant of ['orchard','shelter']){
      for(let i=-1;i<=1;i++){
        const pos=add(porch,i*.314,0,.102-i*i*.081)
        if(variant==='orchard'){
          rosette(pos,.293)
          const n=3+Math.abs(i)
          let previous=pos
          for(let j=0;j<n;j++){
            const point=add(pos,.063*sin(j*2.4),-.124*(j+1),.093)
            line(previous,point,.012,leaf)
            wing(point,j%2 ? .26 : PI-.26,.167,-.052,.072,0x84be48,.052)
            if(j%2===0)drop(point,.076,.09,j===0?amber:0xff7434)
            previous=point
          }
        }else{
          const point=add(pos,0,-.286+.075*i*i,.037)
          line(pos,point,.012,cream)
          cocoon(point,.127,glow)
          wing(add(pos,-.171,0,0),.25,.342,-.113,.154,teal,.134)
        }
      }
      layer('High terrace • '+variant,2,variant+(side<0?'West':'East'))
    }
  }

  function bridge(a,b){
    const at=t=>add(lerp(a,b,t),0,-.281*sin(t*PI),.403*sin(t*PI))
    const n=17
    for(let k=0;k<=n;k++){
      const p=at(k/n)
      line(add(p,0,0,-.213),add(p,0,0,.213),.058,k%3?stoneGold:silk,.058,solid,6)
      if(!k)continue
      const q=at((k-1)/n)
      quad(solid,vertex(solid,add(q,0,0,-.2),bronze),vertex(solid,add(p,0,0,-.2),bronze),
        vertex(solid,add(p,0,0,.2),bronze),vertex(solid,add(q,0,0,.2),bronze))
      for(const side of [-1,1]){
        const u=add(p,0,.289,.194*side),v=add(q,0,.289,.194*side)
        line(u,v,.017,cream)
        line(add(u,0,-.3,0),add(v,0,-.3,0),.041,teal)
        if(k%2)line(u,add(p,0,0,.194*side),.014,bronze)
        if(k%5===2&&side===1)drop(u,.046,.078,amber)
      }
    }
    return at(.5)
  }
  const hall=[.04,3.993,2.078],stoneGold=0xd8ab62
  for(const side of [-1,1]){
    const i=side<0?0:1
    const point=bridge(add(homes[i],-.41*side,0,.43),add(hall,.76*side,0,.54))
    anchor(add(point,0,.245,.31),3,'bridge')
    bridge(add(homes[i+2],-side*.37,0,.397),add(hall,side*.938,.016,.1))
    line([-.48,3.23,.456],add(hall,side*.659,-.172,0),.083,bronze)
    for(const s of [-1,1]){
      const o=add(hall,side*(.75+s*.134),-.345,.1)
      line(o,add(o,0,.337,0),.014,gold)
      lantern(o,.89)
    }
  }
  pavilion(hall,.85,.996,.733,true)
  balcony(hall,.313,1.104,.27,3,'hall')
  layer('The common hall and its bridges',3)

  // A pair of raised fan wings silhouette the council against the blossom.
  const tower=[.255,5.942,2.327]
  for(const s of [-1,1]){
    line([.25,5.55,.08],add(tower,s*.54,-.12,0),.063,bronze)
    for(let i=0;i<4;i++){
      const pivot=add(tower,s*.245,.084,-.236)
      const reach=1.141-i*.139,rise=.305+i*.316
      const a=(s===1?0:PI)-s*(.18+.102*i)
      wing(pivot,a,reach,rise,.329,i%2?0x16848b:0x074365,.12,true)
      drop(radial(pivot,a,reach,rise),.05,.107,glow)
    }
    cable(add(tower,s*.33,.73,0),add(homes[s<0?2:3],0,1.42,0),-.373,.015,cream)
    for(let i=1;i<=4;i++){
      const u=i/5
      const p=lerp(add(tower,s*.33,.73,0),add(homes[s<0?2:3],0,1.42,0),u)
      lantern(add(p,0,-.37*sin(u*PI)-.1,0),.65)
    }
  }
  pavilion(tower,.554,.717,0,true)
  const lookout=add(tower,0,.799,0)
  disc(lookout,.79)
  for(let i=0;i<8;i++){
    const a=i*PI/4
    line(radial(lookout,a,.508,0),radial(lookout,a,.39,.58),.032,gold,.044)
    drop(radial(lookout,a,.521,.568),.048,.107,glow)
  }
  lantern(add(lookout,0,.288,0),1.58)
  roof(add(lookout,0,.61,0),.927,.723,10,true)
  balcony(tower,.21,.764,.196,4,'tower')
  balcony(lookout,.192,.829,.245,4,'lookout')
  layer('Lookout and high council',4)

  // Two distinct civic projects, independent of the settlement's diet.
  for(const variant of ['pantry','beacon']){
    const side=variant==='pantry'?-1:1
    const peg=add(loom,side*1.08,-.06,0)
    const point=add(peg,side*.342,.153,0)
    cable(peg,point,.065,.025,gold)
    line(point,add(point,0,-.32,0),.015,silk)
    if(variant==='pantry'){
      const bag=add(point,0,-.438,0)
      cocoon(bag,.153,0xff7943)
      rosette(add(bag,0,.13,0),.262)
    }else lantern(add(point,0,-.394,0),1.32)
    layer('Cradle • '+variant,1,variant)
    for(const [i,o] of homes.entries()){
      const side=i%2?1:-1
      const perch=add(o,side*(variant==='pantry' ? .484 : .661),0,.178)
      if(variant==='pantry'){
        line(perch,add(perch,0,-.49,0),.016,cream)
        const bag=add(perch,0,-.694,0)
        cocoon(bag,.194,0xff7943)
        rosette(add(bag,0,.133,0),.268)
      }else{
        const hook=add(perch,side*.44,.557,0)
        cable(perch,hook,.155,.031,bronze)
        line(hook,add(hook,0,-.24,0),.016,gold)
        lantern(add(hook,0,-.286,0),1.29)
        drop(add(hook,0,.083,0),.045,.112,glow)
      }
    }
    layer(variant==='beacon'?'Wayfinding lanterns':'Woven public pantries',2,variant)
  }
  function update(dt,time,{stage=0,care='mixed',custom='none'}){
    for(const {group,stage:at,variant} of layers){
      let show=stage>=at
      if(variant==='beacon'||variant==='pantry')show&&=custom===variant||custom==='both'
      else if(variant)show&&=care==='mixed'?variant==='orchardWest'||variant==='shelterEast':variant.startsWith(care)
      group.visible=show
      if(variant==='pantry')group.position.x=.034*sin(time*1.51)
    }
    light.color.setScalar(1+.084*sin(time*2.11))
  }
  update(0,0,{})
  return {root,update,anchors,center:[0,10.48,-166.25],width:10.1,height:7.25}
}
