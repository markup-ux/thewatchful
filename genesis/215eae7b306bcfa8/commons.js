// Append stable IDs here as new regions open. Existing saves simply start
// with empty tables in the added regions. No player or quest state is shared.
export const regions = Object.freeze([
  'gate','orchard','harbor','vanguard','crown','vault','heartwood','gardens'
])

export function freshCommons() {
  return Object.fromEntries(regions.map(id => [id, {share:0, feed:0}]))
}

export function allowed(region, action) {
  return regions.includes(region) && (action === 'share' || action === 'feed')
}

// Action input is only a place and a verb. Counts can only rise one at a time.
export function contribute(tables, region, action) {
  if (!allowed(region, action)) return tables
  const table = tables[region]
  const count = table[action] + 1
  if (!Number.isSafeInteger(count)) return tables
  return {...tables, [region]:{...table, [action]:count}}
}

// A late HTTP confirmation can trail another player's event. Keep the newest
// value in each column without merging a player's private progress into it.
export function readCommons(data, current = freshCommons()) {
  if (!data || typeof data !== 'object' || Array.isArray(data) || !Object.keys(data).length) return null
  let next = current
  for (const [id, table] of Object.entries(data)) {
    if (!regions.includes(id) || !table || Object.keys(table).length !== 2 ||
        !Number.isSafeInteger(table.share) || table.share < 0 ||
        !Number.isSafeInteger(table.feed) || table.feed < 0) return null
    const share = Math.max(table.share,current[id].share)
    const feed = Math.max(table.feed,current[id].feed)
    if (share === current[id].share && feed === current[id].feed) continue
    if (next === current) next = {...current}
    next[id] = {share,feed}
  }
  return next
}
