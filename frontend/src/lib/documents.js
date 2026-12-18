/** Latest upload per type, newest first. */
export function latestByType(docs) {
  const map = {}
  ;[...docs]
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)) || b.id - a.id)
    .forEach((d) => {
      if (!map[d.type]) map[d.type] = d
    })
  return map
}
