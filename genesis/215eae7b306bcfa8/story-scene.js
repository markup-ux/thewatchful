import {sites,chapter,visited} from './story.js'
import {relic} from './relics.js'

const {abs,atan,cos,hypot,max,min,PI,sin}=Math

// Use the same pear geometry as the offering bowls. Centre each copy at its
// stem axis with the base at ground level, so it can also sit on a leaf.
function pearFrom(bowl) {
  const pear=bowl.getObjectByName('Amber pear 1').clone()
  const g=pear.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  const {min:a,max:b}=g.boundingBox
  pear.position.set(-(a.x+b.x)/2,-a.y,-(a.z+b.z)/2)
  pear.visible=true
  return pear
}

// The archive, sapling and receiver have no dishes of their own.
function offering(T,bowl,parent) {
  const tray=new T.Group()
  tray.name='Fruit for the next traveller'
  tray.position.set(-.58,.02,.4)
  const positions=[],indices=[]
  for(let i=0;i<32;i++){
    const a=PI*i/16,k=i*2,n=(k+2)%64
    positions.push(.31*cos(a),.052,.25*sin(a),.23*cos(a),.01,.18*sin(a))
    indices.push(k,k+1,n,n,k+1,n+1,1,k+1,n+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(positions),3))
  g.setIndex(indices)
  g.computeVertexNormals()
  tray.add(new T.Mesh(g,new T.MeshStandardMaterial({color:0xb57928,side:T.DoubleSide,roughness:.45})))
  const pears=[[-.11,-.045],[.11,-.045],[0,.108]].map(([x,z])=>{
    const p=pearFrom(bowl)
    p.position.x+=x;p.position.y+=.012;p.position.z+=z
    tray.add(p)
    return p
  })
  parent.add(tray)
  return count=>{
    tray.visible=count>0
    pears.forEach((p,i)=>p.visible=i<count)
  }
}

// Register actual forage with the island AI. Wildlife's regular update
// animates these canopies and refills nectar after each animal has eaten.
function flowers(api,root,site) {
  const {forms,habitat}=api.life
  const range=p=>hypot(p.x-site.x,p.z-site.z)
  const family=[...new Set(habitat.all.map(a=>a.home))]
    .filter(h=>abs(h.y-site.y)<.45).sort((a,b)=>range(a)-range(b))[0]
  const offsets=[[-1.13,-.34],[-.39,-1.25],[.7,-1.45],[-1.55,-1.5],[-1.52,.77],[1.54,-.82]]
  const patches=[]
  let count=0
  return feed=>{
    if(feed<=count)return
    count=feed
    while(patches.length<min(3,feed)&&offsets.length){
      const [u,v]=offsets.shift(),x=site.x+u,z=site.z+v
      const y=api.floor(x,z,site.y)
      if(!Number.isFinite(y)||abs(y-site.y)>.25||
        habitat.sites.some(p=>hypot(x-p.x,z-p.z)<.98))continue
      const art=forms.field(habitat.sites.length)
      art.root.position.set(x,y+.014,z)
      root.add(art.root)
      const patch={x,y,z,art,bloom:1,nectar:1,pollen:0}
      patches.push(patch)
      habitat.sites.push(patch)
      family?.patches.push(patch)
    }
    for(const p of patches){p.nectar=1;p.pollen=20}
  }
}

// A folded leaf carrying two berries survives the fawn's nudge.
function parcel(T) {
  const root=new T.Group()
  root.name='Heartwood • two berries for the next traveller'
  function piece(color,points,index) {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(points),3))
    g.setIndex(index)
    g.computeVertexNormals()
    const m=new T.Mesh(g,new T.MeshStandardMaterial({color,side:T.DoubleSide,flatShading:true}))
    root.add(m)
    return m
  }
  piece(0x579439,[-.2,.07,0, -.075,0,-.1, .075,0,-.1, .2,.07,0, .075,0,.1,
    -.075,0,.1, 0,.057,-.118, 0,.057,.118, -.078,.097,0, .078,.097,0],
    [0,1,5, 1,2,4, 1,4,5, 2,3,4, 1,6,2, 4,7,5, 0,8,1, 0,5,8, 2,9,3, 3,9,4])
  for(const side of [-1,1]){
    const berry=piece(0xd64646,[0,.06,0, 0,-.06,0, .06,0,0, 0,0,.06, -.06,0,0, 0,0,-.06],
      [0,3,2, 0,4,3, 0,5,4, 0,2,5, 1,2,3, 1,3,4, 1,4,5, 1,5,2])
    berry.position.set(.048*side,.057,.025*side)
  }
  return root
}

