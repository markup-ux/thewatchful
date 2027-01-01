// All decisions advance the shared world by one action. Weather never advances
// on a wall clock, so stepping away cannot hurt another caretaker's animals.
export const types = ['sky','reed']
export const traits = {
  sky: { food:'Sky clover', species:'Sky hare', name:'Cirrus',
    ability:'Gathers dew on its wings. Each trip to the spring brings two drops.',
    lines:['I caught a whole cloud on my wings this morning. Did you see the drops fall?', 'My family grew up on Sky clover. I bring extra water to the spring for the next litter.'] },
  reed: { food:'Sun reeds', species:'Reed hare', name:'Ripple',
    ability:'Weaves floating nests. The family rides out future floods together.',
    lines:['Press your ear against the reeds. Can you hear the river under us?', 'I weave a cradle for the little ones. When the floods come, we rise with the water.'] }
}

export function fresh() {
  return {version:1, revision:0, season:1, water:0, sky:0, reed:0,
    meals:[], shelter:null, safe:false, first:{sky:0,reed:0}, history:[], last:null}
}
export const flood = s => s.season % 2 === 0
export const crisis = s => s.meals.length === 1 && !s.safe
export const draining = s => crisis(s) && flood(s)
export const waterReady = s => flood(s) ? (s.first.reed>0 || s.water<=1) : s.water>=2
export const cost = s => crisis(s) && !flood(s) ? 2 : 1
export const complete = s => s.meals.length === 3

// Three meals and the nursery both matter. Three identical meals always
// decide the outcome. On a varied diet the shelter tips the balance.
export function lineage({meals,shelter}) {
  if (meals.length === 3 && meals.every(x=>x===meals[0])) return meals[0]
  return shelter
}
const actions = ['water','next',...types.flatMap(id=>['grow-'+id,'feed-'+id,'shelter-'+id])]
export function can(s, action) {
  if (!actions.includes(action)) return false
  if (complete(s)) return action==='next'
  if (action==='water') return draining(s) ? s.water>1 : s.water<3
  const [verb,id] = action.split('-')
  if (verb==='grow') return s.water>=cost(s) && !s[id]
  if (verb==='shelter') return crisis(s) && !s.shelter && s[id]>0
  return verb==='feed' && !crisis(s) && s[id]>0
}

export function apply(s, action) {
  if (!can(s,action)) return s
  const n = {...s, revision:s.revision+1, last:action}
  const [verb,id] = action.split('-')
  switch (verb) {
    case 'water':
      n.water = draining(s) ? s.water-1 : Math.min(3, n.water+(n.first.sky?2:1))
      break
    case 'grow':
      n.water -= cost(s)
      n[id] = 2
      break
    case 'shelter':
      n[id]--
      n.shelter = id
      break
    case 'feed':
      n[id]--
      n.meals = [...n.meals, id]
      if (n.meals.length===1) {
        n.water = flood(n) ? 3 : 0
        if (flood(n) && n.first.reed) n.shelter = 'reed'
      }
      if (complete(n)) {
        const born = lineage(n)
        if (!n.first[born]) n.first = {...n.first,[born]:n.season}
        const entry = {season:n.season, meals:n.meals, shelter:n.shelter}
        n.history = [...s.history.slice(-7),entry]
      }
      break
    case 'next':
      n.season++
      n.meals = []
      n.shelter = null
      n.safe = false
      break
  }
  if (crisis(n) && n.shelter && waterReady(n)) n.safe=true
  return n
}

const integer = (v,max) => Number.isSafeInteger(v) && v>=0 && v<=max
const mealsOK = (m, max) => Array.isArray(m) && m.length<=max && m.every(id=>types.includes(id))
export function valid(s) {
  if (!s || s.version!==1 || !integer(s.revision,Number.MAX_SAFE_INTEGER-1) ||
      !integer(s.season,s.revision+1) || !s.season || !integer(s.water,3) ||
      !integer(s.sky,2) || !integer(s.reed,2) || !mealsOK(s.meals,3) ||
      !(s.shelter===null ? s.meals.length<=1 : s.meals.length>0 && types.includes(s.shelter)) ||
      !(s.revision===0 ? s.last===null : actions.includes(s.last))) return false
  if (s.revision===0 && (s.water || s.sky || s.reed || s.meals.length)) return false
  if (typeof s.safe!=='boolean' || (s.safe && !s.shelter) || (s.meals.length>1 && !s.safe)) return false
  const finished = s.season - (complete(s)?0:1)
  if (!s.first || !types.every(id=>integer(s.first[id],finished)) ||
      !Array.isArray(s.history) || s.history.length!==Math.min(finished,8)) return false
  if (crisis(s) && s.shelter && waterReady(s)) return false
  if (draining(s) && !s.water && !s.sky && !s.reed) return false
  if (finished && (Math.min(...types.map(id=>s.first[id]||Infinity))!==1 ||
      s.first.sky===s.first.reed)) return false
  if (complete(s)) {
    const last = s.history.at(-1)
    if (last?.shelter!==s.shelter || !mealsOK(last.meals,3) ||
        s.meals.join()!==last.meals.join()) return false
  }
  return s.history.every((e,i)=>{
    if (!e || e.season!==finished-s.history.length+1+i || !mealsOK(e.meals,3) ||
        e.meals.length!==3 || !types.includes(e.shelter)) return false
    const id = lineage(e)
    return s.first[id]>0 && s.first[id]<=e.season && !types.some(k=>k!==id && s.first[k]===e.season)
  })
}
