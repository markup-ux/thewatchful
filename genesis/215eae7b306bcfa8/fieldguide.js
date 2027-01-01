import {newcomers,ocean,nativeGuide,populate,seaLife} from './wildlife.js'
import {nativeModel} from './native.js'
import {wildlifeTier} from './graphics.js'
import {icon} from './care.js'
import {coastalSites} from './coasts.js'

// Some vehicles and the avatar have lights under their drawable nodes.
// Changing the visible light count forces every lit material in the island
// to compile another program. Mask drawables individually and leave lights
// in the render list at zero intensity, preserving hidden variants on return.
export function concealForStudy(roots){
  const masks=new Map(),lights=new Map()
  for(const root of new Set(roots))root?.traverseVisible(node=>{
    if(node.isLight&&!lights.has(node)){
      lights.set(node,node.intensity)
      node.intensity=0
    }else if((node.isMesh||node.isSprite||node.isLine||node.isPoints)&&!masks.has(node)){
      masks.set(node,node.layers.mask)
      node.layers.mask=0
    }
  })
  return ()=>{
    for(const [object,mask] of masks)object.layers.mask=mask
    for(const [light,intensity] of lights)light.intensity=intensity
    masks.clear()
    lights.clear()
  }
}

const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
function portrait(api,container){
  const {Scene,Renderer,Sun,Sky,Camera,Bounds}=api.studio
  const T=api.life.T, scene=new Scene(),camera=new Camera(33,1,.01,200)
  const renderer=new Renderer({alpha:true,antialias:true})
  const canvas=renderer.domElement
  canvas.setAttribute('aria-label','Animated wildlife study. Drag to turn or scroll to zoom.')
  const pivot=new T.Group()
  scene.add(pivot,new Sky(0xfff3df,0xc9e9ff,1.59))
  for(const [x,y,z,color,power] of [[4,7,3,0xffe1bc,2.47],[-4,2,1,0x9acfff,1.34],[2,3,-4,0xade9ff,3.24]]){
    const sun=new Sun(color,power)
    sun.position.set(x,y,z)
    scene.add(sun)
  }
  container.append(canvas)
  let subject,framing,zoom=1,yaw=0,tilt=.09,drag,t=0,span,h,w,d
  function release(){
    if(!subject)return
    pivot.remove(subject.root)
    subject.dispose?.()
    subject=null
  }
  function select(info){
    // Refining a region search can keep the same animal selected. Keep
    // its portrait and pending full-resolution transfers alive in that case.
    if(subject&&container.dataset.model===info.id&&container.dataset.maps!=='unavailable'){
      info.framing=framing
      return
    }
    release()
    subject=info.create(T)
    container.dataset.model=info.id
    container.dataset.maps=subject.ready?'loading':'native'
    const loading=subject
    if(subject.ready)subject.ready.then(()=>{
      if(loading===subject)container.dataset.maps='ready'
    }).catch(()=>{
      if(loading===subject)container.dataset.maps='unavailable'
    })
    pivot.add(subject.root)
    yaw=info.type==='sea'?-1.04:-.74
    tilt=info.id==='morpho'?1.05:info.id==='manta'||info.id==='crocodile'||info.id==='dragonfly'?.44:.11
    if(info.id==='morpho')yaw=.1
    zoom=1
    pivot.rotation.set(0,0,0)
    subject.update(0,0,info.type==='land'?'rest':'move')
    subject.root.updateMatrixWorld(true)
    subject.root.traverse(m=>m.skeleton?.update())
    const bounds=new Bounds().setFromObject(subject.root,true)
    const center=bounds.getCenter(new T.Vector3())
    const size=bounds.getSize(new T.Vector3())
    subject.root.position.sub(center)
    w=size.x;h=size.y;d=size.z
    span=Math.max(w,h,d,.05)
    const extent=info.type==='air'?Math.max(info.length||0,span):span
    // The portrait is in bind coordinates here, before user zoom or yaw.
    // Keep its true centre for unusually tall, tiny and long-tailed animals.
    info.framing=framing={extent,x:center.x,y:center.y,z:center.z,upright:h>span*.85}
  }
  function render(dt,type){
    if(!subject)return
    const width=container.clientWidth,height=container.clientHeight
    if(!height||!width)return
    const ratio=Math.min(devicePixelRatio,wildlifeTier(api.graphics).portraitRatio)
    if(canvas.clientWidth!==width||canvas.clientHeight!==height||canvas.width!==Math.floor(width*ratio)||canvas.height!==Math.floor(height*ratio)){
      renderer.setPixelRatio(ratio)
      renderer.setSize(width,height)
    }
    t+=Math.min(.1,dt)
    subject.update(dt,t,type==='land'?'rest':'move')
    camera.aspect=width/height
    pivot.rotation.set(tilt,yaw,0,'YXZ')
    camera.zoom=zoom
    const radius=Math.max(h+span*.06,span*.52,Math.hypot(w,d)*.97/camera.aspect)
    camera.position.z=radius*2.08+span*.35
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
  }
  function scale(delta){zoom=clamp(zoom*delta,.6,3.5)}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
  canvas.onpointermove=e=>{
    if(!drag)return
    yaw+=(e.clientX-drag[0])*.012
    const limit=container.dataset.model==='morpho'?Math.PI/2:1.14
    tilt=clamp(tilt+(e.clientY-drag[1])*.009,-limit,limit)
    drag=[e.clientX,e.clientY]
  }
  canvas.onlostpointercapture=()=>{drag=null}
  canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.001))}
  return {select,release,render,scale,turn:()=>{yaw+=.69}}
}

