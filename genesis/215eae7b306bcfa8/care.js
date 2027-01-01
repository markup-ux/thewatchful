import {fresh,types,traits,complete,flood,crisis,cost,can,lineage,draining,waterReady} from './habitat.js'

const art={
  seal:'<path d="M16 2 28 9v14l-12 7-12-7V9zM16 27V16M16 21C9 21 7 15 7 12c6 0 9 4 9 9ZM16 18c0-5 3-9 9-9-1 6-3 9-9 9Z"/><path fill="currentColor" d="m13 9 2-4 2 4-2 3z"/>',
  company:'<circle cx="12" cy="10" r="5"/><path d="M3 26v-3c0-8 18-8 18 0v3ZM21 5a5 5 0 0 1 0 10m3 3q6 1 5 8h-4"/>',
  book:'<path d="M16 8Q10 4 3 6v20q8-2 13 1 6-3 13-1V6Q22 4 16 8v19M7 11l5 1m-5 4 5 1m8-5 5-1m-5 6 5-1"/>',
  close:'<path d="M8 8l16 16M24 8 8 24"/>',
  drop:'<path fill="currentColor" fill-opacity=".25" d="M16 2C13 9 6 14 6 20a10 10 0 0 0 20 0C26 14 19 9 16 2Z"/><path d="M10 19q0 6 6 7"/>',
  sky:'<path fill="currentColor" fill-opacity=".4" d="M15 14C1 4 20-3 18 7c7-7 14 7 1 9 13 4 1 17-4 4-6 12-19-3-4-5-10-7 0-13 4-1Z"/><path d="M16 17q-2 10-8 13m8-14 4-6m-4 6-7 3m7-3 4 5"/><circle cx="16" cy="16" r="2.5" fill="#ffe1a2"/>',
  reed:'<path d="M9 30Q18 17 19 8M8 29q0-8-3-15m7 12c7-1 14-6 15-11q-9 2-15 11ZM9 30C8 25 4 22 2 22"/> <path fill="currentColor" fill-opacity=".4" d="M16 15C9 13 11 6 11 6q7 4 5 9ZM19 9q-3-5 3-8 2 6-3 8Zm-2 6q2-6 10-7-1 6-10 7Z"/>',
  heart:'<path d="M16 28 5 17C-4 6 10 0 16 9c6-9 20-3 11 8Z"/>',
  star:'<path fill="currentColor" d="M16 1Q15 15 4 16q11 1 12 15 1-14 12-15Q17 15 16 1Z"/>'
}
export const icon = id=>'<svg aria-hidden="true" viewBox="0 0 32 32">'+art[id]+'</svg>'

const pips=(n,max)=>Array.from({length:max},(_,i)=>'<i class="'+(i<n?'filled':'')+'"></i>').join('')
const bed=(id,k)=>`<div class="g-bed g-${id}">
  <div class="g-name">${icon(id)}${traits[id].food}<span data-stock="${id}"></span></div>
  <div class="g-pair">
    <button data-slot="grow-${id}"><kbd>${k}</kbd>Grow <small></small></button>
    <button data-slot="use-${id}"><kbd>${k+1}</kbd><span>Feed</span></button>
  </div>
</div>`

function prompt(s) {
  if(complete(s)) {
    const id=lineage(s), first=s.first[id]===s.season
    return [first?'A new species · '+traits[id].species:'A '+traits[id].species+' is born',traits[id].ability]
  }
  if(crisis(s)) {
    const jobs=[]
    if(!s.shelter) jobs.push(flood(s)?'Weave a floating nest':'Weave a cool nest')
    if(!waterReady(s)) jobs.push(flood(s)?'Drain the spring to one drop':'Fill the spring to two drops')
    return [flood(s)?'The river is rising':'Drought at the Gate',jobs.join('  ·  ')]
  }
  const food=s.sky||s.reed
  const help=!s.water&&!food?'Draw water from the spring to grow food for Thimble and Bean.':
    !food?'Choose a crop. Each planting gives the family two portions.':
    s.meals.length===2?'Give the pair their last meal to welcome a new generation.':
    'Feed the pair. Their young inherit traits from the food and shelter you choose.'
  return [s.safe ? flood(s)&&s.first.reed?'A Reed hare kept the nest afloat':'The nursery is safe':'Cloud hare nursery',help]
}

