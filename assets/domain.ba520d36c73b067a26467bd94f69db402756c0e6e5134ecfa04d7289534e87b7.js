(function preferDomain(destination){
  if(location.hostname!=='thewatchfulgame.aridlatte34.chatgpt.site')return
  if(location.protocol!=='http:'&&location.protocol!=='https:')return
  // Copy URL components independently so a leading // stays in the path.
  const next=new URL(destination)
  next.pathname=location.pathname
  next.search=location.search
  next.hash=location.hash
  location.replace(next.href)
})("https://thewatchfulgame.com/")