const fold=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
// A species keeps a single entry. Searching by a second habitat visits
// the resident at that location instead of returning to its primary home.
export function guideMatch(row,query,animals){
  if(!query)return row
  const term=fold(query)
  if(fold([row.name,row.range,row.home,row.place,row.id].join(' ')).includes(term))return row
  if(row.type==='sea'){
    const site=coastalSites.find(s=>s.visitors.includes(row.id)&&fold(s.place+' '+s.home).includes(term))
    if(site)return {...row,site,home:site.home,place:site.place}
  }else{
    const actor=animals.find(a=>a.kind===row.id&&(a.roamingWildlife||!a.lineage)&&fold(a.home.label).includes(term))
    if(actor)return {...row,actor,home:actor.home.label}
  }
}

export function fieldguide(api,blocked){
  const residents=populate(api)
  const sea=seaLife(api)
  const entries=[...newcomers,...ocean,...nativeGuide(api.life),
    {id:'veilwing',name:'Veilwing',type:'air',range:'The Watchful · Heartwood',home:'Heartwood',place:'Heartwood',
      create:T=>nativeModel(T,api.life,'veilwing')}]
  const hud=document.getElementById('hud')
  const field=document.createElement('section')
  field.id='wildbook'
  field.className='third'
  field.hidden=true
  field.tabIndex=-1
  field.setAttribute('aria-label','Wildlife field guide')
  field.setAttribute('role','dialog')
  field.setAttribute('aria-modal','true')
  field.innerHTML=`
    <div class="wild-catalog">
      <div class="third-label">The Watchful &nbsp; / &nbsp; Field guide</div>
      <h2>Wildlife <small>${entries.length}</small></h2>
      <input type="search" placeholder="Search animals or regions" aria-label="Search animals or regions">
      <nav>${['All','Land','Air','Sea'].map(x=>`<button data-type="${x.toLowerCase()}">${x}</button>`).join('')}</nav>
      <div class="wild-list"></div>
    </div>
    <div class="wild-display">
      <div class="wild-caption"><div class="third-label"></div><h2></h2><p></p></div>
      <div class="wild-study"></div>
      <div class="wild-controls">
        <button data-rotate aria-label="Rotate">↻</button><button data-zoom="-1" aria-label="Zoom out">−</button><button data-zoom="1" aria-label="Zoom in">+</button>
        <button data-find></button>
      </div>
    </div>
    <div class="wild-dive"><div class="third-label"></div>
      <h2></h2><div><button data-swim="-1" aria-label="Previous marine species">‹</button><button data-orbit>Change view</button><button data-swim="1" aria-label="Next marine species">›</button></div></div>
    <button data-back aria-label="Close wildlife guide">${icon('close')}<kbd>Esc</kbd></button>`
  document.body.append(field)
  const el=s=>field.querySelector(s)
  const list=el('.wild-list'),input=el('input')
  let open=false,filter='all',study,diving=false,angle=0,selected=entries[0],previous,watching
  function pick(row){
    selected=row
    for(const b of list.children)b.setAttribute('aria-pressed',String(b.dataset.animal===row.id))
    el('.wild-caption h2').textContent=row.name
    const caption=el('.wild-caption p')
    caption.textContent=row.range
    if(['macaw','morpho','frog'].includes(row.id)){
      const credit=(label,url)=>{
        const a=document.createElement('a')
        a.href=url
        a.target='_blank'
        a.rel='noopener noreferrer'
        a.textContent=label
        return a
      }
      caption.append(' · Adapted from ')
      if(row.id==='morpho'){
        caption.append(credit('Rene Mensen','https://www.flickr.com/photos/44206268@N07/5312691985/'),
          ' & ',credit('Armando Maynez','https://www.flickr.com/photos/91148289@N00/3355325172/'))
      }else if(row.id==='macaw')caption.append(credit('Michael Gwyther-Jones','https://www.flickr.com/photos/12587661@N06/2308015871'))
      else caption.append(credit('Brian Gratwicke','https://www.flickr.com/photos/briangratwicke/5414960070/'))
      caption.append(' (',credit('CC BY 2.0','https://creativecommons.org/licenses/by/2.0/'),')')
    }
    const location=row.type==='sea'?row.place+' · '+row.home:row.home
    el('.wild-caption .third-label').textContent=location
    el('[data-find]').textContent=row.type==='sea'?'Dive at '+row.home:'Visit habitat'
    el('.wild-dive .third-label').textContent=location
    el('.wild-dive h2').textContent=row.name
    field.dataset.kind=row.type
    study.select(row)
  }
  function search(){
    const query=input.value.toLowerCase().trim()
    const rows=entries.filter(row=>filter==='all'||row.type===filter)
      .map(row=>guideMatch(row,query,api.life.habitat.all)).filter(Boolean)
    for(const b of field.querySelectorAll('[data-type]'))b.setAttribute('aria-pressed',String(filter===b.dataset.type))
    list.replaceChildren()
    for(const row of rows){
      const b=document.createElement('button')
      b.textContent=row.name
      b.dataset.animal=row.id
      b.onclick=()=>pick(row)
      list.append(b)
    }
    el('[data-find]').disabled=!rows.length
    if(rows.length)pick(rows.find(row=>row.id===selected.id)||rows[0])
    else list.textContent='No matches. Try another region or animal.'
    list.scrollTop=0
  }
  function show(){
    if(open||blocked()||!api.ready())return
    previous=document.activeElement
    api.clear()
    api.life.dialog.close()
    open=true
    hud.inert=true
    document.body.classList.add('story-reading')
    field.hidden=false
    study??=portrait(api,el('.wild-study'))
    search()
    field.focus({preventScroll:true})
  }
  function close(){
    api.studying=false
    if(watching){
      sea.surface()
      watching.restore()
      api.camera.far=watching.far
      delete api.camera.userData.wildFocus
      api.camera.updateProjectionMatrix()
      delete watching.subject.observed
      watching=null
      delete field.dataset.tracking
      field.classList.remove('underwater','tracking')
      api.refreshShadows()
    }
    if(diving){
      delete field.dataset.tracking
      sea.surface()
      diving=false
      field.classList.remove('underwater')
      el('[data-find]').focus({preventScroll:true})
      return
    }
    study.release()
    field.hidden=true
    document.body.classList.remove('story-reading')
    hud.inert=false
    api.clear()
    open=false
    previous?.focus({preventScroll:true})
  }
  function visit(){
    if(selected.type==='sea'){
      angle=0
      api.studying=true
      for(const release of Array.from(api.wildSlots.values()))release()
      sea.dive()
      diving=true
      field.classList.add('underwater')
      el('[data-orbit]').focus({preventScroll:true})
      return
    }
    const a=selected.actor||residents.get(selected.id)||api.life.habitat.all.find(a=>!a.lineage&&a.kind===selected.id&&a.home.label===selected.home)
    if(a){
      const radius=Math.max(3.15,(selected.length||1)*.95)
      for(let i=0;i<24;i++){
        const yaw=i*2.39996
        const x=a.x-radius*Math.sin(yaw),z=a.z+radius*Math.cos(yaw)
        const y=api.floor(x,z,a.y)
        if(!Number.isFinite(y)||Math.abs(y-a.y)>.35||api.blocked(x,z,y+.031,.54))continue
        const track=!!(residents.has(selected.id)||a.wildFactory)
        if(!track)close()
        else{
          api.studying=true
          a.observed=true
          for(const [actor,release] of api.wildSlots)if(actor!==a)release()
        }
        api.arrive(x,z,y,yaw)
        if(track){
          // Watch the actual resident under the island's light and shadows.
          // Retain the already decoded portrait maps until its world rig binds.
          sea.dive()
          angle=0
          const restore=concealForStudy([api.avatar,api.shadow,...api.cars.map(car=>car.root)])
          watching={subject:a,far:api.camera.far,restore}
          api.refreshShadows()
          el('.wild-dive .third-label').textContent=selected.home
          field.classList.add('underwater','tracking')
          el('[data-orbit]').focus({preventScroll:true})
        }else api.notify(selected.name+' · '+selected.home)
        return
      }
    }
    close()
    api.travel(selected.place)
  }
  for(const b of field.querySelectorAll('[data-type]'))b.onclick=()=>{filter=b.dataset.type;search()}
  for(const b of field.querySelectorAll('[data-zoom]'))b.onclick=()=>study.scale(1.26**Number(b.dataset.zoom))
  for(const b of field.querySelectorAll('[data-swim]'))b.onclick=()=>{
    angle=0
    delete field.dataset.tracking
    pick(ocean[(ocean.findIndex(row=>row.id===selected.id)+Number(b.dataset.swim)+ocean.length)%ocean.length])
  }
  el('[data-orbit]').onclick=()=>{angle+=Math.PI*.5}
  el('[data-back]').onclick=close
  el('[data-rotate]').onclick=()=>study.turn()
  el('[data-find]').onclick=visit
  input.oninput=search
  window.addEventListener('keydown',e=>{
    if(!open)return
    e.stopImmediatePropagation()
    if(e.code==='Escape'){e.preventDefault();close()}
    if(e.code==='Tab'){
      const controls=[...field.querySelectorAll('button,input')].filter(b=>b.offsetWidth)
      if(e.shiftKey&&[controls[0],field].includes(e.target)||!e.shiftKey&&e.target===controls.at(-1)){
        e.preventDefault()
        controls[e.shiftKey?controls.length-1:0].focus()
      }
    }
  },true)
  function frame(dt){
    if(watching){
      const a=watching.subject,camera=api.camera
      api.life.frame(dt,false)
      const root=a.model?.root
      if(!root||Math.hypot(a.x-api.player.x,a.z+api.player.n)>48){close();return}
      root.visible=true
      a.shadow.visible=!root.userData.contact
      if(!root.children[0]?.visible&&field.dataset.tracking!==a.kind){
        field.dataset.tracking=a.kind
        study.release()
      }
      const frame=selected.framing
      const [height,tilt,bearing,reach,forward]={
        macaw:[.09,.46,.64,1.13,-.1],morpho:[.04,1.18,.14,1.03,-.07],
        crocodile:[.09,.34,1.04,.95,-.05],frog:[.116,.391,.69,1.49,.025]
      }[a.kind]||[null,a.insect?.93:selected.type==='air'?.52:.25,.91,frame.upright?2.04:1.52,null]
      const size=height==null?frame.extent:selected.length,d=size*reach,theta=a.angle+bearing+angle
      const along=forward==null?frame.z:size*forward,side=forward==null?frame.x:0
      const x=a.x+along*Math.sin(a.angle)+side*Math.cos(a.angle),z=a.z+along*Math.cos(a.angle)-side*Math.sin(a.angle)
      const y=root.position.y+(height==null?frame.y+size*.065:height*size)
      camera.position.set(x+d*Math.cos(tilt)*Math.sin(theta),y+d*Math.sin(tilt),z+d*Math.cos(tilt)*Math.cos(theta))
      camera.zoom=1
      camera.fov=Math.max(43,2*Math.atan(.64*size/d/camera.aspect)*180/Math.PI)
      camera.near=Math.max(.006,d*.018)
      // Keep the far edge of each posed subject inside the sharp field.
      camera.userData.wildFocus=d+size*.42
      // Cull beyond the visible patch of ground in downward close-ups.
      // Keep the normal horizon for wide portrait views and grazing angles.
      const centerY=y-(height==null&&frame.upright?.175:.065)*size
      const pitch=Math.atan2(camera.position.y-centerY,d*Math.cos(tilt))
      const top=pitch-camera.fov*Math.PI/360
      const floorDistance=(camera.position.y-a.y)/Math.sin(top)
      const budget=wildlifeTier(api.graphics).limit*8
      camera.far=top>.025?Math.min(watching.far,Math.max(budget,floorDistance+4)):watching.far
      camera.lookAt(x,centerY,z)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld(true)
      // Long-distance travel bypasses the normal exploration tick. The
      // destination's terrain, fog and lights depend on the new camera.
      if(watching.lastAngle!==angle){
        api.refreshHabitat()
        watching.lastAngle=angle
      }
    }else if(!open||diving){
      if(sea.frame(dt,diving?selected:null,angle)&&diving&&field.dataset.tracking!==selected.id)field.dataset.tracking=selected.id
    }else study.render(dt,selected.type)
  }
  return {get active(){return open},frame,show}
}
