// Shared tables are public. Everything in this file is a traveller's own
// history. A visitor to a fully restored island still gets the first clue.
export const title='The Third Bowl'
export const saveKey='watchful.third-bowl.v1'
export const sites={
  gate:      {place:'The Celestial Gate', kind:'bowl',   x:-2.3, z:39.7,   y:-1.12},
  orchard:   {place:'Orchard of Echoes',  kind:'tree',   x:-180.3,z:48.85, y:-1.12},
  harbor:    {place:'South Harbor',       kind:'bowl',   x:2,    z:236.5,  y:-1.12, animal:'hare', home:'the harbor'},
  vanguard:  {place:'Vanguard Court',     kind:'bowl',   x:185,  z:40.5,   y:-1.12, animal:'jay',  home:'Vanguard Court'},
  heartwood: {place:'Heartwood',          kind:'bowl',   x:2,    z:-159.6, y:4.68,  animal:'deer', home:'Heartwood'},
  crown:     {place:'Crown Spires',       kind:'mosaic', x:-2,   z:-286.7, y:-1.12},
  vault:     {place:'The Star Vault',     kind:'mirror', x:2,    z:-74.6,  y:0},
  gardens:   {place:'Starlight Conservatory',kind:'bowl',x:2,    z:-52.6,  y:0}
}

const choices=(...options)=>options.map(([id,label])=>({id,label}))
const chapters=[
  ['gate','The warm rim','Inspect the chipped bowl','Examine the bowls',choices(['inspect','Turn the bowl over'])],
  ['orchard','Three amber pears','Gather three amber pears','Gather pears',choices(['pick','Pick three pears'])],
  ['harbor','A hungry visitor','Share a pear with a Cloud hare','Offer a pear',choices(['feed','Hold out a pear'])],
  ['vanguard','A place for two','Decide where the last pears go','Set out the fruit',choices(['share','Wrap a pair for the next traveller'],['feed','Split them for the fox and her cub'])],
  ['heartwood','A lesson passed on','Follow the jay to the fawn','Watch the fawn',choices(['watch','See what the fawn does'])],
  ['crown','The small figure','Read the old relief','Study the relief',choices(['trace','Trace the smallest hand'])],
  ['vault','The listening glass','Send a pattern of light','Touch the glass',choices(['one','One light'],['two','Two lights'],['three','Three lights'])],
  ['gate','An answer','Listen at the chipped bowl','Listen closely',choices(['listen','Listen to the voice'])],
  ['gate','An answer','Ask who is speaking','Speak into the bowl',choices(['ask','Who are you?'])]
].map(([region,name,goal,verb,options])=>({region,name,goal,verb,options}))

export const freshStory=()=>({version:1,step:0,habit:null,signal:0,fruit:0})
export const chapter=s=>chapters[s.step]||null
export const finished=s=>s.step===chapters.length
export const visited=s=>new Set(chapters.slice(0,s.step).map(c=>c.region))
export const lights=s=>['','one light','two lights','three lights'][s.signal]
const gift=s=>s.habit==='share'

export function validStory(s) {
  if(!s||s.version!==1||!Number.isInteger(s.step)||s.step<0||s.step>chapters.length)return false
  if(s.step<4?s.habit!==null:!['feed','share'].includes(s.habit))return false
  if(s.step<7?s.signal!==0:![1,2,3].includes(s.signal))return false
  return finished(s)?[0,1].includes(s.fruit):s.fruit===(s.step===2?3:s.step===3?2:0)
}

export function inReach(player,site) {
  return !!site && player.mode==='ground' && !player.vehicle && !player.interior &&
    !player.busy && Math.abs(player.y-site.y)<1.9 && Math.hypot(player.x-site.x,player.n+site.z)<=(site===sites.gate?3.65:3.0)
}

