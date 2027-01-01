import {nursery} from './scene.js'
import {offspring} from './offspring.js'
import {fresh,types,traits} from './habitat.js'
import {connect} from './link.js'
import {controls,icon} from './care.js'
import {journey} from './journey.js'
import {accountPanel} from './account.js'
import {heartwood} from './heartwood.js'
import {fieldguide} from './fieldguide.js'
import {graphicsOptions} from './graphics.js'

// The first member of each new species becomes a permanent resident of
// the Gate. The party list and player saves remain untouched.
function settle(life, id) {
  const {T,woodland,habitat,animals}=life
  if(habitat.all.some(a=>a.lineage?.id===id))return
  const home=habitat.all[0].home
  const a={
    name:traits[id].name, kind:'hare', lineage:{id,...traits[id],create:()=>offspring(T,woodland,id)},
    x:id==='sky'?-1.65:-.65, z:id==='sky'?40.65:40.15, y:home.y, home, variant:0, pace:1.18,
    radius:.24, foot:.24, bird:false, insect:false, phase:id==='sky'?.3:3.8, angle:0,
    mood:'alert', timer:7, decision:.4, blocked:0, speed:0, hunger:.1, goal:null, lift:0, pollen:0, visits:0
  }
  home.group.push(a)
  habitat.all.push(a)
  animals.push(a)
}

export function mount(api) {
  graphicsOptions(api.graphics)
  const {scene,camera,life,avatar,shadow,player,notify,ready,gate,clear,cars,refreshShadows}=api
  const launch=document.createElement('button')
  launch.id='g-enter'
  launch.innerHTML=icon('seal')+'Nursery <kbd>T</kbd>'
  let garden,active=false,saved,state=fresh()
  const access=accountPanel()
  launch.setAttribute('aria-label',access?'Tend the Genesis nursery at the Celestial Gate':'Visit the Genesis nursery at the Celestial Gate')
  const view=controls({exit:leave,act:action=>link.send(action),access})
  const link=connect(info=>{
    state=info.state
    for(const id of types) if(state.first[id])settle(life,id)
    access?.sync(info)
    colony.sync(info)
    story.sync(info)
    view.show(info)
  })
  const hud=document.getElementById('hud')
  access?.bind(link)
  const guide=fieldguide(api,()=>active||story.active||colony.active)
  const colony=heartwood(api,link,access,()=>active||story.active||guide.active)
  const story=journey(api,link,launch,()=>active||colony.active||guide.active,access,colony)
  const wildlife=document.createElement('button')
  wildlife.textContent='Wildlife'
  wildlife.dataset.wildlife=''
  wildlife.onclick=guide.show
  hud.querySelector('[data-canopy]').after(wildlife)
  function enter() {
    if(active||story.active||colony.active||guide.active)return
    if(!ready()) {
      notify('Stand on foot and close other menus to tend the nursery.')
      return
    }
    if(!garden){
      garden=nursery(life.T,life.woodland)
      // Keep the turf above the raised brass points of the marble compass.
      garden.root.position.set(0,-1.065,38.25)
      scene.add(garden.root)
    }
    if(Math.hypot(player.x,player.n+42)>8||Math.abs(player.y+1.12)>2)gate()
    clear()
    life.dialog.close()
    saved={fov:camera.fov,avatar:avatar.visible,shadow:shadow.visible,hidden:[]}
    // The parked Nocturne occupies the nursery camera's line of sight.
    // Leave all four cars exactly where their drivers parked them.
    const hide=obj=>{
      if(obj?.visible) {saved.hidden.push(obj);obj.visible=false}
    }
    for(const {root} of cars)hide(root)
    for(const obj of scene.children)if(obj.name.startsWith('Watchful NPC / '))hide(obj)
    for(const a of life.habitat.all){hide(a.model?.root);hide(a.shadow)}
    avatar.visible=shadow.visible=false
    refreshShadows()
    hud.inert=true
    story.visible(false)
    active=true
    garden.root.visible=true
    document.body.classList.add('g-tending')
    view.open()
  }
  function leave() {
    if(!active)return
    active=false
    view.close()
    clear()
    garden.root.visible=false
    for(const obj of saved.hidden)obj.visible=true
    avatar.visible=saved.avatar
    shadow.visible=saved.shadow
    refreshShadows()
    camera.fov=saved.fov
    camera.updateProjectionMatrix()
    hud.inert=false
    story.visible(true)
    document.body.classList.remove('g-tending')
    if(location.hash==='#nursery')history.replaceState(null,'',location.pathname+location.search)
    document.querySelector('.third-book')?.focus({preventScroll:true})
  }
  launch.addEventListener('click',enter)
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return
    if(e.code==='KeyT' && !active && ready()){
      e.preventDefault()
      e.stopImmediatePropagation()
      if(!e.repeat)enter()
    }
  },true)
  if(location.hash==='#nursery') {
    let attempts=0
    const timer=setInterval(()=>{
      if(document.getElementById('intro'))return
      // Landing and startup can finish on different frames on slower PCs.
      if(!ready() && ++attempts<90)return
      clearInterval(timer)
      enter()
    },100)
  }
  return {
    get active(){return active||story.active||colony.active||guide.active},
    frame:dt=>active?garden.step(Math.min(.1,dt),state,camera):colony.active?colony.frame(dt):guide.active?guide.frame(dt):story.focus(dt),
    field(dt){story.field(dt);colony.frame(dt);guide.frame(dt)},mark:story.mark
  }
}
