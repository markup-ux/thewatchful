import {canopy} from './canopy.js'
import {nativeModel} from './native.js'
import {streamed} from './wildlife.js'

const {sin,cos,PI,min,max,hypot,atan}=Math
export function flight(api){
  const {scene,player,camera,life,avatar,shadow}=api,T=life.T
  const group=new T.Group()
  group.name='Heartwood • the Veilwings'
  scene.add(group)
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
  let town,saved,time=0,lastStage=-1,anchor,visitors=[],hero,heroForm
  function make(form,size){
    const actor={x:0,y:0,z:0,observed:false}
    const a=streamed(api,'veilwing',actor,undefined,(ctx,q)=>nativeModel(ctx,life,'veilwing',0,q,form))
    a.actor=actor
    group.add(a.root)
    a.root.scale.setScalar(size)
    return a
  }
  function build(stage){
    if(!town){
      town=canopy(T)
      group.add(town.root)
    }
    const active=town.anchors.filter(p=>p.stage<=stage)
    const first=role=>active.find(p=>p.role===role)
    anchor=first('lookout')||first('hall')||first('home')||first('bud')
    for(const a of visitors)a.dispose()
    visitors=[]
    const count=[2,4,6,8,10][stage]
    for(let i=0;i<count;i++){
      const form=stage===4&&i===0?'elder':stage>=2&&i%3!==2?'weaver':'wild'
      const a=make(form,form==='elder'?1.2:form==='weaver'?.96:.73)
      a.form=form
      a.home=i===0?anchor:active[(i*3+1)%active.length]
      if(stage>=2&&i>0&&i<=4)a.home=active.filter(p=>p.role==='home')[i-1]
      a.food=first('bud')
      a.hall=first('hall')||first('cocoon')||first('bud')
      visitors.push(a)
    }
    hero?.dispose()
    heroForm=stage===4?'elder':stage>=2?'weaver':'wild'
    hero=make(heroForm,1.14)
    hero.root.visible=false
    lastStage=stage
    api.refreshShadows()
  }

  function focus(){
    saved={position:camera.position.clone(),rotation:camera.quaternion.clone(),zoom:camera.zoom,
      fov:camera.fov,view:camera.view&&{...camera.view},hidden:[]}
    for(const o of [avatar,shadow,...scene.children.filter(o=>o.name.startsWith('Watchful NPC / '))]){
      if(o?.visible){o.visible=false;saved.hidden.push(o)}
    }
    api.refreshShadows()
  }
  function release(){
    if(!saved)return
    camera.position.copy(saved.position)
    camera.quaternion.copy(saved.rotation)
    camera.view=saved.view
    camera.zoom=saved.zoom
    camera.fov=saved.fov
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
    for(const o of saved.hidden)o.visible=true
    saved=null
    if(hero)hero.root.visible=false
    api.refreshShadows()
  }
  function compose(stage,close){
    const aspect=camera.aspect,small=innerWidth<=730&&innerHeight>innerWidth
    const [cx,cy,cz]=town.center
    const x=close?anchor.x:stage===0?-.61:cx
    const y=close?anchor.y+.4:stage===0?8.38:stage===1?8.63:stage<4?9.8:cy
    const z=close?anchor.z+1.52:stage===0?-165.6:cz
    const width=close?1.78:[3.55,5.8,town.width,town.width,town.width][stage]
    const h=close?1.54:[2.5,3.96,6.3,6.65,town.height][stage]
    const height=small?max(h/.36,width/(aspect*.92)):max(h/.88,width/(aspect*.568))
    const d=close?4.5:stage<2?6.5:12.1
    camera.position.set(x,y+(close?.14:.065*d),z+d)
    camera.lookAt(x,y,z)
    camera.fov=360/PI*atan(height/(2*d))
    camera.zoom=1
    camera.setViewOffset(aspect,1,small?0:-.19*aspect,small?.29:0,aspect,1)
    camera.updateMatrixWorld(true)
  }
  function update(dt,v,close=false){
    group.visible=!!saved||hypot(player.x,player.n-168,player.y-10)<79
    if(!group.visible){
      for(const a of visitors)a.drop()
      hero?.drop()
      return
    }
    dt=min(.1,max(dt,0))
    time+=dt
    const {stage,custom,care}=v
    if(lastStage!==stage)build(stage)
    const pause=reduced.matches
    town.update(dt,pause?0:time,v)
    if(saved)compose(stage,close)
    const basket=custom==='both'||custom==='pantry'
    const guide=custom==='both'||custom==='beacon'
    const still=pause?0:time
    visitors.forEach((a,i)=>{
      const t=still*(.78+.047*i)+i*2.31
      const host=a.home,carrier=basket&&(i%2===1||!i)
      const patrol=guide&&!carrier
      const b=carrier?a.food:a.hall
      const travel=stage>0&&(carrier||patrol||care==='orchard')&&i>0
      const f=travel?.5-.5*cos(t*.67):0
      const arch=4*f*(1-f)
      const perched=stage>0&&(!i||!travel&&i%2===0||travel&&f<.02)
      const delta=perched?0:stage===0?.8:travel?.14:.33
      const h=a.form==='elder'?.41:.17
      const x=host.x+(b.x-host.x)*f+delta*sin(t)
      const y=host.y+h+(b.y-host.y)*f+delta*(.49+.28*cos(t*2.14))+arch*(patrol?1.5:.43)
      const z=host.z+(b.z-host.z)*f+.13+delta*(.88+.41*cos(t))+arch*(.87+.38*(i%3))
      a.root.position.set(x,y,z)
      a.root.rotation.y=perched?.13*sin(t):travel?Math.atan((b.x-host.x)*sin(t*.67)):.68*cos(t)
      a.root.rotation.z=perched?0:.088*sin(t)
      a.actor.x=x;a.actor.y=y;a.actor.z=z
      a.update(dt,t,{perched,carrying:carrier&&(!travel||sin(t*.67)<0)})
    })
    hero.root.visible=!!saved&&close
    hero.actor.observed=hero.root.visible
    if(!hero.root.visible)hero.drop()
    else{
      hero.root.position.set(anchor.x+.022*sin(still),anchor.y+.4+.038*sin(still*2.75),anchor.z+1.52)
      hero.root.rotation.y=.18*sin(still*.97)
      hero.update(dt,still,{perched:false,carrying:basket||(!guide&&care==='orchard')})
    }
  }
  return {update,focus,release}
}