// Return an intent first. Commit it only after the host accepts any shared gift.
export function plan(s,region,action,player,table) {
  const target=sites[region]
  if(!Object.hasOwn(sites,region)||!validStory(s)||!inReach(player,target))return null
  const c=chapter(s)
  if(!c){
    if(!s.fruit && action==='pick' && (region==='orchard'||table?.share>0))
      return {next:{...s,fruit:1}}
    if(s.fruit && ['feed','share'].includes(action))
      return {next:{...s,fruit:0},contribution:action}
    return null
  }
  if(c.region!==region||!c.options.some(o=>o.id===action))return null
  const next={...s,step:s.step+1}
  if(s.step===1)next.fruit=3
  if(s.step===2)next.fruit--
  if(s.step===3){next.habit=action;next.fruit=0}
  if(s.step===6)next.signal=['one','two','three'].indexOf(action)+1
  const contribution=s.step===2||s.step===3?action:s.step===4?s.habit:null
  return {next,contribution}
}

export function introduction(s) {
  return [
    'Two bowls hold rainwater. The smallest is dry. A crescent is missing from its rim. When you touch the clay, it feels warm.',
    'The same three arcs curl around a branch. Three amber pears hang among the leaves. A salt-stained basket bears the stamp of South Harbor.',
    'A Cloud hare keeps edging up to the little dish. Each time you reach for the fruit, its ears stand straight up.',
    'A jay watches from the rim. Two pears remain. The last ferry is due at dusk. A fox with a cub has been circling the landing.',
    gift(s)?'A jay lands beside a fawn with two berries tucked inside a leaf. Look at the fold. You made it at Vanguard Court.':
      'A jay drops a pear beside a fawn, pecks it in two and steps back. You have seen that little pause before.',
    'Salt has eaten through the top layer of the carving. Underneath, a tall figure holds out a dish. A small hand reaches for it.',
    'Three dark lenses sit behind the glass. There is no inscription here. How many lights will you send?',
    'The bowl is warm again. In the water, '+(s.signal===1?'one light appears':lights(s)+' appear')+'. A face bends over the rim from the other side.',
    witness(s)
  ][s.step]
}
function witness(s){
  return gift(s)?
    '“You folded the leaf twice at the corners. The jay struggled with the second fold. We watched her try all the way to Heartwood.”':
    '“You stepped back so the cub could eat. The jay copied your step. We saw the fawn do it too, although he nearly fell over.”'
}
export function memory(s,index) {
  if(index<0 || index>=s.step)return null
  const c=chapters[index]
  const body=[
    'Three little arcs are stamped into the base. Caught in the crack is a pear stem, wound with the blue twine of the Orchard of Echoes.',
    'You tuck all three pears into the basket. The handle is worn smooth on one side, as if a much smaller hand once carried it.',
    'The hare eats from your hand, then nudges the dish toward the empty place beside you. A jay steals the blue twine and flies toward Vanguard Court.',
    gift(s)?'You wrap the pears in a broad leaf and fold each corner twice. The jay works at a scrap of leaf until it holds its shape. She takes it toward Heartwood.':
      'You split the pears and step back. The cub waits for the fox to eat first. The jay takes a piece, hops back just as you did, then flies toward Heartwood.',
    gift(s)?'The fawn pushes the parcel into the shade of the path, where a tired walker will find it. Beneath it is a tile marked with three arcs and the outline of Crown Spires.':
      'The fawn leaves half for a field mouse and backs away on unsteady legs. The mouse uncovers a tile marked with three arcs and the outline of Crown Spires.',
    'Five small fingers. A human child. The dish has the same crescent chip as the one at the Gate. Above the pair, the carver set three pieces of glass in the shape of the Star Vault.',
    'The glass repeats your signal, '+lights(s)+'. Then a point of gold moves south across the surface and settles over the Celestial Gate.',
    witness(s),
    '“We are the first Watchful. That child was one of your people. We fed her through a long winter. We still watch over you.”\n\n“Today we came to see what you would teach the little ones. We stayed to see what they would teach each other.”'
  ][index]
  return {name:index===8?'The first Watchful':c.name,region:c.region,body}
}