// A separate instance of the local resident's rig keeps its roaming state,
// current animation and destination intact while the world is paused.
function visitors(life,site,parent) {
  const stage=new life.T.Group()
  stage.name='Visitors to the third bowl'
  parent.add(stage)
  function cast({home,animal:kind},x,z,angle,height=0) {
    const resident=life.habitat.all.find(a=>a.kind===kind&&a.home.label===home&&
      (kind!=='deer'||a.variant%3===2))
    const create=kind==='jay'?life.wings:life.woodland
    const model=create(life.T,kind,resident?.variant??(kind==='deer'?2:0))
    model.root.name=resident?.name||kind
    model.root.position.set(x,height+.012,z)
    model.root.rotation.y=angle
    stage.add(model.root)
    if(resident?.shadow&&!height){
      const shade=resident.shadow.clone()
      shade.visible=true
      shade.position.set(x,.01,z)
      shade.rotation.y=angle
      shade.scale.set(resident.foot,1,resident.foot*1.43)
      stage.add(shade)
    }
    return model
  }
  const deer=site.animal==='deer',bird=site.animal==='jay'
  const guest=bird?null:deer?cast(site,1.24,.2,-1.06):cast(site,.96,.26,-.99)
  const jay=bird||deer?cast(sites.vanguard,.486,.09,-1.03,.84):null
  const fruit=new life.T.Group(),pear=pearFrom(parent),bundle=deer&&parcel(life.T)
  fruit.add(pear)
  if(bundle)fruit.add(bundle)
  stage.add(fruit)
  let start,served=false,previous
  return {stage,update(dt,time,done,reduced,habit,feed){
    if(done&&(!served||feed>previous))start=time
    previous=feed
    served=done
    const wrapped=deer&&habit==='share'
    pear.visible=!wrapped
    if(bundle)bundle.visible=wrapped
    const age=done?time-start:0
    const t=reduced?1:min(1,age*1.7)
    const eating=done&&t===1&&age<(wrapped?1.9:3.6)
    fruit.visible=!!guest&&done&&(wrapped||age<3.2)
    if(fruit.visible){
      const push=wrapped?(reduced?1:max(0,min(1,(age-1.2)*1.55))):0
      fruit.position.set(.38+(deer?.42:.27)*t-.27*push,
        .01+1.03*(1-t)+.32*sin(t*PI),.19+.32*t+.21*push)
      fruit.scale.setScalar(wrapped?1:.78*min(1,3.2-age))
    }
    guest?.update(dt,time,eating?'forage':done?'social':'alert',0)
    jay?.update(dt,time,done&&age<1.7?'forage':'alert',0,false)
  }}
}

// The renderer focuses at 6.5 metres. Frame the subject by changing the lens
// and shifting the optical centre, leaving the dialogue side of the shot free.
function compose(camera,site) {
  const {x,y,z,kind,animal}=site
  const aspect=camera.aspect
  const portrait=window.innerWidth<=700&&window.innerHeight>window.innerWidth
  const bowl=kind==='bowl',tree=kind==='tree',deer=animal==='deer',hare=animal==='hare'
  const w=deer?2.73:hare?2.38:tree?2.17:animal?2.08:1.82
  const h=bowl?1.83:tree?2.67:2.47
  const height=portrait?max(h/.46,w/(aspect*.94)):max(h,w/(aspect*.5))
  const cx=x+(deer?.5:hare?.35:animal?.15:0),cy=y+(bowl?.65:tree?1.04:.94)
  const pitch=bowl?.41:tree?.18:.106,yaw=bowl?-.105:tree?.15:.04
  const d=6.5*cos(pitch)
  camera.position.set(cx+d*sin(yaw),cy+6.5*sin(pitch),z+d*cos(yaw))
  camera.lookAt(cx,cy,z)
  camera.zoom=1
  camera.fov=360/PI*atan(height/13)
  camera.setViewOffset(aspect,1,portrait?0:-.195*aspect,portrait?.26:0,aspect,1)
  camera.updateMatrixWorld(true)
}