function contribution(s,previous) {
  const [action,id]=s.last.split('-')
  if(action==='water')return draining(previous)?'A friend drained the spring.':'A friend brought water.'
  if(action==='grow')return 'A friend grew '+traits[id].food+'.'
  if(action==='shelter')return 'A friend wove a nest from '+traits[id].food+'.'
  if(action==='feed')return 'A friend shared '+traits[id].food+' with the hares.'
  return 'A friend welcomed the new season.'
}

function log(s,mode) {
  if(mode==='observer')return `<h3>The Celestial Gate</h3>
    <p>Thimble and Bean are Cloud hares. They feed on Sky clover and Sun reeds by the spring.</p>
    <h3>The next generation</h3>
    <p>Their young inherit traits from the food they eat and the plants woven into their nest. A family that eats three meals of the same crop passes on that crop’s traits. With a mixed diet, the nest decides.</p>`
  const text=id=>traits[id].species
  return `<h3>The Celestial Gate</h3>
    <p>Give Thimble and Bean three meals each season. After the first, protect their nest and tend the spring together. Anyone can do either job. The seasons wait for you.</p>
    <p>Three meals of the same crop determine the species. With a mixed diet, the material you use for shelter decides. During a drought each crop takes two drops. In a flood, growing food helps drain the spring.</p>
    <h3>Family tree</h3>
    ${types.map(id=>`<div class="g-lineage g-${id}">${icon(id)}<div><b>${s.first[id]?text(id)+' · Season '+s.first[id]:traits[id].food+' · Undiscovered'}</b>
      <p>${s.first[id]?traits[id].ability:'Try three meals of '+traits[id].food+' in one season.'}</p></div></div>`).join('')}
    ${s.history.length?'<h3>Recent seasons</h3>':''}
    ${s.history.slice().reverse().map(e=>`<div class="g-entry"><b>${e.season} · ${text(lineage(e))}</b>
      <div>${flood(e)?'Flood':'Drought'} · ${e.meals.filter(id=>id==='sky').length} clover, ${e.meals.filter(id=>id==='reed').length} reed · ${traits[e.shelter].food} shelter</div></div>`).join('')}
    <h3>Tending together</h3><p>${mode==='local'?'This garden saves in this browser. For a shared habitat, start the Genesis host.':'Every connected player cares for the same family. Progress saves on the host. On this device, open <a href="/join" target="_blank" rel="noopener">the companion view</a> for a second player. On another device, use the phone address printed by the LAN host.'}</p>`
}

