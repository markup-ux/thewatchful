import {safari,safariList} from './safari.js'
import {nativeModel} from './native.js'
import {aviary,aviaryList} from './aviary.js'
import {marine,marineList} from './marine.js'
import {reef} from './reef.js'
import {contactShadow} from './contact.js'
import {wildlifeTier,requestDetail} from './graphics.js'
import {locations,colonies} from './ranges.js'
const native=[
  ['fox','Sun fox','land','the Gate','The Celestial Gate'],
  ['hare','Cloud hare','land','the harbor','South Harbor'],
  ['deer','Meadow deer','land','Heartwood','Heartwood'],
  ['owl','Star owl','air','Crown Spires','Crown Spires'],
  ['jay','Azure jay','air','Vanguard Court','Vanguard Court'],
  ['butterfly','Glasswing','air','the orchard','Orchard of Echoes']
]
const wrap=(list,factory)=>list.map(row=>({...row,...locations.get(row.id),create:(T,quality=1)=>factory(T,row.id,quality)}))
export const newcomers=[...wrap(safariList,safari),...wrap(aviaryList,aviary)]
import {coastalSites,watersFor,waterColumn} from './coasts.js'
export const ocean=marineList.map(row=>({...row,...watersFor(row.id),create:(T,quality=1)=>marine(T,row.id,quality)}))
export const nativeGuide=life=>native.map(([id,name,type,home,place])=>({
  id,name,type,home,place,range:'The Watchful · native wildlife',
  create:(T,quality=1)=>{
    const model=nativeModel(T,life,id,0,quality)
    return {...model,update(dt,t,mode){
      const go=mode==='move'
      model.update(dt,t,go?'roam':'alert',go?1.06:0,id==='butterfly'||type==='air'&&go)
    }}
  }
}))

// Hysteresis avoids repeatedly requesting the same maps at the boundary.
// The coarse mesh stays in place until the complete atlas has arrived.
const byId=new Map([...newcomers,...ocean].map(row=>[row.id,row]))
const grounded=new Set([...newcomers,...nativeGuide({})].filter(row=>row.type==='land').map(row=>row.id))
export function streamed(api,id,animal,slots=api.wildSlots??=new Map(),create=byId.get(id).create){
  const {life:{T},player}=api
  const root=new T.Group()
  const low=create(T,0)
  root.add(low.root)
  let high,contact,closed=false,retry=0,admittedAt
  function drop(){
    slots.delete(animal)
    admittedAt=undefined
    if(contact){
      contact.dispose()
      contact=null
      root.userData.contact=false
      animal.shadow.visible=root.visible
    }
    high?.dispose()
    high=null
    low.root.visible=true
  }
  function update(dt,t,mode,...pose){
    if(closed)return
    const now=performance.now()
    const starting=typeof document!=='undefined'&&document.getElementById?.('intro')
    // Let all neighbours compete for a slot before starting downloads.
    // Otherwise an arrival at a crowded habitat can cancel and restart
    // several 4K streams within the very same tick.
    const paused=api.studying&&!animal.observed
    if(paused&&slots.has(animal))drop()
    const eligible=!starting&&!paused&&now>retry&&requestDetail(slots,animal,player,wildlifeTier(api.graphics),drop)
    if(!eligible)admittedAt=undefined
    else admittedAt??=now
    if(eligible&&!high&&(animal.observed||!api.graphics||now-admittedAt>=220)){
      const model=high=create(T,1)
      const bind=()=>{
        if(model!==high||closed)return
        if(grounded.has(id)&&animal.shadow&&typeof document!=='undefined'){
          contact=contactShadow(T,model.root,id)
          root.userData.contact=true
        }
        root.add(model.root)
        low.root.visible=false
        api.refreshShadows()
      }
      // A habitat visit can reuse a fully decoded portrait. Attach it before
      // drawing the new island to avoid compiling a throwaway coarse pass.
      let decoded=false
      model.root.traverse(m=>{if(m.material?.map)decoded=true})
      if(decoded)bind()
      else model.ready.then(bind).catch(()=>{if(high===model){drop();retry=performance.now()+(animal.observed?1800:20000)}})
    }
    if(low.root.visible)low.update(dt,t,mode,...pose)
    else{
      high.update(dt,t,mode,...pose)
      if(contact){
        animal.shadow.visible=false
        contact.frame(dt,mode==='move'||mode==='roam'||mode==='flee')
      }
    }
  }
  return {root,update,drop,dispose(){closed=true;drop();low.dispose()}}
}
// All ground and canopy residents join the island's native foraging, walking,
// social and conversation systems. Place them only on open, level ground.
export function populate(api){
  const {life}=api
  const {habitat,animals}=life
  const residents=new Map(),slots=api.wildSlots??=new Map()
  const existing=new Set(native.map(row=>row[0]))
  for(const a of habitat.all){
    if(a.lineage||!existing.has(a.kind))continue
    a.wildFactory=()=>streamed(api,a.kind,a,slots,(ctx,q)=>nativeModel(ctx,life,a.kind,a.variant,q))
    // A host can warm up local wildlife before Genesis mounts.
    if(a.model){
      const old=a.model,anchor=old.root.parent
      a.model=a.wildFactory()
      a.model.root.name=old.root.name
      a.model.root.visible=old.root.visible
      anchor?.add(a.model.root)
      old.root.removeFromParent()
      old.dispose()
    }
  }
  for(const {info,home,pos} of colonies(api,newcomers)){
    const {id,length,speed,name,lift}=info
    const a={...pos,home,name,kind:id,roamingWildlife:true,variant:0,pace:speed,foot:Math.min(1.3,length*.245),
      bird:!!lift,insect:['morpho','dragonfly'].includes(id),phase:habitat.all.length*.77,
      // Face down the sand so the crocodile's tail clears the palm at arrival.
      angle:id==='crocodile'?-.68:0,mood:'alert',timer:5,decision:.5,blocked:0,speed:0,hunger:.1,goal:null,lift:lift||0,pollen:0,visits:0,
      lineage:{id,species:name,lines:[
        'I live near '+home.label+'. You can find my relatives in '+info.range+'.',
        'Watch the paths around the flowers. Even the smallest travellers can lead you to a new friend.'
      ],create(){
        const model=streamed(api,id,a,slots)
        return {root:model.root,dispose:model.dispose,drop:model.drop,update(dt,t,mood,pace){
          if(lift)model.root.position.y=a.y+lift+.15*Math.sin(t*2.35)
          else if(id==='frog'||id==='crocodile')model.root.position.y=a.y+(id==='frog'?.022:.004)
          model.update(dt,t,lift||pace>.1?'move':'rest')
        }}
      }}}
    home.group.push(a)
    habitat.all.push(a)
    if(animals!==habitat.all)animals.push(a)
    if(home.label===info.home)residents.set(id,a)
  }
  return residents
}

