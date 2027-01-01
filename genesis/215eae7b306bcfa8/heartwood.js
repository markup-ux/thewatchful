import {flight} from './flight.js'
import {society,freshRoost,stages} from './roost.js'
import {icon} from './care.js'

const tales=[
  'Two moths hover beneath the flowering plum. One cups its wings like a dish. The other waits to see what you do.',
  'The first brood has spun silk around a living branch. Each cocoon has a roof shaped like a folded wing.',
  'The young have become weavers. See the ribs of their wings in the roofs? They built these homes themselves.',
  'Bridges now lead to a hall where the weavers bring food and trade directions. They are deciding how strangers should be welcomed.',
  'An elder keeps watch from the high branches. At dusk the young gather to hear the story of two travellers.'
]
const responses={
  feed:'A moth tastes the pear. The others carry its seeds up the trunk.',
  shelter:'Small feet trace the fold you made. Silk gathers under the leaf.',
  leave:'A pear waits in a leaf pocket for another traveller. The moths watch the path.',
  take:'You eat half and leave half for the brood. The weavers copy the traveller’s gift.',
  light:'A lantern marks the path for the next traveller. A moth hovers beside the wick.',
  follow:'You find the branch by another traveller’s light. A moth flies ahead to guide you.'
}
function story(v){
  const care=v.care==='orchard'?'The brood plants fruit along the branches.':v.care==='shelter'?'The young sleep under overlapping silk eaves.':'The young grow fruit beside their sheltered nests.'
  const custom=v.custom==='both'?'Lanterns guide visitors to a pantry at every door.':v.custom==='beacon'?'Guides patrol the lantern path.':v.custom==='pantry'?'Weavers carry fruit to pockets outside their homes.':''
  if(v.stage===0)return tales[0]
  return [tales[v.stage],v.stage===4?'“'+v.pledge+'.”':care,v.stage>=2?custom:''].join(' ').trim()
}
function history(r,v){
  const rows=[
    ['The flowering plum','The first two Veilwings found a hollow above the Heartwood bowls.'],
    ['A place to hatch',v.care==='orchard'?'Fruit offered here and at the bowls taught the brood to plant.':v.care==='shelter'?'Repeated shelter taught the brood to fold roofs of silk.':'The brood learned to grow a sheltered orchard.'],
    ['The weavers','A generation with longer forelegs learned to weave the veins of a wing into a roof.'],
    ['An open hall','Seeing travellers help each other, the young began to build bridges between their homes.'],
    ['The first promise',v.pledge+'. The council keeps the custom it first saw two strangers complete.']
  ]
  if(r.take)rows.push(['The gift returned','A traveller accepted food left by someone else. The moths began carrying fruit for visitors.'])
  if(r.follow)rows.push(['A light answered','One traveller left a light. Another followed it. Young Veilwings now guide the way.'])
  return rows.filter((_,i)=>i<=v.stage||i>=5).reverse().map(([a,b])=>`<h3>${a}</h3><p>${b}</p>`).join('')
}
const button=(id,label,disabled=false)=>`<button data-deed="${id}" ${disabled?'disabled':''}>${label}</button>`
export function heartwood(api,link,access,blocked){
  const art=flight(api)
  const hud=document.getElementById('hud')
  const panel=document.createElement('section')
  panel.id='veil'
  panel.className='third'
  panel.tabIndex=-1
  panel.hidden=true
  panel.setAttribute('role','dialog')
  panel.setAttribute('aria-modal','true')
  panel.setAttribute('aria-labelledby','veil-title')
  document.body.append(panel)
  let active=false,r=freshRoost(),commons,offset=0,user=null,online=false
  let busy=false,closeUp=false,archive=false,message='',signature='',before
  const current=()=>society(r,commons,Date.now()+offset)
  function near(){
    const p=api.player
    return Math.abs(p.y-4.68)<2.2&&Math.hypot(p.x,p.n-168)<14
  }
  function visit(){
    if(blocked()||active)return
    if(!api.ready())return api.notify('Stand on foot and close other menus first.')
    api.clear()
    api.life.dialog.close()
    if(!near()){
      api.travel('Heartwood')
      api.notify('Heartwood · Look up at the flowering plum with Shift + V.')
      return
    }
    active=true
    before=document.activeElement
    hud.inert=true
    document.body.classList.add('story-reading')
    art.focus()
    closeUp=archive=false
    signature=message=''
    panel.hidden=false
    frame(0)
    panel.focus({preventScroll:true})
  }
  function leave(){
    if(busy||!active)return
    active=false
    panel.hidden=true
    art.release()
    hud.inert=false
    api.clear()
    document.body.classList.remove('story-reading')
    before?.focus({preventScroll:true})
  }
  function paint(v){
    const focus=document.activeElement
    const former=focus?.dataset?.deed
    const keep=panel.querySelector('article')?.scrollTop||0
    const stage=v.stage
    const label=stage===4?'Meet an elder':stage>=2?'Meet a weaver':'Meet a Veilwing'
    const pantry=r.parcel==='mine'?button('leave','Your pear awaits a traveller',true):r.parcel?button('take','Accept a traveller’s pear'):button('leave','Leave a pear for someone')
    const guide=r.torch==='mine'?button('light','Your lantern is lit',true):r.torch?button('follow','Follow a traveller’s light'):button('light','Light a path for someone')
    panel.dataset.stage=String(stage)
    panel.innerHTML=`<article>
      <div class="third-label">Heartwood &nbsp; / &nbsp; Veilwings</div>
      <h2 id="veil-title">${archive?'Colony memory':stages[stage]}</h2>
      <nav><button data-look>${closeUp?'See the canopy':label}</button><button data-log>${archive?'Back to the tree':'Colony memory'}</button></nav>
      ${archive?`<div class="veil-log">${history(r,v)}</div>`:`<p class="veil-text">${story(v)}</p>
      ${access?`<div class="veil-next">${v.next}</div>`:''}
      ${!access?'<div class="veil-guest"><p>Meet the Veilwings up close or read the colony’s first memory.</p></div>':
      !online?'<p>Waiting for the host…</p>':!user?`<div class="veil-guest"><p>Watch as a guest or sign in to help the colony.</p><button data-login>Sign in or register</button></div>`:
      `<div class="third-label">Care for the brood</div>
       <div class="veil-choices">${button('feed','Offer an amber pear')+button('shelter','Fold a leaf shelter')}</div>
       <div class="third-label">Help another traveller</div>
       <div class="veil-choices">${pantry+guide}</div>`}
      <div role="status"></div>`}
      <button data-exit>Return to the roots <kbd>Esc</kbd></button>
      </article>`
    const select=q=>panel.querySelector(q)
    if(!archive)select('[role=status]').textContent=message
    select('[data-exit]').onclick=leave
    select('[data-look]').onclick=()=>{
      closeUp=!closeUp
      select('[data-look]').textContent=closeUp?'See the canopy':label
    }
    select('[data-log]').onclick=()=>{
      archive=!archive
      paint(current())
      select('article').scrollTop=0
      select('[data-log]').focus({preventScroll:true})
    }
    if(select('[data-login]'))select('[data-login]').onclick=access.open
    for(const b of panel.querySelectorAll('[data-deed]'))b.onclick=async()=>{
      const action=b.dataset.deed
      if(!user||!online||busy||!near())return
      busy=true
      panel.setAttribute('aria-busy','true')
      try{
        const changed=await link.observe(action)
        message=changed?responses[action]:'The world changed or the host is unavailable. Check the branches and try again.'
      }finally{
        busy=false
        signature=''
        panel.removeAttribute('aria-busy')
        frame(0)
      }
    }
    const control=former&&select('[data-deed="'+former+'"]:enabled')
    if(control)control.focus({preventScroll:true})
    else if(focus&&focus!==document.body&&!focus.isConnected)panel.focus({preventScroll:true})
    select('article').scrollTop=keep
  }
  function frame(dt){
    const v=current()
    art.update(dt,v,closeUp)
    if(!active||busy)return
    const key=[r.revision,v.stage,v.care,v.custom,online,user?.name].join('/')
    if(key!==signature){signature=key;paint(v)}
    const line=panel.querySelector('.veil-next')
    if(line&&line.textContent!==v.next)line.textContent=v.next
  }
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return
    if(!active){
      if(!e.shiftKey||e.code!=='KeyV'||blocked()||!api.ready())return
      e.preventDefault()
      e.stopImmediatePropagation()
      if(!e.repeat)visit()
      return
    }
    e.stopImmediatePropagation()
    if(e.code==='Escape'){e.preventDefault();leave()}
    if(e.code==='Tab'){
      const list=[...panel.querySelectorAll('button:enabled')]
      if(e.shiftKey&&[panel,list[0]].includes(e.target)||!e.shiftKey&&e.target===list.at(-1)){
        e.preventDefault()
        list[e.shiftKey?list.length-1:0].focus()
      }
    }
  },true)
  function sync(info){
    const old=user
    online=info.mode==='shared'
    if(!online)return
    user=info.user
    if(active&&!busy&&info.roost.revision>r.revision)message='Another traveller helped. '+responses[info.roost.last]
    if(old?.name!==user?.name)message=''
    r=info.roost
    commons=info.commons
    offset=info.clockOffset
  }
  return {get active(){return active},near,visit,sync,frame}
}
