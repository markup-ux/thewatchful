/* Persist events that matter to the Veilwings, without a roster or individual scores.
   A completed exchange needs two different accounts, even across restarts. */
export const deeds=['feed','shelter','leave','take','light','follow']
export const stages=['Wild Veilwings','The silk cradle','A village takes root','The common hall','The lantern council']
export function freshRoost(){
  return {version:1,revision:0,feed:0,shelter:0,leave:0,take:0,light:0,follow:0,
    parcel:'',torch:'',first:'',last:'',built:[]}
}
const person=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(v)
const count=n=>Number.isSafeInteger(n)&&n>=0
const roots=r=>r.feed+r.shelter
const delays=[0,6000,9000,12000]
function potential(r){
  const care=roots(r)
  if(care<1)return 0
  if(care<3)return 1
  if(care<5||!r.leave&&!r.light)return 2
  if(care<7||!r.take&&!r.follow)return 3
  return 4
}
export function validRoost(r){
  if(!r||r.version!==1||!count(r.revision)||!deeds.every(k=>count(r[k]))||
    deeds.reduce((n,k)=>n+r[k],0)!==r.revision)return false
  if(![r.parcel,r.torch].every(a=>a===''||person(a))||
    r.leave-r.take!==Number(!!r.parcel)||r.light-r.follow!==Number(!!r.torch))return false
  if(r.revision?(!deeds.includes(r.last)||!r[r.last]):r.last!=='')return false
  if(r.first===''?r.take+r.follow>0:!['take','follow'].includes(r.first)||!r[r.first])return false
  if(r.last==='take'&&r.parcel||r.last==='leave'&&!r.parcel||
     r.last==='follow'&&r.torch||r.last==='light'&&!r.torch)return false
  return Array.isArray(r.built)&&r.built.length===potential(r)&&
    Array.from(r.built).every((n,i)=>count(n)&&(!i||n-r.built[i-1]>=delays[i]))
}
export function act(r,action,actor,now=Date.now()){
  if(!validRoost(r)||!deeds.includes(action)||!person(actor)||!count(now))return r
  if(action==='leave'&&r.parcel||action==='light'&&r.torch||
     action==='take'&&(!r.parcel||actor===r.parcel)||
     action==='follow'&&(!r.torch||actor===r.torch))return r
  const n={...r,revision:r.revision+1,last:action,[action]:r[action]+1,built:[...r.built]}
  if(action==='leave')n.parcel=actor
  if(action==='light')n.torch=actor
  if(action==='take')n.parcel=''
  if(action==='follow')n.torch=''
  if((action==='take'||action==='follow')&&!n.first)n.first=action
  // The colony builds in its own time. Its next work completes even on an empty server.
  while(n.built.length<potential(n)){
    const delay=delays[n.built.length]
    n.built.push(Math.max(now,n.built.at(-1)||0)+delay)
  }
  return validRoost(n)?n:r
}

export function society(r,commons,now=Date.now()){
  const stage=r.built.filter(t=>t<=now).length
  const due=r.built[stage]
  const garden=r.feed+Math.min(2,commons?.heartwood?.feed||0)
  const care=!roots(r)||garden===r.shelter?'mixed':garden>r.shelter?'orchard':'shelter'
  const pantry=r.take>0||r.leave>0||commons?.heartwood?.share>0
  const beacon=r.light>0
  const custom=pantry?(beacon?'both':'pantry'):beacon?'beacon':'none'
  const pledge=r.first==='take'?'A meal for every stranger':r.first==='follow'?'A light for every crossing':''
  const next=due?'The colony is building · '+Math.ceil((due-now)/1000)+' s':
    !stage?'Offer a little food or a dry place to rest.':
    stage===1?'Tend the brood again. The young are learning to weave.' :
    stage===2?(!r.light&&!r.leave?'Show the weavers how you help another traveller.':'Care for the weavers while they gather silk for a hall.'):
    stage===3?(!r.take&&!r.follow?'Another traveller can accept a parcel or follow a light to teach the first custom.':'Tend the young until an elder emerges.'):
    'The council watches over the next brood.'
  return {stage,care,custom,pledge,next,due}
}
