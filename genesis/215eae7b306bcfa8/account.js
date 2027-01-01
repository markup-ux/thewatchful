// One account dialog serves the world, the canopy and the phone nursery.
export function accountPanel(){
  if(document.documentElement.hasAttribute('data-genesis-observer')||
      !document.documentElement.hasAttribute('data-genesis-shared'))return null
  let user=null,link,pending=false
  const box=document.createElement('dialog')
  box.id='g-pass'
  box.setAttribute('aria-labelledby','g-pass-title')
  document.body.append(box)
  const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('watchful-account'):null
  if(channel)channel.onmessage=()=>{box.close();link.refresh()}
  // Prevent controls for walking, travel or shortcuts while typing.
  for(const event of ['keydown','keyup','keypress'])window.addEventListener(event,e=>{
    if(box.open)e.stopImmediatePropagation()
  },true)
  box.addEventListener('cancel',e=>{if(pending)e.preventDefault()})
  box.addEventListener('close',()=>{if(!box.open)box.replaceChildren()})
  function open(){render(user?'logout':'login');box.showModal()}
  function render(mode){
    const register=mode==='register',signout=mode==='logout'
    const locked=!window.isSecureContext&&!signout
    const title=signout?'Traveller account':register?'Create an account':'Welcome, traveller'
    box.innerHTML=`<form>
      <header><span>The Watchful &nbsp; / &nbsp; Local world</span><button type="button" aria-label="Close account window" data-dismiss>×</button></header>
      <h2 id="g-pass-title">${title}</h2>
      ${locked?'<p>Explore as a guest here. To sign in, open the game on the host computer or use its HTTPS address.</p>':
      signout?'<p>Signed in as <b></b>. Signing out leaves the islands as they are. You can keep exploring as a guest.</p>':
      `<p>Guests can explore and watch. Sign in to feed the animals, share with travellers and shape the canopy.</p>
      <label>Traveller name<input required name="name" minlength="3" maxlength="24" pattern="[A-Za-z0-9_\\-]{3,24}" autocomplete="username" spellcheck="false" autocapitalize="none"></label>
      ${register?'<small>3–24 letters, numbers, underscores or hyphens</small>':''}
      <label>Password<input required name="password" type="password" minlength="12" maxlength="128" autocomplete="${register?'new-password':'current-password'}"></label>
      ${register?'<small>Use a unique password of at least 12 characters. This account lives on this host only.</small>':''}`}
      <div role="alert"></div>
      ${locked?'':`<button type="submit">${signout?'Sign out':register?'Create account':'Sign in'}</button>`}
      ${locked||signout?'':`<button type="button" data-switch>${register?'Already registered? Sign in':'Create an account'}</button>`}
      <button type="button" data-return>${signout?'Stay signed in':'Keep exploring as a guest'}</button>
    </form>`
    if(signout)box.querySelector('b').textContent=user.name
    for(const b of box.querySelectorAll('[data-dismiss],[data-return]'))b.onclick=()=>box.close()
    const swap=box.querySelector('[data-switch]')
    if(swap)swap.onclick=()=>render(register?'login':'register')
    const form=box.querySelector('form')
    form.onsubmit=async e=>{
      e.preventDefault()
      if(locked||pending)return
      const data=Object.fromEntries(new FormData(form))
      const status=box.querySelector('[role=alert]')
      pending=true
      for(const el of form.elements)el.disabled=true
      status.textContent=signout?'Signing out…':'Checking account…'
      try{
        const response=await fetch('/genesis/account/'+mode,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(12000)})
        if(!response.ok){status.textContent=(await response.json()).message||'Try again.';return}
        form.reset()
        box.close()
        link.refresh()
        channel?.postMessage('refresh')
      }catch{status.textContent='Could not reach the host. Try again.'}
      finally{pending=false;for(const el of form.elements)el.disabled=false}
    }
    if(box.open)box.querySelector('input')?.focus()
  }
  return {open,bind(connection){link=connection},sync(info){user=info.user}}
}
