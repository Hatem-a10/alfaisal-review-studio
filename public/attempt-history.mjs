export const originalAttemptId = run => 'original:' + run.setId + ':' + run.startedAt;

export function mergeAttemptEntries(older = {}, newer = {}) {
 const merged = {...older};
 for (const [id, entry] of Object.entries(newer)) {
  if (!merged[id] || Date.parse(entry.at) >= Date.parse(merged[id].at)) merged[id] = entry;
 }
 return merged;
}

export function recentAttempts(rows, stars) {
 const ordered = [...new Map(rows.filter(row => row.id && Number.isFinite(Date.parse(row.at))).map(row => [row.id, row])).values()]
  .sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || a.id.localeCompare(b.id));
 return ordered.filter((row, index) => index < 5 || stars?.[row.id]?.starred === true);
}
