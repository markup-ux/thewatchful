import {title,saveKey,sites,chapter,finished,freshStory,inReach,introduction,memory,plan,validStory} from './story.js'
import {freshCommons} from './commons.js'
import {storyScene} from './story-scene.js'
import {icon} from './care.js'

const places=Object.keys(sites)
const compass=['N','NE','E','SE','S','SW','W','NW']
const crest=`<svg viewBox="0 0 60 36" aria-hidden="true" class="third-seal">
  <path d="M8 13Q30 32 52 13M15 10Q30 22 45 10M23 7Q30 12 37 7"/>
  <path fill="currentColor" d="M30 23l2 4 4 1-4 1-2 5-2-5-4-1 4-1Z"/></svg>`
function make(id,parent,html){
  const el=document.createElement('section')
  el.id=id
  el.className='third'
  el.hidden=true
  el.innerHTML=html
  parent.append(el)
  return el
}
function panel(id){
  const el=make(id,document.body,'')
  el.setAttribute('role','dialog')
  el.setAttribute('aria-modal','true')
  el.setAttribute('aria-labelledby',id+'-name')
  el.tabIndex=-1
  return el
}
function route(p,id){
  const dx=sites[id].x-p.x,dz=sites[id].z+p.n
  return Math.ceil(Math.hypot(dx,dz))+' m '+compass[(8+Math.round(Math.atan2(dx,-dz)*4/Math.PI))%8]
}
const pears=n=>n+' amber pear'+(n===1?'':'s')
const option=({id,label})=>`<button data-story-action="${id}">${icon('star')}${label}</button>`
const back=label=>`<button data-story-close>${label}<kbd>Esc</kbd></button>`