export function storyScene(api) {
  const {scene,camera,life,avatar,shadow,cars,player,refreshShadows}=api
  const root=new life.T.Group()
  root.name='The Third Bowl • island tables'
  scene.add(root)
  const tables={}
  for(const [id,site] of Object.entries(sites)){
    const art=relic(life.T,site.kind)
    art.root.position.set(site.x,site.y+.012,site.z)
    root.add(art.root)
    tables[id]={id,site,art,grow:flowers(api,root,site)}
  }
  const entries=Object.values(tables)
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
  let current=null,saved,time=0,lastStep,seen,goal,held

  function update(dt,story,commons){
    dt=min(.1,max(0,dt))
    time+=dt
    if(lastStep!==story.step){
      lastStep=story.step
      seen=visited(story)
      goal=chapter(story)?.region
    }
    if(current&&story.fruit>held)current.picked=time
    held=story.fruit
    for(const table of entries){
      const {id,site,art}=table
      const shared=commons?.[id]
      table.grow(shared?.feed||0)
      const close=table===current
      art.root.visible=current?close:hypot(player.x-site.x,player.n+site.z,player.y-site.y)<95
      if(!art.root.visible)continue
      const signal=story.step>=7&&(id==='gate'||id==='vault')?story.signal:0
      const sincePick=time-(table.picked??-10)
      const share=max(0,min(3,shared?.share||0)-(sincePick<2&&site.kind!=='tree'?1:0))
      let food=share
      if(site.kind!=='bowl'){
        if(share&&!table.supply)table.supply=offering(life.T,tables.gate.art.root,art.root)
        table.supply?.(share)
        food=site.kind==='tree'?min(3,Math.floor(sincePick/2)):0
      }else if(signal)food=min(2,share)
      art.update(dt,time,{active:!current&&goal===id,lit:seen.has(id),food,signal})
      if(close){
        compose(camera,site)
        table.guests?.update(dt,time,seen.has(id),reduced.matches,story.habit,shared?.feed||0)
      }
    }
  }

  function focus(region){
    const table=tables[region]
    if(!table||current===table)return
    if(current)release()
    current=table
    const {site,art}=table
    saved={position:camera.position.clone(),rotation:camera.quaternion.clone(),
      fov:camera.fov,zoom:camera.zoom,view:camera.view&&{...camera.view},hidden:[]}
    const hide=o=>{if(o?.visible){saved.hidden.push(o);o.visible=false}}
    hide(avatar);hide(shadow)
    for(const car of cars)hide(car.root)
    for(const obj of scene.children)if(obj.name.startsWith('Watchful NPC / '))hide(obj)
    for(const animal of life.animals){hide(animal.model?.root);hide(animal.shadow)}
    if(site.animal){
      table.guests??=visitors(life,site,art.root)
      table.guests.stage.visible=true
    }
    art.root.visible=true
    compose(camera,site)
    refreshShadows()
  }

  function release(){
    if(!current)return
    if(current.guests)current.guests.stage.visible=false
    current=null
    for(const obj of saved.hidden)obj.visible=true
    camera.position.copy(saved.position)
    camera.quaternion.copy(saved.rotation)
    camera.fov=saved.fov
    camera.zoom=saved.zoom
    camera.view=saved.view
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
    saved=null
    refreshShadows()
  }
  return {update,focus,release,visible:show=>{root.visible=show}}
}