export function controls({act,exit,access}) {
  const root=document.createElement('section')
  root.id='g-care'
  root.setAttribute('aria-label','Genesis · Celestial Gate nursery')
  root.hidden=true
  root.innerHTML=`
  <div class="g-bar">
    <div class="g-brand">${icon('seal')}<div><small>The Watchful</small>Genesis</div></div>
    <div class="g-online">${icon('company')}<span></span></div>
    ${access?'<button class="g-login">Sign in</button>':''}
    <button class="g-book" aria-label="Field journal" title="Field journal (J)">${icon('book')}<span>Field journal</span></button>
    ${exit?'<button class="g-leave" aria-label="Return to the Gate" title="Return to the Gate (Esc)">'+icon('close')+'</button>':''}
  </div>
  <div class="g-goal" aria-live="polite" aria-atomic="true">
    <div class="g-season"></div>
    <h2></h2>
    <div class="g-task"></div>
  </div>
  <div class="g-base">
    <div class="g-msg" role="status" hidden></div>
    <div class="g-meals"></div>
    <div class="g-board">
      ${bed('sky',2)}
      <div class="g-bed g-water">
        <div class="g-name">${icon('drop')}Spring<span data-stock="water"></span></div>
        <button data-slot="water"><kbd>1</kbd><span>Draw water</span></button>
      </div>
      ${bed('reed',4)}
    </div>
    <button class="g-next" data-slot="next">Next season ${icon('star')}</button>
  </div>
  <section class="g-journal" role="dialog" aria-modal="true" aria-label="Field journal" hidden>
    <div class="g-pages">
      <div class="g-jtop">${icon('book')} Field journal <button aria-label="Close journal">${icon('close')}</button></div>
      <div class="g-log" tabindex="0"></div>
    </div>
  </section>`
  document.body.append(root)
  const el=q=>root.querySelector(q)
  const journal=el('.g-journal'), book=el('.g-book')
  if(access)el('.g-login').onclick=access.open
  const buttons=[...root.querySelectorAll('[data-slot]')]
  let current=fresh(),mode='offline',busy=false,prior,notice='',timer
  function read(open){
    journal.hidden=!open
    for(const child of root.children)if(child!==journal)child.inert=open
    if(open) {
      el('.g-log').innerHTML=log(current,mode)
      el('.g-log').scrollTop=0
      el('.g-jtop button').focus()
    } else book.focus()
  }
  book.onclick=()=>read(true)
  el('.g-jtop button').onclick=()=>read(false)
  journal.addEventListener('click',e=>{if(e.target===journal)read(false)})
  if(exit)el('.g-leave').onclick=exit
  function show(info){
    const previous=current
    current=info.state
    mode=info.mode
    busy=info.busy
    const s=current,done=complete(s),danger=crisis(s)
    const observer=mode==='observer'
    const guest=observer||!!access&&!info.user
    if(access)el('.g-login').textContent=guest?'Sign in':'Account'
    el('.g-online span').textContent=observer?'Guest':mode==='local'?'Local':mode==='offline'?'Connecting':info.count+' online'
    const message=el('.g-msg')
    if (prior!==s.revision || info.message) {
      clearTimeout(timer)
      notice=info.helped && !done ? contribution(s,previous) : ''
      if(notice)timer=setTimeout(()=>{message.hidden=true;notice=''},2400)
    }
    message.textContent=info.message||(observer?'':guest?'Watching as a guest · Sign in to help':notice)
    message.hidden=!message.textContent
    root.classList.toggle('g-storm',danger)
    root.classList.toggle('g-birth',done)
    root.classList.toggle('g-flood',flood(s))
    if(prior!==s.revision) {
      prior=s.revision
      const [title,description]=prompt(s)
      el('.g-season').textContent='Season '+s.season+'  ·  '+(done?'First light':flood(s)?'High water':'Dry season')
      el('.g-goal h2').textContent=title
      el('.g-task').textContent=observer?'Watch Thimble and Bean by the spring. Open the field journal to learn about their young.':description
      el('.g-base').hidden=observer
      el('.g-meals').innerHTML=`<span>Meals</span>`+[0,1,2].map(i=>'<span class="g-'+(s.meals[i]||'empty')+'">'+icon('heart')+'</span>').join('')+
        '<span>'+s.meals.length+' / 3</span>'
      el('.g-board').hidden=done
      el('.g-next').hidden=!done
      for(const id of [...types,'water']) {
        const amount=el('[data-stock="'+id+'"]')
        const max=id==='water'?3:2
        amount.innerHTML=pips(s[id],max)
        amount.setAttribute('aria-label',s[id]+' of '+max)
      }
      el('.g-water button span').textContent=draining(s)?'Drain water':s.first.sky?'Draw water ×2':'Draw water'
      for(const id of types) {
        const grow=el('[data-slot="grow-'+id+'"]'),use=el('[data-slot="use-'+id+'"]')
        grow.querySelector('small').innerHTML=cost(s)+icon('drop')
        grow.setAttribute('aria-label','Grow '+traits[id].food+' for '+cost(s)+' water')
        use.querySelector('span').textContent=danger?s.shelter?'Woven':'Weave':'Feed'
        use.setAttribute('aria-label',(danger?'Weave shelter with ':'Feed ')+traits[id].food)
      }
      if(!journal.hidden)el('.g-log').innerHTML=log(s,mode)
    }
    for(const b of buttons){
      b.dataset.action=b.dataset.slot.replace('use-',danger?'shelter-':'feed-')
      b.disabled=guest||mode==='offline'||!can(s,b.dataset.action)
    }
  }
  for(const b of buttons) b.onclick=()=>{if(!busy&&!b.disabled)act(b.dataset.action)}
  window.addEventListener('keydown',e=>{
    if(root.hidden||e.ctrlKey||e.metaKey||e.altKey)return
    e.stopImmediatePropagation()
    if(e.repeat)return
    if(!journal.hidden) {
      if(e.code==='Escape'||e.code==='KeyJ'){e.preventDefault();read(false)}
      return
    }
    if(e.code==='KeyJ'){e.preventDefault();read(true);return}
    if(exit && ['Escape','KeyT'].includes(e.code)) {e.preventDefault();exit();return}
    if(/^Digit[1-5]$/.test(e.code)){
      const i=Number(e.key)
      if(complete(current)){if(i===1)el('.g-next').click()}
      else buttons.find(b=>b.querySelector('kbd')?.textContent===String(i))?.click()
    }
  },true)
  return {
    show,
    open(){root.hidden=false;root.tabIndex=-1;root.focus({preventScroll:true})},
    close(){if(!journal.hidden)read(false);root.hidden=true}
  }
}
