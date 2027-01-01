import {fresh, valid, apply} from './habitat.js'
import {freshCommons, readCommons, allowed, contribute as increment} from './commons.js'
import {freshRoost, validRoost} from './roost.js'

const key = 'watchful.genesis.v1'
const commonsKey = 'watchful.commons.v1'
const changed = 'Another caretaker helped. Check the habitat and try again.'

// A static copy is a separate, local habitat. A dropped host connection must
// never silently switch a shared game into a private, divergent save.
export function connect(onChange) {
  if(document.documentElement.hasAttribute('data-genesis-observer'))return observer(onChange)
  return document.documentElement.hasAttribute('data-genesis-shared')
    ? shared(onChange) : local(onChange)
}

// The public site serves static files. Never connect to the private host,
// load a local save, or accept a world change from an observer.
function observer(onChange) {
  let closed=false
  const refresh=()=>{
    if(!closed)onChange({state:fresh(),commons:freshCommons(),roost:freshRoost(),
      user:null,clockOffset:0,count:0,mode:'observer',message:'',busy:false})
  }
  const decline=async()=>false
  queueMicrotask(refresh)
  return {send:decline,observe:decline,contribute:decline,refresh,close(){closed=true}}
}

function shared(onChange) {
  let state = fresh(), count = 0, session = '', message = 'Connecting…'
  let commons = freshCommons(), sequence = 0, roost = freshRoost(), user = null, clockOffset = 0
  let stream, watchdog, closed = false
  const pending = new Map()
  function show(helped=false) {
    if (!closed) onChange({state, commons, roost, user, clockOffset, count,
      mode:session ? 'shared' : 'offline', message, busy:pending.has('action'), helped})
  }
  function heartbeat() {
    clearTimeout(watchdog)
    watchdog = setTimeout(refresh,26000)
  }
  function disconnected() {
    session = ''
    user = null
    count = 0
    for (const request of pending.values()) request.abort()
    pending.clear()
    message = 'Waiting for the host to reconnect…'
    show()
  }
  function refresh() {
    if (closed) return
    stream.close()
    roost = freshRoost()
    disconnected()
    open()
  }
  function open() {
    const source = stream = new EventSource('/genesis/live')
    source.addEventListener('pulse', () => {
      if (!closed && stream === source) heartbeat()
    })
    source.onerror = () => {
      if (!closed && stream === source) disconnected()
    }
    source.onmessage = event => {
      if (closed || stream !== source) return
      const update = JSON.parse(event.data)
      if (!valid(update.state) || !validRoost(update.roost)) {
        disconnected()
        return
      }
      heartbeat()
      const helped = !!session && update.helped && update.state.revision>state.revision
      if (!session || update.state.revision >= state.revision) state = update.state
      if (!session || update.roost.revision >= roost.revision) roost = update.roost
      commons = readCommons(update.commons, session ? commons : undefined) ?? commons
      session = update.session
      user = update.user
      clockOffset = update.serverNow-Date.now()
      count = update.count
      message = ''
      show(helped)
    }
    heartbeat()
  }
  // Keep each channel independent. After an account switch an old response
  // cannot replace the new user's state or cancel one of their requests.
  async function post(route,fields) {
    if (closed || !user || !session || pending.has(route)) return false
    const request = new AbortController()
    pending.set(route,request)
    const timer = setTimeout(() => request.abort(), 8000)
    if (route === 'action') {
      message = ''
      show()
    }
    try {
      const response = await fetch('/genesis/'+route, {
        method:'POST', headers:{'Content-Type':'application/json'}, signal:request.signal,
        body:JSON.stringify({session,...fields})
      })
      if (pending.get(route) !== request) return false
      if (response.status === 401 || response.status === 403) {
        refresh()
        return false
      }
      const data = await response.json()
      if (pending.get(route) !== request) return false
      if (route === 'commons') {
        if (!response.ok) return false
        const updated = readCommons(data.commons,commons)
        if (!updated) return false
        if (updated !== commons) {
          commons = updated
          show()
        }
      } else if (route === 'roost') {
        if (!validRoost(data.roost)) return false
        if (data.roost.revision > roost.revision) {
          roost = data.roost
          show()
        }
      } else {
        if (data.state && valid(data.state) && data.state.revision >= state.revision) state = data.state
        if (response.status === 409) message = changed
        else if (response.status === 503) message = 'The host could not save this change. Please try again.'
        else if (!response.ok) message = 'That action is unavailable.'
      }
      return response.ok
    } catch {
      if (route === 'action' && pending.get(route) === request) {
        message = 'No confirmation from the host. Check the habitat before trying again.'
      }
      return false
    } finally {
      clearTimeout(timer)
      if (pending.get(route) === request) {
        pending.delete(route)
        if (route === 'action') show()
      }
    }
  }
  function close() {
    closed = true
    clearTimeout(watchdog)
    stream.close()
    disconnected()
  }
  open()
  queueMicrotask(show)
  return {
    send:action => post('action',{action,revision:state.revision}),
    observe:action => post('roost',{action,revision:roost.revision}),
    contribute:(region,action) => allowed(region,action)
      ? post('commons',{region,action,sequence:++sequence}) : Promise.resolve(false),
    close,refresh
  }
}

function local(onChange) {
  const roost = freshRoost()
  let state = fresh(), closed = false, busy = false, storage, message = ''
  // Only the host shares tables across travellers. A static page keeps a
  // private snapshot across reloads of this tab without competing for writes.
  let commons = freshCommons(), tables
  try {
    const data = sessionStorage.getItem(commonsKey)
    const saved = data === null ? commons : readCommons(JSON.parse(data))
    if (saved) {
      commons = saved
      tables = sessionStorage
    }
  } catch {}
  try {
    storage = localStorage
    const data = storage.getItem(key)
    if (data !== null) {
      const saved = JSON.parse(data)
      if (!valid(saved)) throw Error()
      state = saved
    }
  } catch {
    storage = null
  }
  function show() {
    if (!closed) onChange({state, commons, roost, user:null, clockOffset:0, count:1, mode:'local', busy,
      message:storage ? message : 'Local save unavailable. Changes last until you leave.'})
  }
  function update(event) {
    if (storage && event.key === key && event.newValue) {
      try {
        const saved = JSON.parse(event.newValue)
        if (valid(saved) && saved.revision > state.revision) {
          state = saved
          message = ''
          show()
        }
      } catch {}
    }
  }
  async function contribute(region, action) {
    if (closed) return false
    const next = increment(commons,region,action)
    if (next === commons) return false
    try { tables?.setItem(commonsKey, JSON.stringify(next)) }
    catch { tables = null }
    commons = next
    show()
    return true
  }
  async function send(action) {
    if (closed || busy) return false
    busy = true
    const before = state
    message = ''
    const commit = () => {
      if (closed) return false
      try {
        const data = storage?.getItem(key)
        if (data) {
          const saved = JSON.parse(data)
          if (!valid(saved)) throw Error()
          if (saved.revision !== before.revision) {
            state = saved
            message = changed
            return false
          }
        }
      } catch { storage = null }
      const next = apply(before, action)
      if (next === before || !valid(next)) return false
      try { storage?.setItem(key, JSON.stringify(next)) }
      catch { storage = null }
      state = next
      return true
    }
    try {
      return navigator.locks && storage ? await navigator.locks.request(key, commit) : commit()
    } finally {
      busy = false
      show()
    }
  }
  function close() {
    closed = true
    window.removeEventListener('storage', update)
  }
  window.addEventListener('storage', update)
  queueMicrotask(show)
  return {send, contribute, close, refresh:show, observe:async()=>false}
}