export function journey(api,link,launch,tending,access,colony){
  const hud=document.getElementById('hud')
  const {player}=api
  const art=storyScene(api)
  let s=freshStory(),canSave=true,commons=freshCommons(),online='offline'
  let dialog=null,id=null,busy=false,shown=true,previous='',returnTo
  let account='',key=''
  function switchPlayer(name){
    if(dialog&&!busy)close()
    account=name
    s=freshStory()
    canSave=!!name
    previous=''
    if(!name)return
    key=saveKey+':'+name.toLowerCase()
    try{
      let data=localStorage.getItem(key)
      // Migrate the original anonymous journal to the first signed-in traveller.
      if(data===null&&localStorage.getItem(saveKey)!==null){
        data=localStorage.getItem(saveKey)
        if(validStory(JSON.parse(data))){
          localStorage.setItem(key,data)
          localStorage.removeItem(saveKey)
        }
      }
      if(data!==null){
        const saved=JSON.parse(data)
        if(validStory(saved))s=saved
        else canSave=false
      }
    }catch{canSave=false}
  }
  const track=make('story-track',hud,`<button class="third-go">
      <span class="third-label"></span><strong></strong><span class="third-way"></span></button>
      <button class="third-book" title="Field journal" aria-label="Field journal">${icon('book')}</button>
      <div class="third-tools"><button data-canopy title="Visit the Veilwings at Heartwood (Shift + V)">Veilwings</button><button data-account>Sign in</button></div>`)
  const go=track.firstElementChild
  const book=track.querySelector('.third-book')
  const visit=track.querySelector('[data-canopy]'), login=track.querySelector('[data-account]')
  visit.onclick=colony.visit
  if(access)login.onclick=access.open
  else login.remove()
  const scene=panel('story-scene'),journal=panel('story-journal')
  launch.addEventListener('click',close,{capture:true})
  function nearby(){
    const c=chapter(s)
    return c?(inReach(player,sites[c.region])?c.region:null):places.find(key=>inReach(player,sites[key]))
  }
  function tracker(){
    const local=colony.near()
    if(visit.dataset.local!==String(local)){
      visit.dataset.local=String(local)
      visit.textContent=local?'Look up · Veilwings':'Veilwings · Heartwood'
    }
    const c=chapter(s),here=nearby()
    const target=c?.region??here??(!s.fruit?'orchard':null)
    const name=target?sites[target].place:'Any island table'
    const label=c?title:(s.fruit?'Carry a pear':'Island tables')
    const task=c?.goal??(here?'Visit the island table':s.fruit?'Feed wildlife or leave a gift':'Gather fruit for the road')
    const hint=here?(c?.verb??'Visit table'):target?route(player,target):'Find a dish'
    const key=[label,task,name,hint,!!here].join('|')
    if(key===previous)return
    previous=key
    track.dataset.ready=String(!!here)
    go.children[0].textContent=(!account?'Guest':c?'Main story':'Afterword')+'  ·  '+label
    go.children[1].textContent=task
    go.children[2].innerHTML=here?`<kbd>V</kbd> ${hint}`:`${name} · ${hint}<span><kbd>V</kbd> Journal</span>`
  }
  function open(which,region){
    if(dialog||tending()||!shown)return
    if(!api.ready()){
      api.notify('Stand on foot and close other menus first.')
      return
    }
    api.clear()
    api.life.dialog.close()
    returnTo=document.activeElement
    dialog=which
    id=region
    if(id)art.focus(id)
    hud.inert=true
    document.body.classList.add('story-reading')
    which.hidden=false
    if(which===journal)writeJournal()
    else encounter()
    which.focus({preventScroll:true})
  }
  function close(){
    if(!dialog||busy)return
    dialog.hidden=true
    if(id)art.release()
    id=null
    dialog=null
    hud.inert=false
    document.body.classList.remove('story-reading')
    api.clear()
    tracker()
    returnTo?.focus({preventScroll:true})
  }
  function interact(){
    const key=nearby()
    if(key)open(scene,key)
    else open(journal)
  }
  go.onclick=interact
  book.onclick=()=>open(journal)

  function display(name,body,choices=[],next='',note=''){
    delete scene.dataset.empty
    scene.innerHTML=`<article>${crest}<div class="third-label">${sites[id].place}</div>
      <h2 id="story-scene-name">${name}</h2>
      <p class="third-body">${body}</p>
      ${note?'<div class="third-note">'+note+'</div>':''}
      <div class="third-options">${choices.map(option).join('')}</div>
      ${next?'<div class="third-next">'+next+'</div>':''}
      <div role="status">${!account||canSave?'':'Journal storage is unavailable. Progress lasts until you leave.'}</div>
      ${back(choices.length?'Step away':'Return to the world')}</article>`
    scene.querySelector('[data-story-close]').onclick=close
    for(const b of scene.querySelectorAll('[data-story-action]'))b.onclick=()=>commit(b.dataset.storyAction)
    scene.scrollTop=0
  }
  function encounter(){
    const c=chapter(s)
    if(!account){
      if(!access)return display(c.name,introduction(s),[],'','You can explore the islands as a guest. Open Wildlife to visit the animals in their habitats.')
      display(c.name,introduction(s),[],'','You’re visiting as a guest. Sign in to begin the story.')
      const b=document.createElement('button')
      b.textContent='Sign in or register'
      b.onclick=access.open
      scene.querySelector('.third-options').append(b)
      return
    }
    if(c)return display(c.name,introduction(s),c.options,'',s.fruit?pears(s.fruit)+' in your basket':'')
    if(s.fruit)return display('A gift from the road','There is one pear in your basket. Its seeds will grow into forage here, or you can leave the fruit for a traveller.',
      [{id:'feed',label:'Feed the local animals'},{id:'share',label:'Leave a pear for someone'}])
    const fresh=id==='orchard'
    if(fresh||commons[id].share)return display('An open table',fresh?'A ripe pear hangs within reach.':
      'Someone left fruit in the shade. There is enough to take one and still leave some for the next traveller.',[{id:'pick',label:'Take an amber pear'}])
    display('An open table','The dish is empty. Find a pear at the Orchard of Echoes or visit a table with a gift. Your journal shows where to look.')
    scene.dataset.empty='true'
  }
  async function commit(action){
    if(busy||dialog!==scene||!account)return
    const owner=account
    const intent=plan(s,id,action,player,commons[id])
    if(!intent)return
    busy=true
    const status=scene.querySelector('[role=status]')
    const last=s.step,after=finished(s)
    try{
      if(intent.contribution){
        scene.setAttribute('aria-busy','true')
        status.textContent='Sharing with the islands…'
        if(!await link.contribute(id,intent.contribution)){
          status.textContent='The host did not confirm the gift. Reconnect and try again.'
          return
        }
      }
      if(owner!==account)return
      s=intent.next
      if(canSave)try{localStorage.setItem(key,JSON.stringify(s))}catch{canSave=false}
      const note=action==='pick'?pears(s.fruit)+' in your basket':
        intent.contribution==='feed'?'Wildflowers now feed the local animals.':
        intent.contribution==='share'?'Fruit is available to passing travellers.':''
      if(after){
        display('An open table',action==='pick'?'You tuck a pear into your basket. Carry it to any island table.':
          action==='feed'?'The seeds settle into the soil beside the bowl. New shoots unfurl.':
          'You leave the pear where the next traveller will see it.',[],'',note)
      }else{
        const entry=memory(s,last),c=chapter(s)
        const next=c?`<span>Next · ${sites[c.region].place}</span>${c.goal}`:'<span>Journey complete</span>Visit any island table to carry on tending the world.'
        if(c?.region===id)display(entry.name,entry.body,c.options,'',note)
        else display(entry.name,entry.body,[],next,note)
      }
      scene.querySelector('button').focus({preventScroll:true})
    }finally{busy=false;scene.removeAttribute('aria-busy');if(owner!==account)close()}
  }

  function tableStatus(key){
    return [key==='orchard'||commons[key].share?'Fruit':'',commons[key].feed?'Flowers':''].filter(Boolean).join(' · ')||'Empty'
  }
  function refreshJournal(){
    const state=online==='observer'?'The Watchful':online==='shared'?'Shared islands':online==='local'?'Local islands':'Waiting for host'
    journal.querySelector('footer div').textContent=state+' · '+(!account?'Guest view':canSave?'Journal saved in this browser':'Journal for this visit only')
    for(const row of journal.querySelectorAll('[data-supply]'))row.textContent=tableStatus(row.dataset.supply)
  }
  function writeJournal(){
    const c=chapter(s)
    const entries=Array.from({length:s.step},(_,i)=>memory(s,i)).reverse()
    journal.innerHTML=`<article>
      <header><div><div class="third-label">Field journal</div><h2 id="story-journal-name">${title}</h2></div>${back('Close')}</header>
      <div class="third-current">
        ${c?`<div class="third-label">${sites[c.region].place} · ${route(player,c.region)}</div>
        <h3>${c.goal}</h3>`:`<h3>Island tables</h3>
        <p>Gather a pear at the orchard or a table with fruit. Carry it to any table to feed the animals or leave a gift.</p>`}
        <button data-map><kbd>M</kbd> World map</button> ${s.fruit?pears(s.fruit)+' in your basket':''}
      </div>
      ${!c?`<div class="third-tables">${places.map(key=>`<span>${sites[key].place}</span><small data-supply="${key}"></small>`).join('')}</div>`:''}
      <button data-visit>Veilwings · Heartwood <kbd>Shift + V</kbd></button>
      <div class="third-label">Memories</div>
      ${entries.map(e=>`<details><summary>${e.name}<small>${sites[e.region].place}</small></summary><p>${e.body}</p></details>`).join('')||'<p>Investigate the chipped bowl at the Celestial Gate to begin.</p>'}
      <footer><div></div></footer>
      </article>`
    journal.querySelector('footer').append(launch)
    journal.querySelector('[data-visit]').onclick=()=>{close();colony.visit()}
    refreshJournal()
    journal.querySelector('[data-story-close]').onclick=close
    journal.querySelector('[data-map]').onclick=()=>{close();api.map()}
    journal.scrollTop=0
  }
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||tending()||!shown)return
    if(!dialog){
      if(e.code!=='KeyV'||e.target.closest?.('input,textarea,select,[contenteditable=true]')||!api.ready())return
      e.stopImmediatePropagation()
      e.preventDefault()
      if(!e.repeat)interact()
      return
    }
    e.stopImmediatePropagation()
    if(e.code==='Tab'){
      const controls=Array.from(dialog.querySelectorAll('button,summary'))
      const first=controls[0],last=controls.at(-1)
      if(e.shiftKey&&(e.target===first||e.target===dialog)||!e.shiftKey&&e.target===last){
        e.preventDefault()
        ;(e.shiftKey?last:first).focus()
      }
    }else if(e.code==='KeyT'&&dialog===journal){
      e.preventDefault()
      if(!e.repeat)launch.click()
    }else if(e.code==='Escape'||(e.code==='KeyM'&&dialog===journal)){
      e.preventDefault()
      if(!e.repeat&&e.code==='KeyM')journal.querySelector('[data-map]').click()
      else if(!e.repeat)close()
    }
  },true)
  track.hidden=false
  tracker()
  return {
    get active(){return !!dialog},
    sync(info){
      const stocked=id&&info.commons[id].share&&!commons[id].share
      commons=info.commons
      online=info.mode
      if(online==='shared'&&account!==(info.user?.name||'')){
        switchPlayer(info.user?.name||'')
        login.textContent=account?'Account':'Sign in'
        login.title=account||'Sign in or register'
        tracker()
      }
      if(dialog===journal)refreshJournal()
      if(stocked&&!busy&&finished(s)&&!s.fruit&&scene.dataset.empty==='true')encounter()
    },
    visible(show){shown=show;track.hidden=!show;art.visible(show)},
    field(dt){art.update(dt,s,commons);tracker()},
    focus(dt){if(dialog===scene)art.update(dt,s,commons)},
    mark(button,place){
      const target=chapter(s)?.region
      if(!target||sites[target].place!==place)return
      button.dataset.story='true'
      button.querySelector('em').textContent='★ Main story · '+chapter(s).goal
    }
  }
}