export function seaLife(api){
  const {scene,life:{T},sea,player,camera}=api
  const bank=new T.Group()
  bank.name='Ocean wildlife'
  bank.visible=false
  scene.add(bank)
  let time=0,coral,column,saved,current
  const shoal=[]
  // The camera can only study one coast at a time. Reuse the shelf between
  // distant islands and release the departing school's skeletons and maps.
  function moveTo(site){
    if(current===site)return
    for(const fish of shoal){
      fish.model.dispose()
      fish.model.root.removeFromParent()
    }
    shoal.length=0
    current=site
    bank.visible=!!site
    if(!site)return
    bank.position.set(site.x,sea,site.z)
    bank.name=site.home+' • '+site.place
    if(site.depth){
      if(!coral){
        coral=reef(T)
        bank.add(coral.root)
      }
      coral.root.rotation.y=site.index*2.39996
      coral.root.position.y=4.4-site.depth
    }
    if(coral)coral.root.visible=!!site.depth
    for(const [i,info] of ocean.entries()){
      if(info.site!==site&&!site.visitors.includes(info.id))continue
      const number=info.id==='moonJelly'?5:info.length<.6?3:info.id==='dolphin'?2:1
      for(let j=0;j<number;j++){
        const actor={x:site.x,y:sea,z:site.z,observed:false}
        const model=streamed(api,info.id,actor)
        model.root.name=info.name
        bank.add(model.root)
        const radius=info.length>1.5?12+info.length*.84:4+(i%5)*1.05
        const spacing=info.length*1.38+.22
        const phase=i*2.41+site.index*.83-j*spacing/radius
        shoal.push({model,actor,info,radius:radius+j*.31,phase,offset:.09*j,rate:info.speed/radius})
      }
    }
  }
  function nearby(){
    let nearest,range=112
    for(const site of coastalSites){
      const distance=Math.hypot(player.x-site.x,-player.n-site.z,player.y-sea)
      const score=distance-(site===current?14:0)
      if(score<range){nearest=site;range=score}
    }
    return nearest
  }
  function frame(dt,target,angle=0){
    time+=Math.min(dt,.1)
    moveTo(target?.site??nearby())
    if(!current)return
    if(current.depth)coral.update(dt,time)
    if(target&&!column){
      column=waterColumn(T)
      bank.add(column)
    }
    if(column){
      column.visible=!!target
      // Keep the nearest piers outside the viewing distance. Leave enough
      // space behind the long offshore animals for the orbiting camera.
      const reach=target?.length>4?32:23
      column.scale.set(reach/42,1,reach/42)
    }
    let subject
    for(const fish of shoal){
      const {model,actor,info,radius,phase,offset}=fish
      const u=phase+time*fish.rate
      const a=Math.cos(u),b=Math.sin(u),bob=Math.sin(time*.94+phase)
      model.root.position.set(a*radius,-info.depth-offset+.09*bob,b*radius*.88)
      model.root.rotation.y=Math.atan2(-b,a*.88)
      actor.x=model.root.position.x+bank.position.x
      actor.y=model.root.position.y+bank.position.y
      actor.z=model.root.position.z+bank.position.z
      const observed=info.id===target?.id&&!subject
      if(actor.observed&&!observed)model.drop()
      actor.observed=observed
      if(actor.observed)subject=fish
      model.update(dt,time+phase,'move')
    }
    if(subject){
      const {position:p,rotation:q}=subject.model.root
      const theta=q.y+1.09+angle,d=target.length*1.27+.31
      const rise=Math.min(.16*d,.37)
      const x=p.x+bank.position.x,z=p.z+bank.position.z,y=p.y+sea
      camera.position.set(x+d*Math.sin(theta),y+rise,z+d*Math.cos(theta))
      camera.lookAt(x,y,z)
      camera.zoom=1
      camera.near=Math.max(.01,d*.015)
      camera.fov=Math.max(42,2*Math.atan(.69*target.length/d/camera.aspect)*180/Math.PI)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld(true)
      return !subject.model.root.children[0].visible
    }
  }
  function dive(){
    saved={p:camera.position.clone(),q:camera.quaternion.clone(),near:camera.near,fov:camera.fov,zoom:camera.zoom}
  }
  function surface(){
    if(column)column.visible=false
    for(const fish of shoal)if(fish.actor.observed){
      fish.actor.observed=false
      fish.model.drop()
    }
    if(!saved)return
    camera.position.copy(saved.p)
    camera.quaternion.copy(saved.q)
    camera.near=saved.near;camera.zoom=saved.zoom;camera.fov=saved.fov
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
    saved=null
  }
  return {frame,dive,surface}
}
