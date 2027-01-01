// The renderer owns settings and persistence. These tiers only control
// streaming of the largest resident meshes and the wildlife portrait canvas.
const tiers=[
  null,
  {limit:1,enter:2,leave:4,portraitRatio:1},
  {limit:2,enter:4.5,leave:8,portraitRatio:1.5},
  {limit:4,enter:9,leave:14,portraitRatio:Infinity}
]
export function wildlifeTier(graphics){
  if(!graphics)return tiers[2]
  if(tiers[graphics.selected])return tiers[graphics.selected]
  if(graphics.plain||graphics.fps<=30||graphics.shadow<=1536)return tiers[1]
  return graphics.shadow>=4096?tiers[3]:tiers[2]
}

export function requestDetail(slots,actor,player,tier,drop){
  const distance=a=>a.observed?0:Math.hypot(a.x-player.x,a.y-player.y,a.z+player.n)
  const held=slots.has(actor),range=distance(actor)
  if(!actor.observed&&(held?range>tier.leave:range>=tier.enter)){
    if(held)drop()
    return false
  }
  // Count requests in flight as well as resident maps. Prefer an explicit
  // habitat visit and give incumbents a small margin to avoid thrashing.
  if(!held)slots.set(actor,drop)
  while(slots.size>tier.limit){
    let last,score=-Infinity
    for(const a of slots.keys()){
      const priority=a.observed?-1:distance(a)+(a===actor&&!held ? .2 : 0)
      if(priority>=score){score=priority;last=a}
    }
    const release=slots.get(last)
    slots.delete(last)
    if(last!==actor||held)release()
  }
  return slots.has(actor)
}

export function graphicsOptions(graphics){
  if(!graphics)return
  const cycle=document.getElementById('graphics')
  const resolution=document.getElementById('resolution')
  const box=document.createElement('section')
  box.id='displaySettings'
  box.setAttribute('aria-label','Graphics settings')
  const presets=document.createElement('div')
  presets.className='displayPresets'
  presets.setAttribute('role','group')
  presets.setAttribute('aria-label','Graphics preset')
  const description=document.createElement('div')
  description.id='displayDetail'
  description.setAttribute('aria-live','polite')
  const names=['Auto','Performance','Balanced','High']
  const choices=names.map((label,i)=>{
    const button=document.createElement('button')
    button.type='button'
    button.textContent=label
    button.dataset.preset=String(i)
    button.onclick=()=>{graphics.select(i);sync()}
    presets.append(button)
    return button
  })
  resolution.before(box)
  cycle.title='Cycle graphics presets'
  cycle.setAttribute('aria-label','Cycle graphics presets')
  box.append(cycle,presets,description,resolution)
  function sync(){
    const selected=graphics.selected
    const {limit,enter}=wildlifeTier(graphics)
    choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)))
    const lead=selected===0?'Adapts to your device. ':''
    const current=graphics.fourK?' 4K overrides the preset resolution.':''
    description.textContent=lead+graphics.shadow+' px shadows · Up to '+limit+
      (limit===1?' nearby animal':' nearby animals')+' in full detail within '+enter+' m.'+current
    box.dataset.tier=String(limit)
    box.dataset.selection=names[selected]
  }
  const changes=new MutationObserver(sync)
  changes.observe(document.getElementById('profileName'),{childList:true,characterData:true,subtree:true})
  changes.observe(resolution,{attributes:true,attributeFilter:['aria-pressed']})
  changes.observe(document.getElementById('guide'),{attributes:true,attributeFilter:['open']})
  sync()
}
